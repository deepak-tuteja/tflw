// A failure in one sentence, and the same failure as a card. One reading of it, for the wall and the test.

import { createContext, useContext, type ReactNode } from 'react';
import type { ReportEntry, StepResult } from '../contract';
import { Found, WeaknessCard } from './Security';
import { Shares } from './SharedParts';
import { gapOf } from './steps';
import { titleOf } from './shared';
import { missingIn } from './recorded';
import { unquote } from './edit';

const firstLine = (text: string): string => text.split('\n')[0]!.trim();

const limitName = (label: string): string => label.replace(/^p(\d+(?:\.\d+)?) duration/, '$1% of requests').replace(/^error rate/, 'errors').replace(/^resend rate/, 'requests sent again');
export function limitOf(t: { readonly label: string; readonly target: number; readonly actual: number | null; readonly op: string }): { readonly name: string; readonly actual: string; readonly target: string } {
  const show = (v: number): string => (/^(error|resend) rate/.test(t.label) ? `${Number((v * 100).toFixed(2))}%` : `${v} ms`);
  return { name: limitName(t.label), actual: t.actual === null ? 'nothing measured' : show(t.actual), target: show(t.target) };
}

export interface Reason {
  readonly step: StepResult | null;
  readonly line: number | null;
  /** The short form, for a tile. */
  readonly short: string;
  readonly text: string;
  /** A security check's: what it found is told by the weaknesses and not by this sentence. */
  readonly weakness: boolean;
  readonly gap: { readonly what: string; readonly want: string; readonly got: string } | null;
}

export function reasonOf(entry: ReportEntry | null): Reason | null {
  if (entry === null || entry.ok) return null;
  if (entry.kind === 'workload') {
    const t = entry.thresholds.find((x) => !x.ok);
    // Answers that failed and nothing that was slow: when its checks found weaknesses, those are why.
    const byErrors = entry.thresholds.every((x) => x.ok || x.actual === null || /^error rate/.test(x.label));
    if (t === undefined) return { step: null, line: null, short: 'failed', text: 'The load test failed.', gap: null, weakness: byErrors };
    const l = limitOf(t);
    return { step: null, line: t.line ?? null, short: `${l.name}: ${l.actual}`, text: `${l.name}: ${l.actual}, and the limit is ${l.target}`, gap: null, weakness: byErrors };
  }
  const step = entry.steps.find((s) => !s.ok) ?? null;
  const detail = step?.detail ?? ('error' in entry ? entry.error : undefined) ?? 'It failed without saying why.';
  const gap = step === null ? null : gapOf(step.detail);
  const weakness = step !== null && /\bviolations\b/.test(step.source);
  const found = /but found (\d+)/.exec(detail)?.[1];
  return {
    step,
    line: step === null || step.file !== undefined ? null : step.line,
    short: weakness ? 'weakness found' : gap !== null ? `expected ${gap.want}, got ${gap.got}` : 'failed',
    text: weakness && found !== undefined ? `the check found ${found} ${found === '1' ? 'problem' : 'problems'}` : firstLine(detail),
    gap: weakness ? null : gap,
    weakness,
  };
}

/** Whether the failure to explain is this card's: a step that failed fails the one around it too. */
export const explains = (entry: ReportEntry | null, steps: readonly (StepResult | null)[]): boolean => {
  const step = reasonOf(entry)?.step ?? null;
  return step !== null && steps.includes(step);
};

/** What can be done about the failure, when the test can be changed. */
export const Repair = createContext<ReactNode>(null);

export function Why({ entry }: { readonly entry: ReportEntry }): ReactNode {
  const found = useContext(Found);
  const acts = useContext(Repair);
  const shares = useContext(Shares);
  const r = reasonOf(entry);
  if (r === null) return null;
  if (r.weakness && found.length > 0) return <div data-why>{found.map((w) => <WeaknessCard key={w.id} w={w} />)}</div>;
  // A call that failed says where inside; the steps before that one are not kept.
  const spot = r.step?.failedAt ?? r.step;
  const held = spot === null ? null : (shares?.holding(spot.file, spot.line) ?? null);
  const lost = missingIn(r.step?.detail);
  const words = (name: string): string => `“${unquote(`"${name}"`)}”`;
  const full = r.step?.detail ?? ('error' in entry ? entry.error : undefined) ?? r.text;
  return (
    <section className="why" data-why>
      <h2>{held !== null ? `“${titleOf(held)}” failed inside` : r.line === null ? 'It failed' : `Line ${r.line} failed`}</h2>
      {lost !== null ? (
        <p>There is no {lost.kind === 'css' || lost.kind === 'xpath' ? 'element' : lost.kind} called <b>{words(lost.name)}</b> on the page.{lost.closest !== null && <> The closest is <b>{words(lost.closest.name)}</b>.</>}</p>
      ) : r.gap === null ? (
        <pre>{full}</pre>
      ) : (
        <div className="vs">
          <div>
            Expected {r.gap.what}
            <b>{r.gap.want}</b>
          </div>
          <div className="got">
            It answered<b>{r.gap.got}</b>
          </div>
        </div>
      )}
      {held !== null && <div className="does"><button type="button" className="b p" data-open-failed onClick={() => shares!.open(held)}>Open “{titleOf(held)}”</button></div>}
      {acts}
    </section>
  );
}
