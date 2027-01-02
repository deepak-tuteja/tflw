// The reuse pass (M6, P#2): "the compiler detects similar step sequences across tests and reports
// them as diagnostics with a fully prepared extraction (proposed `action` name, params, call-site
// diff). Applied only explicitly: `tflw refactor apply <id>` or an IDE code action. Builds never
// mutate source."
//
// v1 scope (a deliberate, documented cut — not the full ambition of P#2):
//   - Only `TestDecl.body` top-level step sequences are scanned (not `action`/`before`/`after`
//     bodies) — matches testFlow-tests' own M4 framing ("deliberately duplicated *tests*").
//   - A candidate window may only contain "flat" steps: none that carries a nested step block
//     (`WithinBlock`, `SwitchToNewTabBlock`, `DownloadBlock`, `FillFormStmt`, `WaitUntilApiStmt`,
//     `WaitUntilUiStmt`, `GiveStmt`, `HeaderStmt`) — see `ELIGIBLE_STEP_TYPES`.
//   - A window may keep values (`let`, `capture`) since `M282`. An action gives back one value, so
//     at most one name bound in the window may be read after it: that name is the action's `give`,
//     and a call site that reads it is `let name = action(…)`. Two such names, and no action can
//     stand in for the steps, so the window is not offered.
//   - Only literals sitting in a genuinely `Value`-typed AST position (`FillStmt.value`,
//     `Matcher.value`, an object-literal field's value, a call argument, …) are parameterizable —
//     never a strictly-`StringLit`/`NumberLit`-typed field (`Locator.value`, `OpenStmt.path`,
//     `StubStmt.status`, …), because there is no `{ref}`-interpolation-shaped hole to put a
//     parameter into at that grammar position without losing exactness. Those fields must be
//     byte-identical across every occurrence for a window to match at all — see `maskValue` vs. the
//     structural (non-masking) fields spelled out per step type in `analyzeStep`.
//   - Matching is greedy, longest-window-first, non-overlapping (`detectReuse`) — not a full
//     suite-wide longest-common-subsequence search. Simpler, deterministic, and good enough to find
//     the obviously-duplicated flows this pass targets; a smarter search is a future extension, not
//     a v1 requirement.

import type { CallExpr, GeneratorExpr, Program, Step, Subject, TestDecl, Value } from './ast.js';
import { checkUnknownVariables, freeVariableRefs, isResponseFrame, stepEstablishesResponse, stepReadsResponse } from './checker.js';
import { callExprs, elementRefs } from './elements.js';
import { lex } from './lexer.js';
import { parse, STATEMENT_KEYWORDS } from './parser.js';
import type { Span } from './token.js';

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

/** One file's already-parsed contents, as `tflw check`/`tflw refactor apply` already have them
 * lying around in `ValidatedProject.parsedFiles` — reuse detection never reads from disk itself. */
export interface SuiteEntry {
  /** Display/lookup path — whatever the caller wants echoed back in a `ReuseOccurrence` (the CLI
   * passes a cwd-relative path; `tflw refactor apply` also needs the caller to keep its own map
   * back to the real absolute file path for writing). */
  readonly path: string;
  readonly source: string;
  readonly program: Program;
}

export interface ReuseOccurrence {
  readonly path: string;
  readonly testName: string;
  /** 1-based, inclusive — the first and last matched step's source lines. */
  readonly startLine: number;
  readonly endLine: number;
  /** Covers the exact first-step-start .. last-step-end range (multi-line steps included) —
   * `renderCallSiteReplacement` widens this to whole lines before splicing. */
  readonly span: Span;
  /** This occurrence's own literal text for each of the cluster's `params`, in param order —
   * already the *original* source text (quotes/escaping intact, not re-serialized). */
  readonly args: readonly string[];
  /** The name this call site has to keep what the action gives back as, or `null` when nothing
   * after the steps reads it. */
  readonly keeps: string | null;
}

export interface ReuseHint {
  /** Stable within one scan (`RF001`, `RF002`, …) — sorted by first occurrence (path, line), not a
   * content hash (same tradeoff `TF0xx` codes already make: stable *within a compile*, not across
   * arbitrary unrelated edits elsewhere in the suite). */
  readonly id: string;
  /** Steps per occurrence. */
  readonly length: number;
  readonly occurrences: readonly ReuseOccurrence[];
  /** Space-separated words, e.g. `"log in"` — same multi-word-call convention `action` names
   * already use (`create order(...)`). */
  readonly actionName: string;
  /** camelCase, e.g. `["username", "password"]` — empty when every occurrence is byte-identical. */
  readonly params: readonly string[];
  /** The one value the action gives back, or `null` when no call site reads one. */
  readonly gives: string | null;
  /** `shared/log-in.tflw` — cwd-relative, POSIX separators, always under `shared/`. */
  readonly actionFile: string;
  /** The full `action …` declaration to write into `actionFile` (occurrence 0's own steps as the
   * template, differing literals replaced by `{param}` interpolation, everything else copied
   * byte-for-byte from source). */
  readonly actionSource: string;
  /** Human-readable text block for `tflw check`'s output — occurrences, proposed action, and a
   * before/after call-site preview. */
  readonly diffPreview: string;
}

// ---------------------------------------------------------------------------
// Step eligibility + structural "shape" (masks parameterizable literals)
// ---------------------------------------------------------------------------

interface LiteralRef {
  /** Original source span of the literal (StringLit/NumberLit/BoolLit) being masked. */
  readonly span: Span;
  /** Best-effort name hint for the eventual param (e.g. the field/locator name it sits next to). */
  readonly hint: string;
}

/** Mutable accumulator threaded through one step's analysis — every masked literal is pushed here
 * in traversal order, matching the `{p: index}` placeholders left in the returned shape. */
type Literals = LiteralRef[];

