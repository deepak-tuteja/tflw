// The list beside a test: the wall in small, a search, what needs a look, and every file.

import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Lens } from '../contract';
import { countsOf, KIND_NAME, KINDS, type Choice, type Test, type TestState } from './model';
import { Menu, num, plural } from './bits';
import { MANY } from './Wall';
import { Search } from './Search';
import { isAround, titleOf, type Thing } from './shared';
import type { Twins } from '@tflw/lang';

const SHOWN = 200;

const Row = memo(function Row({ id, name, state, here, open, drag }: { readonly drag: ((key: string | null) => void) | null; readonly id: string; readonly name: string; readonly state: TestState; readonly here: boolean; readonly open: (key: string) => void }): ReactNode {
  return (
    <button type="button" className={`r ${state}`} data-row={name} data-state={state} aria-current={here || undefined} title={name} onClick={() => open(id)} draggable={drag !== null} onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', name); drag?.(id); }} onDragEnd={() => drag?.(null)}>
      <i className={`dot ${state}`} />
      <span>{name}</span>
      {state === 'bad' && <small className="sr">failed</small>}
    </button>
  );
});

/** The folder some files are in, said once above them. */
const Folder = ({ name, children }: { readonly name: string; readonly children: ReactNode }): ReactNode => (
  <section data-folder-name={name}>
    <h2 className="dir">
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 4.2c0-.7.5-1.2 1.2-1.2h3l1.5 1.6h6.1c.7 0 1.2.5 1.2 1.2v6c0 .7-.5 1.2-1.2 1.2H2.7c-.7 0-1.2-.5-1.2-1.2z" /></svg>
      {name}
    </h2>
    {children}
  </section>
);

