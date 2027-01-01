// The reuse pass (M6, P#2): similarity detection across a suite -> extraction hints with a
// prepared `action`, params, and call-site preview. See reuse.ts's module doc comment for the v1
// scope this targets (flat, non-binding step sequences within a single test body).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSource, planReuseApply } from '../src/index.js';
import { checkUnknownVariables, isResponseFrame, stepEstablishesResponse, stepReadsResponse } from '../src/checker.js';
import { detectReuse, renderCallSiteReplacement, type SuiteEntry } from '../src/reuse.js';

function entry(path: string, source: string): SuiteEntry {
  const { program, diagnostics } = parseSource(source);
  assert.deepEqual(diagnostics, [], `fixture ${path} must parse cleanly`);
  return { path, source, program };
}

const LOGIN_A = `test "checkout as alice"
  open "/login"
  fill field "Username" with "alice"
  fill field "Password" with "secret1"
  click button "Log In"
  expect button "Sign out" is visible
`;

const LOGIN_B = `test "checkout as bob"
  open "/login"
  fill field "Username" with "bob"
  fill field "Password" with "secret2"
  click button "Log In"
  expect button "Sign out" is visible
`;

test('finds a duplicated 5-step flow across two tests, parameterizing only the differing literals', () => {
  const e = entry('tests/checkout.tflw', LOGIN_A + '\n' + LOGIN_B);
  const hints = detectReuse([e]);

  assert.equal(hints.length, 1);
  const hint = hints[0]!;
  assert.equal(hint.id, 'RF001');
  assert.equal(hint.length, 5);
  assert.equal(hint.occurrences.length, 2);
  assert.deepEqual([...hint.params].sort(), ['password', 'username']);
  // M27 (PLAN_LOG.md): "log" is now a real statement keyword, so the generic collision guard
  // (reuse.ts:615-634, already covering "open"/"close"-prefixed names) prefixes the generated
  // name with "the" — working as designed, not a regression.
  assert.equal(hint.actionFile, 'shared/the-log-in.tflw');
  assert.equal(hint.actionName, 'the log in');

  // occurrence order follows source order; args follow param order (`username` then `password`,
  // matching the fixture's own field order).
  assert.deepEqual(hint.occurrences[0]!.args, ['"alice"', '"secret1"']);
  assert.deepEqual(hint.occurrences[1]!.args, ['"bob"', '"secret2"']);
  assert.equal(hint.occurrences[0]!.testName, 'checkout as alice');
  assert.equal(hint.occurrences[1]!.testName, 'checkout as bob');

  // the extracted action keeps every identical literal verbatim and only replaces the two that
  // actually vary — with the interpolation matching the deduped param names above.
  assert.match(hint.actionSource, /^action the log in\(username, password\)$/m);
  assert.match(hint.actionSource, /open "\/login"/);
  assert.match(hint.actionSource, /fill field "Username" with \{username\}/);
  assert.match(hint.actionSource, /fill field "Password" with \{password\}/);
  assert.match(hint.actionSource, /click button "Log In"/);
  assert.match(hint.actionSource, /expect button "Sign out" is visible/);

  assert.match(hint.diffPreview, /reuse\[RF001\]: 2 occurrences of a similar 5-step sequence/);
  assert.match(hint.diffPreview, /tests\/checkout\.tflw:2 \(test "checkout as alice"\)/);
  assert.match(hint.diffPreview, /call site: the log in\("alice", "secret1"\)/);
  assert.match(hint.diffPreview, /apply: tflw refactor apply RF001/);
});

test('a below-threshold shared prefix (fewer than 3 steps) is not flagged', () => {
  // The third step's locator text genuinely differs ("Confirm" vs. "Cancel") — a structural
  // difference (locator names are never parameterized, D6/D7 exactness), not just a literal one —
  // so only the leading 2-step run ("open", "click Go") can match, and 2 < MIN_LEN.
  const a = `test "a"\n  open "/x"\n  click button "Go"\n  click button "Confirm"\n`;
  const b = `test "b"\n  open "/x"\n  click button "Go"\n  click button "Cancel"\n`;
  const hints = detectReuse([entry('t.tflw', a + '\n' + b)]);
  assert.deepEqual(hints, []);
});

test('a step that opens a block breaks a window in two — only the eligible sides can match', () => {
  const a = `test "a"
  open "/x"
  click button "Start"
  hover button "Start"
  within css "#a"
    click button "Inner"
  click button "Finish"
  hover button "Finish"
  scroll to button "Finish"
`;
  const b = `test "b"
  open "/x"
  click button "Start"
  hover button "Start"
  within css "#a"
    click button "Inner"
  click button "Finish"
  hover button "Finish"
  scroll to button "Finish"
`;
  const hints = detectReuse([entry('t.tflw', a + '\n' + b)]);
  assert.equal(hints.length, 2);
  const lengths = hints.map((h) => h.length).sort();
  assert.deepEqual(lengths, [3, 3]);
});

