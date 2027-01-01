// Files and shared steps on the new page (`M282`, stage 5): what the server answers and does. The
// planners are asked without a filesystem in `ui-refactor.test.ts`.
import { execFileSync } from 'node:child_process';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, type Browser } from 'playwright';
import { UiServer } from '../src/ui-server.js';
import { startUiCoverage, stopUiCoverage } from './ui-coverage.js';
import { buildPage, faultsOf, newPageIn, refused, serve, settlesOn } from './ui-next-page.js';
import { stagedSetup } from '../../../scripts/test-staging.mjs';

const TOKEN = 'files-token';

let scratch: string;
let staticDir: string;
let browser: Browser;
const setup = stagedSetup(async () => {
  scratch = await mkdtemp(join(tmpdir(), 'tflw-next-files-page-'));
  staticDir = join(scratch, 'ui');
  await buildPage(staticDir);
  browser = await chromium.launch();
});
before(setup.begin);
after(async () => {
  await setup.settled();
  await browser?.close();
  if (scratch !== undefined) await rm(scratch, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

async function withProject(files: Readonly<Record<string, string>>, body: (dir: string, call: (path: string, init?: RequestInit) => Promise<Response>) => Promise<void>): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), 'tflw-next-files-'));
  const ui = new UiServer({ token: TOKEN, root: dir, cliEntry: 'unused', staticDir: dir });
  try {
    for (const [path, text] of Object.entries({ 'tflw.config': 'env local default\n  api "http://127.0.0.1:1"\n', ...files })) {
      await mkdir(join(dir, path, '..'), { recursive: true });
      await writeFile(join(dir, path), text);
    }
    const port = await ui.listen(0);
    await body(dir, (path, init = {}) => fetch(`http://127.0.0.1:${port}${path}`, { ...init, headers: { ...(init.headers as Record<string, string>), authorization: `Bearer ${TOKEN}` } }));
  } finally {
    await ui.close();
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}

test('before a delete, the server says whether git has the file as it is, an older one, or none', async () => {
  const t = 'test "t"\n  log "x"\n';
  await withProject({ 'same.tflw': t, 'changed.tflw': t, 'added.tflw': t, 'new.tflw': t }, async (dir, call) => {
    const git = (...args: string[]): void => { execFileSync('git', args, { cwd: dir, stdio: 'ignore' }); };
    const ask = async (path: string): Promise<unknown> => ((await (await call(`/api/refactor?op=delete&path=${path}`)).json()) as { recovery: string }).recovery;
    assert.equal(await ask('same.tflw'), 'unknown');
    git('init', '-q');
    git('config', 'user.email', 'gate@example.invalid');
    git('config', 'user.name', 'gate');
    git('add', 'same.tflw', 'changed.tflw');
    git('commit', '-qm', 'two files');
    git('add', 'added.tflw');
    await writeFile(join(dir, 'changed.tflw'), t + '\n# later\n');
    assert.deepEqual(await Promise.all(['same.tflw', 'changed.tflw', 'added.tflw', 'new.tflw'].map(ask)), ['tracked', 'changed', 'untracked', 'untracked']);
  });
});

