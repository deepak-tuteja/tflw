// The small things every screen uses.

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { highlightFragment, highlightLines, type Piece } from '../highlight';

export const plural = (n: number, one: string, many = `${one}s`): string => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;
export const num = (n: number): string => n.toLocaleString('en');

export function took(ms: number): string {
  if (ms >= 60_000) return `${Math.floor(ms / 60_000)} min ${Math.round((ms % 60_000) / 1000)} s`;
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)} s`;
  return ms < 1 ? '<1 ms' : `${Math.round(ms)} ms`;
}

/** `tests/gifts.tflw` as a heading: without its ending, and without a folder every file shares. */
export const fileName = (path: string): string => path.split('/').at(-1)!.replace(/\.tflw$/, '');

const Pieces = ({ pieces }: { readonly pieces: readonly Piece[] }): ReactNode => pieces.map((p, i) => (p.role === null ? p.text : <span key={i} className={`c-${p.role}`}>{p.text}</span>));

export const Coloured = ({ text }: { readonly text: string }): ReactNode => <Pieces pieces={highlightFragment(text)} />;

export function Source({ text, from, to, bad }: { readonly text: string; readonly from: number; readonly to: number; readonly bad: number | null }): ReactNode {
  return (
    <ol className="src" start={from}>
      {highlightLines(text).slice(from - 1, to).map((pieces, i) => (
        <li key={i} className={from + i === bad ? 'bad' : undefined} data-line={from + i}>
          <Pieces pieces={pieces} />
        </li>
      ))}
    </ol>
  );
}

export interface Item {
  readonly label: string;
  readonly count: number;
  readonly pick: () => void;
}

/** A button and its list. Arrow keys move, Escape closes, and the button gets the focus back. */
export function Menu({ label, className, sign, groups }: { readonly label: string; readonly className: string; readonly sign: ReactNode; readonly groups: readonly { readonly title?: string; readonly items: readonly Item[] }[] }): ReactNode {
  const [open, setOpen] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    list.current?.querySelector('button')?.focus();
    const away = (e: PointerEvent): void => {
      if (!list.current?.contains(e.target as Node) && !button.current?.contains(e.target as Node)) setOpen(false);
    };
    addEventListener('pointerdown', away);
    return () => removeEventListener('pointerdown', away);
  }, [open]);
  const shut = (): void => {
    setOpen(false);
    button.current?.focus();
  };
  return (
    <span className="menu">
      <button ref={button} type="button" className={className} aria-label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {sign}
      </button>
      {open && (
        <div
          ref={list}
          id={id}
          role="menu"
          aria-label={label}
          className="pop"
          onKeyDown={(e) => {
            const all = [...list.current!.querySelectorAll('button')];
            const i = all.indexOf(document.activeElement as HTMLButtonElement);
            const to = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : null;
            if (e.key === 'Escape' || e.key === 'Tab') {
              e.stopPropagation();
              shut();
            } else if (to !== null) {
              e.preventDefault();
              all[(to + all.length) % all.length]!.focus();
            }
          }}
        >
          {groups.filter((g) => g.items.length > 0).map((g, i) => (
            <div key={i} role="group" aria-label={g.title}>
              {g.title !== undefined && <h3>{g.title}</h3>}
              {g.items.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    shut();
                    item.pick();
                  }}
                >
                  {item.label} <small>{num(item.count)}</small>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </span>
  );
}
