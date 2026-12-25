// M2.5: junit.xml — the standard CI-consumable summary alongside report.html (SPEC §13, P#23).
// Pure function, no I/O (mirrors renderReportHtml/renderCliSummary); the CLI does the writing.
// M56 (Phase 3, D119) collapses in what was `load-junit.ts`'s separate `load-junit.xml`: one
// `<testcase>` per `ReportEntry` regardless of kind.
//
// M65 (FS-09, review finding A13-01) gives the document a real shape: a `<testsuites>` root, one
// `<testsuite>` per `.tflw` file, and `classname` on every `<testcase>`. Before it, every test from
// every file shared a single `<testsuite name="tflw">` and no `<testcase>` carried any file
// attribution at all — so two same-named tests in different files were byte-identical to a CI
// dashboard, which merges them into one and misattributes flaky-test history between them. The
// grouping key comes from `group-by-file.ts`, the same one `report.html`'s sidebar has always used.
//
// Changing the root element is breaking for anything that reads this file, which is why it happened
// now: `1.0.0` is the first publish, so today there is nobody to break. Most JUnit parsers accept
// either root; one that insists on a bare `<testsuite>` gets the wrapper it wanted anyway.

import { exhaustiveEntry, type CrawlResult, type LoadThresholdResult, type ReportEntry, type RunReport, type TestResult, type WorkloadTestResult } from '@tflw/runtime';
import { fileOf, groupByFile } from './group-by-file.js';
import { linePlaceText, stepPlaceText } from './place.js';
import { formatThresholdActual, formatThresholdTarget } from './threshold-format.js';
import { noVerdictMessage, noVerdictReason, type NoVerdictReason } from './run-verdict.js';

export function renderJunitXml(report: RunReport): string {
  const lines: string[] = [];
  lines.push('<?xml version="1.0" encoding="UTF-8"?>');

  // `M111` (`FU-07`) — R11's `inconclusive` treatment, generalized to every reason a threshold
  // carries no verdict. An aborted run used to land here as `tests="1" failures="0"` with the abort
  // recorded only in a custom `<property>`, so the one artifact CI gates on reported it as clean.
  const noVerdict = noVerdictReason(report);
  const suites = groupByFile(report.tests, fileOf);
  const totals = countsOf(report.tests, noVerdict);

  // The root's `time` is the run's wall clock, not the sum of its suites': files run concurrently,
  // so the sum would overstate how long the run took.
  lines.push(`<testsuites ${countAttrs('tflw', totals, (report.durationMs / 1000).toFixed(3), report)}>`);
  for (const [file, tests] of suites) lines.push(...renderSuite(file, tests, report, noVerdict));
  lines.push('</testsuites>');
  return lines.join('\n') + '\n';
}

interface Counts {
  readonly tests: number;
  readonly failures: number;
  readonly skipped: number;
}

function countsOf(entries: readonly ReportEntry[], noVerdict: NoVerdictReason | null): Counts {
  return {
    tests: entries.reduce((n, t) => n + testCaseCount(t), 0),
    failures: entries.reduce((n, t) => n + testCaseFailureCount(t, noVerdict), 0),
    skipped:
      (noVerdict !== null ? entries.filter((t) => t.kind === 'workload').reduce((n, t) => n + testCaseCount(t), 0) : 0) +
      // `D1327` — a `skip`ped test is one `<skipped>` testcase.
      entries.filter((t) => t.kind === 'functional' && t.skipped !== undefined).length,
  };
}

function countAttrs(name: string, counts: Counts, time: string, report: RunReport): string {
  const skipped = counts.skipped > 0 ? ` skipped="${counts.skipped}"` : '';
  return `name="${esc(name)}" tests="${counts.tests}" failures="${counts.failures}" errors="0"${skipped} time="${time}" timestamp="${esc(report.startedAt)}"`;
}

/** One file's `<testsuite>`. Its `time` is the sum of its own testcases' durations — a workload
 * `<testcase>` contributes `0.000` (a workload test has no single "this took Nms" figure; its
 * a workload's declared span is planned, not an outcome), exactly as it does at the testcase level. */
