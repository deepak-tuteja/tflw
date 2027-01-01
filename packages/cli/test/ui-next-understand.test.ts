// The page being built beside today's (`tflw ui --next`): the runs kept, what one test did in each,
// and what the security checks found.
//
// The built page over a small project whose shop is changed between runs, in a real browser. Every
// run is a real one; what the page says is held against the `results.json` each wrote.
//
// Reads settle: each waits for the thing it reads (see the rule in `ui-page.test.ts`).

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import type { RunReport } from '@tflw/runtime';
import type { UiServer } from '../src/ui-server.js';
import { startUiCoverage, stopUiCoverage } from './ui-coverage.js';
import { buildPage, execRun, faultsOf, newestOf, newPageIn, refused, saysOn, serve, settlesOn } from './ui-next-page.js';
import { stagedSetup } from '../../../scripts/test-staging.mjs';

let scratch: string;
let staticDir: string;
let root: string;
let shop: Server;
let server: UiServer;
let url: string;
let browser: Browser;
let page: Page;
/** What the shop does: the tests never change, so what a run finds is the shop's doing. */
const does = { packs: true, guarded: true, waitMs: 0 };

const SHOP = `test "the shelf has coffee"
  api GET /items
  expect status equals 200

test "an order is packed"
  api POST /orders
  expect status equals 200
  api GET /orders/1
  expect status equals 200
`;
const SAFE = `test "the front page is guarded"
  api GET /
  expect response has no serious security violations
`;
const BUSY = `test "the shelf holds up"
  hold 1 users for 1s
  threshold p95 duration is less than 2000ms
  threshold error rate is less than 1%
  api GET /items
  expect status equals 200
`;

const runs = async (): Promise<string[]> => (await readdir(join(root, 'report', 'runs'))).sort();
const reportOf = async (id: string): Promise<RunReport> => JSON.parse(await readFile(join(root, 'report', 'runs', id, 'results.json'), 'utf8')) as RunReport;
const shown = (r: RunReport): string[] => r.tests.map((t) => `${t.name}: ${t.ok ? 'ok' : 'bad'}`).sort();

