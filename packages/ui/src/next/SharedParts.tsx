// Shared steps on the page: what they take and give, where they are used, and the questions before they
// are moved, changed or taken apart.

import { createContext, useState, type ReactNode } from 'react';
import type { SharedThing } from '@tflw/lang';
import { Menu, num, plural } from './bits';
import { Dialog, Field, Foot } from './Dialog';
import { Changes, pathOf, Said, useSeen, type Seen } from './Files';
import { sent, WHEN, isAround, type Thing, type When } from './shared';

/** How a step of the open test finds the shared steps it calls, and how they are opened. */
export interface Shares {
  /** What a line calls, seen from the open file. */
  readonly called: (source: string) => Thing | null;
  /** The ones a line of a report is in, when they are not the ones that are open. */
  readonly holding: (file: string | undefined, line: number) => Thing | null;
  readonly open: (t: Thing) => void;
}
export const Shares = createContext<Shares | null>(null);

const uses = (n: number): string => `${plural(n, 'test')} ${n === 1 ? 'uses' : 'use'} it`;
export const usesSaid = (t: SharedThing): string => (t.usedBy.length === 0 ? 'no test uses it' : uses(t.usedBy.length));

/** Under the name of shared steps. */
export function TakesAndGives({ thing, takes, gives, change, open }: { readonly thing: Thing; readonly takes: readonly string[]; readonly gives: string | null; readonly change: (() => void) | null; readonly open: (file: string, test: string) => void }): ReactNode {
  const box = (label: string, said: readonly string[]): ReactNode => (
    <button type="button" disabled={change === null} onClick={change ?? undefined}>
      <small>{label}</small>
      {said.length === 0 ? 'nothing' : said.map((s) => <code key={s}>{s}</code>)}
    </button>
  );
  return (
    <div className="io" data-io>
      {box('It takes', takes)}
      {box('It gives back', gives === null ? [] : [gives])}
      {thing.usedBy.length === 0 ? <p><small>Used by</small>no test yet</p> : (
        <Menu label={`Used by ${plural(thing.usedBy.length, 'test')}`} className="" sign={<><small>Used by</small>{plural(thing.usedBy.length, 'test')}</>} groups={[{ items: thing.usedBy.map((u) => ({ label: u.test, pick: () => open(u.file, u.test) })) }]} />
      )}
    </div>
  );
}

/** The steps around a test, above and below its own. */
export const AroundCard = ({ thing, open }: { readonly thing: Thing & { readonly kind: When }; readonly open: () => void }): ReactNode => {
  const does = thing.makes.length > 0 ? `makes ${thing.makes.join(' and ')}` : thing.lines.join(', ');
  return (
    <button type="button" className="around" data-around={thing.id} onClick={open}>
      <b>{WHEN[thing.kind].runs}</b>
      <span>{does}</span>
      <small>{plural(thing.lines.length, 'step')}</small>
    </button>
  );
};

export function MoveSharedDialog({ thing, files, close, done }: { readonly thing: Thing; readonly files: readonly string[]; readonly close: () => void; readonly done: (to: string, seen: Seen) => void }): ReactNode {
  const [file, setFile] = useState('shared/');
  const to = pathOf(file);
  const { seen, fresh } = useSeen(to === '' ? null : { op: 'moveShared', path: thing.file, name: thing.name, to });
  return (
    <Dialog label={`Move “${thing.name}”`} close={close}>
      <form className="nt" data-move-shared onSubmit={(e) => { e.preventDefault(); close(); done(to, seen!); }}>
        <h2>Move “{thing.name}”</h2>
        <Field label="To which file?" value={file} set={setFile} list="move-shared" start />
        <datalist id="move-shared">{files.filter((f) => f !== thing.file).map((f) => <option key={f} value={f} />)}</datalist>
        <p className="mut">A name that does not exist yet makes a new file.</p>
        {seen !== null && <Said seen={seen} />}
        {seen !== null && seen.refusals.length === 0 && (seen.lines.length === 0 ? <p className="mut">Nothing else changes.</p> : <><p><b>{plural(seen.lines.length, 'file')} will change so nothing breaks</b></p><Changes lines={seen.lines} /></>)}
        <Foot ok="Move it" close={close} disabled={seen === null || !fresh || seen.refusals.length > 0} />
      </form>
    </Dialog>
  );
}

const LISTED = 6;
/** Something still needs it: what, and the other way to be rid of it. */
export function StillUsedDialog({ thing, seen, close, putBack }: { readonly thing: Thing; readonly seen: Seen; readonly close: () => void; readonly putBack: () => void }): ReactNode {
  const users = thing.usedBy;
  const back = useSeen(thing.kind === 'action' ? { op: 'putBack', path: thing.file, name: thing.name } : null);
  const title = isAround(thing) ? 'These steps are still needed' : `“${thing.name}” is still in use`;
  return (
    <Dialog label={title} close={close}>
      <form className="nt" data-still-used onSubmit={(e) => { e.preventDefault(); close(); putBack(); }}>
        <h2>{title}</h2>
        {isAround(thing) || users.length === 0 ? <Said seen={seen} /> : (
          <>
            <p>{users.length === 1 ? 'This test uses it' : `These ${num(users.length)} tests use it`}, and would stop working:</p>
            <ul>
              {users.slice(0, LISTED).map((u) => <li key={`${u.file} ${u.test}`}>{u.test} <small className="mut">{u.file}</small></li>)}
              {users.length > LISTED && <li>and {num(users.length - LISTED)} more</li>}
            </ul>
          </>
        )}
        {thing.kind !== 'action' ? <div className="ft"><button type="button" className="b" data-start onClick={close}>Close</button></div> : (
          <>
            {back.seen !== null && (back.seen.refusals.length > 0 ? <><p>The steps cannot be put back into the tests either.</p><Said seen={back.seen} /></> : <p className="mut">You can put the steps back into {users.length === 1 ? 'that test' : 'each of them'} instead. Nothing they do changes.</p>)}
            <Foot ok={`Put the steps back${users.length > 1 ? ` into ${num(users.length)} tests` : ''}`} close={close} disabled={back.seen === null || back.seen.refusals.length > 0} />
          </>
        )}
      </form>
    </Dialog>
  );
}

