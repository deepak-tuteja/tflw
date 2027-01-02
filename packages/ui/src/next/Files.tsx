// Moving and deleting: what will happen, said before it does. All of it is done to the files at once, and
// Undo takes it back.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { plan } from '../api';
import { Coloured, plural } from './bits';
import { Dialog, Field, Foot } from './Dialog';
import { Ticked } from './EditSteps';

export type FileAsk =
  | { readonly op: 'moveFile'; readonly path: string; readonly to: string }
  | { readonly op: 'deleteFile'; readonly path: string }
  | { readonly op: 'moveTest'; readonly path: string; readonly test: string; readonly to: string }
  | { readonly op: 'deleteTest'; readonly path: string; readonly test: string }
  | { readonly op: 'rename'; readonly path: string; readonly name: string; readonly to: string }
  | { readonly op: 'place'; readonly path: string; readonly name: string; readonly to: string; readonly place: string }
  | { readonly op: 'moveShared'; readonly path: string; readonly name: string; readonly to: string }
  | { readonly op: 'putBack'; readonly path: string; readonly name: string }
  | { readonly op: 'takes'; readonly path: string; readonly name: string; readonly takes: readonly { readonly was: string | null; readonly name: string; readonly value?: string }[]; readonly gives: string | null }
  | { readonly op: 'deleteShared'; readonly path: string; readonly name: string; readonly line: number }
  | { readonly op: 'addSteps'; readonly path: string; readonly when: string };
export interface Seen {
  readonly refusals: readonly string[];
  readonly notes: readonly string[];
  readonly importers: readonly string[];
  readonly lines: readonly { readonly path: string; readonly was: readonly string[]; readonly is: readonly string[] }[];
  readonly removes: readonly string[];
  readonly recovery?: 'tracked' | 'changed' | 'untracked' | 'unknown';
}

/** What a planner says, as a sentence of its own. */
export const sentence = (s: string): string => `${s.charAt(0).toUpperCase()}${s.slice(1)}${/[.!?]$/.test(s) ? '' : '.'}`;
export const baseOf = (path: string): string => path.split('/').at(-1)!;
/** A file's path as it is meant: inside the project, with its ending. */
export const pathOf = (said: string): string => {
  const p = said.trim().replace(/\\/g, '/').replace(/^(\.?\/)+/, '').replace(/\/+/g, '/');
  return p === '' || p.endsWith('/') ? '' : p.endsWith('.tflw') ? p : `${p}.tflw`;
};

/** What doing `ask` would mean, asked again whenever it changes; null until the first answer. */
export function useSeen(ask: FileAsk | null): { readonly seen: Seen | null; readonly fresh: boolean } {
  const [got, setGot] = useState<{ readonly of: string; readonly seen: Seen } | null>(null);
  const said = JSON.stringify(ask);
  const newest = useRef(said);
  newest.current = said;
  useEffect(() => {
    if (ask === null) return;
    const timer = setTimeout(() => void plan<Seen>(ask)
      .catch((e: unknown): Seen => ({ refusals: [e instanceof Error ? e.message : String(e)], notes: [], importers: [], lines: [], removes: [] }))
      .then((seen) => newest.current === said && setGot({ of: said, seen })), got === null ? 0 : 120);
    return () => clearTimeout(timer);
  }, [said]);
  return { seen: ask === null ? null : (got?.seen ?? null), fresh: got?.of === said };
}

export const Said = ({ seen }: { readonly seen: Seen }): ReactNode => (
  <>
    {seen.refusals.map((r) => <p key={r} className="no" role="alert"><Ticked text={sentence(r)} /></p>)}
    {seen.refusals.length === 0 && seen.notes.map((n) => <p key={n} className="mut"><Ticked text={sentence(n)} /></p>)}
  </>
);

/** The lines that go and come, file by file. */
export const Changes = ({ lines }: { readonly lines: Seen['lines'] }): ReactNode => lines.map((l) => (
  <div key={l.path} className="chg">
    <small>{l.path}</small>
    <pre className="writ">
      {l.was.map((x) => <del key={x}><span className="sr">before: </span><Coloured text={x} />{'\n'}</del>)}
      {l.is.map((x) => <ins key={x}><span className="sr">after: </span><Coloured text={x} />{'\n'}</ins>)}
    </pre>
  </div>
));

