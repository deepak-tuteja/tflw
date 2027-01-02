// A test as the lines it is written in, and every change the page can make to them. Pure.
//
// By lines and not by the syntax tree: a file is changed while it is half written, and a tree would
// lose the comments, the blank lines and the part that cannot be read yet. Every change answers the
// whole file's text with only the lines it is about touched.

export interface Statement {
  /** Its first and last line, and the last line of everything written under it. From 1. */
  readonly line: number;
  readonly end: number;
  readonly to: number;
  /** The comment straight above it, or `line` when it has none. */
  readonly from: number;
  readonly note: string;
  /** Its own words, without the indentation; several lines when a body is. */
  readonly source: string;
  /** The statement it is written under, or -1. */
  readonly parent: number;
}

export interface Decl {
  readonly kind: 'test' | 'crawl' | 'other';
  readonly name: string;
  /** From its tags or its table to its last line. */
  readonly from: number;
  readonly to: number;
  /** The line with its name. */
  readonly head: number;
  readonly body: readonly Statement[];
}

const TOP = /^(@|with each\b|test\b|crawl\b|action\b|before\b|after\b|element\b|import\b|use\b)/;
const OPENS = /^(test|crawl|action|before|after)\b/;
const NAMED = /^(test|crawl)\s+"((?:\\.|[^"\\])*)"/;
const indentOf = (line: string): number => line.length - line.trimStart().length;
const blank = (line: string): boolean => line.trim() === '';

/** How many brackets a line leaves open, its strings and its comment not counted. */
function openIn(line: string): number {
  let depth = 0;
  for (const c of line.replace(/"(?:\\.|[^"\\])*"?/g, '').replace(/#.*$/, '')) depth += c === '{' || c === '[' || c === '(' ? 1 : c === '}' || c === ']' || c === ')' ? -1 : 0;
  return depth;
}

