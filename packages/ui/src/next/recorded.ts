// What a browser window says, read: the steps it wrote down, the things that were pressed in it, and
// why it would not open. And where the recorded steps are, while the text around them changes. Pure.

import { parseConfigSource, requiredEnvByEnv, topLevelRequiredEnv } from '@tflw/lang';
import { filled, holdsSteps, type Decl, type Statement, type Table } from './edit';
import { mistakesIn } from './mistakes';

/** Where the recorded steps are: the line of each, and the line the next one goes under. */
export interface Marks {
  readonly text: string;
  readonly lines: readonly number[];
  /** 0 is the top of the test. */
  readonly under: number;
}

/** The marks after the text changed some other way: what was typed above moves them, what was taken
 *  out takes its own with it. */
export function carry(m: Marks, text: string): Marks {
  if (text === m.text) return m;
  const was = m.text.split('\n');
  const now = text.split('\n');
  let top = 0;
  while (top < was.length && top < now.length && was[top] === now[top]) top += 1;
  let low = 0;
  while (low < was.length - top && low < now.length - top && was[was.length - 1 - low] === now[now.length - 1 - low]) low += 1;
  const by = now.length - was.length;
  const to = (line: number): number | null => (line <= top || (by === 0 && line <= was.length - low) ? line : line > was.length - low ? line + by : null);
  return { text, lines: m.lines.flatMap((l) => to(l) ?? []), under: m.under === 0 ? 0 : (to(m.under) ?? top) };
}

/** The statement the next step goes after, or -1 for the top of the test. */
export function placeOf(m: Marks, d: Decl): number {
  if (m.under === 0) return -1;
  const exact = d.body.findIndex((s) => s.line === m.under);
  if (exact !== -1) return exact;
  let last = -1;
  d.body.forEach((s, i) => {
    if (s.parent === -1 && s.line <= m.under) last = i;
  });
  return last;
}

/** The statements that were recorded, and everything written under them. */
export function recordedIn(m: Marks, d: Decl): readonly { readonly st: number; readonly from: number; readonly to: number }[] {
  return d.body.flatMap((s, st) => (m.lines.includes(s.line) ? [{ st, from: s.line, to: s.to }] : []));
}

/** Only these lines go: a check that stood below a recorded step was not recorded with it. */
export function without(text: string, ranges: readonly { readonly from: number; readonly to: number }[]): string {
  return text.split('\n').filter((_l, i) => !ranges.some((r) => i + 1 >= r.from && i + 1 <= r.to)).join('\n');
}

const reads = (source: string): boolean => mistakesIn(`test "x"\n${source.split('\n').map((l) => `  ${l}`).join('\n')}\n`).every((m) => !m.unreadable);

