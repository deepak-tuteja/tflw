// The terminal half of review finding `A12-01`. `renderCliSummary` is a pure function of a
// `RunReport` (same approach as `html.test.ts`/`junit.test.ts`), so a synthetic report pins the
// exact line without a live run.
//
// The warning sits directly beneath `insecure: true`'s, and for the same stated reason: a run that
// declines to protect a value it was told to treat as a secret must not do so silently. Decision
// 64's `MIN_REDACTABLE_LENGTH` floor is not in question here — substring-replacing a 4-character
// value would corrupt unrelated report text rather than hide a credential — only its audibility.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AuthorizedTarget, LoadMetrics, RunReport, TestResult } from '@tflw/runtime';
import { renderCliSummary } from '../src/cli-summary.js';

/**
 * `M173a` — named with its member type rather than written inline in the array.
 *
 * `RunReport.tests` is `readonly ReportEntry[]` and `ReportEntry` is a three-member union, so
 * `{ ...healthCheck, warnings: [] }` spreads a UNION: the result carries every member's
 * fields as optional and is assignable back to none of them. Naming the entry at construction keeps
 * the member type, which is what `src` already does everywhere — this is the construction side of
 * the discipline `entry-kind.ts` enforces on the reading side.
 */
const healthCheck: TestResult = { kind: 'functional', name: 'health check', ok: true, durationMs: 12, steps: [] };

const baseReport: RunReport = {
  ok: true,
  env: 'local',
  startedAt: '2026-08-06T00:00:00.000Z',
  durationMs: 100,
  total: 1,
  passed: 1,
  failed: 0,
  seed: 42,
  now: '2026-08-06T00:00:00.000Z',
  insecure: false,
  tests: [healthCheck],
};

test('the summary names every var that was too short to mask (A12-01)', () => {
  const out = renderCliSummary({ ...baseReport, unmaskableSecrets: ['SHORTPW', 'PIN'] }, false);
  assert.match(out, /⚠ unmasked secrets: SHORTPW, PIN/);
  assert.match(out, /shorter than 6 characters/);
  assert.match(out, /their values appear in full/i);
});

test('the summary is singular for a single var (A12-01)', () => {
  const out = renderCliSummary({ ...baseReport, unmaskableSecrets: ['PIN'] }, false);
  assert.match(out, /⚠ unmasked secret: PIN/);
  assert.match(out, /its value appears in full/i);
});

test('a run with nothing unmaskable says nothing — the warning must not be ambient (A12-01)', () => {
  assert.doesNotMatch(renderCliSummary(baseReport, false), /unmasked secret/);
  assert.doesNotMatch(renderCliSummary({ ...baseReport, unmaskableSecrets: [] }, false), /unmasked secret/);
});

test('the warning sits with `insecure`, below the PASS/FAIL tally, not buried among the tests (A12-01)', () => {
  const lines = renderCliSummary({ ...baseReport, insecure: true, unmaskableSecrets: ['PIN'] }, false).split('\n');
  const tally = lines.findIndex((l) => l.startsWith('PASS'));
  const insecure = lines.findIndex((l) => l.includes('insecure: true'));
  const unmasked = lines.findIndex((l) => l.includes('unmasked secret'));
  assert.ok(tally >= 0 && insecure === tally + 1 && unmasked === insecure + 1, `expected tally → insecure → unmasked to be adjacent, got ${tally}/${insecure}/${unmasked}`);
});

