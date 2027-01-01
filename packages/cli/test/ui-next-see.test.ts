// The page being built beside today's (`tflw ui --next`): seeing every test, and running them.
//
// The built page, served by `UiServer` over a small project, in a real browser. What a run did is
// read from the `results.json` it wrote, never written here. A later part of the page gets a file of
// its own, so the files can run at the same time; `ui-page.test.ts` keeps today's page as it is.
//
// Reads settle: each waits for the thing it reads (see the rule in `ui-page.test.ts`).

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile, execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer, type Server, type ServerResponse } from 'node:http';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright';
import type { RunReport } from '@tflw/runtime';
import { UiServer } from '../src/ui-server.js';
import { coverageBuildArgs, startUiCoverage, stopUiCoverage } from './ui-coverage.js';
import { settle, untilEqual } from './settle.js';
import { stagedSetup } from '../../../scripts/test-staging.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const uiRoot = join(here, '..', '..', 'ui');
const cliEntry = join(here, '..', 'src', 'cli.ts');
const tsxLoader = import.meta.resolve('tsx');
const TOKEN = 'next-page-test-token-0123456789ab';
// Windows delivers no signal from one process to another, and Stop is one.
const SIGNALS_UNOBSERVABLE = process.platform === 'win32' ? 'no signals between processes on Windows' : false;

let scratch: string;
let staticDir: string;
let root: string;
let shop: Server;
let shopUrl: string;
/** Requests to `/slow` that have not been answered: a test that stays running until it is let go. */
const held: ServerResponse[] = [];
let server: UiServer;
let url: string;
let browser: Browser;
let page: Page;

const SHOP = `@shop
test "the shelf has coffee"
  api GET /items
  expect status equals 200
  capture body.first as first
  api GET /items/{first}
  expect body.name equals "Filter coffee"

@shop @slow
test "an order is packed"
  api POST /orders
  expect status equals 200
  api GET /orders/1
  expect status equals 200

with each
  | cup     |
  | "small" |
  | "large" |
test "a {cup} cup"
  api GET /items
  expect status equals 200
`;
const PAGES = `test "the shop opens"
  open "/shop"
  within css "main"
    expect text "Open all day" is visible
  api GET /items
  expect status equals 200
`;
const BUSY = `test "the shelf holds up"
  hold 2 users for 2s
  threshold p95 duration is less than 2000ms
  threshold error rate is less than 1%
  api GET /items
  expect status equals 200
`;
const TILES = 6;

const newPage = async (options?: Parameters<Browser['newPage']>[0]): Promise<Page> => {
  const p = await browser.newPage(options);
  p.setDefaultTimeout(20_000);
  await p.addInitScript({ content: "window.__refused = []; document.addEventListener('securitypolicyviolation', (e) => window.__refused.push(e.violatedDirective)); addEventListener('error', (e) => window.__refused.push(String(e.message)));" });
  return p;
};
const refused = (p: Page): Promise<readonly string[]> => p.locator('html').evaluate((el) => (el.ownerDocument.defaultView as unknown as { __refused: string[] }).__refused);

