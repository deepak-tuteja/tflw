// The list beside a test: the wall in small, a search, what needs a look, and every file.

import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Lens } from '../contract';
import { countsOf, KIND_NAME, KINDS, type Choice, type Test, type TestState } from './model';
import { fileName, num, plural } from './bits';
import { MANY } from './Wall';

const SHOWN = 200;

const Row = memo(function Row({ id, name, state, here, open }: { readonly id: string; readonly name: string; readonly state: TestState; readonly here: boolean; readonly open: (key: string) => void }): ReactNode {
  return (
    <button type="button" className={`r ${state}`} data-row={name} data-state={state} aria-current={here || undefined} title={name} onClick={() => open(id)}>
      <i className={`dot ${state}`} />
      <span>{name}</span>
      {state === 'bad' && <small className="sr">failed</small>}
    </button>
  );
});

export interface SideProps {
  readonly tests: readonly Test[];
  readonly current: string | null;
  readonly busy: boolean;
  readonly open: (key: string) => void;
  readonly toWall: () => void;
  readonly start: (c: Choice) => void;
}

const fold = (tests: readonly Test[], by: (t: Test) => string): readonly (readonly [string, readonly Test[]])[] => {
  const out = new Map<string, Test[]>();
  for (const t of tests) {
    const key = by(t);
    const list = out.get(key);
    if (list === undefined) out.set(key, [t]);
    else list.push(t);
  }
  return [...out];
};
const folderOf = (path: string): string => path.split('/').slice(0, -1).join('/');

export function Side({ tests, current, busy, open, toWall, start }: SideProps): ReactNode {
  const [lens, setLens] = useState<Lens | null>(null);
  const [find, setFind] = useState('');
  const [turned, setTurned] = useState<ReadonlyMap<string, boolean>>(new Map());
  const box = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLElement>(null);
  const many = tests.length > MANY;
  const c = countsOf(tests);
  const kinds = useMemo(() => KINDS.filter((k) => tests.some((t) => t.kind === k)), [tests]);
  const q = find.trim().toLowerCase();
  const shown = useMemo(() => tests.filter((t) => (lens === null || t.kind === lens) && (q === '' || t.name.toLowerCase().includes(q) || t.file.toLowerCase().includes(q))), [tests, lens, q]);
  const bad = shown.filter((t) => t.state === 'bad');
  const files = useMemo(() => fold(shown, (t) => t.file), [shown]);
  const folders = useMemo(() => fold(shown, (t) => folderOf(t.file)), [shown]);
  const here = tests.find((t) => t.key === current)?.file;

  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      e.preventDefault();
      box.current?.select();
      box.current?.focus();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  useEffect(() => {
    list.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, [current]);

  const row = (t: Test): ReactNode => <Row key={t.key} id={t.key} name={t.name} state={t.state} here={t.key === current} open={open} />;
  const fileRows = (some: readonly (readonly [string, readonly Test[]])[]): ReactNode =>
    some.map(([file, mine]) => (
      <div key={file} className="file" data-file={file}>
        <div className="h">
          <h3 title={file}>{fileName(file)}</h3>
          {!busy && <button type="button" className="lk" onClick={() => start({ kind: 'file', file })} aria-label={`Run ${file}`}>Run</button>}
        </div>
        {mine.map(row)}
      </div>
    ));
  return (
    <nav
      ref={list}
      aria-label="Tests"
      onKeyDown={(e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        const rows = [...list.current!.querySelectorAll<HTMLElement>('.fq, .r')];
        const to = rows[rows.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1)];
        if (to === undefined || !rows.includes(document.activeElement as HTMLElement)) return;
        e.preventDefault();
        to.focus();
      }}
    >
      <button type="button" className="mini" data-to-wall onClick={toWall}>
        <span>
          All tests <small className={c.bad > 0 ? 'bad' : undefined}>{c.bad > 0 ? `${num(c.bad)} failed` : `${num(c.ok)} passed`}</small>
        </span>
        {many ? (
          <span className="bar2" aria-hidden="true">
            {c.bad > 0 && <i className="bad" style={{ flexGrow: Math.max(c.bad, c.ok / 40) }} />}
            {c.ok > 0 && <i className="ok" style={{ flexGrow: c.ok }} />}
            {tests.length > c.ok + c.bad && <i style={{ flexGrow: tests.length - c.ok - c.bad }} />}
          </span>
        ) : (
          <span className="grid" aria-hidden="true">{tests.map((t) => <i key={t.key} className={`${t.state}${t.key === current ? ' me' : ''}`} />)}</span>
        )}
      </button>
      {kinds.length > 1 && (
        <div className="seg" role="group" aria-label="Show one kind">
          <button type="button" aria-pressed={lens === null} onClick={() => setLens(null)}>All</button>
          {kinds.map((k) => <button key={k} type="button" aria-pressed={lens === k} onClick={() => setLens(k)}>{KIND_NAME[k]}</button>)}
        </div>
      )}
      <input ref={box} className="fq" type="search" value={find} placeholder={many ? `Find a test in ${num(tests.length)}` : 'Find a test'} aria-label="Find a test" onChange={(e) => setFind(e.target.value)} />
      {q !== '' ? (
        <>
          {shown.length === 0 && <p className="mut none">No test matches that.</p>}
          {shown.length > SHOWN && <p className="mut none">{num(shown.length)} match. These are the first {SHOWN}.</p>}
          {many ? shown.slice(0, SHOWN).map((t) => <div key={t.key}>{row(t)}<small className="in">{t.file}</small></div>) : fileRows(files)}
        </>
      ) : (
        <>
          {bad.length > 0 && <div data-needs><h3 className="h">Needs a look</h3>{bad.slice(0, SHOWN).map(row)}</div>}
          {!many || folders.length < 2
            ? fileRows(files)
            : folders.map(([folder, mine]) => {
                const isOpen = turned.get(folder) ?? (here !== undefined && folderOf(here) === folder);
                return (
                  <div key={folder} data-folder={folder}>
                    <button type="button" className="r fold" aria-expanded={isOpen} onClick={() => setTurned(new Map(turned).set(folder, !isOpen))}>
                      <span>{folder === '' ? 'this folder' : folder}</span>
                      <small aria-label={plural(mine.length, 'test')}>{num(mine.length)}</small>
                    </button>
                    {isOpen && <div className="inner">{fileRows(files.filter(([f]) => folderOf(f) === folder))}</div>}
                  </div>
                );
              })}
        </>
      )}
    </nav>
  );
}
