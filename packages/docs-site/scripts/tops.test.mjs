// The six main pages (`src/components/Hero.astro`, `M281`), in a real browser: each draws its scene,
// each says the same with a still picture when it cannot, all of it works from the keyboard, and
// what a reader downloads for it stays small. Also what the pages claim: that their data is what
// tflw answers, and that nothing about the computer it was recorded on is in the built site.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir, hostname, userInfo } from 'node:os';
import { join, relative } from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';
import { CHECKS } from '../src/tops/checks.mjs';
import { stagedSetup } from '../../../scripts/test-staging.mjs';
import { DIST, serveDist } from './serve-dist.mjs';

const TOPS = { home: '', api: 'guide/functional', browser: 'guide/browser', load: 'guide/performance', security: 'guide/security', report: 'guide/reports' };
const KB = 1024;

let site;
let browser;
const staging = stagedSetup(async () => {
  site = await serveDist();
  browser = await chromium.launch();
});
before(staging.begin);
after(async () => {
  await staging.settled();
  await browser?.close();
  site?.server.close();
});

/** Opens a main page and hands it over with every error it raised and every file it fetched. */
async function open(path, { width = 1440, height = 900, prepare, ...context } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, ...context });
  const errors = [];
  const files = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => (r.ok() ? files.push(new URL(r.url()).pathname) : errors.push(`${r.status()} ${r.url()}`)));
  if (prepare) await page.addInitScript(prepare);
  await page.goto(site.base + path, { waitUntil: 'load' });
  return { page, errors, files };
}
const isLive = (page) => page.locator('.top[data-live]').waitFor({ state: 'attached' });
const isStill = async (page) => {
  await page.locator('.top[data-still]').waitFor({ state: 'attached' });
  const picture = page.locator('.top .still');
  await picture.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('.top .still').naturalWidth > 0);
  assert.ok(await picture.isVisible(), 'the still picture shows');
  assert.equal(await page.locator('.top canvas').isVisible(), false, 'and the empty scene does not');
};
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

