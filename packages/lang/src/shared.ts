// What the tests of a project share (`M282`): every `action` and `element`, and the steps a file runs
// around its tests, with who uses them. And the two ways to take a sharing apart that `rename.ts` and
// `share.ts` do not have: the steps of an action back into the tests that call it, and an action that
// takes or gives something else.
//
// Pure, as those two are: the project goes in as parsed entries, every file's new text comes out.

import { checkUnknownVariables, collectFileReferences, freeVariableRefs, stepEstablishesResponse, stepReadsResponse } from './checker.js';
import { callExprs, elementRefs } from './elements.js';
import { format } from './format.js';
import { declarationsIn, replaceInSource } from './insert.js';
import { lex } from './lexer.js';
import { parse } from './parser.js';
import { boundBy, dirnamePosix, joinPosix, relativePosix, stepEnd, type SuiteEntry } from './reuse.js';
import { isTidy, seenFrom, withImports } from './share.js';
import { collectSymbols } from './symbols.js';
import type { ActionDecl, CallExpr, HookDecl, Program, Step, Value } from './ast.js';

export interface SharedThing {
  readonly file: string;
  readonly kind: 'action' | 'element' | 'before file' | 'before' | 'after' | 'after file';
  /** Steps around the tests have no name of their own: theirs is the line they begin with. */
  readonly name: string;
  readonly line: number;
  /** Its last line. */
  readonly to: number;
  readonly takes: readonly string[];
  readonly gives: string | null;
  /** Its steps, each by its first line; for an `element`, where it is on the page. */
  readonly lines: readonly string[];
  /** Where each of them is written. */
  readonly at: readonly number[];
  /** The names it makes for the tests: only steps around them do. */
  readonly makes: readonly string[];
  /** Every test that runs it, also through another action or the steps around the test. */
  readonly usedBy: readonly { readonly file: string; readonly test: string }[];
}

const parsed = (text: string): { readonly program: Program; readonly broken: boolean } => {
  const { tokens, diagnostics } = lex(text);
  const r = parse(tokens);
  return { program: r.program, broken: [...diagnostics, ...r.diagnostics].some((d) => d.severity === 'error') };
};
const hookName = (h: HookDecl): SharedThing['kind'] => (h.scope === 'file' ? `${h.when} file` : h.when);
const firstLine = (source: string, s: { readonly span: Step['span'] }): string => source.slice(s.span.start.offset).split('\n')[0]!.trim();
const keyOf = (file: string, name: string): string => `${file}\0${name}`;

/** Everything shared in the project, file by file and top to bottom. */
export function sharedThings(entries: readonly SuiteEntry[]): readonly SharedThing[] {
  const byPath = new Map(entries.map((e) => [e.path, e]));
  /** The declarations a piece of a file uses, as `file` and name. */
  const uses = (e: SuiteEntry, node: unknown): readonly string[] =>
    [...new Set([...callExprs(node).map((c) => c.name), ...elementRefs(node).map((l) => l.value.value)])].flatMap((n) => {
      const at = seenFrom(byPath, e, n);
      return at === undefined ? [] : [keyOf(at, n)];
    });
  const inside = new Map(entries.flatMap((e) => e.program.actions.map((a) => [keyOf(e.path, a.name), uses(e, a.body)] as const)));
  const users = new Map<string, { file: string; test: string }[]>();
  for (const e of entries) {
    const around = uses(e, e.program.hooks);
    for (const t of [...e.program.tests, ...(e.program.crawls ?? [])].sort((a, b) => a.span.start.offset - b.span.start.offset)) {
      const reached = new Set<string>();
      const walk = (k: string): void => {
        if (reached.has(k)) return;
        reached.add(k);
        inside.get(k)?.forEach(walk);
      };
      [...uses(e, t), ...around].forEach(walk);
      for (const k of reached) users.set(k, [...(users.get(k) ?? []), { file: e.path, test: t.name.value }]);
    }
  }
  return entries.flatMap((e) => {
    const { program, source, path } = e;
    const last = (body: readonly Step[], line: number): number => (body.length === 0 ? line : stepEnd(source, body.at(-1)!).line);
    const out: SharedThing[] = [
      ...program.actions.map((a): SharedThing => {
        const give = a.body.find((s) => s.type === 'GiveStmt');
        return { file: path, kind: 'action', name: a.name, line: a.span.start.line, to: last(a.body, a.span.start.line), takes: a.params, gives: give === undefined ? null : firstLine(source, give).replace(/^give\s+/, ''), lines: a.body.map((s) => firstLine(source, s)), at: a.body.map((s) => s.span.start.line), makes: [], usedBy: users.get(keyOf(path, a.name)) ?? [] };
      }),
      ...(program.elements ?? []).map((x): SharedThing => ({ file: path, kind: 'element', name: x.name, line: x.span.start.line, to: x.span.start.line, takes: [], gives: null, lines: [firstLine(source, x.locator)], at: [x.span.start.line], makes: [], usedBy: users.get(keyOf(path, x.name)) ?? [] })),
      ...program.hooks.map((h): SharedThing => ({ file: path, kind: hookName(h), name: firstLine(source, h), line: h.span.start.line, to: last(h.body, h.span.start.line), takes: [], gives: null, lines: h.body.map((s) => firstLine(source, s)), at: h.body.map((s) => s.span.start.line), makes: h.when === 'before' ? boundBy(h.body) : [], usedBy: program.tests.map((t) => ({ file: path, test: t.name.value })) })),
    ];
    return out.sort((a, b) => a.line - b.line);
  });
}

