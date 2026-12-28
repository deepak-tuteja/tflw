// Photographs the six main pages' scenes for the readers who do not get them moving
// (`src/components/Hero.astro`), and the picture other sites show when somebody shares a link.
//
//   npm run build && node scripts/make-stills.mjs
//
// Writes `public/tops/still-*.webp` and `public/share.png`. Run it after changing a scene.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { serveDist } from './serve-dist.mjs';

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), '../public');
/** Each scene, its page, when it shows what its words say, and where the words beside it end. */
const SCENES = [
  ['home', '', () => parseFloat(document.querySelector('.kinds button').style.getPropertyValue('--p')) > 0.6, 0.36],
  ['api', 'guide/functional', () => document.querySelector('.says').textContent.startsWith('3 checks'), 0.4],
  ['browser', 'guide/browser', () => !document.querySelector('.code div:not(.ok)'), 0.4],
  ['load', 'guide/performance', () => Number(document.querySelector('.users').textContent) > 45, 0],
  ['security', 'guide/security', () => document.querySelectorAll('.find .in').length === 3, 0.4],
  ['report', 'guide/reports', () => document.querySelector('.failed').textContent === '1', 0.4],
];
const size = { width: 1440, height: 860 };

const { server, base } = await serveDist();
const browser = await chromium.launch(process.platform === 'darwin' ? { args: ['--use-angle=metal', '--enable-gpu'] } : {});
try {
  await Promise.all(
    SCENES.map(async ([name, path, ready, from]) => {
      const page = await browser.newPage({ viewport: size, colorScheme: 'dark' });
      await page.goto(base + path);
      await page.locator('.top[data-live]').waitFor({ state: 'attached' });
      await page.waitForFunction(ready, null, { timeout: 60_000, polling: 50 });
      await page.waitForTimeout(700);
      await page.locator('.pause').evaluate((b) => b.click());
      // Only the scene, on nothing: the page's own ground shows through the picture.
      await page.addStyleTag({ content: 'html, body, .top, .page, .main-frame { background: none !important } body *:not(:has(canvas), canvas) { visibility: hidden !important }' });
      const box = await page.locator('.top').boundingBox();
      const png = await page.screenshot({ omitBackground: true, clip: { x: box.width * from, y: box.y, width: box.width * (1 - from), height: box.height } });
      const picture = await sharp(png).webp({ quality: 68, alphaQuality: 80 }).toBuffer();
      writeFileSync(join(PUBLIC, `tops/still-${name}.webp`), picture);
      console.log(`still-${name}.webp  ${Math.round(picture.length / 1024)} KB`);
      await page.close();
    }),
  );
  const share = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'dark' });
  await share.goto(base);
  await share.locator('.top[data-live]').waitFor({ state: 'attached' });
  await share.addStyleTag({ content: '.page > .header, .top .act, .pause { display: none !important } .top { min-height: 630px !important; height: 630px; padding: 0 60px !important }' });
  await share.evaluate(() => dispatchEvent(new Event('resize')));
  await share.waitForFunction(SCENES[0][2], null, { timeout: 60_000, polling: 50 });
  writeFileSync(join(PUBLIC, 'share.png'), await sharp(await share.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } })).png({ palette: true, quality: 90 }).toBuffer());
} finally {
  await browser.close();
  server.close();
}
