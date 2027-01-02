// Every test at once: what failed, what passed, and the run going on.

import { memo, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { KeptRun, Lens, ProjectFile, ReportEntry } from '../contract';
import { chosen, countsOf, KIND_NAME, KINDS, tagsOf, type Choice, type Test } from './model';
import { progressOf, type Ended, type Running } from './running';
import { Menu, num, plural, took } from './bits';
import { reasonOf } from './failure';
import { SEVERITY, titleOf } from './Security';
import type { Weakness } from './weakness';
import { usesSaid } from './SharedParts';
import type { Thing } from './shared';

/** Past this many, a passing test is a square and not a tile: a name nobody can find is no help. */
export const MANY = 200;
/** Failures told in a sentence above the wall; the rest are the red tiles below. */
const TOLD = 5;

const choiceName = (c: Choice): string => {
  switch (c.kind) {
    case 'all':
      return 'everything';
    case 'failed':
      return 'what failed';
    case 'kind':
      return KIND_NAME[c.lens];
    case 'tag':
      return c.tag.startsWith('@') ? c.tag : `@${c.tag}`;
    case 'file':
      return c.file;
    case 'files':
      return plural(c.files.length, 'file');
    case 'test':
      return c.written.name;
    case 'tests':
      return c.what;
  }
};

const timeOf = (entry: ReportEntry | null): number => (entry === null || entry.kind === 'workload' ? 0 : entry.durationMs);

interface TileProps {
  readonly test: Test;
  readonly faded: boolean;
  /** How far a load test is, 0 to 1; `null` for anything else. */
  readonly part: number | null;
  readonly times: number | null;
  readonly open: (t: Test) => void;
}

const Tile = memo(function Tile({ test, faded, part, times, open }: TileProps): ReactNode {
  const { state, entry } = test;
  const under =
    state === 'bad' ? <b>{reasonOf(entry)?.short ?? 'failed'}</b>
    : state === 'run' ? <small>{times === null ? 'running' : `${num(times)} times so far`}</small>
    : state === 'wait' ? <small>waiting</small>
    : state === 'skip' ? <small>skipped</small>
    : state === 'none' ? <small>not run yet</small>
    : test.failures > 0 ? <small className="lately">failed {test.failures === 1 ? 'once' : `${test.failures} times`} lately</small>
    : <small>{entry === null ? 'passed' : entry.kind === 'workload' ? plural(entry.metrics.iterations, 'time') : took(entry.durationMs)}</small>;
  return (
    <button type="button" className={`ti ${state}${faded ? ' out' : ''}`} data-test={test.name} data-state={state} title={test.name} onClick={() => open(test)} style={{ '--w': Math.log(timeOf(entry) + 1) / 7.6, ...(part === null ? {} : { '--part': part }) } as React.CSSProperties}>
      <span>{test.name}</span>
      {under}
      {part !== null && <i className="part" />}
    </button>
  );
});

const Square = memo(function Square({ test, faded, open }: { readonly test: Test; readonly faded: boolean; readonly open: (t: Test) => void }): ReactNode {
  return <button type="button" className={`sq ${test.state}${faded ? ' out' : ''}`} data-test={test.name} data-state={test.state} title={`${test.name}\n${test.file}`} aria-label={`${test.name}, ${test.file}`} onClick={() => open(test)} />;
});

export function Clock({ since }: { readonly since: number }): ReactNode {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const every = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(every);
  }, []);
  return took(Math.max(0, Math.floor((now - since) / 1000) * 1000)).replace('<1 ms', '0 s').replace('.0 s', ' s');
}

export interface WallProps {
  /** The run of the past on the page, or null for now. */
  readonly old: KeptRun | null;
  /** What stands under the headline: the row of past runs. */
  readonly row: ReactNode;
  readonly marked: readonly string[] | null;
  /** Still to fix. */
  readonly weaknesses: readonly Weakness[];
  /** When a failing test began to fail, or null when it is new. */
  readonly sinceOf: (t: Test) => string | null;
  readonly toSecurity: () => void;
  readonly tests: readonly Test[];
  readonly files: readonly ProjectFile[];
  readonly run: Running | null;
  readonly ended: Ended | null;
  readonly lastMs: number | null;
  readonly start: (c: Choice) => void;
  readonly open: (t: Test) => void;
  readonly things: readonly Thing[];
  readonly openThing: (t: Thing) => void;
}

