// Evaluate the closed matcher set (P#13) against a resolved subject value. M1 covers the API
// matchers; the UI-only matchers (has value, is visible/…) throw "not supported on an API
// subject" until the browser half (M3). API expects evaluate once and fail fast (P#15).

import type { Matcher } from '@tflw/lang';
import { dateOffsetMs, describe, evalValue, RuntimeError, stringify, type EvalCtx } from './eval.js';

export interface MatchOutcome {
  readonly ok: boolean;
  readonly message: string;
  /** `M247-02` (`G4`): a scan whose every rule stood down on this response — `D285`'s *no power to
   *  fail*. Set only by the three scan outcomes; a `crawl` reads it to judge `D285` over its surface
   *  rather than per route. */
  readonly standsDown?: true;
}

/** Bounds every failure message's "expected"/"got" text (TFLW-GAPS.md gap #8): a bare untruncated
 * `JSON.stringify` on a large response body used to dump the whole thing — one 11,248-char line
 * for a 61-item order — into the CLI and report.html alike. A sane fixed default (no new config
 * surface, matching P#13's closed-feature-set philosophy) keeps every failure message readable;
 * the full response body remains inspectable via the step's own request/response capture in
 * report.html regardless of this cap. */
const MAX_DIFF_CHARS = 2000;

export function truncate(s: string, max: number = MAX_DIFF_CHARS): string {
  if (s.length <= max) return s;
  return `${s.slice(0, max)}… (truncated, showing ${max} of ${s.length} chars — see report.html for the full response body)`;
}

export function evalMatcher(subjectLabel: string, actual: unknown, matcher: Matcher, ctx: EvalCtx): MatchOutcome {
  const raw = rawMatch(actual, matcher, ctx);
  const not = matcher.negated ? 'not ' : '';
  // `M277` (`D1493`) — `undefined` is a field, header or cookie the response did not carry, never a
  // value it did (JSON `null` is one, and is compared as one). Nothing was read, so nothing can be
  // said about it: `expect body.typo not equals "x"` used to pass on the misspelling, and `matches`
  // tested its pattern against the literal text "undefined". Asked after `rawMatch`, so a matcher
  // that already refuses a missing subject keeps its own message.
  if (actual === undefined) {
    return { ok: false, message: `expected ${subjectLabel} ${not}${raw.phrase}${raw.expected ? ' ' + truncate(raw.expected) : ''}, but there is no ${subjectLabel} to compare — it is missing` };
  }
  const ok = matcher.negated ? !raw.ok : raw.ok;
  const expectation = `${subjectLabel} ${not}${raw.phrase}${raw.expected ? ' ' + truncate(raw.expected) : ''}`;
  const message = ok ? expectation : `expected ${expectation}, but got ${truncate(raw.gotOverride ?? repr(actual))}`;
  return { ok, message };
}

interface RawMatch {
  readonly ok: boolean;
  readonly phrase: string;
  readonly expected: string;
  /** Set only for a genuine (non-negated) `matches subset` mismatch: replaces the whole-actual
   * dump with just the mismatched/missing keys, since the matcher already knows which literal
   * keys it checked (gap #8's "subset-aware diff"). Left unset everywhere else, including a
   * negated subset match that unexpectedly succeeded — there the whole actual object (truncated
   * like any other matcher) is the right thing to show. */
  readonly gotOverride?: string;
}

