// One test: what it did, as steps, as a picture or as its text, and what came back beside it.

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { getFile } from '../api';
import type { KeptRun } from '../contract';
import { chosen, KIND_NAME, type Choice, type Test } from './model';
import { isStill, type Running } from './running';
import { num, plural, Source, took } from './bits';
import { reasonOf, Why } from './failure';
import { cardsOf, restOf, textOf } from './steps';
import { Steps } from './StepList';
import { Flow } from './Flow';
import { Aside } from './Answer';
import { LiveLoad, LoadResult } from './LoadView';
import type { View } from './where';

const VIEWS: readonly (readonly [View, string])[] = [['steps', 'Steps'], ['flow', 'Flow'], ['source', 'Source']];

/** The file's text, read again after each run and when the reader comes back. */
function useText(file: string, stamp: unknown): string | null {
  const [text, setText] = useState<{ readonly file: string; readonly text: string } | null>(null);
  useEffect(() => {
    let gone = false;
    getFile(file).then((f) => !gone && setText({ file, text: f.text })).catch(() => undefined);
    return () => {
      gone = true;
    };
  }, [file, stamp]);
  return text?.file === file ? text.text : null;
}

export interface TestPageProps {
  readonly test: Test;
  readonly tests: readonly Test[];
  readonly run: Running | null;
  /** The run of the past this is, or null for now. */
  readonly old: KeptRun | null;
  /** The file has the same text it had when this result was made, as far as the kept runs can tell. */
  readonly same: boolean;
  /** What it did run by run, above the tools; and how its speed went, below its numbers. */
  readonly strip: ReactNode;
  readonly trend: ReactNode;
  /** Changes whenever the project is read again. */
  readonly stamp: unknown;
  readonly view: View;
  readonly toView: (v: View) => void;
  readonly start: (c: Choice) => void;
}

export function TestPage({ old, same, strip, trend, test, tests, run, stamp, view, toView, start }: TestPageProps): ReactNode {
  const [picked, setPicked] = useState<number | null>(null);
  const text = useText(test.file, stamp);
  const going = run?.going.get(test.key) ?? null;
  const live = test.state === 'run';
  const entry = test.entry;
  const load = test.kind === 'load' || entry?.kind === 'workload';
  const steps = useMemo(() => (live ? (going?.steps ?? []) : entry !== null && 'steps' in entry ? entry.steps : []), [live, going, entry]);
  const skipped = entry !== null && 'skipped' in entry ? entry.skipped : undefined;
  const cards = useMemo(() => cardsOf(steps, test.file, text === null || !same ? [] : restOf(text, test.written, steps, test.file)), [steps, test, text, same]);
  const bad = steps.findIndex((s) => !s.ok);
  const at = picked !== null && picked < steps.length ? picked : live ? steps.length - 1 : bad !== -1 ? bad : 0;
  const rows = chosen(tests, { kind: 'test', written: test.written }).length;
  const reason = reasonOf(entry);
  const range = text === null ? null : textOf(text, test.written.line);
  const source = text !== null && range !== null && <Source text={text} from={range.from} to={range.to} bad={same ? (reason?.line ?? null) : null} />;
  const asked = run?.planned?.has(test.key) === true;
  // A failure with no step of its own to stand under: a set-up, a session, a name.
  const loose = entry !== null && !entry.ok && !live && (load || bad === -1);
  const attempts = entry !== null && 'attempts' in entry && entry.ok ? (entry.attempts?.length ?? 1) : 1;
  const wide = !load && view === 'flow';

  const shown = { cards, entry, live, at, pick: setPicked };
  return (
    <>
      <main className={`test k-${test.kind}${wide ? ' wide' : ''}`} id="main" data-test-page={test.name} data-state={test.state}>
        <p className="meta">
          <b className="kind">{KIND_NAME[test.kind]}</b>
          <span>{test.file}, line {test.written.line}</span>
          {entry !== null && entry.kind !== 'workload' && !isStill(test.state) && <span>{took(entry.durationMs)}</span>}
          {test.written.tags.map((t) => <span key={t} className="tag">{t.startsWith('@') ? t : `@${t}`}</span>)}
        </p>
        <h1>{test.name}</h1>
        {run === null && strip}
        <div className="tools">
          {old === null && <button type="button" className="b" data-run-one disabled={run !== null} onClick={() => start({ kind: 'test', written: test.written })}>
            {live ? 'Running…' : asked ? (test.state === 'wait' ? 'Waiting its turn' : 'Done') : rows > 1 ? `Run all ${num(rows)} rows` : 'Run this test'}
          </button>}
          {rows > 1 && old === null && <small>Written once, with a table. Its {plural(rows, 'row')} run together.</small>}
          {attempts > 1 && <small>Passed on try {attempts}.</small>}
          <span className="sp" />
          {!load && (
            <div className="seg" role="group" aria-label="Show as">
              {VIEWS.map(([v, name]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => toView(v)}>{name}</button>)}
            </div>
          )}
        </div>
        {test.state === 'none' && run === null && <p className="note">This test has not run yet.{load ? '' : ' This is what it will do.'}</p>}
        {skipped !== undefined && !live && <p className="note">Skipped: {skipped}</p>}
        {load ? (
          <>
            {live && going !== null ? <LiveLoad going={going} stopping={run!.stopping} /> : entry?.kind === 'workload' ? <LoadResult entry={entry} /> : null}
            {loose && <Why entry={entry} />}
            {run === null && trend}
          </>
        ) : (
          <>
            {loose && <Why entry={entry} />}
            {view === 'flow' ? <Flow {...shown} browser={test.kind === 'browser'} /> : view === 'source' ? <>{!same && <p className="note">This is the file as it is now. It has changed since that run.</p>}{source}{bad !== -1 && entry !== null && <Why entry={entry} />}</> : <Steps {...shown} />}
          </>
        )}
      </main>
      {load ? (
        <aside aria-label="Source">
          <h2>Source</h2>
          {source}
        </aside>
      ) : (
        !wide && <Aside steps={steps} at={at} browser={test.kind === 'browser'} />
      )}
    </>
  );
}
