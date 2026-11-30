#!/usr/bin/env node
/* The tip-jar flyer: letter, portrait, cream, with a QR to the event's own
 * payment page.
 *
 *   node render/flyer.mjs                 # 8.5 x 11 in at 300 dpi, + PDF
 *   node render/flyer.mjs --audit
 *
 * "Tip jar" is not a flourish: it is what the event's own Indico menu calls
 * that link, and a flyer that renames it would be asking people to trust an
 * unfamiliar phrase and an unfamiliar URL at the same time.
 *
 * 300 dpi here, where the sign is 150: this is read at arm's length and may
 * be photocopied, and at letter size the file is only 8 megapixels.
 */
import { chromium } from 'playwright-core';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const a = process.argv.slice(2);
const num = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : Number(a[i + 1]); };
const str = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };

const DPI = num('dpi', 300), IN_W = num('w', 8.5), IN_H = num('h', 11);
const W = Math.round(IN_W * DPI), H = Math.round(IN_H * DPI), IN = DPI;
const PAY = str('url', 'https://cardinalpay.stanford.edu/pay/merchantservices/physics-muon-dec13');
const OUT = resolve(ROOT, str('out', `out/sigmamumu-tipjar-flyer-${IN_W}x${IN_H}in.png`));

const PAPER = '#f5f0e1', INK = '#201e1d', MUTED = '#605d5d', ACCENT = '#ec3013';

const chromePath = process.env.CHROME || await (async () => {
  const { readdir } = await import('node:fs/promises');
  for (const d of (await readdir('/opt/pw-browsers').catch(() => []))
       .filter(x => x.startsWith('chromium-')).sort().reverse())
    for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const p = `/opt/pw-browsers/${d}/${sub}`;
      if (await readFile(p).then(() => true, () => false)) return p;
    }
})();

const dataURI = async (p, mime) => `data:${mime};base64,${(await readFile(p)).toString('base64')}`;
const fieldURI = await dataURI(resolve(ROOT, 'site/static/img/field-still.png'), 'image/png');

/* 3 inches of code. A phone reads one from about ten times its width, so this
 * is good from two feet -- which is where someone stands when a flyer is on a
 * table, rather than the four feet the sandwich board has to reach. */
const qrSvg = await new Promise((ok, no) => {
  const p = spawn('python3.13', ['-c', `
import segno, sys
segno.make(sys.argv[1], error='m').save(sys.stdout.buffer, kind='svg',
    scale=10, border=2, dark='#201e1d', light='#f5f0e1')
`, PAY], { stdio: ['ignore', 'pipe', 'inherit'] });
  const out = []; p.stdout.on('data', d => out.push(d));
  p.on('exit', c => c === 0 ? ok(Buffer.concat(out)) : no(new Error('qr failed: ' + c)));
});
const qrURI = `data:image/svg+xml;base64,${qrSvg.toString('base64')}`;

const fontDir = resolve(ROOT, 'site/static/fonts');
let fontCss = await readFile(resolve(fontDir, 'fonts.css'), 'utf8');
for (const f of [...new Set([...fontCss.matchAll(/url\('([^']+)'\)/g)].map(m => m[1]))])
  fontCss = fontCss.split(`url('${f}')`).join(`url('${await dataURI(resolve(fontDir, f), 'font/woff2')}')`);

const M = 0.75;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${fontCss}
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: ${PAPER}; }
.flyer { position: relative; width: ${W}px; height: ${H}px; background: ${PAPER};
  font-family: Archivo, 'Helvetica Neue', Arial, sans-serif; color: ${INK};
  display: flex; flex-direction: column; text-align: center;
  padding: ${M * IN}px ${M * IN}px; }
.field { position: absolute; inset: 0; opacity: 0.4;
  background: url('${fieldURI}') center / cover no-repeat;
  -webkit-mask-image: linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,.9) 12%,
    rgba(0,0,0,0) 26%, rgba(0,0,0,0) 74%, rgba(0,0,0,.9) 88%, rgba(0,0,0,1) 100%);
          mask-image: linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,.9) 12%,
    rgba(0,0,0,0) 26%, rgba(0,0,0,0) 74%, rgba(0,0,0,.9) 88%, rgba(0,0,0,1) 100%);
}
.top, .mid, .bot { position: relative; }
.lockup { font-family: "Libertinus Math", serif; line-height: 1; }
.sig { font-size: ${1.5 * IN}px; }
.mumu { font-size: ${0.72 * IN}px; }
.title { font-size: ${0.3 * IN}px; font-weight: 700; letter-spacing: 0.04em;
  text-transform: uppercase; line-height: 1.2; margin-top: ${0.16 * IN}px; }
.rule { height: ${0.02 * IN}px; background: ${ACCENT}; margin: ${0.3 * IN}px auto;
  width: 100%; }
.ask { font-size: ${0.62 * IN}px; font-weight: 700; letter-spacing: -0.01em;
  line-height: 1.1; }
