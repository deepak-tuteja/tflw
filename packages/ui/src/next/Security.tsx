// What the security checks found: each weakness in plain words, what to do about it, and accepting it.

import { createContext, useContext, useState, type ReactNode } from 'react';
import { remediationFor } from '../../../reporter/src/kb.ts';
import type { Test } from './model';
import type { Unchecked, Weakness } from './weakness';
import type { Accepted } from './accept';
import { plural } from './bits';

export const SEVERITY: Readonly<Record<Weakness['severity'], string>> = { critical: 'Critical', serious: 'Serious', moderate: 'Moderate', minor: 'Minor' };

/** What a card needs and does not know: whether the list can be changed now, and how. */
export interface Accepting {
  /** False while a run goes, and for a run of the past. */
  readonly can: boolean;
  readonly set: (w: Weakness, on: boolean, start: boolean) => Promise<Accepted>;
}
export const Accept = createContext<Accepting>({ can: false, set: async () => ({ ok: false, error: '' }) });
/** The weaknesses still to fix that the open test found: its failure is told by them. */
export const Found = createContext<readonly Weakness[]>([]);

export const titleOf = (w: Weakness): string => remediationFor(w.rule)?.plain.title ?? w.rule;

/** The texts mark code with backticks. */
const Prose = ({ text }: { readonly text: string }): ReactNode => text.split(/`([^`]+)`/).map((part, i) => (i % 2 === 1 ? <code key={i}>{part}</code> : part.replace(/\*(\S[^*]*)\*/g, '$1')));

function Acts({ w }: { readonly w: Weakness }): ReactNode {
  const { can, set } = useContext(Accept);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ readonly error: string; readonly noList: boolean } | null>(null);
  const go = (on: boolean, start: boolean): void => {
    setBusy(true);
    setSaid(null);
    void set(w, on, start)
      .then((r) => setSaid(r.ok ? null : { error: r.error, noList: r.noList === true }))
      .finally(() => setBusy(false));
  };
  if (w.fingerprint === null) return null;
  return (
    <div className="acts">
      {said?.noList === true ? (
        <>
          <p>This project has no list of accepted weaknesses yet. tflw can start one in <code>accepted.json</code>, and name it in <code>tflw.config</code>.</p>
          <button type="button" className="b s" data-start-list disabled={!can || busy} onClick={() => go(true, true)}>Start the list and accept it</button>
        </>
      ) : (
        <button type="button" className="b s" data-accept={w.accepted ? 'off' : 'on'} disabled={!can || busy} onClick={() => go(!w.accepted, false)}>{w.accepted ? 'Stop accepting it' : 'Accept it for now'}</button>
      )}
      {said !== null && !said.noList && <p className="bad" role="alert">{said.error}</p>}
    </div>
  );
}

export interface CardProps {
  readonly w: Weakness;
  /** When it was first seen or accepted; left out on a test's own page, which says when it failed. */
  readonly since?: string | null;
  readonly tests?: readonly Test[];
  readonly open?: (t: Test) => void;
  readonly children?: ReactNode;
}

export function WeaknessCard({ w, since, tests, open }: CardProps): ReactNode {
  const kb = remediationFor(w.rule);
  const by = tests?.filter((t) => w.seen.includes(t.key)) ?? [];
  return (
    <section className={`fd ${w.accepted ? 'acc' : w.severity}`} data-weakness={w.rule} data-accepted={w.accepted || undefined}>
      <header>
        <span className={`sev ${w.severity}`}>{SEVERITY[w.severity]}</span>
        <code>{w.endpoint}</code>
      </header>
      <h2>{titleOf(w)}</h2>
      {kb !== undefined ? (
        <>
          <p>{kb.plain.why}</p>
          <div className="fix">
            <b>To fix it:</b> {kb.plain.fix}
            {kb.plain.example !== undefined && <pre>{kb.plain.example}</pre>}
          </div>
        </>
      ) : (
        <p>{w.detail}</p>
      )}
      {since != null && <p>{since}</p>}
      {w.slight && <p>It does not fail your tests, because this run was told to mind only worse ones.</p>}
      {by.length > 0 && open !== undefined && (
        <>
          <p>Found by:</p>
          <ul className="by">
            {by.map((t) => <li key={t.key}><button type="button" className="lk" onClick={() => open(t)}>{t.name}</button></li>)}
          </ul>
        </>
      )}
      {kb !== undefined && (
        <details className="more">
          <summary>More detail</summary>
          <p>tflw saw: {w.detail}</p>
          <p><Prose text={kb.what} /></p>
          <p><Prose text={kb.why} /></p>
          <p><b>Fixing it:</b> <Prose text={kb.fixGeneric} /></p>
          <p><b>In NestJS:</b> <Prose text={kb.fixNest} /></p>
          <ul>
            {kb.refs.map((r) => <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{r.label}</a></li>)}
          </ul>
          <p className="rule"><code>{w.rule}</code></p>
        </details>
      )}
      <Acts w={w} />
    </section>
  );
}

export interface SecurityProps {
  readonly weaknesses: readonly Weakness[];
  readonly unchecked: Unchecked | null;
  readonly tests: readonly Test[];
  readonly sinceOf: (w: Weakness) => string | null;
  readonly said: string | null;
  readonly open: (t: Test) => void;
  readonly toWall: () => void;
}

export function Security({ weaknesses, unchecked, tests, sinceOf, said, open, toWall }: SecurityProps): ReactNode {
  const fix = weaknesses.filter((w) => !w.accepted);
  const accepted = weaknesses.filter((w) => w.accepted);
  const card = (w: Weakness): ReactNode => <WeaknessCard key={w.id} w={w} since={sinceOf(w)} tests={tests} open={open} />;
  return (
    <main className="sec" id="main" data-security>
      <button type="button" className="lk" onClick={toWall}>← All tests</button>
      <h1>
        {unchecked === null && weaknesses.length === 0 ? 'No test has checked security yet.' : fix.length > 0 ? <><em className="bad">{plural(fix.length, 'weakness', 'weaknesses')}</em> to fix.</> : <em className="ok">Nothing to fix.</em>}
        {accepted.length > 0 && ` ${accepted.length} accepted.`}
      </h1>
      {said !== null && <p className="note" role="status" data-said>{said}</p>}
      {fix.map(card)}
      {accepted.length > 0 && (
        <>
          <h3>Accepted for now</h3>
          {accepted.map(card)}
        </>
      )}
      {unchecked !== null && unchecked.declined.length + unchecked.idle.length > 0 && (
        <>
          <h3>Not checked</h3>
          <div className="idle" data-unchecked>
            {unchecked.declined.map((d, i) => <p key={i}><code>{d.subject}</code> {d.why}{d.allow && <> Allow it with <code>probe mutating</code> under <code>authorized target</code> in tflw.config.</>}</p>)}
            {unchecked.idle.length > 0 && (
              <details>
                <summary>{plural(unchecked.idle.length, 'rule')} had nothing to look at</summary>
                <ul>{unchecked.idle.map((n) => <li key={n.rule}>{remediationFor(n.rule)?.plain.title ?? n.rule} <small>needs {n.needs}</small></li>)}</ul>
              </details>
            )}
          </div>
        </>
      )}
    </main>
  );
}
