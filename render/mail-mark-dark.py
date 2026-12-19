#!/usr/bin/env python3
"""The USMCC mark for the dark poster prize mail: the black mark inverted to
the mail's cream, on the mail's own near-black, no disc.

    python3 render/mail-mark-dark.py

Opaque rather than transparent: on the dark sheet the ground is the sheet and
cannot be seen, and if a client (the Gmail iPhone app) lightens the sheet
anyway, the mark still reads as a small dark tile instead of vanishing.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'site/static/img/usmcc-logo-black.png'
OUT = ROOT / 'site/static/logos/mail/usmcc-mark-dark.png'
INK, GROUND = (239, 233, 218), (20, 19, 18)      # #efe9da on #141312
SIZE, INSET = 384, 0.80                          # 4x the 96px slot

raw = Image.open(SRC).convert('RGBA')
alpha = raw.getchannel('A')
if alpha.getextrema()[0] == 255:                 # no transparency: take darkness as coverage
    alpha = raw.convert('L').point(lambda v: 255 - v)
mark = alpha.crop(alpha.getbbox())
scale = SIZE * INSET / max(mark.size)
mark = mark.resize((round(mark.width * scale), round(mark.height * scale)), Image.LANCZOS)

out = Image.new('RGB', (SIZE, SIZE), GROUND)
out.paste(Image.new('RGB', mark.size, INK), ((SIZE - mark.width) // 2, (SIZE - mark.height) // 2), mark)
out.save(OUT, optimize=True)
print(f'{OUT.relative_to(ROOT)}  {SIZE}x{SIZE}  ({OUT.stat().st_size // 1024} KB)')
