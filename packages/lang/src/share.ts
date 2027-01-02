// Sharing steps somebody picked (`M282`): a run of steps of one test becomes an `action`, and the test
// calls it. `reuse.ts` finds such runs by itself and offers only what it can do without asking; here the
// reader chose the steps, so what cannot be done is said in words, and the name, the file, the values that
// change and the other tests that take part are theirs to choose.
//
// The judgements are `reuse.ts`'s own: what counts as the same steps, what an action gives back, and how
// it is written. Pure: the project goes in as parsed entries, every file's new text comes out.

import { callExprs, elementRefs } from './elements.js';
import { freeVariableRefs, isResponseFrame, stepEstablishesResponse, stepReadsResponse } from './checker.js';
import { format } from './format.js';
import { replaceInSource } from './insert.js';
import { lex } from './lexer.js';
import { parse } from './parser.js';
import { usable } from './rename.js';
import {
  actionIsSelfContained,
  analyzeStep,
  boundBy,
  camelize,
  dirnamePosix,
  importInsertionOffset,
  joinPosix,
  literalsReadingTheWindow,
  rangesOverlap,
  readAfter,
  relativePosix,
  renderActionSource,
  renderCallSiteReplacement,
  spanFree,
  spanKey,
  stableKey,
  stepEnd,
  type ReuseOccurrence,
  type StepAnalysis,
  type SuiteEntry,
  type TestSlot,
} from './reuse.js';
import type { Program, Step, TestDecl } from './ast.js';

export interface ShareRequest {
  readonly path: string;
  /** The test, and the line its name is on. */
  readonly test: string;
  readonly line: number;
  /** The picked steps of its body: from the first, up to and not including `to`. Without `to` only one
   *  step was pressed, and the plan begins with the steps around it that go together. */
  readonly from: number;
  readonly to?: number;
  /** What to call them, or empty while the reader has not said. */
  readonly name: string;
  /** The file that keeps them; it need not exist yet. */
  readonly file: string;
  /** What the reader decided about a value, by its `at`. One not named here is as the plan proposes. */
  readonly values?: readonly { readonly at: number; readonly name: string; readonly on: boolean }[];
  /** The `id`s of the other tests that take part; all of them when it is absent. */
  readonly others?: readonly string[];
}

/** A value written in the steps that can be given each time instead. */
export interface ShareValue {
  readonly at: number;
  readonly name: string;
  readonly on: boolean;
  /** As written in this test, then every other way the other tests have it. */
  readonly written: readonly string[];
}

/** Another place that does the same. */
export interface ShareOther {
  readonly id: string;
  readonly path: string;
  readonly test: string;
  readonly line: number;
  readonly on: boolean;
}

export interface SharePlan {
  readonly from: number;
  readonly to: number;
  /** Why these steps cannot be shared, whatever is chosen. */
  readonly cannot: string | null;
  /** What is still missing or wrong in what was chosen. Nothing is written while there is any. */
  readonly refusals: readonly string[];
  readonly values: readonly ShareValue[];
  readonly others: readonly ShareOther[];
  /** The shared steps as they will be written, and each call. */
  readonly source: string;
  readonly calls: readonly { readonly path: string; readonly test: string; readonly line: number; readonly text: string }[];
  readonly files: ReadonlyMap<string, string>;
}

const parsed = (text: string): Program => parse(lex(text).tokens).program;
const names = (p: Program): string[] => [...p.actions.map((a) => a.name), ...(p.elements ?? []).map((e) => e.name)];
/** The file that declares `name`, as a run of `e` finds it: its own first, then each one it imports. */
export const seenFrom = (byPath: ReadonlyMap<string, SuiteEntry>, e: SuiteEntry, name: string): string | undefined =>
  [e.path, ...e.program.imports.map((i) => joinPosix(dirnamePosix(e.path), i.path.value))].find((p) => { const f = byPath.get(p); return f !== undefined && names(f.program).includes(name); });