test('the same 3-step block repeated twice inside one test is detected (self-duplication)', () => {
  const src = `test "double click flow"
  click button "Retry"
  hover button "Retry"
  scroll to button "Retry"
  click button "Retry"
  hover button "Retry"
  scroll to button "Retry"
`;
  const hints = detectReuse([entry('t.tflw', src)]);
  assert.equal(hints.length, 1);
  assert.equal(hints[0]!.length, 3);
  assert.equal(hints[0]!.occurrences.length, 2);
  assert.equal(hints[0]!.occurrences[0]!.path, 't.tflw');
});

test('a proposed action name never collides with a statement keyword (M7 acceptance regression)', () => {
  // No `ClickStmt`/`ApiStep` in this window, so `proposeActionName` falls through to the
  // `OpenStmt` path — which, before this fix, literally prefixed the name with the word "open"
  // (`words('open ' + lastPathSegment(...))`). The generated call site was then `open products()`,
  // a real string a real user would see — and since the parser's statement dispatcher routes
  // unconditionally on a leading `open` token to `parseOpenStep()` (expects a string-literal path
  // next), that bare `CallStmt` failed to parse with "expected a path to open" (TF010). Found via
  // M7 acceptance running `tflw refactor apply` against a real extraction in testFlow-tests'
  // webv2-storefront.tflw whose only distinguishing step was an `OpenStmt`.
  // `OpenStmt.path` is a strictly-typed field (never parameterized — module doc above), so both
  // occurrences must open the exact same path; the differing `fill` value is what makes this a
  // genuine (non-trivial) duplicate instead of two byte-identical tests.
  const a = `test "a"\n  open "/products/widget"\n  fill field "Quantity" with "1"\n  expect button "Log out" is visible\n`;
  const b = `test "b"\n  open "/products/widget"\n  fill field "Quantity" with "2"\n  expect button "Log out" is visible\n`;
  const hints = detectReuse([entry('t.tflw', a + '\n' + b)]);
  assert.equal(hints.length, 1);
  const hint = hints[0]!;
  assert.notEqual(hint.actionName.split(' ')[0], 'open');
  // The generated action source itself must round-trip through the parser cleanly — the real bug
  // was invisible from `actionName` alone (a plain string) until actually re-parsed.
  const { diagnostics } = parseSource(hint.actionSource);
  assert.deepEqual(diagnostics, [], `generated action source must parse cleanly:\n${hint.actionSource}`);
  const replacement = renderCallSiteReplacement(hint.actionName, hint.occurrences[0]!, a);
  const { diagnostics: callDiagnostics } = parseSource(`test "x"\n${replacement.text}`);
  assert.deepEqual(callDiagnostics, [], `generated call site must parse cleanly: ${replacement.text}`);
});

test('a window step referencing a variable only bound in the caller (outside the window) is never matched (M7 acceptance regression)', () => {
  // Both tests' `open` step is byte-identical text — `"/products/{bulk100Id}"` — so naive
  // structural matching would cluster them just like the keyword-collision test above. But
  // `bulk100Id` is bound by each test's own preceding `capture`, *outside* the candidate window
  // (the two tests ask different addresses, so no window holds the capture) — the variable doesn't exist inside
  // an extracted action's own scope, so a real `tflw refactor apply` against this exact shape
  // (testFlow-tests' webv2-storefront.tflw, M7 acceptance) produced an action whose first `open`
  // step failed with "unknown variable bulk100Id" the moment it actually ran. The step must be
  // excluded from matching entirely, not just from parameterization.
  const a = `test "a"\n  api GET /products\n  capture body.id as bulk100Id\n  open "/products/{bulk100Id}"\n  fill field "Quantity" with "1"\n  expect button "Log out" is visible\n`;
  const b = `test "b"\n  api GET /other\n  capture body.id as bulk100Id\n  open "/products/{bulk100Id}"\n  fill field "Quantity" with "2"\n  expect button "Log out" is visible\n`;
  const hints = detectReuse([entry('t.tflw', a + '\n' + b)]);
  assert.deepEqual(hints, []);
});

