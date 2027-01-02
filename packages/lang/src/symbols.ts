// Symbol collection for the LSP (PLAN_M13_LSP.md, PLAN_ENTERPRISE.md decision 17): a lazily-built
// def/ref table that `packages/lsp-server` walks for hover, go-to-definition, autocomplete
// (symbol-name source), and rename. Kept in `@tflw/lang` alongside `checker.ts` — same "no I/O,
// single source of truth for language-level facts" invariant, and reuses `checkUnknownVariables`'s
// exact scope-walking rules (checker.ts:206-215): before/after-file hooks isolated; before/after-
// each hooks share the wrapped test's scope; each action isolated, seeded by its own params;
// inline table columns bound per-test; file-backed tables skipped statically (their columns aren't
// known until the file is read at runtime).
//
// `TestDecl.sessions`, `ActionDecl.params`, and `InlineDataTable.columns` are plain `string[]` with
// no per-element span (ast.ts) — closed here with `findIdentifierSpans`, a windowed re-lex of the
// original source text, rather than an AST/parser schema change (smaller blast radius: no existing
// consumer of these fields — `checker.ts`, `runtime/interpreter.ts` — needs to change). The same
// technique also recovers a precise span for `LetStmt.name`/`CaptureStmt.name`/`SessionDecl.name`,
// which have the identical no-per-name-span gap but weren't called out in the original research
// (needed for decision 17.5's rename-of-captured-variables scope). Each caller passes a *tight*
// window (the def's own header text, never the full body) so the identifier search can never
// wander into an unrelated later occurrence of the same text.

import type {
  ApiBody,
  ApiRequestSpec,
  CallExpr,
  ConfigFile,
  ExpectStmt,
  NetworkRequestRef,
  PathExpr,
  PathSegment,
  Program,
  Step,
  StringLit,
  StringPart,
  Subject,
  Value,
} from './ast.js';
import type { Position, Span, Token } from './token.js';
import { lex } from './lexer.js';
import { parseStringParts } from './parser.js';
import { callExprs, elementRefs } from './elements.js';

export type SymbolKind = 'variable' | 'session' | 'signer' | 'action' | 'param' | 'importedAction' | 'element';

export interface SymbolDef {
  readonly name: string;
  readonly kind: SymbolKind;
  /** Span of just the defining identifier (never the whole enclosing statement/decl). */
  readonly span: Span;
  readonly scopeId: string;
}

export interface SymbolRef {
  readonly name: string;
  readonly kind: SymbolKind;
  /** Span of just the referencing identifier/name portion. */
  readonly span: Span;
  readonly scopeId: string;
  /** The resolving def's span, when found within this same collection pass (same file, same
   * scope). Undefined for a call to an imported action / JS helper or an unresolved reference —
   * `packages/lsp-server`'s cross-file layer resolves those separately (PLAN_M13_LSP.md decision 5). */
  readonly defSpan?: Span;
}

export interface SymbolTable {
  readonly defs: readonly SymbolDef[];
  readonly refs: readonly SymbolRef[];
}

/**
 * Locate the spans of `names` (in order) inside `source.slice(parentSpan.start.offset,
 * parentSpan.end.offset)`, by re-lexing that substring and greedily matching identifier tokens by
 * value, left to right. Returns `null` for any name it can't find. Callers are responsible for
 * passing a window tight enough that the match can't be ambiguous (see call sites below) — this
 * is a deliberately simple, conservative helper, not a general-purpose scope resolver: a name that
 * coincidentally repeats *inside* an already-tight window (e.g. a parameter named the same as one
 * of the action's own name words) can still resolve to the wrong occurrence. Acceptable for v1,
 * same conservative-approximation spirit as `checker.ts`'s `checkUnknownVariables`.
 */
export function findIdentifierSpans(source: string, parentSpan: Span, names: readonly string[]): (Span | null)[] {
  if (names.length === 0) return [];
  const { tokens } = lex(source.slice(parentSpan.start.offset, parentSpan.end.offset));
  const idents = tokens.filter((t) => t.type === 'ident');
  const results: (Span | null)[] = [];
  let cursor = 0;
  for (const name of names) {
    let matchIndex = -1;
    for (let i = cursor; i < idents.length; i++) {
      if (idents[i]!.value === name) {
        matchIndex = i;
        break;
      }
    }
    if (matchIndex === -1) {
      results.push(null);
      continue;
    }
    cursor = matchIndex + 1;
    results.push(offsetSpan(idents[matchIndex]!.span, parentSpan.start));
  }
  return results;
}

