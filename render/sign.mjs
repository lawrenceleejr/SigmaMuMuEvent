#!/usr/bin/env node
/* The sandwich-board sign: 24 x 36 inches, portrait, in the meeting's dark
 * skin, with the middle left empty for letter pages taped up on the day.
 *
 *   node render/sign.mjs                      # USMCC2026, 150 dpi
 *   node render/sign.mjs --event smm          # the alumni reunion, cream
 *   node render/sign.mjs --dpi 200 --audit
 *
 * The empty middle is the point of the thing, so it is sized before anything
 * else and the two printed blocks take what is left: 20 x 15 inches holds two
 * letter sheets side by side in portrait (17 x 11) with an inch of air around
 * them, or three across in landscape. The field is masked out of it, because
 * a sheet of A4 taped over a Feynman diagram looks like a mistake and a sheet
 * taped onto flat ground looks like a plan.
 *
 * 150 dpi, not 300: this is read from across a corridor, large-format printers
 * rasterise at about that, and 300 would make a 77-megapixel file nobody can
 * open. The PDF beside the PNG is the one to hand a printer -- same pixels,
 * losslessly wrapped, with the page box set to the real 24 x 36 inches so no
 * one has to guess the scale.
 */
import { chromium } from 'playwright-core';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const a = process.argv.slice(2);
const num = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : Number(a[i + 1]); };
const str = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };

const EVENT = str('event', 'usmcc');
const DPI = num('dpi', 150);
const IN_W = num('w', 24), IN_H = num('h', 36);
const W = Math.round(IN_W * DPI), H = Math.round(IN_H * DPI);
const IN = DPI;                       // one inch, in pixels

const EVENTS = {
  usmcc: {
    slug: 'usmcc-2026', dark: true,
    wordmark: 'USMCC2026',
    title: 'US Muon Collider<br>Collaboration Meeting',
    when: 'Stanford &middot; December 13&ndash;16, 2026',
    url: 'https://indico.muoncollider.us/e/usmcc2026',
    urlText: 'indico.muoncollider.us/e/usmcc2026',
  },
  smm: {
    slug: 'sigmamumu', dark: false,
    wordmark: '&#963;&#956;&#956;',
    title: 'A Particle Physics<br>Alumni Reunion',
    when: 'Sunday, December 13, 2026 &middot; 4:30&ndash;6:30 p.m.',
    url: 'https://hepalumni.muoncollider.us',
    urlText: 'hepalumni.muoncollider.us',
  },
};
const E = EVENTS[EVENT];
if (!E) { console.error(`unknown --event ${EVENT}`); process.exit(1); }
const DARK = a.includes('--light') ? false : E.dark;

const PAPER = DARK ? '#141312' : '#f5f0e1';
const INK = DARK ? '#efe9da' : '#201e1d';
const MUTED = DARK ? '#9b948a' : '#605d5d';
const ACCENT = DARK ? '#ff5230' : '#ec3013';
const FIELD = DARK ? 'field-still-dark.png' : 'field-still.png';
const MARK = DARK
  ? 'https://www.muoncollider.us/resources/USMCCLogo_white.png'
  : 'https://www.muoncollider.us/resources/USMCCLogo_black.png';
const OUT = resolve(ROOT, str('out', `out/${E.slug}-sign-${IN_W}x${IN_H}in.png`));

const chromePath = process.env.CHROME || await (async () => {
  const { readdir } = await import('node:fs/promises');
  const dirs = (await readdir('/opt/pw-browsers').catch(() => []))
    .filter(d => d.startsWith('chromium-')).sort().reverse();
  for (const d of dirs) for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
    const p = `/opt/pw-browsers/${d}/${sub}`;
    if (await readFile(p).then(() => true, () => false)) return p;
  }
})();

const dataURI = async (p, mime) =>
  `data:${mime};base64,${(await readFile(p)).toString('base64')}`;
const fieldURI = await dataURI(resolve(ROOT, 'site/static/img', FIELD), 'image/png');
const markURI = `data:image/png;base64,${Buffer.from(
  await fetch(MARK).then(r => r.arrayBuffer())).toString('base64')}`;

/* The code is 5 inches, which is the whole reason this is not a badge's QR
 * scaled up: a phone reads a code from about ten times its width, so five
 * inches is readable from four feet -- someone walking past, without crouching
 * at the board. */
