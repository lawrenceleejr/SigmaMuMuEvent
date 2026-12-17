#!/usr/bin/env python3
"""The photo banner at the top of the USMCC2026 recap mail.

    python3 render/recap-banner.py

One image rather than a grid of eight, because a mail client or a paste
will rearrange a table of images and cannot rearrange a picture. Two rows
of four across the mail's 512px column, drawn at twice that for sharp
screens, with cream gutters so the tiles sit on the sheet they are pasted
into. The tunnel tour, the one portrait, anchors the top left, and the wide
frames take the large tiles. Each tile
is cropped about a chosen point so the faces stay in.

The sources are the organizers' favourites, kept at 2000px in
site/static/photos/usmcc2026/, plus two crowd shots from the shared album
(#104, the panel from the full room, and #71, a packed parallel session) so
the banner shows the meeting as well as its people. Eight tiles, four
to a row.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'site/static/photos/usmcc2026'
OUT = ROOT / 'site/static/photos/web/usmcc2026-banner.jpg'
W, ROW, GAP = 1024, 250, 4
CREAM = (245, 240, 225)

# name, tile width, focus (fraction across, fraction down) -- widths in each
# row add up to W less the three gutters.
ROWS = [
    [('tunnel', 167, (0.5, 0.5)), ('hfofo', 375, (0.5, 0.5)),
     ('vr', 200, (0.59, 0.45)), ('fusion', 270, (0.55, 0.5))],
    # people and crowds alternate, so the two full rooms are not side by side
    [('panel-crowd', 270, (0.5, 0.5)), ('peskin', 260, (0.55, 0.45)),
     ('room', 212, (0.45, 0.55)), ('rf', 270, (0.6, 0.45))],
]

def tile(name, w, h, focus):
    im = Image.open(SRC / f'{name}.jpg').convert('RGB')
    target = w / h
    iw, ih = im.size
    if iw / ih > target:                       # too wide: crop the sides
        cw, ch = round(ih * target), ih
    else:                                      # too tall: crop top and bottom
        cw, ch = iw, round(iw / target)
    x = min(max(0, round(focus[0] * iw - cw / 2)), iw - cw)
    y = min(max(0, round(focus[1] * ih - ch / 2)), ih - ch)
    return im.crop((x, y, x + cw, y + ch)).resize((w, h), Image.LANCZOS)

H = ROW * len(ROWS) + GAP * (len(ROWS) - 1)
banner = Image.new('RGB', (W, H), CREAM)
for r, row in enumerate(ROWS):
    assert sum(w for _, w, _ in row) + GAP * (len(row) - 1) == W, f'row {r} does not fill the width'
    x, y = 0, r * (ROW + GAP)
    for name, w, focus in row:
        banner.paste(tile(name, w, ROW, focus), (x, y))
        x += w + GAP
banner.save(OUT, quality=82, optimize=True, progressive=True)
print(f'{OUT.relative_to(ROOT)}  {W}x{H}  ({OUT.stat().st_size // 1024} KB)')