const setup = stagedSetup(async () => {
  scratch = await mkdtemp(join(tmpdir(), 'tflw-next-understand-'));
  staticDir = join(scratch, 'ui');
  shop = createServer((req, res) => {
    const send = (status: number, type: string, body: string, headers = {}): void => void res.writeHead(status, { 'content-type': type, 'x-content-type-options': 'nosniff', ...headers }).end(body);
    if (req.url === '/') send(200, 'text/html', '<!doctype html><title>Shop</title><p>Open', does.guarded ? { 'content-security-policy': "default-src 'self'; frame-ancestors 'none'", 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer' } : { 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer' });
    else if (req.url === '/orders') send(does.packs ? 200 : 202, 'application/json', '{"id":1}');
    else setTimeout(() => send(200, 'application/json', '{"items":["Filter coffee"]}'), does.waitMs);
  });
  await new Promise<void>((done) => shop.listen(0, '127.0.0.1', done));
  const shopUrl = `http://127.0.0.1:${(shop.address() as { port: number }).port}`;
  root = join(scratch, 'shop');
  await mkdir(join(root, 'tests'), { recursive: true });
  await writeFile(join(root, 'tflw.config'), `env local default\n  api "${shopUrl}"\n  authorized target "${shopUrl}" reason "the shop this test started"\n`);
  await writeFile(join(root, 'tests', 'busy.tflw'), BUSY);
  await writeFile(join(root, 'tests', 'safe.tflw'), SAFE);
  await writeFile(join(root, 'tests', 'shop.tflw'), SHOP);
  await Promise.all([buildPage(staticDir), execRun(root).then(async () => {
    assert.deepEqual(shown(await newestOf(root)), ['an order is packed: ok', 'the front page is guarded: ok', 'the shelf has coffee: ok', 'the shelf holds up: ok'], 'the run that everything after is compared with');
  })]);
  ({ server, url } = await serve(root, staticDir));
  browser = await chromium.launch();
  page = await newPageIn(browser, { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  await startUiCoverage(page, 'next-understand');
  await page.goto(url);
});
before(setup.begin);
after(async () => {
  await setup.settled();
  if (page !== undefined) await stopUiCoverage(page, staticDir);
  await browser?.close();
  await server?.close();
  shop?.closeAllConnections();
  shop?.close();
  if (scratch !== undefined) await rm(scratch, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

const states = (p = page): Promise<string[]> => p.locator('.wall [data-test]').evaluateAll((all) => all.map((e) => `${e.getAttribute('data-test')}: ${e.getAttribute('data-state')}`).sort());
const blocks = (): Promise<string[]> => page.locator('[data-run]').evaluateAll((all) => all.map((e) => (e.querySelector('i')!.textContent === '' ? '0' : e.querySelector('i')!.textContent!)));
const settles = <T>(what: string, got: () => Promise<T>, want: T): Promise<void> => settlesOn(page, what, got, want);
const says = (selector: string, want: RegExp): Promise<void> => saysOn(page, selector, want);
const idle = (): Promise<void> => page.locator('.app:not([data-running])').waitFor();
const toWall = async (): Promise<void> => {
  await page.locator('.logo').click();
  await page.locator('.wall').waitFor();
};
const openTest = async (name: string): Promise<void> => {
  await toWall();
  await page.locator(`.wall [data-test="${name}"]`).click();
  await page.locator(`[data-test-page="${name}"]`).waitFor();
};

test('one full run is not a row, and two are, with what changed between them', async () => {
  await page.locator('.wall [data-state="ok"]').first().waitFor();
  assert.equal(await page.locator('[data-runs]').count(), 0);
  Object.assign(does, { packs: false, guarded: false, waitMs: 40 });
  await execRun(root);
  await settles('a block for each, with how many failed', blocks, ['0', '2']);
  await says('[data-changes]', /2 started failing[\s\S]*1 got slower/);
  await page.locator('[data-changes] .chip.bad').click();
  await settles('the chip leaves the tests it counts standing', () => page.locator('.wall .ti:not(.out)').evaluateAll((all) => all.map((e) => e.getAttribute('data-test')).sort()), ['an order is packed', 'the front page is guarded']);
  await page.locator('[data-changes] .chip.bad').click();
  await settles('and pressed again all of them', () => page.locator('.wall .ti.out').count(), 0);
});

test('a small run gets no block: it changes the tiles and the newest count', async () => {
  does.packs = true;
  await execRun(root, 'tests/shop.tflw');
  await settles('still two blocks', blocks, ['0', '1']);
  await says('[data-changes]', /1 started failing/);
  does.packs = false;
  await execRun(root, 'tests/shop.tflw');
  await settles('and back', blocks, ['0', '2']);
});

test('an old run is what it held then, and says so', async () => {
  const [first] = await runs();
  await page.locator('[data-run]').first().focus();
  await page.keyboard.press('Enter');
  await says('[data-looking]', /You are looking at the run today at/);
  await settles('each test as that run left it', states, shown(await reportOf(first!)));
  await settles('and the keyboard is still on the run it opened', () => page.locator('[data-run]:focus').getAttribute('data-run'), first!);
  await settles('nothing there starts a run of the past', () => page.locator('.lane .lk').count(), 0);
  await says('[data-changes]', /The oldest full run kept/);
  await page.keyboard.press('ArrowRight');
  await settles('the arrow goes to the next one, which is now', () => page.locator('[data-looking]').count(), 0);
  await page.keyboard.press('ArrowLeft');
  await page.locator('[data-looking]').waitFor();
  await page.goBack();
  await settles('Back is back', () => page.locator('[data-looking]').count(), 0);
});

test('a test says since when it fails, and each square opens it in that run', async () => {
  await openTest('an order is packed');
  await settles('what it did, oldest first', () => page.locator('[data-history] button').evaluateAll((all) => all.map((e) => e.className)), ['pass', 'fail', 'pass', 'fail']);
  await says('[data-history]', /Passed in between, and last failed today at/);
  await page.locator('[data-history] button').nth(1).click();
  await page.locator('[data-looking]').waitFor();
  await says('[data-why]', /Line 7 failed/);
  await settles('the step it did not reach, from a file that is still the same', () => page.locator('[data-steps] [data-card="wait"]').count(), 1);
  await writeFile(join(root, 'tests', 'shop.tflw'), `# moved down\n${SHOP}`);
  await settles('and not from one that has changed', () => page.locator('[data-steps] [data-card="wait"]').count(), 1);
  await execRun(root, 'tests/shop.tflw');
  await settles('once a newer run has read it', () => page.locator('[data-steps] [data-card="wait"]').count(), 0);
  await page.getByRole('button', { name: 'Source', exact: true }).click();
  await says('main .note', /changed since that run/);
  await page.getByRole('button', { name: 'Steps', exact: true }).click();
  await page.locator('[data-now]').click();
  await settles('the same test, now', () => page.locator('[data-looking]').count(), 0);
  await page.locator('[data-test-page="an order is packed"]').waitFor();
});

test('a load test shows its speed run by run', async () => {
  await openTest('the shelf holds up');
  await says('[data-trend]', /Slower since today at/);
  const want = await Promise.all((await runs()).map(reportOf)).then((all) => all.flatMap((r) => r.tests.flatMap((t) => (t.kind === 'workload' ? [String(t.metrics.durations.p95)] : []))));
  await settles('the numbers the reports hold', () => page.locator('[data-trend] b').allInnerTexts(), want);
});

test('a weakness: in plain words, accepted into a new list, and taken out again', async () => {
  await toWall();
  await page.locator('[data-weak="sec/csp-missing"] button').click();
  await page.locator('[data-security]').waitFor();
  const card = page.locator('[data-weakness="sec/csp-missing"]');
  await says('[data-weakness="sec/csp-missing"]', /The page lets scripts from anywhere run[\s\S]*To fix it:[\s\S]*First seen today at[\s\S]*the front page is guarded/);
  await settles('the longer text waits to be asked for', () => card.locator('.more p').first().isVisible(), false);
  await card.getByText('More detail').click();
  await says('.more', /tflw saw:/);

  await card.locator('[data-accept="on"]').click();
  await card.locator('[data-start-list]').click();
  await says('[data-said]', /Accepted, and written to accepted\.json/);
  await page.locator('[data-accepted][data-weakness="sec/csp-missing"]').waitFor();
  await idle();
  assert.match(await readFile(join(root, 'tflw.config'), 'utf8'), /^defaults\n {2}baseline "accepted\.json"/);
  const list = JSON.parse(await readFile(join(root, 'accepted.json'), 'utf8')) as { accepted: { rule: string; endpoint: string }[] };
  assert.deepEqual(list.accepted.map((a) => `${a.rule} ${a.endpoint}`), ['sec/csp-missing GET /']);
  assert.deepEqual(shown(await newestOf(root)), ['the front page is guarded: ok'], 'the test that found it ran again and passes');
  await toWall();
  await settles('only the order is still failing', states, ['an order is packed: bad', 'the front page is guarded: ok', 'the shelf has coffee: ok', 'the shelf holds up: ok']);
  await execRun(root);
  await page.locator('[data-run]').nth(2).waitFor();
  await says('[data-changes]', /1 passing because a weakness was accepted/);

  await page.locator('[data-to-security]').click();
  await page.locator('[data-accept="off"]').click();
  await says('[data-said]', /Taken out of accepted\.json/);
  await page.locator('[data-weakness="sec/csp-missing"]:not([data-accepted])').waitFor();
  await idle();
  assert.deepEqual(JSON.parse(await readFile(join(root, 'accepted.json'), 'utf8')), { version: 1, accepted: [] });
  assert.deepEqual(shown(await newestOf(root)), ['the front page is guarded: bad']);
  await page.locator('[data-unchecked] summary').click();
  await says('[data-unchecked]', /needs an answer that sets a cookie/);
});

test('a run that is not kept any more says so', async () => {
  await page.goto(`${url}#/run/2020-01-01T00-00-00-000Z/`);
  await says('#main', /That run is not kept any more/);
  await page.getByRole('button', { name: 'Back to now' }).click();
  await page.locator('.wall [data-test]').first().waitFor();
});

test('every screen can be read: contrast, sizes, width and no motion, light and dark', async () => {
  const p = await newPageIn(browser, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  try {
    for (const scheme of ['dark', 'light'] as const) {
      await p.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      const look = async (what: string, limit = Infinity): Promise<void> => {
        for (const width of [1100, 1440, 1920]) {
          await p.setViewportSize({ width, height: 900 });
          const { faults, words } = await faultsOf(p);
          assert.deepEqual(faults, [], `${what}, ${scheme}, ${width}`);
          assert.ok(words <= limit, `${what}: ${words} words of the page’s own, the limit is ${limit}`);
        }
      };
      await p.goto(url);
      await p.reload();
      await p.locator('[data-run]').first().waitFor();
      await look('the row of runs', 150);
      await p.locator('[data-run]').first().click();
      await p.locator('[data-looking]').waitFor();
      await look('an old run', 150);
      await p.locator('[data-now]').click();
      await p.locator('.wall [data-test="the front page is guarded"]').click();
      await p.locator('.fd').waitFor();
      await look('a weakness on its test');
      await p.locator('[data-row="the shelf holds up"]').click();
      await p.locator('[data-trend]').waitFor();
      await look('a load test’s speed');
      await p.locator('[data-to-security]').click();
      await p.locator('.more summary').first().click();
      await p.locator('[data-unchecked] summary').click();
      await look('the weaknesses');
    }
    assert.deepEqual(await refused(p), [], 'and the page broke none of its own rules');
  } finally {
    await p.close();
  }
  assert.deepEqual(await refused(page), [], 'nor did the one every test above used');
});
