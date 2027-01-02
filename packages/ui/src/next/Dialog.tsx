// A question in front of the page, and the few that are asked.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Lens } from '../contract';
import { KIND_NAME, KINDS } from './model';
import { KEYS, MAC, setSinglesOff, useSinglesOff } from './keys';
import { STARTS } from './offers';
import type { Head, Literal } from './edit';
import { fromCell } from './edit';

/** The browser keeps the focus inside and Escape closes it; a press beside it does too. */
export function Dialog({ label, className, close, children }: { readonly label: string; readonly className?: string; readonly close: () => void; readonly children: ReactNode }): ReactNode {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const from = document.activeElement;
    box.current!.showModal();
    // The browser would begin with the first button, which is rarely the question.
    box.current!.querySelector<HTMLElement>('[data-start]')?.focus();
    return () => {
      if (from instanceof HTMLElement && from.isConnected && document.activeElement === document.body) from.focus();
    };
  }, []);
  return (
    <dialog ref={box} aria-label={label} className={className} onClose={close} onPointerDown={(e) => e.target === box.current && box.current!.close()}>
      {children}
    </dialog>
  );
}

export const Foot = ({ ok, close, disabled = false, more }: { readonly more?: ReactNode; readonly ok: string; readonly close: () => void; readonly disabled?: boolean }): ReactNode => (
  <div className="ft">
    <button type="button" className="b q" onClick={close}>Cancel</button>
    {more}
    <button type="submit" className="b p" disabled={disabled}>{ok}</button>
  </div>
);

export const Field = ({ label, value, set, hint, list, start = false, number = false }: { readonly label: string; readonly value: string; readonly set: (v: string) => void; readonly hint?: string; readonly list?: string; readonly start?: boolean; readonly number?: boolean }): ReactNode => (
  <label className="fl">
    {label}
    <input value={value} placeholder={hint} list={list} data-start={start || undefined} autoComplete="off" spellCheck={false} inputMode={number ? 'numeric' : undefined} onChange={(e) => set(e.target.value)} />
  </label>
);

export function NoteDialog({ note, close, done }: { readonly note: string; readonly close: () => void; readonly done: (note: string) => void }): ReactNode {
  const [text, setText] = useState(note);
  return (
    <Dialog label="Note above this line" close={close}>
      <form className="nt" onSubmit={(e) => { e.preventDefault(); done(text); close(); }}>
        <h2>Note above this line</h2>
        <Field label="What should a reader know?" value={text} set={setText} start />
        <Foot ok="Done" close={close} />
      </form>
    </Dialog>
  );
}

/** Before something is done to the files themselves. */
export function SaveFirstDialog({ files, close, done }: { readonly files: readonly string[]; readonly close: () => void; readonly done: () => void }): ReactNode {
  return (
    <Dialog label="Save your changes first?" close={close}>
      <form className="nt" data-save-first onSubmit={(e) => { e.preventDefault(); close(); done(); }}>
        <h2>Save your changes first?</h2>
        <p>This works on the files as they are saved. Not saved yet: {files.join(', ')}.</p>
        <Foot ok="Save and go on" close={close} />
      </form>
    </Dialog>
  );
}

export function SettingsDialog({ head, sessions, load, close, done }: { readonly head: Head; readonly sessions: readonly string[]; readonly load: boolean; readonly close: () => void; readonly done: (to: Head) => void }): ReactNode {
  const [name, setName] = useState(head.name);
  const [tags, setTags] = useState(head.tags.join(' '));
  const [as, setAs] = useState<readonly string[]>(head.sessions);
  const [retry, setRetry] = useState(head.retry === 0 ? '' : String(head.retry));
  const offered = [...new Set([...sessions, ...head.sessions])];
  return (
    <Dialog label="Settings for this test" close={close}>
      <form className="nt" data-settings onSubmit={(e) => {
        e.preventDefault();
        done({ name: name.trim() || head.name, tags: tags.split(/[\s,]+/).filter((t) => t !== '').map((t) => (t.startsWith('@') ? t : `@${t}`)), sessions: as, retry: Math.max(0, Math.trunc(Number(retry)) || 0) });
        close();
      }}>
        <h2>Settings for this test</h2>
        <Field label="Name" value={name} set={setName} start />
        <Field label="Tags" value={tags} set={setTags} hint="@smoke @checkout" />
        {offered.length > 0 && (
          <fieldset>
            <legend>Sign in as</legend>
            {offered.map((s) => <label key={s} className="tick"><input type="checkbox" checked={as.includes(s)} onChange={(e) => setAs(e.target.checked ? [...as, s] : as.filter((x) => x !== s))} />{s}</label>)}
          </fieldset>
        )}
        {!load && <Field label="Times to try again when it fails" value={retry} set={setRetry} hint="0" number />}
        <Foot ok="Done" close={close} />
      </form>
    </Dialog>
  );
}

