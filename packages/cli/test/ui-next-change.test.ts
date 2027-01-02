// The page being built beside today's (`tflw ui --next`): changing a test.
//
// The built page over a small project, in a real browser. Every change is made the way a reader makes
// it, and held against the file on disk: nothing is written before Save, then exactly the lines that
// were changed, and always something `tflw check` reads.
//
// Reads settle: each waits for the thing it reads (see the rule in `ui-page.test.ts`).

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer, type Server } from 'node:http';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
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

const SHOP = `# The shop.

@smoke
test "the shelf has coffee"
  api GET /items/1
  expect status equals 200
  expect body.price equals 1500

test "an order is packed"
  api POST /orders body { itemId: 1, qty: 2 }
  expect status equals 200
  capture body.id as orderId
  # It takes a moment.
  api GET /orders/{orderId}
  expect status equals 200
`;
const PRICES = `with each
  | id | name      | price |
  | 1  | "Filter"  | 1400  |
  | 2  | "Decaf"   | 900   |
test "{name} has its price"
  api GET /items/{id}
  expect body.price equals {price}
`;
/** Not as `tflw fmt` would write it, and its author's business. */
const OWN = `test "left as it is"
    api GET   /items/1
    expect status equals 200
`;
const BUSY = `test "the shelf holds up"
  hold 1 users for 1s
  threshold p95 duration is less than 2000ms
  threshold error rate is less than 1%
  api GET /items/1
  expect status equals 200
`;

const disk = (file: string): Promise<string> => readFile(join(root, 'tests', file), 'utf8');
/** What `tflw check` ends on, over the whole project. */
const checks = (): Promise<number> => new Promise((done) => execFile(process.execPath, ['--import', import.meta.resolve('tsx'), join(import.meta.dirname, '..', 'src', 'cli.ts'), 'check'], { cwd: root }, (e) => done(e === null ? 0 : Number(e.code))));

