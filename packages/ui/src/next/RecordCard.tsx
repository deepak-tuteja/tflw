// The card that stands where recorded steps land, and what is said under a step that needs a look.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Menu, plural } from './bits';
import type { Cannot } from './recorded';
import type { Window } from './useWindow';

const Missed = ({ missed }: { readonly missed: readonly string[] }): ReactNode => missed.length > 0 && <p data-missed role="status"><b>{missed.length === 1 ? 'One thing you did' : `${missed.length} things you did`} could not be written down.</b> {missed.at(-1)}</p>;

interface LiveProps {
  readonly now: Window;
  readonly count: number;
  readonly missed: readonly string[];
  readonly check: (on: boolean) => void;
  readonly stop: () => void;
}
export function Recording({ now, count, missed, check, stop }: LiveProps): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus({ preventScroll: true }), []);
  return (
    <section className="rc on" data-recording={now.opening ? 'opening' : now.checking ? 'check' : 'act'}>
      <h2 role="status"><i className="ro" />{now.opening ? 'Opening a browser window' : now.checking ? 'Press what should be there' : 'Recording'}</h2>
      <p>
        {now.opening ? <>It starts at <code>{now.path}</code>, with nothing done there yet.</>
          : now.checking ? 'Press some words, a button or a field in the browser window. It becomes a check and is not clicked.'
          : count > 0 ? 'Use the browser window that opened. Your steps appear here as you go.'
          : <>Use the browser window that opened. It starts at <code>{now.path}</code>, with nothing done there yet.</>}
      </p>
      <Missed missed={missed} />
      <div className="ft">
        {now.checking ? <button type="button" className="b s" data-check-off onClick={() => check(false)}>Back to recording</button> : <button type="button" className="b s" data-check disabled={now.opening} onClick={() => check(true)}>Add a check</button>}
        <span className="sp" />
        <button ref={button} type="button" className="b p s" data-stop-recording onClick={stop}>Stop recording</button>
      </div>
    </section>
  );
}

export interface RecordedProps {
  readonly count: number;
  readonly missed: readonly string[];
  readonly checks: boolean;
  readonly trying: boolean;
  /** What happened when it was tried, or null. */
  readonly tried: string | null;
  readonly broken: boolean;
  readonly tryIt: () => void;
  readonly addCheck: () => void;
  readonly takeOut: () => void;
  readonly save: () => void;
  readonly run: () => void;
}
export function Recorded({ count, missed, checks, trying, tried, broken, tryIt, addCheck, takeOut, save, run }: RecordedProps): ReactNode {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    box.current!.scrollIntoView({ block: 'nearest' });
    box.current!.querySelector('button')?.focus({ preventScroll: true });
  }, []);
  return (
    <section ref={box} className="rc" data-recorded={count}>
      <h2 role="status">{plural(count, 'step')} recorded</h2>
      <p>{!checks && 'None of them checks anything yet, so this test passes as long as the page lets you through. '}Nothing is in your file until you save.</p>
      <Missed missed={missed} />
      {tried !== null && <p data-tried role="status"><b>{tried.split('. ')[0]}.</b> {tried.slice(tried.indexOf('. ') + 2)}</p>}
      <div className="ft">
        <button type="button" className="b s" data-try disabled={trying || broken} onClick={tryIt}>{trying ? 'Trying it…' : 'Try without saving'}</button>
        {!checks && <button type="button" className="b s" data-add-check disabled={trying} onClick={addCheck}>Add a check</button>}
        <span className="sp" />
        <button type="button" className="b q s" data-take-out disabled={trying} onClick={takeOut}>Take them out</button>
        <button type="button" className="b s" disabled={trying} onClick={save}>Save</button>
        <button type="button" className="b p s" disabled={trying || broken} onClick={run}>Save and run</button>
      </div>
    </section>
  );
}

export interface CannotProps {
  readonly cannot: Cannot;
  /** The page it was to open. */
  readonly at: string;
  readonly env: string;
  readonly again: () => void;
  readonly download: () => Promise<string | null>;
  readonly close: () => void;
}
export function CannotOpen({ cannot, at, env, again, download, close }: CannotProps): ReactNode {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const get = (): void => {
    setBusy(true);
    setFailed(null);
    void download().then((why) => {
      setBusy(false);
      if (why === null) again();
      else setFailed(why);
    });
  };
  const [title, text, act] = ((): readonly [ReactNode, ReactNode, ReactNode] => {
    switch (cannot.why) {
      case 'browser':
        return ['The browser tflw uses is not on this computer yet', 'It is a copy of its own, apart from the browser you use every day. It is downloaded once.', <><button type="button" className="b p s" data-download disabled={busy} onClick={get}>{busy ? 'Downloading…' : 'Download it'}</button><code>npx tflw install-browsers</code></>];
      case 'playwright':
        return ['This project cannot open a browser yet', <>It needs one more package. Run this in the project’s folder: <code>npm install -D playwright</code></>, <button type="button" className="b p s" onClick={again}>Try again</button>];
      case 'address':
        return ['This project does not say where its pages are', <>Add a line such as <code>web "http://localhost:3000"</code> to <code>tflw.config</code>, under <b>env {env}</b>.</>, <button type="button" className="b p s" onClick={again}>Try again</button>];
      case 'down':
        return [<>Nothing answered at <code>{at}</code></>, 'Start your site, then try again.', <button type="button" className="b p s" onClick={again}>Try again</button>];
      case 'other':
        return ['The browser window did not open', cannot.said, <button type="button" className="b p s" onClick={again}>Try again</button>];
    }
  })();
  return (
    <section className="rc bad" data-cannot={cannot.why} role="alert">
      <h2>{title}</h2>
      <p>{text}</p>
      {failed !== null && <pre>{failed}</pre>}
      <div className="ft">
        {act}
        <span className="sp" />
        <button type="button" className="b q s" disabled={busy} onClick={close}>Close</button>
      </div>
    </section>
  );
}

export function SecretNote({ name, declared, names, use, other }: { readonly name: string; readonly declared: boolean; readonly names: readonly string[]; readonly use: (name: string) => void; readonly other: () => void }): ReactNode {
  return (
    <div className="hh" data-secret={name}>
      <span>You typed a password. It was not written down. The step uses the secret <b>{name}</b>{declared ? '.' : <>, which is new here. Saving adds its name to <code>tflw.config</code>, and then your tests need its value in your <code>.env</code> file.</>}</span>
      <Menu label="Use another secret" className="chip" sign="Use another secret" groups={[{ items: [...names.filter((n) => n !== name).map((n) => ({ label: n, pick: () => use(n) })), { label: 'Another name…', pick: other }] }]} />
    </div>
  );
}

export const PlaceNote = ({ repick, leave }: { readonly repick: () => void; readonly leave: () => void }): ReactNode => (
  <div className="hh" data-by-place>
    <span>Nothing here has a name of its own, so this step goes by its place on the page. It can break when the page changes.</span>
    <button type="button" className="chip" onClick={repick}>Pick something else</button>
    <button type="button" className="chip q" onClick={leave}>Leave it</button>
  </div>
);
