#!/usr/bin/env python3
"""The photo banner at the top of the USMCC2026 poster prize mail.

    python3 render/poster-prizes-banner.py

One image, like the recap banner, so a mail client or a paste cannot
rearrange it. The four winners in alphabetical order, two to a row, each
photo whole: no cropping, at its own aspect ratio. Each row's height is
whatever makes its two photos fill the mail's 512px column (drawn at twice
that), so the rows differ a little in height. Cream gutters between.

The Doherty frame came over-exposed and grey, so its levels are stretched.
The Beckwith photo is a placeholder from another meeting until one from
USMCC 2026 turns up.
"""
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'site/static/photos/usmcc2026'
OUT = ROOT / 'site/static/photos/web/usmcc2026-poster-prizes-banner.jpg'
W, GAP = 1024, 4
CREAM = (245, 240, 225)
STRETCH = {'prize-doherty'}

ROWS = [['prize-beckwith', 'prize-choi'], ['prize-doherty', 'prize-zhang']]

def load(name):
    im = ImageOps.exif_transpose(Image.open(SRC / f'{name}.jpg')).convert('RGB')
    return ImageOps.autocontrast(im, cutoff=(1, 0.5)) if name in STRETCH else im

rows = []
for names in ROWS:
    ims = [load(n) for n in names]
    aspects = [im.width / im.height for im in ims]
    h = (W - GAP * (len(ims) - 1)) / sum(aspects)
    ws = [round(a * h) for a in aspects]
    ws[-1] = W - GAP * (len(ims) - 1) - sum(ws[:-1])   # absorb rounding
    rows.append([im.resize((w, round(h)), Image.LANCZOS) for im, w in zip(ims, ws)])

H = sum(r[0].height for r in rows) + GAP * (len(rows) - 1)
banner = Image.new('RGB', (W, H), CREAM)
y = 0
for r in rows:
    x = 0
    for im in r:
        banner.paste(im, (x, y))
        x += im.width + GAP
    y += r[0].height + GAP
banner.save(OUT, quality=82, optimize=True, progressive=True)
print(f'{OUT.relative_to(ROOT)}  {W}x{H}  ({OUT.stat().st_size // 1024} KB)')
