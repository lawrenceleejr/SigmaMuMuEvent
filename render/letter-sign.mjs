#!/usr/bin/env node
/* Letter-size signs for the USMCC meeting: a dark background with the
 * meeting's identity in a slim band at the top and bottom and the middle left
 * empty for whoever is making the sign -- "Registration", "Parallel B ->",
 * "Posters upstairs".
 *
 *   node render/letter-sign.mjs            # portrait and landscape
 *
 * Writes, for each orientation:
 *   out/usmcc-2026-letter-<o>.png / .pdf   the background, 300 dpi, blank middle
 *   out/usmcc-2026-letter-<o>-example.png  the same with a sample message, to
 *                                          show the scale a message wants
 *   out/usmcc-2026-letter-<o>.json         where the empty middle is, in
 *                                          inches, for render/letter-sign-pptx.py
 *
 * The identity is small on purpose. On the sandwich board the name is the
 * message; on a letter sheet taped to a door the message is what is written
 * in the middle, and the band only has to say whose sign it is. Everything is
 * held 0.6 in inside the trim: an office printer will not print the outer
 * quarter inch, so the dark ground ends in a thin white rim there, and nothing
 * that matters may sit in it.
 *
 * The Feynman field is never behind a word. It lives in the top band only,
 * to the right of the name, and fades out above the rule: the small title
 * line and the footer were set over it first and lost to its strands, the
 * way the donation flyer's footer did. Words on flat ground read.
 */
import { chromium } from 'playwright-core';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const DPI = 300, IN = DPI;
const PAPER = '#141312', INK = '#efe9da', MUTED = '#9b948a', SOFT = '#cfc7b8', ACCENT = '#ff5230';
const M = 0.6;                      // the safe margin, inches

const chromePath = process.env.CHROME || await (async () => {
  for (const d of (await readdir('/opt/pw-browsers').catch(() => []))
       .filter(x => x.startsWith('chromium-')).sort().reverse())
    for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const p = `/opt/pw-browsers/${d}/${sub}`;
      if (await readFile(p).then(() => true, () => false)) return p;
    }
})();
const dataURI = async (p, mime) => `data:${mime};base64,${(await readFile(p)).toString('base64')}`;
const fieldURI = await dataURI(resolve(ROOT, 'site/static/img/field-still-dark.png'), 'image/png');
const markURI = `data:image/png;base64,${Buffer.from(await fetch(
  'https://www.muoncollider.us/resources/USMCCLogo_white.png').then(r => r.arrayBuffer())).toString('base64')}`;
