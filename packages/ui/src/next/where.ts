// What the page shows, as its address: every screen can be linked to, and Back works.

import { useCallback, useSyncExternalStore } from 'react';

export type View = 'steps' | 'flow' | 'source';
export type Where = { readonly at: 'wall' } | { readonly at: 'test'; readonly file: string; readonly name: string; readonly view: View };

const VIEWS: readonly string[] = ['steps', 'flow', 'source'];

export function readHash(hash: string): Where {
  const m = /^#\/test\/([^/]+)\/([^/]+)(?:\/([a-z]+))?$/.exec(hash);
  if (m === null) return { at: 'wall' };
  try {
    return { at: 'test', file: decodeURIComponent(m[1]!), name: decodeURIComponent(m[2]!), view: VIEWS.includes(m[3] ?? '') ? (m[3] as View) : 'steps' };
  } catch {
    return { at: 'wall' };
  }
}

export function hashOf(w: Where): string {
  return w.at === 'wall' ? '#/' : `#/test/${encodeURIComponent(w.file)}/${encodeURIComponent(w.name)}${w.view === 'steps' ? '' : `/${w.view}`}`;
}

const listen = (fn: () => void): (() => void) => {
  addEventListener('hashchange', fn);
  return () => removeEventListener('hashchange', fn);
};

export function useWhere(): readonly [Where, (to: Where) => void] {
  const hash = useSyncExternalStore(listen, () => location.hash);
  const go = useCallback((to: Where) => {
    location.hash = hashOf(to);
  }, []);
  return [readHash(hash), go];
}