export function TableDialog({ literals, line, close, done }: { readonly literals: readonly Literal[]; readonly line: (l: Literal) => string; readonly close: () => void; readonly done: (picks: readonly Literal[]) => void }): ReactNode {
  const [on, setOn] = useState<ReadonlySet<number>>(new Set());
  return (
    <Dialog label="Run it with several values" close={close}>
      <form className="nt" onSubmit={(e) => { e.preventDefault(); done(literals.filter((_l, i) => on.has(i))); close(); }}>
        <h2>Run it with several values</h2>
        <p>{literals.length === 0 ? 'No step of this test holds a value that could change yet.' : 'What should be different each time?'}</p>
        <div className="lits">
          {literals.map((l, i) => (
            <label key={i} className="tick">
              <input type="checkbox" checked={on.has(i)} onChange={(e) => { const to = new Set(on); if (e.target.checked) to.add(i); else to.delete(i); setOn(to); }} />
              <b>{fromCell(l.value)}</b>
              <small>{line(l)}</small>
            </label>
          ))}
        </div>
        <Foot ok="Make the table" close={close} disabled={on.size === 0} />
      </form>
    </Dialog>
  );
}

export function SecretDialog({ close, done }: { readonly close: () => void; readonly done: (name: string) => void }): ReactNode {
  const [name, setName] = useState('');
  const to = name.trim().toUpperCase().replace(/\W+/g, '_').replace(/^(?=\d)/, '_');
  return (
    <Dialog label="A secret for this password" close={close}>
      <form className="nt" onSubmit={(e) => { e.preventDefault(); if (to !== '') done(to); close(); }}>
        <h2>A secret for this password</h2>
        <Field label="Its name" value={name} set={setName} hint="ADMIN_PASSWORD" start />
        <p className="mut">Only the name. The value goes in your <code>.env</code> file, never here.</p>
        <Foot ok="Use it" close={close} disabled={to === ''} />
      </form>
    </Dialog>
  );
}

export interface NewTest {
  readonly kind: Lens;
  readonly name: string;
  readonly file: string;
  readonly body: readonly string[];
  /** And then a window to record the rest in. */
  readonly record: boolean;
}
/** `refuse` says why a name or a file will not do, or null. */
export function NewTestDialog({ files, file: here, web, refuse, close, done }: { readonly web: boolean; readonly files: readonly string[]; readonly file: string; readonly refuse: (name: string, file: string) => string | null; readonly close: () => void; readonly done: (t: NewTest) => void }): ReactNode {
  const [kind, setKind] = useState<Lens>('api');
  const [name, setName] = useState('');
  const [answer, setAnswer] = useState(STARTS.api.first);
  const [file, setFile] = useState(here);
  const [why, setWhy] = useState<string | null>(null);
  const start = STARTS[kind];
  return (
    <Dialog label="New test" close={close}>
      <form className="nt" data-new-test onSubmit={(e) => {
        e.preventDefault();
        const record = (e.nativeEvent as SubmitEvent).submitter?.hasAttribute('data-and-record') === true;
        const to = /\.tflw$/.test(file.trim()) ? file.trim().replace(/^\.\//, '') : `${file.trim().replace(/^\.\//, '') || 'new'}.tflw`;
        const said = name.trim() === '' ? 'Give it a name first.' : refuse(name.trim(), to);
        if (said !== null) return setWhy(said);
        done({ kind, name: name.trim(), file: to, body: start.body(answer), record });
        close();
      }}>
        <h2>New test</h2>
        <div className="kd" role="group" aria-label="Kind of test">
          {KINDS.map((k) => (
            <button key={k} type="button" className={`k-${k}`} aria-pressed={k === kind} onClick={() => { setKind(k); if (answer === start.first) setAnswer(STARTS[k].first); }}>
              <b className="kind">{KIND_NAME[k]}</b>
              <small>{STARTS[k].what}</small>
            </button>
          ))}
        </div>
        <Field label="What should be true?" value={name} set={(v) => { setName(v); setWhy(null); }} hint="the catalogue is never empty" start />
        <Field label={start.ask} value={answer} set={setAnswer} />
        <Field label="File" value={file} set={(v) => { setFile(v); setWhy(null); }} list="new-files" />
        <datalist id="new-files">{files.map((f) => <option key={f} value={f} />)}</datalist>
        {kind === 'browser' && !web && <p className="mut" data-no-web>Your tests have no page to open yet. Add a line such as <code>web "http://localhost:3000"</code> to <code>tflw.config</code>, under the api line.</p>}
        {why !== null && <p className="no" role="alert">{why}</p>}
        <Foot ok="Create it" close={close} more={kind === 'browser' && web && <button type="submit" className="b" data-and-record>Create it and record</button>} />
      </form>
    </Dialog>
  );
}

export function KeysDialog({ close }: { readonly close: () => void }): ReactNode {
  const off = useSinglesOff();
  return (
    <Dialog label="Shortcuts" className="legend" close={close}>
      <header>
        <h2>Shortcuts</h2>
        <button type="button" className="b q" onClick={close}>Close</button>
      </header>
      <div className="lgc">
        {KEYS.map((g) => (
          <section key={g.title}>
            <h3>{g.title}</h3>
            <dl>
              {g.keys.map((k) => (
                <div key={k.does} className={off && k.single === true ? 'off' : undefined}>
                  <dt>{k.does}</dt>
                  <dd>{k.keys.map((x) => <kbd key={x}>{x === 'Mod' ? (MAC ? '⌘' : 'Ctrl') : x}</kbd>)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <label className="tick">
        <input type="checkbox" checked={!off} onChange={(e) => setSinglesOff(!e.target.checked)} />
        Use the single keys
      </label>
      <small>Turn them off if you speak to your computer, or press keys by accident.</small>
    </Dialog>
  );
}
