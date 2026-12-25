// `M277` — a check that looked at nothing does not pass (`D1493`-`D1495`, `D1498`, `D1503`). Each
// case here printed `PASS` on 0.5.0, against a server that was wrong or an answer that was not there.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseConfigSource, parseSource, type Matcher } from '@tflw/lang';
import { mergeLoadShardReports, runLoadShard, runProgram } from '../src/interpreter.js';
import { resolveEmptyTables } from '../src/imports.js';
import { resolveConfig, selectEnv } from '../src/resolve.js';
import { evalUiMatcherOnce } from '../src/uiMatcher.js';
import type { PWLocator } from '../src/browser.js';
import type { EvalCtx } from '../src/eval.js';
import { startFixtureServer, testConfig, json } from './support.js';
import { asEntry } from './__helpers__/entry.js';

const BODY = { items: [], nothing: null, orders: [{ id: 1, lines: [] }], full: [{ id: 1 }, { id: 2 }] };

/** Runs one assertion against `BODY`; `[passed, detail]`. */
async function judge(line: string): Promise<[boolean, string]> {
  const server = await startFixtureServer({ '/a': (_req, res) => json(res, 200, BODY) });
  const source = `test "t"\n  api GET /a\n  ${line}\n`;
  const { program, diagnostics } = parseSource(source);
  assert.deepEqual(diagnostics.map((d) => d.message), []);
  const { report } = await runProgram(program, testConfig(server.baseUrl), { source });
  await server.close();
  const step = asEntry(report.tests[0], 'functional').steps[1]!;
  return [step.ok, step.detail ?? ''];
}

test('`all` over an empty list fails and says nothing was checked, at any depth', async () => {
  for (const [line, where] of [
    ['expect all body.items.price is greater than 0', 'body.items'],
    ['expect all body.orders.lines.price is greater than 0', 'body.orders[*].lines'],
  ] as const) {
    const [ok, detail] = await judge(line);
    assert.equal(ok, false, line);
    assert.ok(detail.includes(`${where} to match, but it is empty`), detail);
  }
  assert.equal((await judge('expect all body.full.id is greater than 0'))[0], true);
});

test('`all … not …` over an empty list passes, and its detail says the list was empty', async () => {
  const [ok, detail] = await judge('expect all body.items.id not equals "leaked"');
  assert.equal(ok, true);
  assert.match(detail, /nothing to check: body\.items is empty/);
  assert.equal((await judge('expect all body.full.id not equals 2'))[0], false, 'a list that holds the value still fails');
});

test('a missing field fails every matcher, negated or not, and says it is missing', async () => {
  for (const line of [
    'expect body.typo not equals "x"',
    'expect body.typo not equals null',
    'expect body.typo not matches "x"',
    'expect body.typo matches "."',
    'expect header "X-Nope" not equals "x"',
    'expect header "X-Nope" not matches "x"',
    'expect all body.full.typo not equals "x"',
  ]) {
    const [ok, detail] = await judge(line);
    assert.equal(ok, false, `${line} passed`);
    assert.match(detail, /there is no .+ to compare — it is missing/, line);
  }
});

test('a field that is there and `null` is a value, compared as one', async () => {
  assert.equal((await judge('expect body.nothing not equals "x"'))[0], true);
  assert.equal((await judge('expect body.nothing equals null'))[0], true);
});

test('a UI state asked of an element that is not there is false both ways; `not is visible` still holds', async () => {
  const absent = {} as PWLocator;
  const ctx = { scope: new Map() } as unknown as EvalCtx;
  const ask = async (name: Matcher['name'], negated: boolean): Promise<boolean> =>
    (await evalUiMatcherOnce('button "Pay"', absent, { type: 'Matcher', name, negated } as unknown as Matcher, ctx, 0)).ok;
  for (const name of ['enabled', 'disabled', 'checked'] as const) {
    assert.equal(await ask(name, false), false, name);
    assert.equal(await ask(name, true), false, `not ${name}`);
  }
  assert.equal(await ask('visible', true), true);
});

