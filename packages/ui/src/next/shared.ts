// What the tests share, as the page needs it: what each thing is called, where a step of a test finds
// it, and what it did the last time a test ran it. Pure.

import { withImports, type SharedThing, type Twins } from '@tflw/lang';
import type { ReportEntry, StepResult } from '../contract';
import { othersOf, toCell, type Decl } from './edit';
import type { Offer } from './offers';
import { keyOf, type Test, type Written } from './model';
import type { Lens } from '../contract';

export interface SharedView {
  readonly things: readonly SharedThing[];
  readonly twins: Twins | null;
}
export const NOTHING_SHARED: SharedView = { things: [], twins: null };
/** `id` tells two set-ups of one file apart, which are called the same. */
export type Thing = SharedThing & { readonly id: string; readonly key: string };

export type When = Exclude<SharedThing['kind'], 'action' | 'element'>;
export interface Around {
  /** On a test's page, and above the steps themselves. */
  readonly runs: string;
  readonly name: string;
  readonly what: string;
  readonly hint: string;
}
export const WHEN: Readonly<Record<When, Around>> = {
  'before file': { runs: 'Runs first, once', name: 'Before the first test', what: 'These steps run once, before the first test in this file. Every test here can read what they keep.', hint: 'Make something all the tests need, one time.' },
  before: { runs: 'Runs before each test', name: 'Before each test', what: 'These steps run again before every test in this file. Each test gets its own fresh copy of what they keep.', hint: 'Give every test its own fresh start.' },
  after: { runs: 'Runs after each test', name: 'After each test', what: 'These steps run after every test in this file, also when the test failed. Use them to clean up.', hint: 'Clean up, also when the test failed.' },
  'after file': { runs: 'Runs last, once', name: 'After the last test', what: 'These steps run once, after the last test in this file, also when a test failed.', hint: 'Take away what the first steps made.' },
};
export const isAround = (t: SharedThing): t is Thing & { readonly kind: When } => t.kind !== 'action' && t.kind !== 'element';
export const titleOf = (t: SharedThing): string => (isAround(t) ? WHEN[t.kind].name : t.name);

export const sharedKey = (file: string, id: string): string => `${file}\u0000shared ${id}`;
export function thingsOf(things: readonly SharedThing[]): readonly Thing[] {
  const seen = new Map<string, number>();
  return things.map((t) => {
    const name = isAround(t) ? t.kind : t.name;
    const n = (seen.get(`${t.file}\u0000${name}`) ?? 0) + 1;
    seen.set(`${t.file}\u0000${name}`, n);
    const id = isAround(t) && n > 1 ? `${name} ${n}` : name;
    return { ...t, id, key: sharedKey(t.file, id) };
  });
}

const CALL = /^(?:let (\w+) = )?([A-Za-z][^"(){}=]*?)\((.*)\)$/;
/** The shared steps a line calls, by name; null when it is another kind of line. */
export const calledIn = (source: string): string | null => CALL.exec(source)?.[2] ?? null;

const importsOf = (file: string, text: string): readonly string[] =>
  [...text.matchAll(/^import "([^"]+)"/gm)].map(([, path]) => {
    const out = file.split('/').slice(0, -1);
    for (const part of path!.split('/')) if (part === '..') out.pop(); else if (part !== '.') out.push(part);
    return out.join('/');
  });