// B5-01 (S1) — the test above states a general rule ("a window step referencing a variable only
// bound in the caller") but its fixture exercises one channel: a raw string field. A `{ref}` can
// reach a step four other ways, and every one of them used to cluster happily and propose an
// action that failed `tflw check` the moment it was written. The suite in each case checks clean
// before the refactor, which is the whole defect: `tflw refactor apply` turned a compiling suite
// into a non-compiling one, with no dry-run, no backup and no undo.
const CALLER_BOUND_CHANNELS: readonly (readonly [string, string])[] = [
  [
    'an Interp node in a Value position (carries no braces in the shape)',
    `test "note alpha"\n  api GET /seed\n  capture body.id as orderId\n  api POST /notes body { order: {orderId}, text: "alpha" }\n  expect status equals 200\n  api GET /notes\n\ntest "note beta"\n  api GET /other\n  capture body.id as orderId\n  api POST /notes body { order: {orderId}, text: "beta" }\n  expect status equals 200\n  api GET /notes\n`,
  ],
  [
    'a StringLit hole, identical in every occurrence so it stays inlined rather than becoming a param',
    `test "note alpha"\n  api GET /seed\n  capture body.id as orderId\n  api POST /notes body { note: "for order {orderId}", text: "alpha" }\n  expect status equals 200\n  api GET /notes\n\ntest "note beta"\n  api GET /other\n  capture body.id as orderId\n  api POST /notes body { note: "for order {orderId}", text: "beta" }\n  expect status equals 200\n  api GET /notes\n`,
  ],
  [
    'a bare VarRef identifier',
    `test "note alpha"\n  api GET /seed\n  capture body.id as orderId\n  api POST /notes body { order: orderId, text: "alpha" }\n  expect status equals 200\n  api GET /notes\n\ntest "note beta"\n  api GET /other\n  capture body.id as orderId\n  api POST /notes body { order: orderId, text: "beta" }\n  expect status equals 200\n  api GET /notes\n`,
  ],
  [
    'an inline `with each` column, bound by the caller test rather than by a step at all',
    `with each\n  | who     |\n  | "alice" |\n  | "bob"   |\ntest "note alpha {who}"\n  api GET /seed\n  api POST /notes body { text: "alpha", who: {who} }\n  expect status equals 200\n  api GET /notes\n\nwith each\n  | who     |\n  | "carol" |\n  | "dave"  |\ntest "note beta {who}"\n  api GET /seed\n  api POST /notes body { text: "beta", who: {who} }\n  expect status equals 200\n  api GET /notes\n`,
  ],
];

for (const [channel, source] of CALLER_BOUND_CHANNELS) {
  test(`a window step referencing a caller-bound variable via ${channel} is never matched (B5-01)`, () => {
    const e = entry('t.tflw', source);
    assert.deepEqual(checkUnknownVariables(e.program), [], 'the fixture suite must check clean before any refactor');
    assert.deepEqual(detectReuse([e]), []);
  });
}

// The systemic half of the B5-01 fix. Stating the four channels above as four fixtures is exactly
// what the original M7 test did for its one channel, and it is why the other four survived: a test
// per instance only ever covers the instances someone thought of. This states the property itself —
// whatever `detectReuse` proposes, applying it must leave a suite that still checks — over every
// fixture in this file, so a fifth channel added to the grammar later fails here without anyone
// having to remember to enumerate it.
test('no proposed extraction is ever one that `tflw check` would reject (B5-01, the property)', () => {
  const corpus = [
    LOGIN_A + '\n' + LOGIN_B,
    ...CALLER_BOUND_CHANNELS.map(([, src]) => src),
    // differing interpolated strings: the reference *is* rescuable here, so this one legitimately
    // yields a hint — the corpus deliberately contains both outcomes.
    `test "note alpha"\n  api GET /seed\n  capture body.id as orderId\n  api POST /notes body { note: "for order {orderId}" }\n  expect status equals 200\n  api GET /notes\n\ntest "note beta"\n  api GET /seed\n  capture body.id as otherId\n  api POST /notes body { note: "for other {otherId}" }\n  expect status equals 200\n  api GET /notes\n`,
  ];

  for (const source of corpus) {
    const e = entry('t.tflw', source);
    for (const hint of detectReuse([e])) {
      const parsed = parseSource(hint.actionSource);
      assert.deepEqual(parsed.diagnostics, [], `${hint.id} must parse:\n${hint.actionSource}`);
      assert.deepEqual(
        checkUnknownVariables(parsed.program),
        [],
        `${hint.id}'s action references something its own scope never binds:\n${hint.actionSource}`,
      );
    }
  }
});