function maskValue(v: Value, literals: Literals, hint: string): unknown {
  switch (v.type) {
    case 'StringLit':
    case 'NumberLit':
    case 'BoolLit':
      literals.push({ span: v.span, hint });
      return { p: literals.length - 1 };
    case 'NullLit':
      return { t: 'NullLit' };
    case 'DurationLit':
      return { t: 'DurationLit', ms: v.ms };
    case 'VarRef':
      return { t: 'VarRef', name: v.name };
    case 'Interp':
      return { t: 'Interp', ref: v.ref };
    case 'EnvRef':
      return { t: 'EnvRef', name: v.name };
    case 'ObjectLit':
      return { t: 'ObjectLit', fields: v.fields.map((f) => ({ key: f.key, value: maskValue(f.value, literals, f.key) })) };
    case 'ArrayLit':
      return { t: 'ArrayLit', elements: v.elements.map((e) => maskValue(e, literals, hint)) };
    case 'BinaryExpr':
      return { t: 'BinaryExpr', op: v.op, left: maskValue(v.left, literals, hint), right: maskValue(v.right, literals, hint) };
    case 'DateAtom':
      return { t: 'DateAtom', which: v.which };
    case 'DateOffsetLit':
      return { t: 'DateOffsetLit', amount: v.amount, unit: v.unit };
    case 'FormatExpr':
      return { t: 'FormatExpr', value: maskValue(v.value, literals, hint), pattern: v.pattern.value };
    case 'TransformExpr':
      return { t: 'TransformExpr', kind: v.kind, direction: v.direction, value: maskValue(v.value, literals, hint) };
    case 'LengthExpr':
      return { t: 'LengthExpr', value: maskValue(v.value, literals, hint) };
    case 'JoinExpr':
      return { t: 'JoinExpr', list: maskValue(v.list, literals, hint), separator: maskValue(v.separator, literals, hint) };
    case 'CallExpr':
      return { t: 'CallExpr', name: v.name, args: v.args.map((a) => maskValue(a, literals, hint)) };
    default:
      return maskGenerator(v, literals, hint);
  }
}

function maskGenerator(v: GeneratorExpr, literals: Literals, hint: string): unknown {
  switch (v.type) {
    case 'UniquePrefixExpr':
      return { t: v.type, prefix: maskValue(v.prefix, literals, hint) };
    case 'UniqueEmailExpr':
    case 'UniqueNumberExpr':
    case 'UniqueUuidExpr':
    case 'RandomDateInPastExpr':
    case 'RandomDateInFutureExpr':
    case 'RandomUuidExpr':
      return { t: v.type };
    case 'UniqueLikeExpr':
      return { t: v.type, pattern: v.pattern.value };
    case 'RandomNumberExpr':
    case 'RandomDecimalExpr':
    case 'RandomDateBetweenExpr':
      return { t: v.type, from: maskValue(v.from, literals, hint), to: maskValue(v.to, literals, hint) };
    case 'RandomOfExpr':
      return { t: v.type, choices: v.choices.map((c) => maskValue(c, literals, hint)) };
    case 'RandomStringExpr':
      return { t: v.type, length: maskValue(v.length, literals, hint) };
    case 'RandomLikeExpr':
      return { t: v.type, pattern: v.pattern.value };
    case 'RandomPasswordExpr':
      return { t: v.type, length: v.length ? maskValue(v.length, literals, hint) : null };
  }
}

/** A `Locator` never has a parameterizable literal (D6/D7 name resolution has to stay exact) —
 * always structural, kind + text verbatim. */
function locatorShape(loc: { readonly kind: string; readonly value: { readonly value: string } }): unknown {
  return { kind: loc.kind, name: loc.value.value };
}

function netRefShape(ref: { readonly urlPattern: { readonly value: string }; readonly method: { readonly value: string } | null } | null): unknown {
  return ref ? { urlPattern: ref.urlPattern.value, method: ref.method?.value ?? null } : null;
}

function subjectShape(subj: Subject): unknown {
  return subj.type === 'LocatorSubject'
    ? { t: subj.type, locator: locatorShape(subj.locator) }
    : subj.type === 'HeaderSubject'
      ? { t: subj.type, name: subj.name.value, of: netRefShape(subj.of) }
      : subj.type === 'BodySubject'
        ? { t: subj.type, path: subj.path, of: netRefShape(subj.of) }
        : subj.type === 'BodyCsvSubject'
          ? { t: subj.type, path: subj.path }
          : subj.type === 'StatusSubject'
            ? { t: subj.type, of: netRefShape(subj.of) }
            : subj.type === 'BodyTextSubject'
              ? { t: subj.type, of: netRefShape(subj.of) }
              : subj.type === 'NetworkRequestSubject'
                ? { t: subj.type, ref: netRefShape(subj.ref) }
                : { t: subj.type };
}

const CALL_HINT = 'value';

/** The step types a candidate window may contain — see the module doc comment's v1-scope note.
 * Anything else (nested blocks) makes a window ineligible wherever it appears. */
const ELIGIBLE_STEP_TYPES: ReadonlySet<Step['type']> = new Set([
  'ApiStep',
  'ExpectStmt',
  'CallStmt',
  'OpenStmt',
  'ClickStmt',
  'FillStmt',
  'SelectStmt',
  'TickStmt',
  'UntickStmt',
  'PressStmt',
  'HoverStmt',
  'ScrollStmt',
  'AcceptDialogStmt',
  'DismissDialogStmt',
  'SwitchToTabStmt',
  'CloseTabStmt',
  'DragStmt',
  'DropFileStmt',
  'ScreenshotStmt',
  'StubStmt',
  'LetStmt',
  'CaptureStmt',
]);

export interface StepAnalysis {
  readonly shape: unknown;
  readonly literals: Literals;
  /** The step names a variable that cannot become a parameter, so it fits only a window that binds
   * the variable before it (`hasUnrescuableFreeRef`). */
  readonly loose: boolean;
}

type StepShape = Omit<StepAnalysis, 'loose'>;

export function spanKey(span: Span): string {
  return `${span.start.offset}:${span.end.offset}`;
}

/**
 * True if a step references a variable that could only ever come from the *caller's* scope and has
 * nowhere to land inside an extracted action. Such a step fits only a window that binds the name
 * itself, before it (`windowBindsItsOwn`); anywhere else the variable doesn't exist in the action's own scope, so the generated action is broken on its very
 * first run (M7 acceptance: a real `tflw refactor apply` against testFlow-tests'
 * webv2-storefront.tflw produced an action whose `open "/products/{bulk100Id}"` referenced a
 * variable nothing inside the action ever bound).
 *
 * *What* counts as a reference is not decided here — `freeVariableRefs` is the checker's own walk,
 * the same one that would later report `TF030` against the action this pass proposes. Deciding it
 * here a second time is what made B5-01 (S1) possible: the previous implementation regex-scanned
 * the *masked* structural shape for `{name}`-shaped text, which saw raw string fields
 * (`OpenStmt.path`, locator text, a `stub`'s `urlPattern`) and nothing else. A `{ref}` reaching a
 * step as an `Interp` node, as a bare `VarRef`, as a hole inside a `StringLit` (already masked to
 * `{p:N}` — the text is gone before any scan could run), or as an inline `with each` column all
 * read as reference-free, and each produced an extraction that turned a checking suite into a
 * non-checking one.
 *
 * *Where* the reference sits is decided here, and is the one thing the checker can't know: a hole
 * inside a `StringLit` sitting in a `Value` position is survivable, because that literal is
 * maskable (`maskValue`) and, if it differs across occurrences, becomes a real action parameter
 * whose argument is written at the call site and evaluated in the caller's scope — where the
 * variable does exist. Those are matched by span against the literals `analyzeEligibleStep` just
 * collected (`checkStringParts` reports at the whole literal's span, which is the span `maskValue`
 * records) and deliberately allowed through; `detectReuse`'s round-trip backstop catches the ones
 * that end up inlined verbatim rather than parameterized. Everything else — a structural `Interp`
 * or `VarRef` node, or a StringLit-strict field the module doc above already excludes from
 * parameterization for exactness — is copied into the action as-is and cannot be rescued.
 */
