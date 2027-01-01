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