test('a caller-bound reference inside a literal that *differs* across occurrences still becomes a real param', () => {
  // The guard against over-correcting B5-01 into "any step mentioning a variable is ineligible".
  // These two strings differ, so the literal is parameterized and each call site passes its own
  // text — evaluated in the caller's scope, where the variable does exist. The extraction is sound
  // and must still be offered.
  const src = `test "note alpha"\n  api GET /seed\n  capture body.id as orderId\n  api POST /notes body { note: "for order {orderId}" }\n  expect status equals 200\n  api GET /notes\n\ntest "note beta"\n  api GET /seed\n  capture body.id as otherId\n  api POST /notes body { note: "for other {otherId}" }\n  expect status equals 200\n  api GET /notes\n`;
  const hints = detectReuse([entry('t.tflw', src)]);

  assert.equal(hints.length, 1);
  assert.equal(hints[0]!.params.length, 1);
  assert.deepEqual(hints[0]!.occurrences[0]!.args, ['"for order {orderId}"']);
  assert.deepEqual(hints[0]!.occurrences[1]!.args, ['"for other {otherId}"']);
});

test('three or more occurrences of the same sequence cluster into a single hint', () => {
  const mk = (n: number) => `test "user ${n}"\n  open "/login"\n  fill field "Username" with "user${n}"\n  click button "Log In"\n`;
  const src = [mk(1), mk(2), mk(3)].join('\n');
  const hints = detectReuse([entry('t.tflw', src)]);
  assert.equal(hints.length, 1);
  assert.equal(hints[0]!.occurrences.length, 3);
  assert.deepEqual(hints[0]!.params, ['username']);
});

test('structurally different sequences (different button text) never cluster together', () => {
  const a = `test "a"\n  open "/x"\n  click button "Save"\n  hover button "Save"\n`;
  const b = `test "b"\n  open "/x"\n  click button "Delete"\n  hover button "Delete"\n`;
  const hints = detectReuse([entry('t.tflw', a + '\n' + b)]);
  assert.deepEqual(hints, []);
});

test('a locator name (StringLit-strict field) is never parameterized, only genuine Value-typed slots are', () => {
  // Same locator ("Save") in both, but the click *kind* differs (single vs double) — this is a
  // purely structural difference the pass must never paper over by "parameterizing" a step kind.
  const a = `test "a"\n  open "/x"\n  click button "Save"\n  hover button "Save"\n  scroll to button "Save"\n`;
  const b = `test "b"\n  open "/x"\n  double click button "Save"\n  hover button "Save"\n  scroll to button "Save"\n`;
  const hints = detectReuse([entry('t.tflw', a + '\n' + b)]);
  // only the trailing 2-step (hover, scroll) shape matches — below MIN_LEN, so nothing is flagged.
  assert.deepEqual(hints, []);
});

test('renderCallSiteReplacement preserves original indentation and produces a well-formed call line', () => {
  const combined = entry('t.tflw', LOGIN_A + '\n' + LOGIN_B);
  const hints = detectReuse([combined]);
  assert.equal(hints.length, 1);
  const hint = hints[0]!;
  const occ = hint.occurrences[0]!;
  const replacement = renderCallSiteReplacement(hint.actionName, occ, combined.source);
  assert.equal(combined.source.slice(replacement.start, replacement.end).startsWith('  open "/login"'), true);
  // M27 (PLAN_LOG.md): "the" prefix, same collision guard as above.
  assert.equal(replacement.text, `  the log in("alice", "secret1")\n`);
});

// ---- `B5-02` half 2 (M97c, D143): a proposed name the suite is already using ------------------
//
// `nextFreeName` kept two *hints* in one scan from proposing the same name and had nothing to say
// about a name the suite already declared. Measured on the built CLI: a duplicated `api POST
// /orders` sequence in a file that imported an `action post orders` proposed `action post orders`,
// `tflw refactor apply` accepted it at exit 0, and `tflw check` then rejected the result with the
// `TF035` M97b had just widened to cover exactly that imported case.

const DUP_ORDERS = `test "one"
  api POST /orders body { name: "a" }
  expect status equals 201
  api GET /orders
  expect status equals 200

test "two"
  api POST /orders body { name: "a" }
  expect status equals 201
  api GET /orders
  expect status equals 200
`;

test('a proposed action name never collides with one the suite already declares (B5-02 half 2)', () => {
  const existing = entry('tests/actions.tflw', `action post orders()\n  api GET /health\n  expect status equals 200\n`);
  const dup = entry('tests/dup.tflw', DUP_ORDERS);

  // Control: without the declaring file in the scan, the pass proposes the bare name — so this
  // test fails against unseeded `usedNames` rather than passing for an unrelated reason.
  const alone = detectReuse([dup]);
  assert.equal(alone.length, 1);
  assert.equal(alone[0]!.actionName, 'post orders');

  const together = detectReuse([existing, dup]);
  assert.equal(together.length, 1);
  assert.equal(together[0]!.actionName, 'post orders v2');
  assert.equal(together[0]!.actionFile, 'shared/post-orders-v2.tflw');
});