/** Find the first token of `type` inside `span`'s source text, if any, translated back to absolute
 * source coordinates. Used to anchor a tighter window (e.g. "just after `(`") before an identifier
 * search, so the search text never includes unrelated words that could collide by value. */
function findTokenSpan(source: string, span: Span, type: Token['type']): Span | null {
  const { tokens } = lex(source.slice(span.start.offset, span.end.offset));
  const tok = tokens.find((t) => t.type === type);
  return tok ? offsetSpan(tok.span, span.start) : null;
}

/** The words of a call's name, up to its `(`. */
export function callNameSpan(call: CallExpr, source: string): Span {
  return { start: call.span.start, end: findTokenSpan(source, call.span, 'lparen')?.start ?? call.span.end };
}

function offsetSpan(span: Span, base: Position): Span {
  return { start: offsetPosition(span.start, base), end: offsetPosition(span.end, base) };
}

function offsetPosition(pos: Position, base: Position): Position {
  if (pos.line === 1) {
    return { offset: base.offset + pos.offset, line: base.line, column: base.column + pos.column - 1 };
  }
  return { offset: base.offset + pos.offset, line: base.line + pos.line - 1, column: pos.column };
}

// ---- program (test-file) symbols -------------------------------------------

/**
 * Collect every symbol def/ref reachable from `program`'s tests, hooks, and actions. `source` must
 * be the exact text `program` was parsed from (spans are offsets into it). Mirrors
 * `checker.ts#checkUnknownVariables`'s traversal, upgraded from a name-only `Set<string>` to a
 * `Map<string, Span>` so every reference can carry its resolving def's span.
 */