function rawMatch(actual: unknown, matcher: Matcher, ctx: EvalCtx): RawMatch {
  switch (matcher.name) {
    case 'equals': {
      const expected = evalValue(matcher.value!, ctx);
      return { ok: deepEqual(actual, expected), phrase: 'to equal', expected: repr(expected) };
    }
    case 'contains': {
      const expected = evalValue(matcher.value!, ctx);
      return { ok: contains(actual, expected), phrase: 'to contain', expected: repr(expected) };
    }
    case 'matches': {
      const expected = String(evalValue(matcher.value!, ctx));
      let ok = false;
      try {
        // `stringify`, not `String` (`M161-01`'s sibling, `D812`/`D813`). These differ on exactly
        // one subject type and it is the one that mattered: `String(date)` is
        // `"Sun Jul 27 2025 02:00:00 GMT+0200 (…)"` — locale- and **timezone**-dependent — while
        // every other value-to-string path in the runtime (`{interpolation}`, `encode`/`decode`
        // input) goes through `stringify` and gets ISO-8601 UTC. Testing one form while the failure
        // message printed the other (`repr`, i.e. `JSON.stringify`) is what made `matches` against
        // a date report a "got" value that plainly satisfied the pattern it was said to fail.
        // Matching a regex against a value's canonical text is a coherent operation, so it is fixed
        // rather than refused the way `contains` refuses a date — see `D812` for why a subject-type
        // guard was the wrong repair.
        ok = new RegExp(expected).test(stringify(actual));
      } catch {
        throw new RuntimeError(`invalid regex in matcher: ${repr(expected)}`);
      }
      return { ok, phrase: 'to match', expected: repr(expected) };
    }
    case 'matchesSubset': {
      const expected = evalValue(matcher.value!, ctx);
      const ok = subsetMatch(actual, expected);
      // Reached only when both are confirmed plain objects — subsetMatch() itself throws
      // otherwise, before `ok` could be assigned.
      const gotOverride = ok
        ? undefined
        : describeSubsetMismatches(actual as Record<string, unknown>, expected as Record<string, unknown>);
      return { ok, phrase: 'to match subset', expected: repr(expected), gotOverride };
    }
    case 'greaterThan': {
      const expected = num(evalValue(matcher.value!, ctx), 'is greater than');
      return { ok: num(actual, 'is greater than') > expected, phrase: 'to be greater than', expected: String(expected) };
    }
    case 'lessThan': {
      const expected = num(evalValue(matcher.value!, ctx), 'is less than');
      return { ok: num(actual, 'is less than') < expected, phrase: 'to be less than', expected: String(expected) };
    }
    case 'hasCount': {
      const expected = num(evalValue(matcher.value!, ctx), 'has count');
      const len = count(actual);
      return { ok: len === expected, phrase: 'to have count', expected: String(expected) };
    }
    // `D1326` — the bounds a count takes, read by the same `count()` so `body bytes` and a string
    // are bounded exactly as they are counted.
    case 'hasCountAtLeast': {
      const expected = num(evalValue(matcher.value!, ctx), 'has count at least');
      return { ok: count(actual) >= expected, phrase: 'to have count at least', expected: String(expected) };
    }
    case 'hasCountAtMost': {
      const expected = num(evalValue(matcher.value!, ctx), 'has count at most');
      return { ok: count(actual) <= expected, phrase: 'to have count at most', expected: String(expected) };
    }
    case 'isEmpty':
      return { ok: isEmpty(actual), phrase: 'to be empty', expected: '' };
    case 'connects':
    case 'fails':
      throw new RuntimeError(`matcher \`${matcher.name}\` is only valid on a \`request\` subject (\`expect request ${matcher.name}\`, https://deepak-tuteja.github.io/tflw/guide/assertions)`);
    default:
      throw new RuntimeError(`matcher \`${matcher.name}\` is not supported on an API subject (it is UI-only, added in M3)`);
  }
}

/** `expect`/`check request connects`/`fails` (SPEC §6.2.2, PLAN decision 18, enterprise arc
 * cluster 5.5) — evaluated separately from `evalMatcher`/`rawMatch` above (bypassed entirely by
 * `evaluateExpect`, the same way `matchesSchema` already is), because there's no response value
 * to navigate to: the "actual" here is *whether a connection-level error occurred at all*, not
 * something read off a `ResponseTrace`. `connectionError` is the redacted message the interpreter
 * caught from `execApi` for this request, or `null` if it connected normally. */
export function evalRequestMatcher(matcher: Matcher, connectionError: string | null, ctx: EvalCtx): MatchOutcome {
  let raw: { ok: boolean; phrase: string; expected: string };
  if (matcher.name === 'connects') {
    raw = { ok: connectionError === null, phrase: 'to connect', expected: '' };
  } else if (matcher.name === 'fails') {
    if (matcher.value) {
      const pattern = String(evalValue(matcher.value, ctx));
      let matches = false;
      try {
        matches = connectionError !== null && new RegExp(pattern).test(connectionError);
      } catch {
        throw new RuntimeError(`invalid regex in matcher: ${repr(pattern)}`);
      }
      raw = { ok: matches, phrase: 'to fail matching', expected: ' ' + repr(pattern) };
    } else {
      raw = { ok: connectionError !== null, phrase: 'to fail', expected: '' };
    }
  } else {
    throw new RuntimeError(`matcher \`${matcher.name}\` is not valid on a \`request\` subject — use \`connects\`/\`fails\``);
  }
  const ok = matcher.negated ? !raw.ok : raw.ok;
  const not = matcher.negated ? 'not ' : '';
  const expectation = `request ${not}${raw.phrase}${raw.expected}`;
  const got = connectionError !== null ? connectionError : 'the request connected successfully';
  const message = ok ? expectation : `expected ${expectation}, but got: ${truncate(got)}`;
  return { ok, message };
}