/** Why no action can stand for these steps of this test, or null. */
function cannotStand(slot: TestSlot, from: number, to: number): string | null {
  const steps = slot.test.body.slice(from, to);
  if (steps.length === 0) return 'Pick at least one step.';
  const odd = slot.analyses.findIndex((a, i) => i >= from && i < to && a === null);
  if (odd >= 0) return `Line ${slot.test.body[odd]!.span.start.line} only works in the test itself. Leave it out.`;
  if (steps.every((s) => s.type === 'LetStmt')) return 'These lines only name values. Pick a step that does something too.';
  if (!isResponseFrame(steps)) {
    const reads = steps.find((s) => stepReadsResponse(s));
    return `Line ${reads?.span.start.line ?? steps[0]!.span.start.line} checks an answer that came before these steps. Pick its request too.`;
  }
  if (steps.some(stepEstablishesResponse)) {
    for (const s of slot.test.body.slice(to)) {
      if (stepEstablishesResponse(s)) break;
      if (stepReadsResponse(s)) return `Line ${s.span.start.line} checks the answer these steps got. Pick it too.`;
    }
  }
  const kept = readAfter(slot, from, to - from);
  if (kept.length > 1) return `Later steps use ${kept.map((n) => `\`${n}\``).join(' and ')}. Shared steps can give back only one value.`;
  if (steps.some((s) => s.type === 'DownloadBlock' && kept.includes(s.name))) return `Later steps use the downloaded file \`${kept[0]}\`, and shared steps cannot give back a file.`;
  return null;
}

/** What only a test or a session can hold. */
const AT_HOME: ReadonlySet<Step['type']> = new Set(['GiveStmt', 'HeaderStmt', 'CsrfStmt', 'TogetherStmt', 'MalformedStep']);
/** A step the reuse pass does not compare by its values (a wait, a block, a log line) can still be picked:
 *  it goes as it is written, and only the same step word for word is the same. */
const analysisOf = (s: Step): StepAnalysis | null => (AT_HOME.has(s.type) ? null : analyzeStep(s) ?? { shape: { as: s.type, is: spanFree(s) }, literals: [], loose: false });

/** One test, with every step's shape as text: a project is searched for the same steps at each press. */
interface Slot extends TestSlot {
  readonly keys: readonly string[];
}
const slots = new WeakMap<TestDecl, Slot>();
function slotOf(entry: SuiteEntry, test: TestDecl): Slot {
  const had = slots.get(test);
  if (had !== undefined) return had;
  const analyses = test.body.map(analysisOf);
  const slot = { entry, test, analyses, keys: analyses.map((a) => stableKey([a?.shape ?? null])) };
  slots.set(test, slot);
  return slot;
}

interface Twin {
  readonly id: string;
  readonly slot: Slot;
  readonly at: number;
}
/** Everywhere else the steps `from` to `to` of `main` stand, word for word but for their values. */
function sameSteps(entries: readonly SuiteEntry[], main: Slot, from: number, to: number): readonly Twin[] {
  const len = to - from;
  const key = main.keys.slice(from, to);
  const out: Twin[] = [];
  for (const entry of entries) {
    for (const test of entry.program.tests) {
      // Steps of a load test are timed one by one, and a call is one step.
      if ((test.workload === null) !== (main.test.workload === null)) continue;
      const slot = test === main.test ? main : slotOf(entry, test);
      for (let at = 0; at + len <= test.body.length; at += 1) {
        if (slot === main && rangesOverlap(at, len, from, len)) continue;
        if (!key.every((k, i) => slot.keys[at + i] === k) || cannotStand(slot, at, at + len) !== null) continue;
        out.push({ id: `${entry.path}:${test.body[at]!.span.start.line}`, slot, at });
        at += len - 1;
      }
    }
  }
  return out;
}

const SHORT = 3;
const LONG = 12;
/** What to begin with when one step was pressed: the longest run of steps around it that another test has
 *  too, or the step with its own checks. */
function around(entries: readonly SuiteEntry[], main: Slot, step: number): { readonly from: number; readonly to: number } {
  const { body } = main.test;
  for (let len = Math.min(LONG, body.length); len >= SHORT; len -= 1) {
    for (let from = Math.max(0, step - len + 1); from <= step && from + len <= body.length; from += 1) {
      if (cannotStand(main, from, from + len) === null && sameSteps(entries, main, from, from + len).some((t) => t.slot !== main)) return { from, to: from + len };
    }
  }
  const check = (i: number): boolean => body[i]?.type === 'ExpectStmt' || body[i]?.type === 'CaptureStmt';
  let from = step;
  while (from > 0 && check(from)) from -= 1;
  let to = step + 1;
  while (check(to)) to += 1;
  return { from, to };
}

