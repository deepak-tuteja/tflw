// The kept runs: the row of them, what changed between two, and what one test did in each.
// Pure, so a test can hold it.

import type { HistoryView, KeptRun, Lens, ProjectView, ReportEntry, RunReport } from '../contract';
import { keyOf, testsOf, type Test } from './model';

const DAY = 86_400_000;
const clock = (d: Date): string => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const midnight = (d: Date): number => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** When a run was, in the reader's own time: the day as they would say it, and the clock. */
export function whenOf(startedAt: string, now = Date.now()): { readonly day: string; readonly time: string } {
  const d = new Date(startedAt);
  if (Number.isNaN(d.getTime())) return { day: 'Earlier', time: '' };
  const days = Math.round((midnight(new Date(now)) - midnight(d)) / DAY);
  const day =
    days === 0 ? 'Today'
    : days === 1 ? 'Yesterday'
    : days > 1 && days < 7 ? d.toLocaleDateString('en-GB', { weekday: 'short' })
    : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(d.getFullYear() === new Date(now).getFullYear() ? {} : { year: 'numeric' }) });
  return { day, time: clock(d) };
}
/** The same inside a sentence: `today at 14:05`, `on Tue at 14:05`. */
export function whenSaid(startedAt: string, now = Date.now()): string {
  const { day, time } = whenOf(startedAt, now);
  const said = day === 'Today' || day === 'Yesterday' || day === 'Earlier' ? day.toLowerCase() : `on ${day}`;
  return time === '' ? said : `${said} at ${time}`;
}

type Verdict = HistoryView['tests'][number]['verdicts'][number];

/** One test through the kept runs, newest first. `place` is where the run stands in `history.runs`. */
export interface Time {
  readonly place: number;
  readonly verdict: Verdict;
  readonly p95: number | null;
}

export class Past {
  /** Newest first, as the server sends them. */
  readonly kept: readonly KeptRun[];
  /** The places of the runs of everything, oldest first: the blocks of the row. */
  readonly whole: readonly number[];
  private readonly rows: ReadonlyMap<string, HistoryView['tests'][number]>;
  private readonly found: ReadonlyMap<string, HistoryView['findings'][number]>;

  constructor(history: HistoryView) {
    this.kept = history.kept;
    this.whole = history.kept.flatMap((k, i) => (k.part ? [] : [i])).reverse();
    this.rows = new Map(history.tests.map((t) => [keyOf(t.file, t.name), t]));
    this.found = new Map(history.findings.map((f) => [f.fingerprint, f]));
  }

  placeOf(id: string): number {
    return this.kept.findIndex((k) => k.id === id);
  }

  timesOf(key: string): readonly Time[] {
    const row = this.rows.get(key);
    return row === undefined ? [] : row.at.map((place, i) => ({ place, verdict: row.verdicts[i]!, p95: row.p95?.[i] ?? null }));
  }

  flaky(key: string): boolean {
    return this.rows.get(key)?.flaky === true;
  }

  /** The oldest kept run that saw this weakness, and the oldest of the newest runs that accepted it. */
  weakness(fingerprint: string): { readonly first: number; readonly accepted: number | null } | null {
    const f = this.found.get(fingerprint);
    if (f === undefined || f.at.length === 0) return null;
    let accepted: number | null = null;
    for (const at of f.at) {
      if (!f.accepted.includes(at)) break;
      accepted = at;
    }
    return { first: f.at.at(-1)!, accepted };
  }
}

export interface Changes {
  readonly bad: readonly string[];
  readonly fixed: readonly string[];
  readonly accepted: readonly string[];
  readonly slow: readonly string[];
}

/**
 * What is different from the run of everything before this one. `tests` is what the page shows, so
 * at the newest run it holds the small runs made since: a test fixed a minute ago is not "started
 * failing" because the last full run still has it so.
 */