/** What `name` means in a file as it is written now: its own first, then what it imports. */
export function seenAs(things: readonly Thing[], file: string, text: string, name: string): Thing | null {
  const all = things.filter((t) => t.name === name && !isAround(t));
  for (const f of [file, ...importsOf(file, text)]) {
    const t = all.find((x) => x.file === f);
    if (t !== undefined) return t;
  }
  return null;
}
/** The shared steps a step of a report was in. */
export const ranIn = (things: readonly Thing[], file: string, line: number): Thing | null => things.find((t) => t.kind !== 'element' && t.file === file.replace(/^\.\//, '') && line > t.line && line <= t.to) ?? null;

const steps = (n: number): string => `${n} ${n === 1 ? 'step' : 'steps'}`;
/** The steps a file could call, as the list of what can be added shows them. */
export function offersOf(things: readonly Thing[], file: string, text: string, self: Thing | null): readonly (Offer & { readonly thing: Thing })[] {
  return things.filter((t) => t.kind === 'action' && t.key !== self?.key && (seenAs(things, file, text, t.name) ?? t) === t).map((t) => {
    const given = t.gives === null ? null : (/^\{?(\w+)\}?$/.exec(t.gives)?.[1] ?? 'value');
    return { name: t.name, what: `${steps(t.lines.length)}${t.takes.length === 0 ? '' : `, takes ${t.takes.join(' and ')}`}`, source: `${given === null ? '' : `let ${given} = `}${t.name}(${t.takes.map(() => '""').join(', ')})`, thing: t };
  });
}
/** The file with what it needs to call them. */
export const withImport = (things: readonly Thing[], file: string, text: string, t: Thing): string => (seenAs(things, file, text, t.name) === t ? text : withImports(text, file, [t.file]));

/** What they did when a test last ran them: their own lines, and what ran inside them. */
function lastTime(t: Thing, entry: ReportEntry, file: string): readonly StepResult[] {
  if (entry.kind === 'workload' || !('steps' in entry)) return [];
  const mine = (s: StepResult): boolean => (s.file ?? file).replace(/^\.\//, '') === t.file && s.line > t.line && s.line <= t.to;
  const out: StepResult[] = [];
  let waiting: StepResult[] = [];
  let line = 0;
  for (const s of entry.steps) {
    // A call that failed keeps only where: that one step is all there is to show.
    const i = s.ok || s.failedAt === undefined || (s.failedAt.file ?? file).replace(/^\.\//, '') !== t.file ? -1 : t.at.indexOf(s.failedAt.line);
    if (i !== -1) {
      const { file: _from, failedAt: _at, ...own } = s;
      return [{ ...own, source: t.lines[i]!, line: t.at[i]!, detail: (s.detail ?? '').replace(/^(action "[^"]*" failed: )+/, '') }];
    }
    if (!mine(s)) {
      if (line > 0) waiting.push(s);
      continue;
    }
    // A second call begins again at the top, and the first says enough, unless it is the one that failed.
    if (s.line <= line && out.every((x) => x.ok)) out.length = 0;
    else if (s.line > line) out.push(...waiting);
    waiting = [];
    line = s.line;
    const { file: _here, ...own } = s;
    out.push(own);
    if (!s.ok) break;
  }
  return out;
}

const PAGE = /^(open|click|double click|right click|hover|scroll to|tick|untick|fill|select|press|drag|drop file|screenshot|within|switch to|close tab|stub|download|accept dialog|(expect|wait until) (button|text|field|list|css|xpath|page|dialog))\b/;

/** The thing as the page of a test wants it. `runs` are the kept runs, the newest first. */
export function asTest(t: Thing, tests: readonly Test[], runs: readonly string[]): Test {
  const users = usersOf(t, tests);
  const around = isAround(t) ? tests.filter((x) => x.key === keyOf(t.file, t.kind)) : [];
  let best: { readonly of: Test; readonly steps: readonly StepResult[] } | null = null;
  const age = (x: Test): number => (x.run === null ? Infinity : runs.indexOf(x.run));
  for (const x of [...around, ...users].sort((a, b) => age(a) - age(b))) {
    if (x.entry === null) continue;
    const did = lastTime(t, x.entry, x.file);
    if (did.length === 0) continue;
    if (best === null || (best.of.run === x.run && best.steps.every((s) => s.ok) && did.some((s) => !s.ok))) best = { of: x, steps: did };
  }
  const ok = best !== null && best.steps.every((s) => s.ok);
  const entry = best === null || best.of.entry === null ? null : ({ ...best.of.entry, name: t.name, ok, steps: best.steps, durationMs: best.steps.reduce((n, s) => n + s.durationMs, 0), ...(ok ? { error: undefined } : {}) } as ReportEntry);
  const kind: Lens = t.lines.some((l) => PAGE.test(l)) ? 'browser' : 'api';
  const written: Written = { file: t.file, name: t.id, line: t.line, tags: [], lenses: [] };
  return { key: t.key, file: t.file, name: titleOf(t), written, kind, state: entry === null ? 'none' : ok ? 'ok' : 'bad', entry, run: best?.of.run ?? null, failures: 0 };
}
/** The tests that run it, every row of a table of its own. */
export function usersOf(t: SharedThing, tests: readonly Test[]): readonly Test[] {
  const users = new Set(t.usedBy.map((u) => keyOf(u.file, u.test)));
  return tests.filter((x) => users.has(keyOf(x.file, x.written.name)));
}

/** What a value is sent as, from what somebody typed. */
export const sent = (typed: string): string => (/^(\{.*\}|\[.*\])$/s.test(typed.trim()) ? typed.trim() : toCell(typed));
/** The declaration of `now` that is the thing `id` of `then`. */
export function declShared(now: readonly Decl[], then: readonly Decl[], id: string): Decl | null {
  const a = othersOf(now);
  const same = a.get(id);
  if (same !== undefined) return same;
  const b = othersOf(then);
  const lost = [...b.keys()].filter((k) => !a.has(k));
  const fresh = [...a].filter(([k]) => !b.has(k));
  return fresh[lost.indexOf(id)]?.[1] ?? null;
}
export const idIn = (decls: readonly Decl[], d: Decl): string | null => [...othersOf(decls)].find(([, x]) => x === d)?.[0] ?? null;
