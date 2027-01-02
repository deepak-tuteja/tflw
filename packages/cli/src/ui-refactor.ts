// What a move or a delete would do — `M218` `C` (`D1150`, `D1151`, `D1152`, `D1153`).
//
// ── ONE FUNCTION ANSWERS AND ONE FUNCTION DOES (`D1150`) ───────────────────────────────────────
//
// `GET /api/refactor` previews and `POST /api/move` / `DELETE /api/file` apply, and both call
// `planMove`/`planDelete` here. That is not tidiness. `M217-01` was the create dialog previewing
// bytes built from disk while different bytes landed, and `D1141` exists because of it; a preview
// computed by one code path and applied by another is the same defect with the blast radius of a
// whole project rather than one file.
//
// ── THE MODULE DOES NO I/O ─────────────────────────────────────────────────────────────────────
//
// It takes the project as a `Map<path, text>` and returns the writes and unlinks it wants. That is
// `@tflw/lang`'s own rule one layer out, and it is what lets `ui-refactor.test.ts` ask the hard
// questions — a move whose third member fails validation, a file that imports itself, a rename
// into a directory that does not exist — without a filesystem.
//
// ── WHY THE REWRITE GOES THROUGH `insertIntoSource` ────────────────────────────────────────────
//
// `insert.ts` already has `replaceInSource` with `{ kind: 'file', what: 'import', index, node }` — it replaces one
// `import` declaration in place. Using it rather than a string substitution is `D1087`'s one
// construction path: a regex over `import "…"` would match the word inside a comment, inside a
// string body, and inside a `use` line, and would write text `format` has never seen.
import { dirname, relative } from 'node:path';
import {
  callExprs,
  checkUnknownVariables,
  collectFileReferences,
  declarationText,
  declarationsIn,
  elementRefs,
  format,
  parseSource,
  replaceInSource,
  type ImportDecl,
  type Program,
  type TestDecl,
  type UseDecl,
} from '@tflw/lang';

/** A file to write, whole. */
export interface FileEdit {
  readonly path: string;
  readonly text: string;
  /** What changed, for the dialog — `import "./a.tflw"` → `import "../a.tflw"`. */
  readonly why: string;
}

export interface RefactorPlan {
  readonly op: 'move' | 'delete' | 'moveTest' | 'deleteTest';
  readonly subject: string;
  /** Where it goes — `move` only. */
  readonly to: string | null;
  /** Project-relative paths of every file whose `import`/`use` names the subject. */
  readonly importers: readonly string[];
  /** The writes. For a move the subject's own new text is the first member. */
  readonly edits: readonly FileEdit[];
  /** The unlinks — the old path of a move, or the deleted file. */
  readonly removes: readonly string[];
  /**
   * Why this cannot happen, or empty.
   *
   * **A list rather than a first failure**, so the dialog can say everything wrong at once instead
   * of making the reader fix one thing to discover the next.
   */
  readonly refusals: readonly string[];
  /** What the reader should know and need not stop for (`M282`). */
  readonly notes?: readonly string[];
}

const posix = (p: string): string => p.split('\\').join('/');

/** The import specifier that names `toFileAbs` from a file in `fromDir` — the same shape
 *  `cli.ts:toImportPath` writes for `tflw refactor apply`, kept identical on purpose. */
function specifierFor(fromDir: string, toFileAbs: string): string {
  const rel = posix(relative(fromDir, toFileAbs));
  return rel.startsWith('.') ? rel : `./${rel}`;
}

/**
 * Where a specifier written in `fromPath` points, as a project-relative path. `null` when it
 * escapes the project, which is a thing the plan must refuse rather than follow.
 *
 * **Walked by hand rather than through `node:path`**, and that is a correction rather than a
 * preference: `resolve('/', 'tests', '../../outside.tflw')` is `/outside.tflw`, because `resolve`
 * *clamps at the root* instead of reporting the overshoot. So an import reaching two levels above
 * the project came back as a perfectly ordinary project-relative path, and `importersOf` would
 * have counted a file outside the project as an importer of one inside it. Caught by the gate's
 * third case on its first run.
 */
export function resolveSpecifier(fromPath: string, spec: string): string | null {
  const segs = posix(fromPath).split('/').slice(0, -1).filter((s) => s !== '' && s !== '.');
  for (const part of posix(spec).split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') {
      if (segs.length === 0) return null;
      segs.pop();
      continue;
    }
    segs.push(part);
  }
  return segs.length === 0 ? null : segs.join('/');
}

type FileRef = { readonly what: 'import' | 'use'; readonly index: number; readonly node: ImportDecl | UseDecl };