for (const [name, path] of Object.entries(TOPS)) {
  test(`${name}: draws its scene without an error or a sideways scroll, on a desktop and a phone`, async () => {
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      const { page, errors } = await open(path, { width, height });
      await isLive(page);
      await page.waitForTimeout(1500);
      assert.deepEqual(errors, [], `${width}px`);
      assert.equal(await sideways(page), 0, `${width}px`);
      assert.equal(await page.locator('h1').count(), 1, 'one title');
      await page.close();
    }
  });

  test(`${name}: a still picture stands in when motion is off, and when there is no WebGL`, async () => {
    const calm = await open(path, { reducedMotion: 'reduce' });
    await isStill(calm.page);
    assert.deepEqual(calm.errors, []);
    assert.ok(!calm.files.some((f) => /kit\./.test(f)), 'three.js is not fetched for a reader who will not see it');
    await calm.page.close();
    const noWebgl = await open(path, {
      prepare: () => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
          return kind.startsWith('webgl') ? null : get.call(this, kind, ...rest);
        };
      },
    });
    await isStill(noWebgl.page);
    await noWebgl.page.close();
    const noScript = await open(path, { javaScriptEnabled: false });
    assert.ok(await noScript.page.locator('.top h1').isVisible(), 'the words are there with no script at all');
    assert.ok(await noScript.page.locator('.top .still').isVisible(), 'and so is the picture');
    await noScript.page.close();
  });

  test(`${name}: at most 150 KB of script and 100 KB of pictures`, async () => {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const { page, files } = await open(path, { reducedMotion });
      await (reducedMotion === 'reduce' ? isStill(page) : isLive(page));
      await page.waitForLoadState('networkidle');
      const size = (ending, weigh) => [...new Set(files)].filter((f) => ending.test(f)).reduce((n, f) => n + weigh(readFileSync(join(DIST, f.replace(/^\/tflw\//, '')))), 0);
      // Not the search box's 26 KB (`ui-core`): Starlight fetches that on every page of the site, once
      // the page is idle. What is measured is what a main page costs over any other.
      const script = size(/(?<!\/ui-core\.[\w-]+)\.js$/, (b) => gzipSync(b).length);
      const pictures = size(/\.(webp|png|jpg)$/, (b) => b.length);
      assert.ok(script <= 150 * KB, `${reducedMotion}: ${Math.round(script / KB)} KB of script`);
      assert.ok(pictures <= 100 * KB, `${reducedMotion}: ${Math.round(pictures / KB)} KB of pictures`);
      await page.close();
    }
  });
}

test('the controls answer the keyboard', async () => {
  const press = async (name, control, key, then) => {
    const { page } = await open(TOPS[name]);
    await isLive(page);
    await page.locator(control).first().focus();
    await page.keyboard.press(key);
    await page.waitForFunction(then, null, { timeout: 5000 }).catch(() => assert.fail(`${name}: ${key} on ${control} did nothing`));
    await page.close();
  };
  await Promise.all([
    press('home', '.kinds a:nth-child(3)', 'Enter', () => document.querySelector('.kinds a:nth-child(3)').classList.contains('chosen')),
    press('api', '.do', 'Enter', () => /expected body\.\w+ to equal 2800, but got 1400/.test(document.querySelector('.says').textContent)),
    press('browser', '.do', 'Space', () => document.querySelector('.do').textContent === 'Put it back'),
    press('load', '#crowd', 'End', () => document.querySelector('.top').classList.contains('over') && document.querySelector('.people').textContent === '100'),
    press('security', '.find button', 'Enter', () => document.querySelector('.find button').ariaPressed === 'true'),
    press('report', '.do', 'Enter', () => document.querySelector('.top').classList.contains('focus')),
    press('home', '.pause', 'Enter', () => document.querySelector('.pause').textContent === 'Play'),
  ]);
});

test('the slider works beside the still picture too', async () => {
  const { page } = await open(TOPS.load, { reducedMotion: 'reduce' });
  await page.locator('#crowd').focus();
  await page.keyboard.press('End');
  await page.waitForFunction(() => document.querySelector('.verdict').textContent.startsWith('Too slow'));
  await page.close();
});

const example = (path) => readFileSync(new URL(`../example/${path}`, import.meta.url), 'utf8');

test('every check a card on the API page writes is one the example runs', () => {
  const { tests } = JSON.parse(readFileSync(new URL('../src/tops/data/shop.json', import.meta.url), 'utf8'));
  const lines = new Set(example('parts/parts.tflw').split('\n').map((l) => l.trim()));
  for (const { check } of CHECKS(tests[0].steps[0].body)) assert.ok(lines.has(check), check);
});

test('the main pages show what tflw answers today', async () => {
  let said = '';
  const code = await new Promise((done) => {
    const child = spawn(process.execPath, [fileURLToPath(new URL('../example/run.mjs', import.meta.url)), '--check']);
    child.stdout.on('data', (c) => (said += c));
    child.stderr.on('data', (c) => (said += c));
    child.on('close', done);
  });
  assert.equal(code, 0, said);
});

test('nothing in the built site names a computer or a person whose files it was built from', () => {
  // A short or everyday name (`runner`, `ubuntu`) is a word the pages may use; a home folder is not.
  const names = [homedir(), hostname(), ...(/^(runner|root|node|ubuntu|user)$/.test(userInfo().username) ? [] : [userInfo().username])].filter((n) => n.length > 4);
  const found = [];
  for (const file of readdirSync(DIST, { recursive: true })) {
    const path = join(DIST, file);
    if (!statSync(path).isFile() || !/\.(html|js|css|json|txt|xml|svg)$/.test(file)) continue;
    const text = readFileSync(path, 'utf8').toLowerCase();
    for (const name of names) if (text.includes(name.toLowerCase())) found.push(`${relative(DIST, path)}: ${name}`);
  }
  assert.deepEqual(found, []);
});

test('every picture, script and style a page asks this site for is in the built site', () => {
  const missing = new Set();
  let asked = 0;
  for (const file of readdirSync(DIST, { recursive: true }).filter((f) => f.endsWith('.html'))) {
    for (const [, url] of readFileSync(join(DIST, file), 'utf8').matchAll(/<(?:img|script|source|link)\b[^>]*?\s(?:src|href)="\/tflw\/([^"?#]+\.\w+)"/g)) {
      asked++;
      if (!existsSync(join(DIST, url))) missing.add(`${file}: ${url}`);
    }
  }
  assert.ok(asked > 100, `only ${asked} found, so this reads the pages wrongly`);
  assert.deepEqual([...missing], []);
});

test('the words can be read: enough contrast in the dark version and in the light one', async () => {
  const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
  const problems = [];
  await Promise.all(
    ['dark', 'light'].map(async (version) => {
      for (const path of ['', ...Object.values(TOPS), 'getting-started', 'guide/assertions', 'reference/diagnostics', 'playground/', 'runbook/right-for-you', 'changelog', '404.html']) {
        const { page } = await open(path, { reducedMotion: 'reduce', prepare: version === 'light' ? () => localStorage.setItem('starlight-theme', 'light') : undefined });
        await page.evaluate(axe);
        const { violations } = await page.evaluate(() => globalThis.axe.run(document, { runOnly: ['color-contrast'] }));
        for (const node of violations.flatMap((v) => v.nodes)) problems.push(`${version} /${path}: ${node.target} ${node.any[0]?.message.replace(/^Element has insufficient color contrast of /, '')}`);
        await page.close();
      }
    }),
  );
  assert.deepEqual(problems, []);
});

test('the home page leads to every other main page, from its opening', async () => {
  const { page } = await open('', { reducedMotion: 'reduce' });
  const pages = Object.values(TOPS).filter(Boolean).sort();
  assert.deepEqual((await page.locator('.kinds a').evaluateAll((all) => all.map((a) => a.pathname.replace('/tflw/', '')))).sort(), pages);
  await page.close();
});

test('on the home page the first click picks a window and the second opens its page; with no scene, one click opens it', async () => {
  const { page } = await open('');
  await isLive(page);
  // The row already in front counts as unpicked until the reader picks it.
  for (const [n, path] of [[1, TOPS.api], [3, TOPS.load]]) {
    await page.goto(site.base);
    await isLive(page);
    const row = page.locator(`.kinds a:nth-child(${n})`);
    await row.click();
    assert.equal(page.url(), site.base, 'still on the home page');
    assert.equal(await row.getAttribute('aria-current'), 'true', 'with its window in front');
    await row.click();
    await page.waitForURL(site.base + path);
  }
  await page.close();
  const calm = await open('', { reducedMotion: 'reduce' });
  await calm.page.locator('.kinds a:nth-child(4)').click();
  await calm.page.waitForURL(site.base + TOPS.security);
  await calm.page.close();
});

test('*When a test fails* shows one failure at a time, by pointer and by keyboard, and all four without scripts', async () => {
  const { page } = await open('', { reducedMotion: 'reduce' });
  const shown = () => page.locator('.fail:visible').evaluateAll((all) => all.map((e) => e.id));
  assert.deepEqual(await shown(), ['fail-api']);
  await page.click('#tab-load');
  assert.deepEqual(await shown(), ['fail-load']);
  await page.keyboard.press('ArrowRight');
  assert.deepEqual(await shown(), ['fail-security']);
  await page.keyboard.press('ArrowRight');
  assert.deepEqual(await shown(), ['fail-api'], 'and round again');
  await page.close();
  const plain = await open('', { javaScriptEnabled: false });
  assert.equal(await plain.page.locator('.fail:visible').count(), 4);
  await plain.page.close();
});