export function collectSymbols(program: Program, source: string): SymbolTable {
  const defs: SymbolDef[] = [];
  const refs: SymbolRef[] = [];
  const defKeys = new Set<string>();

  const pushDef = (def: SymbolDef): void => {
    const key = `${def.kind}:${def.span.start.offset}`;
    if (defKeys.has(key)) return;
    defKeys.add(key);
    defs.push(def);
  };

  // Action defs are collected up front (order-independent) so `CallExpr` refs anywhere in the file
  // — including inside another action's body, or a hook that runs before the action is "seen" in
  // declaration order — can resolve against them.
  const actionDefs = new Map<string, SymbolDef>();
  for (const action of program.actions) {
    const headerEnd = action.body[0]?.span.start ?? action.span.end;
    const nameSpans = findIdentifierSpans(source, { start: action.span.start, end: headerEnd }, action.name.split(' '));
    const first = nameSpans.find((s): s is Span => s !== null);
    const last = [...nameSpans].reverse().find((s): s is Span => s !== null);
    if (!first || !last) continue;
    const def: SymbolDef = { name: action.name, kind: 'action', span: { start: first.start, end: last.end }, scopeId: 'file' };
    pushDef(def);
    actionDefs.set(action.name, def);
  }

  // `M247` `D` (`D1356`) — an element's name is a def with its own span, and every bare-name
  // reference is a ref whose span is exactly the name (the parser gave it the token's span). A ref
  // with no local def is resolved across files by the LSP, as an unresolved `action` call is.
  const elementDefs = new Map<string, SymbolDef>();
  for (const e of program.elements ?? []) {
    const def: SymbolDef = { name: e.name, kind: 'element', span: e.nameSpan, scopeId: 'file' };
    pushDef(def);
    if (!elementDefs.has(e.name)) elementDefs.set(e.name, def);
  }
  for (const ref of elementRefs(program)) {
    const def = elementDefs.get(ref.value.value);
    refs.push({ name: ref.value.value, kind: 'element', span: ref.span, scopeId: 'file', ...(def ? { defSpan: def.span } : {}) });
  }

  const beforeEachHooks = program.hooks.filter((h) => h.scope === 'each' && h.when === 'before');
  const afterEachHooks = program.hooks.filter((h) => h.scope === 'each' && h.when === 'after');
  const fileHooks = program.hooks.filter((h) => h.scope === 'file');

  // `G3` (`D1382`): `before file` hooks share one scope, and what it binds is read, read-only, by
  // every test, each-scope hook and `after file` — so a `{coupon}` in a test resolves to the
  // `before file` line that made it. `after file` starts from a copy and binds into its own.
  const fileBound = new Map<string, Span>();
  for (const hook of fileHooks.filter((h) => h.when === 'before')) {
    const scopeId = `hook:${hook.when}:${hook.span.start.offset}`;
    walkSteps(hook.body, fileBound, scopeId, source, actionDefs, pushDef, refs);
  }
  const afterFileBound = new Map<string, Span>(fileBound);
  for (const hook of fileHooks.filter((h) => h.when === 'after')) {
    const scopeId = `hook:${hook.when}:${hook.span.start.offset}`;
    walkSteps(hook.body, afterFileBound, scopeId, source, actionDefs, pushDef, refs);
  }

  for (const test of program.tests) {
    // Same skip as checkUnknownVariables: a file-backed table's columns aren't known statically. The
    // names of actions are, and a rename that missed the calls in such a test would break it (`M282`).
    if (test.table && test.table.type === 'FileDataTable') {
      for (const call of callExprs(test)) {
        const def = actionDefs.get(call.name);
        refs.push({ name: call.name, kind: 'action', span: callNameSpan(call, source), scopeId: `test:${test.span.start.offset}`, ...(def ? { defSpan: def.span } : {}) });
      }
      continue;
    }

    const scopeId = `test:${test.span.start.offset}`;
    const bound = new Map<string, Span>(fileBound);

    if (test.table) {
      const table = test.table;
      const headerEnd = table.rows[0]?.[0]?.span.start ?? table.span.end;
      const colSpans = findIdentifierSpans(source, { start: table.span.start, end: headerEnd }, table.columns);
      table.columns.forEach((col, i) => {
        const span = colSpans[i] ?? table.span;
        bound.set(col, span);
        pushDef({ name: col, kind: 'variable', span, scopeId });
      });
    }

    if (test.sessions.length > 0) {
      // M50 (D93-D95): a workload-bearing test's `ramp to …`/`threshold` lines
      // interleave with its body in source order, all parsed out of the same indented block
      // (`parser.ts`'s `parseTestBody`, formerly `parseScenarioDecl`'s own loop) — so
      // `body[0]` isn't a safe header-end boundary there the way it is for a functional test.
      // `workload` always follows the `as` clause directly, so its own span start is the exact
      // boundary instead (mirrors the pre-M50 `scenario` branch this loop absorbed).
      const headerEnd = test.workload ? test.workload.span.start : test.body[0]?.span.start ?? test.span.end;
      const sessionSpans = findIdentifierSpans(source, { start: test.name.span.end, end: headerEnd }, test.sessions);
      test.sessions.forEach((s, i) => {
        refs.push({ name: s, kind: 'session', span: sessionSpans[i] ?? test.span, scopeId });
      });
    }

    // A workload-bearing test doesn't share scope with `before`/`after each` hooks the way a
    // functional test does (mirrors `checkUnknownVariables`'s identical split, checker.ts) —
    // carried over from the pre-M50 `scenario` branch this loop absorbed, which never walked
    // hooks against a scenario body either.
    if (!test.workload) {
      for (const hook of beforeEachHooks) walkSteps(hook.body, bound, scopeId, source, actionDefs, pushDef, refs);
    }
    walkSteps(test.body, bound, scopeId, source, actionDefs, pushDef, refs);
    if (!test.workload) {
      for (const hook of afterEachHooks) walkSteps(hook.body, bound, scopeId, source, actionDefs, pushDef, refs);
    }
  }

  for (const action of program.actions) {
    const scopeId = `action:${action.span.start.offset}`;
    const bound = new Map<string, Span>();
    const headerEnd = action.body[0]?.span.start ?? action.span.end;
    const lparen = findTokenSpan(source, { start: action.span.start, end: headerEnd }, 'lparen');
    const paramWindow = { start: lparen ? lparen.end : action.span.start, end: headerEnd };
    const paramSpans = findIdentifierSpans(source, paramWindow, action.params);
    action.params.forEach((p, i) => {
      const span = paramSpans[i] ?? action.span;
      bound.set(p, span);
      pushDef({ name: p, kind: 'param', span, scopeId });
    });
    walkSteps(action.body, bound, scopeId, source, actionDefs, pushDef, refs);
  }

  // A call that resolved to no in-file `action` keeps `kind: 'action'` — deliberately, and this is
  // the second attempt (`M125e`, `FU-24`, D279a). The first re-labelled those refs `importedAction`
  // here, which reads as the obvious home for it: the distinguishing fact is computed one
  // expression away, where `walkValue` looks the name up in `actionDefs` to fill `defSpan` and
  // writes `kind: 'action'` regardless.
  //
  // It broke go-to-definition and cross-file rename, for exactly the calls it set out to describe.
  // `SymbolKind` is an **identity key**, not a display label: `definition.ts` asks
  // `ref.kind === 'action'` to decide a call needs cross-file resolution, and
  // `findCrossFileRenameEdits` matches `(kind, name)` pairs across the workspace. Splitting one
  // identity in two for a presentation reason silently made both of those miss — with no type
  // error anywhere, since both halves are valid `SymbolKind` values.
  //
  // So the label is derived where it is displayed (`hover.ts`'s `refLabel`), from the two facts
  // that are already in hand there: no `defSpan`, in a file that imports names from elsewhere.
  return { defs, refs };
}

