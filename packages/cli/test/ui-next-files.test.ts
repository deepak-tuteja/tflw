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

const post = (body: unknown): RequestInit => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

test('moving and deleting write what the preview showed, and a refused one writes nothing', async () => {
  const files = { 'a.tflw': 'test "one"\n  log "1"\n', 'b.tflw': 'test "two"\n  log "2"\n' };
  await withProject(files, async (dir, call) => {
    const at = (f: string): Promise<string> => readFile(join(dir, f), 'utf8');
    const all = async (): Promise<readonly string[]> => [await at('a.tflw'), await at('b.tflw')];
    const ask = async (body: unknown, write = true): Promise<{ status: number; refusals?: string[]; removes?: string[]; recovery?: string; undo?: string }> => {
      const r = await call('/api/arrange', post({ ask: body, write }));
      return { status: r.status, ...((await r.json()) as object) };
    };
    const back = async (id: string | undefined): Promise<void> => {
      assert.equal((await call('/api/undo', post({ id }))).status, 200);
      assert.deepEqual(await all(), Object.values(files));
    };
    assert.equal((await ask({ op: 'moveTest', path: 'a.tflw', test: 'renamed since', to: 'b.tflw' })).status, 409);
    assert.equal((await ask({ op: 'moveFile', path: 'a.tflw', to: '../out.tflw' })).status, 409);
    assert.equal((await ask({ op: 'deleteTest', path: 'b.tflw', test: 'one' })).status, 409);
    assert.equal((await ask({ op: 'nothing' })).status, 400);
    assert.deepEqual((await ask({ op: 'moveTest', path: 'a.tflw', test: 'one', to: 'b.tflw' }, false)).removes, ['a.tflw']);
    assert.deepEqual(await all(), Object.values(files), 'and a preview writes nothing');

    const moved = await ask({ op: 'moveTest', path: 'a.tflw', test: 'one', to: 'b.tflw' });
    assert.equal(await at('b.tflw'), `${files['b.tflw']}\n${files['a.tflw']}`);
    await assert.rejects(access(join(dir, 'a.tflw')));
    const less = await ask({ op: 'deleteTest', path: 'b.tflw', test: 'two' });
    assert.equal(await at('b.tflw'), files['a.tflw']);
    assert.equal((await call('/api/undo', post({ id: moved.undo }))).status, 409, 'only the last one');
    assert.equal((await call('/api/undo', post({ id: less.undo }))).status, 200);
    await writeFile(join(dir, 'a.tflw'), files['a.tflw']);
    await writeFile(join(dir, 'b.tflw'), files['b.tflw']);

    assert.equal((await ask({ op: 'deleteFile', path: 'a.tflw' }, false)).recovery, 'unknown');
    await back((await ask({ op: 'deleteFile', path: 'a.tflw' })).undo);
    const far = await ask({ op: 'moveFile', path: 'a.tflw', to: 'deep/er/c.tflw' });
    assert.equal(await at('deep/er/c.tflw'), files['a.tflw']);
    await back(far.undo);
    await writeFile(join(dir, 'b.tflw'), 'import "./a.tflw"\n\ntest "two"\n  log "2"\n');
    assert.equal((await ask({ op: 'deleteFile', path: 'a.tflw' })).status, 409, 'what is used stays');
  });
});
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

