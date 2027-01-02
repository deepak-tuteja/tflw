// The test as it is written now, with what the last run said laid over the lines that are still the
// same. Pure.

import { lensesOfCrawl, lensesOfTest, parseSource } from '@tflw/lang';
import type { StepResult } from '../contract';
import { keyOf, kindOf, type Test, type Written } from './model';
import { declNamed, declsOf, holdsSteps, isCheck, type Decl, type Statement } from './edit';
import { cardsOf, type Card, type Line } from './steps';

const firstLine = (s: string): string => s.split('\n')[0]!.trim();

/** For each statement, the result it got, and whether it has changed since. Found by its words, in
 *  order first: a moved line keeps what it did, and a changed one does not. */
/** The same line, where a report hides a secret's value behind its name. */
const sameLine = (written: string, ran: string): boolean =>
  written === ran || (ran.includes('•••') && new RegExp(`^${ran.split(/•••(?:\([A-Z0-9_]+\))?/).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+?')}$`).test(written));

export function laidOver(body: readonly Statement[], results: readonly { readonly at: number; readonly step: StepResult }[]): readonly { readonly at: number; readonly step: StepResult | null; readonly fresh: boolean }[] {
  const n = body.length;
  const m = results.length;
  const same = (i: number, j: number): boolean => sameLine(firstLine(body[i]!.source), firstLine(results[j]!.step.source));
  const best = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) best[i]![j] = same(i, j) ? best[i + 1]![j + 1]! + 1 : Math.max(best[i + 1]![j]!, best[i]![j + 1]!);
  const got = new Array<number>(n).fill(-1);
  const used = new Set<number>();
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (same(i, j)) {
      got[i] = j;
      used.add(j);
      i += 1;
      j += 1;
    } else if (best[i + 1]![j]! >= best[i]![j + 1]!) i += 1;
    else j += 1;
  }
  for (let i = 0; i < n; i++) {
    if (got[i] !== -1) continue;
    const j = results.findIndex((_r, k) => !used.has(k) && same(i, k));
    if (j === -1) continue;
    got[i] = j;
    used.add(j);
  }
  return got.map((j) => (j === -1 ? { at: -1, step: null, fresh: true } : { ...results[j]!, fresh: false }));
}

export interface WrittenLine extends Line {
  /** Its place in the test's body, or -1 for a line that is not the test's own. */
  readonly st: number;
  /** Written or changed since the last run. */
  readonly fresh: boolean;
  readonly note: string;
}
export interface WrittenCard extends Card {
  readonly acts: readonly WrittenLine[];
  readonly checks: readonly WrittenLine[];
  /** The lines written under the card's step that are part of it. */
  readonly subs: readonly WrittenLine[];
}

const plain = (l: Line): WrittenLine => ({ ...l, st: -1, fresh: false, note: '' });

