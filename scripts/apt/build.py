"""Build the unsigned tree in a clean Pages staging directory."""
import hashlib
import json
import re
import subprocess as sp
import sys
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import urlopen

SUITES = ('bookworm', 'trixie', 'noble', 'resolute')
SOURCES = {
    'TimoxVasio': ('SHA256SUMS.txt', [
        (r'timox-pwar_[\w.+~-]+_amd64[.]deb', 'timox-pwar', SUITES),
        (r'timoxvasio-pwar_[a-zA-Z0-9_.+~-]+_amd64[.]deb', 'timoxvasio-pwar', SUITES),
        (r'timoxvasio-sdk_[\w.+~-]+_amd64[.]deb', 'timoxvasio-sdk', SUITES)]),
    'SCMixer': ('SHA256SUMS', [
        (r'SCMixer-[\d.]+-debian13-amd64[.]deb', 'scmixer', ('trixie',)),
        (r'SCMixer-[\d.]+-ubuntu26\.04-amd64[.]deb', 'scmixer', ('resolute',))])
}


def fetch(url):
    with urlopen(url, timeout=90) as response:
        return response.read()


def releases(repo):
    page = 1
    while True:
        batch = json.loads(fetch(f'https://api.github.com/repos/timox/{repo}/releases?per_page=100&page={page}'))
        for release in batch:
            if release['published_at'] and not release['draft'] and not release['prerelease']:
                yield {a['name']: a['browser_download_url'] for a in release['assets']}
        if len(batch) < 100:
            return
        page += 1


def build(root):
    try:
        history = json.loads(fetch('https://timox.github.io/apt/history.json'))
    except HTTPError as error:
        if error.code != 404:
            raise
        history = {}
    packages = {suite: {} for suite in SUITES}
    for repo, (checksum, rules) in SOURCES.items():
        for assets in releases(repo):
            sums = None
            for filename, url in assets.items():
                for pattern, name, suites in rules:
                    if not re.fullmatch(pattern, filename, re.ASCII) or not filename.endswith('.deb'):
                        continue
                    if sums is None:
                        sums = fetch(assets[checksum]).decode('utf-8-sig')
                    matches = re.findall(r'(?m)^([a-fA-F0-9]{64})[ \t]+\*?(?:\./)?' +
                                         re.escape(filename) + r'\r?$', sums)
                    if len(matches) != 1:
                        raise ValueError(f'Invalid checksum list for {filename}')
                    digest = matches[0].lower()
                    path = root / 'pool' / 'main' / name / filename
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
                        key = f'{suite}/{name}/{version}'
                        if history.setdefault(key, digest) != digest:
                            raise ValueError(f'Republished version {key}')
                        packages[suite].setdefault(name, {})[version] = path

    keep = set()
    rows = []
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
                rows.append(f'<li>{suite} · {name} {ordered[0]}</li>')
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
    if history and not keep:
        raise ValueError('All previously published packages disappeared')
    (root / 'history.json').write_text(json.dumps(history, sort_keys=True))
    page = root / 'index.html'
    listing = '<ul>' + ''.join(rows) + '</ul>' if rows else 'No stable packages have been published yet.'
    page.write_text(page.read_text().replace('Waiting for the first signed index.', listing))


if __name__ == '__main__':
    build(Path(sys.argv[1]).resolve())
