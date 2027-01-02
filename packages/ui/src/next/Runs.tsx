// The past: the row of full runs, what one test did in each, and the sentence saying which is open.

import { useState, type ReactNode } from 'react';
import type { KeptRun } from '../contract';
import { num, plural, took } from './bits';
import { slower, storyOf, whenOf, whenSaid, type Changes, type Past, type Time } from './past';
import type { Test } from './model';

const labelOf = (k: KeptRun): string => {
  const { day, time } = whenOf(k.startedAt);
  return `${day} ${time}`.trim();
};

/** As many as stand beside each other on a small screen with the sentence next to them. */
const SHOWN = 12;

export interface RowProps {
  readonly past: Past;
  /** The place of the run on the page; null for now. */
  readonly at: number | null;
  /** Failing now, which small runs may have changed since the newest full one. */
  readonly badNow: number;
  readonly changes: Changes | null;
  readonly marked: readonly string[] | null;
  readonly mark: (keys: readonly string[] | null) => void;
  readonly pick: (place: number | null) => void;
}

export function RunRow({ past, at, badNow, changes, marked, mark, pick }: RowProps): ReactNode {
  const all = past.whole;
  const newest = all.at(-1);
  const here = all.indexOf(at ?? newest ?? -1);
  const [back, setBack] = useState(0);
  if (newest === undefined || all.length < 2) return null;
  // The open run is always among the ones shown.
  const end = Math.max(SHOWN, Math.min(all.length - back * SHOWN, all.length));
  const until = here === -1 || (here < end && here >= end - SHOWN) ? end : Math.min(all.length, Math.max(SHOWN, here + 1));
  const from = Math.max(0, until - SHOWN);
  const chips: readonly (readonly [keyof Changes, string, (n: number) => string])[] = [
    ['bad', 'bad', (n) => `${num(n)} started failing`],
    ['fixed', 'ok', (n) => `${num(n)} passing again`],
    ['accepted', 'mid', (n) => `${num(n)} passing because a weakness was accepted`],
    ['slow', 'mid', (n) => `${num(n)} got slower`],
  ];
  const some = changes !== null && chips.some(([k]) => changes[k].length > 0);
  return (
    <section className="runs" aria-label="Past runs" data-runs>
      <div role="group" aria-label="Full runs, oldest first">
        {from > 0 && <button type="button" className="lk" onClick={() => setBack(Math.ceil((all.length - from) / SHOWN))} aria-label={`${plural(from, 'older run')}`}>‹ {num(from)}</button>}
        {all.slice(from, until).map((place) => {
          const k = past.kept[place]!;
          const bad = place === newest ? badNow : k.failed;
          const { day, time } = whenOf(k.startedAt);
          return (
            <button key={k.id} type="button" className={bad > 0 ? 'bad' : undefined} data-run={k.id} aria-current={place === (at ?? newest) || undefined} aria-label={`${labelOf(k)}, ${bad > 0 ? `${num(bad)} failed` : 'all passed'}`} onClick={() => pick(place === newest ? null : place)}>
              <i>{bad > 0 ? num(bad) : ''}</i>
              <span>{day}<br />{time}</span>
            </button>
          );
        })}
        {until < all.length && <button type="button" className="lk" onClick={() => setBack(Math.max(0, Math.ceil((all.length - until) / SHOWN) - 1))} aria-label={`${plural(all.length - until, 'newer run')}`}>{num(all.length - until)} ›</button>}
      </div>
      {here !== -1 && (
        <p data-changes>
          <small>{changes === null ? 'The oldest full run kept' : some ? 'Since the run before' : 'Nothing changed since the run before'}</small>
          {changes !== null && chips.filter(([k]) => changes[k].length > 0).map(([k, tone, text]) => (
            <button key={k} type="button" className={`chip ${tone}`} aria-pressed={marked === changes[k]} onClick={() => mark(marked === changes[k] ? null : changes[k])}>{text(changes[k].length)}</button>
          ))}
        </p>
      )}
    </section>
  );
}