function Headline({ tests, run, ended }: Pick<WallProps, 'tests' | 'run' | 'ended'>): ReactNode {
  const c = countsOf(tests);
  if (run !== null) {
    const p = progressOf(run);
    if (run.stopping) return <h1>Stopping. The tests already running finish first.</h1>;
    // Started somewhere else: how many it will run is not known here, only how many it has.
    if (run.planned === null) return <h1>Running. <em className="now">{num(p.done)}</em> done.</h1>;
    return (
      <h1>
        Running <em className="now">{num(Math.min(p.total, p.done + 1))}</em> of {num(p.total)}
        {run.choice !== null && run.choice.kind !== 'all' && <small> {choiceName(run.choice)}</small>}
      </h1>
    );
  }
  if (ended?.problem) return <h1><em className="bad">The run could not start.</em></h1>;
  if (ended?.stopped) {
    return (
      <h1>
        Stopped after {num(ended.done)} of {num(ended.total)}.{ended.failed > 0 && <em className="bad"> {num(ended.failed)} failed.</em>}
      </h1>
    );
  }
  const others = [c.ok > 0 ? `${num(c.ok)} passed` : '', c.skip > 0 ? `${num(c.skip)} skipped` : '', c.none > 0 ? `${num(c.none)} not run yet` : ''].filter((s) => s !== '');
  if (c.bad > 0) {
    return (
      <h1>
        <em className="bad">{plural(c.bad, 'test')} failed.</em>
        {others.length === 1 && c.ok > 0 ? ` The other ${others[0]}.` : others.length > 0 ? ` ${others.join(', ')}.` : ''}
      </h1>
    );
  }
  if (c.ok === 0 && c.skip === 0) return <h1>{plural(tests.length, 'test')}, {tests.length === 1 ? 'not run yet' : 'none run yet'}.</h1>;
  return (
    <h1>
      <em className="ok">{others.length === 1 ? `All ${num(c.ok)} passed.` : `${num(c.ok)} passed.`}</em>
      {others.length > 1 && ` ${others.slice(1).join(', ')}.`}
    </h1>
  );
}

/** What just happened, when the headline does not say it: a small run changes only its own tests. */
function Note({ ended, start }: Pick<WallProps, 'ended' | 'start'>): ReactNode {
  if (ended === null) return null;
  if (ended.problem !== null) return <pre className="problem" data-note>{ended.problem}</pre>;
  const left = ended.total - ended.done;
  if (ended.stopped) {
    return (
      <p className="note" data-note>
        {left > 0 && `${left === 1 ? 'The other one shows' : `The other ${num(left)} show`} what ${left === 1 ? 'it' : 'they'} did last time. `}
        {ended.choice !== null && <button type="button" className="lk" onClick={() => start(ended.choice!)}>Run {ended.choice.kind === 'all' ? 'all' : 'them'} again</button>}
      </p>
    );
  }
  if (ended.choice === null || ended.choice.kind === 'all') return null;
  const ok = ended.done - ended.failed;
  const was = ended.choice.kind === 'failed';
  const verdict =
    ended.failed === 0 ? (ended.done === 1 ? 'it passed' : 'all passed')
    : ok > 0 ? `${num(ok)} passed, ${num(ended.failed)} failed`
    : ended.failed === 1 ? `it ${was ? 'still fails' : 'failed'}`
    : `${ended.failed === 2 ? 'both' : `all ${num(ended.failed)}`} ${was ? 'still fail' : 'failed'}`;
  return (
    <p className="note" data-note>
      You just ran {ended.choice.kind === 'test' ? `“${choiceName(ended.choice)}”` : `${choiceName(ended.choice)}, ${plural(ended.done, 'test')}`}: <b className={ended.failed > 0 ? 'bad' : 'ok'}>{verdict}</b>.
    </p>
  );
}