function renderSuite(file: string, tests: readonly ReportEntry[], report: RunReport, noVerdict: NoVerdictReason | null): string[] {
  const time = (tests.reduce((ms, t) => ms + entryDurationMs(t), 0) / 1000).toFixed(3);
  const lines: string[] = [];
  lines.push(`  <testsuite ${countAttrs(file, countsOf(tests, noVerdict), time, report)}>`);
  lines.push(...renderProperties(report));
  for (const t of tests) lines.push(...renderEntry(t, file, report, noVerdict));
  lines.push('  </testsuite>');
  return lines;
}

/** `env`/`seed`/`now`/`aborted` describe the *run*, not one file, but `<properties>` is only valid
 * under a `<testsuite>` — a root-level block would be rejected by a strict validator, and this is
 * an artifact CI depends on. So each suite repeats them, and any suite a reader opens can hand back
 * the seed needed to reproduce the run (SPEC §13). `aborted` likewise means "this run was aborted",
 * not "this file was": the merged report cannot attribute an abort to a file, and it never could —
 * `abortedMessage` names the first file aborted and nothing distinguishes the rest. */
function renderProperties(report: RunReport): string[] {
  const lines = ['    <properties>'];
  lines.push(`      <property name="env" value="${esc(report.env)}"/>`);
  lines.push(`      <property name="seed" value="${report.seed}"/>`);
  lines.push(`      <property name="now" value="${esc(report.now)}"/>`);
  if (report.aborted) lines.push(`      <property name="aborted" value="${esc(report.abortedMessage ?? 'true')}"/>`);
  lines.push('    </properties>');
  return lines;
}

// D462 — these four are the dispatch points where the answer *differs per entry kind*, so they are
// exhaustive rather than binary. All four used to read `kind === 'workload' ? … : …`, which meant a
// third kind would have been counted, timed, judged and rendered as a functional test: one testcase,
// `entry.ok` for a verdict, and a JUnit consumer with no way to notice, since it sees only what this
// file chose to emit. Four separate binary tests in one file is also why this file is named first in
// `D462` — a reader fixing "the switch" would have found one of them.

function entryDurationMs(entry: ReportEntry): number {
  switch (entry.kind) {
    case 'functional':
      return entry.durationMs;
    // M137c — unlike a workload's, a crawl's duration is an outcome: it is how long the surface took
    // to walk, which is the number a CI dashboard watching for a scan that has started to time out
    // wants.
    case 'crawl':
      return entry.durationMs;
    // A workload test has no single "this took Nms" figure — its declared span is planned, not an
    // outcome (`types.ts`'s `WorkloadTestResult`), so it contributes nothing to a suite's time.
    case 'workload':
      return 0;
    default:
      return exhaustiveEntry(entry);
  }
}

function testCaseCount(entry: ReportEntry): number {
  switch (entry.kind) {
    case 'functional':
      return 1;
    // One, not one per route. A crawl is one assertion about a surface, and a `<testcase>` per
    // discovered route would put the size of somebody's API into their CI test count — where it would
    // move every time they documented an endpoint.
    case 'crawl':
      return 1;
    case 'workload':
      return Math.max(1, entry.thresholds.length);
    default:
      return exhaustiveEntry(entry);
  }
}

function testCaseFailureCount(entry: ReportEntry, noVerdict: NoVerdictReason | null): number {
  switch (entry.kind) {
    case 'functional':
      return entry.ok ? 0 : 1;
    case 'crawl':
      return entry.ok ? 0 : 1;
    case 'workload':
      if (noVerdict !== null) return 0; // R11, extended by `FU-07`: no verdict means skipped, not failed
      return entry.thresholds.filter((t) => !t.ok).length;
    default:
      return exhaustiveEntry(entry);
  }
}

function renderEntry(entry: ReportEntry, file: string, report: RunReport, noVerdict: NoVerdictReason | null): string[] {
  switch (entry.kind) {
    case 'functional':
      return [renderTestCase(entry, file)];
    case 'crawl':
      return [renderCrawlTestCase(entry, file)];
    case 'workload':
      return renderWorkloadTestCases(entry, file, report, noVerdict);
    default:
      return exhaustiveEntry(entry);
  }
}