// ---- config (tflw.config) symbols ------------------------------------------

/**
 * Collect session defs (+ refs inside their bodies) from `tflw.config`. `source` must be the exact
 * text `config` was parsed from. A `TestDecl.sessions` ref (collected separately by
 * `collectSymbols`, since it lives in a different file) resolves against this table's `session`
 * defs — cross-file, so it's `packages/lsp-server`'s job to join the two, not this function's.
 */
export function collectConfigSymbols(config: ConfigFile, source: string): SymbolTable {
  const defs: SymbolDef[] = [];
  const refs: SymbolRef[] = [];
  const defKeys = new Set<string>();

  const pushDef = (def: SymbolDef): void => {
    const key = `${def.kind}:${def.span.start.offset}`;
    if (defKeys.has(key)) return;
    defKeys.add(key);
    defs.push(def);
  };

  // `M246` — a signer's name is a def, and a session's `signed with` is a ref to one in this file.
  for (const signer of config.signers ?? []) pushDef({ name: signer.name, kind: 'signer', span: signer.nameSpan, scopeId: 'config' });
  for (const session of config.sessions) {
    if (session.signer) {
      const def = (config.signers ?? []).find((sg) => sg.name === session.signer!.name);
      refs.push({ name: session.signer.name, kind: 'signer', span: session.signer.span, scopeId: 'config', ...(def ? { defSpan: def.nameSpan } : {}) });
    }
  }
  for (const session of config.sessions) {
    const headerEnd = session.oauth2 ? session.oauth2.span.start : session.oauth2Code ? session.oauth2Code.span.end : (session.body[0]?.span.start ?? session.span.end);
    const [nameSpan] = findIdentifierSpans(source, { start: session.span.start, end: headerEnd }, [session.name]);
    pushDef({ name: session.name, kind: 'session', span: nameSpan ?? session.span, scopeId: 'config' });

    const scopeId = `session:${session.span.start.offset}`;
    const bound = new Map<string, Span>();
    // Session bodies never call user actions (SPEC §3.3 — no `import`/`action` in the config
    // dialect), so `CallExpr`s here (rare — realistically none) never resolve to an in-file def.
    walkSteps(session.body, bound, scopeId, source, new Map(), pushDef, refs);
    if (session.oauth2) {
      walkValue(session.oauth2.tokenUrl, bound, scopeId, source, new Map(), refs);
      walkValue(session.oauth2.clientId, bound, scopeId, source, new Map(), refs);
      walkValue(session.oauth2.clientSecret, bound, scopeId, source, new Map(), refs);
      if (session.oauth2.scope) walkValue(session.oauth2.scope, bound, scopeId, source, new Map(), refs);
    }
    if (session.oauth2Code) {
      const c = session.oauth2Code;
      for (const v of [c.authorizeUrl, c.tokenUrl, c.clientId, c.clientSecret, c.redirect, c.scope]) if (v) walkValue(v, bound, scopeId, source, new Map(), refs);
    }
  }

  return { defs, refs };
}

// ---- shared step/value walkers (mirror checker.ts's checkStepSequence/checkValue) -------------