/** Lines into steps. A line that only holds others waits for the first of them. */
export class Lines {
  #open: string[] = [];
  constructor(private readonly step: (source: string) => void, private readonly missed: (said: string) => void = () => undefined) {}
  take(line: string): void {
    if (/^\s/.test(line) && this.#open.length > 0) this.#open.push(line);
    else {
      this.end();
      this.#open = [line];
    }
    const source = this.#open.join('\n');
    const waits = holdsSteps(this.#open.at(-1)!.trim());
    if (source.trim() === '' || waits || !reads(source)) return;
    this.#open = [];
    this.step(source);
  }
  /** Nothing more belongs to what is waiting, and it never became a step. */
  end(): void {
    const rest = this.#open.join('\n').trim();
    this.#open = [];
    if (rest !== '') this.missed(rest);
  }
}

export interface Place {
  readonly kind: string;
  /** Inside its quotes, as it is written there. */
  readonly name: string;
}
const PLACE = /\b(button|text|field|list|css|xpath) "((?:\\.|[^"\\])*)"/;
/** What was pressed while picking, or null for a line that says something else. */
export function placeIn(line: string): Place | null {
  const m = new RegExp(`^${PLACE.source}$`).exec(line.trim());
  return m !== null && reads(`click ${line.trim()}`) ? { kind: m[1]!, name: m[2]! } : null;
}
export const placeOfStep = (source: string): Place | null => {
  const m = PLACE.exec(source);
  return m === null ? null : { kind: m[1]!, name: m[2]! };
};
export const swapPlace = (source: string, to: Place): string => source.replace(PLACE, () => `${to.kind} "${to.name}"`);
/** It is found by where it stands on the page, and not by a name or an id somebody gave it. */
export const byPlace = (p: Place): boolean => p.kind === 'xpath' || (p.kind === 'css' && !/^(#[\w-]+|\[data-test[\w-]*=[^\]]+\])$/.test(p.name.replace(/\\/g, '')));

/** The secret a step types, by name. */
export const secretIn = (source: string): string | null => /^fill .* with env\((\w+)\)$/.exec(source)?.[1] ?? null;
export const withSecret = (source: string, name: string): string => source.replace(/ with env\(\w+\)$/, () => ` with env(${name})`);

/** The names of the secrets a project has said it needs. */
export function secretsOf(config: string): readonly string[] {
  try {
    const { config: c } = parseConfigSource(config);
    return [...new Set([...topLevelRequiredEnv(c), ...Object.values(requiredEnvByEnv(c)).flat()])];
  } catch {
    return [];
  }
}
/** `tflw.config` with these names among the ones it needs. Only the names: a value goes in `.env`. */
export function needing(config: string, names: readonly string[]): string {
  const more = names.filter((n) => !secretsOf(config).includes(n));
  if (more.length === 0) return config;
  const has = /^require env [\w, \t]*\w/m.exec(config);
  if (has !== null) return `${config.slice(0, has.index + has[0].length)}, ${more.join(', ')}${config.slice(has.index + has[0].length)}`;
  const lines = config.split('\n');
  let at = lines.findIndex((l) => /^(env|defaults|session)\b/.test(l));
  if (at === -1) at = lines.length;
  while (at > 0 && lines[at - 1]!.startsWith('#')) at -= 1;
  lines.splice(at, 0, `require env ${more.join(', ')}`, '');
  return lines.join('\n');
}

/** The page a step is done on: the nearest `open` above it, or the first one there is. */
export function pageAt(d: Decl, before: number, table: Table | null, row: number): { readonly path: string; readonly above: boolean } {
  const opens = (s: Statement): string | null => /^open "((?:\\.|[^"\\])*)"/.exec(table === null ? s.source : filled(s.source, table, row))?.[1] ?? null;
  for (let i = Math.min(before, d.body.length) - 1; i >= 0; i--) {
    const path = opens(d.body[i]!);
    if (path !== null) return { path, above: true };
  }
  return { path: d.body.map(opens).find((p) => p !== null) ?? '/', above: false };
}

export type Cannot = { readonly why: 'browser' | 'playwright' | 'address' | 'down' } | { readonly why: 'other'; readonly said: string };
/** Why a window would not open, from what the command said about it. */
export function cannotOpen(said: string): Cannot | null {
  if (/Executable doesn't exist/.test(said)) return { why: 'browser' };
  if (/`playwright` isn't installed|Cannot find (package|module) 'playwright'/.test(said)) return { why: 'playwright' };
  if (/declares? no `web`|declares a `web` base/.test(said)) return { why: 'address' };
  if (/net::ERR_|NS_ERROR_|Could not connect|page\.goto: Timeout/.test(said)) return { why: 'down' };
  const error = /^error: (.*)$/m.exec(said)?.[1];
  return error === undefined ? null : { why: 'other', said: error };
}

export interface Missing extends Place {
  /** The nearest thing on the page that only one thing is called. */
  readonly closest: Place | null;
}
/** A step that failed because what it names was not on the page. */
export function missingIn(detail: string | undefined): Missing | null {
  const m = new RegExp(`^no element found for \`?${PLACE.source}`).exec(detail ?? '');
  if (m === null) return null;
  const near = (detail!.split('nearest matches on the page:')[1] ?? '').split('\n').map((l) => /^\s*- (.*)$/.exec(l)?.[1]).filter((l) => l !== undefined && !/ elements render this same locator/.test(l));
  const closest = near.map((l) => placeIn(l!.replace(/`/g, ''))).find((p) => p !== null) ?? null;
  return { kind: m[1]!, name: m[2]!, closest };
}
