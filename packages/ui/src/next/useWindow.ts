// One real browser window, opened to record in or to pick from. There is never more than one.

import { useCallback, useEffect, useRef, useState } from 'react';
import { pickLocators, recordActions, tellSession } from '../api';
import { cannotOpen, type Cannot } from './recorded';

export interface Window {
  readonly kind: 'record' | 'pick';
  readonly path: string;
  /** Nothing can be done in it yet. */
  readonly opening: boolean;
  /** The next press is a check. */
  readonly checking: boolean;
}
export interface Hears {
  readonly line: (text: string) => void;
  /** Something was done that could not be written down. */
  readonly missed?: (said: string) => void;
  /** It closed, by itself or not; or it never opened, and this is why. */
  readonly end: (cannot: Cannot | null) => void;
}
export interface Windows {
  readonly now: Window | null;
  readonly open: (kind: Window['kind'], path: string, hears: Hears) => void;
  readonly check: (on: boolean) => void;
  /** Resolves when the last of what was done in it has been told. */
  readonly stop: () => Promise<void>;
}

/** Long enough for the last typed words to arrive, short enough for a window that hangs. */
const LAST_MS = 3000;

export function useWindow(): Windows {
  const [now, setNow] = useState<Window | null>(null);
  const session = useRef<{ id: string | null; close: () => void; over: Promise<void> } | null>(null);

  const stop = useCallback(async (): Promise<void> => {
    const s = session.current;
    if (s === null) return;
    if (s.id === null || !(await tellSession(s.id, 'stop').catch(() => false))) s.close();
    const late = setTimeout(s.close, LAST_MS);
    await s.over;
    clearTimeout(late);
  }, []);

  const open = useCallback((kind: Window['kind'], path: string, hears: Hears): void => {
    session.current?.close();
    let said = '';
    let ready = false;
    let heard = false;
    let over = (): void => undefined;
    const mine = { id: null as string | null, close: (): void => undefined, over: new Promise<void>((done) => (over = done)) };
    session.current = mine;
    setNow({ kind, path, opening: true, checking: false });
    const opened = (): void => {
      if (ready) return;
      ready = true;
      setNow((w) => (w === null ? w : { ...w, opening: false }));
    };
    let ended = false;
    mine.close = (kind === 'record' ? recordActions : pickLocators)(path, {
      session: (id) => (mine.id = id),
      line: (text) => {
        if (/^ready\b/.test(text)) return opened();
        // What was pressed for a check was pressed: the window goes back to acting by itself.
        if (/^expect /.test(text.trim())) setNow((w) => (w === null ? w : { ...w, checking: false }));
        heard = true;
        hears.line(text);
      },
      problem: (text) => {
        said += text;
        for (const m of text.matchAll(/^skipped one \w+: (.*)$/gm)) hears.missed?.(m[1]!);
        if (/^ready\b/m.test(said)) opened();
      },
      end: () => {
        if (ended) return;
        ended = true;
        if (session.current === mine) {
          session.current = null;
          setNow(null);
        }
        hears.end(ready || (heard && kind === 'pick') ? null : cannotOpen(said));
        over();
      },
    });
  }, []);

  const check = useCallback((on: boolean): void => {
    const id = session.current?.id;
    if (id === undefined || id === null) return;
    void tellSession(id, on ? 'check' : 'act').then((ok) => ok && setNow((w) => (w === null ? w : { ...w, checking: on })), () => undefined);
  }, []);

  // Nobody is left to look after it.
  useEffect(() => () => void stop(), [stop]);
  return { now, open, check, stop };
}
