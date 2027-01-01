// Files and shared steps on the new page (`M282`, stage 5): what the server answers and does. The
// planners are asked without a filesystem in `ui-refactor.test.ts`.
import { execFileSync } from 'node:child_process';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UiServer } from '../src/ui-server.js';

const TOKEN = 'files-token';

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
