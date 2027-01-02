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
  declarationText,
  declarationsIn,
  elementRefs,
  format,
  parseSource,
  repointData,
  replaceInSource,
  withoutUnusedImport,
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
  readonly op: 'move' | 'delete' | 'moveTest' | 'deleteTest' | 'moveShared' | 'deleteShared' | 'addSteps';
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

/** A declaration at the end of a file, and the files it needs at the top. */
function putInto(before: string, moved: string, bring: readonly { readonly what: 'import' | 'use'; readonly spec: string }[]): { readonly ok: true; readonly text: string } | { readonly ok: false; readonly why: string } {
  // A new file starts with its imports: added afterwards they would go under the declaration's own
  // comment, which on the first line reads as the file's.
  const fresh = before.trim() === '';
  const top = fresh ? bring.map((b) => `${b.what} "${b.spec}"\n`).join('') : `${before.trimEnd()}\n`;
  const joined = format(top === '' ? moved : `${top}\n${moved}`);
  if (!joined.ok) return { ok: false, why: `it would not lex: ${joined.reason ?? 'unknown'}` };
  let text = joined.formatted;
  for (const b of fresh ? [] : bring) {
    const out = addRef(text, b.what, b.spec);
    if (!out.ok) return out;
    text = out.text;
  }
  return { ok: true, text };
}