const setup = stagedSetup(async () => {
  scratch = await mkdtemp(join(tmpdir(), 'tflw-next-change-'));
  staticDir = join(scratch, 'ui');
  const items: Record<string, unknown> = { '1': { id: 1, name: 'Filter', price: 1400 }, '2': { id: 2, name: 'Decaf', price: 900 }, '3': { id: 3, name: 'Espresso', price: 1100 } };
  shop = createServer((req, res) => {
    const item = items[/^\/items\/(\d)$/.exec(req.url ?? '')?.[1] ?? ''];
    const body = item ?? (/^\/orders/.test(req.url ?? '') ? { id: 7, state: 'packed' } : null);
    res.writeHead(body === null ? 404 : 200, { 'content-type': 'application/json' }).end(JSON.stringify(body));
  });
  await new Promise<void>((done) => shop.listen(0, '127.0.0.1', done));
  const shopUrl = `http://127.0.0.1:${(shop.address() as { port: number }).port}`;
  root = join(scratch, 'shop');
  await mkdir(join(root, 'tests'), { recursive: true });
  await writeFile(join(root, 'tflw.config'), `env local default\n  api "${shopUrl}"\n  web "${shopUrl}"\n  authorized target "${shopUrl}" reason "the shop this test started"\n\nsession buyer\n  api GET /items/1\n  expect status equals 200\n`);
  for (const [name, text] of [['shop.tflw', SHOP], ['prices.tflw', PRICES], ['own.tflw', OWN], ['busy.tflw', BUSY]] as const) await writeFile(join(root, 'tests', name), text);
  await Promise.all([buildPage(staticDir), execRun(root)]);
  ({ server, url } = await serve(root, staticDir));
  browser = await chromium.launch();
  page = await newPageIn(browser, { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  await startUiCoverage(page, 'next-change');
  await page.goto(url);
  await page.locator('.wall [data-test]').first().waitFor();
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

const settles = <T>(what: string, got: () => Promise<T>, want: T): Promise<void> => settlesOn(page, what, got, want);
const says = (selector: string, want: RegExp): Promise<void> => saysOn(page, selector, want);
const idle = (): Promise<void> => page.locator('.app:not([data-running])').waitFor();
const bar = (name: string): Promise<void> => page.locator('[data-save-bar]').getByRole('button', { name, exact: true }).click();
const clean = (what: string): Promise<void> => settles(what, () => page.locator('[data-save-bar]').count(), 0);
const openTest = async (name: string): Promise<void> => {
  await page.locator('.logo').click();
  await page.locator(`.wall [data-test="${name}"]`).click();
  await page.locator(`[data-test-page="${name}"]`).waitFor();
  // The file is read after the page is drawn, and until then there is nothing to change.
  await page.locator('[data-st], .cm-content').first().waitFor();
};
const rows = (): Promise<string[]> => page.locator('[data-steps] [data-st] .words').evaluateAll((all) => all.map((e) => e.textContent!.trim()));
const more = async (st: number, item: string): Promise<void> => {
  await page.locator(`.rw:has([data-st="${st}"]) .mo`).click();
  await page.getByRole('menuitem', { name: item, exact: true }).click();
};
const view = (name: string): Promise<void> => page.getByRole('button', { name, exact: true }).click();
const box = (label: string): ReturnType<Page['getByLabel']> => page.locator('[data-step-form]').getByLabel(label, { exact: true });

test('a step is a sentence with boxes, opening it changes nothing, and what it writes is one line', async () => {
  await openTest('an order is packed');
  const before = await rows();
  for (let st = 0; st < before.length; st++) {
    await page.locator(`[data-st="${st}"]`).click();
    await page.locator('[data-step-form]').waitFor();
  }
  await page.keyboard.press('Enter');
  await settles('no box left open', () => page.locator('[data-step-form]').count(), 0);
  await clean('and nothing to save');
  await settles('the same steps', rows, before);

  await page.locator('[data-st="0"]').click();
  await box('value of qty').fill('3');
  await page.locator('[data-step-form]').getByText('Add a field').click();
  await page.locator('[data-step-form]').getByLabel('name', { exact: true }).last().fill('gift');
  await page.locator('[data-step-form]').getByLabel('value of gift').fill('for Sam');
  await says('.writes', /Writes: api POST \/orders body \{ itemId: 1, qty: 3, gift: "for Sam" \}/);
  await page.keyboard.press('Enter');
  await says('[data-save-bar]', /1 change, not saved yet/);
  assert.equal(await disk('shop.tflw'), SHOP, 'nothing is written before Save');
  await bar('Save');
  await clean('saved');
  assert.equal(await disk('shop.tflw'), SHOP.replace('qty: 2 }', 'qty: 3, gift: "for Sam" }'));
  await writeFile(join(root, 'tests', 'shop.tflw'), SHOP);
});

test('a wrong check takes what the service answered, and the test runs again', async () => {
  await openTest('the shelf has coffee');
  await says('[data-why]', /1500[\s\S]*1400/);
  await page.locator('[data-take-answer]').click();
  await settles('it passes now', () => page.locator('[data-test-page]').getAttribute('data-state'), 'ok');
  await idle();
  assert.equal(await disk('shop.tflw'), SHOP.replace('1500', '1400'));
});

test('steps are added from a list, by name or as a line, and go away again when cancelled', async () => {
  await openTest('the shelf has coffee');
  await page.keyboard.press('/');
  await page.locator('.palette input').fill('header');
  await page.keyboard.press('Enter');
  await box('value').fill('json');
  await page.keyboard.press('Enter');
  await settles('after the last check', async () => (await rows()).at(-1), 'header "content-type" contains "json"');
  await settles('the keyboard is on the new line', () => page.locator('[data-st]:focus').getAttribute('data-st'), '3');
  await page.keyboard.press('/');
  await page.locator('.palette input').fill('expect body.name equals "Filter"');
  await says('.palette [aria-selected="true"]', /Add this line/);
  await page.keyboard.press('Enter');
  await settles('as it was typed', async () => (await rows()).at(-1), 'body.name equals "Filter"');
  await page.locator('[data-add]').click();
  await page.locator('#offer-0').click();
  await page.locator('[data-step-form]').waitFor();
  await page.keyboard.press('Escape');
  await settles('the step that was cancelled is not there', async () => (await rows()).length, 5);
  await says('[data-save-bar]', /2 changes/);
  await page.keyboard.press('ControlOrMeta+z');
  await settles('undone one at a time', async () => (await rows()).length, 4);
  await bar('Discard');
  await clean('or all at once');
  await settles('as it was', async () => (await rows()).length, 3);
});

test('a value of the answer is checked or kept with two presses', async () => {
  await page.getByRole('button', { name: 'name, "Filter"', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Check it is "Filter"' }).click();
  await settles('a check', async () => (await rows()).at(-1), 'body.name equals "Filter"');
  await page.getByRole('button', { name: 'id, 1', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Keep it for later…' }).click();
  await box('a name for it').fill('coffee');
  await page.keyboard.press('Enter');
  await settles('a name for it', async () => (await rows()).at(-1), 'body.id as coffee');
  await bar('Save and run');
  await settles('and both pass', () => page.locator('[data-steps] .ck.ok').count(), 4);
  await idle();
  assert.match(await disk('shop.tflw'), /equals 1400\n {2}expect body\.name equals "Filter"\n {2}capture body\.id as coffee\n/);
});

test('steps move by menu, by key and by hand, and carry their checks', async () => {
  await openTest('an order is packed');
  const was = await rows();
  await more(3, 'Move up');
  const up = [was[3]!, was[4]!, was[0]!, was[1]!, was[2]!];
  await settles('the request and its check', rows, up);
  await page.keyboard.press('Alt+ArrowDown');
  await settles('and back, by key', rows, was);
  await settles('still on it', () => page.locator('[data-st]:focus').getAttribute('data-st'), '3');
  await clean('which is no change at all');
  await page.locator('[data-st="3"]').dragTo(page.locator('[data-st="0"]'));
  await settles('dragged to the top', rows, up);
  await more(0, 'Delete with its 1 check');
  await settles('deleted', rows, was.slice(0, 3));
  await more(1, 'Duplicate');
  await more(1, 'Add a note');
  await page.locator('dialog input').fill('The shop says yes at once.');
  await page.keyboard.press('Enter');
  await says('.memo', /The shop says yes at once\./);
  await bar('Discard');
  await settles('nothing of it stays', rows, was);
});

test('a name, a tag and a sign-in; the page stays on the test that is called something else now', async () => {
  await openTest('the shelf has coffee');
  await page.locator('.test h1').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('coffee is on the shelf');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'More for this test' }).click();
  await page.getByRole('menuitem', { name: 'Name, tags and sign-in…' }).click();
  await page.getByLabel('Tags').fill('@smoke shelf');
  await page.getByLabel('buyer').check();
  await page.keyboard.press('Enter');
  await bar('Save and run');
  await page.locator('[data-test-page="coffee is on the shelf"][data-state="ok"]').waitFor();
  await idle();
  assert.match(await disk('shop.tflw'), /@smoke @shelf\ntest "coffee is on the shelf" as buyer\n/);
  assert.deepEqual((await newestOf(root)).tests.map((t) => t.name), ['coffee is on the shelf']);
  assert.equal(await checks(), 0);
});

test('a table: cells, rows and names are changed in place, and each row says what it did', async () => {
  await openTest('Filter has its price');
  await settles('two rows that passed', () => page.locator('[data-table] .rd .dot.ok').count(), 2);
  await says('.test h1', /Filter has its price/);
  await says('[data-st="0"]', /id = 1/);
  await page.locator('[data-add-row]').click();
  await page.locator('[data-spot="2,0"]').fill('3');
  await page.keyboard.press('Tab');
  await page.keyboard.type('Espresso');
  await page.keyboard.press('Tab');
  await page.keyboard.type('1000');
  await page.locator('[data-spot="h2"]').fill('pence');
  await page.keyboard.press('Enter');
  await says('[data-st="1"]', /pence = 1400/);
  await page.locator('[data-run-one]').click();
  await settles('the new row ran, and is wrong', () => page.locator('[data-table] .rd').evaluateAll((all) => all.map((e) => e.getAttribute('aria-label'))), ['Show row 1, passed', 'Show row 2, passed', 'Show row 3, failed']);
  await idle();
  assert.equal(await disk('prices.tflw'), PRICES.replace(/\|[^]*\|\n/, '| id | name       | pence |\n  | 1  | "Filter"   | 1400  |\n  | 2  | "Decaf"    | 900   |\n  | 3  | "Espresso" | 1000  |\n').replace('{price}', '{pence}'));
  await page.locator('[data-show-row="2"]').click();
  await page.locator('[data-test-page="Espresso has its price"]').waitFor();
  await page.locator('[data-take-answer]').click();
  await settles('its cell takes the answer', () => page.locator('[data-test-page]').getAttribute('data-state'), 'ok');
  await idle();
  assert.match(await disk('prices.tflw'), /"Espresso" \| 1100 /);
  await page.getByRole('button', { name: 'More for row 3' }).click();
  await page.getByRole('menuitem', { name: 'Delete this row' }).click();
  await bar('Save');
  await page.locator('[data-test-page$="has its price"]').waitFor();
  await settles('two again', () => page.locator('[data-table] tbody tr').count(), 2);
});

test('a plain test becomes one that runs with several values', async () => {
  await openTest('coffee is on the shelf');
  await page.getByRole('button', { name: 'More for this test' }).click();
  await page.getByRole('menuitem', { name: 'Run it with several values…' }).click();
  await page.locator('dialog .lits label').first().click();
  await page.getByRole('button', { name: 'Make the table' }).click();
  await page.locator('[data-table]').waitFor();
  await settles('a row with its value, and one to change', () => page.locator('[data-table] tbody tr').count(), 2);
  await page.getByRole('button', { name: 'More for this table' }).click();
  await page.getByRole('menuitem', { name: /Go back to one test/ }).click();
  await settles('and back', () => page.locator('[data-table]').count(), 0);
  await bar('Discard');
});

test('as text: a mistake stands under its line, a new line stays a line, and a fix is one press', async () => {
  await openTest('an order is packed');
  await view('Source');
  const line = page.locator('.cm-line', { hasText: 'capture body.id' });
  await line.click();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('expect status equal 200');
  await page.keyboard.press('Escape');
  await says('[data-mistake]', /Unknown matcher equal\./);
  await says('[data-save-bar]', /Line \d+ has a mistake/);
  await settles('with no empty line under it', () => page.locator('.cm-line:has(.cm-er)').evaluate((e) => e.getBoundingClientRect().bottom - e.querySelector('.cm-er')!.getBoundingClientRect().bottom < 4), true);
  await page.keyboard.press('Enter');
  await page.keyboard.type('log "typed after the message"');
  await settles('the message has not joined two lines', () => page.locator('.cm-line', { hasText: 'log "typed' }).evaluate((e) => e.textContent!.trim()), 'log "typed after the message"');
  await settles('a test with a mistake does not run', () => page.locator('[data-run-one]').isDisabled(), true);
  await view('Steps');
  await says('[data-mistake]', /Unknown matcher/);
  await view('Source');
  await page.locator('[data-mistake] button').click();
  await settles('fixed', () => page.locator('[data-mistake]').count(), 0);
  await bar('Save and run');
  await settles('and run', () => page.locator('[data-test-page]').getAttribute('data-state'), 'ok');
  await idle();
  assert.match(await disk('shop.tflw'), /as orderId\n {2}expect status equals 200\n {2}log "typed after the message"\n/);
  await page.getByRole('button', { name: 'Whole file' }).click();
  await settles('from its first line', () => page.locator('.cm-line').first().innerText(), '# The shop.');
});

test('a mistake can be saved, and the test is still there to be repaired', async () => {
  const good = await disk('shop.tflw');
  await page.locator('.cm-line', { hasText: 'log "typed' }).click();
  await page.keyboard.press('End');
  await page.keyboard.type(' oops');
  await bar('Save anyway');
  await clean('it is written');
  assert.match(await disk('shop.tflw'), /message" oops\n/);
  await openTest('an order is packed');
  await page.locator('[data-mistake]').waitFor();
  // On its words: the message under them is part of the line, and a press on that puts the caret nowhere new.
  await page.locator('.cm-line', { hasText: 'oops' }).click({ position: { x: 30, y: 8 } });
  await page.keyboard.press('End');
  for (let i = 0; i < 5; i++) await page.keyboard.press('Backspace');
  await bar('Save');
  await clean('repaired');
  assert.equal(await disk('shop.tflw'), good);
});

test('a name that is half typed leaves the text open, and the rest of it is not lost', async () => {
  const good = await disk('shop.tflw');
  await page.locator('.cm-line', { hasText: 'test "an order is packed"' }).click({ position: { x: 30, y: 8 } });
  await page.keyboard.press('End');
  for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace');
  await says('[data-save-bar]', /has a mistake/);
  await page.keyboard.type('ed now"');
  await settles('typed on', () => page.locator('.cm-line', { hasText: 'test "' }).first().evaluate((e) => e.textContent), 'test "an order is packed now"');
  await bar('Discard');
  await clean('as it was');
  assert.equal(await disk('shop.tflw'), good);
});

test('a file nobody formatted keeps its own spaces, until it is asked to be tidy', async () => {
  await openTest('left as it is');
  await view('Steps');
  await page.locator('[data-st="1"]').click();
  await box('value').fill('204');
  await page.keyboard.press('Enter');
  await bar('Save');
  await clean('saved');
  assert.equal(await disk('own.tflw'), OWN.replace('200', '204'), 'one line is different');
  await view('Source');
  await page.getByRole('button', { name: 'Tidy up' }).click();
  await bar('Save');
  await clean('tidy');
  assert.equal(await disk('own.tflw'), 'test "left as it is"\n  api GET /items/1\n  expect status equals 204\n');
});

test('a file changed somewhere else is never written over without a word', async () => {
  const theirs = 'test "left as it is"\n  api GET /items/2\n  expect status equals 200\n';
  await view('Steps');
  await page.locator('[data-st="1"]').click();
  await box('value').fill('201');
  await page.keyboard.press('Enter');
  await page.locator('[data-save-bar]').waitFor();
  await writeFile(join(root, 'tests', 'own.tflw'), theirs);
  // The page may see it by itself first, and then there is no Save to press.
  await page.locator('[data-save-bar]').getByRole('button', { name: /^(Save|Keep mine)$/ }).waitFor();
  await page.locator('[data-save-bar]').getByRole('button', { name: 'Save', exact: true }).click({ timeout: 3000 }).catch(() => undefined);
  await says('[data-save-bar]', /This file was changed somewhere else/);
  assert.equal(await disk('own.tflw'), theirs);
  await bar('Take that version');
  await settles('theirs', rows, ['GET /items/2', 'status equals 200']);
});

test('a new test of each kind is written, read and run', async () => {
  await page.keyboard.press('n');
  await settles('it asks for the name first', () => page.locator('dialog input:focus').count(), 1);
  await page.keyboard.press('Enter');
  await says('dialog [role="alert"]', /Give it a name/);
  await page.keyboard.type('an order is packed');
  await page.getByLabel('File').fill('tests/shop.tflw');
  await page.keyboard.press('Enter');
  await says('dialog [role="alert"]', /has a test with that name/);
  await page.getByLabel('What should be true?').fill('decaf is on the shelf');
  await page.getByLabel('First request').fill('/items/2');
  await page.getByLabel('File').fill('tests/new');
  await page.keyboard.press('Enter');
  await page.locator('[data-test-page="decaf is on the shelf"][data-state="none"]').waitFor();
  await settles('its steps', rows, ['GET /items/2', 'status equals 200']);
  await bar('Save and run');

  await page.locator('[data-test-page="decaf is on the shelf"][data-state="ok"]').waitFor();
  await idle();
  assert.equal(await disk('new.tflw'), 'test "decaf is on the shelf"\n  api GET /items/2\n  expect status equals 200\n');
  for (const [kind, name] of [['Browser', 'the page opens'], ['Load', 'it holds up'], ['Security', 'it is safe']] as const) {
    await page.locator('[data-new]').click();
    await page.locator('dialog .kd').getByText(kind, { exact: true }).click();
    await page.getByLabel('What should be true?').fill(name);
    await page.keyboard.press('Enter');
    await page.locator(`[data-test-page="${name}"]`).waitFor();
  }
  await page.keyboard.press('ControlOrMeta+s');
  await clean('all three are written');
  assert.equal(await checks(), 0, 'and tflw reads them');
});

test('a load test is changed as text, beside its numbers', async () => {
  await openTest('the shelf holds up');
  await page.locator('aside .cm-line', { hasText: '2000ms' }).click();
  await page.keyboard.press('End');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Backspace');
  await page.keyboard.type('xx');
  await page.keyboard.press('Escape');
  await page.locator('aside [data-mistake]').waitFor();
  await bar('Discard');
  await settles('nothing wrong', () => page.locator('aside [data-mistake]').count(), 0);
});

test('the single keys can be turned off, and no key acts while something is typed', async () => {
  await page.locator('[aria-label="Find a test"], .fq').first().fill('n?/');
  await settles('typed, not pressed', () => page.locator('dialog').count(), 0);
  await page.locator('.fq').fill('');
  await page.locator('.logo').click();
  await page.keyboard.press('?');
  await page.getByLabel('Use the single keys').uncheck();
  await page.keyboard.press('Escape');
  await page.keyboard.press('n');
  await settles('off', () => page.locator('dialog').count(), 0);
  await page.locator('[data-keys]').click();
  await page.getByLabel('Use the single keys').check();
  await page.keyboard.press('Escape');
  await page.keyboard.press('f');
  await settles('on', () => page.locator('.fq:focus').count(), 1);
});

test('every new screen can be read, light and dark, on a small window and a large one', async () => {
  for (const [colorScheme, width] of [['dark', 1100], ['light', 1100], ['dark', 1920], ['light', 1920]] as const) {
    const p = await newPageIn(browser, { viewport: { width, height: 900 }, colorScheme, reducedMotion: 'reduce' });
    await p.goto(url);
    const look = async (what: string): Promise<void> => assert.deepEqual((await faultsOf(p)).faults, [], `${what}, ${colorScheme}, ${width}`);
    const open = async (name: string): Promise<void> => {
      await p.locator('.logo').click();
      await p.locator(`.wall [data-test="${name}"]`).click();
      await p.locator(`[data-test-page="${name}"] [data-st]`).first().waitFor();
    };
    await open('Filter has its price');
    await look('a table');
    await p.locator('[data-st="1"]').click();
    await p.locator('[data-step-form]').waitFor();
    await look('a step being changed');
    await box2(p).fill('12 x');
    await p.keyboard.press('Enter');
    await p.locator('[data-save-bar]').waitFor();
    await look('a change not saved');
    await p.keyboard.press('/');
    await look('what can be added');
    await p.keyboard.press('Escape');
    await p.getByRole('button', { name: 'Source', exact: true }).click();
    await p.locator('.cm-line').last().click();
    await p.keyboard.type(' oops');
    await p.keyboard.press('Escape');
    await p.locator('[data-mistake]').waitFor();
    await look('a mistake');
    await p.keyboard.press('Escape');
    await p.locator('.logo').focus();
    await p.keyboard.press('n');
    await p.locator('[data-new-test]').waitFor();
    await look('a new test');
    await p.keyboard.press('Escape');
    await p.keyboard.press('?');
    await p.locator('.legend').waitFor();
    await look('the keys');
    assert.deepEqual(await refused(p), []);
    await p.close();
  }
  assert.deepEqual(await refused(page), [], 'nothing broke or was refused in all of it');
});
const box2 = (p: Page): ReturnType<Page['getByLabel']> => p.locator('[data-step-form]').getByLabel('value', { exact: true });
