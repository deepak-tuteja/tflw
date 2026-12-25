// `M277` (`D1496`, `D1497`, `D1502`) — where a failure is, in the three sinks a person or a CI reads.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ReportEntry, RunReport, StepResult } from '@tflw/runtime';
import { renderCliSummary } from '../src/cli-summary.js';
import { renderReportHtml } from '../src/html.js';
import { renderJunitXml } from '../src/junit.js';

const step = (over: Partial<StepResult>): StepResult => ({ kind: 'expect', source: 'expect status equals 200', line: 12, ok: false, durationMs: 1, detail: 'got 500', ...over });
const functional = (name: string, steps: StepResult[], over: object = {}): ReportEntry => ({ kind: 'functional', name, file: 'tests/e.tflw', line: 10, ok: false, durationMs: 1, steps, error: 'got 500', ...over });
const report = (...tests: ReportEntry[]): RunReport => ({
  ok: false, env: 'local', startedAt: '2026-12-25T00:00:00.000Z', durationMs: 1, total: tests.length, passed: 0, failed: tests.length, seed: 1, now: '2026-12-25T00:00:00.000Z', insecure: false, tests,
});

const CASES: [string, ReportEntry, string, number][] = [
  ['own file', functional('a', [step({})]), 'at tests/e.tflw:12', 12],
  ['inside an action', functional('b', [step({ kind: 'call', failedAt: { file: 'shared/a.tflw', line: 3 } })]), 'at shared/a.tflw:3, called from tests/e.tflw:12', 12],
  ['an action beside the test', functional('c', [step({ kind: 'call', failedAt: { line: 3 } })]), 'at tests/e.tflw:3, called from tests/e.tflw:12', 12],
  ['a session', functional('d', [step({ file: 'tflw.config', line: 6 })]), 'at tflw.config:6', 10],
  ['no step at all', functional('e', []), 'at tests/e.tflw:10', 10],
];

for (const [what, entry, place, line] of CASES) {
  test(`the console, report.html and junit.xml place a failure: ${what}`, () => {
    const r = report(entry);
    assert.ok(renderCliSummary(r, false).split('\n').includes(`      ${place}`), renderCliSummary(r, false));
    assert.match(renderReportHtml(r), new RegExp(`class="place">${place}<`));
    const xml = renderJunitXml(r);
    assert.ok(xml.includes(` file="tests/e.tflw" line="${line}">`), xml);
    assert.ok(xml.includes(`<failure message="got 500">got 500\n${place}</failure>`), xml);
  });
}

test('a soft failure inside an action is annotated at the call, the step in the test’s own file', () => {
  const xml = renderJunitXml(report(functional('t', [step({ file: 'shared/a.tflw', line: 7 }), step({ kind: 'call', line: 14, failedAt: { file: 'shared/a.tflw', line: 7 } })])));
  assert.ok(xml.includes(' file="tests/e.tflw" line="14">'), xml);
  assert.ok(xml.includes('got 500\nat shared/a.tflw:7</failure>'), xml);
});

test('a passing test has its declaration in junit.xml and no place anywhere a person reads', () => {
  const r = { ...report(functional('t', [step({ ok: true })], { ok: true, error: undefined })), ok: true, passed: 1, failed: 0 };
  assert.ok(renderJunitXml(r).includes(' file="tests/e.tflw" line="10"/>'));
  assert.ok(!renderCliSummary(r, false).includes('tests/e.tflw:'));
  assert.ok(!renderReportHtml(r).includes('class="place"'));
});

test('a report from before lines were kept, or with no file, says what it knows', () => {
  const bare: ReportEntry = { kind: 'functional', name: 't', ok: false, durationMs: 1, steps: [], error: 'boom' };
  assert.ok(renderJunitXml(report(bare)).includes('time="0.001">\n      <failure message="boom">boom</failure>'));
  assert.ok(renderCliSummary(report({ ...bare, steps: [step({})] }), false).includes('      at line 12'));
});
