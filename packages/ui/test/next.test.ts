// The new page's rules, with no browser: which tests there are, what a choice runs, what a run does
// to them, and how a test reads as cards. What they look like is `cli/test/ui-next-see.test.ts`.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { HistoryView, ProjectView, ReportEntry, RunEvent, RunReport, StepResult } from '../src/contract.js';
import { chosen, countsOf, kindOf, requestOf, tagsOf, testsOf, type Test } from '../src/next/model.js';
import { during, endedOf, fold, progressOf, started } from '../src/next/running.js';
import { cardsOf, gapOf, restOf, textOf, wordsOf } from '../src/next/steps.js';
import { hashOf, readHash } from '../src/next/where.js';
import { limitOf, reasonOf } from '../src/next/failure.js';
import { joined, keptValues } from '../src/next/Flow.js';
import { barsOf } from '../src/next/LoadView.js';

const step = (source: string, line: number, over: Partial<StepResult> = {}): StepResult => ({ kind: 'api', source, line, ok: true, durationMs: 1, ...over }) as StepResult;
const result = (name: string, ok: boolean, over: object = {}): ReportEntry => ({ kind: 'functional', name, ok, durationMs: 5, steps: [], file: 'tests/a.tflw', ...over }) as unknown as ReportEntry;
const report = (tests: readonly ReportEntry[], over: object = {}): RunReport => ({ ok: true, tests, ...over }) as unknown as RunReport;
const declared = (name: string, line: number, lenses: readonly string[] = ['api'], tags: readonly string[] = []): object => ({ name, line, lenses, tags, sessions: [], workload: null });
const project = (...tests: readonly object[]): ProjectView => ({ configured: true, root: '/shop', files: [{ path: 'tests/a.tflw', tests, crawls: [], errors: 0 }] }) as unknown as ProjectView;

/** Kept runs, newest first, as the server joins them. */
function kept(runs: readonly (readonly [string, RunReport])[]): { history: HistoryView; reports: Map<string, RunReport> } {
  const tests = new Map<string, { file: string; name: string; verdicts: ('pass' | 'fail' | 'skip')[]; last: string; failures: number; flaky: boolean }>();
  for (const [id, r] of runs) {
    for (const t of r.tests) {
      const row = tests.get(t.name) ?? { file: 'tests/a.tflw', name: t.name, verdicts: [], last: id, failures: 0, flaky: false };
      row.verdicts.push(t.ok ? 'pass' : 'fail');
      if (!t.ok) row.failures += 1;
      tests.set(t.name, row);
    }
  }
  return { history: { runs: runs.map(([id]) => id), tests: [...tests.values()] } as unknown as HistoryView, reports: new Map(runs) };
}
const read = (p: ProjectView, runs: readonly (readonly [string, RunReport])[]): readonly Test[] => {
  const { history, reports } = kept(runs);
  return testsOf(p, history, reports);
};
const shape = (tests: readonly Test[]): string[] => tests.map((t) => `${t.name}: ${t.state}`);

test('every written test is shown, with its newest result, in the order of the file', () => {
  const p = project(declared('second', 9), declared('first', 1), declared('never ran', 20));
  const tests = read(p, [['r2', report([result('first', false)])], ['r1', report([result('first', true), result('second', true)])]]);
  assert.deepEqual(shape(tests), ['first: bad', 'second: ok', 'never ran: none']);
  assert.equal(tests[0]!.failures, 1);
  assert.deepEqual(countsOf(tests), { ok: 1, bad: 1, skip: 0, none: 1 });
  assert.deepEqual(shape(read(p, [])), ['first: none', 'second: none', 'never ran: none'], 'and a project that never ran');
});

test('a test that was renamed or removed goes away with it', () => {
  assert.deepEqual(shape(read(project(declared('kept', 1)), [['r1', report([result('kept', true), result('old name', false)])]])), ['kept: ok']);
});

test('a table is one tile a row, in the table’s order, and a row the table lost goes away', () => {
  const p = project(declared('invite a {role}', 1), declared('invite a robot', 9));
  const now = report([result('invite a guest', true), result('invite a admin', false), result('invite a robot', true)]);
  const before = report([result('invite a admin', true), result('invite a owner', true)]);
  assert.deepEqual(shape(read(p, [['r2', now], ['r1', before]])), ['invite a guest: ok', 'invite a admin: bad', 'invite a robot: ok']);
  const half = report([result('invite a guest', true)], { aborted: true });
  assert.deepEqual(shape(read(p, [['r2', half], ['r1', before]])).sort(), ['invite a admin: ok', 'invite a guest: ok', 'invite a owner: ok', 'invite a robot: none'], 'a run that was stopped did not take the other rows away');
});

test('a failed set-up is shown until the file’s tests run again', () => {
  const p = project(declared('one', 4));
  const failed = report([result('before file', false)]);
  const good = report([result('one', true)]);
  assert.deepEqual(shape(read(p, [['r2', failed], ['r1', good]])), ['one: ok', 'The set-up before this file: bad']);
  assert.deepEqual(shape(read(p, [['r3', good], ['r2', failed]])), ['one: ok']);
});

