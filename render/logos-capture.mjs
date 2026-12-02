#!/usr/bin/env node
/* Capture the marks that are published as web pages rather than as files.
 *
 *   node render/logos-capture.mjs
 *
 * Two of the departments do not publish a logo file at all. Stanford Physics
 * sets its lockup in HTML -- "Stanford" in the university's wordmark face,
 * a hairline, the department name, the school beneath -- and UTK Physics &
 * Astronomy puts the Power T beside the department name in Montserrat. In
 * both cases the department's own website is the only published form, so
 * that is what is captured: the live element, in the site's own fonts, at
 * eight times screen resolution on a transparent background. Nothing is
 * redrawn or re-typeset here.
 *
 * Humanities & Sciences and RadiaBeam publish files and are fetched as they
 * are, by render/logos.py's neighbours in original/; see the README.
 */
import pw from 'playwright-core';
import { readdir, access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const { chromium } = pw;

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const OUT = resolve(ROOT, 'site/static/logos/original');
const SCALE = 8;

const chromePath = process.env.CHROME || await (async () => {
  for (const d of (await readdir('/opt/pw-browsers').catch(() => []))
       .filter(x => x.startsWith('chromium-')).sort().reverse())
    for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const p = `/opt/pw-browsers/${d}/${sub}`;
      if (await access(p).then(() => true, () => false)) return p;
    }
})();

/* white: Stanford's reversed signature is all white -- the H&S school
   publishes exactly that as logo-white.svg -- so the reversed department
   lockup is the same element with every colour set to white. */
const JOBS = [
  { url: 'https://physics.stanford.edu/', sel: '.su-lockup__link',
    out: 'stanford-physics.png' },
  { url: 'https://physics.stanford.edu/', sel: '.su-lockup__link',
    out: 'stanford-physics-white.png',
    css: '.su-lockup__link, .su-lockup__link * { color: #fff !important; border-color: #fff !important; }' },
  { url: 'https://physics.utk.edu/', sel: '.site-title a',
    out: 'utk-physics-astronomy.png' },
];

const browser = await chromium.launch({ executablePath: chromePath });
for (const j of JOBS) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: SCALE });
  await page.goto(j.url, { waitUntil: 'networkidle', timeout: 90000 });
  await page.evaluate(() => document.fonts.ready);
  /* the header's own white box and any hover underline are page, not mark */
  await page.addStyleTag({ content: `
    html, body, header, .site-header, .masthead, .su-masthead, section, .wrap, .title-area,
    ${j.sel}, ${j.sel} * { background-color: transparent !important; box-shadow: none !important;
      text-decoration: none !important; }
    ${j.css || ''}` });
  await page.waitForTimeout(300);
  const el = page.locator(j.sel).first();
  const path = resolve(OUT, j.out);
  /* The element's box is the line box, and the wordmark's capitals rise
     past it -- a screenshot of the element alone shaves the top off the S.
     Clip a little wider and let logos.py trim to the ink. */
  /* Less below than above: on the UTK page the next band of the header
     starts six pixels under the title. */
  const box = await el.boundingBox(), PAD = 12, BELOW = 3;
  await page.screenshot({ path, omitBackground: true,
    clip: { x: box.x - PAD, y: box.y - PAD, width: box.width + 2 * PAD, height: box.height + PAD + BELOW } });
  console.log(`${j.out.padEnd(36)} ${Math.round(box.width * SCALE)}x${Math.round(box.height * SCALE)}  from ${j.url}`);
  await page.close();
}
/* vector/ holds marks published as SVG -- the H&S school's, from its own
   theme. original/ gets an eight-times raster of each so that logos.py can
   treat every mark alike; the SVG stays the master for anything printed. */
const VEC = resolve(ROOT, 'site/static/logos/vector');
for (const f of (await readdir(VEC)).filter(f => f.endsWith('.svg'))) {
  const svg = await readFile(resolve(VEC, f), 'utf8');
  const [, , vw, vh] = svg.match(/viewBox="([^"]+)"/)[1].trim().split(/[\s,]+/).map(Number);
  const page = await browser.newPage({ viewport: { width: Math.ceil(vw), height: Math.ceil(vh) }, deviceScaleFactor: SCALE });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${vw}px;height:${vh}px}</style>${svg}`);
  const out = f.replace(/\.svg$/, '.png');
  await page.locator('svg').screenshot({ path: resolve(OUT, out), omitBackground: true });
  console.log(`${out.padEnd(36)} ${Math.round(vw * SCALE)}x${Math.round(vh * SCALE)}  from vector/${f}`);
  await page.close();
}
await browser.close();