/** Above everything when the page shows a run of the past. */
export function Looking({ run, back }: { readonly run: KeptRun; readonly back: () => void }): ReactNode {
  return (
    <div className="looking" data-looking>
      <span>You are looking at the run {whenSaid(run.startedAt)}{run.part ? ', which ran some of the tests' : ''}. It took {took(run.durationMs)}.</span>
      <button type="button" className="b s" data-now onClick={back}>Back to now</button>
    </div>
  );
}

const DID = { pass: 'passed', fail: 'failed', skip: 'skipped' } as const;
const TIMES = 16;

export interface StripProps {
  readonly past: Past;
  readonly test: Test;
  readonly at: number | null;
  readonly accepted: boolean;
  readonly pick: (place: number | null) => void;
}

/** One test, run by run, and what that says about it. */
export function Strip({ past, test, at, accepted, pick }: StripProps): ReactNode {
  const times = past.timesOf(test.key);
  const story = storyOf(times, at, (place) => whenSaid(past.kept[place]!.startedAt), { accepted, flaky: past.flaky(test.key) });
  if (times.length < 2) return null;
  const here = at ?? times[0]!.place;
  const from = Math.max(0, Math.min(times.findIndex((t) => t.place === here), times.length - TIMES));
  return (
    <div className="strip" data-history>
      <span role="group" aria-label="What it did, oldest run first">
        {times.slice(from, from + TIMES).reverse().map((t) => (
          <button key={t.place} type="button" className={t.verdict} aria-current={t.place === here || undefined} aria-label={`${labelOf(past.kept[t.place]!)}, ${DID[t.verdict]}`} title={`${labelOf(past.kept[t.place]!)}, ${DID[t.verdict]}`} onClick={() => pick(t.place === times[0]!.place ? null : t.place)}><i /></button>
        ))}
      </span>
      {story}
    </div>
  );
}

/** How a load test's speed went from run to run. */
export function Trend({ past, test, at, pick }: Omit<StripProps, 'accepted'>): ReactNode {
  const all = past.timesOf(test.key).filter((t): t is Time & { p95: number } => t.p95 !== null);
  if (all.length < 2) return null;
  const here = at ?? all[0]!.place;
  const bars = all.slice(0, SHOWN).reverse();
  const top = Math.max(...bars.map((t) => t.p95)) || 1;
  const upTo = bars.filter((t) => t.place >= here);
  const turn = upTo.reduce((last, t, i) => (i > 0 && slower(upTo[i - 1]!.p95, t.p95) ? i : last), -1);
  const limit = test.entry?.kind === 'workload' ? test.entry.thresholds.find((t) => /^p95 duration/.test(t.label))?.target : undefined;
  return (
    <section className="trend" data-trend>
      <h2 className="ss">{turn > 0 ? `Slower since ${whenSaid(past.kept[upTo[turn]!.place]!.startedAt).replace(/^on /, '')}: 95% were faster than ${upTo[turn - 1]!.p95} ms, then ${upTo[turn]!.p95} ms` : '95% were faster than this, run by run'}</h2>
      <div role="group" aria-label="Oldest run first">
        {bars.map((t) => {
          const k = past.kept[t.place]!;
          const { day, time } = whenOf(k.startedAt);
          return (
            <button key={k.id} type="button" aria-current={t.place === here || undefined} aria-label={`${labelOf(k)}: ${t.p95} ms`} onClick={() => pick(t.place === all[0]!.place ? null : t.place)}>
              <b>{t.p95}</b>
              <i style={{ height: Math.max(2, (t.p95 / top) * 64) }} />
              <span>{day}<br />{time}</span>
            </button>
          );
        })}
      </div>
      <small>In ms.{limit !== undefined && ` Your limit is ${limit} ms.`}</small>
    </section>
  );
}