function hasUnrescuableFreeRef(step: Step, literals: Literals): boolean {
  const refs = freeVariableRefs([step]);
  if (refs.length === 0) return false;
  const maskable = new Set(literals.map((l) => spanKey(l.span)));
  return refs.some((d) => !maskable.has(spanKey(d.span)));
}

/** Structural shape (JSON-stable-stringified by the caller) plus every masked literal, in
 * traversal order. Returns `null` for an ineligible step type. */
export function analyzeStep(step: Step): StepAnalysis | null {
  if (!ELIGIBLE_STEP_TYPES.has(step.type)) return null;
  const literals: Literals = [];
  const analysis = analyzeEligibleStep(step, literals);
  return analysis && { ...analysis, loose: hasUnrescuableFreeRef(step, literals) };
}

function analyzeEligibleStep(step: Step, literals: Literals): StepShape | null {
  switch (step.type) {
    case 'ApiStep': {
      const body = step.body;
      const bodyShape =
        body === null
          ? null
          : body.type === 'InlineBody'
            ? { t: 'InlineBody', value: maskValue(body.value, literals, 'body') }
            : body.type === 'FormBody'
              ? { t: 'FormBody', fields: body.fields.map((f) => ({ key: f.key, value: maskValue(f.value, literals, f.key) })) }
              : body.type === 'FileBody'
                ? { t: 'FileBody', path: body.path.value }
                : body.type === 'TextBody'
                  ? { t: 'TextBody', value: body.value.value }
                  : body.type === 'GraphqlBody'
                    ? { t: 'GraphqlBody', query: body.query.value, variables: body.variables === null ? null : maskValue(body.variables, literals, 'variables'), operation: body.operation?.value ?? null }
                  : {
                      t: 'UploadBody',
                      files: body.files.map((f) => ({ filePath: f.filePath.value, fieldName: f.fieldName.value, contentType: f.contentType?.value ?? null })),
                      extra: body.extra.map((f) => ({ key: f.key, value: maskValue(f.value, literals, f.key) })),
                    };
      return {
        shape: {
          t: 'ApiStep',
          service: step.service,
          method: step.method,
          path: step.path.raw,
          body: bodyShape,
          headers: step.headers.map((h) => ({ name: h.name.value, value: maskValue(h.value, literals, h.name.value) })),
          timeoutMs: step.timeoutMs,
          followRedirects: step.followRedirects,
          retryMax: step.retryAfter?.max ?? null,
          // `M246`: structural, never masked. A `sign with` line and its overrides decide what the
          // server sees, so two steps that differ only in `secret`/`at`/`then body` are different
          // requests — the negative cases of a signed-endpoint suite are exactly that shape.
          sign: step.sign ? spanFree(step.sign) : null,
        },
        literals,
      };
    }
    case 'ExpectStmt': {
      return {
        shape: {
          t: 'ExpectStmt',
          soft: step.soft,
          quantifier: step.quantifier,
          subject: subjectShape(step.subject),
          matcher: {
            name: step.matcher.name,
            negated: step.matcher.negated,
            value: step.matcher.value ? maskValue(step.matcher.value, literals, 'value') : null,
            schemaName: step.matcher.schemaName?.value ?? null,
            schemaSource: step.matcher.schemaSource?.value ?? null,
            filePath: step.matcher.filePath?.value ?? null,
            severityFloor: step.matcher.severityFloor ?? null,
            snapshotName: step.matcher.snapshotName?.value ?? null,
          },
          masks: step.masks.map(locatorShape),
        },
        literals,
      };
    }
    case 'LetStmt':
      return { shape: { t: 'LetStmt', name: step.name, value: maskValue(step.value, literals, step.value.type === 'CallExpr' ? CALL_HINT : step.name) }, literals };
    case 'CaptureStmt':
      return { shape: { t: 'CaptureStmt', subject: subjectShape(step.subject), name: step.name, pattern: step.pattern?.value ?? null }, literals: [] };
    case 'CallStmt':
      return { shape: { t: 'CallStmt', name: step.call.name, args: step.call.args.map((a) => maskValue(a, literals, CALL_HINT)) }, literals };
    case 'OpenStmt':
      return { shape: { t: 'OpenStmt', path: step.path.value }, literals: [] };
    case 'ClickStmt':
      return { shape: { t: 'ClickStmt', kind: step.kind, locator: locatorShape(step.locator) }, literals: [] };
    case 'FillStmt':
      return { shape: { t: 'FillStmt', locator: locatorShape(step.locator), value: maskValue(step.value, literals, step.locator.value.value) }, literals };
    case 'SelectStmt':
      return { shape: { t: 'SelectStmt', locator: locatorShape(step.locator), value: maskValue(step.value, literals, step.locator.value.value) }, literals };
    case 'TickStmt':
      return { shape: { t: 'TickStmt', locator: locatorShape(step.locator) }, literals: [] };
    case 'UntickStmt':
      return { shape: { t: 'UntickStmt', locator: locatorShape(step.locator) }, literals: [] };
    case 'PressStmt':
      return { shape: { t: 'PressStmt', keys: step.keys.value, locator: step.locator ? locatorShape(step.locator) : null }, literals: [] };
    case 'HoverStmt':
      return { shape: { t: 'HoverStmt', locator: locatorShape(step.locator) }, literals: [] };
    case 'ScrollStmt':
      return { shape: { t: 'ScrollStmt', locator: locatorShape(step.locator) }, literals: [] };
    case 'AcceptDialogStmt':
      // `D800` — the prompt answer is masked like any other step literal, so two `accept dialog
      // with` steps differing only in their answer are still one reuse candidate. A bare `accept
      // dialog` keeps its old shape exactly (`text: null`), which is what stops this from
      // re-partitioning every existing arming into a new group.
      return step.text === undefined
        ? { shape: { t: 'AcceptDialogStmt', text: null }, literals: [] }
        : (() => {
            const literals: Literals = [];
            return { shape: { t: 'AcceptDialogStmt', text: maskValue(step.text, literals, 'dialog answer') }, literals };
          })();
    case 'DismissDialogStmt':
      return { shape: { t: 'DismissDialogStmt' }, literals: [] };
    case 'SwitchToTabStmt':
      return { shape: { t: 'SwitchToTabStmt', index: step.index }, literals: [] };
    case 'CloseTabStmt':
      return { shape: { t: 'CloseTabStmt' }, literals: [] };
    case 'DragStmt':
      return { shape: { t: 'DragStmt', from: locatorShape(step.from), to: locatorShape(step.to) }, literals: [] };
    case 'DropFileStmt':
      return { shape: { t: 'DropFileStmt', filePath: step.filePath.value, locator: locatorShape(step.locator) }, literals: [] };
    case 'ScreenshotStmt':
      return { shape: { t: 'ScreenshotStmt', name: step.name.value }, literals: [] };
    case 'StubStmt':
      return {
        shape: {
          t: 'StubStmt',
          method: step.method,
          urlPattern: step.urlPattern.value,
          status: step.status.value,
          body: step.body ? maskValue(step.body, literals, 'body') : null,
        },
        literals,
      };
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Matching
// ---------------------------------------------------------------------------

const MIN_LEN = 3;
const MAX_LEN = 12;

export interface TestSlot {
  readonly entry: SuiteEntry;
  readonly test: TestDecl;
  /** Precomputed per-step analysis, `null` for an ineligible step (never joins a window). */
  readonly analyses: readonly (StepAnalysis | null)[];
}

interface WindowOcc {
  readonly slotIdx: number;
  readonly start: number;
  /** The name bound in the window that the test reads after it, if there is one. */
  readonly keeps: string | null;
}

/** A node's structure with every span dropped, so two occurrences compare by what they say. */
export function spanFree(node: unknown): unknown {
  return JSON.parse(JSON.stringify(node, (key, value: unknown) => (/span$/i.test(key) ? undefined : value)));
}

export function stableKey(shapes: readonly unknown[]): string {
  return JSON.stringify(shapes);
}

/** Whether any step from `from` on reads the response before another step establishes one — the
 *  caller-side half of the frame rule (D1022). */
function readsResponseAfter(body: readonly Step[], from: number): boolean {
  for (let i = from; i < body.length; i++) {
    const step = body[i]!;
    if (stepEstablishesResponse(step)) return false;
    if (stepReadsResponse(step)) return true;
  }
  return false;
}

/** Every name these steps bind, the ones bound inside a block among them: a block's steps share the
 *  test's scope. */
export function boundBy(steps: readonly Step[]): string[] {
  const out = new Set<string>();
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) return value.forEach(visit);
    if (value === null || typeof value !== 'object') return;
    const node = value as { readonly type?: unknown; readonly name?: unknown };
    if ((node.type === 'LetStmt' || node.type === 'CaptureStmt' || node.type === 'DownloadBlock') && typeof node.name === 'string') out.add(node.name);
    Object.values(value).forEach(visit);
  };
  visit(steps);
  return [...out];
}

