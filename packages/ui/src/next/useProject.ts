// Everything the page has read: the project, what each test last did, and the run going on now.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cancelRun, getHistory, getNewest, getProject, getResults, getRuns, getShared, getStderr, startRun, subscribe } from '../api';
import type { HistoryView, ProjectView, ReportEntry, RunEvent, RunReport, UnconfiguredView } from '../contract';
import { chosen, requestOf, runsNeeded, testsOf, type Choice, type Test } from './model';
import { NOTHING_SHARED, type SharedView } from './shared';
import { during, endedOf, fold, started, type Ended, type Running } from './running';

/** What arrives between two paints is folded at once: a large suite sends thousands a second. */
const BATCH_MS = 50;
/** How often to look for a run started in a terminal. The answer is one small file, and a run of two
 *  seconds that falls between two looks is never seen. */
const POLL_MS = 1_000;
/** `results.json` can be megabytes; a browser opens six connections to one host anyway. */
const AT_ONCE = 4;

interface Read {
  readonly project: ProjectView;
  readonly history: HistoryView;
  readonly reports: ReadonlyMap<string, RunReport>;
  readonly tests: readonly Test[];
  readonly shared: SharedView;
}

export interface ProjectState {
  readonly read: Read | null;
  readonly unconfigured: UnconfiguredView | null;
  readonly problem: string | null;
  /** Every test, with the run going on folded in. */
  readonly tests: readonly Test[];
  readonly run: Running | null;
  readonly ended: Ended | null;
  readonly start: (choice: Choice) => void;
  /** One test of a file that is no part of the project, and the result it left. */
  readonly attempt: (file: string, only: string) => Promise<Attempt>;
  readonly stop: () => void;
  /** Reads the project again; what is started after it is started from what it read. */
  readonly refresh: () => Promise<void>;
}

export type Attempt = { readonly entries: readonly ReportEntry[] } | { readonly problem: string };

const NO_TESTS: readonly Test[] = [];

