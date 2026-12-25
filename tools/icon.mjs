// Vẽ icon cho app Android từ chính hình cây Ớt trong game: node tools/icon.mjs (cần Playwright)
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { serve } from './serve.mjs';
import { ROOT } from './ban.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const { server, url } = await serve();
const browser = await chromium.launch(), page = await browser.newPage();
await page.goto(url + 'js/ui/art.js');

/** size: cạnh ảnh; art: phần cạnh dành cho hình; back: có nền hay không. */
async function draw(file, size, art, back) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent('<style>html, body { margin: 0; height: 100%; display: grid; place-items: center; background: none; } .fig, svg { display: block; }</style><body></body>');
  await page.evaluate(async ({ url, size, art, back }) => {
    const { figure, PLANT_ART } = await import(url + 'js/ui/art.js');
    const f = figure(PLANT_ART.ot, {}, { t: 0.4, crop: [-4, -4, 130, 130] }), s = f.querySelector('svg');
    Object.assign(s.style, { width: `${size * art}px`, height: `${size * art}px` });
    const tile = document.createElement('div');
    tile.style.cssText = `width: ${size}px; height: ${size}px; display: grid; place-items: center; box-sizing: border-box` + (back ? `; background: #f4b52e; border: ${size * 0.04}px solid #2a1a14; border-radius: ${size * 0.22}px` : '');
    tile.append(f);
    document.body.append(tile);
  }, { url, size, art, back });
  mkdirSync(join(ROOT, 'app/res', file, '..'), { recursive: true });
  await page.screenshot({ path: join(ROOT, 'app/res', file), omitBackground: true });
}
await draw('mipmap-xxhdpi/ic_launcher.png', 144, 0.78, true); // Android 7
await draw('drawable-xxxhdpi/ot.png', 432, 0.54, false); // lớp trên của icon tự cắt khuôn, chừa viền an toàn
await browser.close();
server.close();