test('a deduped action name is one tflw can actually parse (the bug half 2 surfaced)', () => {
  // `nextFreeName`'s suffix convention is `base 2`, and `action post orders 2()` does not parse:
  // an action name is a run of words, `2` is a number token, and the parser stops with `TF010`.
  // `actionIsSelfContained` parses the action a hint would write and drops the hint when it fails,
  // so *every* renamed proposal was being silently swallowed — reachable since M6 whenever two
  // hints in one scan proposed one name, and invisible because a dropped hint looks exactly like a
  // sequence that was not duplicated. Seeding made it the common case instead of the rare one.
  const hints = detectReuse([entry('tests/actions.tflw', `action post orders()\n  api GET /health\n  expect status equals 200\n`), entry('tests/dup.tflw', DUP_ORDERS)]);
  assert.equal(hints.length, 1, 'the hint must survive renaming — if it is dropped, the rendered action did not parse');

  const written = parseSource(hints[0]!.actionSource);
  assert.deepEqual(
    written.diagnostics.map((d) => `${d.code}: ${d.message}`),
    [],
    'the `action …` this hint would write into shared/ must parse',
  );
  assert.deepEqual(
    written.program.actions.map((a) => a.name),
    ['post orders v2'],
  );

  // Control: the old convention, asserted to be the thing that was broken. If a future change makes
  // `action post orders 2()` parse, this fails and the `v` suffix can be reconsidered on purpose
  // rather than left as folklore.
  const numbered = parseSource(`action post orders 2()\n  api GET /health\n  expect status equals 200\n`);
  assert.ok(
    numbered.diagnostics.some((d) => d.severity === 'error'),
    'a numeric suffix in an action name is expected to be a parse error — that is why `nextFreeActionName` exists',
  );
});

// `M196` (D1018, `M195-01`): a window is offered only if it is a response frame on its own. The
// action `refactor apply` renders from a window runs in its own frame (`call` opens one and a
// response never crosses it), so three `expect`s that read the response of an `api` step *outside*
// the window are an action the checker refuses with `TF039` and the runtime could never satisfy.
// Measured over the sibling's suite before this: twenty hints offered, twelve refused, every one of
// the twelve opening on a step that read the previous `api`'s response.

const CONFLICT_TAIL = `  expect status equals 409
  expect body.title equals "Conflict"
  expect body.detail contains "referenced"
`;

test('M196 — a window that reads a response before any api step inside it is not offered', () => {
  const src = `test "delete a referenced product"\n  api DELETE /products/1\n${CONFLICT_TAIL}\ntest "checkout over stock"\n  api POST /checkout body { qty: 99 }\n${CONFLICT_TAIL}`;
  const hints = detectReuse([entry('t.tflw', src)]);
  assert.deepEqual(hints, [], `the shared 409 tail follows two different api steps — no frame contains it:\n${JSON.stringify(hints, null, 2)}`);
});

test('M196 — the same steps with their api step inside the window are one hint', () => {
  const src = `test "delete a referenced product"\n  api DELETE /products body { id: "p1" }\n${CONFLICT_TAIL}\ntest "delete another referenced product"\n  api DELETE /products body { id: "p2" }\n${CONFLICT_TAIL}`;
  const hints = detectReuse([entry('t.tflw', src)]);
  assert.equal(hints.length, 1, JSON.stringify(hints, null, 2));
  assert.equal(hints[0]!.occurrences.length, 2);
  assert.match(hints[0]!.actionSource, /^action delete products\(\w+\)\n  api DELETE \/products body \{ id: \{\w+\} \}\n  expect status equals 409\n/);
});

test('M196 — CONTROL: a window opening on an expect that reads no response is still offered', () => {
  // UI locator subjects are routed away from the response path (`readsResponse`'s complement), so a
  // window that opens on one is a legitimate frame with no `api` anywhere. This is what D1018's
  // "ask the checker's walk" buys over a "must open on `api`" rule in `reuse.ts`, which would
  // refuse this window and every browser-only extraction with it.
  // The two tests reach the tail by different steps (a click, a key press), so the tail is the
  // whole window and its first step is the `expect`.
  const tail = `  expect button "Sign out" is visible\n  click button "Cart"\n  expect text "Your cart" is visible\n`;
  const src = `test "alice"\n  click button "Log In"\n${tail}\ntest "bob"\n  press "Enter"\n${tail}`;
  const hints = detectReuse([entry('t.tflw', src)]);
  assert.equal(hints.length, 1, JSON.stringify(hints, null, 2));
  assert.ok(hints[0]!.actionSource.includes('expect button "Sign out" is visible'), hints[0]!.actionSource);
});

