// Sharing the steps somebody picked: the bar while they pick, and the questions after it.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { SharePlan, ShareRequest } from '@tflw/lang';
import { plan } from '../api';
import { Coloured, num, plural } from './bits';
import { Dialog, Field, Foot } from './Dialog';
import { Ticked } from './EditSteps';

export type Shown = Omit<SharePlan, 'files'>;
export type Ask = { readonly op: 'share' } & ShareRequest;
/** The test and the steps of it, before the reader says anything else. */
export type Picked = Pick<ShareRequest, 'path' | 'test' | 'line' | 'from' | 'to'>;
export const askOf = (p: Picked, file: string): Ask => ({ op: 'share', ...p, name: '', file });

/** Where the picked steps begin and end after one more press. */
export function pressedAt(i: number, { from, to }: { readonly from: number; readonly to: number }): { readonly from: number; readonly to: number } {
  if (i >= to) return { from, to: i + 1 };
  if (i < from) return { from: i, to };
  if (i === from) return to - from > 1 ? { from: i + 1, to } : { from, to };
  return { from, to: i === to - 1 ? i : i + 1 };
}

export function PickBar({ shown, cancel, next }: { readonly shown: Shown; readonly cancel: () => void; readonly next: () => void }): ReactNode {
  return (
    <div className="save" role="group" aria-label="Share these steps" data-share-bar>
      <span role="status">{shown.cannot === null ? <>{plural(shown.to - shown.from, 'step')} picked. Press a step to change where they end.</> : <b className="bad"><Ticked text={shown.cannot} /></b>}</span>
      <button type="button" className="b q s" onClick={cancel}>Cancel</button>
      <button type="button" className="b p s" disabled={shown.cannot !== null} onClick={next}>Next</button>
    </div>
  );
}

const Code = ({ lines }: { readonly lines: readonly string[] }): ReactNode => <pre className="writ">{lines.map((l, i) => <span key={i}><Coloured text={l} />{'\n'}</span>)}</pre>;
const fileOf = (said: string): string => {
  const f = said.trim().replace(/^(\.?\/)+/, '') || 'shared/steps';
  return f.endsWith('.tflw') ? f : `${f}.tflw`;
};

/** `files` are the ones that hold shared steps already, the first of them the one to begin with. */
export function ShareDialog({ picked, first, files, close, done }: { readonly picked: Picked; readonly first: Shown; readonly files: readonly string[]; readonly close: () => void; readonly done: (ask: Ask, tests: number) => void }): ReactNode {
  const [name, setName] = useState('');
  const [file, setFile] = useState(files[0] ?? 'shared/steps.tflw');
  const [values, setValues] = useState<ReadonlyMap<number, { readonly name: string; readonly on: boolean }>>(new Map(first.values.map((v) => [v.at, v])));
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  const [shown, setShown] = useState(first);
  const [why, setWhy] = useState<string | null>(null);
  const ask: Ask = { ...askOf(picked, fileOf(file)), name: name.trim(), values: [...values].map(([at, v]) => ({ at, name: v.name.trim(), on: v.on })), others: first.others.filter((o) => !off.has(o.id)).map((o) => o.id) };
  const said = JSON.stringify(ask);
  const newest = useRef(said);
  newest.current = said;
  useEffect(() => {
    const timer = setTimeout(() => void plan<Shown>(ask).then((s) => {
      if (newest.current !== said) return;
      setShown(s);
      setWhy(null);
    }, (e: unknown) => setWhy(e instanceof Error ? e.message : String(e))), 120);
    return () => clearTimeout(timer);
  }, [said]);
  const wrong = [...(shown.cannot === null ? [] : [shown.cannot]), ...shown.refusals.filter(() => name.trim() !== ''), ...(why === null ? [] : [why])];
  const set = (at: number, to: { readonly name?: string; readonly on?: boolean }): void => setValues(new Map([...values, [at, { ...values.get(at)!, ...to }]]));
  return (
    <Dialog label="Share these steps" className="wide" close={close}>
      <form className="nt" data-share onSubmit={(e) => { e.preventDefault(); done(ask, new Set(shown.calls.map((c) => `${c.path} ${c.test}`)).size); close(); }}>
        <h2>Share these steps</h2>
        <Field label="What do they do?" value={name} set={setName} hint="make a gift basket" start />
        {first.values.length > 0 && (
          <fieldset className="col">
            <legend>Which values change from test to test?</legend>
            {first.values.map((v) => {
              const now = values.get(v.at)!;
              return (
                <div key={v.at} className="val">
                  <label className="tick"><input type="checkbox" role="switch" checked={now.on} onChange={(e) => set(v.at, { on: e.target.checked })} /><span className="sr">{now.name} changes</span></label>
                  <input aria-label={`Name for ${v.written[0]!}`} value={now.name} disabled={!now.on} autoComplete="off" spellCheck={false} onChange={(e) => set(v.at, { name: e.target.value })} />
                  <code title={v.written.join('  ')}>{v.written.join('  ')}</code>
                </div>
              );
            })}
          </fieldset>
        )}
        {first.others.length > 0 && (
          <fieldset className="col">
            <legend>{first.others.length === 1 ? 'One other place does the same' : `${num(first.others.length)} other places do the same`}</legend>
            {first.others.map((o) => (
              <label key={o.id} className="tick">
                <input type="checkbox" role="switch" checked={!off.has(o.id)} onChange={(e) => { const to = new Set(off); if (e.target.checked) to.delete(o.id); else to.add(o.id); setOff(to); }} />
                {o.test}
                <small>{o.path}, line {o.line}</small>
              </label>
            ))}
          </fieldset>
        )}
        <Field label="Keep them in" value={file} set={setFile} list="shared-files" />
        <datalist id="shared-files">{files.map((f) => <option key={f} value={f} />)}</datalist>
        {wrong.map((w) => <p key={w} className="no" role="alert"><Ticked text={w} /></p>)}
        {shown.source !== '' && (
          <details className="writes" open>
            <summary>What tflw writes</summary>
            <Code lines={shown.source.trimEnd().split('\n')} />
            <small>and in {shown.calls.length > 1 ? 'the tests' : 'the test'}</small>
            <Code lines={[...new Set(shown.calls.map((c) => c.text))]} />
          </details>
        )}
        <Foot ok="Share them" close={close} disabled={name.trim() === '' || wrong.length > 0} />
      </form>
    </Dialog>
  );
}
