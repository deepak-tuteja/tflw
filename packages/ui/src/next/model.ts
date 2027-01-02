// What the new page knows about a project: every test, the last thing it did, and what a run of some
// of them would contain. Pure, so a test can hold it.

import { writtenNameOf } from '@tflw/lang';
import type { HistoryView, Lens, ProjectView, ReportEntry, RunReport, RunRequest } from '../contract';

/** The four kinds of test, in the order the page always lists them. */
export const KINDS: readonly Lens[] = ['api', 'browser', 'load', 'scan'];
export const KIND_NAME: Readonly<Record<Lens, string>> = { api: 'API', browser: 'Browser', load: 'Load', scan: 'Security' };

/** What a test is doing, or last did. `none`: no kept run has it. */
export type TestState = 'ok' | 'bad' | 'skip' | 'none' | 'wait' | 'run';

/** A test as it is written. One written with a table is one of these and several `Test`s. */
export interface Written {
  readonly file: string;
  readonly name: string;
  readonly line: number;
  readonly tags: readonly string[];
  readonly lenses: readonly Lens[];
}

export interface Test {
  /** `file`, a NUL, and the name the run gives it. */
  readonly key: string;
  readonly file: string;
  readonly name: string;
  readonly written: Written;
  readonly kind: Lens;
  readonly state: TestState;
  /** The newest result, and the kept run it came from. */
  readonly entry: ReportEntry | null;
  readonly run: string | null;
  /** How many of the kept runs it failed in. */
  readonly failures: number;
}