const setup = stagedSetup(async () => {
  scratch = await mkdtemp(join(tmpdir(), 'tflw-next-see-'));
  const viteManifest = createRequire(uiRoot).resolve('vite/package.json');
  const vite = join(dirname(viteManifest), (JSON.parse(await readFile(viteManifest, 'utf8')) as { bin: { vite: string } }).bin.vite);
  staticDir = join(scratch, 'ui');
  execFileSync(process.execPath, [vite, 'build', '--outDir', staticDir, '--logLevel', 'warn', ...coverageBuildArgs()], { cwd: uiRoot, stdio: 'pipe' });
  shop = createServer((req, res) => {
    const json = (status: number, body: unknown): void => void res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
    if (req.url === '/slow') held.push(res);
    else if (req.url === '/shop') res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Shop</title><main>Open all day</main>');
    else if (req.url === '/orders') json(202, { id: 1 });
    else if (req.url?.startsWith('/items/')) json(200, { name: 'Filter coffee' });
    else json(200, { first: 1, items: ['Filter coffee'] });
  });
  await new Promise<void>((done) => shop.listen(0, '127.0.0.1', done));
  shopUrl = `http://127.0.0.1:${(shop.address() as { port: number }).port}`;
  root = join(scratch, 'shop');
  await mkdir(join(root, 'tests'), { recursive: true });
  await writeFile(join(root, 'tflw.config'), config());
  await writeFile(join(root, 'tests', 'busy.tflw'), BUSY);
  await writeFile(join(root, 'tests', 'pages.tflw'), PAGES);
  await writeFile(join(root, 'tests', 'shop.tflw'), SHOP);
  ({ server, url } = await serve(root));
  browser = await chromium.launch();
  page = await newPage({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  await startUiCoverage(page, 'next-see');
  await page.goto(url);
});
const config = (): string => `env local default\n  api "${shopUrl}"\n  web "${shopUrl}"\n`;
const serve = async (dir: string): Promise<{ server: UiServer; url: string }> => {
  const s = new UiServer({ token: TOKEN, root: dir, cliEntry, execArgv: ['--import', tsxLoader], staticDir, page: 'next.html' });
  return { server: s, url: `http://127.0.0.1:${await s.listen(0)}/?token=${TOKEN}` };
};

before(setup.begin);
after(async () => {
  await setup.settled();
  for (const res of held.splice(0)) res.end('{}');
  if (page !== undefined) await stopUiCoverage(page, staticDir);
  await browser?.close();
  await server?.close();
  shop?.closeAllConnections();
  shop?.close();
  if (scratch !== undefined) await rm(scratch, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

const idle = (p: Page = page): Promise<void> => p.locator('.app:not([data-running])').waitFor();
const states = (p: Page = page): Promise<string[]> => p.locator('.wall [data-test]').evaluateAll((all) => all.map((e) => `${e.getAttribute('data-test')}: ${e.getAttribute('data-state')}`).sort());
const settles = async <T>(what: string, got: () => Promise<T>, want: T, p: Page = page): Promise<void> => {
  const s = await settle(got, untilEqual(want), { attempts: 100, delayMs: 50, page: p });
  assert.deepEqual(s.value, want, what);
};
const text = (selector: string, p: Page = page): Promise<string> => p.locator(selector).first().innerText();
/** Waits until the text there matches, and shows what it was when it never does. */
const says = async (selector: string, want: RegExp, p: Page = page): Promise<void> => {
  const s = await settle(() => text(selector, p), { what: `text matching ${want}`, reached: (v) => want.test(v), rule: 'equal' }, { attempts: 100, delayMs: 50, page: p });
  assert.match(s.value, want);
};
const newest = async (dir = root): Promise<RunReport> => {
  const runs = (await readdir(join(dir, 'report', 'runs'))).sort();
  return JSON.parse(await readFile(join(dir, 'report', 'runs', runs.at(-1)!, 'results.json'), 'utf8')) as RunReport;
};
const shown = (r: RunReport): string[] => r.tests.map((t) => `${t.name}: ${t.ok ? 'ok' : 'bad'}`).sort();
const toWall = async (): Promise<void> => {
  await page.locator('.logo').click();
  await page.locator('.wall').waitFor();
};
const openTest = async (name: string): Promise<void> => {
  if ((await page.locator('.wall').count()) === 0) await toWall();
  await page.locator(`.wall [data-test="${name}"]`).first().click();
  await page.locator(`[data-test-page="${name}"]`).waitFor();
};

test('before any run: every test is there, and opening one shows what it will do', async () => {
  await page.locator('.wall').waitFor();
  await settles('the table counts once until its rows have run', () => text('h1'), '5 tests, none run yet.');
  await openTest('the shelf has coffee');
  await settles('its steps, from the file', () => page.locator('[data-steps] [data-card]').evaluateAll((all) => all.map((e) => e.getAttribute('data-card'))), ['wait', 'wait']);
  await says('.note', /has not run yet/);
  await toWall();
});

test('Run all shows each test as it is reached, and ends on exactly what the report holds', async () => {
  await page.locator('[data-run-all]').click();
  await page.locator('[data-stop]').waitFor();
  await page.locator('h1 .now').waitFor();
  // The load test is two seconds of it, so its tile is seen running, with its count.
  await page.locator('.ti[data-state="run"]', { hasText: 'times so far' }).waitFor();
  await idle();
  const report = await newest();
  assert.equal(report.tests.length, TILES);
  await settles('the tiles are the report', () => states(), shown(report));
  await settles('h1', () => text('h1'), `1 test failed. The other ${TILES - 1} passed.`);
  await settles('the headline already says it', () => page.locator('[data-note]').count(), 0);
  await says('[data-failed]', /tests\/shop\.tflw, line 12: expected status 200, got 202/);
});

test('a failed test: the line, both values, the answer, and the steps it did not reach', async () => {
  await page.locator('[data-failed] button').click();
  await page.locator('[data-test-page="an order is packed"]').waitFor();
  await says('[data-why]', /Line 12 failed[\s\S]*Expected status\s*200[\s\S]*It answered\s*202/);
  await settles('one failed, one not reached', () => page.locator('[data-steps] [data-card]').evaluateAll((all) => all.map((e) => e.getAttribute('data-card'))), ['bad', 'wait']);
  await says('[data-answer]', /202[\s\S]*POST \/orders[\s\S]*id\s*1/);
  await page.getByRole('button', { name: 'Flow', exact: true }).click();
  await page.locator('[data-flow] [data-card="bad"] [data-why]').waitFor();
  await page.getByRole('button', { name: 'Source', exact: true }).click();
  await settles('the line that failed', () => page.locator('main .src li.bad').getAttribute('data-line'), '12');
  await says('main .src', /^@shop @slow\ntest "an order is packed"[\s\S]*GET \/orders\/1/m);
  await settles('and not the test below it', async () => (await text('main .src')).includes('with each'), false);
  await page.getByRole('button', { name: 'Steps', exact: true }).click();
});

test('the flow ties a kept value to the request that uses it', async () => {
  await openTest('the shelf has coffee');
  await page.getByRole('button', { name: 'Flow', exact: true }).click();
  await page.locator('[data-flow] path.kept').waitFor({ state: 'attached' });
  await settles('the value’s name', () => page.locator('[data-flow] text').allTextContents(), ['first']);
  await page.getByRole('button', { name: 'Steps', exact: true }).click();
});

test('each way to run some of the tests runs as many as it says', async () => {
  for (const [name, count] of [['What failed', 1], ['API', 6], ['Browser', 1], ['@slow', 1]] as const) {
    await toWall();
    await page.getByRole('button', { name: 'Run only some tests' }).click();
    const item = page.getByRole('menuitem', { name: new RegExp(`^${name} `) });
    await settles(`${name}, beside it`, () => item.locator('small').innerText(), String(count));
    await item.click();
    await page.locator('[data-stop]').waitFor();
    await idle();
    await page.locator('[data-note]').waitFor();
    assert.equal((await newest()).tests.length, count, `${name}, run`);
    await settles('and the others stay as they were', () => page.locator('.wall [data-test]').count(), TILES);
  }
  await says('[data-note]', /You just ran @slow, 1 test: it failed\./);
});

test('one test runs from its own page, and a fixed one turns green there', async () => {
  await writeFile(join(root, 'tests', 'shop.tflw'), SHOP.replace('api POST /orders\n  expect status equals 200', 'api POST /orders\n  expect status equals 202'));
  await openTest('an order is packed');
  await page.locator('[data-run-one]').click();
  await page.locator('[data-test-page="an order is packed"][data-state="ok"]').waitFor();
  await idle();
  await settles('both steps', () => page.locator('[data-steps] [data-card="ok"]').count(), 2);
  await toWall();
  await settles('the headline', () => text('h1'), `All ${TILES} passed.`);
  await settles('the failures are remembered', () => page.locator('.ti small.lately').count(), 1);
});

test('a row of a table says that its table runs whole', async () => {
  await openTest('a large cup');
  await settles('[data-run-one]', () => text('[data-run-one]'), 'Run all 2 rows');
});

test('Stop: what ran is new, what did not says so and keeps its last result', { skip: SIGNALS_UNOBSERVABLE }, async () => {
  const before = (await newest()).startedAt;
  await writeFile(join(root, 'tests', 'pages.tflw'), PAGES.replace('api GET /items', 'api GET /slow'));
  await toWall();
  await page.locator('[data-run-all]').click();
  await page.locator('.ti[data-state="run"]', { hasText: 'the shop opens' }).waitFor();
  await settles('the held request', async () => held.length, 1);
  await page.locator('[data-stop]').click();
  await settles('it says it is stopping', () => text('h1'), 'Stopping. The tests already running finish first.');
  for (const res of held.splice(0)) res.writeHead(200, { 'content-type': 'application/json' }).end('{}');
  await idle();
  const report = await newest();
  assert.notEqual(report.startedAt, before);
  assert.equal(report.aborted, true, 'the stopped run was kept');
  await settles('the headline', () => text('h1'), `Stopped after ${report.tests.length} of ${TILES}.`);
  await says('[data-note]', new RegExp(`The other ${TILES - report.tests.length} show what they did last time`));
  const ran = report.tests.map((t) => t.name);
  const out = (): Promise<(string | null)[]> => page.locator('.wall .out').evaluateAll((all) => all.map((e) => e.getAttribute('data-test')));
  await settles('each test that did not run is set back', async () => (await out()).length, TILES - ran.length);
  await settles('and none that did', async () => (await out()).filter((name) => ran.includes(name!)), []);
  await writeFile(join(root, 'tests', 'pages.tflw'), PAGES);
});

test('a load test shows its numbers while it runs, and the report’s when it is done', async () => {
  await openTest('the shelf holds up');
  await page.locator('[data-run-one]').click();
  await page.locator('[data-live-load] .nums').waitFor();
  await says('[data-live-load]', /Running now[\s\S]* of 2 s[\s\S]*times run[\s\S]*2\s*users now/);
  await says('[data-live-load] [data-limits]', /Errors 0% inside the limit of 1% so far/);
  await idle();
  const [t] = (await newest()).tests;
  assert.ok(t?.kind === 'workload');
  await settles('times run', () => text('[data-load-result] .nums b'), t.metrics.iterations.toLocaleString('en'));
  assert.ok(t.metrics.iterations > 0);
});

test('a run started in a terminal is followed here', async () => {
  await toWall();
  const child = spawn(process.execPath, ['--import', tsxLoader, cliEntry, 'run', 'tests/busy.tflw', '--no-color'], { cwd: root, stdio: 'ignore' });
  try {
    await page.locator('[data-outside]').waitFor();
    await says('h1', /^Running\. \d+ done\.$/);
    await settles('the page cannot stop it, so it does not offer to', () => page.locator('[data-stop]').count(), 0);
    await idle();
  } finally {
    child.kill();
  }
});

test('a mistake in a file is said, and a run that cannot start says why', async () => {
  await writeFile(join(root, 'tests', 'pages.tflw'), PAGES.replace('is visible', 'is vsible'));
  await page.reload();
  await says('[data-broken]', /tests\/pages\.tflw has 1 error/);
  await page.locator('[data-run-all]').click();
  await page.locator('.problem').waitFor();
  await settles('h1', () => text('h1'), 'The run could not start.');
  await says('.problem', /tests\/pages\.tflw:4/);
  await writeFile(join(root, 'tests', 'pages.tflw'), PAGES);
  await page.reload();
  await page.locator('.wall').waitFor();
  await settles('the mistake is gone', () => page.locator('[data-broken]').count(), 0);
});

test('the keyboard reaches everything: skip, search, arrows, open, and back', async () => {
  const focused = (): Promise<string> => page.locator(':focus').evaluate((e) => e.getAttribute('aria-label') ?? e.textContent ?? '');
  const press = async (...keys: string[]): Promise<void> => {
    for (const k of keys) await page.keyboard.press(k);
  };
  await page.reload();
  await page.locator('.wall').waitFor();
  await press('Tab');
  await settles('first, past the header', focused, 'Skip to the tests');
  await press('Enter');
  await settles('into the wall', () => page.locator('main :focus').count(), 1);
  await openTest('the shelf has coffee');
  await press('/');
  await page.keyboard.type('cup');
  await settles('the search', () => page.locator('nav .r').count(), 2);
  await press('ArrowDown', 'ArrowDown', 'Enter');
  await page.locator('[data-test-page="a large cup"]').waitFor();
  await press('Escape');
  await page.locator('.wall').waitFor();
  await page.goBack();
  await page.locator('[data-test-page="a large cup"]').waitFor();
  await toWall();
  await page.getByRole('button', { name: 'Run only some tests' }).press('Enter');
  await page.locator('[role=menuitem]:focus').waitFor();
  await press('Escape');
  await settles('the menu gives the focus back', focused, 'Run only some tests');
});

test('light or dark follows the computer until the button is pressed, and then is kept', async () => {
  const look = (p: Page): Promise<string | null> => p.locator('html').getAttribute('data-look');
  const p = await newPage({ colorScheme: 'light' });
  try {
    await p.goto(url);
    await p.locator('.wall').waitFor();
    assert.equal(await look(p), 'light');
    await p.emulateMedia({ colorScheme: 'dark' });
    await settles('with the computer', () => look(p), 'dark', p);
    await p.locator('[data-look][aria-label]').click();
    await settles('turned', () => look(p), 'light', p);
    await p.reload();
    await p.locator('.wall').waitFor();
    assert.equal(await look(p), 'light', 'and kept, whatever the computer says');
  } finally {
    await p.close();
  }
});

/** What is wrong with the screen as it is: text too faint or small, a target too small, a page wider
 *  than its window, a design record's number, a button with no name. Run in the page, as text: this
 *  package's tests have no DOM in their types. */
const FAULTS = `(() => {
  const rgb = (c) => { const m = c.match(/[\\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; };
  const over = (f, g) => [0, 1, 2].map((i) => f[i] * f[3] + g[i] * (1 - f[3]));
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const behind = (e) => {
    const layers = [];
    for (let n = e; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      const g = /linear/.test(s.backgroundImage) ? s.backgroundImage.match(/rgba?\\([^)]*\\)/g) : null;
      if (g) { layers.push(g.map(rgb)); if (g.every((x) => rgb(x)[3] === 1)) break; }
      const c = rgb(s.backgroundColor);
      if (c[3] > 0) { layers.push([c]); if (c[3] === 1) break; }
    }
    let out = [[255, 255, 255]];
    for (const layer of layers.reverse()) out = out.flatMap((o) => layer.map((l) => over(l, o)));
    return out;
  };
  const faults = new Set();
  let words = 0;
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const t = walk.currentNode.data.trim();
    const e = walk.currentNode.parentElement;
    if (t === '' || !e.checkVisibility() || e.closest('script, .sr, .skip, svg')) continue;
    // The page's own words: what a test is called or holds is its author's.
    if (!e.closest('[data-test], .r, .test h1, .src, .words, .tree, [data-failed], h3, pre, .tag')) words += t.split(/\\s+/).length;
    const s = getComputedStyle(e);
    const px = parseFloat(s.fontSize);
    if (px < 11) faults.add('small text: ' + t);
    if (e.closest('.b:disabled')) continue;
    const need = px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5;
    for (const g of behind(e)) {
      const a = lum(over(rgb(s.color), g));
      const b = lum(g);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < need) faults.add('faint: ' + t.slice(0, 40) + ' ' + ratio.toFixed(2));
    }
  }
  for (const e of document.querySelectorAll('button, input, summary')) {
    const r = e.getBoundingClientRect();
    if (r.width > 0 && (r.height < 23.5 || r.width < 23.5)) faults.add('small target: ' + e.textContent.slice(0, 30) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
    if (e.tagName === 'BUTTON' && !(e.getAttribute('aria-label') || e.textContent.trim())) faults.add('a button with no name');
  }
  for (const q of ['html', '.top', 'main', 'nav', 'aside']) {
    const e = document.querySelector(q);
    if (e && e.scrollWidth > e.clientWidth) faults.add('wider than its window: ' + q + ' at ' + innerWidth);
  }
  for (const n of document.body.innerText.match(/\\b[MD]\\d{3,4}\\b/g) ?? []) faults.add('a design record: ' + n);
  if (document.getAnimations().length > 0) faults.add('something moves');
  return { faults: [...faults], words };
})()`;
const faultsOf = (p: Page): Promise<{ faults: string[]; words: number }> => p.evaluate(FAULTS);

test('every screen can be read: contrast, sizes, width, words and no motion, light and dark', async () => {
  // A failure again, so that the red parts are on the screens that are looked at.
  await writeFile(join(root, 'tests', 'shop.tflw'), SHOP);
  await execRun(root, 'tests/shop.tflw');
  const p = await newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  try {
    for (const scheme of ['dark', 'light'] as const) {
      await p.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await p.goto(url);
      await p.reload();
      await p.locator('[data-failed]').waitFor();
      const look = async (what: string, limit: number): Promise<void> => {
        for (const width of [1100, 1440, 1920]) {
          await p.setViewportSize({ width, height: 900 });
          const { faults, words } = await faultsOf(p);
          assert.deepEqual(faults, [], `${what}, ${scheme}, ${width}`);
          assert.ok(words <= limit, `${what}: ${words} words of the page’s own, the limit is ${limit}`);
        }
      };
      await look('the wall', 150);
      await p.getByRole('button', { name: 'Run only some tests' }).click();
      await look('the menu', 150);
      await p.keyboard.press('Escape');
      for (const [name, views] of [['an order is packed', ['Steps', 'Flow', 'Source']], ['the shop opens', ['Steps', 'Flow']], ['the shelf holds up', []]] as const) {
        await p.locator(`[data-test="${name}"], [data-row="${name}"]`).first().click();
        await p.locator(`[data-test-page="${name}"]`).waitFor();
        if (views.length === 0) await look(name, 150);
        for (const view of views) {
          await p.getByRole('button', { name: view, exact: true }).click();
          await p.locator({ Steps: '[data-steps]', Flow: '[data-flow]', Source: 'main .src' }[view]).waitFor();
          await look(`${name}, ${view}`, 150);
        }
      }
      // The control: the same reading, over a page that has each fault.
      await p.locator('main').evaluate((main) => {
        main.insertAdjacentHTML('afterbegin', '<p id="c" style="color:#888;background:#777;font-size:10px;width:5000px">M260 faint</p><button id="d" style="width:9px;height:9px;padding:0"></button>');
      });
      const { faults } = await faultsOf(p);
      for (const kind of ['small text', 'faint', 'small target', 'a button with no name', 'wider than', 'a design record']) assert.ok(faults.some((f) => f.startsWith(kind)), `the reading can see: ${kind}`);
    }
    assert.deepEqual(await refused(p), [], 'and the page broke none of its own rules');
  } finally {
    await p.close();
  }
  assert.deepEqual(await refused(page), [], 'nor did the one every test above used');
});

const execRun = (dir: string, ...args: string[]): Promise<void> =>
  new Promise((done) => execFile(process.execPath, ['--import', tsxLoader, cliEntry, 'run', '--no-color', ...args], { cwd: dir, maxBuffer: 1 << 26 }, () => done()));

test('a thousand tests: squares for the ones that passed, the failures by name, and folders beside a test', async () => {
  const big = join(scratch, 'thousand');
  await mkdir(big, { recursive: true });
  await writeFile(join(big, 'tflw.config'), config());
  for (let f = 0; f < 50; f++) {
    const dir = join(big, 'tests', `area-${f % 5}`);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, `part-${f}.tflw`), Array.from({ length: 20 }, (_, i) => `test "rule ${f * 20 + i}"\n  api GET /items\n  expect status equals ${f * 20 + i === 777 ? 201 : 200}\n`).join('\n'));
  }
  await execRun(big);
  const s = await serve(big);
  const p = await newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  try {
    await p.goto(s.url);
    await p.locator('.sq').first().waitFor();
    await settles('the headline', () => text('h1', p), '1 test failed. The other 999 passed.', p);
    await settles('a square each', () => p.locator('.sq').count(), 999, p);
    await settles('and the failure by name', () => p.locator('.ti').allInnerTexts(), ['rule 777\nexpected 201, got 200'], p);
    assert.deepEqual((await faultsOf(p)).faults, []);
    await p.locator('.ti').click();
    await p.locator('[data-test-page="rule 777"]').waitFor();
    await settles('a folder each', () => p.locator('[data-folder]').count(), 5, p);
    await settles('only the folder being read is open', async () => (await p.locator('nav .r').count()) < 250, true, p);
    await p.locator('.fq').fill('rule 99');
    await settles('the search', () => p.locator('[data-row]').count(), 11, p);
    assert.deepEqual((await faultsOf(p)).faults, []);
  } finally {
    await p.close();
    await s.server.close();
  }
});

test('a folder with no project says what to do', async () => {
  const empty = join(scratch, 'empty');
  await mkdir(empty);
  const s = await serve(empty);
  const p = await newPage();
  try {
    await p.goto(s.url);
    await p.locator('h1').waitFor();
    await says('.alone', /There is no tflw project here yet\.[\s\S]*npx tflw init/, p);
  } finally {
    await p.close();
    await s.server.close();
  }
});