// D1022 — the frame's other end. A window that establishes a response is not offered when the
// caller reads that response after the window: after extraction the caller's `capture` would read
// whatever response it had before the `call`. `check` is clean over the result (the caller's frame
// is established by an earlier `api`), which is why the sibling's fixpoint phase found it as ten
// failing tests and not as a diagnostic (`M196-02`).

const PROFILE = `  api GET /auth/profile\n  expect status equals 200\n  expect body.role equals "user"\n`;

test('M196 — a window whose response the caller reads after it is not offered', () => {
  const src = `test "agent"\n  api POST /auth/register\n  capture body.accessToken as agentToken\n${PROFILE}  capture body.id as agentId\n\ntest "alice"\n  api POST /auth/register\n  capture body.accessToken as aliceToken\n${PROFILE}  capture body.id as aliceId\n`;
  const hints = detectReuse([entry('t.tflw', src)]);
  assert.deepEqual(hints, [], `the capture after the window reads the profile response:\n${JSON.stringify(hints, null, 2)}`);
});

test('M196 — CONTROL: the same window followed by another api step is offered', () => {
  const src = `test "agent"\n  api POST /auth/register\n  capture body.accessToken as agentToken\n${PROFILE}  api GET /health\n  capture body.status as s1\n\ntest "alice"\n  api POST /auth/register\n  capture body.accessToken as aliceToken\n${PROFILE}  api GET /health\n  capture body.status as s2\n`;
  const hints = detectReuse([entry('t.tflw', src)]);
  assert.equal(hints.length, 1, JSON.stringify(hints, null, 2));
  assert.ok(hints[0]!.actionSource.startsWith('action get profile()\n  api GET /auth/profile\n'), hints[0]!.actionSource);
});

test('M196 — CONTROL: a window that establishes nothing is offered whatever the caller reads after it', () => {
  // Three UI steps between an `api` and its `capture`: the window leaves the caller's response
  // exactly as it found it, so the capture after it is unaffected by the extraction.
  const ui = `  click button "Refresh"\n  expect text "Updated" is visible\n  click button "Close"\n`;
  const src = `test "one"\n  api GET /orders/1\n${ui}  capture body.id as a\n\ntest "two"\n  api GET /orders/2\n${ui}  capture body.id as b\n`;
  const hints = detectReuse([entry('t.tflw', src)]);
  assert.equal(hints.length, 1, JSON.stringify(hints, null, 2));
});

test('M196 — CONTROL: the two predicates agree with the walk TF039 runs (one definition, D1018/D1022)', () => {
  // Every step shape the fixtures above use, and the negative ones: if `stepReadsResponse` says a
  // step reads, the walk must flag it alone in a frame; if `stepEstablishesResponse` says a step
  // establishes, the walk must be silent about an `expect status` after it.
  const stepsOf = (body: string) => parseSource(`test "t"\n${body}`).program.tests[0]!.body;
  const cases: [string, boolean, boolean][] = [
    ['  api GET /x\n', true, false],
    ['  wait until api GET /x\n    expect status equals 200\n', true, false],
    ['  expect status equals 200\n', false, true],
    ['  expect body.role equals "user"\n', false, true],
    ['  capture body.id as x\n', false, true],
    ['  expect text "Updated" is visible\n', false, false],
    ['  click button "Close"\n', false, false],
  ];
  for (const [body, establishes, reads] of cases) {
    const [step] = stepsOf(body);
    assert.ok(step, body);
    assert.equal(stepEstablishesResponse(step), establishes, `establishes: ${body}`);
    assert.equal(stepReadsResponse(step), reads, `reads: ${body}`);
    assert.equal(isResponseFrame([step]), !reads, `alone in a frame: ${body}`);
    if (establishes) assert.equal(isResponseFrame([step, ...stepsOf('  expect status equals 200\n')]), true, `establishes for the walk: ${body}`);
  }
});

// `M247-03` (`G6`): a window that names an imported `element` is extracted with the `import` that
// declares it — the sibling's `refactor-check` found `refactor apply` refusing its own proposal
// with `TF089` because the lifted file named `virtualRow` and imported nothing.
const ELEMENT_FLOW = (who: string) => `import "../shared/parts.tflw"

test "browse as ${who}"
  open "/catalog"
  fill field "Filter" with "${who}"
  click badge
  expect badge is visible
  expect text "Added" is visible
`;