test('a choice’s tests are the ones tflw will run, which can be more than one lane holds', () => {
  const p = project(declared('api', 1, ['api'], ['smoke']), declared('both', 2, ['api', 'browser'], ['@smoke']), declared('row {n}', 3, ['api']));
  const tests = read(p, [['r1', report([result('api', true), result('both', false), result('row 1', true), result('row 2', false)])]]);
  assert.equal(kindOf(['api', 'browser']), 'browser');
  assert.deepEqual(chosen(tests, { kind: 'kind', lens: 'api' }).map((t) => t.name), ['api', 'both', 'row 1', 'row 2']);
  assert.deepEqual(chosen(tests, { kind: 'failed' }).map((t) => t.name), ['both', 'row 1', 'row 2'], 'a failing row brings its whole table: tflw runs a test whole');
  const row = tests.find((t) => t.name === 'row 2')!;
  assert.equal(chosen(tests, { kind: 'test', written: row.written }).length, 2);
  assert.deepEqual(requestOf({ kind: 'test', written: row.written }), { files: ['tests/a.tflw'], only: 'row {n}' }, 'by the name in the file, which is the one tflw knows');
  assert.deepEqual(tagsOf(tests).map((t) => t.tag).sort(), ['@smoke', 'smoke']);
});

const events = (...e: readonly object[]): RunEvent[] => e as unknown as RunEvent[];
const ev = {
  start: (name: string) => ({ type: 'test:start', name, file: 'tests/a.tflw' }),
  step: (name: string, s: StepResult) => ({ type: 'step:end', test: name, step: s, file: 'tests/a.tflw' }),
  end: (name: string, ok: boolean) => ({ type: 'test:end', result: result(name, ok), file: 'tests/a.tflw' }),
  tick: (name: string, n: number) => ({ type: 'load:tick', test: name, file: 'tests/a.tflw', elapsedMs: n * 1000, plannedMs: 5000, users: 1, iterations: n * 10, failures: 0, p95: 2, seconds: [{ offsetSeconds: n - 1, count: 10, failures: 0, p95: 2 }], thresholds: [] }),
};

test('while a run goes: asked-for tests wait, the one running says so, the others keep what they did', () => {
  const tests = read(project(declared('a', 1), declared('b', 2), declared('c', 3)), [['r1', report([result('a', true), result('b', true), result('c', false)])]]);
  const all = started('r2', { kind: 'all' }, tests.slice(0, 2), 0);
  const one = fold(all, events(ev.start('a'), ev.step('a', step('api GET /', 2))));
  assert.deepEqual(shape(during(tests, one)), ['a: run', 'b: wait', 'c: bad']);
  assert.equal(all.going.size, 0, 'a fold changes nothing it was given');
  const two = fold(one, events(ev.end('a', false), ev.start('b')));
  assert.deepEqual(shape(during(tests, two)), ['a: bad', 'b: run', 'c: bad']);
  assert.deepEqual(progressOf(two), { done: 1, failed: 1, total: 2 });
  const ended = endedOf({ ...two, stopping: true }, null);
  assert.deepEqual([ended.stopped, ended.done, ended.failed, ended.total, [...ended.ran].length, ended.problem], [true, 1, 1, 2, 1, null]);
});

test('a table that has never run turns into its rows as they arrive', () => {
  const tests = read(project(declared('row {n}', 1)), []);
  const run = fold(started('r', { kind: 'all' }, tests, 0), events(ev.start('row 1'), ev.end('row 1', true), ev.start('row 2')));
  assert.deepEqual(shape(during(tests, run)), ['row 1: ok', 'row 2: run']);
  assert.equal(progressOf(run).total, 1);
});

test('rows that share one name show the one that failed', () => {
  const tests = read(project(declared('same', 1)), []);
  const run = fold(started('r', { kind: 'all' }, tests, 0), events(ev.start('same'), ev.end('same', false), ev.start('same'), ev.end('same', true)));
  assert.deepEqual(shape(during(tests, run)), ['same: bad']);
  assert.deepEqual(shape(read(project(declared('same', 1)), [['r', report([result('same', false), result('same', true)])]])), ['same: bad']);
});

test('a load test’s seconds add up, and a tick may come before its test starts', () => {
  const run = fold(started('r', null, null, 0), events(ev.tick('busy', 1), ev.start('busy'), ev.tick('busy', 2)));
  const [g] = run.going.values();
  assert.deepEqual([g!.load!.tick.iterations, g!.load!.seconds.length], [20, 2]);
});

test('a run that ended before any test says why', () => {
  const run = { ...started('r', { kind: 'all' }, [], 0), end: { status: 'done', exitCode: 2, kept: null } as never };
  assert.equal(endedOf(run, 'error[TF014]: unknown matcher\n').problem, 'error[TF014]: unknown matcher');
  assert.ok(endedOf(run, null).problem);
});

