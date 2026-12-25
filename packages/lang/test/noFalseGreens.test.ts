// `M277` — a test that cannot fail is refused before it can pass (`D1491`, `D1498`, `D1500`).
//
// `TF098` asks one question of a test that sends requests: can anything here fail on what the server
// answered? Every exemption below has a neighbour that differs by one thing and is refused, because
// a rule that is silent is indistinguishable from one that is not wired.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkProgram, parseSource, Codes, type Program, type ProgramCheckOptions } from '../src/index.js';
import { only } from './__helpers__/only.js';

const parse = (...lines: string[]): Program => {
  const { program, diagnostics } = parseSource(`${lines.join('\n')}\n`);
  assert.deepEqual(diagnostics.map((d) => d.message), [], 'fixture did not parse');
  return program;
};
const nothingAsserted = (program: Program, opts: ProgramCheckOptions = {}) => checkProgram(program, opts).filter((d) => d.code === Codes.NOTHING_ASSERTED);

test('a request and no assertion is an error that names the test and suggests the "is it up?" form', () => {
  const diag = only(nothingAsserted(parse('test "health"', '  api GET /health')));
  assert.equal(diag.severity, 'error');
  assert.match(diag.message, /test "health" sends a request and asserts nothing/);
  assert.match(diag.hint ?? '', /expect status is less than 500/);
});

test('a load test is held to it too, whatever its thresholds say', () => {
  const load = (...body: string[]) => parse('test "burst"', '  run 5 iterations across 1 users', '  threshold error rate is less than 1%', '  api GET /health', ...body);
  assert.equal(nothingAsserted(load()).length, 1);
  assert.equal(nothingAsserted(load('  expect status equals 200')).length, 0);
});

test('`expect`, `check`, `wait until` and a `rows` block each judge the answer', () => {
  assert.equal(nothingAsserted(parse('test "t"', '  api GET /a', '  expect status equals 200')).length, 0);
  assert.equal(nothingAsserted(parse('test "t"', '  api GET /a', '  check status equals 200')).length, 0);
  assert.equal(nothingAsserted(parse('test "t"', '  api POST /a', '  wait until api GET /a', '    expect status equals 200')).length, 0);
  const table = ['with each concurrently', '  | n |', '  | 1 |', '  | 2 |', 'test "t {n}"', '  api POST /a'];
  assert.equal(nothingAsserted(parse(...table)).length, 1);
  assert.equal(nothingAsserted(parse(...table, 'rows', '  expect exactly 1 row status equals 201')).length, 0);
});

test('`let`, `log` and a `capture` that always succeeds judge nothing; a `capture` that can come up empty does', () => {
  const after = (line: string) => nothingAsserted(parse('test "t"', '  api GET /a', line)).length;
  assert.equal(after('  let x = 1'), 1);
  assert.equal(after('  log "done"'), 1);
  assert.equal(after('  capture status as s'), 1);
  assert.equal(after('  capture duration as d'), 1);
  assert.equal(after('  capture body as b'), 1);
  assert.equal(after('  capture body.id as id'), 0);
  assert.equal(after('  capture header "Location" as at'), 0);
  assert.equal(after('  capture body text matching "id=([0-9]+)" as id'), 0);
});

test('a browser step can fail by itself; a test with no request has nothing to assert about', () => {
  assert.equal(nothingAsserted(parse('test "t"', '  api GET /a', '  open "/"')).length, 0);
  assert.equal(nothingAsserted(parse('test "t"', '  log "hi"')).length, 0);
});

test('a call is followed into its action, in both directions and through a second call', () => {
  const quiet = ['action ping()', '  api GET /a'];
  const judged = ['action ping()', '  api GET /a', '  expect status equals 200'];
  assert.match(only(nothingAsserted(parse(...quiet, 'test "t"', '  ping()'))).hint ?? '', /`expect status equals 200`, in the action that sends the request/);
  assert.equal(nothingAsserted(parse(...judged, 'test "t"', '  ping()')).length, 0);
  assert.equal(nothingAsserted(parse(...quiet, 'action outer()', '  ping()', 'test "t"', '  outer()')).length, 1);
  assert.equal(nothingAsserted(parse(...judged, 'action outer()', '  ping()', 'test "t"', '  api GET /b', '  let x = outer()')).length, 0);
  assert.equal(nothingAsserted(parse('action again()', '  api GET /a', '  again()', 'test "t"', '  again()')).length, 1, 'a cycle terminates');
});

test('an imported action is followed when its body is known, and spares the test when it is not', () => {
  const program = parse('import "./shared.tflw"', 'test "t"', '  ping()');
  const body = (...lines: string[]) => parse('action ping()', ...lines).actions[0]!.body;
  const imported = (b?: ReturnType<typeof body>) => ({ importedActions: [{ name: 'ping', arity: 0, from: './shared.tflw', ...(b ? { body: b } : {}) }] });
  assert.equal(nothingAsserted(program, imported(body('  api GET /a'))).length, 1);
  assert.equal(nothingAsserted(program, imported(body('  api GET /a', '  expect status equals 200'))).length, 0);
  assert.equal(nothingAsserted(program, imported()).length, 0, 'a body nobody handed over may assert');
  assert.equal(nothingAsserted(program).length, 0, 'imports nobody read');
});

test('a JS helper may throw, so a call to one spares the test', () => {
  assert.equal(nothingAsserted(parse('use "./helpers/verify.ts"', 'test "t"', '  api GET /a', '  verify()')).length, 0);
});

test('a hook\'s assertion judges the hook, not the test', () => {
  assert.equal(nothingAsserted(parse('before', '  api GET /up', '  expect status equals 200', 'test "t"', '  api GET /a')).length, 1);
});

test('`TF099`: a data file with no rows', () => {
  const empty = (program: Program, opts: ProgramCheckOptions = {}) => checkProgram(program, opts).filter((d) => d.code === Codes.EMPTY_DATA_TABLE);
  const body = ['test "row {n}"', '  api GET /a', '  expect status equals 200'];
  const file = parse('with each from "./rows.csv"', ...body);
  const diag = only(empty(file, { emptyTables: new Set(['./rows.csv']) }));
  assert.equal(diag.severity, 'error');
  assert.match(diag.message, /"\.\/rows\.csv" has no rows, so test "row \{n\}" would never run/);
  assert.equal(empty(file, { emptyTables: new Set() }).length, 0);
  assert.equal(empty(file).length, 0, 'nobody read the file');
});

test('`threshold resend rate` parses at both scopes, and needs an `error rate` beside it', () => {
  const load = (...thresholds: string[]) => parse('test "S"', '  run 5 iterations across 1 users', ...thresholds, '  api GET /a as "a"', '  expect status equals 200');
  const [whole, scoped] = load('  threshold resend rate is less than 5%', '  threshold resend rate for "a" is less than 2.5%').tests[0]!.thresholds;
  assert.deepEqual([whole!.metric, whole!.value, whole!.scope], [{ kind: 'resendRate' }, 0.05, null]);
  assert.deepEqual([scoped!.metric, scoped!.value, scoped!.scope?.value], [{ kind: 'resendRate' }, 0.025, 'a']);

  const alone = only(checkProgram(load('  threshold resend rate is less than 5%')));
  assert.equal(alone.code, Codes.LOAD_INVALID);
  assert.match(alone.message, /thresholds resend rate but not error rate/);
  assert.deepEqual(checkProgram(load('  threshold resend rate is less than 5%', '  threshold error rate is less than 1%')), []);
});
