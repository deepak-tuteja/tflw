// One test as cards: a thing it did, and the checks on it. Pure.

import { parseSource, type Step } from '@tflw/lang';
import type { StepResult } from '../contract';

export interface Card {
  /** What was done; several when a browser test clicks and types before it checks anything. */
  readonly acts: readonly Line[];
  readonly checks: readonly Line[];
  /** The steps of a shared step this card called, which ran before the card's own line ended. */
  readonly inside: readonly StepResult[];
  /** A step written under another (`within`, `download`): set one in from it. */
  readonly under: boolean;
}

export interface Line {
  /** Its place among the test's steps, or `-1` for one that has not run. */
  readonly at: number;
  readonly source: string;
  readonly line: number;
  readonly step: StepResult | null;
}

const isCheck = (source: string): boolean => /^(expect|capture|check)\b/.test(source);

export const ofConfig = (s: StepResult): boolean => /(^|\/)tflw\.config$/.test(s.file ?? '');

/** `own` is the test's file: a step that names another came from a shared step there. */
export function cardsOf(steps: readonly StepResult[], own: string, rest: readonly { readonly source: string; readonly line: number }[] = []): readonly Card[] {
  const cards: { acts: Line[]; checks: Line[]; inside: StepResult[]; under: boolean }[] = [];
  let inside: StepResult[] = [];
  const add = (l: Line): void => {
    const last = cards.at(-1);
    if (last !== undefined && last.acts.length > 0 && isCheck(l.source)) last.checks.push(l);
    else {
      cards.push({ acts: [l], checks: [], inside, under: false });
      inside = [];
    }
  };
  steps.forEach((step, at) => {
    if (step.file !== undefined && step.file.replace(/^\.\//, '') !== own) {
      inside.push(step);
      return;
    }
    // A session signs in before the test's first step, and no line of the test calls it.
    const signIn = inside.filter(ofConfig);
    if (signIn.length > 0) {
      cards.push({ acts: [], checks: [], inside: signIn, under: false });
      inside = inside.filter((s) => !ofConfig(s));
    }
    if (/^(within|switch to new tab|download)\b/.test(step.source)) {
      // Reported when it ends, which is after the steps written under it. Read, it comes first.
      let first = cards.length;
      while (first > 0 && (cards[first - 1]!.acts[0]?.line ?? 0) > step.line) first -= 1;
      for (const c of cards.slice(first)) c.under = true;
      cards.splice(first, 0, { acts: [{ at, source: step.source, line: step.line, step }], checks: [], inside, under: false });
      inside = [];
    } else add({ at, source: step.source, line: step.line, step });
  });
  // A shared step that failed inside leaves its own steps behind with no line to hang them on.
  if (inside.length > 0) cards.push({ acts: [], checks: [], inside, under: false });
  for (const r of rest) add({ at: -1, source: r.source, line: r.line, step: null });
  return cards;
}

/** What is still to come: the written lines after the last one that ran. Empty when the file has
 *  changed since, because then the lines are not the ones that ran. */
export function restOf(text: string, written: { readonly line: number }, steps: readonly StepResult[], own: string): readonly { readonly source: string; readonly line: number }[] {
  const lines = text.split('\n');
  const mine = steps.filter((s) => s.file === undefined || s.file.replace(/^\.\//, '') === own);
  if (mine.some((s) => s.line > 0 && lines[s.line - 1]?.trim() !== s.source.split('\n')[0]!.trim())) return [];
  const body = bodyOf(text, written.line);
  const end = body.at(-1)?.span.end.line ?? 0;
  // Its own lines only: a hook in the same file ran too, and is written somewhere else.
  const last = Math.max(0, ...mine.filter((s) => s.line > written.line && s.line <= end).map((s) => s.line));
  return body.filter((b) => b.span.start.line > last).map((b) => ({ source: lines[b.span.start.line - 1]!.trim(), line: b.span.start.line }));
}

function bodyOf(text: string, line: number): readonly Step[] {
  const { program } = parseSource(text);
  return [...program.tests, ...(program.crawls ?? [])].find((t) => t.span.start.line === line)?.body ?? [];
}

/** The lines of one test, and the number of the first: its tags and the comment above it included. */
export function textOf(text: string, line: number): { readonly from: number; readonly to: number } {
  const lines = text.split('\n');
  let from = line;
  while (from > 1 && /^[@#]/.test(lines[from - 2]!)) from -= 1;
  // The name can be a few lines below where the test starts: its tags and its table come first.
  let to = Math.max(line, lines.findIndex((l, i) => i >= line - 1 && /^(test|crawl)\b/.test(l)) + 1);
  while (to < lines.length && (lines[to] === '' || /^\s/.test(lines[to]!))) to += 1;
  while (to > from && lines[to - 1]!.trim() === '') to -= 1;
  return { from, to };
}

/** The word a line starts with, and the rest of it: what a card sets in two colours. */
export function wordsOf(source: string): { readonly verb: string; readonly rest: string } {
  const one = source.split('\n')[0]!.replace(/ body \{.*$/, '').replace(/ body file .*$/, '');
  const api = /^(wait until )?api (\S+) (.*)$/.exec(one);
  if (api) return { verb: `${api[1] ?? ''}${api[2]}`, rest: api[3]! };
  // What a crawl asked for: its own words, with the address in full.
  const crawled = /^([A-Z]+) https?:\/\/[^/]+(\/.*)$/.exec(one);
  if (crawled) return { verb: crawled[1]!, rest: crawled[2]! };
  const check = /^(?:expect|capture|check) (.*)$/.exec(one);
  if (check) return { verb: '', rest: check[1]! };
  const cut = one.indexOf(' ');
  return cut === -1 ? { verb: one, rest: '' } : { verb: one.slice(0, cut), rest: one.slice(cut + 1) };
}

/** What a failed check wanted and what it got, when tflw's sentence has that shape. */
export function gapOf(detail: string | undefined): { readonly what: string; readonly want: string; readonly got: string } | null {
  const m = /^(?:action "[^"]*" failed: )*expected ([\s\S]+?) to ([\s\S]+?), but got ([\s\S]+)$/.exec(detail ?? '');
  if (m === null) return null;
  const got = m[3]!.split('\n')[0]!;
  return got.length > 80 ? null : { what: m[1]!, want: m[2]!.replace(/^equal /, ''), got };
}

/** The step whose answer a reader of step `at` wants: its own, or the nearest before it. */
export function answerFor(steps: readonly StepResult[], at: number): StepResult | null {
  for (let i = Math.min(at, steps.length - 1); i >= 0; i--) if (steps[i]!.response !== undefined) return steps[i]!;
  return steps.find((s) => s.response !== undefined) ?? null;
}

export function shotFor(steps: readonly StepResult[], at: number): string | null {
  for (let i = Math.min(at, steps.length - 1); i >= 0; i--) if (steps[i]!.screenshot !== undefined) return steps[i]!.screenshot!.base64;
  return steps.find((s) => s.screenshot !== undefined)?.screenshot?.base64 ?? null;
}