/** `decl` is the test in `text`, or the shared steps; `steps` is what its last run reported, sign-in and set-up included. */
export function writtenCards(text: string, decl: Decl, steps: readonly StepResult[], own: string): readonly WrittenCard[] {
  const mine = (s: StepResult): boolean => s.file === undefined || s.file.replace(/^\.\//, '') === own;
  const hooks = new Set(declsOf(text).filter((d) => /^(before|after)\b/.test(d.name) && d.kind === 'other').flatMap((d) => d.body.map((s) => firstLine(s.source))));
  // A shared step of this very file, at its own lines there.
  const shared = declsOf(text).filter((d) => d.kind === 'other' && d.from !== decl.from && !/^(before|after)\b/.test(d.name)).flatMap((d) => d.body);
  const ofShared = (s: StepResult): boolean => mine(s) && shared.some((l) => l.line === s.line && sameLine(firstLine(l.source), firstLine(s.source)));
  // One line can report more than once, and then the time it failed is the one to show.
  const lines = new Map<string, { at: number; step: StepResult }>();
  steps.forEach((step, at) => {
    if (!mine(step) || ofShared(step)) return;
    const key = `${step.line}`;
    if (!lines.has(key) || (!step.ok && lines.get(key)!.step.ok)) lines.set(key, { at, step });
  });
  const over = laidOver(decl.body, [...lines.values()].sort((a, b) => a.step.line - b.step.line || a.at - b.at));
  const taken = new Set(over.map((o) => o.at));
  const firstOwn = Math.min(...over.filter((o) => o.at !== -1).map((o) => o.at), steps.length);
  // What ran around the test and is written somewhere else: a sign-in, a set-up, a clean-up.
  const around = (part: readonly StepResult[], from: number): readonly WrittenCard[] => {
    // The steps the file runs around its tests have a page of their own, and are drawn here when one failed.
    const failed = part.some((s) => mine(s) && !s.ok);
    const kept = part.map((step, i) => ({ step, at: from + i })).filter(({ step, at }) => !taken.has(at) && (mine(step) ? hooks.has(firstLine(step.source)) : true));
    return cardsOf(kept.map((k) => k.step), own).map((c) => {
      const put = (l: Line): WrittenLine => plain({ ...l, at: l.at === -1 ? -1 : kept[l.at]!.at });
      return { ...c, acts: c.acts.map(put), checks: c.checks.map(put), subs: [] };
    }).filter((c) => failed || ![...c.acts, ...c.checks].some((l) => l.step !== null && mine(l.step)));
  };
  // The steps of a shared step end before the line that called it does.
  const insideOf = new Map<number, StepResult[]>();
  let waiting: StepResult[] = [];
  steps.forEach((step, at) => {
    if (at < firstOwn && !mine(step) && /(^|\/)tflw\.config$/.test(step.file ?? '')) return;
    if (!mine(step) || ofShared(step)) waiting.push(step);
    else {
      if (taken.has(at)) insideOf.set(at, waiting);
      waiting = [];
    }
  });
  const leading = around(steps.slice(0, firstOwn), 0).filter((c) => c.acts.length > 0 || c.inside.some((s) => /(^|\/)tflw\.config$/.test(s.file ?? '')));
  const lastOwn = Math.max(-1, ...taken);
  const cards: { acts: WrittenLine[]; checks: WrittenLine[]; subs: WrittenLine[]; inside: StepResult[]; under: boolean }[] = [];
  const cardAt = new Map<number, number>();
  decl.body.forEach((s, st) => {
    const line: WrittenLine = { ...over[st]!, source: s.source, line: s.line, note: s.note, st };
    const parent = decl.body[s.parent];
    const last = cards.at(-1);
    if (parent !== undefined && !holdsSteps(parent.source)) {
      // Part of the line above it: it has done what that line did.
      const card = cards[cardAt.get(s.parent)!]!;
      card.subs.push(line);
      cardAt.set(st, cardAt.get(s.parent)!);
      return;
    }
    if (last !== undefined && last.acts.length > 0 && isCheck(s.source) && last.under === (parent !== undefined)) last.checks.push(line);
    else cards.push({ acts: [line], checks: [], subs: [], inside: insideOf.get(line.at) ?? [], under: parent !== undefined });
    if (last !== undefined && cards.at(-1) === last && line.at !== -1) last.inside.push(...(insideOf.get(line.at) ?? []));
    cardAt.set(st, cards.length - 1);
  });
  if (waiting.length > 0 && lastOwn !== -1 && steps.some((s) => !s.ok && !mine(s))) cards.push({ acts: [], checks: [], subs: [], inside: waiting, under: false });
  return [...leading, ...cards, ...around(steps.slice(lastOwn + 1), lastOwn + 1).filter((c) => c.acts.length > 0)];
}

/** The tests that are written and not saved yet, which the project does not know. */
export function withNew(tests: readonly Test[], drafts: ReadonlyMap<string, { readonly was: string; readonly text: string }>): readonly Test[] {
  const out = [...tests];
  for (const [file, d] of drafts) {
    const then = declsOf(d.was);
    const now = declsOf(d.text);
    const known = new Set(then.filter((x) => x.kind !== 'other').map((x) => declNamed(now, then, x.name)));
    const added = now.filter((x) => x.kind !== 'other' && !known.has(x));
    if (added.length === 0) continue;
    const { program } = parseSource(d.text);
    for (const x of added) {
      const read = [...program.tests, ...(program.crawls ?? [])].find((t) => t.name.value === x.name);
      const lenses = read === undefined ? [] : read.type === 'TestDecl' ? lensesOfTest(read) : lensesOfCrawl(read);
      const written: Written = { file, name: x.name, line: x.from, tags: read !== undefined && 'tags' in read ? read.tags : [], lenses };
      out.push({ key: keyOf(file, x.name), file, name: x.name, written, kind: kindOf(lenses), state: 'none', entry: null, run: null, failures: 0 });
    }
  }
  return out.length === tests.length ? tests : out;
}
