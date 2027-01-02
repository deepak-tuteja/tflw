// The small things every screen uses.

import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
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

/** `{price}` outside a string comes as three pieces, and is one thing to a reader. */
const joined = (pieces: readonly Piece[]): readonly Piece[] => {
  const out: Piece[] = [];
  for (let i = 0; i < pieces.length; i++) {
    if (pieces[i]!.text === '{' && pieces[i + 2]?.text === '}' && /^\w+$/.test(pieces[i + 1]!.text)) {
      out.push({ text: `{${pieces[i + 1]!.text}}`, role: 'var' });
      i += 2;
    } else out.push(pieces[i]!);
  }
  return out;
};
const Pieces = ({ pieces }: { readonly pieces: readonly Piece[] }): ReactNode => joined(pieces).map((p, i) => (/^\{\w+\}$/.test(p.text) ? <Use key={i} name={p.text} /> : p.role === null ? p.text : <span key={i} className={`c-${p.role}`}>{p.text}</span>));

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
  readonly count?: number;
  /** It takes something away. */
  readonly bad?: boolean;
  readonly pick: () => void;
}

/** The values a test's open row gives the names in its steps. */
export const RowValues = createContext<ReadonlyMap<string, string> | null>(null);
export const Use = ({ name }: { readonly name: string }): ReactNode => {
  const value = useContext(RowValues)?.get(name.slice(1, -1));
  return value === undefined ? <span className="c-var">{name}</span> : <var>{name.slice(1, -1)}<i> = {value}</i></var>;
};

/** A button and its list. Arrow keys move, Escape closes, and the button gets the focus back. */
export function Menu({ label, className, sign, groups }: { readonly label: string; readonly className: string; readonly sign: ReactNode; readonly groups: readonly { readonly title?: string; readonly items: readonly Item[] }[] }): ReactNode {
  const [open, setOpen] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const [place, setPlace] = useState({ left: 0, top: 0 });
  // Beside its button and inside the window, whatever box the button is in.
  useLayoutEffect(() => {
    if (!open) return;
    const b = button.current!.getBoundingClientRect();
    const p = list.current!;
    setPlace({ left: Math.max(8, Math.min(innerWidth - p.offsetWidth - 8, b.right - p.offsetWidth)), top: Math.max(8, Math.min(innerHeight - p.offsetHeight - 8, b.bottom + 6)) });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    list.current?.querySelector('button')?.focus();
    const away = (e: PointerEvent): void => {
      if (!list.current?.contains(e.target as Node) && !button.current?.contains(e.target as Node)) setOpen(false);
    };
    const gone = (e: Event): void => {
      if (!(e.target instanceof Node) || !list.current?.contains(e.target)) setOpen(false);
    };
    addEventListener('pointerdown', away);
    addEventListener('scroll', gone, true);
    addEventListener('resize', gone);
    return () => {
      removeEventListener('pointerdown', away);
      removeEventListener('scroll', gone, true);
      removeEventListener('resize', gone);
    };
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
      {open && createPortal(
        <div
          ref={list}
          style={place}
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
                  className={item.bad === true ? 'no' : undefined}
                  role="menuitem"
                  onClick={() => {
                    shut();
                    item.pick();
                  }}
                >
                  {item.label}{item.count !== undefined && <> <small>{num(item.count)}</small></>}
                </button>
              ))}
            </div>
          ))}
        </div>,
        document.body,
      )}
    </span>
  );
}