function walkSteps(
  steps: readonly Step[],
  bound: Map<string, Span>,
  scopeId: string,
  source: string,
  actionDefs: Map<string, SymbolDef>,
  pushDef: (def: SymbolDef) => void,
  refs: SymbolRef[],
): void {
  for (const step of steps) {
    switch (step.type) {
      case 'ApiStep':
        walkApiRequestSpec(step, bound, scopeId, source, actionDefs, refs);
        break;
      case 'ExpectStmt':
        walkExpectStmt(step, bound, scopeId, source, actionDefs, refs);
        break;
      case 'LetStmt': {
        walkValue(step.value, bound, scopeId, source, actionDefs, refs);
        const window = { start: step.span.start, end: step.value.span.start };
        const [nameSpan] = findIdentifierSpans(source, window, [step.name]);
        const span = nameSpan ?? step.span;
        pushDef({ name: step.name, kind: 'variable', span, scopeId });
        bound.set(step.name, span);
        break;
      }
      case 'CaptureStmt': {
        walkSubject(source, step.subject, bound, scopeId, refs);
        const window = { start: step.subject.span.end, end: step.span.end };
        const [nameSpan] = findIdentifierSpans(source, window, [step.name]);
        const span = nameSpan ?? step.span;
        pushDef({ name: step.name, kind: 'variable', span, scopeId });
        bound.set(step.name, span);
        break;
      }
      case 'WaitUntilApiStmt':
        walkApiRequestSpec(step.request, bound, scopeId, source, actionDefs, refs);
        for (const expect of step.expects) walkExpectStmt(expect, bound, scopeId, source, actionDefs, refs);
        break;
      case 'GiveStmt':
        walkValue(step.value, bound, scopeId, source, actionDefs, refs);
        break;
      case 'CallStmt':
        walkValue(step.call, bound, scopeId, source, actionDefs, refs);
        break;
      case 'HeaderStmt':
        walkStringLit(source, step.name, bound, scopeId, refs);
        walkValue(step.value, bound, scopeId, source, actionDefs, refs);
        break;
      // -- browser steps (M3a-M3e) — mirrors checker.ts's checkStepSequence case-for-case --
      case 'OpenStmt':
        walkStringLit(source, step.path, bound, scopeId, refs);
        break;
      case 'ClickStmt':
      case 'HoverStmt':
      case 'ScrollStmt':
      case 'UntickStmt':
      case 'TickStmt':
        walkStringLit(source, step.locator.value, bound, scopeId, refs);
        break;
      case 'FillStmt':
        walkStringLit(source, step.locator.value, bound, scopeId, refs);
        walkValue(step.value, bound, scopeId, source, actionDefs, refs);
        break;
      case 'FillFormStmt':
        for (const row of step.rows) {
          walkStringLit(source, row.field, bound, scopeId, refs);
          walkValue(row.value, bound, scopeId, source, actionDefs, refs);
        }
        break;
      case 'SelectStmt':
        walkStringLit(source, step.locator.value, bound, scopeId, refs);
        walkValue(step.value, bound, scopeId, source, actionDefs, refs);
        break;
      case 'PressStmt':
        walkStringLit(source, step.keys, bound, scopeId, refs);
        if (step.locator) walkStringLit(source, step.locator.value, bound, scopeId, refs);
        break;
      case 'WithinBlock':
        walkStringLit(source, step.locator.value, bound, scopeId, refs);
        // Shares the enclosing scope, same as checker.ts's WithinBlock case (a resolution-scoping
        // construct, not a new variable scope) — `bound` threaded through, not copied.
        walkSteps(step.body, bound, scopeId, source, actionDefs, pushDef, refs);
        break;
      case 'AcceptDialogStmt':
        // `D800` — so go-to-definition and find-references reach a `{ref}` in the prompt answer.
        // The LSP half of the same rule `checker.ts` applies: the one value a dialog step can carry
        // is the one that would otherwise be invisible to both.
        if (step.text) walkValue(step.text, bound, scopeId, source, actionDefs, refs);
        break;
      case 'DismissDialogStmt':
        break;
      case 'WaitUntilUiStmt':
        walkSubject(source, step.subject, bound, scopeId, refs);
        if (step.matcher.value) walkValue(step.matcher.value, bound, scopeId, source, actionDefs, refs);
        break;
      case 'SwitchToNewTabBlock':
        walkSteps(step.body, bound, scopeId, source, actionDefs, pushDef, refs);
        break;
      case 'SwitchToTabStmt':
      case 'CloseTabStmt':
        break;
      case 'DownloadBlock': {
        walkSteps(step.body, bound, scopeId, source, actionDefs, pushDef, refs);
        const window = { start: step.span.start, end: step.body[0]?.span.start ?? step.span.end };
        const [nameSpan] = findIdentifierSpans(source, window, [step.name]);
        const span = nameSpan ?? step.span;
        pushDef({ name: step.name, kind: 'variable', span, scopeId });
        bound.set(step.name, span);
        break;
      }
      case 'DragStmt':
        walkStringLit(source, step.from.value, bound, scopeId, refs);
        walkStringLit(source, step.to.value, bound, scopeId, refs);
        break;
      case 'DropFileStmt':
        walkStringLit(source, step.filePath, bound, scopeId, refs);
        walkStringLit(source, step.locator.value, bound, scopeId, refs);
        break;
      case 'ScreenshotStmt':
        walkStringLit(source, step.name, bound, scopeId, refs);
        break;
      // M28 (PLAN_LOG_LSP.md): M27 added `log` as a real Step but never caught this walker up —
      // a `{var}` interpolation inside a log message was invisible to hover/go-to-def/rename.
      case 'LogStmt':
        walkStringLit(source, step.message, bound, scopeId, refs);
        break;
      case 'StubStmt':
        walkStringLit(source, step.urlPattern, bound, scopeId, refs);
        if (step.body) walkValue(step.body, bound, scopeId, source, actionDefs, refs);
        break;
      // `pause 2s` / `pause 1s to 3s` (M29, D18, FS-05) — `minMs`/`maxMs` are plain numbers, no name to
      // resolve; listed explicitly (not left as a silent switch fallthrough) so a future field
      // addition to `PauseStmt` shows up as a deliberate no-op here, not a gap.
      case 'PauseStmt':
        break;
      // `together` (`G1`) names nothing.
      case 'TogetherStmt':
        break;
    }
  }
}