/** Every `import`/`use` a file declares, with the index `insertIntoSource` addresses it by. */
export function fileRefs(text: string): readonly FileRef[] {
  const { program } = parseSource(text);
  return [
    ...program.imports.map((node, index) => ({ what: 'import' as const, index, node })),
    ...program.uses.map((node, index) => ({ what: 'use' as const, index, node })),
  ];
}

/**
 * Who names `target`.
 *
 * **`use` counts.** It names a `.ts` helper and this round never moves one, but an importer that
 * the plan cannot see is an importer the refusal cannot name — and `D1153`'s whole promise is that
 * the explorer never leaves the project broken.
 */
export function importersOf(files: ReadonlyMap<string, string>, target: string): readonly string[] {
  const found: string[] = [];
  for (const [path, text] of files) {
    if (path === target) continue;
    for (const r of fileRefs(text)) {
      if (resolveSpecifier(path, r.node.path.value) === target) { found.push(path); break; }
    }
  }
  return found.sort();
}

/**
 * Rewrite one declaration's path in place, through the one construction path.
 *
 * **`parts` is what prints, and `value` is not.** `printString` walks `StringLit.parts` so that an
 * interpolated string round-trips with its `{holes}` intact; a node whose `value` alone was changed
 * prints the **old** path and every check downstream passes, because the file still parses, is
 * still formatted, and still imports something that exists. Measured here as two green refusal
 * lists over an edit set that had changed nothing at all. An import path never interpolates, so
 * one text part is the whole of it.
 */
function rewrite(text: string, ref: FileRef, spec: string): { ok: true; text: string } | { ok: false; why: string } {
  const path = { ...ref.node.path, value: spec, parts: [{ kind: 'text' as const, value: spec }] };
  const node = ref.what === 'import'
    ? ({ ...(ref.node as ImportDecl), path } as ImportDecl)
    : ({ ...(ref.node as UseDecl), path } as UseDecl);
  const out = replaceInSource(text, { kind: 'file', what: ref.what, index: ref.index, node });
  return out.ok ? { ok: true, text: out.text } : { ok: false, why: out.reason };
}

/**
 * The data a file reads, re-pointed for its new directory (`M282`): a table, a request body, an
 * upload, a file it compares with. Until then a move re-pointed `import` and `use` alone, and a test
 * that read `./rows.csv` looked for it beside itself in the new directory.
 *
 * Spliced into the quotes as text, since each sits in a different kind of node and only the part of
 * the path before the file's own name changes; a `{name}` further along stays as written.
 */
