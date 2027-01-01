// What the new page does to the project's files at once, without a Save: sharing steps, and moving,
// renaming and deleting (`M282`). Each is planned from the files as they are, and the page can take the
// last one back.
//
// Pure, as `ui-refactor.ts` is: the server reads the files, asks here, and writes what comes out.

import { parseSource, planShare, type SharePlan, type ShareRequest, type SuiteEntry } from '@tflw/lang';

/** What the page asks for, by its `op`. */
export type Arrange = { readonly op: 'share' } & ShareRequest;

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

export function arrange(texts: ReadonlyMap<string, string>, ask: Arrange): Arranged {
  const { entries, broken } = entriesOf(texts);
  const unreadable = [ask.path, ask.file].find((p) => broken.has(p));
  const plan = planShare(entries, ask);
  const refusals = [...(unreadable === undefined ? [] : [`There is a mistake in ${unreadable} to fix first.`]), ...(plan.cannot === null ? plan.refusals : [plan.cannot])];
  const { files, ...shown } = plan;
  return { refusals, files, removes: [], shown: { ...shown, cannot: unreadable === ask.path ? refusals[0]! : plan.cannot, refusals } satisfies Omit<SharePlan, 'files'> };
}