function walkExpectStmt(step: ExpectStmt, bound: Map<string, Span>, scopeId: string, source: string, actionDefs: Map<string, SymbolDef>, refs: SymbolRef[]): void {
  walkSubject(source, step.subject, bound, scopeId, refs);
  if (step.matcher.value) walkValue(step.matcher.value, bound, scopeId, source, actionDefs, refs);
  // `matches snapshot "<name>"` + `mask <locator>` (M4b) — mirrors checker.ts's checkExpectStmt.
  if (step.matcher.snapshotName) walkStringLit(source, step.matcher.snapshotName, bound, scopeId, refs);
  for (const mask of step.masks) walkStringLit(source, mask.value, bound, scopeId, refs);
}

function walkSubject(source: string, subject: Subject, bound: Map<string, Span>, scopeId: string, refs: SymbolRef[]): void {
  if (subject.type === 'HeaderSubject') walkStringLit(source, subject.name, bound, scopeId, refs);
  if (subject.type === 'LocatorSubject') walkStringLit(source, subject.locator.value, bound, scopeId, refs);
  if (subject.type === 'NetworkRequestSubject') walkNetworkRequestRef(source, subject.ref, bound, scopeId, refs);
  // `of request to "…"` (M3d) — carried on the ordinary response subjects; walk it the same way
  // regardless of which subject it's attached to (mirrors checker.ts's checkSubject).
  if ((subject.type === 'StatusSubject' || subject.type === 'HeaderSubject' || subject.type === 'BodySubject' || subject.type === 'BodyTextSubject') && subject.of) {
    walkNetworkRequestRef(source, subject.of, bound, scopeId, refs);
  }
}

function walkNetworkRequestRef(source: string, ref: NetworkRequestRef, bound: Map<string, Span>, scopeId: string, refs: SymbolRef[]): void {
  walkStringLit(source, ref.urlPattern, bound, scopeId, refs);
  if (ref.method) walkStringLit(source, ref.method, bound, scopeId, refs);
}

function walkApiRequestSpec(spec: ApiRequestSpec, bound: Map<string, Span>, scopeId: string, source: string, actionDefs: Map<string, SymbolDef>, refs: SymbolRef[]): void {
  walkPathInterp(source, spec.path, bound, scopeId, refs);
  if (spec.body) walkApiBody(spec.body, bound, scopeId, source, actionDefs, refs);
  for (const header of spec.headers) {
    walkStringLit(source, header.name, bound, scopeId, refs);
    walkValue(header.value, bound, scopeId, source, actionDefs, refs);
  }
  // `M246` — a `sign with` names a signer declared in `tflw.config`, resolved there the way an
  // `as <session>` is; its overrides are ordinary values in this scope.
  if (spec.sign) {
    refs.push({ name: spec.sign.signer.name, kind: 'signer', span: spec.sign.signer.span, scopeId });
    if (spec.sign.secret) walkValue(spec.sign.secret, bound, scopeId, source, actionDefs, refs);
    if (spec.sign.at) walkValue(spec.sign.at, bound, scopeId, source, actionDefs, refs);
    if (spec.sign.thenBody) walkApiBody(spec.sign.thenBody, bound, scopeId, source, actionDefs, refs);
  }
}

function walkApiBody(body: ApiBody, bound: Map<string, Span>, scopeId: string, source: string, actionDefs: Map<string, SymbolDef>, refs: SymbolRef[]): void {
  switch (body.type) {
    case 'InlineBody':
      walkValue(body.value, bound, scopeId, source, actionDefs, refs);
      break;
    case 'FileBody':
      walkStringLit(source, body.path, bound, scopeId, refs);
      break;
    case 'FormBody':
      for (const field of body.fields) walkValue(field.value, bound, scopeId, source, actionDefs, refs);
      break;
    case 'TextBody':
      walkStringLit(source, body.value, bound, scopeId, refs);
      break;
    case 'GraphqlBody':
      walkStringLit(source, body.query, bound, scopeId, refs);
      if (body.variables) walkValue(body.variables, bound, scopeId, source, actionDefs, refs);
      if (body.operation) walkStringLit(source, body.operation, bound, scopeId, refs);
      break;
    case 'UploadBody':
      for (const file of body.files) {
        walkStringLit(source, file.filePath, bound, scopeId, refs);
        walkStringLit(source, file.fieldName, bound, scopeId, refs);
        if (file.contentType) walkStringLit(source, file.contentType, bound, scopeId, refs);
      }
      for (const field of body.extra) walkValue(field.value, bound, scopeId, source, actionDefs, refs);
      break;
  }
}

