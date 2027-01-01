// The page being built beside today's (`tflw ui --next`): recording in a browser window, and picking
// from one.
//
// The window itself is `tflw record` and `tflw pick`, which have tests of their own with a real
// browser. Here a stand-in says what they would say, so that what is held is the page's half: where
// each step lands, what is said about it, and what is on disk at every moment.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { createServer as createWire, type Server as Wire, type Socket } from 'node:net';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright';
import { UiServer } from '../src/ui-server.js';
import { startUiCoverage, stopUiCoverage } from './ui-coverage.js';
import { buildPage, faultsOf, newPageIn, refused, saysOn, settlesOn } from './ui-next-page.js';
import { settle } from './settle.js';
import { stagedSetup } from '../../../scripts/test-staging.mjs';

const cliEntry = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'cli.ts');
const TOKEN = 'next-record-test-token-0123456789';

/** Says what it is told to, tells what it hears, and is the real command for everything else. */
const standIn = (port: number): string => `
import { connect } from 'node:net';
import { createInterface } from 'node:readline';
const [command, url] = process.argv.slice(2);
if (!['record', 'pick', 'install-browsers'].includes(command)) {
  process.argv[1] = ${JSON.stringify(cliEntry)};
  await import(${JSON.stringify(pathToFileURL(cliEntry).href)});
} else {
  const wire = connect(${port}, '127.0.0.1');
  const tell = (said) => wire.write(JSON.stringify(said) + '\\n');
  tell({ command, url });
  createInterface({ input: process.stdin }).on('line', (word) => tell({ word }));
  process.on('SIGINT', () => { tell({ word: 'SIGINT' }); process.exit(0); });
  createInterface({ input: wire }).on('line', (line) => {
    const { out, err, exit } = JSON.parse(line);
    if (out !== undefined) process.stdout.write(out + '\\n');
    if (err !== undefined) process.stderr.write(err + '\\n');
    if (exit !== undefined) process.stdout.write('', () => process.exit(exit));
  });
  wire.on('close', () => process.exit(0));
}
`;

/** One command the page started, from this side. */
class Command {
  readonly heard: string[] = [];
  constructor(readonly name: string, readonly url: string | undefined, private readonly socket: Socket) {}
  say(said: { out?: string; err?: string; exit?: number }): void {
    this.socket.write(`${JSON.stringify(said)}\n`);
  }
  ready(): void {
    this.say(this.name === 'pick' ? { out: 'ready — click any element to print its locator.' } : { err: 'ready — use the page as a user would.' });
  }
}

const SHOP = `test "a bag can be ordered"
  open "/"
  click button "Order the bag"
  expect text "Thank you" is visible

test "the door is open"
  open "/"
  expect text "Welcome" is visible
`;

let scratch: string;
let staticDir: string;
let root: string;
let CONFIG: string;
let site: Server;
let wire: Wire;
let server: UiServer;
let browser: Browser;
let page: Page;
const commands: Command[] = [];

const disk = (name = 'shop.tflw'): Promise<string> => readFile(join(root, 'tests', name), 'utf8');
const settings = (): Promise<string> => readFile(join(root, 'tflw.config'), 'utf8');