export function MoveFileDialog({ path, folders, close, done }: { readonly path: string; readonly folders: readonly string[]; readonly close: () => void; readonly done: (to: string, changed: number) => void }): ReactNode {
  const cut = path.lastIndexOf('/');
  const [folder, setFolder] = useState(cut === -1 ? '' : path.slice(0, cut));
  const [name, setName] = useState(path.slice(cut + 1).replace(/\.tflw$/, ''));
  const to = name.trim() === '' ? '' : pathOf(`${folder.trim().replace(/\/+$/, '')}/${name}`);
  const { seen, fresh } = useSeen(to === '' || to === path ? null : { op: 'moveFile', path, to });
  const count = seen?.lines.reduce((n, l) => n + l.is.length, 0) ?? 0;
  return (
    <Dialog label="Rename or move" close={close}>
      <form className="nt" data-move-file onSubmit={(e) => { e.preventDefault(); close(); done(to, count); }}>
        <h2>Rename or move</h2>
        <div className="pair2">
          <Field label="Folder" value={folder} set={setFolder} list="folders" />
          <Field label="Name" value={name} set={setName} start />
        </div>
        <datalist id="folders">{folders.map((f) => <option key={f} value={f} />)}</datalist>
        {to === '' ? <p className="mut">Give the file a name.</p>
          : to === path ? <p className="mut">Change the folder or the name.</p>
          : seen !== null && (
            <>
              <Said seen={seen} />
              {seen.refusals.length === 0 && (count === 0 ? <p className="mut">No other file mentions it, so nothing else changes.</p> : (
                <>
                  <p><b>{plural(count, 'line')} will change so nothing breaks</b></p>
                  <Changes lines={seen.lines} />
                </>
              ))}
            </>
          )}
        <Foot ok="Move it" close={close} disabled={seen === null || !fresh || seen.refusals.length > 0} />
      </form>
    </Dialog>
  );
}

const KEPT: Readonly<Record<NonNullable<Seen['recovery']>, string>> = {
  tracked: 'git has this file, so you can get it back from there.',
  changed: 'git has an older version of this file. What changed since then is only here.',
  untracked: 'git does not have this file. Undo brings it back until you change something else, and after that it is gone.',
  unknown: 'There is no other copy. Undo brings it back until you change something else, and after that it is gone.',
};

export function DeleteFileDialog({ path, tests, close, done }: { readonly path: string; readonly tests: number; readonly close: () => void; readonly done: () => void }): ReactNode {
  const { seen } = useSeen({ op: 'deleteFile', path });
  if (seen === null) return null;
  if (seen.importers.length > 0) {
    return (
      <Dialog label={`${baseOf(path)} is still in use`} close={close}>
        <div className="nt" data-delete-file>
          <h2>{baseOf(path)} is still in use</h2>
          <p>{seen.importers.length === 1 ? 'This file uses' : 'These files use'} steps from it, and would stop working:</p>
          <ul>{seen.importers.map((f) => <li key={f}><code>{f}</code></li>)}</ul>
          <p className="mut">Take those steps out first. To change its name or place, use “Rename or move”. That keeps everything working.</p>
          <div className="ft"><button type="button" className="b" data-start onClick={close}>Close</button></div>
        </div>
      </Dialog>
    );
  }
  return (
    <Dialog label={`Delete ${baseOf(path)}?`} close={close}>
      <form className="nt" data-delete-file onSubmit={(e) => { e.preventDefault(); close(); done(); }}>
        <h2>Delete {baseOf(path)}?</h2>
        <p>{tests > 0 && `Its ${plural(tests, 'test')} ${tests === 1 ? 'goes' : 'go'} with it. `}{KEPT[seen.recovery ?? 'unknown']}</p>
        <Said seen={seen} />
        <Foot ok="Delete it" close={close} disabled={seen.refusals.length > 0} />
      </form>
    </Dialog>
  );
}

export function MoveTestDialog({ path, test, files, close, done }: { readonly path: string; readonly test: string; readonly files: readonly string[]; readonly close: () => void; readonly done: (to: string, seen: Seen) => void }): ReactNode {
  const [file, setFile] = useState('');
  const to = pathOf(file);
  const { seen, fresh } = useSeen(to === '' ? null : { op: 'moveTest', path, test, to });
  return (
    <Dialog label="Move this test" close={close}>
      <form className="nt" data-move-test onSubmit={(e) => { e.preventDefault(); close(); done(to, seen!); }}>
        <h2>Move this test</h2>
        <Field label="To which file?" value={file} set={setFile} list="move-files" hint={files.find((f) => f !== path) ?? 'tests/basket.tflw'} start />
        <datalist id="move-files">{files.filter((f) => f !== path).map((f) => <option key={f} value={f} />)}</datalist>
        <p className="mut">A name that does not exist yet makes a new file.</p>
        {seen !== null && <Said seen={seen} />}
        <Foot ok="Move it" close={close} disabled={seen === null || !fresh || seen.refusals.length > 0} />
      </form>
    </Dialog>
  );
}