function walkValue(value: Value, bound: Map<string, Span>, scopeId: string, source: string, actionDefs: Map<string, SymbolDef>, refs: SymbolRef[]): void {
  switch (value.type) {
    case 'StringLit':
      walkStringLit(source, value, bound, scopeId, refs);
      break;
    case 'VarRef':
      pushVarRef(value.name, value.span, bound, scopeId, refs);
      break;
    case 'Interp':
      walkRefPath(source, value.ref, value.span, bound, scopeId, refs);
      break;
    case 'ObjectLit':
      for (const field of value.fields) walkValue(field.value, bound, scopeId, source, actionDefs, refs);
      break;
    case 'ArrayLit':
      for (const el of value.elements) walkValue(el, bound, scopeId, source, actionDefs, refs);
      break;
    case 'BinaryExpr':
      walkValue(value.left, bound, scopeId, source, actionDefs, refs);
      walkValue(value.right, bound, scopeId, source, actionDefs, refs);
      break;
    case 'FormatExpr':
      walkValue(value.value, bound, scopeId, source, actionDefs, refs);
      walkStringLit(source, value.pattern, bound, scopeId, refs);
      break;
    case 'UniquePrefixExpr':
      walkValue(value.prefix, bound, scopeId, source, actionDefs, refs);
      break;
    case 'UniqueLikeExpr':
      walkStringLit(source, value.pattern, bound, scopeId, refs);
      break;
    case 'RandomNumberExpr':
    case 'RandomDecimalExpr':
    case 'RandomDateBetweenExpr':
      walkValue(value.from, bound, scopeId, source, actionDefs, refs);
      walkValue(value.to, bound, scopeId, source, actionDefs, refs);
      break;
    case 'RandomOfExpr':
      for (const choice of value.choices) walkValue(choice, bound, scopeId, source, actionDefs, refs);
      break;
    case 'RandomStringExpr':
      walkValue(value.length, bound, scopeId, source, actionDefs, refs);
      break;
    case 'RandomLikeExpr':
      walkStringLit(source, value.pattern, bound, scopeId, refs);
      break;
    case 'RandomPasswordExpr':
      if (value.length) walkValue(value.length, bound, scopeId, source, actionDefs, refs);
      break;
    case 'TransformExpr':
    case 'LengthExpr':
      walkValue(value.value, bound, scopeId, source, actionDefs, refs);
      break;
    case 'JoinExpr':
      walkValue(value.list, bound, scopeId, source, actionDefs, refs);
      walkValue(value.separator, bound, scopeId, source, actionDefs, refs);
      break;
    case 'CallExpr': {
      const def = actionDefs.get(value.name);
      refs.push({ name: value.name, kind: 'action', span: callNameSpan(value, source), scopeId, ...(def ? { defSpan: def.span } : {}) });
      for (const arg of value.args) walkValue(arg, bound, scopeId, source, actionDefs, refs);
      break;
    }
    // NumberLit, DurationLit, BoolLit, NullLit, EnvRef, DateAtom, DateOffsetLit, UniqueEmailExpr,
    // UniqueNumberExpr, UniqueUuidExpr, RandomDateInPastExpr, RandomDateInFutureExpr,
    // RandomUuidExpr: no refs (mirrors checker.ts's checkValue).
  }
}

/**
 * A `{ref}` interpolation hole inside a quoted `StringLit` (`header "…" is "{csrf}"`) has no span
 * of its own — `StringPart`'s `interp` variant (ast.ts) is computed by `parseStringParts` from the
 * *decoded* string value, after the lexer has already collapsed the literal down to one `string`
 * token spanning the whole `"…"`. Using that whole-literal span as the ref's span (the pre-Phase-5
 * behavior) meant a rename replaced the entire quoted text — braces, quotes, and any surrounding
 * literal text like `"Bearer {token}"` — with the bare new name, and hover/go-to-def would
 * incorrectly trigger over that unrelated surrounding text too. Fixed by mapping each decoded
 * character back to its raw source offset (only escapes make the two diverge — a `\x` pair
 * collapses to one decoded char) to recover each hole's raw `{`/`}` bounds, then reusing
 * `findIdentifierSpans`'s real re-lex on just that isolated `{…}` substring (ordinary lexable
 * syntax once split off from the surrounding quotes) to find the first path segment's own span,
 * same as every other windowed lookup in this file.
 */
