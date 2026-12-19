#!/usr/bin/env python3
"""The photo banner at the top of the USMCC2026 poster prize mail.

    python3 render/poster-prizes-banner.py

One image, like the recap banner, so a mail client or a paste cannot
rearrange it. The four winners in alphabetical order, two to a row, each
photo at its own aspect ratio, whole unless ZOOM brings one closer. Each row's height is
whatever makes its two photos fill the mail's 512px column (drawn at twice
that), so the rows differ a little in height. The photos meet edge to edge.

The Doherty photo is the colour frame of the pair the organizers sent.
The Beckwith photo is from another meeting (none was found from USMCC
2026), so it gets a light grade to sit with the others.
"""
from pathlib import Path
import math
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'site/static/photos/usmcc2026'
OUT = ROOT / 'site/static/photos/web/usmcc2026-poster-prizes-banner.jpg'
W, GAP = 1024, 0   # no gutters: Outlook repaints the sheet, so no baked-in colour can match it
GROUND = (20, 19, 18)          # the dark mail sheet, #141312
STRETCH = set()
GRADE = {'prize-beckwith'}
# A closer view, keeping the photo's own aspect ratio: zoom factor and the
# point to centre on (fraction across, fraction down).
ZOOM = {'prize-doherty': (1.6, (0.44, 0.55))}   # bring Regan forward

def grade(im):
    """Lift a flat phone shot: levels, midtones up, a gentle S-curve, a touch
    warmer and more saturated, light sharpening."""
    im = ImageOps.autocontrast(im, cutoff=(0.5, 1.5), preserve_tone=True)
    def curve(i):
        v = (i / 255) ** 0.88
        v += 0.18 * (v - 0.5) * (1 - abs(2 * v - 1))
        return max(0, min(255, round(v * 255)))
    im = im.point([curve(i) for i in range(256)] * 3)
    r, g, b = im.split()
    r = r.point(lambda x: min(255, round(x * 1.02)))
    b = b.point(lambda x: round(x * 0.98))
    im = ImageEnhance.Color(Image.merge('RGB', (r, g, b))).enhance(1.12)
    return im.filter(ImageFilter.UnsharpMask(radius=2.5, percent=40, threshold=3))

ROWS = [['prize-beckwith', 'prize-choi'], ['prize-doherty', 'prize-zhang']]

def load(name):
    im = ImageOps.exif_transpose(Image.open(SRC / f'{name}.jpg')).convert('RGB')
    if name in ZOOM:
        z, (fx, fy) = ZOOM[name]
        cw, ch = round(im.width / z), round(im.height / z)
        x = min(max(0, round(fx * im.width - cw / 2)), im.width - cw)
        y = min(max(0, round(fy * im.height - ch / 2)), im.height - ch)
        im = im.crop((x, y, x + cw, y + ch))
    if name in GRADE:
        return grade(im)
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
banner = Image.new("RGB", (W, H), GROUND)
y = 0
for r in rows:
    x = 0
    for im in r:
        banner.paste(im, (x, y))
        x += im.width + GAP
    y += r[0].height + GAP
banner.save(OUT, quality=82, optimize=True, progressive=True)
print(f'{OUT.relative_to(ROOT)}  {W}x{H}  ({OUT.stat().st_size // 1024} KB)')