test('steps read as what was done and the checks on it', () => {
  const steps = [
    step('api POST /login', 9, { file: 'tflw.config' }),
    step('api GET /a', 2),
    step('expect status equals 200', 3),
    step('api POST /orders', 4, { file: 'shared/orders.tflw' }),
    step('let id = place order(1)', 4),
    step('click button "Remove"', 7),
    step('within list "Saved"', 6),
  ];
  const cards = cardsOf(steps, 'tests/a.tflw', [{ source: 'api GET /b', line: 8 }]);
  assert.deepEqual(
    cards.map((c) => [c.acts.map((l) => l.source).join(), c.checks.length, c.inside.length, c.under]),
    [['', 0, 1, false], ['api GET /a', 1, 0, false], ['let id = place order(1)', 0, 1, false], ['within list "Saved"', 0, 0, false], ['click button "Remove"', 0, 0, true], ['api GET /b', 0, 0, false]],
    'the sign-in by itself, a shared step’s steps inside its call, and a block before the steps under it',
  );
  assert.equal(cards.at(-1)!.acts[0]!.step, null);
});

const TEXT = '# what it is for\n@smoke\nwith each\n  | n |\n  | 1 |\ntest "a {n}"\n  api GET /a\n  expect status equals 200\n  api GET /b\n\ntest "next"\n  api GET /c\n';
test('what was not reached comes from the file, unless the file has changed', () => {
  const at = { line: 2 };
  assert.deepEqual(textOf(TEXT, 2), { from: 1, to: 9 }, 'with its comment, tags and table, and not the next test');
  const ran = [step('api GET /a', 7), step('expect status equals 200', 8, { ok: false })];
  assert.deepEqual(restOf(TEXT, at, ran, 'tests/a.tflw').map((r) => r.line), [9]);
  assert.deepEqual(restOf(TEXT, at, [], 'tests/a.tflw').map((r) => r.line), [7, 8, 9]);
  assert.deepEqual(restOf(TEXT, at, [step('api GET /old', 7)], 'tests/a.tflw'), []);
});

test('a line’s first word, a failure’s two halves, and a limit in words', () => {
  assert.deepEqual(wordsOf('wait until api GET /orders/{id} body { a: 1 }'), { verb: 'wait until GET', rest: '/orders/{id}' });
  assert.deepEqual(wordsOf('GET http://127.0.0.1:4720/signin'), { verb: 'GET', rest: '/signin' });
  assert.deepEqual(wordsOf('expect status equals 200'), { verb: '', rest: 'status equals 200' });
  assert.deepEqual(gapOf('expected status to equal 200, but got 202'), { what: 'status', want: '200', got: '202' });
  assert.equal(gapOf('no element matches'), null);
  assert.deepEqual(limitOf({ label: 'error rate', op: 'lessThan', target: 0.01, actual: 0.125 }), { name: 'errors', actual: '12.5%', target: '1%' });
  assert.equal(limitOf({ label: 'p95 duration', op: 'lessThan', target: 250, actual: 4.5 }).name, '95% of requests');
});

test('the failure shown is the step’s own, and a step in another file claims no line here', () => {
  const bad = step('expect status equals 200', 3, { ok: false, detail: 'expected status to equal 200, but got 500' });
  assert.equal(reasonOf(result('x', false, { steps: [bad] }))!.line, 3);
  assert.equal(reasonOf(result('x', false, { steps: [{ ...bad, file: 'shared/orders.tflw' }] }))!.line, null);
  assert.equal(reasonOf(result('x', false, { error: 'the session failed\nmore' }))!.text, 'the session failed');
  assert.equal(reasonOf(result('x', true)), null);
});

test('the flow joins a browser test’s quiet steps, and ties a kept value to where it is used', () => {
  const quiet = cardsOf([step('open "/"', 1), step('click button "Go"', 2), step('expect text "Done" is visible', 3)], 'tests/a.tflw');
  assert.deepEqual([joined(quiet, true).length, joined(quiet, false).length], [1, 2]);
  const cards = cardsOf([step('api POST /orders', 1), step('capture body.id as id', 2), step('api GET /items', 3), step('api GET /orders/{id}', 4)], 'tests/a.tflw');
  assert.deepEqual(keptValues(cards), [{ from: 0, line: 2, to: 2, name: 'id' }]);
});

test('the bars hold every request', () => {
  const histogram = [{ value: 0, count: 2 }, { value: 2, count: 5 }, { value: 4, count: 3 }, { value: 900, count: 1 }];
  const b = barsOf({ histogram, durations: { p95: 4 } } as never)!;
  assert.equal(b.bars.reduce((a, c) => a + c, 0), 9);
  assert.ok(b.p95 > 0 && b.p95 < 1);
  assert.equal(barsOf({ histogram: [], durations: { p95: 0 } } as never), null);
});

test('an address leads back to what it was made from, whatever the name holds', () => {
  const w = { at: 'test', file: 'tests/a b.tflw', name: '50% off / "new" #1', view: 'flow' } as const;
  assert.deepEqual(readHash(hashOf(w)), w);
  for (const bad of ['', '#/', '#/test/%E0%A4%A/x', '#/elsewhere']) assert.deepEqual(readHash(bad), { at: 'wall' });
});