test('a data file with no rows fails the run and names the file; `resolveEmptyTables` finds it first', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'tflw-empty-table-'));
  try {
    await writeFile(join(dir, 'header-only.csv'), 'n\n');
    await writeFile(join(dir, 'empty.csv'), '');
    await writeFile(join(dir, 'empty.json'), '[]');
    await writeFile(join(dir, 'full.csv'), 'n\n1\n');
    const names = ['header-only.csv', 'empty.csv', 'empty.json', 'full.csv', 'absent.csv'];
    const source = names.map((n) => `with each from "./${n}"\ntest "${n} {n}"\n  log "row"\n`).join('\n');
    const { program } = parseSource(source);
    assert.deepEqual([...(await resolveEmptyTables(join(dir, 'a.tflw'), program))].sort(), ['./empty.csv', './empty.json', './header-only.csv']);

    const one = parseSource('with each from "./header-only.csv"\ntest "t {n}"\n  log "row"\n').program;
    await assert.rejects(runProgram(one, testConfig('http://127.0.0.1:1'), { source: '', baseDir: dir }), /"\.\/header-only\.csv" has no rows/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

// ---- requests a passing iteration hides -------------------------------------------------------

const LOAD = (...thresholds: string[]) => `test "S"
  run 4 iterations across 1 users
  threshold error rate is less than 1%
${thresholds.map((t) => `  ${t}\n`).join('')}  api GET /busy as "busy"
    retry honoring "Retry-After" up to 2
  expect status equals 200
  api GET /calm as "calm"
  expect status equals 200
`;

/** `/busy` answers 429 to every other request, so each iteration sends it twice. */
async function busyServer() {
  let n = 0;
  return startFixtureServer({
    '/busy': (_req, res) => {
      if (n++ % 2 === 0) {
        res.setHeader('Retry-After', '0');
        return json(res, 429, {});
      }
      return json(res, 200, {});
    },
    '/calm': (_req, res) => json(res, 200, {}),
  });
}

test('a `429` retried inside a passing iteration is counted, and `resend rate` can fail on it', async () => {
  const server = await busyServer();
  const source = LOAD('threshold resend rate is less than 5%', 'threshold resend rate for "calm" is less than 1%');
  const { report } = await runProgram(parseSource(source).program, testConfig(server.baseUrl), { source });
  await server.close();
  const entry = asEntry(report.tests[0], 'workload');
  assert.equal(entry.metrics.errorRate, 0, 'what `error rate` means is unchanged');
  assert.deepEqual(entry.metrics.requests, { sent: 12, resent: 4 });
  assert.deepEqual(entry.endpoints.map((e) => [e.identity, e.metrics.requests]), [['busy', { sent: 8, resent: 4 }], ['calm', { sent: 4, resent: 0 }]]);
  assert.deepEqual(entry.thresholds.map((t) => [t.label, t.ok]), [['error rate', true], ['resend rate', false], ['resend rate for "calm"', true]]);
  assert.equal(entry.ok, false);
});

test('a merged multi-worker run adds up the same counts', async () => {
  const server = await busyServer();
  const source = LOAD();
  const { program } = parseSource(source);
  const shards = [];
  for (const index of [0, 1]) shards.push(await runLoadShard(program, testConfig(server.baseUrl), { source, shard: { index, count: 2 } }));
  await server.close();
  const merged = mergeLoadShardReports(program, shards, { startedAt: '', durationMs: 1, seed: 1, now: '' });
  assert.deepEqual(merged.scenarios[0]!.metrics.requests, { sent: 12, resent: 4 });
  assert.deepEqual(merged.scenarios[0]!.endpoints[0]!.metrics.requests, { sent: 8, resent: 4 });
});

test('a `401` that signs the session in again is counted as one resend; the sign-in itself and the hooks are not', async () => {
  let logins = 0;
  const server = await startFixtureServer({
    '/login': (_req, res) => json(res, 200, { token: `tok-${++logins}` }),
    '/health': (req, res) => json(res, req.headers['authorization'] === 'Bearer tok-2' ? 200 : 401, {}),
    '/setup': (_req, res) => json(res, 200, {}),
  });
  const { config } = parseConfigSource(`env local default
  api "${server.baseUrl}"
session admin
  api POST /login
  capture body.token as token
  header "Authorization" is "Bearer {token}"
`);
  const source = `before
  api GET /setup
  expect status equals 200
test "S" as admin
  run 3 iterations across 1 users
  threshold error rate is less than 1%
  api GET /health
  expect status equals 200
`;
  const { report } = await runProgram(parseSource(source).program, resolveConfig(config, selectEnv(config, {})), { source });
  await server.close();
  const entry = asEntry(report.tests[0], 'workload');
  assert.equal(entry.metrics.failures, 0);
  assert.deepEqual(entry.metrics.requests, { sent: 4, resent: 1 });
});