/** Whether every variable the window names is bound in it before it is read, or sits in a literal
 *  that can become a parameter — asked of the whole window, by the checker's own walk. */
function windowBindsItsOwn(window: readonly Step[], analyses: readonly StepAnalysis[]): boolean {
  const maskable = new Set(analyses.flatMap((a) => a.literals.map((l) => spanKey(l.span))));
  return freeVariableRefs(window).every((d) => maskable.has(spanKey(d.span)));
}

/** The literals of a window that read a name the window itself binds. One of them can be copied into
 *  the action, and can never be an argument: at the call site the name does not exist yet. */
export function literalsReadingTheWindow(window: readonly Step[]): ReadonlySet<string> {
  const count = (refs: readonly { readonly span: Span }[]): Map<string, number> => {
    const out = new Map<string, number>();
    for (const d of refs) out.set(spanKey(d.span), (out.get(spanKey(d.span)) ?? 0) + 1);
    return out;
  };
  const alone = count(window.flatMap((s) => freeVariableRefs([s])));
  const together = count(freeVariableRefs(window));
  return new Set([...alone].filter(([key, n]) => (together.get(key) ?? 0) < n).map(([key]) => key));
}

/**
 * The names bound in the window that something after it still reads. What runs after it is the rest
 * of the test and the file's own `after` steps, which share the test's scope; a name bound again
 * before it is read is not the window's any more, and the checker's walk is what knows that.
 */
export function readAfter(slot: TestSlot, start: number, len: number): string[] {
  const names = boundBy(slot.test.body.slice(start, start + len));
  if (names.length === 0) return [];
  const rest = [
    ...slot.test.body.slice(start + len),
    ...(slot.test.workload ? [] : slot.entry.program.hooks.filter((h) => h.when === 'after' && h.scope === 'each').flatMap((h) => h.body)),
  ];
  const open = freeVariableRefs(rest).length;
  return names.filter((name) => {
    const bind: Step = { type: 'LetStmt', name, value: { type: 'NullLit', span: slot.test.span }, span: slot.test.span };
    return freeVariableRefs([bind, ...rest]).length < open;
  });
}

function windowClaimed(claimed: boolean[][], slotIdx: number, start: number, len: number): boolean {
  for (let i = start; i < start + len; i++) if (claimed[slotIdx]![i]) return true;
  return false;
}

function claimWindow(claimed: boolean[][], slotIdx: number, start: number, len: number): void {
  for (let i = start; i < start + len; i++) claimed[slotIdx]![i] = true;
}

export function rangesOverlap(aStart: number, aLen: number, bStart: number, bLen: number): boolean {
  return aStart < bStart + bLen && bStart < aStart + aLen;
}

/** Whether a literal that differs between the occurrences, and so would be an argument, reads a name
 *  the window binds. */
function argumentReadsTheWindow(slots: readonly TestSlot[], len: number, occs: readonly WindowOcc[]): boolean {
  const perOcc = occs.map((occ) => {
    const slot = slots[occ.slotIdx]!;
    const window = slot.test.body.slice(occ.start, occ.start + len);
    if (boundBy(window).length === 0) return null;
    const own = literalsReadingTheWindow(window);
    const literals = slot.analyses.slice(occ.start, occ.start + len).flatMap((a) => a!.literals);
    return literals.map((l) => ({ text: slot.entry.source.slice(l.span.start.offset, l.span.end.offset), own: own.has(spanKey(l.span)) }));
  });
  const first = perOcc[0];
  return !!first && first.some((_, i) => perOcc.some((o) => o![i]!.own) && perOcc.some((o) => o![i]!.text !== first[i]!.text));
}