function walkStringLit(source: string, lit: StringLit, bound: Map<string, Span>, scopeId: string, refs: SymbolRef[]): void {
  resolveInterpRefs(source, lit.span, source.slice(lit.span.start.offset, lit.span.end.offset), lit.value, lit.parts, true, bound, scopeId, refs);
}

/** Same interpolation-hole resolution as `walkStringLit`, but for an unquoted `PathExpr`
 * (`api GET /orders/{orderId}`) — its `.raw` is the exact, undecoded source text (paths are never
 * escape-processed, unlike a quoted string literal), so raw and "decoded" text are identical and
 * the offset map is just the identity. */
function walkPathInterp(source: string, path: PathExpr, bound: Map<string, Span>, scopeId: string, refs: SymbolRef[]): void {
  resolveInterpRefs(source, path.span, path.raw, path.raw, parseStringParts(path.raw), false, bound, scopeId, refs);
}

/** Builds the decoded-character → raw-character offset map `resolveInterpRefs` needs: identity
 * (one raw char per decoded char) when `quoted` is false; skips the surrounding quote chars and
 * steps 2 raw chars per 1 decoded char across a `\x` escape pair when `quoted` is true — mirrors
 * `lexString`'s own stepping rule exactly, without needing its escape-substitution table, since
 * only offsets (never the substituted character) matter here. */
function buildRawOffsetMap(raw: string, quoted: boolean): number[] {
  const offsets: number[] = [];
  let i = quoted ? 1 : 0;
  const end = quoted ? raw.length - 1 : raw.length;
  while (i < end) {
    offsets.push(i);
    i += quoted && raw[i] === '\\' && i + 1 < end ? 2 : 1;
  }
  return offsets;
}

function resolveInterpRefs(
  source: string,
  regionSpan: Span,
  raw: string,
  decoded: string,
  parts: readonly StringPart[],
  quoted: boolean,
  bound: Map<string, Span>,
  scopeId: string,
  refs: SymbolRef[],
): void {
  if (!parts.some((p) => p.kind === 'interp')) return;
  const rawOffsetOfDecodedIndex = buildRawOffsetMap(raw, quoted);
  let vi = 0;
  for (const part of parts) {
    if (part.kind === 'text') {
      vi += part.value.length;
      continue;
    }
    const open = decoded.indexOf('{', vi);
    const close = open === -1 ? -1 : decoded.indexOf('}', open + 1);
    vi = close === -1 ? decoded.length : close + 1;
    const first = part.ref[0];
    if (!first || first.kind !== 'prop') continue;
    const rawOpen = open === -1 ? undefined : rawOffsetOfDecodedIndex[open];
    const rawClose = close === -1 ? undefined : rawOffsetOfDecodedIndex[close];
    if (rawOpen === undefined || rawClose === undefined) {
      pushVarRef(first.name, regionSpan, bound, scopeId, refs); // shouldn't happen for a hole parseStringParts already validated; stay safe
      continue;
    }
    const holeSpan: Span = {
      start: { offset: regionSpan.start.offset + rawOpen, line: regionSpan.start.line, column: regionSpan.start.column + rawOpen },
      end: { offset: regionSpan.start.offset + rawClose + 1, line: regionSpan.start.line, column: regionSpan.start.column + rawClose + 1 },
    };
    const [nameSpan] = findIdentifierSpans(source, holeSpan, [first.name]);
    pushVarRef(first.name, nameSpan ?? holeSpan, bound, scopeId, refs);
  }
}

/** A standalone `{ref}` in value position (`body { csrfToken: {csrf} }`, ast.ts's `Interp`, not
 * inside a string) — unlike a `StringPart` hole, `Interp.span` already covers real, freshly-parsed
 * `{`/`}` syntax (never decoded-value-derived), so no offset mapping is needed: `findIdentifierSpans`
 * can re-lex it directly to narrow past the braces to just the first path segment's own span. */
function walkRefPath(source: string, ref: readonly PathSegment[], parentSpan: Span, bound: Map<string, Span>, scopeId: string, refs: SymbolRef[]): void {
  const first = ref[0];
  if (!first || first.kind !== 'prop') return;
  const [nameSpan] = findIdentifierSpans(source, parentSpan, [first.name]);
  pushVarRef(first.name, nameSpan ?? parentSpan, bound, scopeId, refs);
}

function pushVarRef(name: string, span: Span, bound: Map<string, Span>, scopeId: string, refs: SymbolRef[]): void {
  const defSpan = bound.get(name);
  refs.push({ name, kind: 'variable', span, scopeId, ...(defSpan ? { defSpan } : {}) });
}
