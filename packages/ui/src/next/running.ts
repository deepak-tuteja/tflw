// A run while it happens, folded over the tests the page already shows. Pure.
//
// The stream is one event per step, so a large suite sends thousands a second. `fold` takes a batch
// and copies each map once, and the page hands it what arrived since the last frame.

import { isRunOf } from '@tflw/lang';
import type { EndEvent, LoadTickEvent, LoadTickSecond, ReportEntry, RunEvent, StepResult } from '../contract';
import { keyOf, stateOf, type Choice, type Test, type TestState } from './model';

export interface Going {
  readonly name: string;
  readonly file: string;
  /** The steps done so far; the result's own once it ended. */
  readonly steps: readonly StepResult[];
  readonly result: ReportEntry | null;
  /** A row of the same name that already failed: the page keeps showing that one. */
  readonly failed: ReportEntry | null;
  readonly load: { readonly tick: LoadTickEvent; readonly seconds: readonly LoadTickSecond[] } | null;
}

export interface Running {
  readonly id: string;
  readonly choice: Choice | null;
  /** The tests this run was asked for, by key; `null` when it was started outside the page. */
  readonly planned: ReadonlySet<string> | null;
  readonly startedAt: number;
  /** Nobody but the terminal it was started in can stop it. */
  readonly outside: boolean;
  readonly stopping: boolean;
  readonly going: ReadonlyMap<string, Going>;
  readonly announced: number;
  readonly end: EndEvent | null;
}

export function started(id: string, choice: Choice | null, tests: readonly Test[] | null, startedAt: number, outside = false): Running {
  return { id, choice, planned: tests === null ? null : new Set(tests.map((t) => t.key)), startedAt, outside, stopping: false, going: new Map(), announced: 0, end: null };
}

const EMPTY = (file: string, name: string): Going => ({ file, name, steps: [], result: null, failed: null, load: null });

export function fold(run: Running, events: readonly RunEvent[]): Running {
  if (events.length === 0) return run;
  const going = new Map(run.going);
  const grown = new Map<string, StepResult[]>();
  let announced = run.announced;
  const at = (file: string | undefined, name: string): [string, Going] => {
    const key = keyOf(file ?? '', name);
    return [key, going.get(key) ?? EMPTY((file ?? '').replace(/^\.\//, ''), name)];
  };
  for (const e of events) {
    switch (e.type) {
      case 'run:start':
        announced += e.total;
        break;
      case 'test:start': {
        // Two tests run side by side send their events whole at the end, so a load test's ticks can
        // be here before its start is. And a retried test starts once.
        const [key, g] = at(e.file, e.name);
        if (g.result !== null || !going.has(key)) going.set(key, { ...EMPTY(g.file, e.name), failed: g.failed });
        break;
      }
      case 'step:end': {
        const [key, g] = at(e.file, e.test);
        let steps = grown.get(key);
        if (steps === undefined || steps !== g.steps) grown.set(key, (steps = [...g.steps]));
        steps.push(e.step);
        going.set(key, { ...g, steps });
        break;
      }
      case 'load:tick': {
        const [key, g] = at(e.file, e.test);
        going.set(key, { ...g, load: { tick: e, seconds: [...(g.load?.seconds ?? []), ...e.seconds] } });
        break;
      }
      case 'test:end': {
        const [key, g] = at(e.file, e.result.name);
        // A passing set-up is work, not a test; a failing one is in the report, and is counted.
        if (e.hook !== undefined && e.result.ok) going.delete(key);
        else {
          const result = g.failed ?? { ...e.result, file: g.file };
          going.set(key, { ...g, steps: 'steps' in result ? result.steps : g.steps, result, failed: result.ok ? null : result });
        }
        break;
      }
      case 'run:end':
        break;
    }
  }
  return { ...run, going, announced };
}

/** The tests as the page shows them while the run goes: what ran is new, what was asked for waits,
 *  and everything else keeps what it last did. */
export function during(tests: readonly Test[], run: Running): readonly Test[] {
  const out: Test[] = [];
  const shown = new Set<string>();
  const live = (t: Test, g: Going): Test => ({ ...t, state: g.result === null ? 'run' : stateOf(g.result), entry: g.result, run: null });
  const byFile = new Map<string, [string, Going][]>();
  for (const pair of run.going) byFile.set(pair[1].file, [...(byFile.get(pair[1].file) ?? []), pair]);
  for (const t of tests) {
    const g = run.going.get(t.key);
    if (g !== undefined) {
      shown.add(t.key);
      out.push(live(t, g));
      continue;
    }
    // A table that has never run is one tile until its rows begin to arrive under their own names.
    const rows = t.state === 'none' && t.name.includes('{') ? (byFile.get(t.file) ?? []).filter(([key, x]) => !shown.has(key) && isRunOf(t.written.name, x.name)) : [];
    if (rows.length > 0) {
      for (const [key, x] of rows) {
        shown.add(key);
        out.push(live({ ...t, key, name: x.name }, x));
      }
      continue;
    }
    out.push(run.end === null && run.planned?.has(t.key) ? { ...t, state: 'wait' } : t);
  }
  // A row whose values were changed runs under a name no run has had yet.
  for (const [key, x] of run.going) {
    if (shown.has(key)) continue;
    const t = tests.find((o) => o.file === x.file && o.written.name.includes('{') && isRunOf(o.written.name, x.name));
    if (t !== undefined) out.push(live({ ...t, key, name: x.name }, x));
  }
  return out;
}

export interface Progress {
  readonly done: number;
  readonly failed: number;
  readonly total: number;
}

export function progressOf(run: Running): Progress {
  let done = 0;
  let failed = 0;
  for (const g of run.going.values()) {
    if (g.result === null) continue;
    done += 1;
    if (!g.result.ok) failed += 1;
  }
  return { done, failed, total: Math.max(run.planned?.size ?? run.announced, done) };
}

/** What the page says once a run is over. */
export interface Ended {
  readonly choice: Choice | null;
  readonly stopped: boolean;
  readonly done: number;
  readonly failed: number;
  readonly total: number;
  /** The tests it reached, by key: the others still show an older result. */
  readonly ran: ReadonlySet<string>;
  /** Set when it ended with nothing to show; the text tflw printed. */
  readonly problem: string | null;
}

export function endedOf(run: Running, stderr: string | null): Ended {
  const p = progressOf(run);
  const ran = new Set([...run.going].filter(([, g]) => g.result !== null).map(([key]) => key));
  const stopped = run.stopping || run.end?.status === 'cancelled';
  return { choice: run.choice, stopped, ...p, ran, problem: p.done === 0 && !stopped ? (stderr?.trim() || 'tflw ended before any test began.') : null };
}

export const isStill = (state: TestState): boolean => state === 'wait' || state === 'run';
