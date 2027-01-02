// What the new page does to the project's files at once, without a Save: sharing steps, and moving,
// renaming and deleting (`M282`). Each is planned from the files as they are, and the page can take the
// last one back.
//
// Pure, as `ui-refactor.ts` is: the server reads the files, asks here, and writes what comes out.

import { findTwins, parseSource, planPutBack, planRename, planShare, planTakes, sharedThings, type SharedThing, type SharePlan, type ShareRequest, type SuiteEntry, type Takes, type Twins, type UnsharePlan } from '@tflw/lang';
import { declOfTest, planAddSteps, planDelete, planDeleteShared, planDeleteTest, planMove, planMoveShared, planMoveTest, type RefactorPlan, type When } from './ui-refactor.js';

/** What the page asks for, by its `op`. */
export type Arrange =
  | ({ readonly op: 'share' } & ShareRequest)
  | { readonly op: 'moveFile'; readonly path: string; readonly to: string }
  | { readonly op: 'deleteFile'; readonly path: string }
  | { readonly op: 'moveTest'; readonly path: string; readonly test: string; readonly to: string }
  | { readonly op: 'deleteTest'; readonly path: string; readonly test: string }
  /** An `action` or an `element`, under another name, in another file, or with its steps back in the tests. */
  | { readonly op: 'rename'; readonly path: string; readonly name: string; readonly to: string }
  /** An `element` under another name, or somewhere else on the page. */
  | { readonly op: 'place'; readonly path: string; readonly name: string; readonly to: string; readonly place: string }
  | { readonly op: 'moveShared'; readonly path: string; readonly name: string; readonly to: string }
  | { readonly op: 'putBack'; readonly path: string; readonly name: string }
  | { readonly op: 'takes'; readonly path: string; readonly name: string; readonly takes: readonly Takes[]; readonly gives: string | null }
  /** The steps around a file's tests too, which have no name: `line` is where they begin. */
  | { readonly op: 'deleteShared'; readonly path: string; readonly name: string; readonly line: number }
  | { readonly op: 'addSteps'; readonly path: string; readonly when: When };

/** What the page shows of moving or deleting before it is done. */
export interface ArrangeView {
  readonly refusals: readonly string[];
  /** What it means for the tests, and is no reason to stop. */
  readonly notes: readonly string[];
  /** The files that use something of it. */
  readonly importers: readonly string[];
  /** The lines that change in each file, so that nothing breaks. */
  readonly lines: readonly { readonly path: string; readonly was: readonly string[]; readonly is: readonly string[] }[];
  /** The files that go. */
  readonly removes: readonly string[];
}

export interface Arranged {
  /** Why it cannot be done; nothing is written while there is any. */
  readonly refusals: readonly string[];
  readonly files: ReadonlyMap<string, string>;
  readonly removes: readonly string[];
  /** What the page shows of it before it is done. */
  readonly shown: unknown;
}

const known = new Map<string, { readonly entry: SuiteEntry; readonly readable: boolean }>();
/** The files as the planners want them. One that is as it was is not read again: a form asks at every
 *  letter typed in it. */
function entriesOf(texts: ReadonlyMap<string, string>): { readonly entries: readonly SuiteEntry[]; readonly broken: ReadonlySet<string> } {
  for (const path of known.keys()) if (!texts.has(path)) known.delete(path);
  const broken = new Set<string>();
  const entries: SuiteEntry[] = [];
  for (const [path, source] of texts) {
    let it = known.get(path);
    if (it?.entry.source !== source) {
      const { program, diagnostics } = parseSource(source);
      it = { entry: { path, source, program }, readable: !diagnostics.some((d) => d.severity === 'error') };
      known.set(path, it);
    }
    if (it.readable) entries.push(it.entry);
    else broken.add(path);
  }
  return { entries, broken };
}

/** What a moving planner says, as the page shows it. */
function view(texts: ReadonlyMap<string, string>, plan: RefactorPlan): Arranged {
  const lines = plan.edits.flatMap(({ path, text }) => {
    const was = (texts.get(path) ?? texts.get(plan.subject) ?? '').split('\n');
    const is = text.split('\n');
    const out = was.filter((l) => !is.includes(l));
    const more = is.filter((l) => !was.includes(l));
    return out.length + more.length === 0 ? [] : [{ path, was: out, is: more }];
  });
  const shown: ArrangeView = { refusals: plan.refusals, notes: plan.notes ?? [], importers: plan.importers, lines: plan.op === 'move' ? lines : plan.op !== 'moveShared' ? [] : lines.flatMap((l) => { const only = (x: readonly string[]): readonly string[] => x.filter((y) => y.startsWith('import ')); return only([...l.was, ...l.is]).length === 0 ? [] : [{ path: l.path, was: only(l.was), is: only(l.is) }]; }), removes: plan.removes };
  return { refusals: plan.refusals, files: new Map(plan.edits.map((e) => [e.path, e.text])), removes: plan.removes, shown };
}

