#!/usr/bin/env python3
"""The USMCC mark for the dark poster prize mail: the black mark inverted to
the mail's cream, on a transparent ground, no disc.

    python3 render/mail-mark-dark.py

Transparent because Outlook's dark mode repaints the near-black sheet a mid
grey, and an opaque ground then shows as a black square. The cream mark reads
on either.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'site/static/img/usmcc-logo-black.png'
OUT = ROOT / 'site/static/logos/mail/usmcc-mark-dark.png'
INK = (239, 233, 218)                            # #efe9da
SIZE, INSET = 384, 0.80                          # 4x the 96px slot

raw = Image.open(SRC).convert('RGBA')
alpha = raw.getchannel('A')
if alpha.getextrema()[0] == 255:                 # no transparency: take darkness as coverage
    alpha = raw.convert('L').point(lambda v: 255 - v)
mark = alpha.crop(alpha.getbbox())
scale = SIZE * INSET / max(mark.size)
mark = mark.resize((round(mark.width * scale), round(mark.height * scale)), Image.LANCZOS)

out = Image.new('RGBA', (SIZE, SIZE), INK + (0,))
out.paste(Image.new('RGBA', mark.size, INK + (255,)), ((SIZE - mark.width) // 2, (SIZE - mark.height) // 2), mark)
out.save(OUT, optimize=True)
print(f'{OUT.relative_to(ROOT)}  {SIZE}x{SIZE}  ({OUT.stat().st_size // 1024} KB)')
