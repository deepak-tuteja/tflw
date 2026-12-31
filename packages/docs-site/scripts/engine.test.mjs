// *Run* on the playground and the home page (`engine/entry.mjs`): tflw's real engine, in a page. The
// same file is run there and by the command, against the same example shop, and the two have to say
// the same, step by step. In every browser that is installed; Chromium always is.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from 'playwright';
import { startStorefront } from '../../../examples/storefront/server.mjs';
import { stagedSetup } from '../../../scripts/test-staging.mjs';
import { serveDist } from './serve-dist.mjs';

const CLI = fileURLToPath(new URL('../../cli/dist/cli.cjs', import.meta.url));
const SOURCE = `test "a basket adds up"
  api POST /baskets body { lines: [{ itemId: 1, qty: 2 }] }
  expect status equals 201
  expect body.total equals 2800

test "an order reads back"
  api POST /orders body { itemId: 1, qty: 2 }
  capture body.id as orderId
  api GET /orders/{orderId}
  expect status equals 200
  expect body.qty equals 3

crawl "every page a visitor can reach"
  seed spider "/"
    max pages 50
  expect response has no serious security violations
`;

/** What a run said, without its times and without the port the shop was on. */
const said = (report) => report.tests.map((t) => [t.name, t.ok, ...(t.steps ?? []).map((s) => `${s.ok ? '✓' : '✗'} ${s.source} :: ${s.detail.replace(/\(?[\d.]+ ?ms\)?/g, '')}`.replace(/127\.0\.0\.1:\d+/g, 'shop'))]);

let site;
let expected;
const staging = stagedSetup(async () => {
  site = await serveDist();
  const shop = await startStorefront(0);
  const url = `http://127.0.0.1:${shop.address().port}`;
  const dir = mkdtempSync(join(tmpdir(), 'tflw-engine-'));
  try {
    writeFileSync(join(dir, 'shop.tflw'), SOURCE);
    writeFileSync(join(dir, 'tflw.config'), `defaults\n  authorized target "${url}" reason "the example shop"\n\nenv local default\n  api "${url}"\n`);
    await new Promise((done) => spawn(process.execPath, [CLI, 'run'], { cwd: dir, stdio: 'ignore' }).on('exit', done));
    expected = said(JSON.parse(readFileSync(join(dir, 'report/results.json'), 'utf8')));
  } finally {
    shop.close();
    shop.closeAllConnections();
    // On Windows a browser that has just ended can hold its folder for a moment.
    await rm(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  }
});
before(staging.begin);
after(async () => {
  await staging.settled();
  site?.server.close();
});

for (const engine of [chromium, firefox, webkit]) {
  test(`${engine.name()}: a page says what the terminal says`, { skip: engine !== chromium && !existsSync(engine.executablePath()) && 'not installed' }, async (t) => {
    // WebKit can be downloaded onto a system that lacks the libraries it needs. That is not an answer
    // about this page, so it is reported as skipped; Chromium has to start.
    const browser = await engine.launch().catch((e) => {
      if (engine !== chromium && /missing dependencies/.test(e.message)) return null;
      throw e;
    });
    if (!browser) return t.skip(`this system lacks libraries ${engine.name()} needs`);
    try {
      const page = await browser.newPage();
      const sent = [];
      await page.goto(`${site.base}playground/`);
      page.on('request', (r) => r.url().startsWith('data:') || sent.push(r.url()));
      const { report } = await page.evaluate(async (source) => JSON.parse(JSON.stringify(await (await import('/tflw/engine/engine.js')).run(source))), SOURCE);
      assert.equal(expected.length, 3);
      assert.deepEqual(said(report), expected);
      // Firefox asks for the page's own icon when it gets to it, which can be after the page has loaded.
      const own = /\/tflw\/(?:.+\.(?:js|css)|favicon[\w-]*\.(?:svg|png)|apple-touch-icon\.png)$/;
      assert.deepEqual(sent.filter((u) => !(u.startsWith(site.base) && own.test(u))), [], 'no request leaves the page');
    } finally {
      await browser.close();
    }
  });
}

test('Run answers on the playground and on the home page, for what it can do and what it cannot', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto(`${site.base}playground/`);
    const starts = { api: /^PASS/, security: /^PASS/, browser: /cannot start another browser/, load: /would measure this web page/ };
    for (const [id, answer] of Object.entries(starts)) {
      await page.click(`[data-starter=${id}]`);
      await page.click('.pg-run');
      await page.locator('.run-verdict, .run-elsewhere').filter({ hasText: answer }).waitFor({ timeout: 10_000 });
    }
    await page.click('[data-starter=mistakes]');
    assert.equal(await page.locator('.run-result').textContent(), '', 'a changed file has no result yet');
    assert.ok(await page.locator('.pg-run').isDisabled(), 'and a file with mistakes is not run');

    await page.goto(site.base);
    const source = page.locator('.try textarea');
    const says = (text) => page.locator('.try .run-result').getByText(text).first().waitFor();
    const original = await source.inputValue();
    await page.click('.try .go');
    await page.locator('.try .run-verdict.ok').filter({ hasText: '2 of 2 passed' }).waitFor();
    // Each suggestion changes the file and runs it.
    await page.click('.try [data-change="0"]');
    await says('expected body.discount to equal 280, but got 0');
    await page.click('.try [data-change="1"]');
    await says('expected body.discount to equal 280, but got 700');
    await page.click('.try [data-change="2"]');
    await says(/^Line 3/);
    await page.click('.try .again');
    assert.equal(await source.inputValue(), original);
    // And so does typing; the colours under the text say the same words as the text.
    await source.fill(original.replace('2520', '99'));
    assert.equal((await page.locator('.try pre').textContent()).trimEnd(), (await source.inputValue()).trimEnd());
    await page.click('.try .go');
    await says('expected body.total to equal 99, but got 2520');
  } finally {
    await browser.close();
  }
});