test('moving a test writes what the preview showed, and a refused move writes nothing', async () => {
  const files = { 'a.tflw': 'test "one"\n  log "1"\n', 'b.tflw': 'test "two"\n  log "2"\n' };
  await withProject(files, async (dir, call) => {
    const at = (f: string): Promise<string> => readFile(join(dir, f), 'utf8');
    const move = (body: unknown): Promise<Response> => call('/api/move-test', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const behind = await move({ from: 'a.tflw', decl: 0, name: 'renamed since', to: 'b.tflw' });
    assert.equal(behind.status, 409);
    assert.deepEqual([await at('a.tflw'), await at('b.tflw')], [files['a.tflw'], files['b.tflw']]);

    const plan = (await (await call('/api/refactor?op=moveTest&from=a.tflw&decl=0&name=one&to=b.tflw')).json()) as { edits: { path: string; text: string }[]; removes: string[] };
    assert.equal(await at('b.tflw'), files['b.tflw'], 'a preview writes nothing');
    const done = await move({ from: 'a.tflw', decl: 0, name: 'one', to: 'b.tflw' });
    assert.equal(done.status, 200, await done.clone().text());
    assert.equal(await at('b.tflw'), plan.edits[0]!.text);
    assert.equal(await at('b.tflw'), `${files['b.tflw']}\n${files['a.tflw']}`);
    assert.deepEqual(plan.removes, ['a.tflw']);
    await assert.rejects(access(join(dir, 'a.tflw')));
  });
});

const post = (body: unknown): RequestInit => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const basket = (name: string, who: string): string => `test "${name}"\n  api POST /baskets body { who: "${who}" }\n  expect status equals 201\n  capture body.id as id\n`;

test('what is done to the files at once can be taken back, until one of them changed', async () => {
  const files = { 'a.tflw': `${basket('one', 'Sam')}  api GET /baskets/{id}\n  expect status equals 200\n`, 'b.tflw': basket('two', 'Ada') };
  await withProject(files, async (dir, call) => {
    const at = (f: string): Promise<string> => readFile(join(dir, f), 'utf8');
    const ask = { op: 'share', path: 'a.tflw', test: 'one', line: 1, from: 0, to: 3, name: 'make a basket', file: 'shared/steps.tflw' };
    const shown = (await (await call('/api/arrange', post({ ask: { ...ask, to: undefined, name: '' } }))).json()) as { to: number; refusals: string[]; others: unknown[] };
    assert.deepEqual([shown.to, shown.others.length, shown.refusals.length], [3, 1, 1]);
    await assert.rejects(access(join(dir, 'shared/steps.tflw')), 'a preview writes nothing');
    assert.equal((await call('/api/arrange', post({ ask: { ...ask, name: '' }, write: true }))).status, 409);
    assert.deepEqual([await at('a.tflw'), await at('b.tflw')], Object.values(files));

    const done = (await (await call('/api/arrange', post({ ask, write: true }))).json()) as { undo: string };
    assert.match(await at('a.tflw'), /  let id = make a basket\("Sam"\)\n  api GET/);
    assert.match(await at('b.tflw'), /  make a basket\("Ada"\)\n$/);
    const shared = await at('shared/steps.tflw');

    await writeFile(join(dir, 'b.tflw'), `${await at('b.tflw')}# mine\n`);
    const late = await call('/api/undo', post({ id: done.undo }));
    assert.equal(late.status, 409);
    assert.match(await late.text(), /b\.tflw was changed somewhere else/);
    assert.equal(await at('shared/steps.tflw'), shared, 'and nothing was touched');
    await writeFile(join(dir, 'b.tflw'), (await at('b.tflw')).replace('# mine\n', ''));
    assert.equal((await call('/api/undo', post({ id: done.undo }))).status, 200);
    assert.deepEqual([await at('a.tflw'), await at('b.tflw')], Object.values(files));
    await assert.rejects(access(join(dir, 'shared/steps.tflw')));
    assert.equal((await call('/api/undo', post({ id: done.undo }))).status, 409, 'once');

    await writeFile(join(dir, 'b.tflw'), 'test "two"\n  nonsense here\n');
    const around = (await (await call('/api/arrange', post({ ask }))).json()) as { others: unknown[]; refusals: string[] };
    assert.deepEqual([around.others, around.refusals], [[], []], 'a file that cannot be read takes no part');
    await writeFile(join(dir, 'a.tflw'), 'test "one"\n  nonsense here\n');
    assert.match(((await (await call('/api/arrange', post({ ask }))).json()) as { cannot: string }).cannot, /mistake in a\.tflw to fix first/);
  });
});

test('the list says which folder and file each test is in, and a file folds', async () => {
  const t = (...names: string[]): string => names.map((n) => `test "${n}"\n  log "x"\n`).join('\n');
  const dir = join(scratch, 'listed');
  const files = { 'tflw.config': 'env local default\n  api "http://127.0.0.1:1"\n', 'tests/checkout.tflw': t('pays', 'refuses'), 'tests/many.tflw': t(...Array.from({ length: 40 }, (_, i) => `one of many ${i}`)), 'tests/api/basket.tflw': t('adds') };
  for (const [path, body] of Object.entries(files)) {
    await mkdir(join(dir, path, '..'), { recursive: true });
    await writeFile(join(dir, path), body);
  }
  const s = await serve(dir, staticDir);
  try {
    for (const colorScheme of ['dark', 'light'] as const) {
      const p = await newPageIn(browser, { viewport: { width: 1100, height: 800 }, colorScheme, reducedMotion: 'reduce' });
      await startUiCoverage(p, `next-files-${colorScheme}`);
      await p.goto(s.url);
      await p.locator('[data-test="pays"]').click();
      await p.locator('[data-test-page="pays"]').waitFor();
      const seen = (): Promise<unknown> => p.locator('[data-folder-name]').evaluateAll((all) => all.map((e) => [e.getAttribute('data-folder-name'), [...e.querySelectorAll('.name')].map((n) => (n as unknown as { innerText: string }).innerText.replace(/\s+/g, ' ')).sort()]));
      await settlesOn(p, 'each folder once, and its files by their whole name', async () => (await seen() as [string, string[]][]).sort(([a], [b]) => a.localeCompare(b)), [['tests/', ['checkout.tflw 2', 'many.tflw 40']], ['tests/api/', ['basket.tflw 1']]]);
      assert.deepEqual((await faultsOf(p)).faults, [], colorScheme);

      const name = p.locator('[data-file="tests/checkout.tflw"] .name');
      await name.focus();
      await p.keyboard.press('Enter');
      await settlesOn(p, 'folded', () => p.locator('[data-file="tests/checkout.tflw"] [data-row]').count(), 0);
      assert.equal(await name.getAttribute('aria-expanded'), 'false');
      // A search looks in every file, folded or not, and a test that is opened is shown in the list.
      await p.locator('.fq').fill('refuses');
      await p.locator('[data-row="refuses"]').click();
      await p.locator('.fq').fill('');
      await settlesOn(p, 'open again', () => p.locator('[data-file="tests/checkout.tflw"] [data-row]').count(), 2);

      // From the wall, a test far down is in the middle of the list; one pressed in it stays put.
      const off = (row: string): Promise<number> => p.locator(`[data-row="${row}"]`).evaluate((e) => { const r = e.getBoundingClientRect(); const n = e.closest('nav')!.getBoundingClientRect(); return Math.round(r.y + r.height / 2 - n.y - n.height / 2); });
      await p.locator('[data-to-wall]').click();
      await p.locator('[data-test="one of many 20"]').click();
      await settlesOn(p, 'in the middle', async () => Math.abs(await off('one of many 20')) <= 2, true);
      const was = await off('one of many 23');
      await p.locator('[data-row="one of many 23"]').click();
      await p.locator('[data-test-page="one of many 23"]').waitFor();
      assert.equal(await off('one of many 23'), was);

      // Half way through a long file its name is still there, and nothing shows through it.
      await p.locator('[data-row="one of many 20"]').scrollIntoViewIfNeeded();
      const over = (): Promise<boolean> => p.locator('[data-file="tests/many.tflw"] .name').evaluate((e) => { const r = e.getBoundingClientRect(); return e.contains(e.ownerDocument.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); });
      await settlesOn(p, 'the name is on top', over, true);
      assert.deepEqual(await refused(p), []);
      await stopUiCoverage(p, staticDir);
      await p.close();
    }
  } finally {
    await s.server.close();
  }
});

test('picked steps are shared from the page, in both tests, and taken back', async () => {
  const dir = join(scratch, 'sharing');
  const files = {
    'tflw.config': 'env local default\n  api "http://127.0.0.1:1"\n',
    'tests/gifts.tflw': `${basket('a gift', 'Sam')}  api GET /baskets/{id}\n  expect status equals 200\n`,
    'tests/empty.tflw': basket('an empty basket', 'Ada'),
  };
  for (const [path, body] of Object.entries(files)) {
    await mkdir(join(dir, path, '..'), { recursive: true });
    await writeFile(join(dir, path), body);
  }
  const at = (f: string): Promise<string> => readFile(join(dir, f), 'utf8');
  const s = await serve(dir, staticDir);
  try {
    for (const colorScheme of ['dark', 'light'] as const) {
      const p = await newPageIn(browser, { viewport: { width: 1100, height: 800 }, colorScheme, reducedMotion: 'reduce' });
      await startUiCoverage(p, `next-share-${colorScheme}`);
      await p.goto(s.url);
      await p.locator('[data-test="a gift"]').click();
      const row = (n: number): ReturnType<typeof p.locator> => p.locator(`[data-st="${n}"]`);
      const share = async (n: number): Promise<void> => {
        await p.getByRole('button', { name: `More for line ${n}`, exact: true }).focus();
        await p.keyboard.press('Enter');
        await p.getByRole('menuitem', { name: 'Share these steps…' }).press('Enter');
      };
      const bar = p.locator('[data-share-bar]');

      // What is not saved yet is asked about first, and is still there after Cancel.
      await row(4).click();
      await p.getByLabel('value', { exact: true }).fill('201');
      await p.getByRole('button', { name: 'Done' }).click();
      await share(2);
      await p.locator('[data-save-first]').getByText('tests/gifts.tflw').waitFor();
      assert.deepEqual((await faultsOf(p)).faults, [], `${colorScheme} save first`);
      await p.keyboard.press('Escape');
      await p.locator('[data-save-bar]').getByRole('button', { name: 'Discard' }).click();
      await share(2);
      await settlesOn(p, 'the steps both tests have', () => bar.locator('span').innerText(), '3 steps picked. Press a step to change where they end.');
      assert.deepEqual((await faultsOf(p)).faults, [], `${colorScheme} picking`);
      await row(1).click();
      await settlesOn(p, 'why not', () => bar.locator('span').innerText(), 'Line 4 checks the answer these steps got. Pick it too.');
      assert.equal(await bar.getByRole('button', { name: 'Next' }).isDisabled(), true);
      await p.keyboard.press('Escape');
      await settlesOn(p, 'Escape ends it', () => bar.count(), 0);
      await share(3);
      await bar.getByRole('button', { name: 'Next' }).click();

      const form = p.locator('[data-share]');
      assert.equal(await form.getByRole('button', { name: 'Share them' }).isDisabled(), true);
      await p.keyboard.type('open it');
      await settlesOn(p, 'a name that cannot be', () => form.locator('.no').count(), 1);
      await form.getByLabel('What do they do?').fill('make a gift basket');
      await settlesOn(p, 'what it writes', async () => (await form.locator('.writ').allInnerTexts()).map((t) => t.trimEnd()), ['action make a gift basket(who)\n  api POST /baskets body { who: {who} }\n  expect status equals 201\n  capture body.id as id\n  give id', 'let id = make a gift basket("Sam")\nmake a gift basket("Ada")']);
      assert.deepEqual((await faultsOf(p)).faults, [], `${colorScheme} the form`);
      await form.getByLabel('What do they do?').press('Enter');
      const toast = p.locator('[data-toast]');
      await settlesOn(p, 'said', () => toast.innerText().then((t) => t.split('\n')[0]), 'Shared. 2 tests now use “make a gift basket”.');
      assert.match(await at('tests/gifts.tflw'), /  let id = make a gift basket\("Sam"\)/);
      assert.match(await at('tests/empty.tflw'), /  make a gift basket\("Ada"\)/);
      await settlesOn(p, 'the test calls them', () => row(0).innerText().then((t) => t.includes('make a gift basket')), true);
      assert.deepEqual((await faultsOf(p)).faults, [], `${colorScheme} shared`);
      await toast.getByRole('button', { name: 'Undo' }).click();
      await settlesOn(p, 'back', () => toast.innerText(), 'Back as it was.');
      assert.deepEqual([await at('tests/gifts.tflw'), await at('tests/empty.tflw')], [files['tests/gifts.tflw'], files['tests/empty.tflw']]);
      await settlesOn(p, 'and on the page', () => p.locator('[data-st]').count(), 5);
      assert.deepEqual(await refused(p), []);
      await stopUiCoverage(p, staticDir);
      await p.close();
    }
  } finally {
    await s.server.close();
  }
});