test('`M247-03`: an extracted window that names an imported element imports the file that declares it', () => {
  const parts = entry('tests/shared/parts.tflw', 'element badge = css ".badge"\n');
  const hints = detectReuse([parts, entry('tests/ui/a.tflw', ELEMENT_FLOW('ada')), entry('tests/ui/b.tflw', ELEMENT_FLOW('bob'))]);
  assert.equal(hints.length, 1);
  const [hint] = hints;
  assert.match(hint!.actionSource, /^import "\.\.\/tests\/shared\/parts\.tflw"\n\naction /);
  assert.match(hint!.actionSource, /click badge/);
  // The control: the same flow with no element in it extracts with no import at all.
  const plain = (who: string) => ELEMENT_FLOW(who).replace(/badge/g, 'button "Add"').replace(/^import [^\n]*\n\n/, '');
  const [bare] = detectReuse([entry('tests/ui/a.tflw', plain('ada')), entry('tests/ui/b.tflw', plain('bob'))]);
  assert.ok(bare, 'the element-free flow is offered too');
  assert.doesNotMatch(bare!.actionSource, /^import /m);
});

test('`M247-03`: a window whose element is a test file\'s own declaration, or means two selectors, is not offered', () => {
  const local = (who: string) => `element badge = css ".badge"\n\n${ELEMENT_FLOW(who).replace(/^import [^\n]*\n\n/, '')}`;
  assert.equal(detectReuse([entry('tests/ui/a.tflw', local('ada')), entry('tests/ui/b.tflw', local('bob'))]).length, 0, 'a test file\'s own element cannot be imported by an action');

  const one = entry('tests/shared/parts.tflw', 'element badge = css ".badge"\n');
  const other = entry('tests/other/parts.tflw', 'element badge = css ".other-badge"\n');
  const b = entry('tests/ui/b.tflw', ELEMENT_FLOW('bob').replace('../shared/parts.tflw', '../other/parts.tflw'));
  assert.equal(detectReuse([one, other, entry('tests/ui/a.tflw', ELEMENT_FLOW('ada')), b]).length, 0, 'two declarations of one name are two sequences');
});

// ── `M282`: steps that keep a value ─────────────────────────────────────────────────────────────

const BASKETS = `test "a basket for Sam"
  api POST /baskets body { name: "Sam", lines: 1 }
  expect status equals 201
  capture body.id as basketId
  api GET /baskets/{basketId}
  expect status equals 200

test "a basket for Ada"
  api POST /baskets body { name: "Ada", lines: 1 }
  expect status equals 201
  capture body.id as basketId
  log "nothing reads it here"
`;

/** Applies hint `id` in memory, and gives back every file as the project would have it. */
function applied(entries: readonly SuiteEntry[], id: string): Map<string, string> {
  const r = planReuseApply(entries, id, () => null);
  assert.ok(r.ok, JSON.stringify(r));
  return new Map([...entries.map((e) => [e.path, e.source] as const), ...r.plan.files]);
}
/** No file of it has a variable nothing binds. */
function allBound(files: ReadonlyMap<string, string>): void {
  for (const [path, text] of files) {
    const parsed = parseSource(text);
    assert.deepEqual(parsed.diagnostics, [], `${path} must parse:\n${text}`);
    assert.deepEqual(checkUnknownVariables(parsed.program), [], `${path}:\n${text}`);
  }
}

test('steps that keep a value give it back, and only the test that reads it keeps it', () => {
  const entries = [entry('tests/b.tflw', BASKETS)];
  const [hint, ...more] = detectReuse(entries);
  assert.equal(more.length, 0);
  assert.equal(hint!.gives, 'basketId');
  assert.deepEqual(hint!.occurrences.map((o) => o.keeps), ['basketId', null]);
  assert.match(hint!.actionSource, /capture body\.id as basketId\n  give basketId\n$/);
  assert.match(hint!.diffPreview, / in shared\/post-baskets\.tflw \(gives basketId\)\n  = call site: let basketId = post baskets\("Sam"\)\n  = call site: post baskets\("Ada"\)/);
  const files = applied(entries, hint!.id);
  assert.match(files.get('tests/b.tflw')!, /  let basketId = post baskets\("Sam"\)\n  api GET \/baskets\/\{basketId\}/);
  allBound(files);
});

test('two values read later are more than an action can give back, so the steps are not offered', () => {
  const t = (n: string): string => `test "${n}"\n  api POST /a\n  capture body.id as id\n  capture body.ref as ref\n  api GET /${n}/{id}\n  log "${n} {ref}"\n`;
  assert.deepEqual(detectReuse([entry('t.tflw', t('one') + '\n' + t('two'))]), []);
  // CONTROL: one of them read later, and they are.
  const u = (n: string): string => `test "${n}"\n  api POST /a\n  capture body.id as id\n  capture body.ref as ref\n  log "${n} {ref}"\n`;
  assert.deepEqual(detectReuse([entry('t.tflw', u('one') + '\n' + u('two'))]).map((h) => h.gives), ['ref']);
});

