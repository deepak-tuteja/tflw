// Accepting a weakness, and taking that back: the two edits the page makes to the list of them.
//
// Edits to the text and never a fresh copy of it: the list is a file its authors read in a review.

import { getBaselineForEnv, getConfig, putBaseline, putConfig } from '../api';
import { EMPTY_BASELINE, stageFingerprint } from '../baseline';
import type { Weakness } from './weakness';

/** The list without one entry. The text as it was when the entry is not there. */
export function without(text: string, fingerprint: string): string {
  const at = text.indexOf(`"${fingerprint}"`);
  if (at === -1) return text;
  const from = text.lastIndexOf('{', at);
  // An entry holds texts only, so the first brace outside one closes it.
  let to = at;
  for (let quoted = false; to < text.length; to++) {
    const c = text[to];
    if (c === '\\') to++;
    else if (c === '"') quoted = !quoted;
    else if (c === '}' && !quoted) break;
  }
  let head = text.slice(0, from).trimEnd();
  let tail = text.slice(to + 1);
  if (/^\s*,/.test(tail)) tail = tail.replace(/^\s*,/, '');
  else if (head.endsWith(',')) head = head.slice(0, -1);
  return head.endsWith('[') && /^\s*\]/.test(tail) ? `${head}${tail.trimStart()}` : `${head}${tail}`;
}

/** A project that has no list yet gets one, for every place it runs against. */
export const NEW_LIST = 'accepted.json';
export function withList(config: string): string {
  const line = `  baseline "${NEW_LIST}"`;
  const at = /^defaults[ \t]*(#.*)?$/m.exec(config);
  if (at !== null) return `${config.slice(0, at.index + at[0].length)}\n${line}${config.slice(at.index + at[0].length)}`;
  const env = /^env\b/m.exec(config);
  // Above the notes that belong to the first `env`.
  let place = env === null ? config.length : env.index;
  for (let before = config.slice(0, place).split('\n').at(-2); env !== null && before?.startsWith('#'); before = config.slice(0, place).split('\n').at(-2)) place -= before.length + 1;
  const head = config.slice(0, place);
  return `${head}${head === '' || head.endsWith('\n') ? '' : '\n'}defaults\n${line}\n\n${config.slice(place)}`;
}

export type Accepted = { readonly ok: true; readonly path: string } | { readonly ok: false; readonly error: string; readonly noList?: true };

const said = (e: unknown): string => (e instanceof Error ? e.message : String(e));

export async function setAccepted(w: Weakness, env: string, on: boolean, start: boolean): Promise<Accepted> {
  if (w.fingerprint === null) return { ok: false, error: 'tflw has nothing to know this one by, so it cannot be accepted.' };
  let list;
  try {
    list = await getBaselineForEnv(env);
  } catch (e) {
    if (!/no `baseline` is declared/.test(said(e))) return { ok: false, error: said(e) };
    if (!start) return { ok: false, noList: true, error: '' };
    const config = await getConfig();
    const put = await putConfig(withList(config.text), config.etag);
    if (!put.ok) return { ok: false, error: put.error };
    list = await getBaselineForEnv(env);
  }
  const text = list.text ?? EMPTY_BASELINE;
  const next = on ? stageFingerprint(text, { fingerprint: w.fingerprint, rule: w.rule, endpoint: w.endpoint }).text : without(text, w.fingerprint);
  // A list named in the settings and not on disk stops every run, so it is written even when empty.
  if (next === text && list.text !== null) return text.includes(`"${w.fingerprint}"`) === on ? { ok: true, path: list.path } : { ok: false, error: `${list.path} could not be changed here. Open it in an editor.` };
  const put = await putBaseline(list.declaredIn, next, list.etag);
  return put.ok ? { ok: true, path: list.path } : { ok: false, error: put.error };
}
