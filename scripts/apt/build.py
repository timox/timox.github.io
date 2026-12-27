"""Build the unsigned tree in a clean Pages staging directory."""
import hashlib
from html import escape
import json
import os
import time
import re
import subprocess as sp
import sys
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

SUITES = ('bookworm', 'trixie', 'noble', 'resolute')
SOURCES = {
    'TimoxVasio': ('SHA256SUMS.txt', [
        (r'timox-pwar_[\w.+~-]+_amd64[.]deb', 'timox-pwar', SUITES),
        (r'timoxvasio-pwar_[a-zA-Z0-9_.+~-]+_amd64[.]deb', 'timoxvasio-pwar', SUITES),
        (r'timoxvasio-sdk_[\w.+~-]+_amd64[.]deb', 'timoxvasio-sdk', SUITES)]),
    'SC-VST': ('SHA256SUMS.txt', [
        (rf'{name}_[0-9][0-9a-zA-Z.+~-]*_amd64[.]deb', name, SUITES)
        for name in ('timox-sc-probe', 'timox-sc-analyzer', 'timox-sc-fx-direct')]),
    'SCMixer': ('SHA256SUMS', [
        (r'SCMixer-0[.]2[.]43-Linux-amd64[.]deb', 'scmixer', ('trixie',)),
        (r'SCMixer-[\d.]+-debian13-amd64[.]deb', 'scmixer', ('trixie',)),
        (r'SCMixer-[\d.]+-ubuntu26\.04-amd64[.]deb', 'scmixer', ('resolute',))])
}


def fetch(url):
    request = Request(url)
    if url.startswith('https://api.github.com/repos/timox/'):
        if token := os.getenv('GH_TOKEN'):
            request.add_unredirected_header('Authorization', f'Bearer {token}')
        if '/contents/' in url:
            request.add_header('Accept', 'application/vnd.github.raw+json')
    for attempt in range(4):
        try:
            with urlopen(request, timeout=90) as response:
                return response.read()
        except HTTPError as error:
            if attempt == 3 or error.code not in (429, 500, 502, 503, 504):
                raise
            delay = error.headers.get('Retry-After', '')
            time.sleep(min(int(delay), 90) if delay.isdigit() else 5 * 2**attempt)


def releases(repo, state):
    page = 1
    while True:
        batch = json.loads(fetch(f'https://api.github.com/repos/timox/{repo}/releases?per_page=100&page={page}'))
        for release in batch:
            if release['published_at'] and not release['draft'] and not release['prerelease']:
                checksum, rules = SOURCES[repo]
                assets = release['assets']
                if not any(re.fullmatch(pattern, a['name'], re.ASCII) for a in assets for pattern, _, _ in rules):
                    continue
                for asset in assets:
                    if asset['name'] == checksum or asset['name'].endswith('.deb'):
                        state.append([repo, release['id'], asset['id'], asset['updated_at'], asset.get('digest')])
                yield {a['name']: a['browser_download_url'] for a in release['assets']}
        if len(batch) < 100:
            return
        page += 1


def snapshot():
    state = []
    inputs = {}
    for repo in SOURCES:
        stable = list(releases(repo, state))
        revision = json.loads(fetch(f'https://api.github.com/repos/timox/{repo}/git/ref/heads/apt-drafts'))['object']['sha']
        state.append([repo, 0, revision])
        inputs[repo] = (stable, revision)
    return inputs, hashlib.sha256(json.dumps(sorted(state)).encode()).hexdigest()


def candidates(repo, checksum, rules, stable, revision, published):
    for assets in stable:
        sums = None
        for filename, url in assets.items():
            for pattern, name, suites in rules:
                if not re.fullmatch(pattern, filename, re.ASCII):
                    continue
                if sums is None:
                    sums = fetch(assets[checksum]).decode('utf-8-sig')
                matches = re.findall(r'(?m)^([a-fA-F0-9]{64})[ \t]+\*?(?:\./)?' +
                                     re.escape(filename) + r'\r?$', sums)
                if len(matches) != 1:
                    raise ValueError(f'Invalid checksum list for {filename}')
                yield filename, url, matches[0].lower(), name, suites, ''

    # Fetch a single snapshot, even if a draft changes during the build.
    base = f'https://api.github.com/repos/timox/{repo}/contents'
    drafts = {}
    for filename, digest in json.loads(fetch(f'{base}/manifest.json?ref={revision}')):
        if not re.fullmatch('[a-f0-9]{64}', digest):
            raise ValueError('Invalid draft digest')
        drafts.setdefault(filename, set()).add(digest)
    for filename, digests in sorted(drafts.items()):
        # Several drafts can rebuild one version. Keep the published bytes, never guess.
        if len(digests) > 1:
            digests &= published
        if len(digests) != 1:
            print(f'::warning::{filename} was rebuilt without a new version and is left out of unstable')
            continue
        digest, = digests
        for pattern, name, suites in rules:
            if re.fullmatch(pattern, filename, re.ASCII):
                yield filename, f'{base}/{digest}.deb?ref={revision}', digest, name, suites, '-unstable'
                break
        else:
            raise ValueError(f'Unknown draft package for {repo}: {filename}')


