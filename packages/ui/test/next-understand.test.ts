// The new page's rules for looking back and for weaknesses, with no browser. What they look like is
// `cli/test/ui-next-understand.test.ts`.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { HistoryView, ProjectView, ReportEntry, RunReport } from '../src/contract.js';
import { keyOf, type Test } from '../src/next/model.js';
import { changesOf, Past, slower, storyOf, testsIn, whenOf, whenSaid, type Time } from '../src/next/past.js';
import { needsOf, uncheckedIn, weaknessesOf } from '../src/next/weakness.js';
import { withList, without } from '../src/next/accept.js';
import { reasonOf } from '../src/next/failure.js';
import { hashOf, readHash } from '../src/next/where.js';
import { stageFingerprint } from '../src/baseline.js';

const FILE = 'tests/a.tflw';
const key = (name: string): string => keyOf(FILE, name);
const kept = (id: string, part = false): HistoryView['kept'][number] => ({ id, startedAt: '2026-05-04T10:00:00Z', durationMs: 5, env: 'local', failed: 0, part });
const row = (name: string, at: number[], verdicts: ('pass' | 'fail' | 'skip')[], p95?: (number | null)[]): HistoryView['tests'][number] => ({ file: FILE, name, at, verdicts, last: 'r', failures: 0, flaky: false, ...(p95 === undefined ? {} : { p95 }) });
const history = (over: Partial<HistoryView>): HistoryView => ({ runs: [], kept: [], findings: [], tests: [], thresholds: [], ...over }) as HistoryView;
const shown = (name: string, state: Test['state'], over: object = {}): Test => ({ key: key(name), file: FILE, name, written: { file: FILE, name, line: 1, tags: [], lenses: ['api'] }, kind: 'api', state, entry: null, run: 'r1', failures: 0, ...over }) as Test;
const at = (y: number, m: number, d: number, h = 9, min = 5): string => new Date(y, m - 1, d, h, min).toISOString();

test('a run is called what its reader would call it', () => {
  const now = new Date(2026, 4, 8, 12).getTime();
  const said = (iso: string): string => whenSaid(iso, now);
  assert.equal(said(at(2026, 5, 8)), 'today at 09:05');
  assert.equal(said(at(2026, 5, 7, 23, 59)), 'yesterday at 23:59', 'by the date and not by the hours between');
  assert.equal(said(at(2026, 5, 5)), 'on Tue at 09:05');
  assert.equal(said(at(2026, 4, 2)), 'on 2 Apr at 09:05', 'a week ago or more has its date');
  assert.equal(said(at(2025, 12, 30)), 'on 30 Dec 2025 at 09:05');
  assert.deepEqual(whenOf('', now), { day: 'Earlier', time: '' });
});

test('what changed is against the full run before, and small runs made since count', () => {
  const past = new Past(history({
    runs: ['r4', 'r3', 'r2', 'r1'],
    kept: [kept('r4', true), kept('r3'), kept('r2', true), kept('r1')],
    tests: [row('broke', [1, 3], ['fail', 'pass']), row('healed', [0, 1, 3], ['pass', 'fail', 'fail']), row('let go', [1, 3], ['pass', 'fail']), row('same', [1, 3], ['pass', 'pass']), row('new', [1], ['fail']), row('load', [1, 3], ['pass', 'pass'], [30, 10])],
  }));
  assert.deepEqual(past.whole, [3, 1], 'oldest first, and no small run');
  const tests = [shown('broke', 'bad'), shown('healed', 'ok'), shown('let go', 'ok'), shown('same', 'ok'), shown('new', 'bad'), shown('load', 'ok', { entry: { kind: 'workload', metrics: { durations: { p95: 30 } } } })];
  assert.deepEqual(changesOf(past, 1, tests, (t) => t.name === 'let go'), { bad: [key('broke')], fixed: [key('healed')], accepted: [key('let go')], slow: [key('load')] });
  assert.equal(changesOf(past, 3, tests, () => false), null, 'the oldest has nothing before it');
  assert.equal(slower(0.2, 0.9), false, 'a fast answer that doubled is still a fast answer');
});

test('one test, run by run, in a sentence', () => {
  const times = (...v: Time['verdict'][]): Time[] => v.map((verdict, place) => ({ place, verdict, p95: null }));
  const none = { accepted: false, flaky: false };
  const story = (t: Time[], from: number | null = null, more = none): string | null => storyOf(t, from, (p) => `run ${p}`, more);
  assert.equal(story(times('pass')), null);
  assert.equal(story(times('pass', 'skip', 'pass')), 'Passed in all 2 runs');
  assert.equal(story(times('fail', 'fail', 'pass')), 'Failing since run 1');
  assert.equal(story(times('fail', 'fail')), 'Failed in all 2 runs');
  assert.equal(story(times('fail', 'pass')), 'Failing for the first time');
  assert.equal(story(times('fail', 'pass', 'fail')), 'Passed in between, and last failed run 2');
  assert.equal(story(times('pass', 'fail')), 'Failed run 1, then passed again');
  assert.equal(story(times('pass', 'fail'), null, { accepted: false, flaky: true }), 'Failed run 1, then passed again with no change to the file');
  assert.equal(story(times('pass', 'fail'), null, { accepted: true, flaky: false }), 'Failed run 1. It passes now because the weakness was accepted');
  assert.equal(story(times('pass', 'fail', 'fail', 'pass'), 1), 'Failing since run 2', 'from an old run, only what was known then');
});