/** Detect near-duplicate step sequences across the given suite and propose an extraction for each
 * (P#2). Deterministic for a given input (same files/content in, same hints + ids out). */
export function detectReuse(entries: readonly SuiteEntry[]): ReuseHint[] {
  const slots: TestSlot[] = [];
  const byPath = new Map(entries.map((e) => [e.path, e]));
  for (const entry of entries) {
    // A step that calls what no shared file declares (the test file's own action, a `use`d helper)
    // ends a window, as a step that opens a block does: the steps before it can still be shared.
    const shared = new Set(
      entry.program.imports.flatMap((i) => byPath.get(joinPosix(dirnamePosix(entry.path), i.path.value))?.program.actions.map((a) => a.name) ?? []),
    );
    for (const a of entry.program.actions) shared.delete(a.name);
    const sharable = (step: Step): boolean => callExprs(step).every((c) => shared.has(c.name));
    for (const test of entry.program.tests) {
      slots.push({ entry, test, analyses: test.body.map((s) => (sharable(s) ? analyzeStep(s) : null)) });
    }
  }

  const claimed: boolean[][] = slots.map((s) => new Array(s.test.body.length).fill(false));
  const longestBody = slots.reduce((m, s) => Math.max(m, s.test.body.length), 0);
  const maxLen = Math.min(MAX_LEN, longestBody);
  const clusters: { readonly length: number; readonly occs: readonly WindowOcc[] }[] = [];

  for (let len = maxLen; len >= MIN_LEN; len--) {
    const buckets = new Map<string, WindowOcc[]>();
    slots.forEach((slot, slotIdx) => {
      const body = slot.test.body;
      for (let start = 0; start + len <= body.length; start++) {
        if (windowClaimed(claimed, slotIdx, start, len)) continue;
        let eligible = true;
        for (let i = start; i < start + len; i++) {
          if (slot.analyses[i] === null) {
            eligible = false;
            break;
          }
        }
        if (!eligible) continue;
        // `M196` (D1018): the window must be a frame. The action rendered from it runs in its own
        // response scope (a response never crosses a `call`), so a window whose first response-
        // reading step precedes its first `api` is an action `TF039` refuses at apply time and the
        // runtime would fail at call time — `M195-01` measured twelve such of twenty offered. Judged
        // by the checker's own walk, not restated here; dropped, not shortened (D1019) — every
        // shorter window at every start is its own candidate in this loop already.
        const window = body.slice(start, start + len);
        if (!isResponseFrame(window)) continue;
        // D1022 — and the frame's other end. If the window establishes a response, the caller's
        // steps after it read *that* response until the next `api` — and after extraction they
        // would read whatever the caller had before the `call`, because a response never crosses
        // out of an action. `check` cannot see it (the caller's frame is `established` by an
        // earlier `api`), so the run reads a stale response. Found by the sibling's fixpoint phase
        // the day D1018 landed: every one of ten hints applied and checked clean, ten of
        // seventy-eight tests failed (`M196-02`). Such a window is not offered.
        if (window.some(stepEstablishesResponse) && readsResponseAfter(body, start + len)) continue;
        // `M282`: a window that keeps values. Lines of `let` alone are names, not a flow.
        if (window.every((s) => s.type === 'LetStmt')) continue;
        const analyses = slot.analyses.slice(start, start + len).map((a) => a!);
        if (analyses.some((a) => a.loose) && !windowBindsItsOwn(window, analyses)) continue;
        const kept = readAfter(slot, start, len);
        if (kept.length > 1) continue;
        const shapes = analyses.map((a) => a.shape);
        const key = stableKey(shapes);
        let bucket = buckets.get(key);
        if (!bucket) {
          bucket = [];
          buckets.set(key, bucket);
        }
        bucket.push({ slotIdx, start, keeps: kept[0] ?? null });
      }
    });
    for (const key of [...buckets.keys()].sort()) {
      const occs = buckets.get(key)!;
      if (occs.length < 2) continue;
      // Two *unclaimed* overlapping windows of the same length in the same test can both land in
      // this bucket before either is claimed (the `windowClaimed` check above only excludes
      // windows overlapping an *earlier, already-accepted* cluster). Keep the earliest of any that
      // overlap each other within this cluster.
      const accepted: WindowOcc[] = [];
      for (const occ of occs) {
        const overlapsAccepted = accepted.some((a) => a.slotIdx === occ.slotIdx && rangesOverlap(a.start, len, occ.start, len));
        if (!overlapsAccepted) accepted.push(occ);
      }
      if (accepted.length < 2) continue;
      if (new Set(accepted.flatMap((o) => o.keeps ?? [])).size > 1) continue;
      if (argumentReadsTheWindow(slots, len, accepted)) continue;
      for (const occ of accepted) claimWindow(claimed, occ.slotIdx, occ.start, len);
      clusters.push({ length: len, occs: accepted });
    }
  }

  const drafts = clusters.map((c) => buildHint(slots, c.length, c.occs));
  drafts.sort((a, b) => {
    const ao = a.occurrences[0]!;
    const bo = b.occurrences[0]!;
    return ao.path === bo.path ? ao.startLine - bo.startLine : ao.path.localeCompare(bo.path);
  });

  // The backstop (B5-01, M81). `analyzeStep` keeps a step out of a window when its free reference
  // has nowhere to land, but one case can only be judged after clustering: a `StringLit` carrying a
  // `{ref}` is *potentially* rescuable — it becomes a real parameter when it differs across
  // occurrences — and stays inlined verbatim, still referencing the caller's variable, when every
  // occurrence spells it identically. Rather than predict that, check the product: parse the
  // action this hint would actually write and ask the checker whether it resolves. A hint that
  // wouldn't survive `tflw check` is never offered, whatever channel the reference came through —
  // which is the property `tflw refactor apply` is supposed to have, stated once, instead of a
  // list of channels that has already been wrong once.
  // Seeded with every `action` the suite already declares, not empty (`B5-02` half 2, M97c/D143).
  //
  // `nextFreeName` has always kept two *hints* in one scan from proposing the same name; it had
  // nothing to say about a name the suite was already using. So a duplicated `api POST /orders`
  // sequence proposed `action post orders` in a file that already imported an `action post orders`,
  // and — measured on the built CLI — `tflw refactor apply` accepted it, exited 0, and left a suite
  // that `tflw check` then rejected with the `TF035` M97b had just widened to cover exactly that
  // imported case. Half 1 made the breakage visible; this is what stops it being written.
  //
  // Over-approximate on purpose: a name is claimed if *any* file in the scan declares it, even one
  // that will never import the extraction. tflw's action namespace is per-file, so this can dedupe
  // a name that would not actually have collided — and the cost of that is one suffix (`post orders
  // 2`), against a suite that does not check as the cost of getting it wrong the other way.
  //
  // It cannot be complete, and half 3 is why that is acceptable: an `import` reaching a file outside
  // the scanned set is invisible here, so `refactor apply` re-checks its own output before writing
  // rather than trusting this to have seen everything.
  const usedNames = new Set<string>(entries.flatMap((e) => e.program.actions.map((a) => a.name)));
  const hints: ReuseHint[] = [];
  for (const draft of drafts) {
    // Name first (it's in the rendered source), but claim it only if the hint survives, so a
    // dropped hint doesn't push a later one to "post notes 2".
    const actionName = nextFreeActionName(draft.actionName, usedNames);
    // `M247-03` (`G6`): a window that names an `element` needs the extracted file to import what
    // declares it — or it is not offered at all, when no single shared file can (below).
    const imports = importsFor(draft, entries, `shared/${kebab(actionName)}.tflw`);
    if (imports === null) continue;
    if (!actionIsSelfContained(renderActionSource(actionName, draft, imports))) continue;
    usedNames.add(actionName);
    hints.push(finalizeHint(`RF${String(hints.length + 1).padStart(3, '0')}`, actionName, draft, imports));
  }
  return hints;
}