/** A file without one of its declarations, and whether anything is left in it that somebody needs. */
function without(files: ReadonlyMap<string, string>, path: string, decl: number, space?: 'action'): { readonly ok: true; readonly text: string; readonly empty: boolean } | { readonly ok: false; readonly why: string } {
  const left = replaceInSource(files.get(path)!, { kind: 'removeDecl', decl, ...(space === undefined ? {} : { space }) });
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
  const put = putInto(before, moved.text, bring);
  if (!put.ok) { refusals.push(`${to}: ${put.why}`); return done(); }
  const { text } = put;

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

const entriesIn = (program: Program, name: string): 'action' | 'element' | null =>
  program.actions.some((a) => a.name === name) ? 'action' : (program.elements ?? []).some((e) => e.name === name) ? 'element' : null;
/** The file that declares `name`, seen from `path`: its own first, then each it imports. */
function homeOf(files: ReadonlyMap<string, string>, path: string, program: Program, name: string): string | undefined {
  return [path, ...program.imports.map((i) => resolveSpecifier(path, i.path.value) ?? '')].find((f) => f !== '' && (f === path ? declared(program) : declared(parseSource(files.get(f) ?? '').program)).includes(name));
}
const usedIn = (node: unknown): readonly string[] => [...new Set([...callExprs(node).map((c) => c.name), ...elementRefs(node).map((l) => l.value.value)])];

/** A file without an `action` or an `element`. */
function withoutShared(files: ReadonlyMap<string, string>, path: string, name: string): { readonly ok: true; readonly text: string; readonly piece: string } | { readonly ok: false; readonly why: string } {
  const source = files.get(path)!;
  const { program } = parseSource(source);
  if (entriesIn(program, name) === 'action') {
    const actions = declarationsIn(program, 'action');
    const decl = actions.findIndex((a) => a.type === 'ActionDecl' && a.name === name);
    const left = without(files, path, decl, 'action');
    return left.ok ? { ok: true, text: left.text, piece: `${declarationText(source, actions[decl]!)}\n` } : left;
  }
  const index = program.elements!.findIndex((e) => e.name === name);
  const e = program.elements![index]!;
  const left = replaceInSource(source, { kind: 'file', what: 'element', index, node: null });
  return left.ok ? { ok: true, text: left.text, piece: `${source.slice(e.span.start.offset, e.span.end.offset).trimEnd()}\n` } : { ok: false, why: left.reason };
}

/**
 * **An `action` or an `element` to another file** (`M282`), and every file that uses it imports the new
 * one. An import that is needed for nothing else goes, and so does a file left with nothing in it.
 */
export function planMoveShared(files: ReadonlyMap<string, string>, from: string, name: string, to: string): RefactorPlan {
  const refusals: string[] = [];
  const done = (edits: readonly FileEdit[] = [], removes: readonly string[] = [], importers: readonly string[] = []): RefactorPlan => ({
    op: 'moveShared', subject: from, to, importers, refusals, edits: refusals.length > 0 ? [] : edits, removes: refusals.length > 0 ? [] : removes,
  });
  const source = files.get(from);
  const home = source === undefined ? null : parseSource(source).program;
  const kind = home === null ? null : entriesIn(home, name);
  if (home === null || kind === null) { refusals.push(`there is nothing called \`${name}\` in ${from} any more`); return done(); }
  if (from === to) refusals.push('that is where it already is');
  if (!to.endsWith('.tflw')) refusals.push('a file of shared steps has to end in `.tflw`');
  if (to.split('/').some((seg) => seg === '..' || seg === '.' || seg === '')) refusals.push('that is not a path inside this project');
  const before = files.get(to) ?? '';
  const there = parseSource(before);
  if (there.diagnostics.some((d) => d.severity === 'error')) refusals.push(`${to} has a mistake in it, so nothing can be added to it yet`);
  const has = homeOf(files, to, there.program, name);
  if (has !== undefined && has !== from) refusals.push(`there is already something called \`${name}\` in ${has}`);
  const bring = new Set<string>();
  const body = kind === 'action' ? home.actions.find((a) => a.name === name)!.body : [];
  for (const n of usedIn(body)) {
    const here = homeOf(files, from, home, n);
    if (here === undefined) refusals.push(`it uses \`${n}\`, which is code of your own and is found from ${from} only`);
    else if (here === from && n !== name) refusals.push(`it uses \`${n}\`, which is in ${from} too. Move that first`);
    else {
      const over = homeOf(files, to, there.program, n);
      if (over !== undefined && over !== here) refusals.push(`\`${n}\` means something else in ${to}`);
      else if (over === undefined && here !== to) bring.add(here);
    }
  }
  if (refusals.length > 0) return done();
  const cut = withoutShared(files, from, name);
  if (!cut.ok) { refusals.push(`${from}: ${cut.why}`); return done(); }
  const moved = repointData(cut.piece, from, to);
  refusals.push(...moved.refusals);
  const put = putInto(before, moved.text, [...bring].sort().map((f) => ({ what: 'import' as const, spec: specifierFor(dirname(`/${to}`), `/${f}`) })));
  if (!put.ok) { refusals.push(`${to}: ${put.why}`); return done(); }

  const rest = parseSource(cut.text).program;
  const out = new Map<string, string>([[to, put.text], [from, cut.text]]);
  const users: string[] = [];
  for (const [path, was] of files) {
    const { program } = parseSource(was);
    const uses = path !== from ? usedIn(program).includes(name) && homeOf(files, path, program, name) === from : usedIn(rest).includes(name);
    const names = path !== from && path !== to && program.imports.some((i) => resolveSpecifier(path, i.path.value) === from);
    let text = out.get(path) ?? was;
    if (uses && path !== to) {
      users.push(path);
      const clash = (program.imports.some((i) => resolveSpecifier(path, i.path.value) === to) ? [] : declared(there.program)).find((n) => homeOf(files, path, program, n) !== undefined);
      if (clash !== undefined) { refusals.push(`${path} would have two things called \`${clash}\``); continue; }
      if (!program.imports.some((i) => resolveSpecifier(path, i.path.value) === to)) {
        const added = addRef(text, 'import', specifierFor(dirname(`/${path}`), `/${to}`));
        if (!added.ok) { refusals.push(`${path}: ${added.why}`); continue; }
        text = added.text;
      }
    }
    if ((uses && path !== from) || path === to || (names && declared(rest).length === 0)) text = withoutUnusedImport(text, path, from, rest);
    if (text !== was) out.set(path, text);
  }
  const empty = rest.tests.length + rest.hooks.length + (rest.crawls ?? []).length + declared(rest).length === 0;
  if (empty) out.delete(from);
  const edits = [...out].map(([path, text]) => ({ path, text, why: path === to ? `gets \`${name}\`` : path === from ? `\`${name}\` leaves it` : `its import of \`${name}\` now names ${to}` }));
  for (const why of validate(edits)) refusals.push(why);
  return done(edits, empty ? [from] : [], users.sort());
}

/** **Shared steps, a name for a page part, or the steps a file runs around its tests, gone** (`M282`):
 *  refused while something still needs them, and it says what. `line` is where they begin. */
export function planDeleteShared(files: ReadonlyMap<string, string>, path: string, name: string, line: number): RefactorPlan {
  const plan = (refusals: readonly string[], edits: readonly FileEdit[] = [], removes: readonly string[] = []): RefactorPlan => ({ op: 'deleteShared', subject: path, to: null, importers: [], refusals, edits, removes });
  const source = files.get(path);
  const program = source === undefined ? null : parseSource(source).program;
  const gone = plan([`${path} has changed: \`${name}\` is not where it was`]);
  if (program === null) return gone;
  const hook = program.hooks.find((h) => h.span.start.line === line);
  let left: string;
  if (hook !== undefined) {
    const less = { ...program, hooks: program.hooks.filter((h) => h !== hook) };
    const known = new Set(checkUnknownVariables(program).map((d) => d.span.start.offset));
    const lost = checkUnknownVariables(less).filter((d) => !known.has(d.span.start.offset));
    if (lost.length > 0) {
      const names = [...new Set(lost.map((d) => /[`"]([A-Za-z_]\w*)[`"]/.exec(d.message)?.[1] ?? ''))].filter((n) => n !== '');
      const who = program.tests.filter((t) => lost.some((d) => d.span.start.offset >= t.span.start.offset && d.span.end.offset <= t.span.end.offset)).map((t) => `“${t.name.value}”`);
      return plan([`${names.map((n) => `\`${n}\``).join(' and ')} ${names.length === 1 ? 'is' : 'are'} made by these steps and read by ${who.length === 0 ? 'other steps around the tests' : who.slice(0, 3).join(', ')}${who.length > 3 ? ` and ${who.length - 3} more` : ''}`]);
    }
    const cut = without(files, path, declarationsIn(program).indexOf(hook));
    if (!cut.ok) return plan([`${path}: ${cut.why}`]);
    left = cut.text;
  } else {
    const kind = entriesIn(program, name);
    const at = kind === 'action' ? program.actions.find((a) => a.name === name) : program.elements?.find((e) => e.name === name);
    if (at?.span.start.line !== line) return gone;
    const users = [...files].filter(([p, text]) => { const q = parseSource(text).program; return usedIn(q).includes(name) && homeOf(files, p, q, name) === path; }).map(([p]) => p);
    if (users.length > 0) return { ...plan([`\`${name}\` is still in use, in ${users.join(', ')}`]), importers: users };
    const cut = withoutShared(files, path, name);
    if (!cut.ok) return plan([`${path}: ${cut.why}`]);
    left = cut.text;
  }
  const rest = parseSource(left).program;
  const empty = rest.tests.length + rest.hooks.length + (rest.crawls ?? []).length + declared(rest).length === 0;
  const edits: FileEdit[] = empty ? [] : [{ path, text: left, why: `\`${name}\` leaves it` }];
  // Nothing uses the file any more, so its imports would name a file that is not there.
  if (empty) for (const p of importersOf(files, path)) edits.push({ path: p, text: withoutUnusedImport(files.get(p)!, p, path, rest), why: `its import of ${path} goes` });
  const refusals = validate(edits);
  return plan(refusals, refusals.length > 0 ? [] : edits, empty && refusals.length === 0 ? [path] : []);
}

export type When = 'before file' | 'before' | 'after' | 'after file';
/** **Steps around the tests of a file** (`M282`), begun with one line to change. They go after the ones
 *  there are, or above the first test. */
export function planAddSteps(files: ReadonlyMap<string, string>, path: string, when: When): RefactorPlan {
  const plan = (refusals: readonly string[], edits: readonly FileEdit[] = []): RefactorPlan => ({ op: 'addSteps', subject: path, to: null, importers: [], refusals, edits, removes: [] });
  const source = files.get(path);
  if (source === undefined) return plan([`${path} is not a file in this project`]);
  const { program, diagnostics } = parseSource(source);
  if (diagnostics.some((d) => d.severity === 'error')) return plan([`${path} has a mistake in it, so nothing can be added to it yet`]);
  const block = `${when}\n  log "${when === 'before file' ? 'before the first test' : when === 'after file' ? 'after the last test' : `${when} each test`}"`;
  const textOf = (d: Parameters<typeof declarationText>[1]): string => declarationText(source, d);
  const last = [...program.hooks].sort((a, b) => a.span.start.offset - b.span.start.offset).at(-1);
  const first = [...program.tests, ...(program.crawls ?? []), ...program.actions].sort((a, b) => a.span.start.offset - b.span.start.offset)[0];
  const at = last !== undefined ? source.indexOf(textOf(last)) + textOf(last).length : first !== undefined ? source.indexOf(textOf(first)) : source.length;
  const joined = last !== undefined ? `${source.slice(0, at)}\n\n${block}${source.slice(at)}` : `${source.slice(0, at)}${block}\n\n${source.slice(at)}`;
  const f = format(joined);
  const edits = [{ path, text: f.ok ? f.formatted : joined, why: 'gets steps around its tests' }];
  const refusals = validate(edits);
  return plan(refusals, refusals.length > 0 ? [] : edits);
}
