// The same test as a picture: each card, the order between them, and where a kept value is used.

import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Body } from './Answer';
import { explains, Why } from './failure';
import { cardLook, Inside, lookOf, Mark, Words, type StepsProps } from './StepList';
import type { Card } from './steps';

/** A browser test clicks and types several times before it checks anything: one card for those. */
export function joined(cards: readonly Card[], browser: boolean): readonly Card[] {
  if (!browser) return cards;
  const out: Card[] = [];
  for (const c of cards) {
    const last = out.at(-1);
    const quiet = last !== undefined && last.checks.length === 0 && last.inside.length === 0 && c.inside.length === 0;
    const same = last !== undefined && last.acts.length > 0 && (last.acts[0]?.step === null) === (c.acts[0]?.step === null) && !last.acts.some((l) => l.step?.ok === false);
    if (quiet && same && last.acts.every((l) => l.step?.response === undefined) && c.acts.every((l) => l.step?.response === undefined)) out[out.length - 1] = { acts: [...last.acts, ...c.acts], checks: c.checks, inside: [], under: false };
    else out.push(c);
  }
  return out;
}

/** Each kept value, and the first later card that uses it. */
export function keptValues(cards: readonly Card[]): readonly { readonly from: number; readonly line: number; readonly to: number; readonly name: string }[] {
  return cards.flatMap((c, from) =>
    c.checks.flatMap((l) => {
      const name = /^capture .* as (\w+)$/.exec(l.source)?.[1];
      if (name === undefined || l.step === null) return [];
      const to = cards.findIndex((x, i) => i > from && [...x.acts, ...x.checks].some((a) => a.source.includes(`{${name}}`)));
      return to === -1 ? [] : [{ from, line: l.line, to, name }];
    }),
  );
}

interface Wire {
  readonly d: string;
  readonly look: string;
  readonly name?: string;
  readonly x?: number;
  readonly y?: number;
}

export function Flow({ cards: given, entry, live, browser, at, pick, edit }: StepsProps & { readonly browser: boolean; readonly edit?: (line: number) => void }): ReactNode {
  const cards = useMemo(() => joined(given, browser), [given, browser]);
  const values = useMemo(() => keptValues(cards), [cards]);
  const box = useRef<HTMLDivElement>(null);
  const [wires, setWires] = useState<readonly Wire[]>([]);
  useLayoutEffect(() => {
    const el = box.current;
    if (el === null) return;
    const draw = (): void => {
      const o = el.getBoundingClientRect();
      const nodes = [...el.querySelectorAll<HTMLElement>(':scope > .no')];
      const at = (n: HTMLElement): { l: number; r: number; t: number; h: number } => {
        const r = n.getBoundingClientRect();
        return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, h: r.height };
      };
      const out: Wire[] = [];
      nodes.forEach((n, i) => {
        const next = nodes[i + 1];
        if (next === undefined) return;
        const p = at(n);
        const q = at(next);
        const y = p.t + 28;
        const z = q.t + 28;
        out.push({ look: /\b(ok|bad|now)\b/.test(next.className) ? 'on' : '', d: q.l > p.r ? `M${p.r} ${y}C${p.r + 48} ${y} ${q.l - 48} ${z} ${q.l} ${z}` : `M${p.r} ${y}h22V${q.t - 28}H${q.l - 26}V${z}H${q.l}` });
      });
      for (const v of values) {
        const line = nodes[v.from]?.querySelector<HTMLElement>(`[data-line="${v.line}"]`);
        const to = nodes[v.to];
        if (!line || to === undefined) continue;
        const p = at(line);
        const q = at(to);
        // Backwards, the line would run through the cards between; the value's name still says it.
        if (q.l <= p.r) continue;
        const y = p.t + p.h / 2;
        out.push({ look: 'kept', d: `M${p.r + 1} ${y}C${p.r + 52} ${y} ${q.l - 52} ${q.t + 46} ${q.l} ${q.t + 46}`, name: v.name, x: p.r + 4, y: y + 18 });
      }
      setWires(out);
    };
    draw();
    const watch = new ResizeObserver(draw);
    watch.observe(el);
    for (const n of el.children) watch.observe(n);
    return () => watch.disconnect();
  }, [cards, values]);
  const waiting = cards.flatMap((c) => [...c.acts, ...c.checks]).find((l) => l.step === null)?.line ?? -1;
  return (
    <div className="flow" ref={box} data-flow>
      <svg aria-hidden="true">
        {wires.map((w, i) => <path key={i} className={w.look} d={w.d} />)}
        {wires.map((w, i) => w.name !== undefined && <text key={i} x={w.x} y={w.y}>{w.name}</text>)}
      </svg>
      {cards.map((c, i) => {
        const look = cardLook(c, live, waiting);
        const answer = c.acts.find((l) => l.step?.response !== undefined)?.step;
        const shots = c.acts.filter((l) => l.step?.screenshot !== undefined);
        return (
          <article key={i} className={`no ${look}${[...c.acts, ...c.checks].some((l) => l.at === at && at !== -1) ? ' sel' : ''}`} data-card={look} title={edit === undefined ? undefined : 'Double-click to edit'} onDoubleClick={() => c.acts[0] !== undefined && edit?.(c.acts[0].line)}>
            {c.acts.length > 0 && <header>
              <span className="acts">{c.acts.map((l, j) => <span key={j}><Words source={l.source} /></span>)}</span>
              {answer?.response !== undefined && <span className={`code ${answer.response.status < 400 ? 'ok' : 'bad'}`}>{answer.response.status}</span>}
            </header>}
            {shots.map((l, j) => <img key={j} className="shot" alt="The page at this step" src={`data:image/png;base64,${l.step!.screenshot!.base64}`} />)}
            {c.checks.map((l, j) => {
              const how = lookOf(l, live && l.line === waiting);
              return (
                <button key={j} type="button" className={`ck ${how}${l.source.startsWith('capture') ? ' kept' : ''}`} data-line={l.line} disabled={l.step === null} onClick={() => pick(l.at)}>
                  <Mark look={how} line={l} />
                  <Words source={l.source} />
                </button>
              );
            })}
            {c.acts[0]?.step === null && look === 'wait' && <p className="ck">{live ? 'waiting' : 'fresh' in c.acts[0] && c.acts[0].fresh === true ? 'not run yet' : 'not reached'}</p>}
            <Inside steps={c.inside} />
            {!live && entry !== null && explains(entry, [...[...c.acts, ...c.checks].map((l) => l.step), ...c.inside]) && <Why entry={entry} />}
            {answer?.response !== undefined && (
              <details className="inside" open={look === 'bad'}>
                <summary>Answer</summary>
                <Body text={answer.response.bodyText} />
              </details>
            )}
          </article>
        );
      })}
    </div>
  );
}