function Weak({ w, old, tests, see }: { readonly w: Weakness; readonly old: boolean; readonly tests: readonly Test[]; readonly see: (t: Test | null) => void }): ReactNode {
  const first = tests.find((t) => w.seen.includes(t.key)) ?? null;
  return (
    <section className="look" data-weak={w.rule}>
      <div>
        <h2>{titleOf(w)}</h2>
        <p>{SEVERITY[w.severity]} weakness on {w.endpoint}, found by {plural(w.seen.length, 'test')}</p>
      </div>
      <button type="button" className="b p" onClick={() => see(old ? first : null)} aria-label={`See: ${titleOf(w)}`}>See it</button>
    </section>
  );
}

function Failed({ test, since, open }: { readonly test: Test; readonly since: string | null; readonly open: (t: Test) => void }): ReactNode {
  const r = reasonOf(test.entry);
  return (
    <section className="look" data-failed={test.name}>
      <div>
        <h2>{test.name}</h2>
        <p>
          {test.file}
          {r !== null && (
            <>
              {r.line !== null && `, line ${r.line}`}: {r.gap === null ? r.text : <>expected {r.gap.what} <b>{r.gap.want}</b>, got <b>{r.gap.got}</b></>}
            </>
          )}
          {since !== null && `, failing since ${since}`}
        </p>
      </div>
      <button type="button" className="b p" onClick={() => open(test)} aria-label={`Open ${test.name}`}>Open it</button>
    </section>
  );
}

const STEPS_OF: Readonly<Record<Lens, string>> = { api: 'with API steps', browser: 'with browser steps', load: 'load tests', scan: 'with security checks' };