export function changesOf(past: Past, block: number, tests: readonly Test[], acceptedOf: (t: Test) => boolean): Changes | null {
  const i = past.whole.indexOf(block);
  const before = i > 0 ? past.whole[i - 1]! : null;
  if (before === null) return null;
  const out = { bad: [] as string[], fixed: [] as string[], accepted: [] as string[], slow: [] as string[] };
  for (const t of tests) {
    const was = past.timesOf(t.key).find((x) => x.place === before);
    if (was === undefined || was.verdict === 'skip') continue;
    if (was.verdict === 'pass' && t.state === 'bad') out.bad.push(t.key);
    if (was.verdict === 'fail' && t.state === 'ok') (acceptedOf(t) ? out.accepted : out.fixed).push(t.key);
    const p95 = t.entry?.kind === 'workload' ? t.entry.metrics.durations.p95 : null;
    if (p95 !== null && was.p95 !== null && slower(was.p95, p95)) out.slow.push(t.key);
  }
  return out;
}

/** Twice as slow and more than a millisecond: on a fast answer, twice nothing is still nothing. */
export const slower = (before: number, after: number): boolean => after > before * 2 && after - before > 1;

/** What a test did lately, in one sentence. Null when it ran once: there is nothing to compare. */
export function storyOf(times: readonly Time[], at: number | null, said: (place: number) => string, more: { readonly accepted: boolean; readonly flaky: boolean }): string | null {
  const then = times.filter((t) => t.verdict !== 'skip' && (at === null || t.place >= at));
  const now = then[0];
  if (now === undefined || then.length < 2) return null;
  const failed = then.filter((t) => t.verdict === 'fail');
  if (failed.length === 0) return `Passed in all ${then.length} runs`;
  if (now.verdict === 'fail') {
    const end = then.findIndex((t) => t.verdict === 'pass');
    const streak = end === -1 ? then.length : end;
    if (streak > 1) return end === -1 ? `Failed in all ${then.length} runs` : `Failing since ${said(then[streak - 1]!.place)}`;
    const earlier = failed[1];
    return earlier === undefined ? 'Failing for the first time' : `Passed in between, and last failed ${said(earlier.place)}`;
  }
  const last = `Failed ${said(failed[0]!.place)}`;
  if (more.accepted) return `${last}. It passes now because the weakness was accepted`;
  return more.flaky ? `${last}, then passed again with no change to the file` : `${last}, then passed again`;
}

const KIND_OF: Readonly<Record<ReportEntry['kind'], Lens>> = { functional: 'api', workload: 'load', crawl: 'scan' };

/** The tests one kept run held, as it left them. A test that has gone from the project since is
 *  still there: it is what that run did. */
export function testsIn(project: ProjectView, id: string, report: RunReport): readonly Test[] {
  const names = new Set<string>();
  const tests: HistoryView['tests'][number][] = [];
  for (const e of report.tests) {
    const key = keyOf(e.file ?? '', e.name);
    if (names.has(key)) continue;
    names.add(key);
    const all = report.tests.filter((x) => x.name === e.name && x.file === e.file);
    const verdict: Verdict = all.some((x) => !x.ok) ? 'fail' : 'skipped' in e && e.skipped !== undefined ? 'skip' : 'pass';
    tests.push({ file: e.file ?? '', name: e.name, verdicts: [verdict], last: id, at: [0], failures: 0, flaky: false });
  }
  const shown = testsOf(project, { runs: [id], kept: [], findings: [], tests, thresholds: [] }, new Map([[id, report]])).filter((t) => t.state !== 'none');
  const have = new Set(shown.map((t) => t.key));
  const gone = report.tests.flatMap((e): Test[] => {
    const file = (e.file ?? '').replace(/^\.\//, '');
    const key = keyOf(file, e.name);
    if (have.has(key)) return [];
    have.add(key);
    const kind = KIND_OF[e.kind];
    return [{ key, file, name: e.name, written: { file, name: e.name, line: e.line ?? 1, tags: [], lenses: [kind] }, kind, state: 'skipped' in e && e.skipped !== undefined ? 'skip' : e.ok ? 'ok' : 'bad', entry: e, run: id, failures: 0 }];
  });
  return [...shown, ...gone];
}