export function useProject(): ProjectState {
  const [read, setRead] = useState<Read | null>(null);
  const [unconfigured, setUnconfigured] = useState<UnconfiguredView | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [run, setRun] = useState<Running | null>(null);
  const [ended, setEnded] = useState<Ended | null>(null);
  const reports = useRef(new Map<string, RunReport>());
  const following = useRef<string | null>(null);
  const over = useRef(new Set<string>());
  /** Who waits for a run that is an attempt: it ends with them, and not on the wall. */
  const attempts = useRef(new Map<string, (stderr: string | null) => void>());
  /** The newest run the page has read, and how often a newer one could not be. */
  const known0 = useRef<readonly Test[]>(NO_TESTS);
  const newest = useRef<string | null>(null);
  const tries = useRef({ id: '', n: 0 });
  const unfollow = useRef<() => void>(() => undefined);

  const asked = useRef(0);
  const latest = useRef<Promise<void>>(Promise.resolve());
  const reading = useCallback(async (mine: number): Promise<void> => {
    try {
      // Without it every test is there all the same.
      const [project, shared] = await Promise.all([getProject(), getShared().catch(() => NOTHING_SHARED)]);
      if (!project.configured) {
        setUnconfigured(project);
        return;
      }
      const history = await getHistory();
      newest.current = history.runs[0] ?? null;
      const need = runsNeeded(history);
      const missing = need.filter((id) => !reports.current.has(id));
      const worker = async (): Promise<void> => {
        for (let id = missing.shift(); id !== undefined; id = missing.shift()) {
          const report = await getResults(id).catch(() => null);
          if (report !== null) reports.current.set(id, report);
        }
      };
      await Promise.all(Array.from({ length: AT_ONCE }, worker));
      for (const id of reports.current.keys()) if (!need.includes(id)) reports.current.delete(id);
      // One that was asked later reads a newer project than this, and whoever waits wants that one.
      if (mine !== asked.current) return await latest.current;
      setUnconfigured(null);
      known0.current = testsOf(project, history, reports.current);
      setRead({ project, history, reports: new Map(reports.current), tests: known0.current, shared });
      setProblem(null);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : String(e));
    }
  }, []);
  const refresh = useCallback((): Promise<void> => (latest.current = reading(++asked.current)), [reading]);

  const follow = useCallback(
    (first: Running) => {
      if (following.current !== null) return;
      following.current = first.id;
      setEnded(null);
      setRun(first);
      let now = first;
      let waiting: RunEvent[] = [];
      let timer: ReturnType<typeof setTimeout> | null = null;
      const flush = (): void => {
        timer = null;
        now = fold(now, waiting);
        waiting = [];
        // `stopping` is set by the button, on the state and not here.
        setRun((was) => (was === null ? now : { ...now, stopping: was.stopping }));
      };
      const close = subscribe(first.id, {
        open: () => {
          waiting = [];
          now = first;
        },
        event: (e) => {
          waiting.push(e);
          timer ??= setTimeout(flush, BATCH_MS);
        },
        noise: () => undefined,
        end: (end) => {
          if (timer !== null) clearTimeout(timer);
          now = { ...fold(now, waiting), end };
          void (async () => {
            const stderr = [...now.going.values()].some((g) => g.result !== null) ? null : await getStderr(first.id).catch(() => null);
            // The kept report first, then the live picture goes: nothing blinks back in between.
            await refresh();
            over.current.add(first.id);
            following.current = null;
            const waits = attempts.current.get(first.id);
            if (waits !== undefined) {
              attempts.current.delete(first.id);
              setRun(null);
              return waits(stderr);
            }
            setRun((was) => {
              setEnded(endedOf({ ...now, stopping: was?.stopping ?? false }, stderr));
              return null;
            });
          })();
        },
      });
      unfollow.current = () => {
        if (timer !== null) clearTimeout(timer);
        close();
        following.current = null;
      };
    },
    [refresh],
  );

  useEffect(() => {
    void refresh();
    return () => unfollow.current();
  }, [refresh]);

  // A run started in a terminal or another tab is followed like one started here, and a file changed
  // in an editor is read again when the reader comes back to the page.
  useEffect(() => {
    let first = true;
    const look = async (): Promise<void> => {
      if (document.visibilityState !== 'visible' || following.current !== null) return;
      const runs = await getRuns().catch(() => null);
      if (runs === null || following.current !== null) return;
      const going = runs.find((r) => r.status === 'running');
      const done = runs.filter((r) => r.status !== 'running' && !over.current.has(r.id));
      for (const r of done) over.current.add(r.id);
      if (going !== undefined) follow(started(going.id, null, null, Date.parse(going.startedAt), going.followed === true));
      else if (done.length > 0 && !first) await refresh();
      else if (!first) {
        // A run over in less than a second was never seen going, and is found by what it left.
        const { id } = await getNewest().catch(() => ({ id: null }));
        if (id === null || id === newest.current || following.current !== null) return;
        tries.current = { id, n: tries.current.id === id ? tries.current.n + 1 : 1 };
        if (tries.current.n <= 3) await refresh();
      }
      first = false;
    };
    void look();
    const every = setInterval(() => void look(), POLL_MS);
    const back = (): void => {
      if (document.visibilityState === 'visible' && following.current === null) void refresh();
    };
    document.addEventListener('visibilitychange', back);
    addEventListener('focus', back);
    return () => {
      clearInterval(every);
      document.removeEventListener('visibilitychange', back);
      removeEventListener('focus', back);
    };
  }, [follow, refresh]);

  const known = read?.tests ?? NO_TESTS;
  const tests = useMemo(() => (run === null ? known : during(known, run)), [known, run]);

  const starting = useRef(false);
  const start = useCallback(
    (choice: Choice) => {
      if (following.current !== null || starting.current) return;
      const picked = chosen(known0.current, choice);
      if (picked.length === 0) return;
      starting.current = true;
      setEnded(null);
      startRun(requestOf(choice))
        .then((r) => follow(started(r.id, choice, picked, Date.now())))
        .catch((e: unknown) => setEnded({ choice, stopped: false, done: 0, failed: 0, total: picked.length, ran: new Set(), problem: e instanceof Error ? e.message : String(e) }))
        .finally(() => {
          starting.current = false;
        });
    },
    [follow],
  );
  const attempt = useCallback(async (file: string, only: string): Promise<Attempt> => {
    if (following.current !== null || starting.current) return { problem: 'Another run is going on.' };
    starting.current = true;
    try {
      const r = await startRun({ files: [file], only, evidence: 'full', trace: true });
      const stderr = await new Promise<string | null>((done) => {
        attempts.current.set(r.id, done);
        follow(started(r.id, null, [], Date.now()));
      });
      const report = await getResults(r.id).catch(() => null);
      const entries = report?.tests.filter((t) => t.file === file) ?? [];
      return entries.length > 0 ? { entries } : { problem: stderr?.trim() || 'It did not run.' };
    } catch (e) {
      return { problem: e instanceof Error ? e.message : String(e) };
    } finally {
      starting.current = false;
    }
  }, [follow]);
  const id = run?.id;
  const stop = useCallback(() => {
    if (id === undefined) return;
    setRun((was) => (was === null ? null : { ...was, stopping: true }));
    void cancelRun(id);
  }, [id]);

  return { read, unconfigured, problem, tests, run, ended, start, attempt, stop, refresh };
}