/**
 * The data a text reads, re-pointed for the directory it goes to: a table, a request body, an upload, a
 * file it compares with. Spliced into the quotes as text, since each sits in a different kind of node and
 * only the part of the path before the file's own name changes; a `{name}` further along stays as written.
 */
export function repointData(text: string, from: string, to: string): { readonly text: string; readonly refusals: readonly string[] } {
  const refusals: string[] = [];
  const refs = collectFileReferences(parsed(text).program, { interpolated: true })
    .filter((r) => r.syntax !== 'import' && r.syntax !== 'use')
    .sort((a, b) => b.path.span.start.offset - a.path.span.start.offset);
  let out = text;
  for (const { path, syntax } of refs) {
    const start = path.span.start.offset + 1;
    const end = path.span.end.offset - 1;
    const written = text.slice(start, end);
    if (written.startsWith('/')) continue;
    if (/^(\.{1,2}\/)*\{/.test(written)) { refusals.push(`\`${syntax} "${written}"\` starts with a value, so its new path cannot be worked out`); continue; }
    const ups = written.split('/').filter((p) => p === '..').length;
    if (ups > dirnamePosix(from).split('/').filter((p) => p !== '.').length) { refusals.push(`\`${syntax} "${written}"\` is outside this project`); continue; }
    const points = joinPosix(dirnamePosix(from), written);
    if (joinPosix(dirnamePosix(to), written) !== points) out = out.slice(0, start) + relativePosix(dirnamePosix(to), points) + out.slice(end);
  }
  return { text: out, refusals };
}

export interface UnsharePlan {
  readonly refusals: readonly string[];
  readonly files: ReadonlyMap<string, string>;
  /** The files left with nothing in them. */
  readonly removes: readonly string[];
  /** Where it was called: each test, action or hook by what it is called, and its file. */
  readonly places: readonly { readonly path: string; readonly name: string }[];
}

interface Edit { readonly start: number; readonly end: number; readonly text: string }
const spliced = (source: string, edits: readonly Edit[]): string => [...edits].sort((a, b) => b.start - a.start).reduce((t, e) => t.slice(0, e.start) + e.text + t.slice(e.end), source);

/** A call that is a line of its own, or the value of a `let`, and the steps that follow it. */
interface Site {
  readonly entry: SuiteEntry;
  readonly step: Step;
  readonly call: CallExpr;
  /** What runs after it in the same test, hook or action, the steps around its block included. */
  readonly after: readonly Step[];
  readonly owner: { readonly name: string; readonly body: readonly Step[]; readonly names: ReadonlySet<string> };
}

const sayName = (e: SuiteEntry, d: { readonly type: string; readonly span: Step['span'] }): string =>
  d.type === 'TestDecl' || d.type === 'CrawlDecl' ? (d as unknown as { name: { value: string } }).name.value : d.type === 'ActionDecl' ? (d as ActionDecl).name : firstLine(e.source, d);

/** Every place `name` of `file` is called, and the ones that are part of a longer line. */
function sitesOf(entries: readonly SuiteEntry[], file: string, name: string): { readonly sites: readonly Site[]; readonly odd: readonly { readonly path: string; readonly line: number }[] } {
  const byPath = new Map(entries.map((e) => [e.path, e]));
  const sites: Site[] = [];
  const odd: { path: string; line: number }[] = [];
  for (const entry of entries) {
    if (seenFrom(byPath, entry, name) !== file) continue;
    const { program } = entry;
    for (const d of [...program.tests, ...program.hooks, ...program.actions, ...(program.crawls ?? [])]) {
      const calls = new Set(callExprs(d).filter((c) => c.name === name));
      if (calls.size === 0) continue;
      const body: readonly Step[] = 'body' in d ? (d.body as readonly Step[]) : [];
      // Everything a name could mean where it is called: the steps around the tests share their scope.
      const scope = d.type === 'TestDecl' ? [d, ...program.hooks] : d.type === 'HookDecl' ? [program.hooks, program.tests] : [d];
      const names = new Set<string>([...boundBy(scope as unknown as readonly Step[]), ...('params' in d ? d.params : []), ...('table' in d && d.table?.type === 'InlineDataTable' ? d.table.columns : []), ...freeVariableRefs(body).map((x) => /[`"]([A-Za-z_]\w*)[`"]/.exec(x.message)?.[1] ?? '')]);
      const owner = { name: sayName(entry, d), body, names };
      const walk = (steps: readonly Step[], rest: readonly Step[]): void => {
        steps.forEach((step, i) => {
          const call = step.type === 'CallStmt' ? step.call : step.type === 'LetStmt' && step.value.type === 'CallExpr' ? step.value : null;
          const after = [...steps.slice(i + 1), ...rest];
          if (call !== null && calls.delete(call)) sites.push({ entry, step, call, after, owner });
          if ('body' in step && Array.isArray(step.body)) walk(step.body as readonly Step[], after);
        });
      };
      walk(body, []);
      for (const c of calls) odd.push({ path: entry.path, line: c.span.start.line });
    }
  }
  return { sites, odd };
}

const unused = (base: string, taken: ReadonlySet<string>): string => {
  let name = base;
  for (let n = 2; taken.has(name); n += 1) name = `${base}${n}`;
  return name;
};
/** A value that can stand in several places: it is the same each time it is read. */
const PLAIN: ReadonlySet<Value['type']> = new Set(['StringLit', 'NumberLit', 'BoolLit', 'NullLit', 'VarRef', 'Interp', 'DurationLit']);

/** The steps of `action` as they are written where `site` calls them, or why they cannot be. */
function stepsFor(home: SuiteEntry, action: ActionDecl, site: Site, taken: Set<string>): { readonly lines: readonly string[] } | { readonly why: string } {
  const { source } = home;
  const give = action.body.at(-1)?.type === 'GiveStmt' ? action.body.at(-1)! : null;
  const steps = give === null ? action.body : action.body.slice(0, -1);
  const keeps = site.step.type === 'LetStmt' ? site.step.name : null;
  const value = give !== null && give.type === 'GiveStmt' ? give.value : null;
  const args = site.call.args.map((a) => ({ value: a, text: site.entry.source.slice(a.span.start.offset, a.span.end.offset) }));
  if (args.length !== action.params.length) return { why: `line ${site.step.span.start.line} gives it ${args.length} values, and it takes ${action.params.length}` };

  // Its own names, where the test has none like them; what it gives back gets the name it is kept as.
  const mine = boundBy(steps);
  const argNames = new Set(args.flatMap((a) => [...a.text.matchAll(/[A-Za-z_]\w*/g)].map((m) => m[0])));
  const given = value?.type === 'VarRef' ? value.name : value?.type === 'Interp' && value.ref.length === 1 ? /[A-Za-z_]\w*/.exec(source.slice(value.span.start.offset, value.span.end.offset))![0] : null;
  const direct = keeps !== null && given !== null && mine.includes(given) && !argNames.has(keeps) && (given === keeps || !mine.includes(keeps));
  const named = new Map<string, string>();
  for (const n of mine) {
    const to = direct && n === given ? keeps : unused(n, new Set([...taken, ...argNames, ...action.params, ...[...named.values()], ...(keeps === null ? [] : [keeps])]));
    named.set(n, to);
    taken.add(to);
  }
  const first: string[] = [];
  const { refs, defs } = collectSymbols(home.program, source);
  const scope = `action:${action.span.start.offset}`;
  const own = refs.filter((r) => r.scopeId === scope && r.kind === 'variable');
  const strings = lex(source).tokens.filter((t) => t.type === 'string');
  const bare = lex(source).tokens.filter((t) => t.type === 'ident');
  const edits: Edit[] = defs.filter((d) => d.scopeId === scope && d.kind === 'variable' && named.has(d.name)).map((d) => ({ start: d.span.start.offset, end: d.span.end.offset, text: named.get(d.name)! }));
  const asLet = new Map<number, string>();
  for (const r of own) {
    const at = action.params.indexOf(r.name);
    const start = r.span.start.offset;
    const end = start + r.name.length;
    if (at === -1 || named.has(r.name)) {
      if (named.has(r.name)) edits.push({ start, end, text: named.get(r.name)! });
      continue;
    }
    const a = args[at]!;
    const opens = source.slice(0, start).trimEnd().endsWith('{');
    const open = source.lastIndexOf('{', start);
    const close = source.indexOf('}', end);
    const whole = opens && source.slice(end, close).trim() === '';
    const inText = strings.some((t) => t.span.start.offset < start && t.span.end.offset > end);
    const inPath = !inText && opens && !bare.some((t) => t.span.start.offset === start) && /\S/.test(source[open - 1] ?? ' ') && !/[([,:]/.test(source[open - 1] ?? ' ');
    const text = ((): string | null => {
      if (!PLAIN.has(a.value.type)) return null;
      const ref = a.value.type === 'VarRef' ? a.text : a.value.type === 'Interp' ? a.text.slice(1, -1).trim() : null;
      if (ref !== null) return opens ? `{${ref}${source.slice(end, close).trim()}}` : whole || !/^[.[]/.test(source.slice(end)) ? a.text : ref;
      if (opens && !whole) return null;
      if (inText) return a.value.type === 'StringLit' ? a.text.slice(1, -1) : a.text;
      if (inPath) return a.value.type === 'NumberLit' ? a.text : a.value.type === 'StringLit' && /^[\w.~-]+$/.test(a.text.slice(1, -1)) ? a.text.slice(1, -1) : null;
      return a.text;
    })();
    if (text === null) {
      if (!asLet.has(at)) asLet.set(at, unused(r.name, new Set([...taken, ...argNames])));
      const as = asLet.get(at)!;
      taken.add(as);
      edits.push({ start, end, text: as });
    } else if (opens) edits.push({ start: open, end: close + 1, text });
    else edits.push({ start, end, text });
  }
  for (const [at, as] of [...asLet].sort((a, b) => a[0] - b[0])) first.push(`let ${as} = ${args[at]!.text}`);
  const cut = (from: number, to: number): string => spliced(source.slice(from, to), edits.filter((e) => e.start >= from && e.end <= to).map((e) => ({ ...e, start: e.start - from, end: e.end - from })));
  const lines: string[] = [...first];
  if (steps.length > 0) {
    // From under its first line, so that a comment above its first step comes along.
    const from = source.indexOf('\n', action.span.start.offset) + 1;
    const body = cut(from, stepEnd(source, steps.at(-1)!).offset).split('\n');
    while (body[0]?.trim() === '') body.shift();
    const pad = Math.min(...body.filter((l) => l.trim() !== '').map((l) => l.length - l.trimStart().length));
    lines.push(...body.map((l) => l.slice(Math.min(pad, l.length - l.trimStart().length))));
  }
  if (value !== null && !direct) {
    const text = cut(value.span.start.offset, value.span.end.offset);
    if (keeps !== null) lines.push(`let ${keeps} = ${text}`);
    else if (value.type === 'CallExpr') lines.push(text);
  }
  // What is checked after it, up to the next request.
  const next = site.after.findIndex(stepEstablishesResponse);
  const reads = steps.some(stepEstablishesResponse) ? site.after.slice(0, next === -1 ? site.after.length : next).find(stepReadsResponse) : undefined;
  if (reads !== undefined) return { why: `line ${reads.span.start.line} checks an answer that came before these steps, and would check theirs` };
  return { lines };
}

/** A file without an `action`, and without the `import`s nothing in it needs any more. */
function dropAction(source: string, name: string): string | null {
  const at = declarationsIn(parsed(source).program, 'action').findIndex((a) => a.type === 'ActionDecl' && a.name === name);
  const r = replaceInSource(source, { kind: 'removeDecl', decl: at, space: 'action' });
  return r.ok ? r.text : null;
}
const nothingIn = (p: Program): boolean => p.tests.length + p.hooks.length + p.actions.length + (p.elements ?? []).length + (p.crawls ?? []).length === 0;

/** `text` of `path` without its `import` of `file`, when it uses nothing `file` declares. */
export function withoutUnusedImport(text: string, path: string, file: string, home: Program): string {
  const { program } = parsed(text);
  const at = program.imports.findIndex((i) => joinPosix(dirnamePosix(path), i.path.value) === file);
  if (at === -1) return text;
  const theirs = new Set([...home.actions.map((a) => a.name), ...(home.elements ?? []).map((e) => e.name)]);
  if ([...callExprs(program).map((c) => c.name), ...elementRefs(program).map((l) => l.value.value)].some((n) => theirs.has(n))) return text;
  const line = program.imports[at]!.span.start.line - 1;
  const lines = text.split('\n');
  lines.splice(line, 1);
  if ((lines[line] ?? 'x').trim() === '' && (line === 0 || lines[line - 1]!.trim() === '')) lines.splice(line, 1);
  return lines.join('\n');
}

/** What comes out has to read and to know all its names; a tidy file stays tidy, and no other is tidied. */
function checked(byPath: ReadonlyMap<string, SuiteEntry>, files: Map<string, string>): readonly string[] {
  const refusals: string[] = [];
  for (const [path, text] of files) {
    const was = byPath.get(path)!;
    const { program, broken } = parsed(text);
    if (broken || checkUnknownVariables(program).length > checkUnknownVariables(was.program).length) refusals.push(`${path} could not be changed without breaking it.`);
    else if (isTidy(was.source)) {
      const f = format(text);
      if (f.ok) files.set(path, f.formatted);
    }
  }
  return refusals;
}

/** The steps of an action back into every place that calls it, and the action gone. */
export function planPutBack(entries: readonly SuiteEntry[], file: string, name: string): UnsharePlan {
  const byPath = new Map(entries.map((e) => [e.path, e]));
  const home = byPath.get(file);
  const action = home?.program.actions.find((a) => a.name === name);
  const no = (...refusals: string[]): UnsharePlan => ({ refusals, files: new Map(), removes: [], places: [] });
  if (home === undefined || action === undefined) return no(`There is nothing called \`${name}\` in ${file} any more.`);
  const { sites, odd } = sitesOf(entries, file, name);
  if (odd.length > 0) return no(...odd.map((o) => `Line ${o.line} of ${o.path} uses what it gives back inside a longer line. Keep it with a \`let\` first.`));
  if (sites.some((s) => s.owner.body === action.body)) return no(`\`${name}\` calls itself.`);
  const gives = action.body.filter((s) => s.type === 'GiveStmt');
  if (gives.length > 1 || (gives.length === 1 && action.body.at(-1) !== gives[0])) return no(`\`${name}\` gives something back before its last step.`);
  const needed = [...new Set([...callExprs(action.body).map((c) => c.name), ...elementRefs(action.body).map((l) => l.value.value)])];
  const refusals: string[] = [];
  const files = new Map<string, string>();
  for (const path of new Set(sites.map((s) => s.entry.path))) {
    const entry = byPath.get(path)!;
    const edits: Edit[] = [];
    const imports = new Set<string>();
    for (const n of needed) {
      const from = seenFrom(byPath, home, n);
      const there = seenFrom(byPath, entry, n);
      if (from === there && (from !== undefined || path === file)) continue;
      if (from === undefined) refusals.push(`Its steps use \`${n}\`, which is code of your own that ${path} does not have.`);
      else if (there !== undefined) refusals.push(`\`${n}\` means something else in ${path}.`);
      else imports.add(from);
    }
    const data = repointData(home.source, file, path);
    const moved = data.text === home.source ? home : { ...home, source: data.text, program: parsed(data.text).program };
    const act = moved.program.actions.find((a) => a.name === name)!;
    const taken = new Map<object, Set<string>>();
    for (const site of sites.filter((s) => s.entry.path === path)) {
      if (!taken.has(site.owner.body)) taken.set(site.owner.body, new Set(site.owner.names));
      const r = stepsFor(moved, act, site, taken.get(site.owner.body)!);
      if ('why' in r) { refusals.push(`In ${path}, ${r.why}.`); continue; }
      const end = stepEnd(entry.source, site.step).offset;
      const start = entry.source.lastIndexOf('\n', site.step.span.start.offset - 1) + 1;
      const pad = entry.source.slice(start, site.step.span.start.offset);
      if (r.lines.length === 0) { refusals.push(`\`${name}\` has no steps to put back.`); continue; }
      edits.push({ start, end, text: r.lines.map((l) => (l.trim() === '' ? '' : pad + l)).join('\n') });
    }
    files.set(path, withImports(spliced(entry.source, edits), path, [...imports].sort()));
  }
  const left = dropAction(files.get(file) ?? home.source, name);
  if (left === null) refusals.push(`${file} could not be changed.`);
  if (refusals.length > 0 || left === null) return no(...new Set(refusals));
  const rest = parsed(left).program;
  const removes = nothingIn(rest) ? [file] : [];
  files.set(file, left);
  for (const e of entries) if (e.path !== file && e.program.imports.some((i) => joinPosix(dirnamePosix(e.path), i.path.value) === file)) {
    const was = files.get(e.path) ?? e.source;
    const text = files.has(e.path) || removes.length > 0 ? withoutUnusedImport(was, e.path, file, rest) : was;
    if (text !== was || files.has(e.path)) files.set(e.path, text);
  }
  if (removes.length > 0) files.delete(file);
  const wrong = checked(byPath, files);
  if (wrong.length > 0) return no(...wrong);
  return { refusals: [], files, removes, places: [...new Map(sites.map((s) => [`${s.entry.path}\0${s.owner.name}`, { path: s.entry.path, name: s.owner.name }])).values()] };
}

/** What an action is to take: a value it took under `was`, now called `name`; or a new one, and what every
 *  place that calls it sends. */
export interface Takes {
  readonly was: string | null;
  readonly name: string;
  readonly value?: string;
}

/** An action that takes and gives back something else, and every call to it in step. */
export function planTakes(entries: readonly SuiteEntry[], file: string, name: string, takes: readonly Takes[], gives: string | null): UnsharePlan {
  const byPath = new Map(entries.map((e) => [e.path, e]));
  const home = byPath.get(file);
  const action = home?.program.actions.find((a) => a.name === name);
  const no = (...refusals: string[]): UnsharePlan => ({ refusals, files: new Map(), removes: [], places: [] });
  if (home === undefined || action === undefined) return no(`There is nothing called \`${name}\` in ${file} any more.`);
  const refusals: string[] = [];
  const names = takes.map((t) => t.name);
  for (const n of names) if (!/^[A-Za-z_]\w*$/.test(n)) refusals.push(`\`${n}\` cannot name a value. Use one word of letters, digits and \`_\`.`);
  const mine = boundBy(action.body);
  const twice = names.find((n, i) => names.indexOf(n) !== i || mine.includes(n));
  if (twice !== undefined) refusals.push(`Two values are called \`${twice}\`.`);
  const { source } = home;
  const sites = entries.flatMap((e) => (seenFrom(byPath, e, name) === file ? callExprs(e.program).filter((c) => c.name === name).map((call) => ({ e, call })) : []));
  for (const t of takes) if (t.was === null && sites.length > 0 && (t.value ?? '').trim() === '') refusals.push(`Say what the places that use it send as \`${t.name}\`.`);
  const scope = `action:${action.span.start.offset}`;
  const refs = collectSymbols(home.program, source).refs.filter((r) => r.scopeId === scope && r.kind === 'variable' && !mine.includes(r.name));
  const gone = action.params.filter((p) => !takes.some((t) => t.was === p));
  const give = action.body.filter((s) => s.type === 'GiveStmt');
  const still = refs.find((r) => gone.includes(r.name) && !give.some((g) => gives === null && g.span.start.offset <= r.span.start.offset && g.span.end.offset >= r.span.end.offset));
  if (still !== undefined) refusals.push(`Line ${still.span.start.line} still uses \`${still.name}\`.`);
  const now = give.length === 0 ? null : firstLine(source, give[0]!).replace(/^give\s+/, '');
  if (gives === null && give.length > 0) {
    const kept = sitesOf(entries, file, name);
    const on = [...kept.odd.map((o) => `line ${o.line} of ${o.path}`), ...kept.sites.filter((s) => s.step.type === 'LetStmt').map((s) => `line ${s.step.span.start.line} of ${s.entry.path}`)][0];
    if (on !== undefined) refusals.push(`What it gives back is still used, on ${on}.`);
  }
  if (give.length > 1 && gives !== now) refusals.push('It gives something back in more than one place. Change those lines in its source.');
  if (refusals.length > 0) return no(...refusals);

  const edits = new Map<string, Edit[]>([[file, []]]);
  const head = source.indexOf('\n', action.span.start.offset);
  const line = source.slice(action.span.start.offset, head);
  const mark = /\s*#.*$/.exec(line)?.[0] ?? '';
  edits.get(file)!.push({ start: action.span.start.offset, end: head, text: `action ${action.name}(${names.join(', ')})${mark}` });
  for (const r of refs) {
    const to = takes.find((t) => t.was === r.name);
    if (to !== undefined && to.name !== r.name && !(give.length > 0 && gives !== now && give[0]!.span.start.offset <= r.span.start.offset)) edits.get(file)!.push({ start: r.span.start.offset, end: r.span.start.offset + r.name.length, text: to.name });
  }
  if (gives !== now) {
    const start = give.length === 0 ? stepEnd(source, action.body.at(-1)!).offset : source.lastIndexOf('\n', give[0]!.span.start.offset);
    const end = give.length === 0 ? start : stepEnd(source, give[0]!).offset;
    edits.get(file)!.push({ start, end, text: gives === null ? '' : `\n${' '.repeat(action.body[0]!.span.start.column - 1)}give ${gives}` });
  }
  for (const { e, call } of sites) {
    const given = call.args.map((a) => e.source.slice(a.span.start.offset, a.span.end.offset));
    const list = takes.map((t) => (t.was === null ? t.value!.trim() : (given[action.params.indexOf(t.was)] ?? 'null')));
    if (list.join() === given.join()) continue;
    const open = e.source.indexOf('(', call.span.start.offset);
    edits.set(e.path, [...(edits.get(e.path) ?? []), { start: open, end: call.span.end.offset, text: `(${list.join(', ')})` }]);
  }
  const files = new Map([...edits].map(([path, x]) => [path, spliced(byPath.get(path)!.source, x)]));
  for (const [path, text] of files) if (text === byPath.get(path)!.source) files.delete(path);
  const wrong = checked(byPath, files);
  return wrong.length > 0 ? no(...wrong) : { refusals: [], files, removes: [], places: sites.map((s) => ({ path: s.e.path, name })) };
}