const qrSvg = await new Promise((ok, no) => {
  const p = spawn('python3.13', ['-c', `
import segno, sys
segno.make(sys.argv[1], error='m').save(sys.stdout.buffer, kind='svg',
    scale=10, border=2, dark='${DARK ? '#141312' : '#f5f0e1'}', light='${DARK ? '#efe9da' : '#201e1d'}')
`, E.url], { stdio: ['ignore', 'pipe', 'inherit'] });
  const out = [];
  p.stdout.on('data', d => out.push(d));
  p.on('exit', c => c === 0 ? ok(Buffer.concat(out)) : no(new Error('qr failed: ' + c)));
});
const qrURI = `data:image/svg+xml;base64,${qrSvg.toString('base64')}`;

const fontDir = resolve(ROOT, 'site/static/fonts');
let fontCss = await readFile(resolve(fontDir, 'fonts.css'), 'utf8');
for (const f of [...new Set([...fontCss.matchAll(/url\('([^']+)'\)/g)].map(m => m[1]))])
  fontCss = fontCss.split(`url('${f}')`).join(`url('${await dataURI(resolve(fontDir, f), 'font/woff2')}')`);

/* Every measure below is in inches, because that is what the thing is: a
 * 24-inch board, a letter page, an arm's reach. MARGIN is where a sandwich
 * board's frame stops gripping. */
const M = 1.5, CLEAR_W = 20, CLEAR_H = 15;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${fontCss}
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: ${PAPER}; }
.sign { position: relative; width: ${W}px; height: ${H}px; background: ${PAPER};
  font-family: Archivo, 'Helvetica Neue', Arial, sans-serif; color: ${INK};
  display: flex; flex-direction: column; align-items: center;
  padding: ${M * IN}px ${M * IN}px; }
/* The field, cut away from the middle: a page taped over a Feynman diagram
   looks like a mistake; taped onto flat ground it looks like a plan. */
.field { position: absolute; inset: 0; opacity: ${DARK ? 0.5 : 0.42};
  background: url('${fieldURI}') center / cover no-repeat;
  -webkit-mask-image: linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 17%,
    rgba(0,0,0,0) 26%, rgba(0,0,0,0) 70%, rgba(0,0,0,1) 79%, rgba(0,0,0,1) 100%);
          mask-image: linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 17%,
    rgba(0,0,0,0) 26%, rgba(0,0,0,0) 70%, rgba(0,0,0,1) 79%, rgba(0,0,0,1) 100%);
}
.head, .foot { position: relative; width: 100%; text-align: center; }
.mark { width: ${3.6 * IN}px; height: ${3.6 * IN}px; display: block; margin: 0 auto; }
.wordmark { font-size: ${1.9 * IN}px; font-weight: 700; letter-spacing: 0.08em;
  line-height: 1; margin-top: ${0.5 * IN}px; }
.title { font-size: ${0.78 * IN}px; font-weight: 700; letter-spacing: 0.02em;
  line-height: 1.18; text-transform: uppercase; margin-top: ${0.42 * IN}px; }
.rule { height: ${0.045 * IN}px; background: ${ACCENT}; width: 100%;
  margin: ${0.42 * IN}px 0; }
.when { font-size: ${0.62 * IN}px; font-weight: 500; letter-spacing: 0.04em;
  color: ${MUTED}; }
/* The empty middle, declared rather than left over: it is the reason the sign
   exists, so it takes its size first and the blocks take what is left. */
.clear { width: ${CLEAR_W * IN}px; height: ${CLEAR_H * IN}px; flex: 0 0 auto;
  margin: auto 0; }
.ask { font-size: ${0.72 * IN}px; font-weight: 700; letter-spacing: 0.05em;
  text-transform: uppercase; margin-bottom: ${0.4 * IN}px; }
.qr { width: ${5 * IN}px; height: ${5 * IN}px; display: block; margin: 0 auto;
  border-radius: ${0.12 * IN}px; }
.url { font-size: ${0.62 * IN}px; font-weight: 500; letter-spacing: 0.02em;
  color: ${MUTED}; margin-top: ${0.34 * IN}px; }
</style></head><body>
<div class="sign">
  <div class="field"></div>
  <div class="head">
    <img class="mark" src="${markURI}" alt="">
    <div class="wordmark">${E.wordmark}</div>
    <div class="title">${E.title}</div>
    <div class="rule"></div>
    <div class="when">${E.when}</div>
  </div>
  <div class="clear"></div>
  <div class="foot">
    <div class="ask">Program, participants, &amp; details</div>
    <img class="qr" src="${qrURI}" alt="">
    <div class="url">${E.urlText}</div>
  </div>
</div></body></html>`;

const browser = await chromium.launch({ executablePath: chromePath });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);

const ok = await page.evaluate(() => {
  const el = document.querySelector('.wordmark'), s = getComputedStyle(el);
  return document.fonts.check(`${s.fontWeight} ${s.fontSize} Archivo`);
});
if (!ok) { console.error('Archivo did not load; refusing to write'); process.exit(1); }

if (a.includes('--audit')) {
  const rows = await page.evaluate(() => {
    const out = {};
    for (const [k, q] of Object.entries({ sign: '.sign', mark: '.mark', wordmark: '.wordmark',
      title: '.title', rule: '.rule', when: '.when', clear: '.clear', ask: '.ask',
      qr: '.qr', url: '.url' })) {
      const el = document.querySelector(q); if (!el) continue;
      const r = el.getBoundingClientRect();
      out[k] = { x: r.x, y: r.y, w: r.width, h: r.height,
                 size: parseFloat(getComputedStyle(el).fontSize) || null };
    }
    return out;
  });
  const inch = v => (v / DPI).toFixed(2).padStart(7);
  console.log(`\naudit — ${IN_W} x ${IN_H} in at ${DPI} dpi (${W} x ${H} px), inches`);
  console.log(['element', 'left', 'top', 'width', 'height', 'type'].map((h, i) =>
    i ? h.padStart(7) : h.padEnd(10)).join(''));
  for (const [k, r] of Object.entries(rows)) {
    if (k === 'sign') continue;
    console.log(k.padEnd(10) + inch(r.x) + inch(r.y) + inch(r.w) + inch(r.h)
      + (r.size ? inch(r.size) : ''.padStart(7)));
  }
  const c = rows.clear;
  const letterP = Math.floor(c.w / DPI / 8.5) * Math.floor(c.h / DPI / 11);
  const letterL = Math.floor(c.w / DPI / 11) * Math.floor(c.h / DPI / 8.5);
  console.log(`\nthe empty middle: ${(c.w/DPI).toFixed(1)} x ${(c.h/DPI).toFixed(1)} in, `
    + `from ${(c.y/DPI).toFixed(1)} to ${((c.y+c.h)/DPI).toFixed(1)} in down the sign`);
  console.log(`  holds ${letterP} letter sheets portrait, or ${letterL} landscape, edge to edge`);
  console.log(`  head ends ${(rows.when.y + rows.when.h) / DPI < c.y / DPI ? 'above it' : 'INSIDE IT'}`
    + `, foot starts ${(rows.ask.y / DPI) > (c.y + c.h) / DPI ? 'below it' : 'INSIDE IT'}`);
}

await mkdir(resolve(ROOT, 'out'), { recursive: true });
await writeFile(OUT, await page.locator('.sign').screenshot());
await browser.close();
console.log(`${OUT}  ${W}x${H}  (${IN_W} x ${IN_H} in at ${DPI} dpi)`);

/* The PDF a printer should be given: the same pixels, wrapped losslessly, with
 * the page box set to the real 24 x 36 inches. A PNG carries its resolution in
 * a chunk people's software ignores; a PDF page says how big the thing is and
 * nobody has to guess the scale. */
const PDF = OUT.replace(/\.png$/, '.pdf');
await new Promise((ok, no) => {
  const p = spawn('python3.13', ['-c', `
import img2pdf, sys
w, h = img2pdf.in_to_pt(${IN_W}), img2pdf.in_to_pt(${IN_H})
layout = img2pdf.get_layout_fun((w, h))
open(sys.argv[2], 'wb').write(img2pdf.convert(sys.argv[1], layout_fun=layout))
`, OUT, PDF], { stdio: 'inherit' });
  p.on('exit', c => c === 0 ? ok() : no(new Error('pdf failed: ' + c)));
});
console.log(`${PDF}  (${IN_W} x ${IN_H} in page box, lossless)`);