/** Structural equality: object key *order* never matters (only membership + values); array
 * *order* still does (arrays are sequences, not sets) — P#46's documented key-order-sensitivity
 * gap, fixed here instead of via a raw `JSON.stringify` comparison. */
function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((el, i) => deepEqual(el, b[i]));
  }
  // `M154g-07`'s sibling, `M154g-09`, and the more serious of the two because it made an assertion
  // *pass*. A `Date` is `typeof 'object'` with **no own enumerable keys**, so it fell into the
  // plain-object branch below, which compared `Object.keys(a)` against `Object.keys(b)`, found `[]`
  // and `[]`, and returned `true` — for *any* pair of dates. `equals` between two dates was
  // unconditionally true, so `not equals` on two different instants was unconditionally red, and
  // the failure message printed the two visibly different instants it had just called equal. A date
  // against a `{}` literal was equal for the same reason.
  //
  // Compared by instant. A date is only ever equal to another date — no coercion to its ISO string,
  // because `equals` has never coerced (`B3-04` took the same line for `is less than`) and accepting
  // a string here would be a widening rather than the repair. Two *invalid* dates are unequal, since
  // `NaN !== NaN`; that mirrors the arithmetic everywhere else and no generator can produce one.
  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const aRec = a as Record<string, unknown>;
    const bRec = b as Record<string, unknown>;
    const aKeys = Object.keys(aRec);
    const bKeys = Object.keys(bRec);
    if (aKeys.length !== bKeys.length) return false;
    return aKeys.every((k) => Object.prototype.hasOwnProperty.call(bRec, k) && deepEqual(aRec[k], bRec[k]));
  }
  return false;
}

/** `matches subset {...}` (P#14): every key in `expected` must be present in `actual` with an
 * equal value; extra keys on `actual` are ignored. Recurses into nested object *values* so a
 * subset literal can itself be partial at any depth; array values still need a full `deepEqual`
 * (arrays are sequences, not sets — same order-sensitivity `equals` already has, P#13's closed
 * feature set deliberately doesn't add a separate "array subset" mode). */
function subsetMatch(actual: unknown, expected: unknown): boolean {
  if (!isPlainObject(expected)) throw new RuntimeError(`\`matches subset\` expects an object literal operand, got ${describe(expected)}`);
  if (!isPlainObject(actual)) throw new RuntimeError(`\`matches subset\` expects an object subject, got ${describe(actual)}`);
  return Object.keys(expected).every((key) => {
    if (!Object.prototype.hasOwnProperty.call(actual, key)) return false;
    const actualVal = actual[key];
    const expectedVal = expected[key];
    if (isPlainObject(expectedVal)) return isPlainObject(actualVal) && subsetMatch(actualVal, expectedVal);
    return deepEqual(actualVal, expectedVal);
  });
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Walks the same shape `subsetMatch` just walked, but collects only the keys that actually
 * differ (missing, or present with a different value) instead of returning a boolean — gap #8's
 * "only prints the mismatched keys" half. Dotted paths flatten nested mismatches (`customer.name`)
 * so a deep subset literal still reads as one flat, scannable list. */
function subsetMismatches(actual: Record<string, unknown>, expected: Record<string, unknown>, prefix = ''): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(expected)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (!Object.prototype.hasOwnProperty.call(actual, key)) {
      out[path] = '<missing>';
      continue;
    }
    const actualVal = actual[key];
    const expectedVal = expected[key];
    if (isPlainObject(expectedVal)) {
      if (!isPlainObject(actualVal)) out[path] = actualVal;
      else Object.assign(out, subsetMismatches(actualVal, expectedVal, path));
    } else if (!deepEqual(actualVal, expectedVal)) {
      out[path] = actualVal;
    }
  }
  return out;
}

function describeSubsetMismatches(actual: Record<string, unknown>, expected: Record<string, unknown>): string {
  const mismatches = subsetMismatches(actual, expected);
  const totalKeys = Object.keys(actual).length;
  return `${repr(mismatches)} (only the ${Object.keys(mismatches).length} mismatched key(s) shown, out of ${totalKeys} total on the response)`;
}

function contains(actual: unknown, expected: unknown): boolean {
  // `stringify`, not `String`, for the same reason `matches` uses it (`D812`/`D813`). This is the
  // *expected* side of the identical defect: `contains` refuses a date **subject** outright, but a
  // date **expected** against a string subject was being rendered by `String` — locale- and
  // timezone-dependent — while the failure message printed `repr(expected)`, the ISO form. Found by
  // `D813`'s audit, which predicted `matches` was the only raw-`String` value site and was wrong.
  if (typeof actual === 'string') return actual.includes(stringify(expected));
  if (Array.isArray(actual)) return actual.some((el) => deepEqual(el, expected));
  throw new RuntimeError(`\`contains\` expects a string or array subject, got ${describe(actual)}`);
}