.body { font-size: ${0.235 * IN}px; font-weight: 500; line-height: 1.45;
  max-width: ${5.6 * IN}px; margin: ${0.26 * IN}px auto 0; text-wrap: pretty; }
.qr { width: ${3 * IN}px; height: ${3 * IN}px; display: block; margin: ${0.42 * IN}px auto 0;
  border-radius: ${0.06 * IN}px; }
.scan { font-size: ${0.2 * IN}px; font-weight: 700; letter-spacing: 0.12em;
  text-transform: uppercase; color: ${ACCENT}; margin-top: ${0.26 * IN}px; }
.when { font-size: ${0.235 * IN}px; font-weight: 700; letter-spacing: 0.03em;
  text-transform: uppercase; }
.where { font-size: ${0.2 * IN}px; font-weight: 500; color: ${MUTED};
  margin-top: ${0.12 * IN}px; }
.mid { margin: auto 0; }
</style></head><body>
<div class="flyer">
  <div class="field"></div>
  <div class="top">
    <div class="lockup"><span class="sig">&#963;</span><span class="mumu">&#956;&#956;</span></div>
    <div class="title">A Particle Physics Alumni Reunion</div>
    <div class="rule"></div>
  </div>
  <div class="mid">
    <div class="ask">The tip jar is open</div>
    <div class="body">The evening is free to attend. Your support helps make it
      possible, and can help bring students to the meeting.</div>
    <img class="qr" src="${qrURI}" alt="">
    <div class="scan">Scan to contribute</div>
  </div>
  <div class="bot">
    <div class="rule"></div>
    <div class="when">Sunday, December 13, 2026 &middot; 4:30&ndash;6:30 p.m.</div>
    <div class="where">Stanford University &middot; hepalumni.muoncollider.us</div>
  </div>
</div></body></html>`;

const browser = await chromium.launch({ executablePath: chromePath });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);

// Both faces or nothing: the lockup is the identity and Archivo is the voice.
const fonts = await page.evaluate(() => ({
  archivo: document.fonts.check('700 40px Archivo'),
  math: document.fonts.check('400 40px "Libertinus Math"'),
}));
if (!fonts.archivo || !fonts.math) {
  console.error(`fonts missing (archivo ${fonts.archivo}, libertinus ${fonts.math}); refusing to write`);
  process.exit(1);
}

if (a.includes('--audit')) {
  const rows = await page.evaluate(() => {
    const out = {};
    for (const [k, q] of Object.entries({ sheet: '.flyer', lockup: '.lockup', title: '.title',
      ask: '.ask', body: '.body', qr: '.qr', scan: '.scan', when: '.when', where: '.where' })) {
      const el = document.querySelector(q); if (!el) continue;
      const r = el.getBoundingClientRect();
      out[k] = { x: r.x, y: r.y, w: r.width, h: r.height };
    }
    return out;
  });
  const inch = v => (v / DPI).toFixed(2).padStart(7);
  console.log(`\naudit — ${IN_W} x ${IN_H} in at ${DPI} dpi`);
  for (const [k, r] of Object.entries(rows)) {
    if (k === 'sheet') continue;
    console.log(k.padEnd(8) + inch(r.x) + inch(r.y) + inch(r.w) + inch(r.h));
  }
  const keys = Object.keys(rows).filter(k => k !== 'sheet');
  const tight = [];
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
    const A = rows[keys[i]], B = rows[keys[j]];
    const dy = Math.max(B.y - (A.y + A.h), A.y - (B.y + B.h));
    const dx = Math.max(B.x - (A.x + A.w), A.x - (B.x + B.w));
    const g = Math.max(dx, dy) / DPI;
    if (g < 0) tight.push([keys[i], keys[j], g]);
  }
  console.log(tight.length ? tight.map(t => `OVERLAP ${t[0]}/${t[1]}`).join('\n')
                           : 'clearances: nothing overlaps');
}

await mkdir(resolve(ROOT, 'out'), { recursive: true });
await writeFile(OUT, await page.locator('.flyer').screenshot());
await browser.close();
console.log(`${OUT}  ${W}x${H}  (${IN_W} x ${IN_H} in at ${DPI} dpi)`);

const PDF = OUT.replace(/\.png$/, '.pdf');
await new Promise((ok, no) => {
  const p = spawn('python3.13', ['-c', `
import img2pdf, sys
w, h = img2pdf.in_to_pt(${IN_W}), img2pdf.in_to_pt(${IN_H})
open(sys.argv[2], 'wb').write(img2pdf.convert(sys.argv[1],
    layout_fun=img2pdf.get_layout_fun((w, h))))
`, OUT, PDF], { stdio: 'inherit' });
  p.on('exit', c => c === 0 ? ok() : no(new Error('pdf failed: ' + c)));
});
console.log(`${PDF}  (${IN_W} x ${IN_H} in page box, lossless)`);