export function Wall({ old, row, marked, weaknesses, sinceOf, toSecurity, tests, files, run, ended, lastMs, start, open, things, openThing }: WallProps): ReactNode {
  const many = tests.length > MANY;
  const weak = run === null ? weaknesses.filter((w) => !w.slight) : [];
  const told = new Set(weak.flatMap((w) => w.seen));
  // A weakness is told once, however many tests it fails.
  const bad = run === null ? tests.filter((t) => t.state === 'bad' && !(told.has(t.key) && reasonOf(t.entry)?.weakness === true)) : [];
  const broken = old === null ? files.filter((f) => f.errors > 0) : [];
  const stand = useMemo(() => (marked === null ? null : new Set(marked)), [marked]);
  const faded = (t: Test): boolean =>
    run !== null ? run.planned !== null && !run.planned.has(t.key) && !run.going.has(t.key)
    : stand !== null ? !stand.has(t.key)
    : ended !== null && ended.stopped && !ended.ran.has(t.key);
  const shared = run === null && old === null ? things.filter((t) => t.kind === 'action') : [];
  const lanes = useMemo(() => KINDS.map((lens) => ({ lens, mine: tests.filter((t) => t.kind === lens), runs: chosen(tests, { kind: 'kind', lens }).length })).filter((l) => l.mine.length > 0), [tests]);
  const draw = (t: Test, tile: boolean): ReactNode => {
    if (!tile) return <Square key={t.key} test={t} faded={faded(t)} open={open} />;
    const load = t.state === 'run' ? (run?.going.get(t.key)?.load ?? null) : null;
    const planned = load?.tick.plannedMs ?? 0;
    return <Tile key={t.key} test={t} faded={faded(t)} part={planned > 0 ? Math.min(1, load!.tick.elapsedMs / planned) : null} times={load?.tick.iterations ?? null} open={open} />;
  };
  return (
    <main className="wall" id="main">
      <div className="big">
        <Headline tests={tests} run={run} ended={ended} />
        {run !== null ? (
          <>
            <p><b><Clock since={run.startedAt} /></b>so far</p>
            <p><b className={progressOf(run).failed > 0 ? 'bad' : undefined}>{num(progressOf(run).failed)}</b>failed</p>
          </>
        ) : (
          <>
            {lastMs !== null && <p><b>{took(lastMs)}</b>{old === null ? 'last run' : 'this run'}</p>}
            {old === null && <p><b>{num(files.filter((f) => f.tests.length + f.crawls.length > 0).length)}</b>files</p>}
          </>
        )}
      </div>
      {run === null && row}
      {run === null && <Note ended={ended} start={start} />}
      {run === null && broken.length > 0 && (
        <section className="look" data-broken>
          <div>
            <h2>{broken.length === 1 ? `${broken[0]!.path} has ${plural(broken[0]!.errors, 'error')}` : `${plural(broken.length, 'file')} have errors`}</h2>
            <p>tflw runs nothing until {broken.length === 1 && broken[0]!.errors === 1 ? 'it is' : 'they are'} fixed. <b>npx tflw check</b> shows where.</p>
          </div>
        </section>
      )}
      {bad.slice(0, TOLD).map((t) => <Failed key={t.key} test={t} since={sinceOf(t)} open={open} />)}
      {bad.length > TOLD && <p className="note">And {num(bad.length - TOLD)} more, in red below.</p>}
      {weak.slice(0, TOLD).map((w) => <Weak key={w.id} w={w} old={old !== null} tests={tests} see={(t) => (t === null ? toSecurity() : open(t))} />)}
      {lanes.map(({ lens, mine, runs }) => (
        <section key={lens} className={`lane k-${lens}`} data-lane={lens} aria-label={`${KIND_NAME[lens]} tests`}>
          <h2>
            {KIND_NAME[lens]}
            <small>{plural(mine.length, 'test')}</small>
            {run === null && old === null && (
              <button type="button" className="lk" onClick={() => start({ kind: 'kind', lens })}>
                {runs === mine.length ? `Run ${runs === 1 ? 'it' : 'these'}` : `Run all ${num(runs)} ${STEPS_OF[lens]}`}
              </button>
            )}
          </h2>
          {many ? (
            <div>
              {/* While a run goes every test keeps its place; after it, the failures come to the front. */}
              {run === null && mine.some((t) => t.state === 'bad') && <div className="tl">{mine.filter((t) => t.state === 'bad').map((t) => draw(t, true))}</div>}
              <div className="sqs">{mine.filter((t) => run !== null || t.state !== 'bad').map((t) => draw(t, false))}</div>
            </div>
          ) : (
            <div className="tl">{mine.map((t) => draw(t, true))}</div>
          )}
        </section>
      ))}
      {shared.length > 0 && (
        <section className="lane" data-lane="shared" aria-label="Shared steps">
          <h2>Shared steps<small>{num(shared.length)}</small></h2>
          <div className="tl">{shared.map((t) => <button key={t.key} type="button" className="ti sh" data-shared-row={t.id} title={t.name} onClick={() => openThing(t)}><span>{t.name}</span><small>{usesSaid(t)}</small></button>)}</div>
        </section>
      )}
    </main>
  );
}

export function RunButton({ tests, run, start, stop }: { readonly tests: readonly Test[]; readonly run: Running | null; readonly start: (c: Choice) => void; readonly stop: () => void }): ReactNode {
  const groups = useMemo(() => {
    const failed = chosen(tests, { kind: 'failed' }).length;
    return [
      { items: failed === 0 ? [] : [{ label: 'What failed', count: failed, pick: () => start({ kind: 'failed' }) }] },
      { title: 'One kind', items: KINDS.map((lens) => ({ label: KIND_NAME[lens], count: chosen(tests, { kind: 'kind', lens }).length, pick: () => start({ kind: 'kind', lens }) })).filter((i) => i.count > 0) },
      { title: 'With a tag', items: tagsOf(tests).map(({ tag, count }) => ({ label: tag.startsWith('@') ? tag : `@${tag}`, count, pick: () => start({ kind: 'tag', tag }) })) },
    ];
  }, [tests, start]);
  if (run !== null) {
    if (run.outside) return <span className="mut" data-outside>Running in a terminal</span>;
    return <button type="button" className="b stop" data-stop onClick={stop} disabled={run.stopping}>{run.stopping ? 'Stopping…' : 'Stop'}</button>;
  }
  return (
    <span className="split">
      <button type="button" className="b p" data-run-all onClick={() => start({ kind: 'all' })} disabled={tests.length === 0}>Run all</button>
      <Menu label="Run only some tests" className="b p" sign="▾" groups={groups} />
    </span>
  );
}
