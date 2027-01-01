// The new page (`tflw ui --next`): the wall, one test, and the run going on.

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Side } from './Side';
import { TestPage } from './TestPage';
import { RunButton, Wall } from './Wall';
import { num } from './bits';
import { countsOf, keyOf, type Choice, type Test } from './model';
import { progressOf } from './running';
import { useLook } from './look';
import { useProject } from './useProject';
import { useWhere, type View } from './where';

const baseName = (path: string): string => path.split(/[\\/]/).filter((s) => s !== '').at(-1) ?? path;

export function App(): ReactNode {
  const { read, unconfigured, problem, tests, run, ended, start, stop } = useProject();
  const [look, turn] = useLook();
  const [where, go] = useWhere();
  const [view, setView] = useState<View>('steps');
  const spoken = useRef('');

  const test = where.at === 'test' ? (tests.find((t) => t.key === keyOf(where.file, where.name)) ?? null) : null;
  const open = useCallback((t: Test) => go({ at: 'test', file: t.file, name: t.name, view }), [go, view]);
  const openKey = useCallback((key: string) => {
    const cut = key.indexOf('\u0000');
    go({ at: 'test', file: key.slice(0, cut), name: key.slice(cut + 1), view });
  }, [go, view]);
  const toWall = useCallback(() => go({ at: 'wall' }), [go]);
  const toView = useCallback((v: View) => {
    setView(v);
    if (where.at === 'test') go({ ...where, view: v });
  }, [go, where]);
  /** One test keeps the reader on it; anything more is watched from the wall. */
  const begin = useCallback((c: Choice) => {
    start(c);
    if (c.kind !== 'test') toWall();
  }, [start, toWall]);

  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && where.at === 'test') toWall();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [where, toWall]);
  const here = where.at === 'wall' ? '' : `${where.file}/${where.name}`;
  useEffect(() => {
    document.getElementById('main')?.scrollTo(0, 0);
  }, [here]);
  const name = read === null ? '' : baseName(read.project.root);
  const title = test === null ? name : test.name;
  useEffect(() => {
    document.title = title === '' ? 'tflw' : `${title} · tflw`;
  }, [title]);

  const c = useMemo(() => countsOf(tests), [tests]);
  const progress = run === null ? null : progressOf(run);
  // Said once when it starts and once when it ends, not at every test.
  if (run !== null) spoken.current = run.stopping ? 'Stopping' : 'Running';
  else if (ended !== null) spoken.current = ended.problem !== null ? 'The run could not start' : `${ended.stopped ? 'Stopped' : 'Finished'}: ${ended.done - ended.failed} passed, ${ended.failed} failed`;

  if (read === null) {
    return (
      <div className="alone">
        {unconfigured !== null ? (
          <>
            <h1>There is no tflw project here yet.</h1>
            <p className="mut">Run <b>npx tflw init</b> in this folder, then load this page again.</p>
          </>
        ) : problem !== null ? (
          <>
            <h1>The project could not be read.</h1>
            <pre className="problem">{problem}</pre>
          </>
        ) : (
          <p className="mut">Reading the project…</p>
        )}
      </div>
    );
  }
  const env = read.project.envs.find((e) => e.isDefault) ?? read.project.envs[0];
  const newest = read.history.runs[0];
  return (
    <div className={`app${where.at === 'wall' ? '' : ' one'}`} data-running={run !== null || undefined}>
      <a className="skip" href="#main" onClick={(e) => {
        e.preventDefault();
        document.querySelector<HTMLElement>('#main button')?.focus();
      }}>Skip to the tests</a>
      <header className="top">
        <button type="button" className="logo" onClick={toWall} aria-label="tflw, all tests">tfl<i>w</i></button>
        <span className="mut project">{name}</span>
        {env !== undefined && <span className="mut env"><i className="dot ok" />{env.name}</span>}
        <span className="sp" />
        <span className="sum" data-sum>
          <span className="ok">{num(c.ok)} passed</span>
          {c.bad > 0 && <span className="bad">{num(c.bad)} failed</span>}
        </span>
        <button type="button" className="b q" data-look onClick={turn} aria-label={look === 'dark' ? 'Switch to light' : 'Switch to dark'} title={look === 'dark' ? 'Light' : 'Dark'}>◐</button>
        <RunButton tests={tests} run={run} start={begin} stop={stop} />
        {progress !== null && <i className="progress" style={{ '--part': run?.planned == null || progress.total === 0 ? 0 : progress.done / progress.total } as React.CSSProperties} />}
      </header>
      <p className="sr" role="status">{spoken.current}</p>
      {where.at === 'wall' ? (
        <Wall tests={tests} files={read.project.files} run={run} ended={ended} lastMs={newest === undefined ? null : (read.reports.get(newest)?.durationMs ?? null)} start={begin} open={open} />
      ) : (
        <>
          <Side tests={tests} current={test?.key ?? null} busy={run !== null} open={openKey} toWall={toWall} start={begin} />
          {test === null ? (
            <main id="main" className="test">
              <h1>This test is not in the project any more.</h1>
              <p className="mut">It was renamed, moved or deleted. The list on the left has every test there is.</p>
            </main>
          ) : (
            <TestPage key={test.key} test={test} tests={tests} run={run} stamp={read} view={where.view} toView={toView} start={begin} />
          )}
        </>
      )}
    </div>
  );
}