/**
 * `M247-03` (`G6`): the `import` lines an extracted action needs for the `element` names its window
 * uses, and for the actions it calls (`M282`), or `null` when the window cannot be extracted faithfully.
 *
 * A name resolves the way the checker resolves it — the file's own declarations, then each file it
 * imports (`elements.ts`). Every occurrence must reach the **same** declaring file, and that file
 * must not be the occurrence's own: an action cannot import a test file's private declarations,
 * and two occurrences whose `badge` means two different selectors are not one sequence, however
 * alike they read. Either case drops the hint rather than offering one the checker would refuse —
 * `M195-01`'s rule, which this reopened the first time a file gained a second kind of imported name.
 */
function importsFor(draft: DraftHint, entries: readonly SuiteEntry[], actionFile: string): string[] | null {
  const wanted = [
    ...[...new Set(elementRefs(draft.templateSteps).map((ref) => ref.value.value))].map((name) => (p: Program): boolean => (p.elements ?? []).some((e) => e.name === name)),
    ...[...new Set(callExprs(draft.templateSteps).map((call: CallExpr) => call.name))].map((name) => (p: Program): boolean => p.actions.some((a) => a.name === name)),
  ];
  if (wanted.length === 0) return [];
  const byPath = new Map(entries.map((e) => [e.path, e]));
  const declaringFiles = new Set<string>();
  for (const declares of wanted) {
    let declaredIn: string | undefined;
    for (const occ of draft.occurrences) {
      const entry = byPath.get(occ.path);
      if (!entry) return null;
      if (declares(entry.program)) return null;
      const from = entry.program.imports
        .map((imp) => joinPosix(dirnamePosix(entry.path), imp.path.value))
        .find((path) => {
          const program = byPath.get(path)?.program;
          return program !== undefined && declares(program);
        });
      if (from === undefined) return null;
      if (declaredIn !== undefined && declaredIn !== from) return null;
      declaredIn = from;
    }
    declaringFiles.add(declaredIn!);
  }
  return [...declaringFiles].sort().map((file) => relativePosix(dirnamePosix(actionFile), file));
}

/** Posix path helpers over the cwd-relative display paths `SuiteEntry` carries. The language
 *  package has no `node:path` dependency, and these paths are always `/`-separated here. */
export function dirnamePosix(path: string): string {
  const i = path.replace(/\\/g, '/').lastIndexOf('/');
  return i === -1 ? '.' : path.replace(/\\/g, '/').slice(0, i);
}
export function joinPosix(dir: string, rel: string): string {
  const out: string[] = dir === '.' ? [] : dir.split('/');
  for (const part of rel.replace(/\\/g, '/').split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') out.pop();
    else out.push(part);
  }
  return out.join('/');
}
export function relativePosix(fromDir: string, to: string): string {
  const a = fromDir === '.' ? [] : fromDir.split('/');
  const b = to.split('/');
  let i = 0;
  while (i < a.length && i < b.length - 1 && a[i] === b[i]) i++;
  const up = a.slice(i).map(() => '..');
  const rel = [...up, ...b.slice(i)].join('/');
  return up.length === 0 ? `./${rel}` : rel;
}

/** Does the action this hint proposes stand on its own — parse, and resolve every variable it
 * references against nothing but its own parameters? A generated action that doesn't parse is
 * likewise not offered: a proposal the user cannot apply cleanly is worse than no proposal. */
export function actionIsSelfContained(actionSource: string): boolean {
  const lexed = lex(actionSource);
  if (lexed.diagnostics.some((d) => d.severity === 'error')) return false;
  const parsed = parse(lexed.tokens);
  if (parsed.diagnostics.some((d) => d.severity === 'error')) return false;
  return checkUnknownVariables(parsed.program).length === 0;
}

/** First unused `base`, `base 2`, `base 3`, … — pure, so a caller that may yet discard the name
 * (the backstop above) doesn't consume it. Param names only; see `nextFreeActionName`. */
function nextFreeName(base: string, used: ReadonlySet<string>): string {
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}

/**
 * The same, for an **action** name — `base`, `base v2`, `base v3`, … — because `base 2` is not one.
 *
 * Found by half 2 (M97c/D143) the moment seeding made deduping common: `action post orders 2()`
 * does not parse. An action name is a run of words and `2` is a number token, so the parser stops
 * with ``TF010: expected `(` after the action name, found `2` `` — and `actionIsSelfContained`,
 * which parses the action a hint would write and drops the hint if it doesn't, was silently
 * swallowing every renamed proposal. The suffix was reachable before this milestone (two hints in
 * one scan proposing one name), so the second of those two hints has been vanishing rather than
 * being offered under a second name for as long as the reuse pass has existed. It never surfaced
 * because a dropped hint looks exactly like a sequence that wasn't duplicated.
 *
 * `nextFreeName` keeps the numeric form: its other caller is param names, which are camel-cased
 * with spaces stripped immediately afterwards (`role 2` → `role2`), where it is already valid.
 */