export interface SideProps {
  readonly tests: readonly Test[];
  readonly current: string | null;
  readonly busy: boolean;
  readonly open: (key: string) => void;
  readonly toWall: () => void;
  readonly start: (c: Choice) => void;
  /** The files with changes that are not saved. */
  readonly unsaved: ReadonlySet<string>;
  readonly newIn: (file: string) => void;
  readonly moveFile: (file: string) => void;
  readonly deleteFile: (file: string) => void;
  readonly things: readonly Thing[];
  readonly twins: Twins | null;
  readonly openThing: (t: Thing) => void;
  readonly openAt: (key: string, line: number) => void;
  readonly shareTwins: (t: Twins) => void;
  /** Steps to run before or after the tests of a file. */
  readonly around: (file: string) => void;
  /** A test of the list was let go on another file. */
  readonly moveTest: (key: string, to: string) => void;
  /** Counts up each time the search is asked for from the keyboard. */
  readonly find: number;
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

export function Side({ tests, current, busy, open, toWall, start, unsaved, find: asked, newIn, moveFile, deleteFile, moveTest, things, twins, openThing, openAt, shareTwins, around }: SideProps): ReactNode {
  const [lens, setLens] = useState<Lens | null>(null);
  const [find, setFind] = useState('');
  const [turned, setTurned] = useState<ReadonlyMap<string, boolean>>(new Map());
  const [shut, setShut] = useState<ReadonlySet<string>>(new Set());
  const box = useRef<HTMLInputElement>(null);
  const [dragged, setDragged] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const drag = useCallback((key: string | null) => { setDragged(key); setOver(null); }, []);
  const list = useRef<HTMLElement>(null);
  const many = tests.length > MANY;
  const c = countsOf(tests);
  const kinds = useMemo(() => KINDS.filter((k) => tests.some((t) => t.kind === k)), [tests]);
  const q = find.trim().toLowerCase();
  const shown = useMemo(() => tests.filter((t) => lens === null || t.kind === lens), [tests, lens]);
  const bad = shown.filter((t) => t.state === 'bad');
  const files = useMemo(() => fold(shown, (t) => t.file), [shown]);
  const folders = useMemo(() => fold(shown, (t) => folderOf(t.file)), [shown]);
  const thing = things.find((t) => t.key === current);
  const here = thing === undefined ? tests.find((t) => t.key === current)?.file : isAround(thing) ? thing.file : undefined;
  const actions = useMemo(() => things.filter((t) => t.kind === 'action'), [things]);
  const parts = useMemo(() => things.filter((t) => t.kind === 'element'), [things]);
  const [showShared, setShowShared] = useState(false);
  const sharedOpen = showShared || actions.some((t) => t.key === current);

  useEffect(() => {
    if (asked === 0) return;
    box.current?.select();
    box.current?.focus();
  }, [asked]);

  // A test opened from elsewhere is shown in the list, also when its file was folded.
  useEffect(() => {
    if (here !== undefined) setShut((s) => (s.has(here) ? new Set([...s].filter((f) => f !== here)) : s));
  }, [current, here]);
  // The open test sits in the middle of the list when it comes from somewhere else. One pressed in the
  // list is in view already, and the list does not move under the pointer.
  const placed = useRef(false);
  const folded = here !== undefined && shut.has(here);
  useEffect(() => {
    const box = list.current;
    const rows = [...(box?.querySelectorAll<HTMLElement>('.r[aria-current]') ?? [])];
    const row = rows.at(-1);
    if (box === null || row === undefined) return;
    const frame = box.getBoundingClientRect();
    const inView = rows.some((r) => { const at = r.getBoundingClientRect(); return at.top >= frame.top && at.bottom <= frame.bottom; });
    if (placed.current && inView) return;
    placed.current = true;
    const at = row.getBoundingClientRect();
    box.scrollTop += at.top + at.height / 2 - (frame.top + frame.height / 2);
  }, [current, folded]);

  const row = (t: Test): ReactNode => <Row key={t.key} id={t.key} name={t.name} state={t.state} here={t.key === current} open={open} drag={busy ? null : drag} />;
  const thingRow = (t: Thing): ReactNode => (
    <button key={t.key} type="button" className="r sh" data-shared-row={t.id} aria-current={t.key === current || undefined} title={titleOf(t)} onClick={() => openThing(t)}>
      <span>{titleOf(t)}</span>
      <small>{isAround(t) ? plural(t.lines.length, 'step') : plural(t.usedBy.length, 'test')}</small>
    </button>
  );
  const fileRows = (some: readonly (readonly [string, readonly Test[]])[]): ReactNode =>
    some.map(([file, mine]) => {
      const isOpen = !shut.has(file);
      return (
        <div
          key={file}
          className={`file${file === here ? ' here' : ''}${over === file ? ' over' : ''}`}
          data-file={file}
          onDragOver={(e) => {
            if (dragged === null || dragged.startsWith(`${file}\u0000`)) return;
            e.preventDefault();
            setOver(file);
          }}
          onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setOver((f) => (f === file ? null : f))}
          onDrop={(e) => {
            if (dragged === null || over !== file) return;
            e.preventDefault();
            moveTest(dragged, file);
            drag(null);
          }}
        >
          <div className="h">
            <h3>
              <button type="button" className="name" aria-expanded={isOpen} title={file} onClick={() => setShut((s) => { const next = new Set(s); if (!next.delete(file)) next.add(file); return next; })}>
                <b>{file.split('/').at(-1)}</b>
                {unsaved.has(file) && <em>not saved</em>}
                <small aria-label={plural(mine.length, 'test')}>{num(mine.length)}</small>
              </button>
            </h3>
            {!busy && <button type="button" className="lk" onClick={() => start({ kind: 'file', file })} aria-label={`Run ${file}`}>Run</button>}
            {!busy && <Menu label={`More for ${file}`} className="mo" sign="⋯" groups={[
              { items: [{ label: 'New test here', pick: () => newIn(file) }, { label: 'Run this file', pick: () => start({ kind: 'file', file }) }, { label: 'Steps to run before or after…', pick: () => around(file) }, { label: 'Rename or move…', pick: () => moveFile(file) }] },
              { items: [{ label: 'Delete…', bad: true, pick: () => deleteFile(file) }] },
            ]} />}
          </div>
          {isOpen && <div className="inner">{things.filter((t) => t.file === file && isAround(t) && t.kind.startsWith('before')).map(thingRow)}{mine.map(row)}{things.filter((t) => t.file === file && isAround(t) && t.kind.startsWith('after')).map(thingRow)}</div>}
        </div>
      );
    });
  const folderName = (folder: string): string => (folder === '' ? 'this project' : `${folder}/`);
  return (
    <nav
      ref={list}
      aria-label="Tests"
      onKeyDown={(e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        // From the search the first press lands on the first hit, so a file's name is passed over there.
        const rows = [...list.current!.querySelectorAll<HTMLElement>(q === '' ? '.fq, .r, .name' : '.fq, .r')];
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
      <input ref={box} className="fq" type="search" value={find} placeholder="Find a test, a step or a @tag" aria-label="Find a test, a step or a @tag" onChange={(e) => { setFind(e.target.value); list.current!.scrollTop = 0; }} />
      {q !== '' ? (
        <Search typed={find} tests={shown} all={tests} things={things} current={current} busy={busy} open={open} openAt={openAt} openThing={openThing} start={start} />
      ) : (
        <>
          {(actions.length + parts.length > 0 || twins !== null) && (
            <div data-shared-steps>
              <button type="button" className="r fold" aria-expanded={sharedOpen} onClick={() => setShowShared(!sharedOpen)}>
                <span>Shared steps</span>
                {actions.length > 0 && <small>{num(actions.length)}</small>}
              </button>
              {sharedOpen && (
                <div className="inner">
                  {twins !== null && !busy && <button type="button" className="twin" data-twins onClick={() => shareTwins(twins)}><b>{num(twins.tests)} tests do the same {num(twins.to - twins.from)} steps</b>Share them</button>}
                  {actions.map(thingRow)}
                  {parts.length > 0 && <h3 className="h">Names for page parts</h3>}
                  {parts.map(thingRow)}
                </div>
              )}
            </div>
          )}
          {bad.length > 0 && <div data-needs><h3 className="h">Needs a look</h3>{bad.slice(0, SHOWN).map(row)}</div>}
          {!many || folders.length < 2
            ? folders.map(([folder]) => <Folder key={folder} name={folderName(folder)}>{fileRows(files.filter(([f]) => folderOf(f) === folder))}</Folder>)
            : folders.map(([folder, mine]) => {
                const isOpen = turned.get(folder) ?? (here !== undefined && folderOf(here) === folder);
                return (
                  <div key={folder} data-folder={folder}>
                    <button type="button" className="r fold" aria-expanded={isOpen} onClick={() => setTurned(new Map(turned).set(folder, !isOpen))}>
                      <span>{folderName(folder)}</span>
                      <small aria-label={plural(mine.length, 'test')}>{num(mine.length)}</small>
                    </button>
                    {isOpen && <div>{fileRows(files.filter(([f]) => folderOf(f) === folder))}</div>}
                  </div>
                );
              })}
        </>
      )}
    </nav>
  );
}
