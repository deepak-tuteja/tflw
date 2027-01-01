// One test, read top to bottom: each thing it did, with the checks on it.

import type { ReactNode } from 'react';
import type { ReportEntry, StepResult } from '../contract';
import { Coloured, num, plural, took } from './bits';
import { explains, Why } from './failure';
import { ofConfig, wordsOf, type Card, type Line } from './steps';

export const Words = ({ source }: { readonly source: string }): ReactNode => {
  const { verb, rest } = wordsOf(source);
  return (
    <span className="words">
      {verb !== '' && <em>{verb} </em>}
      {/^(wait until )?[A-Z]+$/.test(verb) ? rest.split(/(\{[^{}]*\})/).map((s, i) => (i % 2 === 1 ? <span key={i} className="c-var">{s}</span> : s)) : <Coloured text={rest} />}
    </span>
  );
};

type Look = 'ok' | 'bad' | 'wait' | 'now';
export const lookOf = (l: Line, now: boolean): Look => (l.step === null ? (now ? 'now' : 'wait') : l.step.ok ? 'ok' : 'bad');
const SAID: Readonly<Record<Look, string>> = { ok: 'passed', bad: 'failed', wait: 'not reached', now: 'running' };

/** What a `capture` kept: tflw's own words without the part that says it did. */
const kept = (s: StepResult): string => (s.kind === 'capture' ? (s.detail ?? '').replace(/ \(captured\)$/, '') : '');

export const Mark = ({ look, line }: { readonly look: Look; readonly line: Line }): ReactNode => (
  <>
    <u aria-hidden="true">{look === 'ok' ? (line.source.startsWith('capture') ? '↳' : '✓') : look === 'bad' ? '✗' : '·'}</u>
    <span className="sr">{SAID[look]}: </span>
  </>
);

export interface StepsProps {
  readonly cards: readonly Card[];
  readonly entry: ReportEntry | null;
  /** The first line not reached is the one running. */
  readonly live: boolean;
  readonly at: number;
  readonly pick: (at: number) => void;
}

export function cardLook(card: Card, live: boolean, firstWaiting: number): Look {
  const all = [...card.acts, ...card.checks];
  if (all.some((l) => l.step?.ok === false) || (all.length === 0 && card.inside.some((s) => !s.ok))) return 'bad';
  if (live && all.some((l) => l.step === null && l.line === firstWaiting)) return 'now';
  return all.length > 0 && all[0]!.step === null ? 'wait' : 'ok';
}

export function Inside({ steps }: { readonly steps: readonly StepResult[] }): ReactNode {
  if (steps.length === 0) return null;
  const bad = steps.find((s) => !s.ok);
  return (
    <details className="inside" open={bad !== undefined}>
      <summary>{ofConfig(steps[0]!) ? `Signed in first, in ${plural(steps.length, 'step')}` : `${plural(steps.length, 'step')} inside`}</summary>
      <ul>
        {steps.map((s, i) => (
          <li key={i} className={s.ok ? undefined : 'bad'}>
            <Words source={s.source} />
            {s === bad && <p>{s.detail}</p>}
          </li>
        ))}
      </ul>
    </details>
  );
}

export function Steps({ cards, entry, live, at, pick }: StepsProps): ReactNode {
  const waiting = cards.flatMap((c) => [...c.acts, ...c.checks]).find((l) => l.step === null)?.line ?? -1;
  return (
    <ol className="steps" data-steps>
      {cards.map((card, i) => {
        const look = cardLook(card, live, waiting);
        const lines = [...card.acts, ...card.checks];
        const mine = lines.some((l) => l.at === at && at !== -1);
        return (
          <li key={i} className={`st ${look}${mine ? ' sel' : ''}${card.under ? ' under' : ''}`} data-card={look}>
            <i className={`dot ${look}`} />
            <div className="card">
              {lines.map((l, j) => {
                const head = card.acts.includes(l);
                const s = l.step;
                const how = lookOf(l, live && l.line === waiting);
                return (
                  <button key={j} type="button" className={`${head ? 'hd' : 'ck'} ${how}`} data-line={l.line} disabled={s === null} aria-pressed={s === null ? undefined : l.at === at} onClick={() => pick(l.at)}>
                    {head ? <span className="sr">{SAID[how]}: </span> : <Mark look={how} line={l} />}
                    <Words source={l.source} />
                    <small>
                      {s === null ? (head && !live ? 'not reached' : '') : head ? `${s.response === undefined ? '' : `${s.response.status} · `}${took(s.response?.durationMs ?? s.durationMs)}` : kept(s)}
                    </small>
                  </button>
                );
              })}
              <Inside steps={card.inside} />
            </div>
            {!live && entry !== null && explains(entry, [...lines.map((l) => l.step), ...card.inside]) && <Why entry={entry} />}
          </li>
        );
      })}
      {cards.length === 0 && <li className="mut">{live ? 'Waiting for its first step.' : `${num(0)} steps.`}</li>}
    </ol>
  );
}