export type TakesAsk = { readonly op: 'takes'; readonly path: string; readonly name: string; readonly takes: readonly { readonly was: string | null; readonly name: string; readonly value?: string }[]; readonly gives: string | null };
export function TakesDialog({ thing, close, done }: { readonly thing: Thing; readonly close: () => void; readonly done: (ask: TakesAsk) => void }): ReactNode {
  const [list, setList] = useState(thing.takes.join(', '));
  const [gives, setGives] = useState(thing.gives ?? '');
  const [values, setValues] = useState<ReadonlyMap<string, string>>(new Map());
  const names = list.split(/[,\s]+/).filter((n) => n !== '');
  // A name that is new where another went is that value under a new name.
  const takes = names.map((name, i) => {
    const was = thing.takes.includes(name) ? name : thing.takes[i] !== undefined && !names.includes(thing.takes[i]!) ? thing.takes[i]! : null;
    return was !== null ? { was, name } : { was, name, value: (values.get(name) ?? '').trim() === '' ? '' : sent(values.get(name)!) };
  });
  const fresh = thing.usedBy.length === 0 ? [] : takes.filter((t) => t.was === null);
  const ask: TakesAsk = { op: 'takes', path: thing.file, name: thing.name, takes, gives: gives.trim() === '' ? null : gives.trim() };
  const same = ask.gives === thing.gives && names.join() === thing.takes.join();
  // A new value is asked for before anything can be wrong with it.
  const open = fresh.some((t) => (values.get(t.name) ?? '').trim() === '');
  const look = useSeen(same || open ? null : ask);
  return (
    <Dialog label="What it takes and gives back" close={close}>
      <form className="nt" data-takes onSubmit={(e) => { e.preventDefault(); close(); if (!same) done(ask); }}>
        <h2>What it takes and gives back</h2>
        <Field label="Values it takes, with commas between" value={list} set={setList} hint="email, password" start />
        {fresh.map((t) => <Field key={t.name} label={`What should the tests send as ${t.name}?`} value={values.get(t.name) ?? ''} set={(v) => setValues(new Map(values).set(t.name, v))} />)}
        <Field label="Value it gives back" value={gives} set={setGives} hint="nothing" />
        {!same && !open && look.seen !== null && <Said seen={look.seen} />}
        <Foot ok="Done" close={close} disabled={!same && (look.seen === null || !look.fresh || look.seen.refusals.length > 0)} />
      </form>
    </Dialog>
  );
}

export type PlaceAsk = { readonly op: 'place'; readonly path: string; readonly name: string; readonly to: string; readonly place: string };
export function PagePartDialog({ thing, close, done, remove }: { readonly thing: Thing; readonly close: () => void; readonly done: (ask: PlaceAsk) => void; readonly remove: () => void }): ReactNode {
  const [name, setName] = useState(thing.name);
  const [place, setPlace] = useState(thing.lines[0] ?? '');
  const ask: PlaceAsk = { op: 'place', path: thing.file, name: thing.name, to: name.trim(), place: place.trim() };
  const same = ask.to === thing.name && ask.place === thing.lines[0];
  const look = useSeen(same ? null : ask);
  return (
    <Dialog label="A name for a page part" close={close}>
      <form className="nt" data-page-part onSubmit={(e) => { e.preventDefault(); close(); if (!same) done(ask); }}>
        <h2>A name for a page part</h2>
        <Field label="Name" value={name} set={setName} start />
        <Field label="Where it is on the page" value={place} set={setPlace} />
        <p className="mut">{thing.file}, line {thing.line}. {usesSaid(thing).replace(/^no/, 'No')}.</p>
        {!same && look.seen !== null && <Said seen={look.seen} />}
        <Foot ok="Save" close={close} disabled={!same && (look.seen === null || !look.fresh || look.seen.refusals.length > 0)} more={<button type="button" className="b" data-delete-part onClick={() => { close(); remove(); }}>Delete</button>} />
      </form>
    </Dialog>
  );
}

export function AroundDialog({ has, close, done }: { readonly has: readonly When[]; readonly close: () => void; readonly done: (when: When) => void }): ReactNode {
  const [when, setWhen] = useState<When>('before file');
  return (
    <Dialog label="When should they run?" close={close}>
      <form className="nt" data-when onSubmit={(e) => { e.preventDefault(); close(); done(when); }}>
        <h2>When should they run?</h2>
        <fieldset className="when">
          <legend className="sr">When should they run?</legend>
          {(Object.keys(WHEN) as When[]).map((k) => (
            <label key={k}>
              <input type="radio" name="when" value={k} checked={k === when} data-start={k === 'before file' || undefined} onChange={() => setWhen(k)} />
              <span><b>{WHEN[k].name}</b><small>{WHEN[k].hint}{has.includes(k) && ' You already have some. These go after them.'}</small></span>
            </label>
          ))}
        </fieldset>
        <Foot ok="Add them" close={close} />
      </form>
    </Dialog>
  );
}
