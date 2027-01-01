// The table a test runs with: each row is one run of it, and its cells are changed where they stand.

import { useEffect, useRef, type ReactNode } from 'react';
import { Menu, type Item } from './bits';
import { fromCell, toCell, type Table } from './edit';
import type { TestState } from './model';

/** A box that says what was typed once it is left, and not at every letter. */
function Cell({ value, label, className, spot, done, keys }: { readonly value: string; readonly label: string; readonly className?: string; readonly spot: string; readonly done: (v: string) => void; readonly keys?: (way: -1 | 1, enter: boolean) => void }): ReactNode {
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    box.current!.value = value;
  }, [value]);
  const leave = (): void => {
    if (box.current!.value !== value) done(box.current!.value);
  };
  return (
    <input
      ref={box}
      className={className}
      data-spot={spot}
      aria-label={label}
      defaultValue={value}
      size={Math.max(5, value.length + 1)}
      autoComplete="off"
      spellCheck={false}
      onBlur={leave}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          box.current!.value = value;
          box.current!.blur();
        } else if (keys !== undefined && (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
          e.preventDefault();
          leave();
          keys(e.key === 'ArrowUp' ? -1 : 1, e.key === 'Enter');
        } else if (e.key === 'Enter') box.current!.blur();
      }}
    />
  );
}

export interface TableCardProps {
  readonly table: Table;
  /** What each row last did, or null for one no run has had. */
  readonly rows: readonly (TestState | null)[];
  readonly row: number;
  readonly fixed: boolean;
  readonly unused: readonly string[];
  readonly show: (row: number) => void;
  readonly set: (t: Table) => void;
  readonly rename: (column: number, name: string) => void;
  readonly plain: () => void;
}

const SAID: Readonly<Record<string, string>> = { ok: 'passed', bad: 'failed', skip: 'skipped', run: 'running' };

export function TableCard({ table: t, rows, row, fixed, unused, show, set, rename, plain }: TableCardProps): ReactNode {
  const box = useRef<HTMLElement>(null);
  const next = useRef<string | null>(null);
  const to = (spot: string): void => {
    next.current = spot;
  };
  // After the change is drawn: the cell to go to may not have been there before it.
  useEffect(() => {
    if (next.current === null) return;
    const cell = box.current!.querySelector<HTMLInputElement>(`[data-spot="${next.current}"]`);
    next.current = null;
    cell?.focus();
    cell?.select();
  });
  const put = (rows: Table['rows']): void => set({ ...t, rows });
  const addRow = (column = 0): void => {
    to(`${t.rows.length},${column}`);
    put([...t.rows, t.rows.at(-1) ?? t.columns.map(() => '""')]);
  };
  const moved = (from: number, at: number): void => {
    const all = [...t.rows];
    all.splice(at, 0, ...all.splice(from, 1));
    put(all);
  };
  const ofRow = (i: number): readonly { readonly items: readonly Item[] }[] => [
    { items: [
      { label: 'Show this row', pick: () => show(i) },
      { label: 'Duplicate', pick: () => put([...t.rows.slice(0, i + 1), t.rows[i]!, ...t.rows.slice(i + 1)]) },
      ...(i > 0 ? [{ label: 'Move up', pick: () => moved(i, i - 1) }] : []),
      ...(i < t.rows.length - 1 ? [{ label: 'Move down', pick: () => moved(i, i + 1) }] : []),
    ] },
    { items: t.rows.length > 1 ? [{ label: 'Delete this row', bad: true, pick: () => put(t.rows.filter((_r, j) => j !== i)) }] : [] },
  ];
  const ofTable: readonly { readonly items: readonly Item[] }[] = [
    { items: [{ label: t.together ? 'Run the rows one after another' : 'Run the rows at the same time', pick: () => set({ ...t, together: !t.together }) }] },
    { items: [
      ...unused.filter(() => t.columns.length > 1).map((c) => ({ label: `Delete “${c}”, which nothing uses`, bad: true, pick: () => set({ ...t, columns: t.columns.filter((x) => x !== c), rows: t.rows.map((r) => r.filter((_v, k) => t.columns[k] !== c)) }) })),
      { label: 'Go back to one test, with this row’s values', bad: true, pick: plain },
    ] },
  ];
  return (
    <section ref={box} className="tb" data-table aria-label="The values this test runs with">
      <header>
        <b>Runs once for each row</b>
        {t.together && <small>all at the same time</small>}
        <span className="sp" />
        {!fixed && <Menu label="More for this table" className="mo" sign="⋯" groups={ofTable} />}
      </header>
      <div className="tw">
        <table>
          <thead>
            <tr>
              <th><span className="sr">Last result</span></th>
              {t.columns.map((c, k) => (
                <th key={k} scope="col">
                  {fixed ? c : <Cell value={c} spot={`h${k}`} label={`Name of value ${k + 1}`} done={(v) => {
                    const name = v.trim().replace(/\W+/g, '_');
                    if (name !== '' && !/^\d/.test(name) && !t.columns.includes(name)) rename(k, name);
                    else box.current!.querySelector<HTMLInputElement>(`[data-spot="h${k}"]`)!.value = c;
                  }} />}
                </th>
              ))}
              {!fixed && (
                <th>
                  <button type="button" className="lk" data-add-value onClick={() => {
                    let name = 'value';
                    for (let n = 2; t.columns.includes(name); n++) name = `value${n}`;
                    to(`h${t.columns.length}`);
                    set({ ...t, columns: [...t.columns, name], rows: t.rows.map((r) => [...r, '""']) });
                  }}>+ Value</button>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {t.rows.map((r, i) => (
              <tr key={i} className={i === row ? 'cur' : undefined}>
                <td>
                  <button type="button" className="rd" data-show-row={i} aria-current={i === row || undefined} aria-label={`Show row ${i + 1}, ${SAID[rows[i] ?? ''] ?? 'not run yet'}`} title="Show this row" onClick={() => show(i)}>
                    <i className={`dot ${rows[i] ?? ''}`} />
                  </button>
                </td>
                {t.columns.map((c, k) => (
                  <td key={k}>
                    {fixed ? fromCell(r[k] ?? '') : (
                      <Cell value={fromCell(r[k] ?? '""')} spot={`${i},${k}`} className={r[k]?.startsWith('"') === true ? undefined : 'n'} label={`${c}, row ${i + 1}`}
                        done={(v) => put(t.rows.map((x, j) => (j === i ? t.columns.map((_c, m) => (m === k ? toCell(v) : (x[m] ?? '""'))) : x)))}
                        keys={(way, enter) => {
                          const at = i + way;
                          if (at >= 0 && at < t.rows.length) {
                            const cell = box.current!.querySelector<HTMLInputElement>(`[data-spot="${at},${k}"]`);
                            cell?.focus();
                            cell?.select();
                          } else if (enter) box.current!.querySelector<HTMLButtonElement>('[data-add-row]')?.focus();
                        }}
                      />
                    )}
                  </td>
                ))}
                {!fixed && <td><Menu label={`More for row ${i + 1}`} className="mo" sign="⋯" groups={ofRow(i)} /></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!fixed && <button type="button" className="lk" data-add-row onClick={() => addRow()}>+ Add a row</button>}
    </section>
  );
}