/** M65 (FS-09): `classname` is the source file verbatim — the same string as the enclosing
 * `<testsuite name>`, and the same one `report.html`'s sidebar groups under. Not a dotted
 * Java-style package: a `.tflw` path is a path, and inventing a package name from it would produce
 * an identifier that appears nowhere else in the tool, in the output, or on disk. Playwright's own
 * JUnit reporter makes the same call. */
/** `M277` (`D1502`) — `file` and `line` on a `<testcase>`: what GitLab shows beside a test and what the
 * GitHub report actions annotate. Always the test's **own** file, because that is the file `file`
 * means to those readers: a failure inside an action or a session is placed at the call or at the
 * test, and the failure text carries the full place. */
function placeAttrs(entry: ReportEntry, line: number | undefined): string {
  return `${entry.file === undefined ? '' : ` file="${esc(entry.file)}"`}${line === undefined ? '' : ` line="${line}"`}`;
}

/** The line of the first failing step in the test's own file, else the entry's. */
function lineOf(entry: TestResult | CrawlResult): number | undefined {
  const failed = entry.ok ? undefined : entry.steps.find((s) => !s.ok && s.file === undefined);
  return failed?.line ?? entry.line;
}

/** The failure's text with its place on a line of its own, first failing step first. */
function withPlace(error: string, entry: TestResult | CrawlResult): string {
  const failed = entry.steps.find((s) => !s.ok);
  const where = failed ? stepPlaceText(failed, entry.file) : linePlaceText(entry.line, entry.file);
  return where === null ? error : `${error}\n${where}`;
}

function renderTestCase(test: TestResult, file: string): string {
  const time = (test.durationMs / 1000).toFixed(3);
  const attrs = `name="${esc(test.name)}" classname="${esc(file)}" time="${time}"${placeAttrs(test, lineOf(test))}`;
  if (test.skipped !== undefined) return `    <testcase ${attrs}>\n      <skipped message="${esc(test.skipped)}"/>\n    </testcase>`;
  if (test.ok) {
    if (!test.flaky) return `    <testcase ${attrs}/>`;
    const priorCount = test.attempts ? test.attempts.length - 1 : undefined;
    const message =
      priorCount !== undefined
        ? `flaky: passed on attempt ${test.attempts!.length} of ${test.attempts!.length} (${priorCount} prior attempt${priorCount === 1 ? '' : 's'} failed)`
        : 'flaky: passed after a retry';
    return `    <testcase ${attrs}>\n      <system-out>${esc(message)}</system-out>\n    </testcase>`;
  }
  const error = test.error ?? 'test failed';
  return `    <testcase ${attrs}>\n      <failure message="${esc(error)}">${esc(withPlace(error, test))}</failure>\n    </testcase>`;
}

/**
 * `M137c` — one `<testcase>` for the crawl, carrying `D435`'s disclosure as `<system-out>`.
 *
 * The disclosure is on the **passing** case too, and that is the point of putting it here at all. A
 * green crawl is exactly the artifact that needs its denominator: `PASS` over three routes and `PASS`
 * over three hundred render identically in JUnit, and the number a reviewer needs — how much of the
 * surface this actually reached — exists nowhere else in the file. `<system-out>` is the channel a
 * flaky pass already uses to say something true about a testcase that succeeded.
 */
function renderCrawlTestCase(crawl: CrawlResult, file: string): string {
  const time = (crawl.durationMs / 1000).toFixed(3);
  const attrs = `name="${esc(crawl.name)}" classname="${esc(file)}" time="${time}"${placeAttrs(crawl, lineOf(crawl))}`;
  const { discovered, withheld, sent, reached } = crawl.surface;
  const disclosure = `crawl surface: ${discovered} discovered, ${withheld} withheld, ${sent} sent, ${reached} reached (see \`scanBlindSpot.declines\` in results.json for each withheld route's reason)`;
  const out = `      <system-out>${esc(disclosure)}</system-out>`;
  if (crawl.ok) return `    <testcase ${attrs}>\n${out}\n    </testcase>`;
  const error = crawl.error ?? 'crawl failed';
  return `    <testcase ${attrs}>\n      <failure message="${esc(error)}">${esc(withPlace(error, crawl))}</failure>\n${out}\n    </testcase>`;
}