def build(root):
    try:
        history = json.loads(fetch('https://timox.github.io/apt/history.json'))
    except HTTPError as error:
        if error.code != 404:
            raise
        history = {}
    inputs, fingerprint = snapshot()
    (root / 'inputs.sha256').write_text(fingerprint + '\n')
    published = {digest for key, digest in history.items() if key.split('/')[0].endswith('-unstable')}
    packages = {suite + suffix: {} for suffix in ('', '-unstable') for suite in SUITES}
    for repo, (checksum, rules) in SOURCES.items():
        for filename, url, digest, name, suites, suffix in candidates(repo, checksum, rules, *inputs[repo], published):
            path = root / 'pool' / ('unstable' if suffix else 'main') / name / filename
            path.parent.mkdir(parents=True, exist_ok=True)
            data = fetch(url)
            if hashlib.sha256(data).hexdigest() != digest:
                raise ValueError(f'Checksum mismatch for {filename}')
            if path.exists() and path.read_bytes() != data:
                raise ValueError(f'Filename collision for {filename}')
            path.write_bytes(data)
            def field(key):
                return sp.check_output(['dpkg-deb', '-f', path, key], text=True).strip()
            version = field('Version')
            if field('Package') != name or field('Architecture') != 'amd64':
                raise ValueError(f'Unexpected package in {filename}')
            sp.run(['dpkg', '--validate-version', version], check=True)
            for suite in suites:
                suite += suffix
                key = f'{suite}/{name}/{version}'
                if suffix and history.get(key, digest) != digest:
                    print(f'::warning::{key} was rebuilt without a new version and is left out')
                    continue
                if history.setdefault(key, digest) != digest:
                    raise ValueError(f'Republished version {key}')
                packages[suite].setdefault(name, {})[version] = path

    keep = set()
    rows = {'': [], '-unstable': []}
    platforms = {'bookworm': 'Debian 12', 'trixie': 'Debian 13',
                 'noble': 'Ubuntu 24.04', 'resolute': 'Ubuntu 26.04'}
    for suite, groups in packages.items():
        binary = root / 'dists' / suite / 'main' / 'binary-amd64'
        binary.mkdir(parents=True)
        index = binary / 'Packages'
        with index.open('wb') as out:
            for name, versions in sorted(groups.items()):
                ordered = []
                for v in versions:
                    i = next((i for i, old in enumerate(ordered)
                              if sp.call(['dpkg', '--compare-versions', v, 'gt', old]) == 0), len(ordered))
                    ordered.insert(i, v)
                platform = platforms[suite.removesuffix('-unstable')]
                href = versions[ordered[0]].relative_to(root).as_posix()
                rows['-unstable' if suite.endswith('-unstable') else ''].append(
                    f'<li>{platform} · <a href="{escape(href)}" download>{escape(name)} '
                    f'{escape(ordered[0])} (.deb)</a></li>')
                for version in ordered[:3]:
                    path = versions[version]
                    keep.add(path)
                    sp.run(['apt-ftparchive', 'packages', path.relative_to(root)],
                           cwd=root, stdout=out, check=True)
        with index.with_suffix('.gz').open('wb') as out:
            sp.run(['gzip', '-nc', index], stdout=out, check=True)
        dist = binary.parents[1]
        with (root / 'Release.tmp').open('wb') as out:
            for key, value in dict(Origin='Timox', Label='Timox', Suite=suite, Codename=suite,
                                   Architectures='amd64', Components='main').items():
                out.write(f'{key}: {value}\n'.encode())
            sp.run(['apt-ftparchive', 'release', '.'], cwd=dist, stdout=out, check=True)
        (root / 'Release.tmp').replace(dist / 'Release')
    for path in root.glob('pool/**/*.deb'):
        if path not in keep:
            path.unlink()
    if any('/' in k and not k.split('/')[0].endswith('-unstable') for k in history):
        if not any(packages[s] for s in SUITES):
            raise ValueError('All previously published stable packages disappeared')
    (root / 'history.json').write_text(json.dumps(history, sort_keys=True))
    page = root / 'index.html'
    html = page.read_text()
    for suffix, channel in [('', 'stable'), ('-unstable', 'unstable')]:
        start = html.index(f'<!-- {channel} -->')
        end = html.index(f'<!-- /{channel} -->', start)
        listing = '<ul>' + ''.join(rows[suffix]) + '</ul>' if rows[suffix] else 'No packages available.'
        html = html[:start] + listing + html[end:]
    page.write_text(html)


if __name__ == '__main__':
    build(Path(sys.argv[1]).resolve())