test('tests and files are moved, copied and deleted from the page, and come back', async () => {
  const dir = join(scratch, 'moving');
  const files = {
    'tflw.config': 'env local default\n  api "http://127.0.0.1:1"\n',
    'shared/steps.tflw': 'action say hello()\n  log "hello"\n',
    'tests/a.tflw': 'import "../shared/steps.tflw"\n\ntest "one"\n  say hello()\n\ntest "two"\n  log "2"\n',
    'tests/b.tflw': 'before file\n  let mine = 1\n\ntest "three"\n  log "{mine}"\n\ntest "four"\n  log "4"\n',
  };
  for (const [path, body] of Object.entries(files)) {
    await mkdir(join(dir, path, '..'), { recursive: true });
    await writeFile(join(dir, path), body);
  }
  const at = (f: string): Promise<string> => readFile(join(dir, f), 'utf8');
  const asBefore = async (): Promise<void> => { for (const [f, text] of Object.entries(files)) assert.equal(await at(f), text, f); };
  const s = await serve(dir, staticDir);
  try {
    for (const colorScheme of ['dark', 'light'] as const) {
      const p = await newPageIn(browser, { viewport: { width: 1100, height: 800 }, colorScheme, reducedMotion: 'reduce' });
      await startUiCoverage(p, `next-move-${colorScheme}`);
      await p.goto(s.url);
      await p.locator('[data-test="one"]').click();
      const toast = p.locator('[data-toast]');
      const menu = async (label: string, item: string): Promise<void> => {
        await p.getByRole('button', { name: label, exact: true }).focus();
        await p.keyboard.press('Enter');
        await p.getByRole('menuitem', { name: item }).press('Enter');
      };
      const undo = async (): Promise<void> => {
        await toast.getByRole('button', { name: 'Undo' }).click();
        await settlesOn(p, 'back', () => toast.innerText(), 'Back as it was.');
        await asBefore();
      };
      const here = (): Promise<string | null> => p.locator('[data-test-page]').getAttribute('data-test-page');

      // To another file, with the import it needs; the page stays on it.
      await menu('More for this test', 'Move to another file…');
      const form = p.locator('dialog form');
      await p.keyboard.type('tests/b');
      await form.getByText('The steps around the tests in tests/b.tflw run for it from now on.').waitFor();
      assert.deepEqual((await faultsOf(p)).faults, [], `${colorScheme} move a test`);
      await p.keyboard.press('Enter');
      await settlesOn(p, 'moved', () => toast.innerText().then((t) => t.startsWith('Moved to tests/b.tflw.')), true);
      assert.match(await at('tests/b.tflw'), /^import "\.\.\/shared\/steps\.tflw"/);
      await settlesOn(p, 'where it is', () => p.locator('.meta').first().innerText().then((t) => t.includes('tests/b.tflw')), true);
      assert.equal(await here(), 'one');
      await undo();
      await settlesOn(p, 'and followed back', () => p.locator('.meta').first().innerText().then((t) => t.includes('tests/a.tflw')), true);

      // One that reads what its file makes stays, whether it is dragged or asked.
      const drag = (test: string, file: string): Promise<void> => p.locator(`[data-row="${test}"]`).dragTo(p.locator(`[data-file="${file}"] .name`));
      await drag('three', 'tests/a.tflw');
      await settlesOn(p, 'why it stays', () => toast.innerText(), 'This test has to stay where it is. It reads mine, which the steps around the tests in tests/b.tflw make.');
      await asBefore();
      await drag('four', 'tests/a.tflw');
      await settlesOn(p, 'dragged', () => toast.innerText().then((t) => t.startsWith('Moved to tests/a.tflw.')), true);
      await undo();

      // A file, and the line that changes with it.
      await menu('More for tests/a.tflw', 'Rename or move…');
      await form.getByLabel('Folder').fill('tests/deep');
      await form.getByText('1 line will change so nothing breaks').waitFor();
      assert.deepEqual((await form.locator('.writ :is(del, ins)').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()), ['before: import "../shared/steps.tflw"', 'after: import "../../shared/steps.tflw"']);
      assert.deepEqual((await faultsOf(p)).faults, [], `${colorScheme} move a file`);
      await p.keyboard.press('Enter');
      await settlesOn(p, 'said', () => toast.innerText().then((t) => t.split('\n')[0]), 'Moved to tests/deep/a.tflw, and 1 line changed with it.');
      assert.equal(await here(), 'one');
      await undo();

      // A copy is a change like any other, until it is saved.
      await menu('More for this test', 'Make a copy');
      await settlesOn(p, 'the copy is open', here, 'one, copy');
      await asBefore();
      await p.locator('[data-save-bar]').getByRole('button', { name: 'Discard' }).click();
      await p.locator('[data-row="two"]').click();

      await menu('More for this test', 'Delete this test');
      await settlesOn(p, 'deleted', () => toast.innerText().then((t) => t.split('\n')[0]), 'Deleted the test.');
      assert.equal(await at('tests/a.tflw'), 'import "../shared/steps.tflw"\n\ntest "one"\n  say hello()\n');
      await undo();
      await p.locator('[data-test="one"]').click();
      await menu('More for tests/b.tflw', 'Delete…');
      await form.getByText('Its 2 tests go with it. There is no other copy.').waitFor();
      assert.deepEqual((await faultsOf(p)).faults, [], `${colorScheme} delete a file`);
      await form.getByRole('button', { name: 'Delete it' }).click();
      await settlesOn(p, 'gone from the list', () => p.locator('[data-file="tests/b.tflw"]').count(), 0);
      await undo();
      await menu('More for tests/b.tflw', 'New test here');
      assert.equal(await p.getByLabel('File', { exact: true }).inputValue(), 'tests/b.tflw');
      await p.keyboard.press('Escape');
      assert.deepEqual(await refused(p), []);
      await stopUiCoverage(p, staticDir);
      await p.close();
    }
  } finally {
    await s.server.close();
  }
});