/** M56 (Phase 3, D119) — one `<testcase>` per declared `threshold` (named `${test.name} — ${label}
 * ${op} ${target}`, matching the old `load-junit.ts` naming so existing CI dashboards reading that
 * shape keep working), or one bare `<testcase name="${test.name}"/>` when it declared none — so a
 * threshold-less workload test still shows up in CI output instead of vanishing entirely.
 *
 * M60 (A4-01) narrowed how a threshold-less result can arrive here: the checker now rejects a
 * workload-bearing `test` with no `threshold` (TF033), because its verdict is decided only by
 * thresholds, so with none it reported `PASS` over a 100% error rate. The zero-threshold branch
 * stays — this is a library boundary and a caller can still hand one in — but it is no longer a
 * shape any `.tflw` file run through the CLI produces. */
function renderWorkloadTestCases(test: WorkloadTestResult, file: string, report: RunReport, noVerdict: NoVerdictReason | null): string[] {
  if (test.thresholds.length === 0) return [`    <testcase name="${esc(test.name)}" classname="${esc(file)}" time="0.000"${placeAttrs(test, test.line)}/>`];
  return test.thresholds.map((t) => renderThresholdTestCase(test, t, file, report, noVerdict));
}

function renderThresholdTestCase(test: WorkloadTestResult, threshold: LoadThresholdResult, file: string, report: RunReport, noVerdict: NoVerdictReason | null): string {
  const cmp = threshold.op === 'lessThan' ? '<' : '>';
  const name = `${test.name} — ${threshold.label} ${cmp} ${threshold.target}`;
  const attrs = `name="${esc(name)}" classname="${esc(file)}" time="0.000"${placeAttrs(test, threshold.line ?? test.line)}`;
  // R11: "an inconclusive run marks them skipped, not passed" — a saturated generator invalidates
  // every threshold's verdict in this run, not just the ones that happened to fail. `M111`
  // (`FU-07`) applies the identical reasoning to an aborted run, whose sample is not the sample the
  // workload planned to take; `<skipped/>` is the one JUnit element that means "no verdict", and it
  // is what makes `failures="0"` stop reading as "everything passed".
  if (noVerdict !== null) {
    return `    <testcase ${attrs}>\n      <skipped message="${esc(noVerdictMessage(noVerdict, report))}"/>\n    </testcase>`;
  }
  if (threshold.ok) return `    <testcase ${attrs}/>`;
  // M89a — the same formatter the console and `report.html` use, so all three sinks agree on units
  // and on how "no successful iterations" (D-M89-1's `actual: null`) is worded. Previously this
  // interpolated the raw number, which would have rendered that case as the literal `null`.
  const message = `threshold breached: actual ${formatThresholdActual(threshold)} ${cmp === '<' ? 'was not less than' : 'was not greater than'} ${formatThresholdTarget(threshold)}`;
  const where = linePlaceText(threshold.line, test.file);
  return `    <testcase ${attrs}>\n      <failure message="${esc(message)}">${esc(where === null ? message : `${message}\n${where}`)}</failure>\n    </testcase>`;
}

// XML 1.0 forbids every C0 control character other than tab/LF/CR outright — not just the five
// entity-escaped characters (decision 73). A test name or error message that happens to echo one
// (e.g. from a garbled/binary response body) would otherwise produce a `junit.xml` that some CI
// JUnit parsers reject as not well-formed rather than degrade gracefully.
const XML_INVALID_CONTROL_CHARS = /[\x00-\x08\x0B\x0C\x0E-\x1F]/g;

function esc(s: string): string {
  return s
    .replace(XML_INVALID_CONTROL_CHARS, '�')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
