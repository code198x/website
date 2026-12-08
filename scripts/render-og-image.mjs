#!/usr/bin/env node
/**
 * Renders public/og-image.png, the picture a shared link shows.
 *
 * It is the site's own masthead over three unaltered captures at 1x: what the
 * site looks like, and what its lessons make. Run it after `scripts/fetch-ui.sh`
 * (the wordmark and the fonts come from the kit) whenever the masthead or the chosen
 * captures change:
 *
 *   node scripts/render-og-image.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataUrl = (file, type) => `data:${type};base64,${readFileSync(path.join(root, file)).toString('base64')}`;

// Captures are evidence: native size, no scaling, no tint.
const captures = [
  ['public/images/sinclair-zx-spectrum/assembly/meteor-storm/unit-29/voyage-storm-2-flight.png', 352, 296],
  ['public/images/commodore-64/basic/safe-cracker/unit-05/colour.png', 416, 312],
  ['public/images/nintendo-entertainment-system/assembly/dash/unit-17/screenshot.png', 256, 240],
];

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Mag;src:url(${dataUrl('public/fonts/fira-sans-condensed-900-italic-latin.woff2', 'font/woff2')});font-weight:900;font-style:italic}
@font-face{font-family:Ui;src:url(${dataUrl('public/fonts/nebula-sans-600-latin.woff2', 'font/woff2')});font-weight:600}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#fff;color:#161616;overflow:hidden}
.mast{position:relative;height:150px;padding:0 64px;display:flex;justify-content:space-between;align-items:center;
  border-top:14px solid #ffcb05;border-bottom:5px solid #b92c23;background-color:#161616;
  background-image:linear-gradient(rgb(255 255 255/.06) 1px,transparent 1px),linear-gradient(90deg,rgb(255 255 255/.06) 1px,transparent 1px);background-size:8px 8px}
.mast::before{content:"";position:absolute;left:0;right:0;top:0;height:8px;background:conic-gradient(#ffcb05 25%,transparent 0 50%,#ffcb05 0 75%,transparent 0) 0 0/8px 8px}
.mast img{height:62px}
.mast span{font:600 26px/1 Ui;color:#f4f2ec}
.body{padding:44px 64px 0;display:flex;flex-direction:column;gap:40px}
h1{font:italic 900 84px/0.95 Mag;letter-spacing:-.02em}
h1 em{font-style:inherit;color:#b92c23}
.caps{display:flex;gap:24px;align-items:flex-end}
.caps img{display:block;image-rendering:pixelated}
</style><body>
<div class="mast"><img src="${dataUrl('_198x-ui/marks/code-full-on-black.svg', 'image/svg+xml')}" alt=""><span>code198x.com</span></div>
<div class="body"><h1>You can <em>make these.</em></h1>
<div class="caps">${captures.map(([file, w, h]) => `<img src="${dataUrl(file, 'image/png')}" width="${w}" height="${h}" alt="">`).join('')}</div>
</div></body>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  // A missing face or a rescaled capture would still produce a picture, so check both.
  const problems = await page.evaluate(() => [
    ...['italic 900 84px Mag', '600 26px Ui'].filter((f) => !document.fonts.check(f)).map((f) => `font not loaded: ${f}`),
    ...[...document.querySelectorAll('.caps img')].filter((i) => i.naturalWidth !== i.width || i.naturalHeight !== i.height)
      .map((i) => `capture not at 1x: ${i.naturalWidth}x${i.naturalHeight} drawn at ${i.width}x${i.height}`),
    ...[...document.images].filter((i) => !i.complete || !i.naturalWidth).map(() => 'an image did not load'),
  ]);
  if (problems.length) throw new Error(problems.join('; '));
  await page.screenshot({ path: path.join(root, 'public/og-image.png') });
  console.log('wrote public/og-image.png');
} finally {
  await browser.close();
}
