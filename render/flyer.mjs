#!/usr/bin/env node
/* The support flyer: letter, portrait, cream, with a QR to the event's own
 * payment page.
 *
 *   node render/flyer.mjs                 # 8.5 x 11 in at 300 dpi, + PDF
 *   node render/flyer.mjs --audit
 *
 * It does NOT say "tip jar", though that is what the Indico menu calls the
 * link: at an event with a cocktail hour, a tip jar is the one on the bar,
 * and a flyer asking people to scan one would be read as tipping the
 * bartenders. The destination is named instead -- cardinalpay.stanford.edu --
 * because the thing a stranger needs before scanning a QR is to know where it
 * goes.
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
/* The guest checkout, not the payment page itself. The payment page opens on
   a sign-in choice that stopped people at the event: they scanned, met a
   login screen, and put the phone away. This goes straight to the short
   guest form -- name, email, a robot check -- which then carries on to the
   payment. The flyer says so in three steps beside the code, so nobody
   starts something they think will be long. */
const PAY = str('url', 'https://cardinalpay.stanford.edu/guest?redirect=%2Fpay%2Fmerchantservices%2Fphysics-muon-dec13');
const OUT = resolve(ROOT, str('out', `out/sigmamumu-support-flyer-${IN_W}x${IN_H}in.png`));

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
/* The mesh frames the sheet; it must never sit behind words. At the top it
   has 2.5 in of empty paper to live in, above the lockup. At the foot the
   last four lines run to within 0.75 in of the trim, so the band there is
   held off until 93% -- the margin strip itself -- and capped at little more
   than a third of the top band's weight. Grey small type over bright mesh
   strands was the whole of the problem: the strands read as letterforms at
   arm's length and the eye has to pick the words out of them. */
.field { position: absolute; inset: 0; opacity: 0.4;
  background: url('${fieldURI}') center / cover no-repeat;
  -webkit-mask-image: linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,.9) 12%,
    rgba(0,0,0,0) 26%, rgba(0,0,0,0) 93%, rgba(0,0,0,.55) 100%);
          mask-image: linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,.9) 12%,
    rgba(0,0,0,0) 26%, rgba(0,0,0,0) 93%, rgba(0,0,0,.55) 100%);
}
.top, .mid, .bot { position: relative; }
.lockup { font-family: "Libertinus Math", serif; line-height: 1; }
.sig { font-size: ${1.32 * IN}px; }
.mumu { font-size: ${0.63 * IN}px; }
.title { font-size: ${0.3 * IN}px; font-weight: 700; letter-spacing: 0.04em;
  text-transform: uppercase; line-height: 1.2; margin-top: ${0.16 * IN}px; }
.rule { height: ${0.02 * IN}px; background: ${ACCENT}; margin: ${0.3 * IN}px auto;
  width: 100%; }
.ask { font-size: ${0.62 * IN}px; font-weight: 700; letter-spacing: -0.01em;
  line-height: 1.1; }
.body { font-size: ${0.235 * IN}px; font-weight: 500; line-height: 1.45;
  max-width: ${5.6 * IN}px; margin: ${0.26 * IN}px auto 0; text-wrap: pretty; }
/* The code and the three steps side by side: what to do, and how little of it
   there is, read in one look before anyone lifts a phone. */
.give { display: flex; align-items: center; justify-content: center; gap: ${0.42 * IN}px;
  margin-top: ${0.36 * IN}px; text-align: left; }
.code { display: flex; flex-direction: column; align-items: center; flex: none; }
.steps { list-style: none; display: flex; flex-direction: column; gap: ${0.26 * IN}px;
  width: ${3.95 * IN}px; }
.steps li { display: flex; gap: ${0.16 * IN}px; align-items: baseline; }
.n { flex: none; width: ${0.24 * IN}px; font-size: ${0.27 * IN}px; font-weight: 700;
  color: ${ACCENT}; font-variant-numeric: tabular-nums; }
.step { display: flex; flex-direction: column; gap: ${0.04 * IN}px; }
.step b { font-size: ${0.25 * IN}px; font-weight: 700; line-height: 1.2; }
.step span { font-size: ${0.19 * IN}px; font-weight: 500; color: ${MUTED}; line-height: 1.3; }
/* The last word on the sheet before the date: thanks, said plainly, in the
   headline's voice at a size that reads from where the steps do. */
