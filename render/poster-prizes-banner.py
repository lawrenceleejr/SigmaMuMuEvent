#!/usr/bin/env python3
"""The photo banner at the top of the USMCC2026 poster prize mail.

    python3 render/poster-prizes-banner.py

One image, like the recap banner, so a mail client or a paste cannot
rearrange it: the four winners in a single row across the mail's 512px
column, drawn at twice that, with cream gutters. The Beckwith photo is a
placeholder from another meeting until one from USMCC 2026 turns up.

Each tile is a crop box in the source (fractions of its width and height,
centre and zoom), so a tile can come in close on a face as well as frame
a wide shot. The Doherty frame came over-exposed and grey, so its levels
are stretched.
"""
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'site/static/photos/usmcc2026'
OUT = ROOT / 'site/static/photos/web/usmcc2026-poster-prizes-banner.jpg'
W, H, GAP = 1024, 300, 4
CREAM = (245, 240, 225)

# name, tile width, focus (fraction across, fraction down), zoom (1 = the
# largest crop that fits), stretch levels?
TILES = [                                   # alphabetical, as in the mail
    ('prize-beckwith', 256, (0.40, 0.42), 1.15, False),  # placeholder from another meeting
    ('prize-choi',     256, (0.45, 0.42), 1.35, False),
    ('prize-doherty',  250, (0.50, 0.48), 1.1, True),
    ('prize-zhang',    250, (0.46, 0.40), 1.35, False),
]

def tile(name, w, focus, zoom, stretch):
    im = ImageOps.exif_transpose(Image.open(SRC / f'{name}.jpg')).convert('RGB')
    if stretch:
        im = ImageOps.autocontrast(im, cutoff=(1, 0.5))
    target = w / H
    iw, ih = im.size
    if iw / ih > target:
        cw, ch = ih * target, ih
    else:
        cw, ch = iw, iw / target
    cw, ch = round(cw / zoom), round(ch / zoom)
    x = min(max(0, round(focus[0] * iw - cw / 2)), iw - cw)
    y = min(max(0, round(focus[1] * ih - ch / 2)), ih - ch)
    return im.crop((x, y, x + cw, y + ch)).resize((w, H), Image.LANCZOS)

assert sum(t[1] for t in TILES) + GAP * (len(TILES) - 1) == W, 'tiles do not fill the width'
banner = Image.new('RGB', (W, H), CREAM)
x = 0
for name, w, focus, zoom, stretch in TILES:
    banner.paste(tile(name, w, focus, zoom, stretch), (x, 0))
    x += w + GAP
banner.save(OUT, quality=82, optimize=True, progressive=True)
print(f'{OUT.relative_to(ROOT)}  {W}x{H}  ({OUT.stat().st_size // 1024} KB)')
