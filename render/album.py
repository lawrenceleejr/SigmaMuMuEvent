#!/usr/bin/env python3
"""Read the meeting's shared Google Photos album into site/data/album.json.

    python3 render/album.py

The slideshow on /bg2 shows this album. Google gives a shared album no
public API and will not let its page be framed by another site, but the
share page itself carries every photo's address and size in its own
markup, and those addresses serve the image at any size asked for
(".../pw/<id>=w1920-h1080"). So this reads the share page and keeps the
list; the page asks Google for each photo at the size of the screen.

The album's share link is read from site/content/bg2.md (album_url), so
there is one place to change it. The list is committed; run this again and
push to bring in photos added to the album since. Only the standard
library, so it could also run in the deploy workflow before each build. If
Google is unreachable or the page has changed shape, the file is left as it
was.
"""
import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'site/content/bg2.md'
OUT = ROOT / 'site/data/album.json'
UA = ('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/131 Safari/537.36')

m = re.search(r'^\s*album_url:\s*"([^"]+)"', SRC.read_text(), re.M)
if not m:
    print('no album_url in bg2.md; nothing to do')
    sys.exit(0)
url = m.group(1)

try:
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'en'})
    with urllib.request.urlopen(req, timeout=30) as r:
        page = r.read().decode('utf-8', 'replace')
except Exception as e:                       # keep the last good list
    print(f'album: could not fetch ({e}); keeping {OUT.name} as it is')
    sys.exit(0)

# Each photo appears as ["https://lh3.googleusercontent.com/pw/<id>",w,h,...];
# the album's cover repeats one of them, so keep each address once, in order.
photos, seen = [], set()
for u, w, h in re.findall(r'\["(https://lh3\.googleusercontent\.com/pw/[A-Za-z0-9_\-]+)",(\d+),(\d+)', page):
    if u in seen:
        continue
    seen.add(u)
    photos.append({'u': u, 'w': int(w), 'h': int(h)})

if not photos:
    print(f'album: no photos found on the page; keeping {OUT.name} as it is')
    sys.exit(0)

# The code beside the slideshow (bg2's qr_url, falling back to the album).
# segno is not in the standard library; where it is missing the committed
# code stays.
q = re.search(r'^\s*qr_url:\s*"([^"]+)"', SRC.read_text(), re.M)
try:
    import segno
    segno.make(q.group(1) if q else url, error='m').save(str(ROOT / 'site/static/img/bg2-qr.svg'),
        kind='svg', scale=10, border=2, dark='#201e1d', light='#f5f0e1', xmldecl=False, omitsize=True)
except ImportError:
    pass

title = re.search(r'<title>(.*?) - Google Photos</title>', page)
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps({'title': title.group(1) if title else '', 'photos': photos},
                          indent=1) + '\n')
print(f'album: {len(photos)} photos -> {OUT.relative_to(ROOT)}')
