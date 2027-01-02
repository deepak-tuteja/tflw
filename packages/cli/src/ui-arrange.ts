// What the new page does to the project's files at once, without a Save: sharing steps, and moving,
// renaming and deleting (`M282`). Each is planned from the files as they are, and the page can take the
// last one back.
//
// Pure, as `ui-refactor.ts` is: the server reads the files, asks here, and writes what comes out.

import { parseSource, planShare, type SharePlan, type ShareRequest, type SuiteEntry } from '@tflw/lang';
import { declOfTest, planDelete, planDeleteTest, planMove, planMoveTest, type RefactorPlan } from './ui-refactor.js';

/** What the page asks for, by its `op`. */
export type Arrange =
  | ({ readonly op: 'share' } & ShareRequest)
  | { readonly op: 'moveFile'; readonly path: string; readonly to: string }
  | { readonly op: 'deleteFile'; readonly path: string }
  | { readonly op: 'moveTest'; readonly path: string; readonly test: string; readonly to: string }
  | { readonly op: 'deleteTest'; readonly path: string; readonly test: string };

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
    return out.length === 0 ? [] : [{ path, was: out, is: is.filter((l) => !was.includes(l)) }];
  });
  const shown: ArrangeView = { refusals: plan.refusals, notes: plan.notes ?? [], importers: plan.importers, lines: plan.op === 'move' ? lines : [], removes: plan.removes };
  return { refusals: plan.refusals, files: new Map(plan.edits.map((e) => [e.path, e.text])), removes: plan.removes, shown };
}

export function arrange(texts: ReadonlyMap<string, string>, ask: Arrange): Arranged {
  if (ask.op === 'moveFile') return view(texts, planMove(texts, ask.path, ask.to));
  if (ask.op === 'deleteFile') return view(texts, planDelete(texts, ask.path));
  if (ask.op === 'deleteTest') return view(texts, planDeleteTest(texts, ask.path, ask.test));
  if (ask.op === 'moveTest') return view(texts, planMoveTest(texts, ask.path, declOfTest(texts.get(ask.path) ?? '', ask.test) ?? NaN, ask.test, ask.to));
  if (ask.op !== 'share') throw new Error('there is no such thing to do');
  const { entries, broken } = entriesOf(texts);
  const unreadable = [ask.path, ask.file].find((p) => broken.has(p));
  const plan = planShare(entries, ask);
  const refusals = [...(unreadable === undefined ? [] : [`There is a mistake in ${unreadable} to fix first.`]), ...(plan.cannot === null ? plan.refusals : [plan.cannot])];
  const { files, ...shown } = plan;
  return { refusals, files, removes: [], shown: { ...shown, cannot: unreadable === ask.path ? refusals[0]! : plan.cannot, refusals } satisfies Omit<SharePlan, 'files'> };
}
