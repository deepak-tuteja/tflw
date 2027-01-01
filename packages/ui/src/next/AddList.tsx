// The list of what can come next: type to narrow it, Enter takes the first.

import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Dialog } from './Dialog';
import { Coloured } from './bits';
import { mistakesIn } from './mistakes';
import type { Group } from './offers';

/** A whole line of tflw can be typed here too, once it is one. */
const isLine = (typed: string): boolean => /\s/.test(typed.trim()) && mistakesIn(`test "x"\n  ${typed.trim()}\n`).every((m) => !m.unreadable);

export function AddList({ groups, close, add }: { readonly groups: readonly Group[]; readonly close: () => void; readonly add: (source: string, whole: boolean) => void }): ReactNode {
  const [find, setFind] = useState('');
  const [on, setOn] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const q = find.trim().toLowerCase();
  const shown = useMemo(() => groups.map((g) => ({ ...g, offers: g.offers.filter((o) => `${o.name} ${o.what} ${g.title}`.toLowerCase().includes(q)) })).filter((g) => g.offers.length > 0), [groups, q]);
  const own = useMemo(() => isLine(find), [find]);
  const flat = [...(own ? [{ source: find.trim(), whole: true }] : []), ...shown.flatMap((g) => g.offers.map((o) => ({ source: o.source, whole: false })))];
  const take = (i: number): void => {
    const o = flat[i];
    if (o === undefined) return;
    close();
    add(o.source, o.whole);
  };
  let n = own ? 1 : 0;
  const row = (i: number, name: string, what: ReactNode): ReactNode => (
    <button key={i} type="button" id={`offer-${i}`} role="option" aria-selected={i === on} tabIndex={-1} onPointerMove={() => setOn(i)} onClick={() => take(i)}>
      <b>{name}</b>
      <span>{what}</span>
    </button>
  );
  return (
    <Dialog label="Add a step or check" className="palette" close={close}>
      <input
        autoFocus
        role="combobox"
        aria-expanded="true"
        aria-controls="offers"
        aria-activedescendant={flat.length > 0 ? `offer-${on}` : undefined}
        aria-label="What should happen next?"
        placeholder="What should happen next?"
        autoComplete="off"
        spellCheck={false}
        value={find}
        onChange={(e) => { setFind(e.target.value); setOn(0); }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            take(on);
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            const to = (on + (e.key === 'ArrowDown' ? 1 : -1) + flat.length) % Math.max(1, flat.length);
            setOn(to);
            list.current?.querySelector(`#offer-${to}`)?.scrollIntoView({ block: 'nearest' });
          }
        }}
      />
      <div ref={list} id="offers" role="listbox" aria-label="Steps and checks">
        {own && row(0, 'Add this line', <code><Coloured text={find.trim()} /></code>)}
        {shown.map((g) => (
          <div key={g.title} role="group" aria-label={g.title}>
            <h3 aria-hidden="true">{g.title}</h3>
            {g.offers.map((o) => row(n++, o.name, o.what))}
          </div>
        ))}
        {flat.length === 0 && <p className="mut">Nothing fits that. A whole line of tflw works here too.</p>}
      </div>
    </Dialog>
  );
}
