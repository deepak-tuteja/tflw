// `tflw refactor rename` (`M282`): an `action` or an `element` under a new name, in the file that
// declares it and in every file that uses it.
//
// Pure, like `planReuseApply`: the project goes in as parsed entries and every file's new text comes
// out, so the command and `tflw ui` write the same bytes. A use is found in the syntax tree, never in
// the text, so the same words in a comment, a test's name or a string stay as they are; and it is
// resolved the way a run resolves it (the file's own declarations, then each file it imports), so two
// files that each declare `log in` are two names and only the one that was meant changes.

import { callExprs, elementRefs } from './elements.js';
import { collectSymbols, callNameSpan } from './symbols.js';
import { lex } from './lexer.js';
import { parse } from './parser.js';
import { dirnamePosix, joinPosix, type SuiteEntry } from './reuse.js';
import type { Program } from './ast.js';
import type { Span } from './token.js';

export interface RenameSite {
  readonly path: string;
  readonly line: number;
}

export interface RenamePlan {
  readonly kind: 'action' | 'element';
  readonly from: string;
  readonly to: string;
  /** The file that declares it. */
  readonly declaredIn: string;
  /** Every place that uses it, the declaration left out. */
  readonly uses: readonly RenameSite[];
  /** Every file that changes, path to its whole new text. */
  readonly files: ReadonlyMap<string, string>;
}

export type RenameResult =
  | { readonly ok: true; readonly plan: RenamePlan }
  /** Nothing has that name. `near` is every name there is. */
  | { readonly ok: false; readonly reason: 'unknown'; readonly near: readonly string[] }
  /** More than one file declares it, and none was named. */
  | { readonly ok: false; readonly reason: 'several'; readonly declaredIn: readonly string[] }
  /** The new name cannot be written, or cannot be called. */
  | { readonly ok: false; readonly reason: 'not-a-name' }
  | { readonly ok: false; readonly reason: 'same' }
  /** A file that declares or uses it already has something by the new name. */
  | { readonly ok: false; readonly reason: 'taken'; readonly file: string };

type Kind = RenamePlan['kind'];

const namesIn = (p: Program, kind: Kind): readonly string[] => (kind === 'action' ? p.actions.map((a) => a.name) : (p.elements ?? []).map((e) => e.name));
const declares = (p: Program, name: string): boolean => namesIn(p, 'action').includes(name) || namesIn(p, 'element').includes(name);

/** Can this be declared, and then used where a step can stand? Asked of the parser, so a name that
 *  starts with a word of the language, or reads as two things, is refused before it is written. */
export function usable(kind: Kind, name: string): boolean {
  if (name !== name.trim() || /\s{2}|\n/.test(name)) return false;
  const text = kind === 'action' ? `action ${name}()\n  log "x"\n\ntest "t"\n  ${name}()\n  let x = ${name}()\n` : `element ${name} = css "x"\n\ntest "t"\n  click ${name}\n`;
  const { tokens, diagnostics: unlexed } = lex(text);
  const { program, diagnostics } = parse(tokens);
  if (unlexed.length > 0 || diagnostics.length > 0 || namesIn(program, kind)[0] !== name) return false;
  return kind === 'action' ? callExprs(program.tests).filter((c) => c.name === name).length === 2 : elementRefs(program.tests)[0]?.value.value === name;
}

/**
 * Plan the rename of `from` to `to` over `entries`. `file` says which declaration is meant when
 * several files declare the name.
 */
export function planRename(entries: readonly SuiteEntry[], from: string, to: string, file?: string): RenameResult {
  const byPath = new Map(entries.map((e) => [e.path, e]));
  const all = entries.filter((e) => declares(e.program, from));
  const here = file === undefined ? all : all.filter((e) => e.path === file);
  if (here.length === 0) {
    return { ok: false, reason: 'unknown', near: [...new Set(entries.flatMap((e) => [...namesIn(e.program, 'action'), ...namesIn(e.program, 'element')]))].sort() };
  }
  if (here.length > 1) return { ok: false, reason: 'several', declaredIn: here.map((e) => e.path).sort() };
  const home = here[0]!;
  const kind: Kind = namesIn(home.program, 'action').includes(from) ? 'action' : 'element';
  if (from === to) return { ok: false, reason: 'same' };
  if (!usable(kind, to)) return { ok: false, reason: 'not-a-name' };

  const importsOf = (e: SuiteEntry): SuiteEntry[] => e.program.imports.flatMap((i) => byPath.get(joinPosix(dirnamePosix(e.path), i.path.value)) ?? []);
  const files = new Map<string, string>();
  const uses: RenameSite[] = [];
  for (const e of entries) {
    const meant = e === home || (!declares(e.program, from) && importsOf(e).find((i) => declares(i.program, from)) === home);
    if (!meant) continue;
    const used = kind === 'action' ? callExprs(e.program).filter((c) => c.name === from).map((c) => callNameSpan(c, e.source)) : elementRefs(e.program).filter((l) => l.value.value === from).map((l) => l.span);
    const spans: Span[] = [...used];
    if (e === home) spans.push(...collectSymbols(e.program, e.source).defs.filter((d) => d.kind === kind && d.name === from).map((d) => d.span));
    // A file that imports it and never uses it still sees the new name beside its own.
    if ([e, ...importsOf(e)].some((x) => declares(x.program, to))) return { ok: false, reason: 'taken', file: e.path };
    if (spans.length === 0) continue;
    uses.push(...used.map((s) => ({ path: e.path, line: s.start.line })));
    let text = e.source;
    for (const s of [...spans].sort((a, b) => b.start.offset - a.start.offset)) text = text.slice(0, s.start.offset) + to + text.slice(s.end.offset);
    files.set(e.path, text);
  }
  uses.sort((a, b) => (a.path === b.path ? a.line - b.line : a.path.localeCompare(b.path)));
  return { ok: true, plan: { kind, from, to, declaredIn: home.path, uses, files } };
}