function nextFreeActionName(base: string, used: ReadonlySet<string>): string {
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base} v${n}`)) n++;
  return `${base} v${n}`;
}

/** `nextFreeName` plus the claim — for param names, which are always kept once generated. */
function dedupeName(base: string, used: Set<string>): string {
  const name = nextFreeName(base, used);
  used.add(name);
  return name;
}

// ---------------------------------------------------------------------------
// Building a hint from a cluster of matching windows
// ---------------------------------------------------------------------------

export interface DraftHint {
  readonly length: number;
  readonly occurrences: readonly ReuseOccurrence[];
  readonly actionName: string;
  readonly params: readonly string[];
  readonly gives: string | null;
  /** occurrence 0's own steps + owning entry — the render template. */
  readonly templateEntry: SuiteEntry;
  readonly templateSteps: readonly Step[];
  /** Parallel to `templateSteps`: per step, per literal (in `analyzeStep` traversal order), the
   * param name it became, or `null` if this slot was identical across every occurrence (so it
   * stays a literal in the extracted action). */
  readonly templateParamNames: readonly (readonly (string | null)[])[];
}

function buildHint(slots: readonly TestSlot[], length: number, occs: readonly WindowOcc[]): DraftHint {
  const stepsOf = (occ: WindowOcc): readonly Step[] => slots[occ.slotIdx]!.test.body.slice(occ.start, occ.start + length);
  const literalsOf = (occ: WindowOcc): readonly Literals[] => slots[occ.slotIdx]!.analyses.slice(occ.start, occ.start + length).map((a) => a!.literals);
  const sourceOf = (occ: WindowOcc): string => slots[occ.slotIdx]!.entry.source;

  const perOccLiterals = occs.map((occ) => literalsOf(occ));
  const perOccTexts: string[][] = occs.map((occ, occIdx) => {
    const src = sourceOf(occ);
    const flat: string[] = [];
    for (const stepLits of perOccLiterals[occIdx]!) for (const lit of stepLits) flat.push(src.slice(lit.span.start.offset, lit.span.end.offset));
    return flat;
  });
  const flatHints: string[] = [];
  for (const stepLits of perOccLiterals[0]!) for (const lit of stepLits) flatHints.push(lit.hint);

  const slotCount = flatHints.length;
  // A parameter cannot be called what the steps themselves bind: the `let` would overwrite it.
  const usedParamNames = new Set<string>(boundBy(stepsOf(occs[0]!)));
  const flatParamNames: (string | null)[] = [];
  for (let i = 0; i < slotCount; i++) {
    const texts = perOccTexts.map((t) => t[i]!);
    const allSame = texts.every((t) => t === texts[0]);
    if (allSame) {
      flatParamNames.push(null);
    } else {
      const base = camelize(flatHints[i] ?? '') || `param${i + 1}`;
      flatParamNames.push(dedupeName(base, usedParamNames).replace(/ /g, ''));
    }
  }
  const params = flatParamNames.filter((n): n is string => n !== null);

  // Reshape the flat per-slot decision back into [stepIdx][literalIdxWithinStep], matching
  // `perOccLiterals[0]`'s own nesting (both built by the same traversal order).
  let flatCursor = 0;
  const templateParamNames: (string | null)[][] = perOccLiterals[0]!.map((stepLits) => stepLits.map(() => flatParamNames[flatCursor++]!));

  const occurrences: ReuseOccurrence[] = occs.map((occ, occIdx) => {
    const steps = stepsOf(occ);
    const first = steps[0]!;
    const end = stepEnd(sourceOf(occ), steps[steps.length - 1]!);
    const args: string[] = [];
    for (let i = 0; i < slotCount; i++) if (flatParamNames[i] !== null) args.push(perOccTexts[occIdx]![i]!);
    return {
      path: slots[occ.slotIdx]!.entry.path,
      testName: slots[occ.slotIdx]!.test.name.value,
      startLine: first.span.start.line,
      endLine: end.line,
      span: { start: first.span.start, end },
      args,
      keeps: occ.keeps,
    };
  });

  return {
    length,
    occurrences,
    actionName: proposeActionName(stepsOf(occs[0]!)),
    params,
    gives: occs.find((o) => o.keeps !== null)?.keeps ?? null,
    templateEntry: slots[occs[0]!.slotIdx]!.entry,
    templateSteps: stepsOf(occs[0]!),
    templateParamNames,
  };
}

function finalizeHint(id: string, actionName: string, draft: DraftHint, imports: readonly string[] = []): ReuseHint {
  const actionFile = `shared/${kebab(actionName)}.tflw`;
  const actionSource = renderActionSource(actionName, draft, imports);
  const occurrences = draft.occurrences;
  const diffPreview = renderDiffPreview(id, actionName, actionFile, draft.length, occurrences, draft.params, draft.gives);
  return { id, length: draft.length, occurrences, actionName, params: draft.params, gives: draft.gives, actionFile, actionSource, diffPreview };
}

/** camelCase from free text: strip non-alnum, lowercase-first-word + capitalize the rest. */
export function camelize(text: string): string {
  const words = text
    .split(/[^a-zA-Z0-9]+/)
    .filter((w) => w.length > 0)
    .map((w) => w.toLowerCase());
  if (words.length === 0) return '';
  return words[0] + words
    .slice(1)
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join('');
}

/** kebab-case from a space-separated action name, for its `shared/<slug>.tflw` file name. */
export function kebab(actionName: string): string {
  return actionName
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 0)
    .join('-');
}

function proposeActionName(steps: readonly Step[]): string {
  for (let i = steps.length - 1; i >= 0; i--) {
    const s = steps[i]!;
    if (s.type === 'ClickStmt') return words(s.locator.value.value);
  }
  for (const s of steps) {
    if (s.type === 'ApiStep') return words(`${s.method} ${lastPathSegment(s.path.raw)}`);
  }
  for (const s of steps) {
    if (s.type === 'OpenStmt') return words(lastPathSegment(s.path.value));
  }
  return 'shared steps';
}

function lastPathSegment(raw: string): string {
  const clean = raw
    .split('?')[0]!
    .replace(/\{[^}]*\}/g, '')
    .replace(/\/+$/, '');
  const parts = clean.split('/').filter((p) => p.length > 0);
  return parts[parts.length - 1] ?? 'root';
}

const STATEMENT_KEYWORD_SET: ReadonlySet<string> = new Set(STATEMENT_KEYWORDS);

function words(text: string): string {
  const w = text
    .split(/[^a-zA-Z0-9]+/)
    .filter((p) => p.length > 0)
    .map((p) => p.toLowerCase());
  if (w.length === 0) return 'shared steps';
  // A bare `CallStmt`'s call site is just `<name>(...)` as a standalone step — if the generated
  // name's first word happens to be a real statement keyword (most reliably reachable via the
  // `OpenStmt` fallback above, whose source path segment can itself be a word like "open", but
  // also possible from a `ClickStmt`'s own user-facing locator text, e.g. a button literally
  // labeled "Close panel"), the parser's statement dispatcher greedily routes on that leading
  // word and never considers "this might be a call to a user action" — `open products()` fails
  // to parse the same way a hand-written one would (TF010, "expected a path to open"). Found via
  // M7 acceptance running `tflw refactor apply` against a real extraction whose only `OpenStmt`
  // opened `/products/{id}` (testFlow-tests' webv2-storefront.tflw). "the" is never a statement
  // keyword, so prefixing with it always produces a parseable call site.
  if (STATEMENT_KEYWORD_SET.has(w[0]!)) return ['the', ...w].join(' ');
  return w.join(' ');
}

// ---------------------------------------------------------------------------
// Rendering — the extracted action + call-site text
// ---------------------------------------------------------------------------

/** Splice occurrence 0's own source text verbatim, replacing every literal that became a
 * parameter with `{paramName}` — everything else (structural text, identical literals, original
 * spacing/quoting) is copied through byte-for-byte. */
export function renderActionSource(actionName: string, draft: DraftHint, imports: readonly string[] = []): string {
  const { templateEntry, templateSteps, templateParamNames, params } = draft;
  const first = templateSteps[0]!;
  const last = templateSteps[templateSteps.length - 1]!;
  // Start from the *line* containing the first step, not its token offset — every other line in
  // this slice carries its own real leading whitespace (it's a full line), so the first one must
  // too, or `normalizeIndent`'s min-indent calc sees a bogus 0 and double-indents everything else.
  const startOff = lineStartOffset(templateEntry.source, first.span.start.offset);
  const endOff = stepEnd(templateEntry.source, last).offset;

  const replacements: { start: number; end: number; text: string }[] = [];
  templateSteps.forEach((step, i) => {
    (analyzeStep(step)?.literals ?? []).forEach((lit, j) => {
      const paramName = templateParamNames[i]![j];
      if (paramName !== null) replacements.push({ start: lit.span.start.offset, end: lit.span.end.offset, text: `{${paramName}}` });
    });
  });
  replacements.sort((a, b) => a.start - b.start);

  let body = '';
  let cursor = startOff;
  for (const r of replacements) {
    body += templateEntry.source.slice(cursor, r.start);
    body += r.text;
    cursor = r.end;
  }
  body += templateEntry.source.slice(cursor, endOff);

  const bodyLines = normalizeIndent(body.split('\n'));
  const head = imports.length === 0 ? [] : [...imports.map((path) => `import "${path}"`), ''];
  return [...head, `action ${actionName}(${params.join(', ')})`, ...bodyLines, ...(draft.gives === null ? [] : [`  give ${draft.gives}`])].join('\n') + '\n';
}

/** Re-indent a block of source lines to a flat 2-space single level, regardless of how deeply
 * they were originally nested (a window is always top-level test-body steps by construction, but
 * this keeps `renderActionSource` correct even if that ever changes). */
function normalizeIndent(lines: readonly string[]): string[] {
  const nonEmpty = lines.filter((l) => l.trim().length > 0);
  const minIndent = nonEmpty.length > 0 ? Math.min(...nonEmpty.map((l) => l.length - l.trimStart().length)) : 0;
  return lines.map((l) => (l.trim().length === 0 ? '' : '  ' + l.slice(minIndent)));
}

function renderCallLine(actionName: string, occ: Pick<ReuseOccurrence, 'args' | 'keeps'>): string {
  return `${occ.keeps === null ? '' : `let ${occ.keeps} = `}${actionName}(${occ.args.join(', ')})`;
}

function renderDiffPreview(
  id: string,
  actionName: string,
  actionFile: string,
  length: number,
  occurrences: readonly ReuseOccurrence[],
  params: readonly string[],
  gives: string | null,
): string {
  const lines: string[] = [];
  lines.push(`reuse[${id}]: ${occurrences.length} occurrences of a similar ${length}-step sequence`);
  for (const occ of occurrences) lines.push(`  --> ${occ.path}:${occ.startLine} (test "${occ.testName}")`);
  lines.push(`  = proposed: action ${actionName}(${params.join(', ')}) in ${actionFile}${gives === null ? '' : ` (gives ${gives})`}`);
  for (const occ of occurrences) lines.push(`  = call site: ${renderCallLine(actionName, occ)}`);
  lines.push(`  = apply: tflw refactor apply ${id}`);
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Source-splice helpers for `tflw refactor apply` (CLI-side I/O lives in the CLI package; this
// stays pure so it's directly unit-testable here).
// ---------------------------------------------------------------------------

function lineStartOffset(source: string, offset: number): number {
  const i = source.lastIndexOf('\n', offset - 1);
  return i === -1 ? 0 : i + 1;
}

/** Where a step's own text ends. The span of a step with lines under it runs on to the next step, over the blank lines and the
 *  comment that belong to that one; a comment set deeper than the step is still the block's. */
export function stepEnd(source: string, step: Step): Span['end'] {
  const from = lineStartOffset(source, step.span.start.offset);
  const lines = source.slice(from, step.span.end.offset).split('\n');
  const indent = step.span.start.column - 1;
  while (lines.length > 1 && /^\s*(#|$)/.test(lines.at(-1)!) && (lines.at(-1)!.trim() === '' || lines.at(-1)!.search(/\S/) <= indent)) lines.pop();
  const last = lines.at(-1)!.trimEnd();
  const offset = from + lines.slice(0, -1).reduce((n, l) => n + l.length + 1, 0) + last.length;
  return { offset, line: step.span.start.line + lines.length - 1, column: last.length + 1 };
}

function lineEndOffset(source: string, offset: number): number {
  const i = source.indexOf('\n', offset);
  return i === -1 ? source.length : i + 1;
}

/** The exact `[start, end)` byte range (whole lines, trailing newline included) an occurrence's
 * call site replaces, plus the replacement text itself (original indentation preserved). Multiple
 * occurrences in the same file must be applied in descending `start` order so earlier edits don't
 * shift later offsets. */
export function renderCallSiteReplacement(actionName: string, occurrence: ReuseOccurrence, source: string): { readonly start: number; readonly end: number; readonly text: string } {
  const start = lineStartOffset(source, occurrence.span.start.offset);
  const end = lineEndOffset(source, occurrence.span.end.offset);
  const indent = ' '.repeat(occurrence.span.start.column - 1);
  return { start, end, text: `${indent}${renderCallLine(actionName, occurrence)}\n` };
}

/** Offset to insert a new `import "…"` line at, for a file that needs one to reach a freshly
 * extracted action (`tflw refactor apply`) — right after the last existing import's line, or at
 * the very top if the file has none yet. */
export function importInsertionOffset(program: Program, source: string): number {
  if (program.imports.length === 0) return 0;
  const last = program.imports[program.imports.length - 1]!;
  return lineEndOffset(source, last.span.end.offset);
}
