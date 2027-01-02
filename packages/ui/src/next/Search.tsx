// What the list beside a test shows while something is being looked for: names, files, tags, and the
// steps themselves.

import { useEffect, useState, type ReactNode } from 'react';
import { findInside, type Inside } from '../api';
import { chosen, type Choice, type Test } from './model';
import { num, plural } from './bits';
import { usesSaid } from './SharedParts';
import { titleOf, type Thing } from './shared';

const MOST = 40;
const at = (text: string, q: string): number => text.toLowerCase().indexOf(q);
const Marked = ({ text, q }: { readonly text: string; readonly q: string }): ReactNode => {
  const i = at(text, q);
  return i === -1 ? text : <>{text.slice(0, i)}<mark>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
};
/** So the match is in the part that fits. */
const clipped = (text: string, q: string): string => (at(text, q) > 12 ? `…${text.slice(at(text, q) - 7)}` : text);

/** The steps with `q` in them. The last answer stays until the next one is here. */
function useInside(q: string, stamp: unknown): readonly Inside[] {
  const [got, setGot] = useState<readonly Inside[]>([]);
  const ask = q.length > 1 && !q.startsWith('@');
  useEffect(() => {
    if (!ask) return setGot([]);
    let left = false;
    const timer = setTimeout(() => void findInside(q).then((r) => !left && setGot(r.found), () => undefined), 120);
    return () => {
      left = true;
      clearTimeout(timer);
    };
  }, [q, ask, stamp]);
  return got.filter((x) => at(x.text, q) !== -1);
}

function Part<T>({ name, all, children }: { readonly name: string; readonly all: readonly T[]; readonly children: (x: T) => ReactNode }): ReactNode {
  return all.length > 0 && (
    <section data-found={name}>
      <h3 className="h">{name}<small>{num(all.length)}</small></h3>
      {all.slice(0, MOST).map(children)}
      {all.length > MOST && <p className="mut none">and {num(all.length - MOST)} more. Type a little more to narrow it.</p>}
    </section>
  );
}

export interface SearchProps {
  readonly typed: string;
  /** The ones of the kind that is shown, and all of them. */
  readonly tests: readonly Test[];
  readonly all: readonly Test[];
  readonly things: readonly Thing[];
  readonly current: string | null;
  readonly busy: boolean;
  readonly open: (key: string) => void;
  readonly openAt: (key: string, line: number) => void;
  readonly openThing: (t: Thing) => void;
  readonly start: (c: Choice) => void;
}
export function Search({ typed, tests, all, things, current, busy, open, openAt, openThing, start }: SearchProps): ReactNode {
  const q = typed.trim().toLowerCase();
  const inside = useInside(q, all);
  const row = (t: Test, under: ReactNode, line?: number): ReactNode => (
    <button key={t.key} type="button" className={`r hit ${t.state}`} data-row={t.name} data-state={t.state} aria-current={(t.key === current && line === undefined) || undefined} title={t.name} onClick={() => (line === undefined ? open(t.key) : openAt(t.key, line))}>
      <i className={`dot ${t.state}`} />
      <span><Marked text={t.name} q={q} />{t.state === 'bad' && <span className="sr"> failed</span>}<small>{under}</small></span>
    </button>
  );
  const nothing = <p className="mut none" data-found-nothing>Nothing matches “{typed.trim()}”. It looks in names, files, tags and steps.</p>;
  if (q.startsWith('@')) {
    const tags = new Map<string, Test[]>();
    for (const t of tests) {
      for (const g of t.written.tags) {
        const tag = g.startsWith('@') ? g : `@${g}`;
        if (tag.toLowerCase().startsWith(q)) tags.set(tag, [...(tags.get(tag) ?? []), t]);
      }
    }
    if (tags.size === 0) return nothing;
    return [...tags].sort(([a], [b]) => (a < b ? -1 : 1)).map(([tag, mine]) => {
      const choice: Choice = { kind: 'tag', tag: mine[0]!.written.tags.find((g) => g === tag || `@${g}` === tag)! };
      const n = chosen(all, choice).length;
      return (
        <section key={tag} data-found={tag}>
          <h3 className="h tg"><b>{tag}</b>{!busy && <button type="button" className="lk" onClick={() => start(choice)}>Run {n === 1 ? 'it' : `these ${num(n)}`}</button>}</h3>
          {mine.slice(0, MOST).map((t) => row(t, t.file))}
          {mine.length > MOST && <p className="mut none">and {num(mine.length - MOST)} more.</p>}
        </section>
      );
    });
  }
  const named = tests.filter((t) => at(t.name, q) !== -1);
  const filed = tests.filter((t) => at(t.name, q) === -1 && at(t.file, q) !== -1);
  const rest = new Map<string, Test>();
  for (const t of tests) if (at(t.name, q) === -1 && at(t.file, q) === -1 && !rest.has(`${t.file}\u0000${t.written.name}`)) rest.set(`${t.file}\u0000${t.written.name}`, t);
  const within = inside.flatMap((x) => { const t = rest.get(`${x.file}\u0000${x.test}`); return t === undefined ? [] : [{ t, x }]; });
  const shared = things.filter((t) => at(titleOf(t), q) !== -1 || t.lines.some((l) => at(l, q) !== -1));
  if (named.length + filed.length + within.length + shared.length === 0) return nothing;
  return (
    <>
      <Part name="Tests" all={named}>{(t) => row(t, t.file)}</Part>
      <Part name="Files" all={filed}>{(t) => row(t, <Marked text={t.file} q={q} />)}</Part>
      <Part name="Inside tests" all={within}>{({ t, x }) => row(t, <code><Marked text={clipped(x.text, q)} q={q} /></code>, x.line)}</Part>
      <Part name="Shared steps and page parts" all={shared}>
        {(t) => (
          <button key={t.key} type="button" className="r hit" data-shared-row={t.id} aria-current={t.key === current || undefined} onClick={() => openThing(t)}>
            <span><Marked text={titleOf(t)} q={q} /><small>{at(titleOf(t), q) !== -1 ? usesSaid(t) : <code><Marked text={clipped(t.lines.find((l) => at(l, q) !== -1)!, q)} q={q} /></code>}</small></span>
          </button>
        )}
      </Part>
    </>
  );
}