.thanks { font-size: ${0.34 * IN}px; font-weight: 700; letter-spacing: -0.005em;
  margin-top: ${0.32 * IN}px; }
.qr { width: ${2.3 * IN}px; height: ${2.3 * IN}px; display: block;
  border-radius: ${0.06 * IN}px; }
/* Where the code goes, in plain text. Nobody should have to scan a QR to find
   out whose payment page it is. */
.dest { font-size: ${0.185 * IN}px; font-weight: 500; letter-spacing: 0.01em;
  color: ${MUTED}; margin-top: ${0.1 * IN}px; }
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
    <div class="ask">Support the evening</div>
    <div class="body">The evening is free to attend. Your support helps make it
      possible, and can help bring students to the meeting.</div>
    <div class="give">
      <div class="code">
        <img class="qr" src="${qrURI}" alt="">
        <div class="dest">cardinalpay.stanford.edu</div>
      </div>
      <ol class="steps">
        <li><span class="n">1</span><div class="step"><b>Scan the code</b></div></li>
        <li><span class="n">2</span><div class="step"><b>Enter your name and email</b>
          <span>No account or sign-in needed</span></div></li>
        <li><span class="n">3</span><div class="step"><b>Choose an amount and pay</b>
          <span>Every donation helps</span></div></li>
      </ol>
    </div>
    <div class="thanks">We appreciate you!</div>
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
      rule1: '.top .rule', ask: '.ask', body: '.body', qr: '.qr', steps: '.steps',
      dest: '.dest', thanks: '.thanks', rule2: '.bot .rule', when: '.when', where: '.where' })) {
      const el = document.querySelector(q); if (!el) continue;
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      out[k] = { x: r.x, y: r.y, w: r.width, h: r.height, size: parseFloat(cs.fontSize) || null };
    }
    return out;
  });
  const inch = v => (v / DPI).toFixed(2).padStart(8);
  const sheet = rows.sheet;
  console.log(`\naudit — ${IN_W} x ${IN_H} in at ${DPI} dpi, inches`);
  console.log(['element', 'left', 'right', 'top', 'width', 'height', 'type', 'cap', 'read at']
    .map((h, i) => i ? h.padStart(8) : h.padEnd(9)).join(''));
  const order = [];
  for (const [k, r] of Object.entries(rows)) {
    if (k === 'sheet') continue;
    order.push([k, r]);
    /* An inch of cap height reads at about ten feet; Archivo's capital is
       0.72 of its em. A flyer is read at two to three feet, so anything over
       about 0.3in of cap is comfortable and the small print still has to
       clear roughly 0.1. */
    const cap = r.size ? r.size * 0.72 / DPI : null;
    console.log(k.padEnd(9) + inch(r.x) + inch(sheet.w - (r.x + r.w)) + inch(r.y)
      + inch(r.w) + inch(r.h) + (r.size ? inch(r.size) : ''.padStart(8))
      + (cap ? cap.toFixed(2).padStart(8) : ''.padStart(8))
      + (cap ? `${(cap * 10).toFixed(1)} ft`.padStart(8) : ''.padStart(8)));
  }
  console.log('\nvertical gaps between one block and the next:');
  order.sort((a, b) => a[1].y - b[1].y);
  for (let i = 1; i < order.length; i++) {
    const prev = order[i - 1][1], cur = order[i][1];
    const g = (cur.y - (prev.y + prev.h)) / DPI;
    const flag = g < -0.01 ? '  OVERLAP' : g < 0.08 ? '  tight' : '';
    console.log(`  ${order[i - 1][0]} -> ${order[i][0]}`.padEnd(26)
      + g.toFixed(2).padStart(7) + ' in' + flag);
  }
  const top = order[0][1], bottom = order[order.length - 1][1];
  console.log(`\nmargins: top ${(top.y / DPI).toFixed(2)}, `
    + `bottom ${((sheet.h - (bottom.y + bottom.h)) / DPI).toFixed(2)}, `
    + `sides ${(top.x / DPI).toFixed(2)} in`);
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