const setup = stagedSetup(async () => {
  scratch = await mkdtemp(join(tmpdir(), 'tflw-next-record-'));
  staticDir = join(scratch, 'ui');
  root = join(scratch, 'shop');
  site = createServer((_req, res) => void res.writeHead(200, { 'content-type': 'text/html' }).end('<h1>Welcome</h1><button onclick="document.body.append(\'Thank you\')">Order a bag</button>'));
  wire = createWire((socket) => {
    let mine: Command | null = null;
    let rest = '';
    socket.on('error', () => undefined);
    socket.on('data', (chunk) => {
      const lines = (rest + String(chunk)).split('\n');
      rest = lines.pop()!;
      for (const line of lines) {
        const said = JSON.parse(line) as { command?: string; url?: string; word?: string };
        if (said.command !== undefined) commands.push((mine = new Command(said.command, said.url, socket)));
        else {
          mine!.heard.push(said.word!);
          // What the real one does with it.
          if (said.word === 'stop') mine!.say({ exit: 0 });
        }
      }
    });
  });
  await Promise.all([site, wire].map((s) => new Promise<void>((done) => s.listen(0, '127.0.0.1', done))));
  const at = `http://127.0.0.1:${(site.address() as { port: number }).port}`;
  const entry = join(scratch, 'stand-in.mjs');
  await mkdir(join(root, 'tests'), { recursive: true });
  await writeFile(entry, standIn((wire.address() as { port: number }).port));
  CONFIG = `# The shop.\ndefaults\n  timeout browser 2s\n\nenv local default\n  api "${at}"\n  web "${at}"\n`;
  await writeFile(join(root, 'tflw.config'), CONFIG);
  await writeFile(join(root, '.gitignore'), '.play.tflw\n');
  await writeFile(join(root, 'tests', 'shop.tflw'), SHOP);
  await buildPage(staticDir);
  server = new UiServer({ token: TOKEN, root, cliEntry: entry, execArgv: ['--import', import.meta.resolve('tsx')], staticDir, page: 'next.html' });
  const url = `http://127.0.0.1:${await server.listen(0)}/?token=${TOKEN}`;
  browser = await chromium.launch();
  page = await newPageIn(browser, { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  await startUiCoverage(page, 'next-record');
  await page.goto(url);
  await page.locator('.wall [data-test]').first().waitFor();
});
before(setup.begin);
after(async () => {
  await setup.settled();
  if (page !== undefined) await stopUiCoverage(page, staticDir);
  await browser?.close();
  await server?.close();
  site?.closeAllConnections();
  site?.close();
  wire?.close();
  if (scratch !== undefined) await rm(scratch, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

const settles = <T>(what: string, got: () => Promise<T>, want: T): Promise<void> => settlesOn(page, what, got, want);
const says = (selector: string, want: RegExp): Promise<void> => saysOn(page, selector, want);
/** As they are read: a check stands below its step without its first word. */
const rows = (): Promise<string[]> => page.locator('[data-steps] [data-st] .words').evaluateAll((all) => all.map((e) => e.textContent!.trim()));
const button = (name: string | RegExp): Promise<void> => page.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name }).click();
const openTest = async (name: string): Promise<void> => {
  await page.locator('.logo').click();
  await page.locator(`.wall [data-test="${name}"]`).click();
  await page.locator(`[data-test-page="${name}"] [data-st]`).first().waitFor();
};
/** The command the page starts next. */
async function started(act: () => Promise<void>): Promise<Command> {
  const had = commands.length;
  await act();
  await settles('a command was started', async () => commands.length > had, true);
  return commands.at(-1)!;
}
const recording = async (act: () => Promise<void>): Promise<Command> => {
  const c = await started(act);
  c.ready();
  await page.locator('[data-recording="act"]').waitFor();
  return c;
};
const hears = (c: Command, want: readonly string[]): Promise<void> => settles('what the window was told', async () => [...c.heard], [...want]);
const discard = async (): Promise<void> => {
  await page.locator('[data-save-bar]').getByRole('button', { name: 'Discard' }).click();
  await settles('nothing is left to save', () => page.locator('[data-save-bar], [data-recorded]').count(), 0);
};

test('what is done in the window lands in the test as steps, and in the file only when it is saved', async () => {
  await openTest('the door is open');
  const c = await started(() => page.locator('[data-record]').click());
  assert.equal(c.name, 'record');
  assert.match(c.url!, /^http:\/\/127\.0\.0\.1:\d+\/$/, 'it starts at the page the test opens');
  await says('[data-recording="opening"]', /Opening a browser window/);
  c.ready();
  await says('[data-recording="act"]', /Recording/);
  c.say({ out: 'open "/"' });
  c.say({ out: 'click button "Order a bag"' });
  c.say({ out: 'within list "Coffees"\n  click text "Decaf"' });
  await settles('the steps', rows, ['open "/"', 'text "Welcome" is visible', 'click button "Order a bag"', 'within list "Coffees"', 'click text "Decaf"']);
  assert.equal(await disk(), SHOP);

  await page.locator('[data-check]').click();
  await page.locator('[data-recording="check"]').waitFor();
  await hears(c, ['check']);
  c.say({ out: 'expect text "Thank you" is visible' });
  await page.locator('[data-recording="act"]').waitFor();
  await page.locator('[data-stop-recording]').click();
  await hears(c, ['check', 'stop']);
  await says('[data-recorded]', /3 steps recorded\s+Nothing is in your file until you save/);
  assert.equal(await disk(), SHOP);

  await page.locator('[data-recorded]').getByRole('button', { name: 'Save', exact: true }).click();
  await settles('the card is gone', () => page.locator('[data-recorded], [data-save-bar]').count(), 0);
  await settles('the file', () => disk(), `${SHOP}  click button "Order a bag"\n  within list "Coffees"\n    click text "Decaf"\n  expect text "Thank you" is visible\n`);
  await writeFile(join(root, 'tests', 'shop.tflw'), SHOP);
  await page.reload();
  await page.locator('[data-test-page] [data-st]').first().waitFor();
});

test('closing the window keeps the steps; each can go, and all of them at once', async () => {
  const c = await recording(() => page.locator('[data-record]').click());
  for (const out of ['click text "One"', 'click text "Two"', 'click text "Three"']) c.say({ out });
  await settles('three came', () => page.locator('.rw.rec').count(), 3);
  c.say({ err: 'skipped one click: it has no name' });
  await says('[data-missed]', /^One thing you did could not be written down\. it has no name$/);
  c.say({ exit: 0 });
  await says('[data-recorded]', /3 steps recorded\s+None of them checks anything yet/);
  await page.locator('.rw.rec').nth(1).getByRole('button', { name: /^Take out/ }).click();
  await settles('the second went', rows, ['open "/"', 'text "Welcome" is visible', 'click text "One"', 'click text "Three"']);
  await says('[data-recorded]', /2 steps recorded/);
  await button('Take them out');
  await settles('as it was', rows, ['open "/"', 'text "Welcome" is visible']);
  await settles('no change is left', () => page.locator('[data-save-bar], [data-recorded]').count(), 0);
});

test('a recording in the middle goes where it was asked for, and one undo takes it back', async () => {
  await openTest('a bag can be ordered');
  await page.locator('[data-add-after="1"], [data-add-after="0"]').first().focus();
  const c = await recording(async () => {
    await page.keyboard.press('Enter');
    await page.getByRole('option', { name: /^record/ }).click();
  });
  c.say({ out: 'open "/"' });
  c.say({ out: 'fill field "Town" with "Bristol"' });
  c.say({ out: 'press "Enter" on field "Town"' });
  await settles('between the two', rows, ['open "/"', 'fill field "Town" with "Bristol"', 'press "Enter" on field "Town"', 'click button "Order the bag"', 'text "Thank you" is visible']);
  await page.keyboard.press('Escape');
  await hears(c, ['stop']);
  await page.locator('[data-recorded]').waitFor();
  await page.keyboard.press('ControlOrMeta+z');
  await settles('as it was', rows, ['open "/"', 'click button "Order the bag"', 'text "Thank you" is visible']);
});

test('leaving the test closes the window and keeps what it wrote', async () => {
  const c = await recording(() => page.locator('[data-record]').click());
  c.say({ out: 'click text "Kept"' });
  await settles('it came', () => page.locator('.rw.rec').count(), 1);
  await openTest('the door is open');
  await hears(c, ['stop']);
  await openTest('a bag can be ordered');
  assert.ok((await rows()).includes('click text "Kept"'));
  await discard();
});

test('a typed password is a secret, whose name goes into the settings when it is saved', async () => {
  const c = await recording(() => page.locator('[data-record]').click());
  c.say({ out: 'fill field "Password" with env(PASSWORD)' });
  await says('[data-secret="PASSWORD"]', /was not written down\. The step uses the secret PASSWORD, which is new here/);
  c.say({ exit: 0 });
  await page.locator('[data-recorded]').waitFor();
  await button('Use another secret');
  await page.getByRole('menuitem', { name: 'Another name…' }).click();
  await page.getByLabel('Its name').fill('shop password');
  await button('Use it');
  await says('[data-secret="SHOP_PASSWORD"]', /SHOP_PASSWORD/);
  assert.doesNotMatch(await settings(), /require/);
  await page.locator('[data-recorded]').getByRole('button', { name: 'Save', exact: true }).click();
  await settles('the file', async () => (await disk()).includes('  fill field "Password" with env(SHOP_PASSWORD)\n'), true);
  assert.match(await settings(), /^require env SHOP_PASSWORD\n\n# The shop\.\ndefaults\n/);
  await writeFile(join(root, 'tflw.config'), CONFIG);
  await writeFile(join(root, 'tests', 'shop.tflw'), SHOP);
  await page.reload();
  await page.locator('[data-test-page] [data-st]').first().waitFor();
});

test('trying it runs a copy, and says so', async () => {
  await openTest('the door is open');
  const c = await recording(() => page.locator('[data-record]').click());
  c.say({ out: 'click button "Order a bag"' });
  c.say({ out: 'expect text "Thank you" is visible' });
  await settles('both came', () => page.locator('.rw.rec').count(), 2);
  c.say({ exit: 0 });
  await page.locator('[data-try]').click();
  await says('[data-tried]', /It passed\. Your file was not changed\.$/);
  assert.equal(await disk(), SHOP);
  await settles('every step has its result', () => page.locator('[data-steps] .rw.ok').count(), 4);
  await button('Take them out');
  await settles('no change is left', () => page.locator('[data-save-bar], [data-recorded]').count(), 0);
});

test('a step that goes by its place says so, and another thing can be picked for it', async () => {
  const c = await recording(() => page.locator('[data-record]').click());
  c.say({ out: 'click css "main > div:nth-of-type(2)"' });
  c.say({ out: 'click css "#buy"' });
  await settles('both came', () => page.locator('.rw.rec').count(), 2);
  c.say({ exit: 0 });
  await settles('only the one without a name', () => page.locator('[data-by-place]').count(), 1);
  const p = await started(() => button('Pick something else'));
  assert.equal(p.name, 'pick');
  p.ready();
  await says('.pk', /Press it in the browser window, open at \//);
  for (const out of ['button "A"', 'text "B \\"quoted\\""', 'field "C"', 'button "D"']) p.say({ out });
  await settles('the last three', () => page.locator('[data-got]').evaluateAll((all) => all.map((e) => `${e.textContent} ${e.getAttribute('aria-pressed')}`)), ['button "D" true', 'field "C" false', 'text "B \\"quoted\\"" false']);
  await page.locator('[data-got]').nth(2).click();
  await says('.writes', /click text "B \\"quoted\\""/);
  await button('Done');
  await hears(p, ['stop']).catch(async () => hears(p, ['SIGINT']));
  await settles('the step', async () => (await rows()).includes('click text "B \\"quoted\\""'), true);
  await settles('nothing to say any more', () => page.locator('[data-by-place]').count(), 0);
  await button('Take them out');
});

test('a step whose thing is gone offers the closest one', async () => {
  await openTest('a bag can be ordered');
  await page.locator('[data-run-one]').click();
  await says('[data-why]', /There is no button called “Order the bag” on the page\. The closest is “Order a bag”/);
  const p = await started(() => button('Pick it on the page'));
  assert.equal(p.name, 'pick');
  p.ready();
  await button('Stop picking');
  await button('Cancel');
  await page.locator('[data-closest]').click();
  await settles('it passes now', () => page.locator('[data-test-page]').getAttribute('data-state'), 'ok');
  assert.match(await disk(), /click button "Order a bag"/);
  await writeFile(join(root, 'tests', 'shop.tflw'), SHOP);
  await page.reload();
  await page.locator('[data-test-page] [data-st]').first().waitFor();
});

test('a window that cannot open says why, and what to do', async () => {
  await openTest('the door is open');
  const down = await started(() => page.locator('[data-record]').click());
  down.say({ err: 'error: page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:9/' });
  down.say({ exit: 2 });
  await says('[data-cannot="down"]', /Nothing answered at http:\/\/127\.0\.0\.1:\d+\/\s+Start your site, then try again/);

  const missing = await started(() => page.locator('[data-cannot]').getByRole('button', { name: 'Try again' }).click());
  missing.say({ err: "error: browserType.launch: Executable doesn't exist at /nowhere/chrome" });
  missing.say({ exit: 2 });
  await says('[data-cannot="browser"]', /is not on this computer yet/);
  const { faults } = await faultsOf(page);
  assert.deepEqual(faults.filter((f) => !f.startsWith('something moves')), []);

  const get = await started(() => page.locator('[data-download]').click());
  assert.equal(get.name, 'install-browsers');
  await says('[data-download]', /Downloading/);
  const again = await started(async () => get.say({ exit: 0 }));
  assert.equal(again.name, 'record', 'and then the window opens');
  again.ready();
  await page.locator('[data-recording="act"]').waitFor();
  await page.locator('[data-stop-recording]').click();
  await settles('nothing was recorded, so nothing is left', () => page.locator('.rc, [data-save-bar]').count(), 0);
});

test('a new browser test can begin with the window', async () => {
  const c = await recording(async () => {
    await page.locator('[data-new]').click();
    await page.locator('.kd .k-browser').click();
    await page.getByLabel('What should be true?').fill('a guest can pay');
    await page.getByLabel('Page to open').fill('/pay');
    await button('Create it and record');
  });
  assert.match(c.url!, /\/pay$/);
  c.say({ out: 'open "/pay"' });
  c.say({ out: 'click button "Pay"' });
  await settles('after its own page', rows, ['open "/pay"', 'click button "Pay"']);
  await page.locator('[data-stop-recording]').click();
  // It is in no file yet, and can be tried all the same.
  await page.locator('[data-try]').click();
  await says('[data-tried]', /^It failed\. Your file was not changed\.$/);
  await says('[data-why]', /There is no button called “Pay” on the page/);
  assert.equal(await disk(), SHOP);
});

test('it reads well: contrast, sizes and widths, in both looks', async () => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const look of ['light', 'dark']) {
    await page.locator('button[data-look]').click();
    for (const width of [1100, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const s = await settle(() => faultsOf(page), { what: 'a screen with nothing wrong in it', reached: (v) => v.faults.length === 0, rule: 'equal' }, { attempts: 40, delayMs: 50, page });
      assert.deepEqual(s.value.faults, [], `${look}, ${width}`);
    }
  }
  assert.deepEqual(await refused(page), []);
  await button('Take them out');
});