test('colour is applied to the warning the same way `insecure`’s is (A12-01)', () => {
  const out = renderCliSummary({ ...baseReport, unmaskableSecrets: ['PIN'] }, true);
  assert.match(out, /\x1b\[31m\x1b\[1m⚠ unmasked secret: PIN/, 'red + bold, matching the security warning above it');
});

// -- `M111` (`FU-07`): an aborted run must not print `PASS` -------------------------------------
//
// The badge was `report.ok ? 'PASS' : 'FAIL'`, and `report.ok` means "nothing that ran failed" —
// which is true of a run Ctrl-C'd at 6s of a 30s plan and is not the same claim as "this run
// passed". The `⚠ aborted` line four rows below was the only signal, and a skimming human or a
// `grep -q PASS` CI step never reaches it. Exit code 130 was correct throughout; only what a reader
// sees was wrong.

const abortedWorkload: RunReport = {
  ...baseReport,
  // `M114` (`M111-01`) — `ok: false` beside `passed: 1, failed: 0` is not a typo, and this fixture
  // carried the tool's old `ok: true` until then. A run that reached no verdict did not pass; the
  // narrow "nothing that ran failed" is what `failed` says. `finalizeVerdict` makes `ok: true` here
  // a state the tool can no longer produce, so a fixture asserting against it would be asserting
  // against nothing.
  ok: false,
  aborted: true,
  abortedMessage: 'aborted at 6s of 30s planned',
  tests: [
    {
      kind: 'workload',
      name: 'burst',
      file: 'load/burst.tflw',
      workload: { shape: 'ramp', model: 'closed', target: 5, overMs: 30_000 },
      // `M173a` — `assertions` and `successful` are required and both were absent, so this fixture
      // rendered `assertions: undefined` into a summary nothing asserted on (`M173-01`). A
      // scenario-scope run that asserted nothing is `0`, which the field's own doc calls "the whole
      // point of the field, not an edge case".
      metrics: {
        iterations: 151_695,
        failures: 0,
        assertions: 0,
        errorRate: 0,
        durations: { min: 0, max: 11, avg: 0, p50: 0, p90: 0, p95: 0, p99: 0 },
        histogram: [],
        timeline: [],
        successful: { iterations: 151_695, durations: { min: 0, max: 11, avg: 0, p50: 0, p90: 0, p95: 0, p99: 0 }, histogram: [] },
      } satisfies LoadMetrics,
      thresholds: [{ label: 'error rate', op: 'lessThan', target: 0.5, actual: 0, ok: true }],
      ok: true,
      endpoints: [],
    },
  ],
};

test('an aborted run prints ABORTED, not PASS', () => {
  const out = renderCliSummary(abortedWorkload, false);
  assert.match(out, /^ABORTED 1\/1 passed/m);
  assert.doesNotMatch(out, /^PASS/m);
  // The ⚠ line stays — the badge says *that* the run was cut short, the line says *where*.
  assert.match(out, /⚠ aborted — aborted at 6s of 30s planned/);
});

test('an aborted run gives its thresholds no tick either way, because they measured a partial sample', () => {
  // The deepest form of `FU-07`, and the one a reader is most likely to act on. `TF033`'s own help
  // text says a workload-bearing test's verdict "comes only from its `threshold` lines against the
  // run's aggregate metrics" — so a green ✓ beside a threshold computed over 6s of a 30s plan is
  // not a lenient verdict, it is a verdict about a run that did not happen. `junit.xml` renders
  // this same case as `<skipped/>`; both sinks now ask one function, so they cannot drift apart.
  const out = renderCliSummary(abortedWorkload, false);
  assert.match(out, /– error rate < 50\.00% \(actual: 0\.00%\) — no verdict, run aborted/);
  assert.doesNotMatch(out, /✓ error rate/);
  // And the test's own mark, one line up, stops claiming a pass it cannot support — as a dash,
  // not an `✗`: the verdict was withdrawn, not decided against, and an `✗` would contradict the
  // `1/1 passed` tally that `report.passed` still reports on the badge line.
  assert.doesNotMatch(out, /✓ burst/);
  assert.match(out, /– burst \(workload/);
});

test('an inconclusive run prints INCONCLUSIVE, not PASS', () => {
  // `M114` (`M111-01`) — the sibling cause, and the one `M111` left behind. `runBadgeText`
  // special-cased `aborted` alone, so a run whose own generator saturated printed a green
  // `PASS 1/1 passed` while `junit.xml`, reading the same `noVerdictReason`, marked every one of its
  // thresholds `<skipped/>`: the two sinks `M111` unified disagreed about one of the two reasons it
  // unified them for. Found by running a saturating workload, not by re-reading the function.
  const out = renderCliSummary({ ...abortedWorkload, aborted: false, abortedMessage: undefined, inconclusive: true }, false);
  assert.match(out, /^INCONCLUSIVE 1\/1 passed/m);
  assert.doesNotMatch(out, /^PASS/m);
  assert.match(out, /– error rate < 50\.00% \(actual: 0\.00%\) — no verdict, run inconclusive/);
  assert.match(out, /⚠ inconclusive/);
});

test('a completed run still ticks its thresholds and still prints PASS', () => {
  // The control. A `noVerdict` that evaluated truthy for every run would satisfy both tests above
  // while deleting every threshold verdict tflw reports — this is what makes them mean something.
  const out = renderCliSummary({ ...abortedWorkload, ok: true, aborted: false, abortedMessage: undefined }, false);
  assert.match(out, /^PASS 1\/1 passed/m);
  assert.match(out, /✓ error rate < 50\.00% \(actual: 0\.00%\)$/m);
  assert.doesNotMatch(out, /no verdict/);
});

// --- `authorized target` (M128b, D291) --------------------------------------
//
/**
 * `M173a` — `AuthorizedTarget`'s four `probe*` opt-ins are REQUIRED booleans and five fixtures here
 * named none or one of them. `grantedProbeClauses` filters on truthiness, so `false` and `undefined`
 * render identically and nothing was visibly wrong — which is the point: the type says a declaration
 * states its position on all four, and these fixtures stated a position on none.
 *
 * `PROBE_CLAUSE_WORDS` is `satisfies Record<Exclude<keyof AuthorizedTarget, …>, string>` precisely so
 * a fifth opt-in is a compile error until someone gives it a word. That completeness rule reaches the
 * renderer and stopped at the fixtures, because nothing typechecked them (`M155-01`).
 */
const authorized = (target: string, reason: string, granted: Partial<AuthorizedTarget> = {}): AuthorizedTarget => ({
  target,
  reason,
  probeMutating: false,
  probeOversized: false,
  probeTraversal: false,
  probeCiphers: false,
  ...granted,
});

// D291 requires that the reason travel with the evidence: whatever a run's security assertions
// found, the artifact also records the claim that permitted them to run at all. That is only true
// if the line is actually rendered, which is what these pin.

test('the summary prints each authorized target with its reason (D291)', () => {
  const out = renderCliSummary(
    { ...baseReport, authorizedTargets: [authorized('https://localhost:8443', 'self-hosted test fixture')] },
    false,
  );
  assert.match(out, /ℹ authorized target https:\/\/localhost:8443 — self-hosted test fixture/);
});

test('every declaration is printed, not just the first', () => {
  // They accumulate across `defaults` + `env`, so a suite scanning two hosts has two claims to
  // record — and recording one of two would be worse than recording neither.
  const out = renderCliSummary(
    {
      ...baseReport,
      authorizedTargets: [
        authorized('https://a.test', 'ours'),
        authorized('https://b.test', 'also ours'),
      ],
    },
    false,
  );
  assert.match(out, /authorized target https:\/\/a\.test — ours/);
  assert.match(out, /authorized target https:\/\/b\.test — also ours/);
});

test('an ordinary run says nothing about authorized targets', () => {
  // The overwhelming majority of suites never declare one; the line must not be ambient.
  assert.doesNotMatch(renderCliSummary(baseReport, false), /authorized target/);
  assert.doesNotMatch(renderCliSummary({ ...baseReport, authorizedTargets: [] }, false), /authorized target/);
});

// --- M130b/D331: the two blind-spot lines -------------------------------------------------------
//
// These exist so that a run's authorization *results* cannot be read as broader than they are.
// D316's own count could only ever have been zero (it named `TF062`/`TF063` sites, which are errors,
// so no run containing one executes), and what replaces it is two numbers with two different
// denominators — which is why they are two lines and not one percentage.

test('D331: the coverage line names the suite as its base, never this run', () => {
  const out = renderCliSummary({ ...baseReport, scanBlindSpot: { coverage: { apiSteps: 1035, withOwner: 41 } } }, false);
  assert.match(out, /authz coverage: 41 of 1035 api steps in the suite run in a test signed in with `as <session>` \(3%\) — only those can be judged by `authorization violations`/);
  // `M259` `D` (`G6`): the reader's words, and the fix named in them — no spec section number and no
  // "unjudgeable", which is how the line read to a new user's first run.
  assert.doesNotMatch(out, /SPEC §|unjudgeable/);
  // The census is computed before `--tags`/`--only` narrow anything, so a reader must not take it
  // for a statement about what just ran.
  assert.match(out, /in the suite/);
});

test('D331: the percentage floors, because rounding up is the one direction a blind spot must not move', () => {
  // 41/1035 is 3.96%. Rounded it reads 4%, which overstates coverage.
  const out = renderCliSummary({ ...baseReport, scanBlindSpot: { coverage: { apiSteps: 1035, withOwner: 41 } } }, false);
  assert.match(out, /\(3%\)/);
});

test('D331: declines are aggregated with their count and the principal named', () => {
  const out = renderCliSummary(
    { ...baseReport, scanBlindSpot: { declines: [{ scan: 'authorization' as const, subject: 'shopper', reason: 'a cookie-borne principal was refused on a DELETE', count: 5 }] } },
    false,
  );
  assert.match(out, /authorization declined 5×: `shopper` — a cookie-borne principal was refused on a DELETE/);
});

test('D331: an ordinary run says nothing about authz at all', () => {
  // The field is omitted entirely for a suite with no `api` step and no decline, so the line is
  // never ambient — the same rule `authorized target` follows directly above.
  assert.doesNotMatch(renderCliSummary(baseReport, false), /authz /);
});

test('D330: `probe mutating` is shown on the target it was declared under', () => {
  const out = renderCliSummary(
    {
      ...baseReport,
      authorizedTargets: [
        authorized('https://a.test', 'ours', { probeMutating: true }),
        authorized('https://b.test', 'also ours'),
      ],
    },
    false,
  );
  assert.match(out, /a\.test — ours \(probe mutating\)/);
  assert.doesNotMatch(out, /b\.test — also ours \(probe mutating\)/);
});

// -- `M146a`: the console tells you what it already knows ---------------------------------------
//
// Two rows, one renderer. `B4-12` is about a detail the console *has* and mangles; `M113-02` is
// about a reason the console *has* and drops entirely. Both are the block that prints under a
// failing entry, which is why they are fixed and tested together rather than in sequence.

test('every line of a multi-line detail is indented to the block column, not just the first (B4-12)', () => {
  const out = renderCliSummary(
    {
      ...baseReport,
      ok: false,
      passed: 0,
      failed: 1,
      tests: [
        {
          kind: 'functional',
          name: 'scan the response',
          ok: false,
          durationMs: 5,
          steps: [
            {
              kind: 'expect',
              source: 'expect response has no security violations',
              line: 4,
              ok: false,
              durationMs: 1,
              detail: 'expected response to have no security violations, but found 2:\n  - [moderate] sec/nosniff-missing: X-Content-Type-Options absent\n  - [low] sec/referrer-policy: Referrer-Policy absent',
            },
          ],
        },
      ],
    },
    false,
  );
  const detailLines = out.split('\n').filter((l) => l.includes('sec/'));
  assert.equal(detailLines.length, 2, `expected both finding lines to render, got ${detailLines.length}`);
  for (const line of detailLines) {
    // At *least* the block column. The row's complaint was column 2 — a finding line rendered flush
    // against the per-step listing, reading as a new entry rather than as evidence for the ✗ above
    // it. Six is the floor, not the target: the detail's own two-space indent is authored structure
    // and is preserved on top of it, which is why this is `{6,}` and the next assertion exists.
    assert.match(line, /^ {6,}- \[/, `every continuation line clears the detail column, got ${JSON.stringify(line)}`);
  }
  assert.ok(
    detailLines.every((l) => l.startsWith('      ' + '  - [')),
    'the detail\'s own relative indentation survives the re-indent — the renderer shifts the block, it does not reflow it',
  );
});

test('a failed entry with no steps prints its error rather than only its name (M113-02)', () => {
  const out = renderCliSummary(
    {
      ...baseReport,
      ok: false,
      passed: 0,
      failed: 1,
      tests: [
        {
          kind: 'functional',
          name: 'suite.tflw (crashed)',
          ok: false,
          durationMs: 0,
          steps: [],
          file: 'suite.tflw',
          error: 'could not load JS helper module "./helper.ts" (resolved /tmp/helper.ts): boom from the escape hatch',
        },
      ],
    },
    false,
  );
  assert.match(out, /could not load JS helper module "\.\/helper\.ts"/, 'the console is the surface a person watches; it must not be the only sink that withholds the reason');
  assert.match(out, /boom from the escape hatch/, 'the cause, not just the wrapper');
});

test('a multi-line error is indented like a multi-line detail — one renderer, one rule (M113-02, B4-12)', () => {
  const out = renderCliSummary(
    {
      ...baseReport,
      ok: false,
      passed: 0,
      failed: 1,
      tests: [
        { kind: 'functional', name: 'suite.tflw (crashed)', ok: false, durationMs: 0, steps: [], error: 'first line\nsecond line' },
      ],
    },
    false,
  );
  const second = out.split('\n').find((l) => l.includes('second line'));
  assert.ok(second !== undefined, 'the error survives past its first line');
  assert.match(second, /^ {6}second line$/, `continuation lines share the detail column, got ${JSON.stringify(second)}`);
});

test('a passing entry with no steps stays a single line — the error block must not be ambient (M113-02)', () => {
  const out = renderCliSummary(baseReport, false);
  assert.doesNotMatch(out, /^ {4}✗/m, 'nothing failed, so nothing renders a failure block');
});

// ---- M159c/D801: runtime warnings ---------------------------------------------------------

const warned: RunReport = {
  ...baseReport,
  tests: [
    {
      kind: 'functional',
      name: 'bulk delete',
      ok: true,
      durationMs: 12,
      steps: [],
      warnings: [{ code: 'TF080', message: '`accept dialog with "Blue"` answered an `alert`, which takes no text', line: 3, source: '  accept dialog with "Blue"' }],
    },
  ],
};

test('a runtime warning prints under its test, in the same voice as a check-time one', () => {
  const out = renderCliSummary(warned, false);
  assert.match(out, /⚠ warning\[TF080\]/);
  assert.match(out, /answered an `alert`, which takes no text/);
  // The source line, so the reader does not have to open the file to see what to change.
  assert.match(out, /3: accept dialog with "Blue"/);
});

test('a runtime warning prints on a PASSING test — the condition it reports is one a green run hides', () => {
  const out = renderCliSummary(warned, false);
  assert.match(out, /✓ bulk delete/, 'precondition: the test passed');
  assert.match(out, /warning\[TF080\]/);
  // And the run's verdict is untouched: a warning is a report about a run, not a judgement of it.
  assert.match(out, /PASS/);
});

test('a test with no warnings says nothing — the line must not be ambient', () => {
  assert.doesNotMatch(renderCliSummary(baseReport, false), /warning\[/);
  assert.doesNotMatch(renderCliSummary({ ...baseReport, tests: [{ ...healthCheck, warnings: [] }] }, false), /warning\[/);
});

// -------------------------------------------------------------------------------------------
// `M173a` / `M173-01` — the three renderings `LoadMetrics.assertions` has, none of which had a test
// -------------------------------------------------------------------------------------------

/**
 * The field's own documentation names three states and gives each a different meaning:
 *
 *   `n`     — a scenario or combined scope that asserted `n` things.
 *   `0`     — "the whole point of the field, not an edge case": a load generator with a stopwatch.
 *   `null`  — "this scope cannot answer". Endpoint scope only, because an assertion names no
 *             endpoint and attributing one to the nearest preceding request would be a guess
 *             rendered as a number (`D-M89-1`'s distinction).
 *
 * Every fixture in this package omitted the field, so the rendered value was `undefined` — which is
 * neither `null` nor `0`, so the summary printed `assertions: undefined` and the HTML's zero
 * sentence never fired. Nothing noticed, because no test in this package asserted on the text at
 * all. `M146b` shipped the count in order that a reader could tell those runs apart, and until now
 * the count itself was the untested part of it.
 */
const workloadWith = (assertions: number | null): RunReport => ({
  ...baseReport,
  tests: [
    {
      kind: 'workload',
      name: 'checkout burst',
      workload: { shape: 'ramp', model: 'closed', target: 10, overMs: 1000 },
      metrics: {
        iterations: 100,
        failures: 0,
        assertions,
        errorRate: 0,
        durations: { min: 1, max: 9, avg: 4, p50: 4, p90: 8, p95: 8, p99: 9 },
        histogram: [],
        timeline: [],
        successful: { iterations: 100, durations: { min: 1, max: 9, avg: 4, p50: 4, p90: 8, p95: 8, p99: 9 }, histogram: [] },
      } satisfies LoadMetrics,
      thresholds: [],
      ok: true,
      endpoints: [],
    },
  ],
});

test('a workload that asserted things prints the count', () => {
  assert.match(renderCliSummary(workloadWith(24), false), /assertions: 24/);
});

test('a workload that asserted NOTHING prints `assertions: 0`, not nothing and not `undefined`', () => {
  const out = renderCliSummary(workloadWith(0), false);
  assert.match(out, /assertions: 0/);
  // The regression this row is about. `undefined` is what an omitted field rendered as, for as long
  // as the field has existed, in every fixture in this package.
  assert.doesNotMatch(out, /assertions: undefined/);
  // And it is NOT dimmed away or rendered only when non-zero — `M146b`'s comment: "a count that
  // appears only on the bad run is a count nobody learns to read".
  assert.match(out, /iterations: 100.*assertions: 0.*error rate/);
});

test('a scope that cannot answer prints no count at all', () => {
  const out = renderCliSummary(workloadWith(null), false);
  assert.doesNotMatch(out, /assertions:/);
  // The control: the line is still rendered, so the absence above is the count being omitted and
  // not the whole line going missing.
  assert.match(out, /iterations: 100/);
});

test('requests refused and sent again get a line of their own, only when there were any (`M277`, `D1495`)', () => {
  const base = abortedWorkload.tests[0]! as Extract<RunReport['tests'][number], { kind: 'workload' }>;
  const withRequests = (requests: { sent: number; resent: number }): string =>
    renderCliSummary({ ...abortedWorkload, tests: [{ ...base, metrics: { ...base.metrics, requests }, thresholds: [{ label: 'resend rate', op: 'lessThan', target: 0.05, actual: requests.resent / requests.sent, ok: false }] }] }, false);
  const shown = withRequests({ sent: 7, resent: 3 });
  assert.match(shown, /refused, then sent again: 3 of 7 requests \(42\.86%\)/);
  assert.match(shown, /resend rate < 5\.00% \(actual: 42\.86%\)/);
  assert.doesNotMatch(withRequests({ sent: 7, resent: 0 }), /refused, then sent again/);
  assert.doesNotMatch(renderCliSummary(abortedWorkload, false), /refused, then sent again/, 'a report from before the count says nothing');
});