test('a value the steps after each test read is kept, and a name bound again before it is read is not', () => {
  const t = (n: string, rest = ''): string => `test "${n}"\n  api POST /a\n  expect status equals 201\n  capture body.id as id\n${rest}`;
  const after = `after\n  api DELETE /a/{id}\n\n`;
  const entries = [entry('t.tflw', after + t('one') + '\n' + t('two'))];
  const [hint] = detectReuse(entries);
  assert.deepEqual(hint!.occurrences.map((o) => o.keeps), ['id', 'id']);
  allBound(applied(entries, hint!.id));
  const again = detectReuse([entry('t.tflw', t('one', '  let id = 5\n  log "{id} one"\n') + '\n' + t('two', '  log "two"\n'))]);
  assert.deepEqual(again.map((h) => h.gives), [null]);
});

test('what differs between the tests is never an argument when it reads a value the steps make', () => {
  const t = (n: string): string => `test "${n}"\n  api POST /a\n  expect status equals 201\n  capture body.id as id\n  api PUT /b body { note: "${n} {id}" }\n  expect status equals 200\n`;
  const entries = [entry('t.tflw', t('one') + '\n' + t('two'))];
  const hints = detectReuse(entries);
  assert.ok(hints.every((h) => h.occurrences.every((o) => o.args.every((a) => !a.includes('{id}')))), JSON.stringify(hints.map((h) => h.occurrences)));
  for (const h of hints) allBound(applied(entries, h.id));
});

test('a parameter is never called what the steps themselves keep', () => {
  const t = (n: string, v: number): string => `test "${n}"\n  let id = ${v}\n  api GET /a/{id}\n  expect status equals 200\n`;
  const [hint] = detectReuse([entry('t.tflw', t('one', 1) + '\n' + t('two', 2))]);
  assert.match(hint!.actionSource, /^action get a\(id2\)\n  let id = \{id2\}$/m);
});

test('lines of `let` alone are names, not steps worth sharing', () => {
  const t = (n: string): string => `test "${n}"\n  let a = 1\n  let b = 2\n  let c = 3\n  log "${n}"\n`;
  assert.deepEqual(detectReuse([entry('t.tflw', t('one') + '\n' + t('two'))]), []);
});

test('steps that call shared steps import them, and a call to the test file\'s own is not offered', () => {
  const shared = entry('shared/orders.tflw', `action place order(n)\n  api POST /orders body { n: {n} }\n  capture body.id as id\n  give id\n`);
  const t = (n: string, k: number): string => `test "${n}"\n  let id = place order(${k})\n  api GET /orders/{id}\n  expect status equals 200\n`;
  const entries = [shared, entry('tests/t.tflw', `import "../shared/orders.tflw"\n\n${t('one', 1)}\n${t('two', 2)}`)];
  const [hint] = detectReuse(entries);
  assert.match(hint!.actionSource, /^import "\.\/orders\.tflw"\n\naction /);
  allBound(applied(entries, hint!.id));
  const own = entry('tests/t.tflw', `action place order(n)\n  api POST /orders body { n: {n} }\n  capture body.id as id\n  give id\n\n${t('one', 1)}\n${t('two', 2)}`);
  assert.deepEqual(detectReuse([own]), []);
  // The steps before such a call can still be shared, without it.
  const call = (n: string): string => `test "${n}"\n  api GET /a\n  expect status equals 200\n  api GET /b\n  mine()\n`;
  const some = detectReuse([entry('t.tflw', `action mine()\n  log "x"\n\n${call('one')}\n${call('two')}`)]);
  assert.deepEqual(some.map((h) => h.length), [3]);
});

test('the line after the steps stays, whatever the last of them has under it', () => {
  const ends = ['  api POST /b\n    header "X" is "1"\n', '  api POST /b body {\n    x: 1\n  }\n'];
  for (const last of ends) {
    for (const next of ['  log "NAME"\n', '\n  # about it\n  log "NAME"\n', '']) {
      const t = (name: string): string => `test "${name}"\n  api GET /a\n  expect status equals 200\n${last}${next.replace('NAME', name)}`;
      const r = planReuseApply([entry('a.tflw', `${t('one')}\n# about two\n${t('two')}`)], 'RF001', () => null);
      assert.ok(r.ok);
      const call = (name: string): string => `test "${name}"\n  get a()\n${next.replace('NAME', name)}`;
      assert.equal(r.plan.files.get('a.tflw'), `import "./shared/get-a.tflw"\n${call('one')}\n# about two\n${call('two')}`);
      assert.equal(r.plan.files.get('shared/get-a.tflw'), `action get a()\n  api GET /a\n  expect status equals 200\n${last}`);
    }
  }
});
