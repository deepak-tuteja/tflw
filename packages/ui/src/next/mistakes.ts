// What tflw says about a file as it is being changed: its own words, and what can be done at once. Pure.

import { checkProgram, format, parseSource, type Diagnostic, type ProgramCheckOptions } from '@tflw/lang';
import { declsOf } from './edit';

export interface Mistake {
  readonly line: number;
  /** Where on the line, from 1; `end` is past its last letter. */
  readonly start: number;
  readonly end: number;
  readonly message: string;
  readonly hint: string | null;
  /** The word tflw would write there. */
  readonly fix: string | null;
  /** The line cannot be read at all, which is more than that it asks for something impossible. */
  readonly unreadable: boolean;
}

const said = (d: Diagnostic, unreadable: boolean): Mistake => {
  const fix = /^did you mean `([^`]+)`\?$/.exec(d.hint ?? '')?.[1] ?? null;
  const { start, end } = d.span;
  return { line: start.line, start: start.column, end: end.line === start.line ? Math.max(end.column, start.column + 1) : Infinity, message: d.message[0]!.toUpperCase() + d.message.slice(1).replace(/\.$/, ''), hint: fix === null ? (d.hint ?? null) : null, fix, unreadable };
};

/** Every mistake, top to bottom. Of the lines of one test that cannot be read only the first is told:
 *  the ones after it are mostly what that one did to the rest. */
export function mistakesIn(text: string, opts: ProgramCheckOptions = {}): readonly Mistake[] {
  const { program, diagnostics } = parseSource(text);
  const errors = diagnostics.filter((d) => d.severity === 'error');
  if (errors.length === 0) return checkProgram(program, opts).filter((d) => d.severity === 'error').map((d) => said(d, false)).sort((a, b) => a.line - b.line);
  const decls = declsOf(text);
  const told = new Set<number>();
  return [...errors].sort((a, b) => a.span.start.line - b.span.start.line).flatMap((d) => {
    const line = d.span.start.line;
    const where = decls.findIndex((x) => line >= x.from && line <= x.to);
    if (where !== -1 && told.has(where)) return [];
    told.add(where);
    return [said(d, true)];
  });
}

/** The text with the line's word changed to the one tflw would write. */
export function repaired(text: string, m: Mistake): string {
  const lines = text.split('\n');
  const line = lines[m.line - 1]!;
  lines[m.line - 1] = line.slice(0, m.start - 1) + m.fix + line.slice(Math.min(line.length, m.end - 1));
  return lines.join('\n');
}

/** As `tflw fmt` would write it, or null while a line of it cannot be read. */
export function tidied(text: string): string | null {
  if (parseSource(text).diagnostics.some((d) => d.severity === 'error')) return null;
  const r = format(text);
  return r.ok ? r.formatted : null;
}
