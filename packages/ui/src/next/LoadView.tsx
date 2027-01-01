// A load test: its numbers, second by second, while it runs and after.

import type { ReactNode } from 'react';
import type { LoadMetrics, LoadThresholdResult, LoadTickSecond, WorkloadTestResult } from '../contract';
import { num, took } from './bits';
import { limitOf } from './failure';
import type { Going } from './running';

const W = 600;
const H = 92;

function Chart({ name, unit, seconds, of, total, live }: { readonly name: string; readonly unit: string; readonly seconds: readonly LoadTickSecond[]; readonly of: (s: LoadTickSecond) => number; readonly total: number; readonly live: boolean }): ReactNode {
  const values = seconds.map(of);
  const top = Math.max(...values, 0) * 1.15 || 1;
  // A second is drawn where it ended, and the first one from the start: one second is a line already.
  const at = (second: number, value: number): string => `${Math.min(W, (second / total) * W).toFixed(1)} ${(H - (value / top) * (H - 4)).toFixed(1)}`;
  const points = seconds.map((s, i) => at(s.offsetSeconds + 1, values[i]!));
  if (seconds.length > 0) points.unshift(at(seconds[0]!.offsetSeconds, values[0]!));
  const said = `${live ? '' : 'up to '}${num(live ? (values.at(-1) ?? 0) : Math.max(...values, 0))}${unit}`;
  return (
    <figure className="lc">
      <figcaption>
        {name}
        <b>{said}</b>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${name}: ${said}`}>
        {points.length > 1 && (
          <>
            <path className="a" d={`M${points[0]!.split(' ')[0]} ${H}L${points.join('L')}L${points.at(-1)!.split(' ')[0]} ${H}Z`} />
            <path className="l" d={`M${points.join('L')}`} vectorEffect="non-scaling-stroke" />
          </>
        )}
      </svg>
      <div className="ax">
        <span>0 s</span>
        <span>{num(total)} s</span>
      </div>
    </figure>
  );
}

function Charts({ seconds, total, live }: { readonly seconds: readonly LoadTickSecond[]; readonly total: number; readonly live: boolean }): ReactNode {
  return (
    <div className="lcs">
      <Chart name="Times run each second" unit="" seconds={seconds} of={(s) => s.count} total={total} live={live} />
      <Chart name="95% were faster than" unit=" ms" seconds={seconds} of={(s) => s.p95} total={total} live={live} />
    </div>
  );
}

function Limits({ of, live }: { readonly of: readonly LoadThresholdResult[]; readonly live: boolean }): ReactNode {
  if (of.length === 0) return null;
  return (
    <ul className="lim" data-limits>
      {of.map((t) => {
        const l = limitOf(t);
        const none = t.actual === null && live;
        return (
          <li key={`${t.label}${t.line}`} className={none ? 'wait' : t.ok ? 'ok' : 'bad'}>
            <b>{l.name[0]!.toUpperCase() + l.name.slice(1)}</b> {l.actual}{' '}
            <small>{none ? `the limit is ${l.target}` : `${t.ok ? 'inside' : 'over'} the limit of ${l.target}${live ? ' so far' : ''}`}</small>
          </li>
        );
      })}
    </ul>
  );
}

const Num = ({ value, name, bad }: { readonly value: string; readonly name: string; readonly bad?: boolean }): ReactNode => (
  <div>
    <b className={bad ? 'bad' : undefined}>{value}</b>
    {name}
  </div>
);

export function LiveLoad({ going, stopping }: { readonly going: Going; readonly stopping: boolean }): ReactNode {
  const tick = going.load?.tick;
  if (tick === undefined) return <p className="mut" data-live-load>{stopping ? 'Stopping.' : 'Starting. The first numbers come after one second.'}</p>;
  const planned = Math.round(tick.plannedMs / 1000);
  const now = Math.floor(tick.elapsedMs / 1000);
  return (
    <section data-live-load aria-label="This load test, now">
      <div className="lp">
        <b>{stopping ? 'Stopping' : 'Running now'}</b>
        <span>{planned > 0 ? `${Math.min(planned, now)} s of ${planned} s` : `${now} s so far`}</span>
        {planned > 0 && <i style={{ '--part': Math.min(1, tick.elapsedMs / tick.plannedMs) } as React.CSSProperties} />}
      </div>
      <div className="nums">
        <Num value={num(tick.iterations)} name="times run" />
        <Num value={num(tick.failures)} name="failed" bad={tick.failures > 0} />
        {tick.p95 !== null && <Num value={`${tick.p95} ms`} name="95% are faster" />}
        {tick.users !== null && <Num value={num(tick.users)} name={tick.users === 1 ? 'user now' : 'users now'} />}
      </div>
      <Charts seconds={going.load!.seconds} total={Math.max(planned, now, 1)} live />
      <Limits of={tick.thresholds} live />
    </section>
  );
}

const BARS = 46;

/** How many requests took how long, on a scale where twice as slow is always the same distance. */
export function barsOf(metrics: LoadMetrics): { readonly bars: readonly number[]; readonly p95: number; readonly from: number; readonly to: number } | null {
  const h = metrics.histogram.filter((b) => b.value > 0);
  if (h.length === 0) return null;
  const from = h[0]!.value;
  const to = h.at(-1)!.value;
  const wide = Math.log(to) - Math.log(from) || 1;
  const place = (v: number): number => Math.min(1, Math.max(0, (Math.log(v) - Math.log(from)) / wide));
  const bars = new Array<number>(BARS).fill(0);
  for (const b of h) bars[Math.min(BARS - 1, Math.floor(place(b.value) * BARS))]! += b.count;
  return { bars, p95: place(metrics.durations.p95), from, to };
}

export function LoadResult({ entry }: { readonly entry: WorkloadTestResult }): ReactNode {
  const m = entry.metrics;
  const h = barsOf(m);
  const top = h === null ? 1 : Math.max(...h.bars);
  // The last second is the piece that was left when the time was up; drawn, it reads as a collapse.
  const seconds = m.timeline.length > 2 ? m.timeline.slice(0, -1) : m.timeline;
  return (
    <section data-load-result aria-label="What this load test measured">
      <div className="nums">
        <Num value={num(m.iterations)} name="times run" />
        <Num value={num(m.failures)} name="failed" bad={m.failures > 0} />
        <Num value={`${m.durations.p95} ms`} name="95% are faster" />
      </div>
      {h !== null && (
        <figure className="hist">
          <div className="bars" role="img" aria-label={`Most took from ${h.from.toFixed(1)} to ${m.durations.p95} ms; the slowest took ${h.to.toFixed(1)} ms`}>
            {h.bars.map((c, i) => <i key={i} className={i / BARS > h.p95 ? 'slow' : undefined} style={{ height: c === 0 ? 0 : `${Math.max(3, Math.sqrt(c / top) * 100)}%` }} />)}
            <u style={{ left: `${h.p95 * 100}%` }} className={h.p95 < 0.4 ? 'left' : undefined}><span>95% are faster than {m.durations.p95} ms</span></u>
          </div>
          <div className="ax">
            <span>{h.from.toFixed(2)} ms</span>
            <span>slower →</span>
            <span>{took(h.to)}</span>
          </div>
        </figure>
      )}
      <Limits of={entry.thresholds} live={false} />
      {seconds.length > 2 && (
        <>
          <h2 className="ss">Second by second</h2>
          <Charts seconds={seconds} total={seconds.length} live={false} />
        </>
      )}
    </section>
  );
}