function count(actual: unknown): number {
  if (Array.isArray(actual)) return actual.length;
  if (typeof actual === 'string') return actual.length;
  // gap #17: `body bytes hasCount N` — byte length. `Buffer` extends `Uint8Array`, so this covers
  // `ResponseTrace.bodyBytes` directly, no `Buffer`-specific branch needed.
  if (actual instanceof Uint8Array) return actual.length;
  throw new RuntimeError(`\`has count\` expects an array (or string, or \`body bytes\`) subject, got ${describe(actual)}`);
}

/** `D1326`: `""`, `[]` and `{}` are empty, and nothing else is a question this matcher answers.
 *  `null` is refused rather than called empty, because "the field is absent" and "the list has no
 *  items" are different facts and a matcher that conflated them would pass on both. */
function isEmpty(actual: unknown): boolean {
  if (typeof actual === 'string' || Array.isArray(actual)) return actual.length === 0;
  if (actual instanceof Uint8Array) return actual.length === 0;
  if (actual !== null && typeof actual === 'object' && Object.getPrototypeOf(actual) === Object.prototype) return Object.keys(actual).length === 0;
  throw new RuntimeError(`\`is empty\` expects a string, list or object subject, got ${describe(actual)}${actual === null ? ' — `equals null` asks whether it is null' : ''}`);
}

function num(value: unknown, matcher: string): number {
  // `B3-04` — strict, where this used to be `Number(value)`. Coercion meant every value JS happens
  // to map onto a number was *compared* as that number rather than rejected: `null`/`false`/`[]`/
  // `""` as 0, `true` as 1, and a one-element array as its own element (`[5]` → 5). So
  // `expect body.total is less than 100` reported PASS against a `total` of `null` — a green that
  // answered a question nobody asked. Only `{}`/`undefined` and non-numeric strings ever landed on
  // `NaN` and were caught, which is why the suite's one "non-number is an error" test (it used the
  // string `'not-a-number'`) stayed green throughout.
  //
  // Nothing legal is turned away: SPEC §6.2's matcher table already scopes `is less than`/`is
  // greater than` to "numbers, `duration`", and a duration arrives here as `DurationLit.ms` — a
  // plain number — so `expect duration is less than 500ms` is unaffected. This also brings the
  // comparisons in line with `equals`, which has never coerced (`deepEqual` is `===`-based).
  //
  // Applied to the expected operand too, not just the subject. A numeric string can only reach that
  // side from `env(…)`, which is always a string: silently accepting `"100"` there would leave a
  // second coercion path open for the sake of a spelling no corpus uses (measured: 0 occurrences of
  // `is less than env(` / `is greater than env(` across both repos' 25 files using these matchers).
  //
  // D638's one exception, and it is an unwrap rather than a coercion: `2 seconds` is a time literal
  // whose value *is* a number of milliseconds, it simply arrives tagged because `today + 2 seconds`
  // needs it to. `expect duration is less than 2 seconds` used to check clean and fail every run
  // here; `2s` on the same line has always worked. Nothing else about the guard moves — `null`,
  // `false`, `[]`, `""` and a one-element array are all still refused, which is the whole of
  // `B3-04`.
  const offset = dateOffsetMs(value);
  if (offset !== null) return offset;
  if (typeof value !== 'number' || Number.isNaN(value)) {
    const got = Number.isNaN(value as number) ? 'NaN' : describe(value);
    throw new RuntimeError(`\`${matcher}\` expects a number, got ${got}`);
  }
  return value;
}

/** Human-readable literal for messages: strings quoted, everything else JSON-ish.
 *
 * The **display** half of the pair `D813` names; `eval.ts`'s `stringify` is the **comparison** half
 * (`SPEC` §7.5). Deliberately different from it — quoting a string is exactly what a failure
 * message wants and exactly what an interpolation must not do — so the rule is that a matcher
 * compares with `stringify` and reports with `repr`, and never invents a third form. */
export function repr(value: unknown): string {
  if (value === undefined) return 'undefined';
  if (typeof value === 'string') return JSON.stringify(value);
  // gap #17: `JSON.stringify` on a `Buffer`/`Uint8Array` serializes one object key per byte
  // (`{"0":37,"1":80,…}`) — unreadable in a `capture` step message or a `hasCount` failure. A
  // short human-readable summary instead, no attempt to dump raw bytes into text.
  if (value instanceof Uint8Array) return `<binary body, ${value.length} bytes>`;
  return JSON.stringify(value) ?? String(value);
}
