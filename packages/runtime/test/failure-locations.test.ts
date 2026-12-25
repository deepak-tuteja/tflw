// `M277` (`D1496`) — a failed step says where it failed: the check first, then the call.
//
// `line` was on every step already. Two things were wrong: a failure inside an `action` left only the
// call's line, because a hard failure drops the action's own steps; and a `session` step carried a
// line of `tflw.config` and no file, which every reader took for a line of the test.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseConfigSource, parseSource } from '@tflw/lang';
import { resolveConfig, runProgram, selectEnv } from '../src/index.js';
import type { ReportEntry, StepResult } from '../src/types.js';
import { json, startFixtureServer } from './support.js';

const SHARED = `action deep()
  api GET /bad
  expect status equals 200

action soft()
  api GET /bad
  check status equals 200

action back()
  local()
`;
const MIDDLE = `import "./a.tflw"

action mid()
  deep()
`;

async function run(source: string, config = ''): Promise<readonly ReportEntry[]> {
  const server = await startFixtureServer({
    '/ok': (_req, res) => json(res, 200, { id: 7 }),
    '/bad': (_req, res) => json(res, 500, {}),
    '/expired': (_req, res) => json(res, 401, {}),
    '/once': (_req, res) => json(res, (server.received.get('/once')?.length ?? 0) > 1 ? 500 : 200, {}),
  });
  const dir = await mkdtemp(join(tmpdir(), 'tflw-places-'));
  try {
    await mkdir(join(dir, 'shared'));
    await mkdir(join(dir, 'tests'));
    await writeFile(join(dir, 'shared', 'a.tflw'), SHARED);
    await writeFile(join(dir, 'shared', 'b.tflw'), MIDDLE);
    const configSource = `env test default\n  api "${server.baseUrl}"\n${config}`;
    const parsed = parseConfigSource(configSource);
    assert.deepEqual(parsed.diagnostics, []);
    const { program, diagnostics } = parseSource(source);
    assert.deepEqual(diagnostics, []);
    const { report } = await runProgram(program, resolveConfig(parsed.config, selectEnv(parsed.config, {})), {
      source,
      baseDir: join(dir, 'tests'),
      configDir: dir,
      configLines: configSource.split('\n'),
      filePath: 'tests/e.tflw',
    });
    return report.tests;
  } finally {
    await rm(dir, { recursive: true, force: true });
    await server.close();
  }
}

/** The failing steps of the only entry, as the three facts this file is about. */
function failed(entries: readonly ReportEntry[]): { line: number; file?: string; failedAt?: unknown }[] {
  assert.equal(entries.length, 1);
  const entry = entries[0]!;
  assert.ok(entry.kind !== 'workload' && !entry.ok);
  return entry.steps.filter((s: StepResult) => !s.ok).map((s) => ({
    line: s.line,
    ...(s.file !== undefined ? { file: s.file } : {}),
    ...(s.failedAt !== undefined ? { failedAt: s.failedAt } : {}),
  }));
}

test("a check in the test's own file has its line and nothing else", async () => {
  assert.deepEqual(failed(await run('test "t"\n  api GET /bad\n  expect status equals 200\n')), [{ line: 3 }]);
});

test('a check inside an action is named through every call, whichever file each is in', async () => {
  const at = { file: 'shared/a.tflw', line: 3 };
  assert.deepEqual(failed(await run('import "../shared/a.tflw"\n\ntest "t"\n  deep()\n')), [{ line: 4, failedAt: at }]);
  assert.deepEqual(failed(await run('import "../shared/a.tflw"\nimport "../shared/b.tflw"\n\ntest "t"\n  let x = mid()\n')), [{ line: 5, failedAt: at }]);
  // Declared beside the test: the place has no file, which means the test's own.
  const local = 'action local()\n  api GET /bad\n  expect status equals 200\n\n';
  assert.deepEqual(failed(await run(`${local}test "t"\n  local()\n`)), [{ line: 6, failedAt: { line: 3 } }]);
  assert.deepEqual(failed(await run(`import "../shared/a.tflw"\n${local}test "t"\n  back()\n`)), [{ line: 7, failedAt: { line: 4 } }]);
});

test('a soft check inside an action is placed on its own step and on the call', async () => {
  const at = { file: 'shared/a.tflw', line: 7 };
  assert.deepEqual(failed(await run('import "../shared/a.tflw"\n\ntest "t"\n  soft()\n')), [{ line: 7, file: 'shared/a.tflw' }, { line: 4, failedAt: at }]);
});

test('hooks, and a `before file` that fails before any test, carry their own lines', async () => {
  assert.deepEqual(failed(await run('before\n  api GET /bad\n  expect status equals 200\n\ntest "t"\n  api GET /ok\n  expect status equals 200\n')), [{ line: 3 }]);
  const file = await run('test "t"\n  api GET /ok\n  expect status equals 200\n\nafter file\n  api GET /bad\n  expect status equals 200\n');
  const hook = file.find((e) => e.name === 'after file')!;
  assert.deepEqual(failed([hook]), [{ line: 7 }]);
  assert.equal(hook.line, 5);
});

test('a `session` that cannot sign in is a line of `tflw.config`', async () => {
  const body = 'test "t" as admin\n  api GET /ok\n  expect status equals 200\n';
  assert.deepEqual(failed(await run(body, '\nsession admin\n  api GET /bad\n  expect status equals 200\n')), [{ line: 6, file: 'tflw.config' }]);
  assert.deepEqual(
    failed(await run(body, '\nsession admin oauth2\n  token url "/bad"\n  client id "a"\n  client secret "b"\n')).map((s) => s.file),
    ['tflw.config'],
  );
});

test('signing in again after a `401` and failing points at the session, called from the request', async () => {
  const entries = await run('test "t" as admin\n  api GET /expired\n  expect status equals 200\n', '\nsession admin\n  api GET /once\n  expect status equals 200\n');
  assert.deepEqual(failed(entries)[0], { line: 2, failedAt: { file: 'tflw.config', line: 6 } });
});

test('every entry has the line it is declared on, and a threshold its own', async () => {
  const entries = await run(
    `test "one"
  api GET /ok
  expect status equals 200

test "later" skip "not yet"
  api GET /ok
  expect status equals 200

with each
  | n |
  | 1 |
  | 2 |
test "row {n}"
  api GET /ok
  expect status equals 200
rows
  expect 2 rows status equals 200

test "load"
  run 2 iterations across 1 users
  threshold p95 duration is less than 9000ms
  threshold error rate is less than 1%
  api GET /bad
  expect status equals 200
`,
  );
  const lines = Object.fromEntries(entries.map((e) => [e.name, e.line]));
  const row = lines['row 1'];
  assert.deepEqual(lines, { one: 1, later: 5, 'row 1': row, 'row 2': row, 'row {n} — rows': row, load: 19 });
  assert.ok(row === 9 || row === 13, `a table test is placed at its table or its name, got ${row}`);
  const load = entries.find((e) => e.kind === 'workload')!;
  assert.deepEqual(load.kind === 'workload' && load.thresholds.map((t) => [t.ok, t.line]), [[false, 21], [false, 22]]);
});
