// What the page shows, as its address: every screen can be linked to, and Back works.

import { useCallback, useSyncExternalStore } from 'react';

export type View = 'steps' | 'flow' | 'source';
/** `run` is the kept run being looked at; without one the page shows now. */
export type Where =
  | { readonly at: 'wall'; readonly run?: string }
  | { readonly at: 'test'; readonly file: string; readonly name: string; readonly view: View; readonly run?: string }
  /** Shared steps, or the steps a file runs around its tests. */
  | { readonly at: 'shared'; readonly file: string; readonly name: string; readonly view: View }
  | { readonly at: 'security' };

const VIEWS: readonly string[] = ['steps', 'flow', 'source'];
const viewOf = (said: string | undefined): View => (VIEWS.includes(said ?? '') ? (said as View) : 'steps');

export function readHash(hash: string): Where {
  if (hash === '#/security') return { at: 'security' };
  const shared = /^#\/shared\/([^/]+)\/([^/]+)(?:\/([a-z]+))?$/.exec(hash);
  if (shared !== null) {
    try {
      return { at: 'shared', file: decodeURIComponent(shared[1]!), name: decodeURIComponent(shared[2]!), view: viewOf(shared[3]) };
    } catch {
      return { at: 'wall' };
    }
  }
  const old = /^#\/run\/([^/]+)(\/.*)?$/.exec(hash);
  const run = old === null ? {} : { run: old[1]! };
  const m = /^\/test\/([^/]+)\/([^/]+)(?:\/([a-z]+))?$/.exec(old === null ? hash.slice(1) : (old[2] ?? ''));
  if (m === null) return { at: 'wall', ...run };
  try {
    return { at: 'test', file: decodeURIComponent(m[1]!), name: decodeURIComponent(m[2]!), view: viewOf(m[3]), ...run };
  } catch {
    return { at: 'wall' };
  }
}

export function hashOf(w: Where): string {
  if (w.at === 'security') return '#/security';
  const at = (kind: string, file: string, name: string, view: View): string => `/${kind}/${encodeURIComponent(file)}/${encodeURIComponent(name)}${view === 'steps' ? '' : `/${view}`}`;
  if (w.at === 'shared') return `#${at('shared', w.file, w.name, w.view)}`;
  const run = w.run === undefined ? '#' : `#/run/${w.run}`;
  return w.at === 'wall' ? `${run}/` : `${run}${at('test', w.file, w.name, w.view)}`;
}

const listen = (fn: () => void): (() => void) => {
  addEventListener('hashchange', fn);
  return () => removeEventListener('hashchange', fn);
};

/** `instead` takes the place of the address before, for a test that is called something else now. */
export function useWhere(): readonly [Where, (to: Where, instead?: boolean) => void] {
  const hash = useSyncExternalStore(listen, () => location.hash);
  const go = useCallback((to: Where, instead = false) => {
    if (instead) location.replace(hashOf(to));
    else location.hash = hashOf(to);
  }, []);
  return [readHash(hash), go];
}
