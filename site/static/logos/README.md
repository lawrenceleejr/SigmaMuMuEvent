# Institutional marks

Downloaded from each institution's own brand site on 20 September 2026, not
from an image search, except where the table says otherwise. Every file has a
transparent background.

A mark here is someone else's trademark: it says who funded or hosted
something, so it goes up where that is true and comes down when it stops
being. Most of these foundations publish guidance on clear space and minimum
size; the files are stored at full size so a layout can respect it rather
than scale whatever is to hand.

| file | what it is | from |
| --- | --- | --- |
| `original/slac.png` | SLAC wordmark, 2130 × 633 | `www6.slac.stanford.edu` |
| `original/stanford-university-stacked.png` | Stanford University signature, stacked, 600 × 400 | `identity.stanford.edu` |
| `original/ut-knoxville-horizontal.png` | UT Knoxville lockup, horizontal, 2075 × 959 | `brand.utk.edu` |
| `original/ut-knoxville-stacked.png` | the same, centred, 1607 × 1273 | `brand.utk.edu` |
| `original/kavli-foundation.png` | The Kavli Foundation lockup, 1845 × 752 | supplied by the organisers |
| `trimmed/kavli-foundation.png` | the same, cropped to its own ink, 1634 × 536 | cropped here |
| `small/kavli-foundation.png` | the same at 20%, 369 × 150 | scaled here |
| `original/radiabeam.png` | RadiaBeam logo, colour, 371 × 88 | `radiabeam.com` media library, 2 Dec 2026 |
| `original/radiabeam-white.png` | the same, their reversed file, 588 × 140 | `radiabeam.com` |
| `vector/stanford-humsci.svg` | Stanford School of Humanities and Sciences lockup | `humsci.stanford.edu` theme |
| `vector/stanford-humsci-white.svg` | the same, their reversed file | `humsci.stanford.edu` theme |
| `original/stanford-humsci{,-white}.png` | 8× rasters of the two SVGs, 3456 × 352 | `render/logos-capture.mjs` |
| `original/stanford-physics.png` | Stanford Physics lockup as the department's site sets it, 5616 × 576 | `physics.stanford.edu`, captured |
| `original/stanford-physics-white.png` | the same with every colour white | captured |
| `original/utk-physics-astronomy.png` | UTK Physics & Astronomy, Power T and name as the department's site sets it, 3360 × 536 | `physics.utk.edu`, captured |

**Three caveats on the December additions.**

*RadiaBeam* publishes nothing larger than 371 pixels wide in colour. That is
fine on a screen, a slide or a row of logos, and good to about 1.2 inches
wide in print at 300 dpi; for a banner or a sign, ask RadiaBeam for vector
artwork.

*Stanford Physics* and *UTK Physics & Astronomy* do not publish a logo file
at all: each department's mark exists only as its website's header, set in
HTML. `render/logos-capture.mjs` captures that element from the live page in
the site's own fonts at eight times screen resolution, so the artwork is the
department's and nothing is redrawn -- but it is a web lockup, not a
print master. The print-ready unit signatures come from each brand office:
Stanford's identity site (SUNet login) and UTK's Logo Toolkit behind
`brand.utk.edu/logos/`. Neither can be fetched by a script.

The UTK department mark names the department but not the university -- the
Power T does that work for anyone who knows it. Beside institutions a
stranger may not recognise, the university lockup
(`ut-knoxville-horizontal.png`) may be the clearer choice, or both.

    node render/logos-capture.mjs   # recaptures the two department lockups
                                    # and rasterises vector/

`row/` holds the same marks trimmed to their own ink and scaled to sit
together: institutions publish their logos with different margins built in,
and a heavy single word set to the same height as a stacked lockup of small
type will shout over it. The weights in `render/logos.py` are judged against
the rendered row rather than calculated, because optical balance is not
arithmetic. 150px of ink on a 200px transparent canvas, so they can be laid
out by baseline.

`white/` holds reversed versions for the dark skin. SLAC and the Stanford
signature are one colour, so "the white version" has a single right answer:
every opaque pixel goes white and the existing alpha carries the
antialiasing. RadiaBeam and H&S publish their own reversed files, and those
are used as they are; Stanford Physics is its own lockup set in white, which
is how Stanford reverses every signature. Kavli and the UTK department mark
are two-colour and are not here, for the reason below.

**Tennessee is deliberately not in `white/`.** It is grey type beside an
orange square holding a white T; knocking that through is a design decision,
not a conversion, and getting it wrong on a partner row is worse than not
having it. UT publishes an official *Reversed on Dark* version — it is in the
UT Logo Toolkit linked from `brand.utk.edu/logos/`, behind their PhotoShelter
gallery, which needs a person rather than a script. Drop it in beside the
others as `white/ut-knoxville-horizontal.png` and it will match.

## Before using them

These are trademarks, not assets in the ordinary sense. Each institution sets
rules on clear space, minimum size, what may sit next to the mark and what may
be implied by it — a logo row that reads as endorsement rather than
affiliation is the usual trap. The three brand sites above carry the current
guidance, and for a meeting page listing participating institutions the
normal course is a quick check with each communications office.

    python3 render/logos.py        # rebuilds row/ and white/ from original/

`trimmed/` is for dropping a mark into a fixed width somewhere that is not
this site -- an Indico description, a slide. The published file carries about
11% of margin inside the image, so at a given display width the mark reads
smaller than the box it sits in; cropped to its ink it fills what it is given
and the surrounding space can be decided by whoever is laying it out. Nothing
is rescaled, so it is still the publisher's own artwork.

`small/` is the published file at a fifth of its size, for somewhere that
wants a ready-made small image rather than a large one constrained by an
attribute -- Indico's markdown editor, for one, which has no syntax for a
width. It is resampled with Lanczos from the full-size original, so it is
sharper than the same file squeezed by a browser, and small enough that
nobody downloads 87 KB to see 369 pixels.
