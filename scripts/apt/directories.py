"""Generate static browse pages after signing. GitHub Pages has no autoindex."""
import hashlib
from html import escape
from pathlib import Path
import sys

def render(root, folder):
    links = []
    for path in sorted(folder.iterdir()):
        if path.name == 'index.html':
            continue
        if path.is_dir():
            render(root, path)
        else:
            title = escape(str(path.relative_to(folder)))
            links.append(f'<li><a href="{title}">{title}</a></li>')
    if folder.name == 'pool' and folder.parent == root:
        links = []
        for deb in sorted(folder.rglob('*.deb')):
            title = escape(str(deb.relative_to(folder)))
            digest = hashlib.sha256(deb.read_bytes()).hexdigest()
            links.append(f'<li><a download href="{title}">{title}</a><br>SHA256 <code>{digest}</code></li>')
    else:
        for path in sorted(folder.iterdir()):
            if path.is_dir():
                name = escape(path.name)
                links.append(f'<li><a href="{name}/">{name}/</a></li>')
    heading = escape(str(folder.relative_to(root)))
    content = '<ul>' + ''.join(links) + '</ul>' if links else '<p>No packages available.</p>'
    (folder / 'index.html').write_text(f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>timox / apt / {heading}</title><link rel="stylesheet" href="/assets/home.css">
<style>main{{max-width:72rem;margin:5vh auto;padding:1rem;overflow-wrap:anywhere}}li{{margin:1rem 0}}code{{color:var(--muted)}}</style></head>
<body><main><a href="/apt/">← Linux packages and installation</a><h1>apt / {heading}</h1>
<p>Published packages are under main. Draft builds are under unstable or in suites ending in -unstable.</p>
{content}</main></body></html>""")

if __name__ == '__main__':
    root = Path(sys.argv[1])
    for name in ('pool', 'dists'):
        (root / name).mkdir(exist_ok=True)
        render(root, root / name)