const entry = (name: string, line: number, ok: boolean, over: object = {}): ReportEntry => ({ kind: 'functional', name, file: FILE, ok, line: line - 1, steps: [{ source: 'expect response has no violations', line, ok }], ...over }) as unknown as ReportEntry;
const finding = (line: number, over: object = {}): object => ({ rule: 'sec/csp-missing', severity: 'serious', endpoint: 'GET /', detail: 'd', fingerprint: 'aa', file: FILE, line, ...over });
const report = (tests: readonly ReportEntry[], findings: readonly object[], over: object = {}): RunReport => ({ ok: false, tests, findings, ...over }) as unknown as RunReport;

test('a weakness is one, however many tests and answers saw it, and a test fixed since lets go of it', () => {
  const [a, b] = [entry('a', 2, false), entry('b', 12, false)];
  const old = report([a, b], [finding(2), finding(12), finding(12), finding(12, { rule: 'sec/x', severity: 'critical', fingerprint: 'bb' })]);
  const both = weaknessesOf([shown('a', 'bad', { entry: a }), shown('b', 'bad', { entry: b })], new Map([['r1', old]]));
  assert.deepEqual(both.map((w) => [w.fingerprint, w.seen]), [['bb', [key('b')]], ['aa', [key('a'), key('b')]]], 'the worst first');
  const fixed = entry('b', 12, true);
  const since = weaknessesOf([shown('a', 'bad', { entry: a }), shown('b', 'ok', { entry: fixed, run: 'r2' })], new Map([['r2', report([fixed], [])], ['r1', old]]));
  assert.deepEqual(since.map((w) => [w.fingerprint, w.seen]), [['aa', [key('a')]]]);
});

test('accepted is accepted only when no test still fails for it', () => {
  const [a, b] = [entry('a', 2, true), entry('b', 12, false)];
  const r = report([a, b], [finding(2, { withheld: 'baseline' }), finding(12)]);
  const of = (tests: readonly Test[]): boolean[] => weaknessesOf(tests, new Map([['r1', r]])).map((w) => w.accepted);
  assert.deepEqual(of([shown('a', 'ok', { entry: a })]), [true]);
  assert.deepEqual(of([shown('a', 'ok', { entry: a }), shown('b', 'bad', { entry: b })]), [false]);
});

test('a load test that failed by its answers is told by the weakness in them, and a slow one is not', () => {
  const load = (...thresholds: object[]): ReportEntry => ({ kind: 'workload', name: 'l', ok: false, thresholds }) as unknown as ReportEntry;
  const p95 = (actual: number | null): object => ({ label: 'p95 duration', ok: false, op: '<', target: 10, actual });
  assert.equal(reasonOf(load(p95(null), { label: 'error rate', ok: false, op: '<', target: 0.01, actual: 1 }))?.weakness, true);
  assert.equal(reasonOf(load(p95(50)))?.weakness, false);
});

test('what was not checked says what it would need', () => {
  assert.equal(needsOf('no response set text/html'), 'a page');
  assert.equal(needsOf('something new'), 'something new');
  const un = uncheckedIn(report([], [], { scanBlindSpot: { declines: [{ subject: 'POST /x', reason: 'needs probe mutating' }] }, scanCoverage: [] }));
  assert.equal(un.declined[0]!.allow, true);
  assert.match(un.declined[0]!.why, /changes data/);
});

test('accepting and taking it back leave the list as its author wrote it', () => {
  const list = '{\n  "version": 1,\n  "accepted": []\n}\n';
  const add = (text: string, fingerprint: string): string => stageFingerprint(text, { fingerprint, rule: 'r', endpoint: 'GET /{id}' }).text;
  const one = add(list, 'aa');
  const two = add(one, 'bb');
  const three = add(two, 'cc');
  assert.deepEqual(JSON.parse(without(one, 'aa')), { version: 1, accepted: [] });
  assert.equal(without(two, 'bb'), one, 'the last');
  assert.deepEqual(JSON.parse(without(three, 'bb')).accepted.map((a: { fingerprint: string }) => a.fingerprint), ['aa', 'cc'], 'the middle');
  assert.equal(without(two, 'zz'), two);
});

test('a project with no list gets one named in its settings', () => {
  assert.equal(withList('defaults\n  retry 1\n\nenv a default\n'), 'defaults\n  baseline "accepted.json"\n  retry 1\n\nenv a default\n');
  assert.equal(withList('# top\n\n# the local one\nenv a default\n'), '# top\n\ndefaults\n  baseline "accepted.json"\n\n# the local one\nenv a default\n');
});

test('every screen has an address, in the past too', () => {
  for (const w of [{ at: 'wall' }, { at: 'security' }, { at: 'wall', run: '2026-05-04T10-00-00-000Z' }, { at: 'test', file: FILE, name: 'a/b "c" %', view: 'flow' }, { at: 'test', file: FILE, name: 'é', view: 'steps', run: 'r1' }] as const) assert.deepEqual(readHash(hashOf(w)), w);
  for (const bad of ['', '#/nowhere', '#/test/%E0%A4%A/x']) assert.deepEqual(readHash(bad), { at: 'wall' });
});

test('an old run shows what it ran, with a test that has gone since', () => {
  const p = { configured: true, root: '/s', files: [{ path: FILE, tests: [{ name: 'kept', line: 1, lenses: ['api'], tags: [], sessions: [], workload: null }, { name: 'later', line: 9, lenses: ['api'], tags: [], sessions: [], workload: null }], crawls: [], errors: 0 }] } as unknown as ProjectView;
  const tests = testsIn(p, 'r1', report([entry('kept', 2, true), entry('gone', 5, false)], []));
  assert.deepEqual(tests.map((t) => `${t.name}: ${t.state}`), ['kept: ok', 'gone: bad']);
});