function changed({ refusals, files, removes, places }: UnsharePlan): Arranged {
  return { refusals, files, removes, shown: { refusals, notes: [], importers: [...new Set(places.map((p) => p.path))], lines: [], removes, places } satisfies ArrangeView & Pick<UnsharePlan, 'places'> };
}
function renamed(entries: readonly SuiteEntry[], { path, name, to }: { readonly path: string; readonly name: string; readonly to: string }): UnsharePlan {
  const r = planRename(entries, name, to, path);
  if (r.ok) return { refusals: [], files: r.plan.files, removes: [], places: r.plan.uses.map((u) => ({ path: u.path, name })) };
  const why = r.reason === 'taken' ? `There is already something called \`${to}\` in ${r.file}.`
    : r.reason === 'not-a-name' ? `\`${to}\` cannot be a name here. Use words of letters, and begin with one tflw does not use for a step.`
    : r.reason === 'same' ? 'That is its name already.' : `There is nothing called \`${name}\` in ${path} any more.`;
  return { refusals: [why], files: new Map(), removes: [], places: [] };
}

function placed(entries: readonly SuiteEntry[], ask: { readonly path: string; readonly name: string; readonly to: string; readonly place: string }): UnsharePlan {
  const r = ask.to === ask.name ? { refusals: [], files: new Map<string, string>(), removes: [], places: [] } : renamed(entries, ask);
  if (r.refusals.length > 0) return r;
  const text = r.files.get(ask.path) ?? entries.find((e) => e.path === ask.path)?.source ?? '';
  const at = parseSource(text).program.elements?.find((e) => e.name === ask.to);
  const no = (why: string): UnsharePlan => ({ refusals: [why], files: new Map(), removes: [], places: [] });
  if (at === undefined) return no(`There is nothing called \`${ask.name}\` in ${ask.path} any more.`);
  const { start, end } = at.locator.span;
  const next = text.slice(0, start.offset) + ask.place + text.slice(end.offset);
  const { program, diagnostics } = parseSource(next);
  const now = program.elements?.find((e) => e.name === ask.to);
  if (/\n/.test(ask.place) || diagnostics.some((d) => d.severity === 'error') || now === undefined || next.slice(now.locator.span.start.offset, now.locator.span.end.offset) !== ask.place) return no('That does not say where something is. Write it as a step would, such as `button "Pay"` or `css "#pay"`.');
  return { ...r, files: new Map([...r.files, [ask.path, next]]) };
}

/** The first line of each test, under its name, that has `q` in it. What is said about a step is no step. */
export function stepsWith(texts: ReadonlyMap<string, string>, q: string): readonly { readonly file: string; readonly test: string; readonly line: number; readonly text: string }[] {
  const wanted = q.trim().toLowerCase();
  if (wanted === '') return [];
  return entriesOf(texts).entries.flatMap((e) => {
    const lines = e.source.split(/\r?\n/);
    return e.program.tests.flatMap((t) => {
      for (let line = t.name.span.start.line + 1; line <= Math.min(t.span.end.line, lines.length); line += 1) {
        const text = lines[line - 1]!.trim();
        if (!text.startsWith('#') && text.toLowerCase().includes(wanted)) return [{ file: e.path, test: t.name.value, line, text }];
      }
      return [];
    });
  });
}

/** Everything the tests share, and the steps most worth sharing next. A file that cannot be read is left
 *  out, as a run would leave it out. */
export function sharedIn(texts: ReadonlyMap<string, string>): { readonly things: readonly SharedThing[]; readonly twins: Twins | null } {
  const { entries } = entriesOf(texts);
  return { things: sharedThings(entries), twins: findTwins(entries) };
}

export function arrange(texts: ReadonlyMap<string, string>, ask: Arrange): Arranged {
  if (ask.op === 'moveFile') return view(texts, planMove(texts, ask.path, ask.to));
  if (ask.op === 'deleteFile') return view(texts, planDelete(texts, ask.path));
  if (ask.op === 'deleteTest') return view(texts, planDeleteTest(texts, ask.path, ask.test));
  if (ask.op === 'moveTest') return view(texts, planMoveTest(texts, ask.path, declOfTest(texts.get(ask.path) ?? '', ask.test) ?? NaN, ask.test, ask.to));
  if (ask.op === 'moveShared') return view(texts, planMoveShared(texts, ask.path, ask.name, ask.to));
  if (ask.op === 'deleteShared') return view(texts, planDeleteShared(texts, ask.path, ask.name, ask.line));
  if (ask.op === 'addSteps') return view(texts, planAddSteps(texts, ask.path, ask.when));
  const { entries, broken } = entriesOf(texts);
  if (ask.op === 'rename' || ask.op === 'place' || ask.op === 'putBack' || ask.op === 'takes') {
    // A file that cannot be read may use it too, and would be left behind.
    const stuck = [...broken].find((p) => p === ask.path || texts.get(p)!.includes(ask.name));
    if (stuck !== undefined) return changed({ refusals: [`There is a mistake in ${stuck} to fix first.`], files: new Map(), removes: [], places: [] });
    return changed(ask.op === 'rename' ? renamed(entries, ask) : ask.op === 'place' ? placed(entries, ask) : ask.op === 'putBack' ? planPutBack(entries, ask.path, ask.name) : planTakes(entries, ask.path, ask.name, ask.takes, ask.gives));
  }
  if (ask.op !== 'share') throw new Error('there is no such thing to do');
  const unreadable = [ask.path, ask.file].find((p) => broken.has(p));
  const plan = planShare(entries, ask);
  const refusals = [...(unreadable === undefined ? [] : [`There is a mistake in ${unreadable} to fix first.`]), ...(plan.cannot === null ? plan.refusals : [plan.cannot])];
  const { files, ...shown } = plan;
  return { refusals, files, removes: [], shown: { ...shown, cannot: unreadable === ask.path ? refusals[0]! : plan.cannot, refusals } satisfies Omit<SharePlan, 'files'> };
}