/** Everything a file declares, top to bottom. */
export function declsOf(text: string): readonly Decl[] {
  const lines = text.split('\n');
  const out: Decl[] = [];
  let i = 0;
  while (i < lines.length) {
    if (!/^(@|with each\b)/.test(lines[i]!) && !OPENS.test(lines[i]!)) {
      i += 1;
      continue;
    }
    const from = i;
    while (i < lines.length && !OPENS.test(lines[i]!) && (i === from || /^(@|with each\b|\s|#|$)/.test(lines[i]!))) i += 1;
    if (i >= lines.length || !OPENS.test(lines[i]!)) continue;
    const head = i;
    i += 1;
    while (i < lines.length && !TOP.test(lines[i]!) && (blank(lines[i]!) || indentOf(lines[i]!) > 0)) i += 1;
    let to = i;
    while (to > head + 1 && blank(lines[to - 1]!)) to -= 1;
    const named = NAMED.exec(lines[head]!);
    out.push({ kind: named === null ? 'other' : (named[1] as 'test' | 'crawl'), name: named === null ? lines[head]!.trim() : unquote(`"${named[2]}"`), from: from + 1, to, head: head + 1, body: bodyOf(lines, head + 1, to) });
  }
  return out;
}

function bodyOf(lines: readonly string[], start: number, stop: number): readonly Statement[] {
  const out: { line: number; end: number; to: number; from: number; note: string; source: string; parent: number; indent: number }[] = [];
  const open: number[] = [];
  let note = -1;
  for (let i = start; i < stop; i++) {
    const line = lines[i]!;
    if (blank(line)) {
      note = -1;
      continue;
    }
    if (line.trimStart().startsWith('#')) {
      if (note === -1) note = i;
      continue;
    }
    const first = i;
    for (let depth = openIn(line); depth > 0 && i + 1 < stop; ) depth += openIn(lines[++i]!);
    const indent = indentOf(line);
    while (open.length > 0 && out[open.at(-1)!]!.indent >= indent) open.pop();
    for (const p of open) out[p]!.to = i + 1;
    const from = note === -1 ? first : note;
    out.push({
      line: first + 1, end: i + 1, to: i + 1, from: from + 1, indent, parent: open.at(-1) ?? -1,
      note: lines.slice(from, first).map((l) => l.trim().replace(/^#+ ?/, '')).join(' '),
      source: [line.trim(), ...lines.slice(first + 1, i + 1).map((l) => l.slice(Math.min(indent, indentOf(l))))].join('\n'),
    });
    open.push(out.length - 1);
    note = -1;
  }
  return out.map(({ indent: _indent, ...s }) => s);
}

export const isCheck = (source: string): boolean => /^(expect|capture|check|threshold)\b/.test(source);
/** What its lines under it are: steps of their own, or part of it (the checks of a `wait until`). */
export const holdsSteps = (source: string): boolean => /^(within|switch to new tab|download)\b/.test(source);

const siblings = (body: readonly Statement[], i: number): readonly number[] => body.flatMap((s, j) => (s.parent === body[i]!.parent ? [j] : []));

/** The statements that go where `i` goes: a step takes the checks after it along. */
export function groupOf(body: readonly Statement[], i: number): { readonly first: number; readonly last: number; readonly checks: number } {
  if (isCheck(body[i]!.source)) return { first: i, last: i, checks: 0 };
  const row = siblings(body, i);
  let last = i;
  let checks = 0;
  for (const j of row.slice(row.indexOf(i) + 1)) {
    if (!isCheck(body[j]!.source)) break;
    last = j;
    checks += 1;
  }
  return { first: i, last, checks };
}

/** The group before or after `i`'s, that it can change places with. A check stays with its step. */
export function neighbour(body: readonly Statement[], i: number, way: -1 | 1): number | null {
  const row = siblings(body, i);
  const at = row.indexOf(i);
  if (isCheck(body[i]!.source)) {
    const j = row[at + way];
    return j !== undefined && isCheck(body[j]!.source) ? j : null;
  }
  if (way === 1) return row[row.indexOf(groupOf(body, i).last) + 1] ?? null;
  for (let k = at - 1; k >= 0; k--) if (!isCheck(body[row[k]!]!.source)) return row[k]!;
  return null;
}

const splice = (text: string, from: number, count: number, ...put: readonly string[]): string => {
  const lines = text.split('\n');
  lines.splice(from - 1, count, ...put);
  return lines.join('\n');
};
const padOf = (text: string, line: number): string => /^\s*/.exec(text.split('\n')[line - 1]!)![0];
const indented = (source: string, pad: string): readonly string[] => source.split('\n').map((l) => (l === '' ? '' : pad + l));

export const replace = (text: string, s: Statement, source: string): string => splice(text, s.line, s.end - s.line + 1, ...indented(source, padOf(text, s.line)));

/** After statement `after` and all that is under it; -1 is before the first. `line` is where it went. */
export function insert(text: string, d: Decl, after: number, source: string): { readonly text: string; readonly line: number } {
  const s = d.body[after];
  const pad = s !== undefined ? padOf(text, s.line) : d.body[0] !== undefined ? padOf(text, d.body[0].line) : '  ';
  const line = (s?.to ?? d.head) + 1;
  return { text: splice(text, line, 0, ...indented(source, pad)), line };
}

/** Where a new step goes when it is asked for at `i`: after its step's last check. */
export function afterGroup(body: readonly Statement[], i: number): number {
  const row = siblings(body, i);
  let at = row.indexOf(i);
  while (at > 0 && isCheck(body[row[at]!]!.source)) at -= 1;
  return groupOf(body, row[at]!).last;
}

export function remove(text: string, d: Decl, i: number): string {
  const { last } = groupOf(d.body, i);
  const from = d.body[i]!.from;
  const lines = text.split('\n');
  lines.splice(from - 1, d.body[last]!.to - from + 1);
  // The blank line above and the one below are one gap now, and the last step leaves none behind.
  if (blank(lines[from - 2] ?? 'x') && blank(lines[from - 1] ?? '')) lines.splice(from - 2, 1);
  return lines.join('\n');
}

export function duplicate(text: string, d: Decl, i: number): { readonly text: string; readonly line: number } {
  const { last } = groupOf(d.body, i);
  const to = d.body[last]!.to;
  const lines = text.split('\n').slice(d.body[i]!.from - 1, to);
  return { text: splice(text, to + 1, 0, ...lines), line: to + 1 + d.body[i]!.line - d.body[i]!.from };
}

/** Puts `i` and its checks where `j` is. Blank lines stay where they are, so the shape does not move. */
export function move(text: string, d: Decl, i: number, j: number): { readonly text: string; readonly line: number } {
  const range = (k: number): { from: number; to: number } => ({ from: d.body[k]!.from, to: d.body[groupOf(d.body, k).last]!.to });
  const a = range(i);
  const b = range(j);
  const lines = text.split('\n');
  const mine = lines.slice(a.from - 1, a.to);
  const lead = d.body[i]!.line - a.from;
  if (b.from > a.to) {
    const between = lines.slice(a.to, b.to);
    const gap = between.findIndex((l) => !blank(l));
    const rest = [...between.slice(gap), ...between.slice(0, gap)];
    lines.splice(a.from - 1, b.to - a.from + 1, ...rest, ...mine);
    return { text: lines.join('\n'), line: a.from + rest.length + lead };
  }
  const between = lines.slice(b.from - 1, a.from - 1);
  let gap = between.length;
  while (gap > 0 && blank(between[gap - 1]!)) gap -= 1;
  lines.splice(b.from - 1, a.to - b.from + 1, ...mine, ...between.slice(gap), ...between.slice(0, gap));
  return { text: lines.join('\n'), line: b.from + lead };
}

/** A check goes after line `j`, whichever step that is of. */
export function moveAfter(text: string, d: Decl, i: number, j: number): { readonly text: string; readonly line: number } {
  const s = d.body[i]!;
  const lines = text.split('\n');
  const mine = lines.slice(s.from - 1, s.to);
  const after = d.body[j]!.to;
  const down = after >= s.to;
  if (down) {
    lines.splice(after, 0, ...mine);
    lines.splice(s.from - 1, mine.length);
  } else {
    lines.splice(s.from - 1, mine.length);
    lines.splice(after, 0, ...mine);
  }
  return { text: lines.join('\n'), line: after + 1 - (down ? mine.length : 0) + s.line - s.from };
}

export function setNote(text: string, s: Statement, note: string): string {
  const pad = padOf(text, s.line);
  const said = note.split('\n').map((l) => l.trim()).filter((l) => l !== '').map((l) => `${pad}# ${l}`);
  return splice(text, s.from, s.line - s.from, ...said);
}

/** A string as tflw writes it. */
export const quote = (s: string): string => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t')}"`;
export function unquote(s: string): string {
  return s.slice(1, -1).replace(/\\(.)/g, (_all, c: string) => (c === 'n' ? '\n' : c === 't' ? '\t' : c));
}

export interface Head {
  readonly name: string;
  readonly tags: readonly string[];
  readonly sessions: readonly string[];
  readonly retry: number;
}

const headLine = (text: string, d: Decl): string => text.split('\n')[d.head - 1]!;
export function headOf(text: string, d: Decl): Head {
  const rest = headLine(text, d).replace(NAMED, '');
  const clauses = rest.replace(/"(?:\\.|[^"\\])*"/g, '""');
  return {
    name: d.name,
    tags: text.split('\n').slice(d.from - 1, d.head - 1).filter((l) => l.startsWith('@')).flatMap((l) => l.trim().split(/\s+/)),
    sessions: (/\bas ([\w-]+(?:\s*,\s*[\w-]+)*)/.exec(clauses)?.[1] ?? '').split(',').map((s) => s.trim()).filter((s) => s !== ''),
    retry: Number(/\bretry (\d+)/.exec(clauses)?.[1] ?? 0),
  };
}

export function setHead(text: string, d: Decl, to: Partial<Head>): string {
  const was = headOf(text, d);
  let line = headLine(text, d);
  if (to.name !== undefined && to.name !== was.name) line = line.replace(NAMED, (_all, kind: string) => `${kind} ${quote(to.name!)}`);
  const named = NAMED.exec(line)?.[0] ?? '';
  let rest = line.slice(named.length);
  if (to.sessions !== undefined) {
    rest = rest.replace(/^ as [\w-]+(?:\s*,\s*[\w-]+)*/, '');
    if (to.sessions.length > 0) rest = ` as ${to.sessions.join(', ')}${rest}`;
  }
  if (to.retry !== undefined && to.retry !== was.retry) {
    rest = rest.replace(/ retry \d+/, '');
    if (to.retry > 0) rest = rest.replace(/^( as [\w-]+(?:\s*,\s*[\w-]+)*)?/, (as) => `${as} retry ${to.retry}`);
  }
  let out = splice(text, d.head, 1, named + rest);
  if (to.tags !== undefined && to.tags.join(' ') !== was.tags.join(' ')) {
    const lines = out.split('\n');
    const kept = lines.slice(d.from - 1, d.head - 1).filter((l) => !l.startsWith('@'));
    lines.splice(d.from - 1, d.head - d.from, ...(to.tags.length > 0 ? [to.tags.join(' ')] : []), ...kept);
    out = lines.join('\n');
  }
  return out;
}

// ---- the table a test runs with ----

export interface Table {
  readonly from: number;
  readonly to: number;
  readonly together: boolean;
  readonly columns: readonly string[];
  /** As they are written: a string keeps its quotes. */
  readonly rows: readonly (readonly string[])[];
}

function cellsOf(line: string): readonly string[] {
  const out: string[] = [];
  let cell = '';
  let quoted = false;
  const inner = line.trim().replace(/^\|/, '');
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i]!;
    if (c === '\\' && quoted) {
      cell += c + (inner[++i] ?? '');
      continue;
    }
    if (c === '"') quoted = !quoted;
    if (c === '|' && !quoted) {
      out.push(cell.trim());
      cell = '';
    } else cell += c;
  }
  if (cell.trim() !== '') out.push(cell.trim());
  return out;
}

export function tableOf(text: string, d: Decl): Table | null {
  const lines = text.split('\n');
  const at = lines.findIndex((l, i) => i >= d.from - 1 && i < d.head - 1 && /^with each\b/.test(l));
  if (at === -1) return null;
  const rows: (readonly string[])[] = [];
  let end = at + 1;
  for (; end < d.head - 1 && /^\s*\|/.test(lines[end]!); end++) rows.push(cellsOf(lines[end]!));
  return rows.length === 0 ? null : { from: at + 1, to: end, together: /\bconcurrently\b/.test(lines[at]!), columns: rows[0]!, rows: rows.slice(1) };
}

const tableLines = (t: Pick<Table, 'together' | 'columns' | 'rows'>): readonly string[] => {
  const all = [t.columns, ...t.rows];
  const wide = t.columns.map((_c, k) => Math.max(...all.map((r) => (r[k] ?? '').length)));
  return [`with each${t.together ? ' concurrently' : ''}`, ...all.map((r) => `  | ${wide.map((w, k) => (r[k] ?? '').padEnd(w)).join(' | ')} |`)];
};

export const setTable = (text: string, d: Decl, t: Table): string => splice(text, t.from, t.to - t.from + 1, ...tableLines(t));

const everyUse = (text: string, d: Decl, swap: (line: string) => string): string => {
  const lines = text.split('\n');
  for (let i = d.head - 1; i < d.to; i++) lines[i] = swap(lines[i]!);
  return lines.join('\n');
};

/** A value's new name, in the table and wherever the test uses it. */
export function renameColumn(text: string, d: Decl, t: Table, k: number, name: string): string {
  const was = t.columns[k]!;
  return everyUse(setTable(text, d, { ...t, columns: t.columns.map((c, i) => (i === k ? name : c)) }), d, (l) => l.replaceAll(`{${was}}`, `{${name}}`));
}

export const usesColumn = (text: string, d: Decl, name: string): boolean => text.split('\n').slice(d.head - 1, d.to).some((l) => l.includes(`{${name}}`));

/** What a reader types into a cell, as tflw writes it: a number or a yes/no as itself, the rest as text. */
export const toCell = (typed: string): string => (/^(-?\d+(\.\d+)?|true|false|null|"(?:\\.|[^"\\])*")$/.test(typed.trim()) ? typed.trim() : quote(typed.trim()));
/** And back: text without its quotes, unless it would then read as something else. */
export function fromCell(cell: string): string {
  if (!/^"(?:\\.|[^"\\])*"$/.test(cell)) return cell;
  const plain = unquote(cell);
  return toCell(plain) === cell ? plain : cell;
}

/** One row's values where the test names them. Inside a string a value stands without its quotes. */
export function filled(source: string, t: Table, row: number): string {
  const value = (name: string): string | undefined => t.rows[row]?.[t.columns.indexOf(name)];
  const bare = (v: string): string => (v.startsWith('"') ? v.slice(1, -1) : v);
  let quoted = false;
  let out = '';
  for (const part of source.split(/(\\.|"|\{\w+\})/)) {
    if (part === '"') quoted = !quoted;
    const v = /^\{\w+\}$/.test(part) ? value(part.slice(1, -1)) : undefined;
    // In an address a value stands bare as well, though no quotes are around it.
    out += v === undefined ? part : quoted || /\/[^\s]*$/.test(out) ? bare(v) : v;
  }
  return out;
}

/** Back to one plain test, with the values of one row. */
export function untable(text: string, d: Decl, t: Table, row: number): string {
  return splice(everyUse(text, d, (l) => filled(l, t, row)), t.from, t.to - t.from + 1);
}

export interface Literal {
  /** Where it is written: the statement, and the place in its first line. */
  readonly at: number;
  readonly start: number;
  readonly value: string;
  /** The name its column would get. */
  readonly name: string;
}

/** The values a plain test holds that could be different from run to run. */
export function literalsOf(d: Decl): readonly Literal[] {
  const out: Literal[] = [];
  const used = new Map<string, number>();
  d.body.forEach((s, at) => {
    if (/^expect status\b/.test(s.source)) return;
    for (const m of s.source.split('\n')[0]!.matchAll(/"(?:\\.|[^"\\])+"|(?<=\/)\d+(?=$|[/?\s])|(?<![\w."{/])-?\d+(?:\.\d+)?(?![\w."%])/g)) {
      const before = s.source.slice(0, m.index);
      const named = /body\.(?:.*\.)?(\w+) (?:equals|contains) $/.exec(before)?.[1] ?? /(\w+): $/.exec(before)?.[1] ?? /field "([^"]+)" with $/.exec(before)?.[1]?.toLowerCase().replace(/\W+/g, '_') ?? (before.endsWith('/') ? 'id' : 'value');
      // What a step points at, and a header's name, are not values.
      if (/\b(button|field|text|list|css|xpath|header|open) $/.test(before) && m[0].startsWith('"')) continue;
      const n = (used.get(named) ?? 0) + 1;
      used.set(named, n);
      out.push({ at, start: m.index, value: m[0], name: n === 1 ? named : `${named}${n}` });
    }
  });
  return out;
}

/** A plain test, run once for each row: the chosen values move into a table with two rows to begin with. */
export function makeTable(text: string, d: Decl, picks: readonly Literal[]): string {
  const lines = text.split('\n');
  for (const p of [...picks].sort((a, b) => b.start - a.start)) {
    const s = d.body[p.at]!;
    const pad = padOf(text, s.line).length;
    const line = lines[s.line - 1]!;
    lines[s.line - 1] = line.slice(0, pad + p.start) + `{${p.name}}` + line.slice(pad + p.start + p.value.length);
  }
  // Two rows with one name could not be told apart in a report.
  lines[d.head - 1] = lines[d.head - 1]!.replace(NAMED, (_all, kind: string, name: string) => `${kind} "${name} ({${picks[0]!.name}})"`);
  const row = picks.map((p) => p.value);
  lines.splice(d.head - 1, 0, ...tableLines({ together: false, columns: picks.map((p) => p.name), rows: [row, row] }));
  return lines.join('\n');
}

/** What a run calls the test: its name, or one name for each row of its table. */
export function namesOf(text: string, d: Decl): readonly string[] {
  const t = tableOf(text, d);
  return t === null || t.rows.length === 0 ? [d.name] : t.rows.map((_r, i) => unquote(filled(quote(d.name), t, i)));
}

/** A new test after the last line of its file. */
export function append(text: string, name: string, body: readonly string[]): string {
  const kept = text.replace(/\s+$/, '');
  return `${kept === '' ? '' : `${kept}\n\n`}test ${quote(name)}\n${body.map((l) => `  ${l}`).join('\n')}\n`;
}

/** Which declaration of `now` the test `name` of `then` is: the same name, or the one in its place. */
export function declNamed(now: readonly Decl[], then: readonly Decl[], name: string): Decl | null {
  const same = now.find((d) => d.kind !== 'other' && d.name === name);
  if (same !== undefined) return same;
  const lost = then.filter((d) => d.kind !== 'other' && !now.some((n) => n.kind !== 'other' && n.name === d.name));
  const fresh = now.filter((d) => d.kind !== 'other' && !then.some((t) => t.kind !== 'other' && t.name === d.name));
  return fresh[lost.findIndex((d) => d.name === name)] ?? null;
}

/** What a file declares besides its tests, by name: shared steps, and the steps around the tests, which
 *  are called by when they run and, from the second on, by a number. */
export function othersOf(decls: readonly Decl[]): ReadonlyMap<string, Decl> {
  const out = new Map<string, Decl>();
  for (const d of decls) {
    if (d.kind !== 'other') continue;
    const name = d.name.replace(/\s*#.*$/, '').replace(/^action\s+([^(]*?)\s*(\(.*)?$/, '$1').replace(/\s+/g, ' ');
    let id = name;
    for (let n = 2; out.has(id); n += 1) id = `${name} ${n}`;
    out.set(id, d);
  }
  return out;
}

/** The same test again below itself, under a name no other test of the file has. */
export function copyOf(text: string, d: Decl): { readonly text: string; readonly name: string } {
  const taken = new Set(declsOf(text).map((x) => x.name));
  let name = `${d.name}, copy`;
  for (let n = 2; taken.has(name); n += 1) name = `${d.name}, copy ${n}`;
  const mine = text.split('\n').slice(d.from - 1, d.to);
  mine[d.head - d.from] = mine[d.head - d.from]!.replace(NAMED, (_all, kind: string) => `${kind} ${quote(name)}`);
  return { text: splice(text, d.to + 1, 0, '', ...mine), name };
}
