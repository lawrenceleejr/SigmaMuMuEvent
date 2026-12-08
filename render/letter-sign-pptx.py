#!/usr/bin/env python3
"""Editable letter-sign templates for the USMCC meeting, as slides.

    node render/letter-sign.mjs          # first: the backgrounds
    python3 render/letter-sign-pptx.py

Writes out/usmcc-2026-letter-sign-portrait.pptx and -landscape.pptx. They
open in PowerPoint, Keynote, and Google Slides (File > Import, or upload to
Drive and open with Slides).

The background -- the band with the mark and the name, the footer, the dark
ground -- is on the slide master, not on the slide, so it cannot be nudged
or deleted by someone typing a sign. Each slide carries one text box over
the empty middle, anchored to its vertical centre, so a one-line sign and a
four-line one both sit in the middle without anyone measuring. Duplicate the
slide for each sign and print. The box is placed from the .json the renderer
writes beside each background, so the two cannot drift apart.

The type is Archivo, the site's face. Google Slides has it built in; for
PowerPoint or Keynote install it from fonts.google.com/specimen/Archivo or
they will substitute.
"""
import json
from pathlib import Path

from lxml import etree
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.text import MSO_ANCHOR, MSO_AUTO_SIZE, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Emu, Inches, Pt

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'out'
FONT = 'Archivo'

SLIDES = [
    # (headline, detail) -- the first is a worked example, the second is the
    # one to copy.
    ('Registration', 'Second door on the left →'),
    ('Headline', 'A detail line, if it needs one'),
]
NOTES = ('Duplicate a slide for each sign. Type over the two lines; delete the '
         'second if the sign needs only one. Keep words inside the dark middle '
         '-- the band and the footer are the background, on the master. '
         'Print at 100%, no scaling. An office printer leaves a thin white rim '
         'at the edge; nothing important is near it.')


def rgb(hex_):
    return RGBColor.from_string(hex_.lstrip('#').upper())


def master_background(prs, image):
    """Put the background image on the slide master, stretched to the page."""
    master = prs.slide_master
    _, rid = master.part.get_or_add_image_part(str(image))
    csld = master._element.find(qn('p:cSld'))
    old = csld.find(qn('p:bg'))
    if old is not None:
        csld.remove(old)
    bg = etree.SubElement(csld, qn('p:bg'))
    csld.remove(bg)
    csld.insert(0, bg)
    bgpr = etree.SubElement(bg, qn('p:bgPr'))
    fill = etree.SubElement(bgpr, qn('a:blipFill'), dpi='0', rotWithShape='1')
    etree.SubElement(fill, qn('a:blip'), {qn('r:embed'): rid})
    etree.SubElement(fill, qn('a:srcRect'))
    etree.SubElement(etree.SubElement(fill, qn('a:stretch')), qn('a:fillRect'))
    etree.SubElement(bgpr, qn('a:effectLst'))


def style(run, size_pt, colour, bold):
    f = run.font
    f.name = FONT
    f.size = Pt(size_pt)
    f.bold = bold
    f.color.rgb = rgb(colour)


# The headline's size, by orientation. At 90 pt a portrait sheet's 7.3 in
# holds "Registration" with nothing to spare, so a slightly wider substitute
# face -- or any longer word -- breaks it mid-word. 72 pt still has 0.72 in of
# cap height, readable from about seven feet; landscape has the width for 90.
HEAD_PT = {'portrait': 72, 'landscape': 90}

for orient in ('portrait', 'landscape'):
    geo = json.loads((OUT / f'usmcc-2026-letter-{orient}.json').read_text())
    w, h = geo['page']
    c, col = geo['clear'], geo['colours']

    prs = Presentation()
    prs.slide_width, prs.slide_height = Inches(w), Inches(h)
    master_background(prs, OUT / f'usmcc-2026-letter-{orient}.png')
    blank = prs.slide_layouts[6]

    for head, detail in SLIDES:
        slide = prs.slides.add_slide(blank)
        box = slide.shapes.add_textbox(Inches(c['x']), Inches(c['y']), Inches(c['w']), Inches(c['h']))
        box.name = 'Sign text'
        tf = box.text_frame
        tf.word_wrap = True
        tf.auto_size = MSO_AUTO_SIZE.NONE
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Emu(0)

        p = tf.paragraphs[0]
        p.alignment = PP_ALIGN.LEFT
        p.line_spacing = 1.0
        style(p.add_run(), HEAD_PT[orient], col['ink'], True)
        p.runs[0].text = head
        # The detail line, for someone who has already stopped.
        q = tf.add_paragraph()
        q.alignment = PP_ALIGN.LEFT
        q.space_before = Pt(22)
        q.line_spacing = 1.15
        style(q.add_run(), 30, col['soft'], False)
        q.runs[0].text = detail

        slide.notes_slide.notes_text_frame.text = NOTES

    dst = OUT / f'usmcc-2026-letter-sign-{orient}.pptx'
    prs.save(dst)
    print(f'{dst}  {w} x {h} in, {len(SLIDES)} slides')