function repointData(text: string, from: string, to: string): { text: string; refusals: readonly string[] } {
  const refusals: string[] = [];
  const toDir = dirname(`/${to}`);
  const refs = collectFileReferences(parseSource(text).program, { interpolated: true })
    .filter((r) => r.syntax !== 'import' && r.syntax !== 'use')
    .sort((a, b) => b.path.span.start.offset - a.path.span.start.offset);
  let out = text;
  for (const { path, syntax } of refs) {
    const start = path.span.start.offset + 1;
    const end = path.span.end.offset - 1;
    const written = text.slice(start, end);
    if (written.startsWith('/')) continue;
    if (/^(\.{1,2}\/)*\{/.test(written)) { refusals.push(`\`${syntax} "${written}"\` starts with a value, so its new path cannot be worked out`); continue; }
    const points = resolveSpecifier(from, written);
    if (points === null) { refusals.push(`\`${syntax} "${written}"\` is outside this project`); continue; }
    const spec = specifierFor(toDir, `/${points}`);
    if (resolveSpecifier(to, written) !== points) out = out.slice(0, start) + spec + out.slice(end);
  }
  return { text: out, refusals };
}

/** Every produced file must parse **and** already be what `format` writes — the same two claims
 *  `writeProjectFile` makes, checked here so `D1151` can abort before anything is written. */
function validate(edits: readonly FileEdit[]): readonly string[] {
  const bad: string[] = [];
  for (const e of edits) {
    const { diagnostics } = parseSource(e.text);
    const error = diagnostics.find((d) => d.severity === 'error');
    if (error) { bad.push(`${e.path} would not parse: ${error.message}`); continue; }
    const f = format(e.text);
    if (!f.ok) { bad.push(`${e.path} would not lex: ${f.reason ?? 'unknown'}`); continue; }
    if (f.formatted !== e.text) bad.push(`${e.path} would not be formatted`);
  }
  return bad;
}

/**
 * **Move, all-or-nothing** (`D1151`).
 *
 * Two directions, because `D1152` made rename and move one gesture: every importer's path *to* the
 * subject, and the subject's own relative paths *out* of it, which mean a different file one
 * directory down. Measured on both corpora, the second half fires on 4 of 275 files — rare, and
 * silently destructive exactly when it does.
 */
export function planMove(files: ReadonlyMap<string, string>, from: string, to: string): RefactorPlan {
  const refusals: string[] = [];
  const importers = importersOf(files, from);
  const source = files.get(from);
  if (source === undefined) refusals.push(`${from} is not a file in this project`);
  if (from === to) refusals.push('that is where it already is');
  if (files.has(to)) refusals.push(`${to} already exists`);
  if (!to.endsWith('.tflw')) refusals.push('a test file has to end in `.tflw`');
  if (to.split('/').some((seg) => seg === '..' || seg === '.' || seg === '')) refusals.push('that is not a path inside this project');
  if (refusals.length > 0 || source === undefined) {
    return { op: 'move', subject: from, to, importers, edits: [], removes: [], refusals };
  }

  const edits: FileEdit[] = [];

  // 1. The subject's own references, re-pointed for its new directory.
  let moved = source;
  const fromDir = dirname(`/${from}`);
  const toDir = dirname(`/${to}`);
  if (fromDir !== toDir) {
    // Rebuilt from the *current* text each time: an index is an index into the file being edited,
    // and a rewrite reformats it, so collecting refs once and applying four would address moved
    // declarations by stale positions.
    for (let i = 0; ; i += 1) {
      const refs = fileRefs(moved);
      const ref = refs[i];
      if (ref === undefined) break;
      const points = resolveSpecifier(from, ref.node.path.value);
      if (points === null) { refusals.push(`${from} imports \`${ref.node.path.value}\`, which is outside this project`); break; }
      const spec = specifierFor(toDir, `/${points}`);
      if (spec === ref.node.path.value) continue;
      const out = rewrite(moved, ref, spec);
      if (!out.ok) { refusals.push(`${from}: ${out.why}`); break; }
      moved = out.text;
    }
    const out = repointData(moved, from, to);
    moved = out.text;
    refusals.push(...out.refusals);
  }
  edits.push({ path: to, text: moved, why: fromDir === toDir ? 'renamed' : `moved from ${fromDir.slice(1) || '.'} to ${toDir.slice(1) || '.'}` });

  // 2. Every importer, re-pointed at the new location.
  for (const importer of importers) {
    let text = files.get(importer)!;
    for (let i = 0; ; i += 1) {
      const refs = fileRefs(text);
      const ref = refs[i];
      if (ref === undefined) break;
      if (resolveSpecifier(importer, ref.node.path.value) !== from) continue;
      const spec = specifierFor(dirname(`/${importer}`), `/${to}`);
      const out = rewrite(text, ref, spec);
      if (!out.ok) { refusals.push(`${importer}: ${out.why}`); break; }
      text = out.text;
    }
    edits.push({ path: importer, text, why: `its import of ${from} now names ${to}` });
  }

  refusals.push(...validate(edits));
  return {
    op: 'move',
    subject: from,
    to,
    importers,
    edits: refusals.length > 0 ? [] : edits,
    removes: refusals.length > 0 ? [] : [from],
    refusals,
  };
}

/**
 * **Delete, refusing what is imported** (`D1153`).
 *
 * The asymmetry with `planMove` is the point and not an omission: a move repairs its blast radius
 * by rewriting, and a delete has nothing to rewrite the importers *to*. So the refusal names them
 * and the reader deals with those first.
 */
export function planDelete(files: ReadonlyMap<string, string>, path: string): RefactorPlan {
  const refusals: string[] = [];
  const importers = importersOf(files, path);
  if (!files.has(path)) refusals.push(`${path} is not a file in this project`);
  if (importers.length > 0) {
    refusals.push(
      `${importers.length} file${importers.length === 1 ? '' : 's'} import${importers.length === 1 ? 's' : ''} this: ${importers.join(', ')}`,
    );
  }
  return { op: 'delete', subject: path, to: null, importers, edits: [], removes: refusals.length > 0 ? [] : [path], refusals };
}

/** What each file calls its own. */
const declared = (p: Program): readonly string[] => [...p.actions.map((a) => a.name), ...(p.elements ?? []).map((e) => e.name)];

/** The names of `test`'s variables that only the file's own set-up steps bind. */
function boundByHooks(program: Program, test: TestDecl): readonly string[] {
  const alone = (hooks: Program['hooks']): Set<string> => {
    const diags = checkUnknownVariables({ ...program, tests: [test], actions: [], hooks: [], crawls: [], ...(hooks.length > 0 ? { hooks } : {}) });
    return new Set(diags.filter((d) => d.span.start.offset >= test.span.start.offset && d.span.end.offset <= test.span.end.offset).map((d) => `${d.span.start.offset}:${d.span.end.offset}:${d.message}`));
  };
  const without = alone([]);
  const withThem = alone(program.hooks);
  const named = [...without].filter((k) => !withThem.has(k)).map((k) => /[`"]([A-Za-z_]\w*)[`"]/.exec(k)?.[1] ?? '');
  return [...new Set(named.filter((n) => n !== ''))];
}

/** Append one `import`/`use` line, built by the parser so it prints as the language writes it. */
function addRef(text: string, what: 'import' | 'use', spec: string): { ok: true; text: string } | { ok: false; why: string } {
  const made = parseSource(`${what} "${spec}"\n`).program;
  const node = what === 'import' ? made.imports[0] : made.uses[0];
  const { program } = parseSource(text);
  const index = what === 'import' ? program.imports.length : program.uses.length;
  if (!node) return { ok: false, why: `\`${what} "${spec}"\` cannot be written` };
  const out = replaceInSource(text, { kind: 'file', what, index, node });
  return out.ok ? { ok: true, text: out.text } : { ok: false, why: out.reason };
}

/** A file without one of its declarations, and whether anything is left in it that somebody needs. */
function without(files: ReadonlyMap<string, string>, path: string, decl: number): { readonly ok: true; readonly text: string; readonly empty: boolean } | { readonly ok: false; readonly why: string } {
  const left = replaceInSource(files.get(path)!, { kind: 'removeDecl', decl });
  if (!left.ok) return { ok: false, why: left.reason };
  const rest = parseSource(left.text).program;
  return { ok: true, text: left.text, empty: rest.tests.length + rest.hooks.length + (rest.crawls ?? []).length + declared(rest).length === 0 && importersOf(files, path).length === 0 };
}

/** Where the test called `name` is among the file's declarations. */
export function declOfTest(text: string, name: string): number | null {
  const at = declarationsIn(parseSource(text).program).flatMap((d, i) => (d.type === 'TestDecl' && d.name.value === name ? [i] : []));
  return at.length === 1 ? at[0]! : null;
}

/** **One test less** (`M282`). A file left with nothing in it goes too. */
export function planDeleteTest(files: ReadonlyMap<string, string>, path: string, name: string): RefactorPlan {
  const plan = { op: 'deleteTest' as const, subject: path, to: null, importers: [] };
  const source = files.get(path);
  const decl = source === undefined ? null : declOfTest(source, name);
  if (decl === null) return { ...plan, edits: [], removes: [], refusals: [`${path} has changed: \`${name}\` is not where it was`] };
  const left = without(files, path, decl);
  if (!left.ok) return { ...plan, edits: [], removes: [], refusals: [`${path}: ${left.why}`] };
  if (left.empty) return { ...plan, edits: [], removes: [path], refusals: [] };
  const edits = [{ path, text: left.text, why: `\`${name}\` leaves it` }];
  const refusals = validate(edits);
  return { ...plan, edits: refusals.length > 0 ? [] : edits, removes: [], refusals };
}

/**
 * **One test to another file** (`M282`), its comments with it. `decl` is its place among the file's
 * declarations and `name` what the page believes stands there, so a page that is behind the file is
 * refused instead of moving the test next to the one that was meant.
 *
 * What the test calls comes along as an `import` or `use`, and what it reads from disk is re-pointed.
 * It stays where it is when a set-up step of its file makes a value it reads, and when a name it uses
 * would mean something else over there: both would leave a test that still checks and tests another
 * thing. A file left with nothing in it goes.
 */
export function planMoveTest(files: ReadonlyMap<string, string>, from: string, decl: number, name: string, to: string): RefactorPlan {
  const refusals: string[] = [];
  const notes: string[] = [];
  const done = (edits: readonly FileEdit[] = [], removes: readonly string[] = []): RefactorPlan => ({
    op: 'moveTest', subject: from, to, importers: [], refusals, notes,
    edits: refusals.length > 0 ? [] : edits,
    removes: refusals.length > 0 ? [] : removes,
  });
  const source = files.get(from);
  if (source === undefined) { refusals.push(`${from} is not a file in this project`); return done(); }
  if (from === to) refusals.push('that is where it already is');
  if (!to.endsWith('.tflw')) refusals.push('a test file has to end in `.tflw`');
  if (to.split('/').some((seg) => seg === '..' || seg === '.' || seg === '')) refusals.push('that is not a path inside this project');
  const { program } = parseSource(source);
  const test = declarationsIn(program)[decl];
  if (test?.type !== 'TestDecl' || test.name.value !== name) refusals.push(`${from} has changed: \`${name}\` is not where it was`);
  if (refusals.length > 0 || test?.type !== 'TestDecl') return done();

  const kept = boundByHooks(program, test);
  if (kept.length > 0) refusals.push(`it reads ${kept.map((n) => `\`${n}\``).join(', ')}, which the steps around the tests in ${from} make`);

  const before = files.get(to) ?? '';
  const there = parseSource(before);
  if (there.diagnostics.some((d) => d.severity === 'error')) refusals.push(`${to} has a mistake in it, so nothing can be added to it yet`);
  if (there.program.tests.some((t) => t.name.value === name)) refusals.push(`${to} already has a test called \`${name}\``);

  // Who declares a name, seen from a file: its own, then each file it imports — a run's own order.
  const seenFrom = (path: string, p: Program, wanted: string): string | undefined =>
    [path, ...p.imports.map((i) => resolveSpecifier(path, i.path.value) ?? '')].find((f) => f !== '' && (f === path ? declared(p) : declared(parseSource(files.get(f) ?? '').program)).includes(wanted));
  const wanted = [...new Set([...callExprs(test).map((c) => c.name), ...elementRefs(test).map((l) => l.value.value)])];
  const imports = new Set<string>();
  let helpers = false;
  for (const n of wanted) {
    const here = seenFrom(from, program, n);
    const over = seenFrom(to, there.program, n);
    if (here === undefined) { helpers = true; if (over !== undefined) refusals.push(`\`${n}\` means something else in ${to}`); continue; }
    if (over === here) continue;
    if (over !== undefined) refusals.push(`\`${n}\` means something else in ${to}`);
    else if (here !== to) imports.add(here);
  }
  for (const file of imports) {
    const clash = declared(parseSource(files.get(file) ?? '').program).find((n) => seenFrom(to, there.program, n) !== undefined);
    if (clash !== undefined) refusals.push(`${to} already has something called \`${clash}\`, which ${file} has too`);
  }
  if (refusals.length > 0) return done();

  const moved = repointData(`${declarationText(source, test)}\n`, from, to);
  refusals.push(...moved.refusals);
  const toDir = dirname(`/${to}`);
  const bring: { what: 'import' | 'use'; spec: string }[] = [...imports].sort().map((file) => ({ what: 'import', spec: specifierFor(toDir, `/${file}`) }));
  if (helpers) {
    const has = new Set(there.program.uses.map((u) => resolveSpecifier(to, u.path.value)));
    for (const u of program.uses) {
      const file = resolveSpecifier(from, u.path.value);
      if (file !== null && !has.has(file)) bring.push({ what: 'use', spec: specifierFor(toDir, `/${file}`) });
    }
  }
  // A new file starts with its imports: added afterwards they would go under the test's own comment,
  // which on the first line reads as the file's.
  const fresh = before.trim() === '';
  const top = fresh ? bring.map((b) => `${b.what} "${b.spec}"\n`).join('') : `${before.trimEnd()}\n`;
  const joined = format(top === '' ? moved.text : `${top}\n${moved.text}`);
  if (!joined.ok) { refusals.push(`${to} would not lex: ${joined.reason ?? 'unknown'}`); return done(); }
  let text = joined.formatted;
  for (const b of fresh ? [] : bring) {
    const out = addRef(text, b.what, b.spec);
    if (!out.ok) { refusals.push(`${to}: ${out.why}`); return done(); }
    text = out.text;
  }

  const left = without(files, from, decl);
  if (!left.ok) { refusals.push(`${from}: ${left.why}`); return done(); }
  const { empty } = left;

  const around = (p: Program): boolean => p.hooks.length > 0;
  if (around(program)) notes.push(`the steps around the tests in ${from} do not run for it any more`);
  if (around(there.program)) notes.push(`the steps around the tests in ${to} run for it from now on`);
  if (/\bmatches snapshot\b/.test(declarationText(source, test))) notes.push('its saved pictures stay with the old file, so its next run saves new ones');

  const edits: FileEdit[] = [{ path: to, text, why: files.has(to) ? `gets \`${name}\`` : `a new file with \`${name}\`` }];
  if (!empty) edits.push({ path: from, text: left.text, why: `\`${name}\` leaves it` });
  const unsound = validate(edits);
  refusals.push(...unsound);
  return done(edits, empty ? [from] : []);
}