const fontDir = resolve(ROOT, 'site/static/fonts');
let fontCss = await readFile(resolve(fontDir, 'fonts.css'), 'utf8');
for (const f of [...new Set([...fontCss.matchAll(/url\('([^']+)'\)/g)].map(m => m[1]))])
  fontCss = fontCss.split(`url('${f}')`).join(`url('${await dataURI(resolve(fontDir, f), 'font/woff2')}')`);

/* The sample message: the size a real one wants, matching the slide template
   (72 pt portrait, 90 pt landscape -- 0.72 and 0.9 in of cap height, read
   from seven and nine feet). The line under it is for someone who has
   already stopped. */
const SAMPLE = { head: 'Registration', sub: 'Second door on the left&nbsp;&rarr;' };

function page(wIn, hIn, example) {
  const W = wIn * IN, H = hIn * IN;
  const band = 1.75, foot = 0.95;   // inches of the top and bottom bands
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${fontCss}
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: ${PAPER}; }
.sheet { position: relative; width: ${W}px; height: ${H}px; background: ${PAPER}; color: ${INK};
  font-family: Archivo, 'Helvetica Neue', Arial, sans-serif; }
.field { position: absolute; inset: 0; opacity: 0.38;
  background: url('${fieldURI}') center / cover no-repeat;
  /* down: the band, gone before the rule; across: clear of the name */
  -webkit-mask-image: linear-gradient(to bottom, #000 0, #000 ${band * 0.5 * IN}px, transparent ${(band - 0.05) * IN}px),
                      linear-gradient(to right, transparent ${5.7 * IN}px, #000 ${7.1 * IN}px);
  -webkit-mask-composite: source-in;
          mask-image: linear-gradient(to bottom, #000 0, #000 ${band * 0.5 * IN}px, transparent ${(band - 0.05) * IN}px),
                      linear-gradient(to right, transparent ${5.7 * IN}px, #000 ${7.1 * IN}px);
          mask-composite: intersect;
}
.head { position: absolute; left: ${M * IN}px; right: ${M * IN}px; top: ${M * IN}px;
  display: flex; align-items: center; gap: ${0.22 * IN}px; }
.mark { width: ${0.82 * IN}px; height: ${0.82 * IN}px; display: block; flex: none; }
.name { display: flex; flex-direction: column; gap: ${0.06 * IN}px; }
.wordmark { font-size: ${0.4 * IN}px; font-weight: 700; letter-spacing: 0.08em; line-height: 1; }
.title { font-size: ${0.13 * IN}px; font-weight: 700; letter-spacing: 0.12em;
  text-transform: uppercase; color: ${SOFT}; line-height: 1.2; }
.rule { position: absolute; left: ${M * IN}px; right: ${M * IN}px; top: ${band * IN}px;
  height: ${0.028 * IN}px; background: ${ACCENT}; }
.foot { position: absolute; left: ${M * IN}px; right: ${M * IN}px; bottom: ${M * IN}px;
  display: flex; justify-content: space-between; align-items: baseline; gap: ${0.3 * IN}px;
  font-size: ${0.14 * IN}px; letter-spacing: 0.06em; }
.when { font-weight: 700; text-transform: uppercase; }
.url { color: ${MUTED}; letter-spacing: 0.02em; }
.clear { position: absolute; left: ${M * IN}px; right: ${M * IN}px;
  top: ${(band + 0.5) * IN}px; bottom: ${(M + 0.14 + 0.55) * IN}px;
  display: flex; flex-direction: column; justify-content: center; }
.msg-head { font-size: ${(wIn < hIn ? 1.0 : 1.25) * IN}px; font-weight: 800; letter-spacing: -0.02em; line-height: 1.02; }
.msg-sub { font-size: ${0.42 * IN}px; font-weight: 600; line-height: 1.25; color: ${SOFT};
  margin-top: ${0.3 * IN}px; }
</style></head><body><div class="sheet">
  <div class="field"></div>
  <div class="head">
    <img class="mark" src="${markURI}" alt="">
    <div class="name"><div class="wordmark">USMCC2026</div>
      <div class="title">US Muon Collider Collaboration Meeting</div></div>
  </div>
  <div class="rule"></div>
  <div class="clear">${example ? `<div class="msg-head">${SAMPLE.head}</div><div class="msg-sub">${SAMPLE.sub}</div>` : ''}</div>
  <div class="foot"><span class="when">Stanford &middot; December 13&ndash;16, 2026</span>
    <span class="url">indico.muoncollider.us/e/usmcc2026</span></div>
</div></body></html>`;
}

await mkdir(resolve(ROOT, 'out'), { recursive: true });
const browser = await chromium.launch({ executablePath: chromePath });
for (const [o, wIn, hIn] of [['portrait', 8.5, 11], ['landscape', 11, 8.5]]) {
  for (const example of [false, true]) {
    const pg = await browser.newPage({ viewport: { width: wIn * IN, height: hIn * IN } });
    await pg.setContent(page(wIn, hIn, example));
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForTimeout(300);
    if (!await pg.evaluate(() => document.fonts.check('700 40px Archivo'))) {
      console.error('Archivo did not load; refusing to write'); process.exit(1);
    }
    const base = resolve(ROOT, `out/usmcc-2026-letter-${o}${example ? '-example' : ''}`);
    await writeFile(base + '.png', await pg.locator('.sheet').screenshot());
    if (!example) {
      // where the middle is, for the slide template
      const box = await pg.evaluate(() => {
        const r = document.querySelector('.clear').getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      });
      const inch = v => +(v / IN).toFixed(3);
      await writeFile(base + '.json', JSON.stringify({ page: [wIn, hIn],
        clear: { x: inch(box.x), y: inch(box.y), w: inch(box.w), h: inch(box.h) },
        colours: { ink: INK, soft: SOFT, accent: ACCENT, paper: PAPER } }, null, 2) + '\n');
      await new Promise((ok, no) => {
        const p = spawn('python3.13', ['-c', `
import img2pdf, sys
w, h = img2pdf.in_to_pt(float(sys.argv[3])), img2pdf.in_to_pt(float(sys.argv[4]))
open(sys.argv[2], 'wb').write(img2pdf.convert(sys.argv[1], layout_fun=img2pdf.get_layout_fun((w, h))))
`, base + '.png', base + '.pdf', String(wIn), String(hIn)], { stdio: 'inherit' });
        p.on('exit', c => c === 0 ? ok() : no(new Error('pdf ' + c)));
      });
      console.log(`${base}.png/.pdf  middle ${inch(box.w)} x ${inch(box.h)} in at (${inch(box.x)}, ${inch(box.y)})`);
    } else console.log(`${base}.png`);
    await pg.close();
  }
}
await browser.close();