export const isTidy = (text: string): boolean => { const f = format(text); return f.ok && f.formatted === text; };

/** Add `import` lines to a file that has not got them, below its own comment. */
export function withImports(text: string, path: string, wanted: readonly string[]): string {
  let out = text;
  for (const file of wanted) {
    const { imports } = parsed(out);
    if (file === path || imports.some((i) => joinPosix(dirnamePosix(path), i.path.value) === file)) continue;
    const line = `import "${relativePosix(dirnamePosix(path), file)}"\n`;
    if (out.trim() === '') { out = line; continue; }
    if (!isTidy(out)) {
      const at = importInsertionOffset(parsed(out), out);
      out = `${out.slice(0, at)}${line}${out.slice(at)}`;
      continue;
    }
    const node = parsed(line).imports[0]!;
    const r = replaceInSource(out, { kind: 'file', what: 'import', index: imports.length, node });
    if (r.ok) out = r.text;
  }
  return out;
}

export function planShare(entries: readonly SuiteEntry[], ask: ShareRequest): SharePlan {
  const byPath = new Map(entries.map((e) => [e.path, e]));
  const entry = byPath.get(ask.path);
  const test = entry?.program.tests.find((t) => t.name.value === ask.test && t.name.span.start.line === ask.line);
  const nothing = (cannot: string, from = ask.from, to = ask.to ?? ask.from + 1): SharePlan => ({ from, to, cannot, refusals: [], values: [], others: [], source: '', calls: [], files: new Map() });
  if (entry === undefined || test === undefined || ask.from < 0 || ask.from >= test.body.length || (ask.to ?? test.body.length) > test.body.length) return nothing('The file has changed since these steps were picked.');
  const main = slotOf(entry, test);
  const { from, to } = ask.to === undefined ? around(entries, main, ask.from) : { from: ask.from, to: ask.to };
  const len = to - from;
  const cannot = cannotStand(main, from, to);
  if (cannot !== null) return nothing(cannot, from, to);
  const steps = test.body.slice(from, to);
  const literalsOf = (slot: TestSlot, at: number) => slot.analyses.slice(at, at + len).flatMap((a, step) => a!.literals.map((l) => ({ ...l, step })));
  const written = (slot: TestSlot, at: number): string[] => literalsOf(slot, at).map((l) => slot.entry.source.slice(l.span.start.offset, l.span.end.offset));

  // What the steps use that somebody declares: where, seen from each file that calls them.
  const used = [...new Set([...callExprs(steps).map((c) => c.name), ...elementRefs(steps).map((l) => l.value.value)])];
  const seen = (e: SuiteEntry, name: string): string | undefined => seenFrom(byPath, e, name);
  const needs = new Map<string, string>();
  for (const name of used) {
    const file = seen(entry, name);
    if (file === undefined) return nothing(`They use \`${name}\`, which is code of your own and not shared steps. Leave that line out.`, from, to);
    if (file === ask.path && ask.file !== ask.path) return nothing(`They use \`${name}\`, which only ${ask.path} has. Share that first, or leave its line out.`, from, to);
    needs.set(name, file);
  }

  // Everywhere the same steps stand. One whose own value sits where the values differ is not the same.
  const own = new Set(literalsOf(main, from).flatMap((l, i) => (literalsReadingTheWindow(steps).has(spanKey(l.span)) ? [i] : [])));
  const mine = written(main, from);
  const gives = new Set(readAfter(main, from, len));
  const twins = sameSteps(entries, main, from, to).filter(({ slot, at }) => {
    if (written(slot, at).some((w, i) => own.has(i) && w !== mine[i])) return false;
    if (used.some((n) => seen(slot.entry, n) !== needs.get(n))) return false;
    const keeps = readAfter(slot, at, len)[0];
    if (keeps !== undefined && gives.size > 0 && !gives.has(keeps)) return false;
    if (keeps !== undefined) gives.add(keeps);
    return true;
  });
  const taking = twins.filter((t) => ask.others === undefined || ask.others.includes(t.id));

  // The values: what differs has to change; the rest of what is sent or typed may.
  const bound = [...new Set(freeVariableRefs(steps).map((d) => /[`"]([A-Za-z_]\w*)[`"]/.exec(d.message)?.[1] ?? ''))].filter((n) => n !== '');
  const reserved = new Set([...bound, ...boundBy(steps)]);
  const refusals: string[] = [];
  const literals = literalsOf(main, from);
  const chosen = new Map((ask.values ?? []).map((v) => [v.at, v]));
  const taken = new Set(reserved);
  // With nothing to compare with, what is sent is what probably changes; more than a few, and the reader says which.
  const sent = (l: (typeof literals)[number]): boolean => {
    const step = steps[l.step]!;
    return step.type === 'ApiStep' && step.body !== null && l.span.start.offset >= step.body.span.start.offset && l.span.end.offset <= step.body.span.end.offset;
  };
  const few = literals.filter(sent).length <= 4;
  const values: ShareValue[] = [];
  literals.forEach((l, at) => {
    if (own.has(at)) return;
    const others = twins.map((t) => written(t.slot, t.at)[at]!);
    const differs = others.some((o) => o !== mine[at]);
    const type = steps[l.step]!.type;
    if (!differs && type !== 'ApiStep' && type !== 'FillStmt') return;
    let name = /^[A-Za-z_]\w*$/.test(l.hint) ? l.hint : camelize(l.hint) || 'value';
    for (let n = 2, base = name; taken.has(name); n += 1) name = `${base}${n}`;
    taken.add(name);
    const said = chosen.get(at);
    values.push({ at, name: said?.name ?? name, on: said?.on ?? (differs || (twins.length === 0 && few && sent(l))), written: [...new Set([mine[at]!, ...others])] });
  });
  const on = values.filter((v) => v.on);
  for (const v of values) {
    if (!v.on && taking.some((t) => written(t.slot, t.at)[v.at] !== mine[v.at])) refusals.push(`${v.name} is not the same in every test, so it has to change from test to test.`);
    if (v.on && !/^[A-Za-z_]\w*$/.test(v.name)) refusals.push(`\`${v.name}\` cannot name a value. Use one word of letters, digits and \`_\`.`);
  }
  const params = [...bound, ...on.map((v) => v.name)];
  if (new Set(params).size < params.length || on.some((v) => reserved.has(v.name))) refusals.push('Two values have the same name.');

  // The bare names of the test are not theirs any more inside: `{id}` reads the parameter of that name.
  const file = ask.file;
  if (!/\.tflw$/.test(file) || file.split('/').some((p) => p === '' || p === '.' || p === '..')) refusals.push('The file has to be inside this project and end in `.tflw`.');
  const name = ask.name.trim();
  const calling = new Set([entry, ...taking.map((t) => t.slot.entry)]);
  if (name === '') refusals.push('Say what these steps do.');
  else if (!usable('action', name)) refusals.push(`\`${name}\` cannot be a name here. Use words of letters, and begin with one tflw does not use for a step.`);
  else {
    const home = byPath.get(file);
    const clash = [...(home === undefined ? [] : [home]), ...calling].find((e) => seen(e, name) !== undefined);
    if (clash !== undefined) refusals.push(`There is already something called \`${name}\` in ${seen(clash, name)}.`);
  }

  const give = [...gives].find((g) => [{ slot: main, at: from }, ...taking].some((t) => readAfter(t.slot, t.at, len).includes(g))) ?? null;
  const shown = name === '' ? 'these steps' : name;
  const nameAt = new Map(on.map((v) => [v.at, v.name]));
  let cursor = 0;
  const source = renderActionSource(shown, {
    length: len,
    occurrences: [],
    actionName: shown,
    params,
    gives: give,
    templateEntry: entry,
    templateSteps: steps,
    templateParamNames: main.analyses.slice(from, to).map((a) => a!.literals.map(() => nameAt.get(cursor++) ?? null)),
  });
  const occ = (slot: TestSlot, at: number): ReuseOccurrence => {
    const body: readonly Step[] = slot.test.body.slice(at, at + len);
    const w = written(slot, at);
    return {
      path: slot.entry.path, testName: slot.test.name.value, startLine: body[0]!.span.start.line, endLine: stepEnd(slot.entry.source, body.at(-1)!).line,
      span: { start: body[0]!.span.start, end: stepEnd(slot.entry.source, body.at(-1)!) },
      args: [...bound, ...on.map((v) => w[v.at]!)],
      keeps: give !== null && readAfter(slot, at, len).includes(give) ? give : null,
    };
  };
  const all = [occ(main, from), ...taking.map((t) => occ(t.slot, t.at))];
  const calls = all.map((o) => ({ path: o.path, test: o.testName, line: o.startLine, text: renderCallSiteReplacement(shown, o, byPath.get(o.path)!.source).text.trim() }));
  const plan = { from, to, cannot: null, values, others: twins.map((t) => ({ id: t.id, path: t.slot.entry.path, test: t.slot.test.name.value, line: t.slot.test.body[t.at]!.span.start.line, on: taking.includes(t) })), source, calls };
  if (refusals.length > 0) return { ...plan, refusals, files: new Map() };
  if (!actionIsSelfContained(source)) return { ...plan, refusals: ['These steps would not stand on their own. Pick one more step before or after them.'], files: new Map() };

  const files = new Map<string, string>();
  // A file its author keeps in their own way stays that way; the rest is as `tflw fmt` has it.
  const write = (path: string, text: string): void => {
    const was = byPath.get(path)?.source;
    const f = format(text);
    if (f.ok && was !== undefined && !isTidy(was)) return void files.set(path, text);
    if (f.ok) files.set(path, f.formatted);
    else refusals.push(`${path} could not be written: ${f.reason ?? 'unknown'}`);
  };
  for (const path of new Set(all.map((o) => o.path))) {
    let text = byPath.get(path)!.source;
    const edits = all.filter((o) => o.path === path).map((o) => renderCallSiteReplacement(shown, o, byPath.get(path)!.source)).sort((a, b) => b.start - a.start);
    for (const e of edits) text = text.slice(0, e.start) + e.text + text.slice(e.end);
    write(path, withImports(text, path, [file]));
  }
  const before = files.get(file) ?? byPath.get(file)?.source ?? '';
  const withTheirs = withImports(before, file, [...new Set(needs.values())].sort());
  write(file, withTheirs.trim() === '' ? source : `${withTheirs.trimEnd()}\n\n${source}`);
  return { ...plan, refusals, files: refusals.length > 0 ? new Map() : files };
}

/** The same steps in more than one test: where they stand in the first of them, and how many there are. */
export interface Twins {
  readonly path: string;
  readonly test: string;
  readonly line: number;
  readonly from: number;
  readonly to: number;
  readonly tests: number;
}

/** The repeated steps most worth sharing: the most lines less. Null when no test repeats another. */
export function findTwins(entries: readonly SuiteEntry[]): Twins | null {
  const all = entries.flatMap((e) => e.program.tests.map((t) => slotOf(e, t)));
  const found: { readonly len: number; readonly at: readonly { readonly slot: Slot; readonly from: number }[] }[] = [];
  for (let len = LONG; len >= SHORT; len -= 1) {
    const groups = new Map<string, { slot: Slot; from: number }[]>();
    for (const slot of all) {
      for (let from = 0; from + len <= slot.keys.length; from += 1) {
        if (slot.analyses.slice(from, from + len).includes(null)) continue;
        const key = `${slot.test.workload === null}${slot.keys.slice(from, from + len).join('\n')}`;
        const list = groups.get(key);
        if (list === undefined) groups.set(key, [{ slot, from }]);
        else list.push({ slot, from });
      }
    }
    for (const at of groups.values()) if (new Set(at.map((a) => a.slot)).size > 1) found.push({ len, at });
  }
  found.sort((a, b) => b.len * b.at.length - a.len * a.at.length);
  for (const { len, at } of found.slice(0, 20)) {
    const { slot, from } = at[0]!;
    const ask = { path: slot.entry.path, test: slot.test.name.value, line: slot.test.name.span.start.line, from, to: from + len };
    const plan = planShare(entries, { ...ask, name: '', file: 'shared/steps.tflw' });
    const tests = new Set([`${ask.path}\0${ask.test}`, ...plan.others.map((o) => `${o.path}\0${o.test}`)]).size;
    if (plan.cannot === null && tests > 1) return { ...ask, tests };
  }
  return null;
}