const norm = (path: string): string => path.replace(/^\.\//, '');
export const keyOf = (file: string, name: string): string => `${norm(file)}\u0000${name}`;

/** One lane for each test on the wall. A test can do several kinds of work; the lane is the heaviest. */
export function kindOf(lenses: readonly Lens[]): Lens {
  return lenses.includes('load') ? 'load' : lenses.includes('scan') ? 'scan' : lenses.includes('browser') ? 'browser' : 'api';
}

export function stateOf(entry: ReportEntry): TestState {
  return 'skipped' in entry && entry.skipped !== undefined ? 'skip' : entry.ok ? 'ok' : 'bad';
}

/** The kept runs whose results are some test's newest: the only ones the page has to read. */
export function runsNeeded(history: HistoryView): readonly string[] {
  return [...new Set(history.tests.map((t) => t.last).filter((id) => id !== ''))];
}

interface Known {
  readonly name: string;
  readonly entry: ReportEntry | null;
  readonly run: string;
  readonly verdict: 'pass' | 'fail' | 'skip';
  readonly failures: number;
}

/**
 * Every test of the project with its newest result.
 *
 * A table's rows are only known from a run, so they come from the newest run that had any of them,
 * and a row the file no longer has goes away with that run. A run that was stopped half way held
 * only some of the rows, so the rest come from the run before it.
 */
export function testsOf(project: ProjectView, history: HistoryView | null, reports: ReadonlyMap<string, RunReport>): readonly Test[] {
  const age = new Map((history?.runs ?? []).map((id, i) => [id, i] as const));
  const entries = new Map<string, Map<string, ReportEntry>>();
  for (const [id, report] of reports) {
    const byKey = new Map<string, ReportEntry>();
    // Rows whose table is not in the name all have one name. The one that failed is the one to show.
    for (const e of report.tests) {
      const key = keyOf(e.file ?? '', e.name);
      if (byKey.get(key)?.ok !== false) byKey.set(key, e);
    }
    entries.set(id, byKey);
  }
  const byFile = new Map<string, Known[]>();
  for (const t of history?.tests ?? []) {
    const file = norm(t.file);
    const verdict = t.verdicts[0];
    if (verdict === undefined) continue;
    const list = byFile.get(file) ?? [];
    list.push({ name: t.name, entry: entries.get(t.last)?.get(keyOf(file, t.name)) ?? null, run: t.last, verdict, failures: t.failures });
    byFile.set(file, list);
  }
  const ageOf = (run: string): number => age.get(run) ?? Infinity;
  const out: Test[] = [];
  for (const f of project.files) {
    const file = norm(f.path);
    const known = byFile.get(file) ?? [];
    const declared: Written[] = [
      ...f.tests.map((t) => ({ file, name: t.name, line: t.line, tags: t.tags, lenses: t.lenses })),
      ...f.crawls.map((c) => ({ file, name: c.name, line: c.line, tags: [], lenses: c.lenses })),
    ].sort((a, b) => a.line - b.line);
    const names = declared.map((w) => w.name);
    const claimed = new Map(known.map((k) => [k, writtenNameOf(names, k.name)] as const));
    let newest = Infinity;
    for (const w of declared) {
      const mine = known.filter((k) => claimed.get(k) === w.name).sort((a, b) => ageOf(a.run) - ageOf(b.run));
      const rows: Known[] = [];
      for (const k of mine) {
        const last = rows.at(-1);
        if (last !== undefined && last.run !== k.run && reports.get(last.run)?.aborted !== true) break;
        rows.push(k);
      }
      // In the order the run reported them, which is the table's.
      const order = (k: Known): number => [...(entries.get(k.run)?.keys() ?? [])].indexOf(keyOf(file, k.name));
      if (rows.length > 1) rows.sort((a, b) => order(a) - order(b));
      const kind = kindOf(w.lenses);
      if (rows.length === 0) out.push({ key: keyOf(file, w.name), file, name: w.name, written: w, kind, state: 'none', entry: null, run: null, failures: 0 });
      for (const k of rows) {
        newest = Math.min(newest, ageOf(k.run));
        out.push({ key: keyOf(file, k.name), file, name: k.name, written: w, kind, state: k.verdict === 'pass' ? 'ok' : k.verdict === 'fail' ? 'bad' : 'skip', entry: k.entry, run: k.run, failures: k.failures });
      }
    }
    // A set-up that runs once for the file is no test, and it is in a report only when it failed.
    // Then the file's tests did not run at all, so it stands for them until one of them runs again.
    for (const k of known) {
      if ((k.name !== 'before file' && k.name !== 'after file') || k.verdict !== 'fail' || ageOf(k.run) > newest) continue;
      const first = declared[0];
      if (first === undefined) continue;
      out.push({ key: keyOf(file, k.name), file, name: k.name === 'before file' ? 'The set-up before this file' : 'The clean-up after this file', written: first, kind: kindOf(first.lenses), state: 'bad', entry: k.entry, run: k.run, failures: k.failures });
    }
  }
  return out;
}

/** Which tests to run, as the page offers it. */
export type Choice =
  | { readonly kind: 'all' }
  | { readonly kind: 'failed' }
  | { readonly kind: 'kind'; readonly lens: Lens }
  | { readonly kind: 'tag'; readonly tag: string }
  | { readonly kind: 'file'; readonly file: string }
  | { readonly kind: 'files'; readonly files: readonly string[] }
  | { readonly kind: 'test'; readonly written: Written }
  /** The tests that use something; `what` is what they have in common, in words. */
  | { readonly kind: 'tests'; readonly tests: readonly { readonly file: string; readonly test: string }[]; readonly what: string };

/** The tests a choice runs: what `tflw run` will keep, so a count beside a choice is what runs. */
export function chosen(tests: readonly Test[], choice: Choice): readonly Test[] {
  switch (choice.kind) {
    case 'all':
      return tests;
    case 'failed': {
      const failing = new Set(tests.filter((t) => t.state === 'bad').map((t) => t.written));
      return tests.filter((t) => failing.has(t.written));
    }
    case 'kind':
      return tests.filter((t) => t.written.lenses.includes(choice.lens));
    case 'tag':
      return tests.filter((t) => t.written.tags.includes(choice.tag));
    case 'file':
      return tests.filter((t) => t.file === choice.file);
    case 'files':
      return tests.filter((t) => choice.files.includes(t.file));
    case 'test':
      return tests.filter((t) => t.file === choice.written.file && t.written.name === choice.written.name);
    case 'tests': {
      // As `tflw run` reads it: these names, in any of these files.
      const files = new Set(choice.tests.map((t) => t.file));
      const names = new Set(choice.tests.map((t) => t.test));
      return tests.filter((t) => files.has(t.file) && names.has(t.written.name));
    }
  }
}

export function requestOf(choice: Choice): RunRequest {
  switch (choice.kind) {
    case 'all':
      return {};
    case 'failed':
      return { failed: true };
    case 'kind':
      return { kinds: [choice.lens] };
    case 'tag':
      return { tags: [choice.tag] };
    case 'file':
      return { files: [choice.file] };
    case 'files':
      return { files: choice.files };
    case 'test':
      return { files: [choice.written.file], only: choice.written.name };
    case 'tests':
      return { files: [...new Set(choice.tests.map((t) => t.file))], only: [...new Set(choice.tests.map((t) => t.test))] };
  }
}

export function tagsOf(tests: readonly Test[]): readonly { readonly tag: string; readonly count: number }[] {
  const counts = new Map<string, number>();
  for (const t of tests) for (const tag of new Set(t.written.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export interface Counts {
  readonly ok: number;
  readonly bad: number;
  readonly skip: number;
  readonly none: number;
}

export function countsOf(tests: readonly { readonly state: TestState }[]): Counts {
  const n = { ok: 0, bad: 0, skip: 0, none: 0 };
  for (const t of tests) {
    if (t.state === 'ok') n.ok += 1;
    else if (t.state === 'bad') n.bad += 1;
    else if (t.state === 'skip') n.skip += 1;
    else if (t.state === 'none') n.none += 1;
  }
  return n;
}
