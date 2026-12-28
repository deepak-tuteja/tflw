// The printer's gate — `M200` `A0-1` (`D1046` as amended, `D1048`).
//
// WHY THIS IS PER NODE AND NOT PER FILE. `D1046` originally named a whole-file round trip,
// `format(print(parse(src))) === format(src)`, over the corpus. The census in
// PLAN_M200_UI_AUTHORING.md §1 measured what that would actually examine: **zero of 652 files**,
// and it stays zero until roughly the twentieth most common node type, because the four
// commonest node types are `StringLit`, `Matcher`, `ExpectStmt` and `Field` — so every file in
// the corpus carries assertion and literal machinery whatever it is for, and the median file
// carries twelve distinct node types. A gate whose loop skips its entire input and reports
// success is the failure this repository keeps a ledger for (`M141`, `M168`). So the property is
// asked of each node instead: print it, wrap it in the smallest source that can hold it,
// re-parse, and compare the two trees with spans stripped.
//
// IT COMPARES TREES, NOT BYTES, AND THAT IS THE POINT. The printer may legitimately write `2m`
// where the file said `120s`, or `to 50 for 30s` where the file said `hold 50 for 30s` — the
// workload nodes store bare milliseconds and a `mode`, so both spellings parse to the identical
// node and nothing has been lost. A byte comparison would fail on a difference with no meaning;
// a tree comparison fails exactly when a field is dropped, which is the defect that matters,
// because a printer that silently drops a field emits source that still parses, still runs and
// still passes while testing something the author never asked for.
//
// IT REPORTS ITS OWN COVERAGE. Every run prints how many nodes of each kind it checked and how
// many it refused. A run that checks nothing fails.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tflwFiles } from '../../../scripts/tflw-corpus.mjs';
import { parseSource, print, PRINTABLE, CONTEXT_BOUND, REFUSES_BY_CONSTRUCTION, format } from '../src/index.js';
import { STEP_KEYWORDS } from '../src/spec-data.js';
import { RETIRED_STATEMENT_KEYWORDS } from '../src/parser.js';
import type { ActionDecl, FillFormStmt, HookDecl, Node, Program, Step, Subject, TestDecl, Value } from '../src/index.js';
import { SYNTHETIC, buildTest } from '../src/build.js';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..', '..', '..');
const siblingRoot = resolve(repoRoot, '..', 'testFlow-tests');

/**
 * **THIS GATE'S CORPUS WAS THE OTHER REPOSITORY, AND UNTIL `A4-1` NOTHING SAID SO** (`M200-05`).
 * `M201` is the repair (`D1056`), and it changes what the word "corpus" means in this file.
 *
 * `A4-1` found this gate walking `repoRoot` **and** `siblingRoot`, with every number `D1048`'s
 * ratchet pinned — `ExpectStmt` 2987, `Locator` 2158 — being a measurement of `testFlow-tests`
 * taken on a developer machine that happens to have both trees. CI has one tree by decision
 * (`D710` refuses a sibling checkout; `D511` fixes the merge order), so the first push would have
 * met those floors at roughly 1% of their pin. `A4-1` mitigated it with two declared tiers, both
 * pinned; `M201` removes the reason the borrowing started, which is that this repository had no
 * printer corpus of its own.
 *
 * It has one now: `__fixtures__/printer-corpus/`, authored against the printer's declared sets
 * rather than harvested from whatever somebody happened to write, which is the distinction
 * `§2.1` of the plan turns on. A harvested corpus measures usage. `SpikeUsersWorkload` and
 * `StepUsersWorkload` are the proof it is the wrong instrument for coverage: declared `PRINTABLE`,
 * with printers and parser branches, and present in **neither** working tree, so no gate had ever
 * run them anywhere.
 *
 * So there are two sets of files now, and they are not tiers — they have different jobs:
 *
 *   · **`corpus(repoRoot)` is THE CORPUS.** Every counting claim in this file is made about it and
 *     only it: the per-kind floors, the whole-file floor, the 116-of-116 completeness gate. It is
 *     present on every machine and in CI, so those numbers are the same everywhere.
 *   · **`extras()` is the sibling when it happens to be there.** 37,934 real nodes, worth more as
 *     round-trip pressure than anything authored — so the *correctness* claims still run over them
 *     (prints, re-parses to the same tree, `format` leaves it alone). **No floor and no coverage
 *     claim rests on them.** A machine without the sibling gets the same verdict, more slowly
 *     arrived at.
 *
 * That is `D874`'s shape (*every guard declares the corpus it reads*) with the declaration made
 * once rather than per tier. `TFLW_PRINT_CORPUS=repo` is retired and `TFLW_PRINT_EXTRAS=off`
 * replaces it: the old variable chose between two tiers with different pinned numbers, so the two
 * runs could not be compared; the new one drops the extras from runs that must agree, which makes
 * "no claim rests on the sibling" a thing you run rather than a thing this docblock says.
 */
const corpusFiles = (): string[] => corpus(repoRoot);
/**
 * The sibling's files, when this machine has them. Pressure, never a number.
 *
 * `TFLW_PRINT_EXTRAS=off` drops them, and **that must change no verdict** — which is the whole
 * claim `M201` makes and therefore has to be runnable rather than asserted in prose. It replaces
 * `A4-1`'s `TFLW_PRINT_CORPUS=repo`, and the difference is the point: that variable selected
 * between two tiers with **different pinned numbers**, so the two runs were not comparable. This
 * one selects between two runs that must agree, so comparing them is the test.
 */
const extras = (): string[] =>
  process.env.TFLW_PRINT_EXTRAS === 'off' ? [] : corpus(siblingRoot);
const allFiles = (): string[] => [...corpusFiles(), ...extras()];

/* One walker for the whole repository (`M215-01`, `D1274`). This was one of five copies, each
   carrying its own skip list and its own dot-prefix guard; unifying them was measured to return
   the same 22 files, set-identical, from every shape. */
function corpus(root: string): string[] {
  return tflwFiles(root);
}

/** The compare primitive `migrate.test.ts` already uses for "these two sources mean the same". */
function stripSpans(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(stripSpans);
  if (node && typeof node === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node)) {
      // `nameSpan` (`ElementDecl`, `M247` `D`) is a position like `span` and moves the same way when
      // the printer drops a comment above the declaration, so it is not part of what "the same
      // program" means either.
      if (k === 'span' || k.endsWith('Span')) continue;
      out[k] = stripSpans(v);
    }
    return out;
  }
  return node;
}

/**
 * The kinds asked directly. Every other printable kind — `Matcher`, `StatusSubject`, `PathExpr`,
 * `ApiHeader`, the five literals — is a child of one of these and is compared transitively,
 * because the comparison is deep: a field dropped inside a nested `StringLit` reddens its
 * parent's assertion. Listing them here as well would test the same bytes twice through a
 * flimsier wrapper.
 */
const WORKLOADS = [
  'RampUsersWorkload', 'RampRpsWorkload', 'HoldUsersWorkload', 'HoldRpsWorkload',
  'StepUsersWorkload', 'StepRpsWorkload', 'SpikeUsersWorkload', 'SpikeRpsWorkload',
  'SharedIterationsWorkload', 'PerVuIterationsWorkload',
] as const;
const ASKED = new Set<string>(['TestDecl', 'CrawlDecl', 'ApiStep', 'ExpectStmt', 'PauseStmt', 'ThresholdDecl', 'LetStmt', 'WaitUntilApiStmt', 'CaptureStmt', 'CallStmt', 'LogStmt', 'Locator', 'OpenStmt', 'ClickStmt', 'FillStmt', 'WithinBlock', 'ImportDecl', 'UseDecl', 'HookDecl', 'ActionDecl', 'GiveStmt', 'FillFormStmt', 'SelectStmt', 'TickStmt', 'UntickStmt', 'ScreenshotStmt', 'WaitUntilUiStmt', 'StubStmt', 'DropFileStmt', 'HoverStmt', 'DragStmt', 'ScrollStmt', 'PressStmt', 'AcceptDialogStmt', 'DismissDialogStmt', 'SwitchToTabStmt', 'SwitchToNewTabBlock', 'CloseTabStmt', 'DownloadBlock', ...WORKLOADS]);

/** Wrap printed text in the smallest source that can hold it, and say where to find it again. */
function reparse(node: Node, text: string): Node | null {
  if (node.type === 'TestDecl') {
    const program = parseSource(wrap(node, text)).program;
    return program.tests.length === 1 ? program.tests[0]! : null;
  }
  if (node.type === 'CrawlDecl') {
    // `Program.crawls` is absent-when-empty by design (`ast.ts`), so "no crawls" and "one crawl"
    // are different SHAPES, not just different lengths.
    const crawls = parseSource(wrap(node, text)).program.crawls;
    return crawls && crawls.length === 1 ? crawls[0]! : null;
  }
  // `A4-2` — the file header. Each lands in its own `Program` array, and each array must hold
  // exactly one, which is what makes "the printer emitted two declarations" a failure rather than
  // a thing the comparison silently reads past.
  if (node.type === 'ImportDecl' || node.type === 'UseDecl' || node.type === 'HookDecl' || node.type === 'ActionDecl') {
    const p = parseSource(wrap(node, text)).program;
    const found =
      node.type === 'ImportDecl' ? p.imports :
      node.type === 'UseDecl' ? p.uses :
      node.type === 'HookDecl' ? p.hooks : p.actions;
    return found.length === 1 ? found[0]! : null;
  }
  const program = parseSource(wrap(node, text)).program;
  const host: TestDecl | undefined = program.tests[0];
  if (!host) return null;
  if (node.type === 'Locator') {
    const stmt = host.body.length === 1 ? host.body[0]! : null;
    return stmt && stmt.type === 'ClickStmt' ? (stmt as unknown as { locator: Node }).locator : null;
  }
  if (WORKLOADS.includes(node.type as (typeof WORKLOADS)[number])) return host.workload;
  if (node.type === 'ThresholdDecl') return host.thresholds.length === 1 ? host.thresholds[0]! : null;
  return host.body.length === 1 ? host.body[0]! : null;
}

function collect(program: Program): Node[] {
  const found: Node[] = [];
  const visit = (n: unknown): void => {
    if (Array.isArray(n)) { for (const x of n) visit(x); return; }
    if (!n || typeof n !== 'object') return;
    const node = n as Node & Record<string, unknown>;
    if (typeof node.type === 'string' && node.span && ASKED.has(node.type)) found.push(node);
    for (const [k, v] of Object.entries(node)) { if (k !== 'span') visit(v); }
  };
  visit(program);
  return found;
}

interface Tally { checked: number; refused: number; }

/** The source the gate re-parses a printed node from — also what the format-fixpoint claim below
 *  formats, so the two claims are made about the same bytes. */
// `A4-2` adds four: the file header is all top-level, so none of it may be indented into a host
// `test`. `GiveStmt` is the exception in the family — it is a STEP, legal in a test, an action and
// a hook alike (measured), so it takes the ordinary wrapper.
const ROOTS = new Set<string>(['TestDecl', 'CrawlDecl', 'ImportDecl', 'UseDecl', 'HookDecl', 'ActionDecl']);

/** Kinds that print as a fragment of a line rather than as a line — `A3-1`. */
const INLINE = new Set<string>(['Locator']);

/** `A2-2`: a crawl is the second printable ROOT this gate has seen. Everything else is a step and
 *  needs a host `test` around it; a root stands alone and must not be indented into one. */
function wrap(node: Node, text: string): string {
  if (ROOTS.has(node.type)) return text + '\n';
  // `A3-1`: a THIRD shape. A root stands alone, a statement needs a host `test`, and a `Locator`
  // needs a host STATEMENT as well — it has no standalone spelling in the grammar at all. `click`
  // is the host because it takes a bare locator and nothing else, so the re-parsed `ClickStmt`
  // carries the locator and no field the printer could have got right by accident; verified
  // against all six kinds, `button`/`field`/`text`/`list`/`css`/`xpath`, before it was relied on.
  if (node.type === 'Locator') return `test "wrapper"\n  click ${text}\n`;
  return `test "wrapper"\n${text}\n`;
}

test('every printable node in the corpus re-parses to the node it was printed from', () => {
  const files = corpusFiles();
  // A claim about THIS repository's corpus, which every machine and CI both have. It was
  // `tier() === 'both' ? 100 : 4` until `M201` `S4`, and the 100 was a claim about the sibling's
  // tree — the exact shape `M200-05` names.
  assert.ok(files.length >= 12, `expected this repository's printer corpus, found ${files.length} files`);
  const extra = extras();

  const tally = new Map<string, Tally>();
  /** The extras' counters, kept apart so nothing here can be read as a claim about them. */
  const pressure = new Map<string, Tally>();
  const refusals = new Map<string, number>();
  const mismatches: string[] = [];
  const unstable: string[] = [];
  let filesRead = 0;
  let extraFilesRead = 0;
  let extraNodes = 0;

  for (const file of [...files, ...extra]) {
    // **The corpus is counted; the extras are only pressed.** Both halves are printed, re-parsed
    // and compared — a mismatch anywhere is a mismatch — but only in-repo nodes reach `tally`,
    // which is what the floors below read. That is the whole of `M201` `S4`: the numbers this
    // file pins are numbers CI can reach.
    const inCorpus = !file.startsWith(siblingRoot);
    const source = readFileSync(file, 'utf8');
    const { program, diagnostics } = parseSource(source);
    // A file the parser itself rejects holds recovery nodes, not authored ones.
    if (diagnostics.some((d) => d.severity === 'error')) continue;
    if (inCorpus) filesRead += 1; else extraFilesRead += 1;

    for (const node of collect(program)) {
      if (!inCorpus) extraNodes += 1;
      const into = inCorpus ? tally : pressure;
      const t = into.get(node.type) ?? { checked: 0, refused: 0 };
      into.set(node.type, t);
      // `A3-1`: a locator is an INLINE fragment, not a line — its host `click ` already carries
      // the indentation, so asking for level 1 would print `  click   button "Sign in"`.
      const printed = print(node, { indent: ROOTS.has(node.type) || INLINE.has(node.type) ? 0 : 1 });
      if (!printed.ok) {
        t.refused += 1;
        const reason = printed.reason ?? 'unknown';
        refusals.set(reason, (refusals.get(reason) ?? 0) + 1);
        continue;
      }
      const back = reparse(node, printed.text);
      if (!back) {
        mismatches.push(`${file}: ${node.type} printed as\n${printed.text}\n  …which did not re-parse to one node`);
        continue;
      }
      try {
        assert.deepEqual(stripSpans(back), stripSpans(node));
        t.checked += 1;
      } catch {
        mismatches.push(`${file}: ${node.type} printed as\n${printed.text}\n  …which re-parsed to a different node`);
        continue;
      }
      // AND IT HAS TO BE WHAT `format` WOULD ALREADY HAVE WRITTEN, over the whole corpus rather
      // than over one example. Every write path runs `format()` over the spliced result and
      // `insertIntoSource` refuses rather than corrects when that is not a fixpoint, so a printer
      // whose house style differs from the formatter's makes every insertion fail — and the tree
      // comparison above is structurally blind to it, because two spellings of the same node are
      // the same node. This is the `A0-1` tags-on-one-line finding asked as a property instead of
      // remembered as an anecdote.
      const source = wrap(node, printed.text);
      const formatted = format(source);
      if (!formatted.ok || formatted.formatted !== source) {
        unstable.push(`${file}: ${node.type} printed as\n${printed.text}\n  …which \`format\` rewrites to\n${formatted.ok ? formatted.formatted : formatted.reason}`);
      }
    }
  }

  const rows = [...tally.entries()].sort((a, b) => b[1].checked - a[1].checked);
  const total = rows.reduce((n, [, t]) => n + t.checked, 0);
  const pressed = [...pressure.values()].reduce((n, t) => n + t.checked, 0);
  console.log(
    `\n  printer coverage — ${filesRead} corpus files, ${total} nodes round-tripped` +
    (extraFilesRead > 0
      ? `  (+ ${extraFilesRead} sibling files, ${pressed} of ${extraNodes} nodes, pressure only — no floor reads them)`
      : '  (the sibling is not checked out here; the numbers below are unchanged by that)') + '\n',
  );
  for (const [kind, t] of rows) console.log(`    ${kind.padEnd(26)} ${String(t.checked).padStart(6)} checked  ${String(t.refused).padStart(6)} refused`);
  if (refusals.size > 0) {
    console.log('\n  refused, by reason:');
    for (const [reason, n] of [...refusals.entries()].sort((a, b) => b[1] - a[1])) console.log(`    ${String(n).padStart(6)}  ${reason}`);
  }
  console.log('');

  // A gate that examined nothing is a failed gate, not a passed one.
  assert.ok(total > 0, 'the printer round-tripped no nodes at all');

  // **`D1048`'S RATCHET, WHICH `D1048` SAID EXISTED AND DID NOT** — *"the per-node gate's coverage
  // count is pinned by a test, so it can only rise: a round that stops printing a kind it printed
  // before goes red."* Until `A3-1` the only pin was `total > 0` above, so the claim was true of
  // nothing: a kind could leave `ASKED`, or lose its printer, and this gate would report a smaller
  // number and pass. Found by a mutation — removing `Locator` from `ASKED` survived the whole
  // suite, because the narrow test below still passed while the 2,158-node claim silently stopped
  // being made.
  //
  // **`M201` `S4` REPLACES THE TABLE WITH A CLAIM ASKED OF THE DECLARED SET**, which is `A4-5`'s
  // move one level further in. `A3-1` through `A4-4` maintained a hand-written floor per kind, in
  // two copies after `A4-1` — `FLOOR_BOTH` and `FLOOR_REPO`, one per tier — and every one of those
  // numbers was a measurement of two working trees on one day. Now that the corpus is authored
  // here against the printer's own sets, the ratchet's real subject can be stated directly:
  //
  //   1. **every kind this gate asks for is checked at least once**, derived from `ASKED` rather
  //      than from a list beside it, so a kind added to `ASKED` needs no second edit and a kind
  //      that stops round-tripping reddens on the row it stopped;
  //   2. **nothing is refused**, over corpus and extras alike — `A4-4` took the refusal census to
  //      empty and this is where that stays true;
  //   3. a volume floor, which is the one thing a derived claim cannot make: a corpus that loses
  //      most of its fixtures still satisfies (1) and (2) with one node each.
  //
  // What is deliberately NOT kept is a floor over the sibling. A number like `ExpectStmt: 2987` is
  // a claim about `testFlow-tests`, and making claims about another repository is the defect
  // (`M200-05`), not the mitigation.
  const unchecked = [...ASKED].filter((k) => (tally.get(k)?.checked ?? 0) === 0).sort();
  assert.deepEqual(
    unchecked,
    [],
    `\n${unchecked.length} kind(s) this gate asks for were never round-tripped by the corpus:\n  ${unchecked.join('\n  ')}\n` +
    `  (a kind in ASKED with no fixture is a claim nothing checks — add one to __fixtures__/printer-corpus/)\n`,
  );
  const refusedKinds = [...tally.entries()].filter(([, t]) => t.refused > 0).map(([k, t]) => `${k}: ${t.refused}`);
  assert.deepEqual(refusedKinds, [], `\nthe printer refused nodes it is declared able to write:\n  ${refusedKinds.join('\n  ')}\n`);
  // **AN EQUALITY, AND THAT IS `M201`'s SHARPEST EDIT** (`D1058`). Every previous version of this pin was a
  // floor, on the reasoning that coverage rising should need no edit. `M200-05` is what a floor
  // costs: **a floor is blind in exactly one direction — that the gate read MORE than it claimed**
  // — and that is the direction the defect ran, which is why it survived four slices that each
  // *added* a floor row. An equality is blind in neither. It is the headcount gate's rule applied
  // here (`verify-test-counts`' `EXPECTED`): the number moves in the change that moves the corpus,
  // with the reason on the row, and a number that moves on its own is a defect by definition.
  //
  // `M201` `S4`: **283 nodes over 12 files**, this repository's own, on every machine and in CI.
  // `M203` `S3` — the doors corpus (`__fixtures__/doors-corpus/`, 2 files, 8 tests + 1 crawl) joined this repository's corpus: 12 -> 14 files and 283 -> 322 nodes. It is authored for the DOOR claim, not this one
  // (`lenses.test.ts`), but it is `.tflw` in this repository so the printer's corpus reads it like any
  // other — which is the point of `D1056`'s one-corpus rule and is why these two numbers moved in the
  // same commit that wrote the files.
  // `M203` `S4` — the example project (`examples/storefront/tests/`, 4 files, 11 tests + 1 crawl) joined this repository's corpus: 14 -> 18 files and 322 -> 383 nodes.
  // `M216` — `examples/storefront/tests/checkout.tflw` joined the corpus: 18 -> 19 files and 383 -> 424 nodes. Its bodies
  // are written on ONE line each and that is why the file count and the round-trip count below move
  // together — a multi-line body parses but `print` collapses it, so a pretty-printed body here
  // would have made this the one file in the repository that does not round-trip whole.
  // `M234` `C` — the example gained seven files, the browser half of the language and a page to
  // write it against: 19 -> 26 files and 424 -> 560 nodes. The corpus there is now an equality
  // against what the PRINTER can emit (`exampleCoverage.test.ts`), which is why this pin and that
  // one move together: they are two readings of the same widening.
  // `M240` `A` — the page fixture's two landing files, `aaa-shared.tflw` and `hook-first.tflw`:
  // 26 -> 28 files and 560 -> 577 nodes.
  // `M242` (`D1328`, `D1329`): a GraphQL body with its variables, and the two string forms. 577 -> 587.
  // `M245` (`D1343`): a three-file upload with a form field in `api.tflw` — its step and its
  // `expect`, the upload's files being context-bound and compared through their body. 587 -> 589.
  // `M246`: the signed-webhook test — the test, its two api steps and their two `expect`s. 589 -> 594.
  // `M247` `D`: `basket.tflw`'s `element savedLine` declaration — its two uses replace two `css`
  // locators one for one, so the declaration is the only new node. 594 -> 595.
  // `M247` gaps: `header.tflw`'s env-scoped skip — the test, its api step and its `expect`. 595 -> 598.
  // `G1`/`G3`: the printer corpus's concurrent race (its test, `together`, two api steps and two
  // `expect`s) and the example's `before file`, two-tabs race and the test judging it. 598 -> 618.
  // `M260-01`: `checkout.tflw`'s two idempotency keys are minted per run, one `let` each. 618 -> 620.
  // `M270`: the Grammar page's ten glances, written to show every form a section admits, so they are
  // dense in nodes by design. 620 -> 795.
  // `M277`: nine of the glances' tests sent a request and asserted nothing, which is now `TF098`; each
  // gained one `expect`, and a load glance the two rate thresholds. 795 -> 806.
  // The docs site's example project, eight tests and a crawl. 806 -> 886.
  // `suite/shared/orders.tflw`: 886 -> 891.
  const EXPECTED_NODES = 891;
  // `M270`: the Grammar page's ten glances (`packages/docs-site/src/grammar/*.tflw`), written to be
  // whole files so that this corpus, the editor and a reader's paste all read them as one: 28 -> 38.
  // The docs site's example project (`packages/docs-site/example/`): 38 -> 43.
  // The actions the guide pages share, `suite/shared/orders.tflw`: 43 -> 44.
  const EXPECTED_FILES = 44;
  assert.equal(filesRead, EXPECTED_FILES, `the corpus read ${filesRead} files, expected ${EXPECTED_FILES} — a fixture was added or lost`);
  assert.equal(total, EXPECTED_NODES, `the corpus round-tripped ${total} nodes, expected ${EXPECTED_NODES} — move the number in the change that moved the corpus`);
  assert.deepEqual(mismatches, [], `\n${mismatches.slice(0, 10).join('\n\n')}\n`);
  assert.deepEqual(unstable, [], `\n${unstable.slice(0, 10).join('\n\n')}\n`);
});

/**
 * `A4-1` — the whole-file round trip, which is `D1046`'s original wording asked in the only form
 * that examines anything.
 *
 * `D1046` named `format(print(parse(src))) === format(src)`, a BYTE property. `§1` measured what
 * that would have examined when the printer was one mode wide — zero of 652 files — and this gate
 * was written per node instead. `A4` can finally run the whole-file version, and measuring it
 * a second time (`§4h`) shows the byte wording was never the right one and never could have been:
 * **`format` preserves comments and blank lines** (`format.ts:67` and the comment branch above
 * it) **and the AST records neither**. 237 of the 260 clean files carry a comment and 243 carry a
 * blank line, so a byte property could examine **15 files** — and its failures on the other 245
 * would all be the same non-defect, a printer declining to invent prose it was never given.
 *
 * So the file property is the tree property, exactly as the node property is: print the whole
 * program, parse it back, compare with spans stripped. That fails precisely when a field is
 * dropped, which is the defect worth a gate. What the byte wording was reaching for is kept as
 * the second claim below — the printer's output is a **format fixpoint** — which is the half of
 * `format(print(…)) === format(…)` that says something about the printer rather than about the
 * author's comments, and unlike the byte property it is checkable on every file.
 */
test('every clean file in the corpus round-trips through the printer whole', () => {
  const files = [...corpusFiles(), ...extras()];
  assert.ok(corpusFiles().length >= 12, `expected this repository's printer corpus, found ${corpusFiles().length} files`);

  let eligible = 0;
  let roundTripped = 0;
  // Counted apart, because only the corpus half may carry a floor (`M201` `S4`).
  let corpusEligible = 0;
  let corpusRoundTripped = 0;
  const refusedBy = new Map<string, number>();
  const mismatches: string[] = [];
  const unstable: string[] = [];

  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    const { program, diagnostics } = parseSource(source);
    // A file the parser rejected holds recovery nodes, not authored ones — and this is also why
    // `MalformedStep` can never reach this gate: the parser emits one only where it has already
    // raised an error (`§4h`), so all 24 occurrences sit in files skipped on this line.
    if (diagnostics.some((d) => d.severity === 'error')) continue;
    const declared =
      program.imports.length + program.uses.length + program.actions.length +
      program.hooks.length + program.tests.length + (program.crawls?.length ?? 0);
    // A file of nothing but comments parses to an empty program and would "round-trip" as the
    // empty string. Counting that would inflate the ratchet with files the printer never touched.
    if (declared === 0) continue;
    const inCorpus = !file.startsWith(siblingRoot);
    eligible += 1;
    if (inCorpus) corpusEligible += 1;

    const printed = print(program, { indent: 0 });
    if (!printed.ok) {
      const reason = printed.reason ?? 'unknown';
      refusedBy.set(reason, (refusedBy.get(reason) ?? 0) + 1);
      continue;
    }
    const text = printed.text + '\n';

    const back = parseSource(text);
    if (back.diagnostics.some((d) => d.severity === 'error')) {
      mismatches.push(`${file}: printed source does not parse —\n  ${back.diagnostics.filter((d) => d.severity === 'error').map((d) => `${d.code} line ${d.span.start.line}: ${d.message}`).join('\n  ')}`);
      continue;
    }
    try {
      assert.deepEqual(stripSpans(back.program), stripSpans(program));
      roundTripped += 1;
      if (inCorpus) corpusRoundTripped += 1;
    } catch {
      mismatches.push(`${file}: printed whole, re-parsed to a different program`);
      continue;
    }

    // The second claim: what the printer wrote is what `format` would already have written. Over
    // a whole file this is stronger than the per-node version — it covers the blank lines between
    // declarations and the indentation of every nested block at once, neither of which any single
    // node's wrapper can exercise.
    const formatted = format(text);
    if (!formatted.ok || formatted.formatted !== text) {
      unstable.push(`${file}: \`format\` rewrites the printer's own output`);
    }
  }

  console.log(
    `\n  whole-file round trip — ${roundTripped} of ${eligible} files printed and re-parsed to the same program` +
    ` (${corpusRoundTripped} of ${corpusEligible} from the corpus, the rest pressure)\n`,
  );
  if (refusedBy.size > 0) {
    console.log('  refused, by reason — this census is `A4`\'s worklist:');
    for (const [reason, n] of [...refusedBy.entries()].sort((a, b) => b[1] - a[1])) console.log(`    ${String(n).padStart(4)}  ${reason}`);
    console.log('');
  }

  assert.deepEqual(mismatches, [], `\n${mismatches.slice(0, 10).join('\n')}\n`);
  assert.deepEqual(unstable, [], `\n${unstable.slice(0, 10).join('\n')}\n`);

  // **AN EQUALITY, NOT A FLOOR** (`D1058`), and that is `M201` `S4`'s one real strengthening. `A4-4` took
  // this to 260 of 260 and pinned 260, which is a floor over a corpus — it falls to a number
  // whenever the corpus changes size, and on a machine without the sibling it had to fall to 6.
  // *Every eligible file round-trips* is the same claim with the corpus factored out: it reads
  // identically here, in CI, and on any tree this is ever pointed at, and it goes red on the first
  // file the printer cannot write rather than on the 261st.
  assert.equal(
    roundTripped,
    eligible,
    `${eligible - roundTripped} of ${eligible} eligible files did not round-trip whole`,
  );
  // And the corpus half is pinned by equality for the reason above: a floor here is satisfied by
  // the extras the moment anything confuses the two counters, which is exactly how `M200-05` hid.
  // `M201` `S4`: 6 -> **12** — 15 files, 3 of them the `migrate-corpus` fixtures the parser
  // rejects by design.
  // `M203` `S3` — the doors corpus (`__fixtures__/doors-corpus/`, 2 files, 8 tests + 1 crawl) joined this repository's corpus: 12 -> 14.
  // `M203` `S4` — the example project (`examples/storefront/tests/`, 4 files, 11 tests + 1 crawl) joined this repository's corpus: 14 -> 18.
  // `M216` — `examples/storefront/tests/checkout.tflw`: 18 -> 19.
  // `M234` `C` — the example's seven new files, every one of which round-trips whole: 19 -> 26.
  // `M240` `A` — the same two files, both round-tripping whole: 26 -> 28.
  // `M270` — the Grammar page's ten glances, every one round-tripping whole: 28 -> 38.
  // The docs site's example project, every file round-tripping whole: 38 -> 43.
  // `suite/shared/orders.tflw`: 43 -> 44.
  const EXPECTED_CORPUS_FILES = 44;
  assert.equal(
    corpusRoundTripped,
    EXPECTED_CORPUS_FILES,
    `${corpusRoundTripped} of ${corpusEligible} corpus files round-tripped, expected ${EXPECTED_CORPUS_FILES}`,
  );
});

/**
 * `A4-1` — the span sort, asserted directly, because the round trip above is structurally blind
 * to it: the arrays rebuild identically whatever order the declarations were emitted in, so a
 * printer that sorted every file into canonical order would pass every gate in this file.
 *
 * 3 of the 260 corpus files are written out of canonical order, and all three are the sibling's —
 * so a gate that only *counted* would have been green on the box and in CI and red on a machine
 * with both trees, which is the worst shape a gate can have (`§4h`). This asks the property of a
 * fixture instead, where it holds on every machine.
 */
test('a whole file prints in the order it was written, not in the AST array order', () => {
  // `test` and `crawl` are the two printable roots at `A4-1`, so the fixture is built from those:
  // a crawl BETWEEN two tests, which is one of the three real corpus files this rule is for
  // (`tflw-acceptance/security/spider.tflw`). `A4-2` gives `import`/`use`/`action`/`before` a
  // printer, and this fixture grows to carry a hook after the first test at the same time.
  const source = [
    'test "first"',
    '  api GET /a',
    '  expect status equals 200',
    '',
    'crawl "between"',
    '  seed openapi "/openapi.json"',
    '',
    'test "second"',
    '  api GET /b',
    '  expect status equals 200',
    '',
  ].join('\n');

  const { program, diagnostics } = parseSource(source);
  assert.deepEqual(diagnostics.filter((d) => d.severity === 'error'), [], 'the fixture must parse clean');
  // The AST really does hold them in two arrays — without this the test could pass by accident on
  // a `Program` that had kept one ordered list all along.
  assert.equal(program.tests.length, 2);
  assert.equal(program.crawls?.length, 1);

  const printed = print(program, { indent: 0 });
  assert.ok(printed.ok, printed.ok ? '' : printed.reason);

  const order = printed.text
    .split('\n')
    .filter((l) => /^(test|crawl) /.test(l))
    .map((l) => l.split(' ')[0]);
  assert.deepEqual(order, ['test', 'crawl', 'test'],
    `the file's own order was not preserved — array order would be test, test, crawl:\n${printed.text}`);
});

/**
 * `A4-1` — the blank lines between declarations, asserted directly for the reason `A0-1` had to
 * assert tags-on-one-line: **both gates in this file are blind to layout.** The round trip
 * compares trees, and two layouts of the same program are the same tree; the `format` fixpoint
 * accepts whatever the printer wrote, because `format` preserves blank lines rather than imposing
 * them (`format.ts:67`). Two mutations proved it — running every declaration together, and forcing
 * a blank line where the corpus groups one-liners — and both survived the whole suite.
 *
 * So the convention is a claim this file makes on its own.
 */
test('a printed file separates its declarations with exactly one blank line', () => {
  const source = [
    'import "./a.tflw"',
    'import "./b.tflw"',
    'use "./helpers.ts"',
    '',
    'test "first"',
    '  api GET /a',
    '  expect status equals 200',
    '',
    'test "second"',
    '  api GET /b',
    '  expect status equals 200',
    '',
  ].join('\n');
  const { program, diagnostics } = parseSource(source);
  assert.deepEqual(diagnostics.filter((d) => d.severity === 'error'), [], 'the fixture must parse clean');

  const printed = print(program, { indent: 0 });
  assert.ok(printed.ok, printed.ok ? '' : printed.reason);
  const lines = printed.text.split('\n');

  // `A4-2`'s half: consecutive one-line declarations are grouped with nothing between them.
  assert.deepEqual(lines.slice(0, 3), ['import "./a.tflw"', 'import "./b.tflw"', 'use "./helpers.ts"'],
    `the one-line declarations were not grouped:\n${printed.text}`);
  // …and every other declaration has exactly one blank line in front of it.
  for (const [i, line] of lines.entries()) {
    if (i === 0 || !line.startsWith('test ')) continue;
    assert.equal(lines[i - 1], '', `\`${line}\` has no blank line before it:\n${printed.text}`);
    assert.notEqual(lines[i - 2], '', `\`${line}\` has two blank lines before it:\n${printed.text}`);
  }
});

/**
 * `A4-1` — a program built rather than parsed carries `SYNTHETIC` spans, all equal, so the stable
 * sort must be a no-op and the arrays' own order must survive. This is the other half of the rule
 * and it cannot be read off the corpus, which contains no built program at all.
 */
test('a program whose spans are all synthetic prints in array order', () => {
  const one = buildTest({ name: 'one', tags: [], workload: null, thresholds: [], body: [] });
  const two = buildTest({ name: 'two', tags: [], workload: null, thresholds: [], body: [] });
  assert.ok(one.ok && two.ok, 'the fixture must build');

  const program: Program = {
    type: 'Program', imports: [], uses: [], actions: [], hooks: [],
    tests: [one.node, two.node], span: SYNTHETIC,
  };
  const printed = print(program, { indent: 0 });
  assert.ok(printed.ok, printed.ok ? '' : printed.reason);
  assert.deepEqual(
    printed.text.split('\n').filter((l) => l.startsWith('test ')),
    ['test "one"', 'test "two"'],
    `array order was not preserved for a built program:\n${printed.text}`,
  );
});

/**
 * `A4-2` — the file header's spellings, asserted where the corpus cannot assert them.
 *
 * The whole-file round trip covers most of this transitively, but two of these would have been
 * caught late and confusingly: `before each` parses as `TF010` rather than as a hook, and
 * `action foo` without parentheses is `TF010` too. Both were live traps — `A4-1`'s first fixture
 * was rejected for exactly the first one — so they are named here rather than left to a diff on a
 * 260-file census.
 */
test('the file header round-trips in all four hook forms and both action shapes', () => {
  const source = [
    'import "./shared/helpers.tflw"',
    'use "./helpers.ts"',
    '',
    // All four hook spellings. `each` is written by writing NOTHING — it is the scope you get.
    'before',
    '  log "before each test"',
    '',
    'before file',
    '  log "once, first"',
    '',
    'after',
    '  log "after each test"',
    '',
    'after file',
    '  log "once, last"',
    '',
    // The parameter list is mandatory even when empty, and 13 of the corpus's 22 actions are this.
    'action root()',
    '  log "no parameters"',
    '',
    // A multi-word name — 16 of 22 — with parameters and a `give`.
    'action create order(name, size)',
    '  let id = "{name}-{size}"',
    '  give id',
    '',
    'test "uses them"',
    '  api GET /a',
    '  expect status equals 200',
    '',
  ].join('\n');

  const { program, diagnostics } = parseSource(source);
  assert.deepEqual(diagnostics.filter((d) => d.severity === 'error'), [], 'the fixture must parse clean');
  assert.equal(program.hooks.length, 4);
  assert.equal(program.actions.length, 2);

  const printed = print(program, { indent: 0 });
  assert.ok(printed.ok, printed.ok ? '' : printed.reason);

  // Asserted on the DECLARATION lines, not on the whole text: the first draft asked whether the
  // printed file contained `before each` anywhere, and the fixture's own `log "before each test"`
  // answered yes. A substring is not a rule unless it is taken from the right lines.
  const headers = printed.text.split('\n').filter((l) => l !== '' && !l.startsWith(' '));
  assert.deepEqual(headers, [
    'import "./shared/helpers.tflw"',
    'use "./helpers.ts"',
    // `each` is written by writing NOTHING — `before each` is `TF010`, not a second spelling.
    'before',
    'before file',
    'after',
    'after file',
    // The parameter list is mandatory even when empty.
    'action root()',
    'action create order(name, size)',
    'test "uses them"',
  ], `the header's own lines:\n${printed.text}`);

  const back = parseSource(printed.text + '\n');
  assert.deepEqual(back.diagnostics.filter((d) => d.severity === 'error'), [], `the printed header did not parse back:\n${printed.text}`);
  assert.deepEqual(stripSpans(back.program), stripSpans(program));
});

/**
 * `A4-2` — the empty-block refusals, which **the corpus cannot reach**: it holds 0 hooks and 0
 * actions with an empty body, so the whole-file gate would never exercise either branch. `D1046`'s
 * rule is that a printer never writes a line the parser will not read back, and `parseBlock` raises
 * `TF015` for both — so this is the same claim `printCrawl` and `printWithin` already make, asked
 * of the two kinds that arrived with this slice.
 */
test('a hook or an action with no steps refuses rather than printing a header alone', () => {
  const hook: HookDecl = { type: 'HookDecl', when: 'before', scope: 'each', body: [], span: SYNTHETIC };
  const hookResult = print(hook, { indent: 0 });
  assert.equal(hookResult.ok, false);
  assert.match(hookResult.ok ? '' : hookResult.reason ?? '', /HookDecl.*no steps/);

  const action: ActionDecl = { type: 'ActionDecl', name: 'root', params: [], body: [], span: SYNTHETIC };
  const actionResult = print(action, { indent: 0 });
  assert.equal(actionResult.ok, false);
  assert.match(actionResult.ok ? '' : actionResult.reason ?? '', /ActionDecl.*no steps/);

  // And the other refusal the AST makes possible: `name` is a plain `string`, so nothing in the
  // type stops a caller handing over something that is not a list of bare identifiers.
  const named: ActionDecl = {
    type: 'ActionDecl', name: 'create order!', params: [],
    body: [{ type: 'LogStmt', level: 'info', destination: null, message: { type: 'StringLit', value: 'x', parts: [{ kind: 'text', value: 'x' }], span: SYNTHETIC }, span: SYNTHETIC }],
    span: SYNTHETIC,
  };
  const namedResult = print(named, { indent: 0 });
  assert.equal(namedResult.ok, false);
  assert.match(namedResult.ok ? '' : namedResult.reason ?? '', /not an action name/);
});

/**
 * `A4-3` — the two claims the corpus cannot make about `fill form`.
 *
 * A form with no rows is `TF015`, so the parser answers `MalformedStep` and **no corpus file can
 * ever hold an empty `FillFormStmt`** — the branch is reachable only from a built node. And a
 * `FillFormRow` is `CONTEXT_BOUND`, the fifth member: `| "Email" | "x" |` is not a step, so there
 * is no source a printed row could be re-parsed from and the gate never asks it directly.
 *
 * What is NOT here is column alignment, and that is a measurement rather than an omission:
 * **`format` re-aligns pipe tables** (verified — it rewrites an unaligned `fill form` to the same
 * widths this printer emits), so the whole-file gate's fixpoint claim already holds the printer to
 * it. Blank lines between declarations needed their own test precisely because `format` does the
 * opposite there and preserves what it is given. One formatter, two layout decisions, two
 * different gates — which is why each was checked rather than assumed.
 */
test('a `fill form` with no rows refuses, and a row cannot be printed on its own', () => {
  const empty: FillFormStmt = { type: 'FillFormStmt', rows: [], span: SYNTHETIC };
  const emptyResult = print(empty, { indent: 1 });
  assert.equal(emptyResult.ok, false);
  assert.match(emptyResult.ok ? '' : emptyResult.reason ?? '', /FillFormStmt.*no rows/);

  // The row exists in the corpus — take a real one rather than building it, so the refusal is
  // asserted of the node the printer actually meets.
  const { program } = parseSource('test "t"\n  fill form\n    | "Email" | "a@b.c" |\n');
  const step = program.tests[0]!.body[0]!;
  assert.equal(step.type, 'FillFormStmt');
  const row = (step as FillFormStmt).rows[0]!;
  const rowResult = print(row, { indent: 2 });
  assert.equal(rowResult.ok, false);
  assert.match(rowResult.ok ? '' : rowResult.reason ?? '', /FillFormRow/);
  assert.ok(CONTEXT_BOUND.has('FillFormRow'), 'a kind that only prints through its parent is declared, not just refused');
});

/**
 * `A4-4` — the branches of the tail that **the 260-file corpus does not reach**, and only those.
 *
 * Measured rather than guessed (`.m200-scratch/probe-branches.mjs`): every other optional branch
 * these printers have is exercised by real files — `accept dialog with` 2, a ref with a method 9
 * and without 5, `wait until … for` 3 and a `timeout wait` 1, a snapshot name 5, `mask` on 5
 * statements. Writing tests for those would re-assert what the whole-file gate already checks over
 * the corpus. What it cannot check is what nobody has written: a locator-scoped `press`, a `stub`
 * with no body, and the empty blocks that do not parse at all.
 */
test('the tail`s unwritten branches print, and its empty blocks refuse', () => {
  // `press "Enter" on field "Search"` — the corpus has one `press` and it is bare.
  const pressed = parseSource('test "t"\n  press "Enter" on field "Search"\n').program.tests[0]!.body[0]!;
  assert.equal(pressed.type, 'PressStmt');
  const pr = print(pressed, { indent: 1 });
  assert.ok(pr.ok, pr.ok ? '' : pr.reason);
  assert.equal(pr.text.trim(), 'press "Enter" on field "Search"');

  // A stub with no body — all four in the corpus carry one.
  const stubbed = parseSource('test "t"\n  stub GET "https://x.test/y" respond status 204\n').program.tests[0]!.body[0]!;
  assert.equal(stubbed.type, 'StubStmt');
  const sr = print(stubbed, { indent: 1 });
  assert.ok(sr.ok, sr.ok ? '' : sr.reason);
  assert.equal(sr.text.trim(), 'stub GET "https://x.test/y" respond status 204');

  // The two blocks with no steps. `parseBlock` raises `TF015` for both, so printing a header alone
  // would emit source the parser cannot read back — `printCrawl`'s rule, applied to the last two
  // block-shaped kinds in the language.
  const newTab = print({ type: 'SwitchToNewTabBlock', body: [], span: SYNTHETIC } as unknown as Node, { indent: 1 });
  assert.equal(newTab.ok, false);
  assert.match(newTab.ok ? '' : newTab.reason ?? '', /SwitchToNewTabBlock.*no steps/);

  const download = print({ type: 'DownloadBlock', name: 'file', body: [], span: SYNTHETIC } as unknown as Node, { indent: 1 });
  assert.equal(download.ok, false);
  assert.match(download.ok ? '' : download.reason ?? '', /DownloadBlock.*no steps/);

  // `download as <name>` binds a bare identifier, and the AST holds a plain `string`.
  const badName = print({ type: 'DownloadBlock', name: 'my file', body: [{ type: 'CloseTabStmt', span: SYNTHETIC }], span: SYNTHETIC } as unknown as Node, { indent: 1 });
  assert.equal(badName.ok, false);
  assert.match(badName.ok ? '' : badName.reason ?? '', /is not a name this language can bind/);

  // `snapshotName` is optional on the type and required in practice, so the printer refuses rather
  // than emitting `matches snapshot` with nothing after it.
  const noName = print({ type: 'Matcher', name: 'matchesSnapshot', negated: false, value: null, span: SYNTHETIC } as unknown as Node, { indent: 1 });
  assert.equal(noName.ok, false);
  assert.match(noName.ok ? '' : noName.reason ?? '', /needs a name/);
});

/**
 * `A4-5` — **`D1048`'s closing claim, asked of the LANGUAGE rather than of the corpus.**
 *
 * `D1048` said `A4` takes the printer to *115 of 115*, and 115 was a count of the node kinds that
 * happened to occur in two working trees on one day. That number is now 114 printable and one
 * declared refusal — but it is the wrong shape for a closing gate, because a corpus that loses a
 * fixture makes the claim easier and a corpus that gains one makes it harder, and neither has
 * anything to do with whether the printer is finished.
 *
 * `STEP_KEYWORDS` is the better anchor and it already exists: every step keyword the language
 * accepts, each carrying its own authored `example`, and held in step with the parser by
 * `stepKeywords.test.ts`. So the claim this gate makes is **every step a tflw author may write,
 * the printer can write back** — which cannot go stale, and which goes red the day a keyword is
 * added without a printer rather than the day somebody notices.
 *
 * The retired spellings are excluded by name: `uncheck` and `think` are statement keywords only so
 * that dispatch reaches them and can name their replacement outright (`parser.ts`), so they parse
 * to a diagnostic and not to a step, and demanding a printer for one would be demanding a printer
 * for an error message.
 */
test('every step keyword the language accepts round-trips through the printer', () => {
  const retired = new Set<string>(RETIRED_STATEMENT_KEYWORDS);
  const steps = STEP_KEYWORDS.filter((k) => k.family !== 'workload' && !retired.has(k.id));
  assert.ok(steps.length > 20, `expected the step vocabulary, found ${steps.length}`);

  const unprintable: string[] = [];
  const unparsed: string[] = [];
  let checked = 0;

  for (const entry of steps) {
    // The `example` is authored as inline code — strip the backticks the manifest renders with.
    const example = entry.example.replace(/^`|`$/g, '');
    // `give` is only meaningful inside an `action`, and `expect`/`capture` want a response, but
    // every one of them PARSES inside a plain test, which is all this gate needs.
    //
    // **Two of the thirty are BLOCK headers, not steps** — `within` and `download as`, measured
    // rather than listed: their documented example is a line that opens a block, so on its own it
    // is `TF015`. The gate discovers which those are by retrying with a body rather than carrying
    // a hardcoded set, so a block keyword added later needs no edit here.
    const attempt = (source: string): Step | null => {
      const { program, diagnostics } = parseSource(source);
      const step = program.tests[0]?.body[0];
      if (diagnostics.some((d) => d.severity === 'error') || !step || step.type === 'MalformedStep') return null;
      return step;
    };
    const step = attempt(`test "w"\n  ${example}\n`) ?? attempt(`test "w"\n  ${example}\n    pause 1ms\n`);
    if (!step) {
      unparsed.push(`${entry.id}: ${example}`);
      continue;
    }
    const printed = print(step, { indent: 1 });
    if (!printed.ok) { unprintable.push(`${entry.id}: ${printed.reason ?? 'refused'}`); continue; }
    // And it must mean the same thing, not merely produce something.
    const back = parseSource(`test "w"\n${printed.text}\n`).program.tests[0]?.body[0];
    if (!back) { unprintable.push(`${entry.id}: printed source did not re-parse to a step`); continue; }
    try {
      assert.deepEqual(stripSpans(back), stripSpans(step));
      checked += 1;
    } catch {
      unprintable.push(`${entry.id}: re-parsed to a different step`);
    }
  }

  console.log(`\n  step vocabulary — ${checked} of ${steps.length} keywords round-trip from their own documented example\n`);
  // A manifest example that does not parse is `stepKeywords.test.ts`'s business, not this gate's —
  // but it must be reported rather than skipped, or this loop could silently examine nothing.
  assert.deepEqual(unparsed, [], `\nthese documented examples do not parse:\n  ${unparsed.join('\n  ')}\n`);
  assert.deepEqual(unprintable, [], `\nthe printer cannot write these back:\n  ${unprintable.join('\n  ')}\n`);
  assert.equal(checked, steps.length, 'every keyword must be checked, not merely not-failed');
});

/**
 * `A4-5` — the three sets account for every node kind the corpus contains, by name.
 *
 * This is what makes the refusal census above readable as a worklist: its remainder is
 * **known-empty**. `PRINTABLE` is printable on its own, `CONTEXT_BOUND` only through a parent, and
 * `REFUSES_BY_CONSTRUCTION` never — and the three are disjoint.
 */
test('every node kind in the corpus is declared printable, context-bound, or refusing', () => {
  const seen = new Set<string>();
  // `allFiles()`, not `corpusFiles()`: this is a correctness claim, not a count. A kind that turns
  // up in the sibling with no declaration here is exactly as much a defect as one that turns up
  // in the corpus, and reading the wider set can only make this gate harder to pass.
  for (const file of allFiles()) {
    const { program, diagnostics } = parseSource(readFileSync(file, 'utf8'));
    // Deliberately NOT skipping files the parser rejected: `MalformedStep` lives only in those,
    // and a gate that skipped them could not see the one kind it exists to account for.
    void diagnostics;
    const visit = (n: unknown): void => {
      if (Array.isArray(n)) { for (const x of n) visit(x); return; }
      if (!n || typeof n !== 'object') return;
      const node = n as Node & Record<string, unknown>;
      if (typeof node.type === 'string') seen.add(node.type);
      for (const [k, v] of Object.entries(node)) { if (k !== 'span') visit(v); }
    };
    visit(program);
  }
  assert.ok(seen.size > 40, `expected the corpus's node kinds, found ${seen.size}`);

  const undeclared = [...seen].filter(
    (k) => !PRINTABLE.has(k) && !CONTEXT_BOUND.has(k) && !REFUSES_BY_CONSTRUCTION.has(k),
  ).sort();
  assert.deepEqual(undeclared, [], `\n${undeclared.length} node kind(s) occur and are declared nowhere:\n  ${undeclared.join('\n  ')}\n`);

  // Disjoint, so a kind cannot be claimed by two sets and quietly mean neither.
  for (const k of CONTEXT_BOUND) assert.ok(!PRINTABLE.has(k), `${k} is in both PRINTABLE and CONTEXT_BOUND`);
  for (const k of REFUSES_BY_CONSTRUCTION) {
    assert.ok(!PRINTABLE.has(k) && !CONTEXT_BOUND.has(k), `${k} refuses by construction and is also declared printable`);
  }
  console.log(`\n  node-kind partition — ${seen.size} kinds in the corpus, all declared; ${REFUSES_BY_CONSTRUCTION.size} refuse by construction\n`);
});

/**
 * `M201` `S1` (`D1057`) — **the partition gate's other direction, and the second node-kind claim in this
 * file that reads the same in CI as it does on a developer machine.**
 *
 * The gate above asserts *corpus ⊆ declared*: every kind that occurs is accounted for. That
 * catches a kind that appears with no printer. It cannot catch the opposite — a kind the printer
 * declares that no corpus ever exercises — and `M200-05` is that defect twice over.
 * `SpikeUsersWorkload` and `StepUsersWorkload` are declared `PRINTABLE`, have printers, have
 * parser branches, and **occur in neither this repository nor the sibling**: nobody happened to
 * write a `spike … users` in two working trees, so the coverage gate skipped them in silence, in
 * both tiers, on every machine that has ever run it.
 *
 * So this gate asks the inverse — *declared ⊆ round-trippable corpus* — and it reads
 * **`corpus(repoRoot)` only, whatever the tier**, deliberately not `corpusFiles()`. A gate whose
 * answer improves because the developer happens to have the sibling checked out is the exact
 * shape of `M200-05`; the point of this one is to be the number CI will see.
 *
 * The unit is a file that round-trips **whole**, not a node that round-trips. A kind reached only
 * inside a file the printer refuses is not covered in any sense worth pinning, and reusing the
 * whole-file property keeps one definition of "the printer can write this" rather than two.
 *
 * `OWED` is the debt, written down. It is asserted by EQUALITY rather than containment so it can
 * rot in neither direction: a kind that gains a fixture without leaving the list reddens it, and
 * so does a kind that loses one. That is `verify-test-counts`' `EXPECTED` rule — the list moves in
 * the change that moves the corpus, with the reason on the row.
 *
 * `REFUSES_BY_CONSTRUCTION` is excluded from the claim and checked separately: the parser emits
 * `MalformedStep` only where it has already raised an error, so it cannot occur in a file that
 * round-trips and demanding one would be demanding a contradiction. What IS demanded is that it
 * occur in this repository at all, so that declaring it is not free.
 *
 * **THE PRINTER'S SUBJECT IS THE TEST-FILE LANGUAGE, AND UNTIL NOW NOTHING SAID SO** (`D1059`). `ast.ts`
 * declares 143 node kinds; these three sets declare 117. The 26 outside them are, every one of
 * them, the **config-file language** — `ConfigFile`, `DefaultsBlock`, `EnvBlock`, `ApiServiceDecl`,
 * `TimeoutDecl`, `RedactDecl` and their neighbours — which `tflw.config` holds and no `.tflw` file
 * can contain. That boundary is a decision rather than an omission, and it is named here because
 * "all declared" otherwise reads as a completeness claim over the AST when it is a completeness
 * claim over a subset nobody had named.
 */
const OWED: ReadonlySet<string> = new Set<string>([
  // `M201` `S4` — **empty.** 87 -> 42 (`S2`) -> 17 (`S3`) -> **0**: every kind the printer declares
  // is now reached by this repository's own corpus, so `116 of 116` is a claim CI makes too.
  //
  // It stays here rather than being deleted with the last row. The set is the mechanism by which a
  // kind may be added to the language before its fixture exists — one row, with the reason on it,
  // and the gate stays honest instead of going red in a way that invites deleting the assertion.
  // An empty set is also the only state in which the equality below reads as a completeness claim.
]);

/** Every node kind occurring in an in-repo file that prints and re-parses to the same program. */
function kindsCoveredInRepo(): { covered: Set<string>; read: string[]; roundTripped: number } {
  const covered = new Set<string>();
  const all = corpus(repoRoot);
  let roundTripped = 0;
  for (const file of all) {
    const { program, diagnostics } = parseSource(readFileSync(file, 'utf8'));
    if (diagnostics.some((d) => d.severity === 'error')) continue;
    const declared =
      program.imports.length + program.uses.length + program.actions.length +
      program.hooks.length + program.tests.length + (program.crawls?.length ?? 0);
    if (declared === 0) continue;
    const printed = print(program, { indent: 0 });
    if (!printed.ok) continue;
    const back = parseSource(printed.text + '\n');
    if (back.diagnostics.some((d) => d.severity === 'error')) continue;
    try {
      assert.deepEqual(stripSpans(back.program), stripSpans(program));
    } catch {
      continue;
    }
    roundTripped += 1;
    const visit = (n: unknown): void => {
      if (Array.isArray(n)) { for (const x of n) visit(x); return; }
      if (!n || typeof n !== 'object') return;
      const node = n as Node & Record<string, unknown>;
      if (typeof node.type === 'string') covered.add(node.type);
      for (const [k, v] of Object.entries(node)) { if (k !== 'span') visit(v); }
    };
    visit(program);
  }
  return { covered, read: all, roundTripped };
}

/**
 * `M201` `S4` — **the switch that makes "no claim rests on the sibling" a thing you run.**
 *
 * `A4-1`'s `TFLW_PRINT_CORPUS=repo` selected between two tiers with different pinned numbers, so
 * the two runs could not be compared and the variable only ever proved that the narrower tier was
 * green on its own terms. `TFLW_PRINT_EXTRAS=off` is the opposite: the two runs must agree on
 * every number, which is what makes running both a test rather than a demonstration.
 *
 * The mutation sweep found the switch itself unkillable by any *claim* in this file — which is
 * correct and is the finding, not a gap: a property that says "turning this off changes no
 * verdict" cannot be defended by a verdict. So it is defended here directly, with its own vacuity
 * control, because on a machine with no sibling `extras()` is empty for a reason that has nothing
 * to do with the switch.
 */
test('the extras switch is honoured, so the corpus-only shape is runnable from here', () => {
  const before = process.env.TFLW_PRINT_EXTRAS;
  try {
    process.env.TFLW_PRINT_EXTRAS = 'off';
    assert.deepEqual(extras(), [], '`TFLW_PRINT_EXTRAS=off` must drop the sibling entirely');
    // THE VACUITY CONTROL, and it has to set the variable itself rather than read the ambient one.
    // The first draft asserted the other half under whatever the process was launched with, so it
    // went red under the very run it exists to make possible (`TFLW_PRINT_EXTRAS=off` for the
    // whole file) — and on a sibling-less machine it would have passed for a reason unrelated to
    // the switch, which is `M141`'s shape. Both halves are now asked of the function directly.
    delete process.env.TFLW_PRINT_EXTRAS;
    if (corpus(siblingRoot).length > 0) {
      assert.ok(extras().length > 0, 'the sibling is checked out here, so only the switch may empty it');
    }
  } finally {
    if (before === undefined) delete process.env.TFLW_PRINT_EXTRAS;
    else process.env.TFLW_PRINT_EXTRAS = before;
  }
});

test('every node kind the printer declares is reached by THIS repository\'s own corpus', () => {
  const { covered, read, roundTripped } = kindsCoveredInRepo();
  // **Asserted on the list the helper ACTUALLY read, not on a second call to `corpus(repoRoot)`.**
  // The first draft re-derived it here, which guards a different call from the one that computes
  // the coverage — `M167`'s shape, and the family this repository has now recorded three times:
  // asserting a function is correct is not asserting that anything calls it.
  const strays = read.filter((f) => f.startsWith(siblingRoot));
  assert.deepEqual(strays, [], `this gate read ${strays.length} sibling files — it is meant to be tier-independent`);

  const declared = [...PRINTABLE, ...CONTEXT_BOUND].sort();
  const missing = declared.filter((k) => !covered.has(k)).sort();

  console.log(
    `\n  in-repo kind coverage — ${declared.length - missing.length} of ${declared.length} declared kinds reached ` +
    `by ${roundTripped} of ${read.length} files; ${missing.length} owed\n`,
  );

  // EQUALITY, not containment — see the docblock. A kind that gained a fixture and stayed on the
  // list is as much a defect in this gate as a kind that lost one, because both mean the list has
  // stopped describing the corpus.
  assert.deepEqual(
    missing,
    [...OWED].sort(),
    `\nthe owed list no longer describes the corpus:\n` +
    `  newly covered, delete from OWED: ${[...OWED].filter((k) => covered.has(k)).sort().join(' ') || '(none)'}\n` +
    `  newly missing, add to OWED with a reason: ${missing.filter((k) => !OWED.has(k)).join(' ') || '(none)'}\n`,
  );

  // Declaring a refusal must not be free: the kind has to be somewhere in this repository, even
  // though — by construction — never in a file that round-trips.
  const anywhere = new Set<string>();
  for (const file of corpus(repoRoot)) {
    const { program } = parseSource(readFileSync(file, 'utf8'));
    const visit = (n: unknown): void => {
      if (Array.isArray(n)) { for (const x of n) visit(x); return; }
      if (!n || typeof n !== 'object') return;
      const node = n as Node & Record<string, unknown>;
      if (typeof node.type === 'string') anywhere.add(node.type);
      for (const [k, v] of Object.entries(node)) { if (k !== 'span') visit(v); }
    };
    visit(program);
  }
  for (const kind of REFUSES_BY_CONSTRUCTION) {
    assert.ok(anywhere.has(kind), `${kind} refuses by construction and occurs nowhere in this repository`);
    assert.ok(!covered.has(kind), `${kind} refuses by construction yet reached a file that round-trips`);
  }
});

test('the printer refuses what it cannot print, and names the node kind', () => {
  // **THIS TEST HAS NOW BEEN REPOINTED TWICE, AND THAT IS THE INTERESTING PART.** It read
  // `open "/x"` until `A3-2` gave `OpenStmt` a printer, exactly as `A1-3`'s refusal assertion had
  // to move when `A2-1` made its subject print. A test whose subject is *whatever is not built
  // yet* is a test that goes red on success, and each round has paid a small tax for it.
  //
  // **AND THIS IS THE LAST TIME, BECAUSE `A4-3` MOVED IT TO THE ONLY PERMANENT ANCHOR THERE IS.**
  // It read `open "/x"`, then `fill form`; each round it named whatever was not built yet, so it
  // went red on success and each round paid a small tax. `MalformedStep` cannot ever stop
  // refusing: it is the parser's recovery node for a step it could not read, it carries only the
  // keyword the step began with, and printing it would mean inventing the rest — so a printer that
  // accepted one would be writing source from nothing. It is not part of `A4`'s tail and never was
  // (`§4f`); `A4-5` gives it a **declared** status beside `CONTEXT_BOUND` so the census's remainder
  // is known-empty rather than unexplained.
  //
  // The claim is unchanged: a refusal names the NODE KIND, so the gate's census reads as a
  // worklist. The fixture is a `fill form` with no rows — `TF015`, measured — which is the shape
  // this test used to assert *printed*, one slice ago.
  const { program } = parseSource('test "t"\n  fill form\n');
  const step = program.tests[0]!.body[0]!;
  assert.equal(step.type, 'MalformedStep', 'the fixture must be a recovery node, not a construct');
  const r = print(step);
  assert.equal(r.ok, false);
  assert.equal(r.text, '');
  assert.match(r.reason ?? '', /MalformedStep/);
});

test('printed source is what `format` would already have written', () => {
  const { program } = parseSource(
    '@load\ntest "the catalog holds"\n  run 120 iterations across 4 users\n  api GET /search?q=g as "search"\n  expect status equals 200\n  pause 100ms\n  threshold p95 duration for "search" is less than 500ms\n  threshold error rate is less than 1%\n',
  );
  const printed = print(program.tests[0]!);
  assert.equal(printed.ok, true, printed.reason);
  assert.equal(
    printed.text + '\n',
    '@load\ntest "the catalog holds"\n  run 120 iterations across 4 users\n  api GET /search?q=g as "search"\n  expect status equals 200\n  pause 100ms\n  threshold p95 duration for "search" is less than 500ms\n  threshold error rate is less than 1%\n',
  );
  // Whatever the printer emits still has to survive the formatter unchanged, because every write
  // path runs `format()` over the spliced result.
  const formatted = format(printed.text + '\n');
  assert.equal(formatted.ok, true, formatted.reason);
  assert.equal(formatted.formatted, printed.text + '\n');
});

test('an error-rate bound comes back as the percentage that was written, not as binary floating point', () => {
  // `1%` parses to `0.01` and the printer has to multiply it back up. The first draft of this
  // test used `1% 2.9% 0.5% 10% 99.99%` and the mutation that removes the decimal correction
  // SURVIVED it — every one of those five happens to be exact under a naive `* 100`. Measured:
  // **1,007 of the first 10,000 two-decimal percentages are not**, `0.23%` the smallest. A test
  // whose inputs cannot falsify its claim is the claim going unasserted, so the breakers below
  // are listed first and by name.
  const BREAKS_NAIVELY = ['0.23%', '0.41%', '0.47%', '0.82%', '2.03%', '8.23%'];
  for (const pct of [...BREAKS_NAIVELY, '1%', '2.9%', '0.5%', '10%', '99.99%']) {
    const { program } = parseSource(`test "t"\n  run 1 iterations across 1 users\n  threshold error rate is less than ${pct}\n`);
    const printed = print(program.tests[0]!.thresholds[0]!);
    assert.equal(printed.ok, true, printed.reason);
    assert.equal(printed.text.trim(), `threshold error rate is less than ${pct}`);
  }
});

test('the support set and the switch agree', () => {
  // `PRINTABLE` is what the gate's coverage count is read against, so a kind listed there and
  // unreachable in `print` would inflate the count with nodes nobody can print.
  for (const kind of ['TestDecl', 'ApiStep', 'ExpectStmt', 'ThresholdDecl', 'PauseStmt']) {
    assert.ok(PRINTABLE.has(kind), `${kind} missing from PRINTABLE`);
  }
});

test('a stage is spelled by its block, and a bare stage refuses', () => {
  // Found by this gate's own first run against the corpus. `step` and `spike` spell the same two
  // shapes differently (`M84`, `C11`/`A2-10`) and `Stage` records only `mode`, so the node cannot
  // print itself. Each row below is a program the parser accepts; the fourth is one it does not.
  const block = (src: string) => {
    const { program, diagnostics } = parseSource(`test "t"\n${src}\n  api GET /x\n`);
    assert.deepEqual(diagnostics.filter((d) => d.severity === 'error'), [], src);
    const printed = print(program.tests[0]!.workload!, { indent: 1 });
    assert.equal(printed.ok, true, printed.reason);
    return printed.text;
  };
  assert.equal(block('  step users\n    to 50 for 10s'), '  step users\n    to 50 for 10s');
  assert.equal(block('  spike rps\n    hold 10 for 2s'), '  spike rps\n    hold 10 for 2s');
  assert.equal(block('  spike rps\n    to 120 over 1s'), '  spike rps\n    to 120 over 1s');

  // A jump prints differently in the two blocks, from an identical node.
  const jumpInStep = parseSource('test "t"\n  step rps\n    to 10 for 2s\n  api GET /x\n').program.tests[0]!.workload!;
  const jumpInSpike = parseSource('test "t"\n  spike rps\n    hold 10 for 2s\n  api GET /x\n').program.tests[0]!.workload!;
  // Narrowed rather than cast: `Workload` is a union and only some members carry `stages`, which is
  // exactly what the hand-written `{ stages: unknown[] }` shape was papering over.
  assert.equal(jumpInStep.type, 'StepRpsWorkload');
  assert.equal(jumpInSpike.type, 'SpikeRpsWorkload');
  assert.deepEqual(stripSpans(jumpInStep.stages), stripSpans(jumpInSpike.stages));
  assert.notEqual(print(jumpInStep).text, print(jumpInSpike).text);

  const stage = jumpInSpike.stages[0]!;
  const bare = print(stage);
  assert.equal(bare.ok, false);
  assert.match(bare.reason ?? '', /cannot be printed on its own/);
  assert.ok(CONTEXT_BOUND.has('Stage'));
  assert.ok(!PRINTABLE.has('Stage'), 'a context-bound kind must not claim to be standalone-printable');
});

test('a quantified expect prints its quantifier, which in `A0` it could not', () => {
  // THE SHAPE OF THIS TEST CHANGED IN `A1-3`, and the change is the record. `any`/`all` only ever
  // quantify a body path; in `A0` no body subject printed, so the branch emitting the quantifier
  // was **unreachable** — and the mutation deleting it SURVIVED, which is what an unreachable
  // branch does. It was made a refusal for exactly that reason, with a note that the refusal was
  // standing in for an assertion nobody could make yet.
  //
  // `A1-3` prints body subjects, so the branch is live and the assertion is the one it was
  // standing in for. The corpus round trip above now carries 98 quantified expects.
  for (const line of ['expect all body.id equals 1', 'check any body.items[0].price is greater than 0', 'expect any {items.price} equals 5']) {
    const printed = print(step(line), { indent: 1 });
    assert.equal(printed.ok, true, `${line}: ${printed.reason ?? ''}`);
    assert.equal(printed.text, `  ${line}`, line);
  }

  // The quantifier is not decoration: dropping it leaves a program that still parses and asserts
  // something else, which is why the mutation that removes it has to redden.
  const quantified = step('expect all body.id equals 1');
  const plain = step('expect body.id equals 1');
  assert.notDeepEqual(stripSpans(quantified), stripSpans(plain));
});

test('tags print on one line, which is what this corpus writes', () => {
  // Measured across both repositories: 682 tag lines, **450 of them carrying more than one tag**,
  // and none written one-per-line. The printer emitted one per line until that was counted — and
  // the corpus round-trip gate is structurally blind to it, because it compares trees and `tags`
  // is the same array whichever way the line is broken. A house-style claim needs its own test.
  const { program } = parseSource('@load @authored @slow\ntest "t"\n  api GET /x\n');
  const printed = print(program.tests[0]!);
  assert.equal(printed.ok, true, printed.reason);
  assert.equal(printed.text.split('\n')[0], '@load @authored @slow');
  assert.equal(printed.text, '@load @authored @slow\ntest "t"\n  api GET /x');
  // And an untagged test opens on its own header line, with no empty tag line above it.
  assert.equal(print(parseSource('test "t"\n  api GET /x\n').program.tests[0]!).text, 'test "t"\n  api GET /x');
});

// ---- `A1-1` — the value grammar --------------------------------------------
//
// Five positions read one `Value` union, so the union is printed once and tested once. The
// corpus gate above covers what the corpus writes (296 `let`s, reaching 27 of the 31 kinds).
// What it cannot cover is the three ways a value is *unprintable*, because none of those shapes
// occurs in 671 files — they are reachable only from a form building a tree by hand, which is
// what this printer exists for. Those get built here, by hand, for the same reason.

/** One source line per kind the value grammar has. Asserted as text rather than as a tree,
 *  because a tree comparison cannot tell `{n: 3}` from `{ n: 3 }` and the formatter can. */
const VALUE_SPELLINGS: readonly string[] = [
  'let a = "hi {name}"',
  'let a = 42',
  'let a = 1.5',
  'let a = 500ms',
  'let a = true',
  'let a = null',
  'let a = other',
  'let a = {order.items[0].id}',
  'let a = env(API_KEY)',
  'let a = {}',
  'let a = { id: 1, "user name": "x" }',
  'let a = []',
  'let a = [1, "two", { n: 3 }]',
  'let a = 1 + 2 * 3',
  'let a = -5',
  'let a = today',
  // Four of the five date-offset units are here because the corpus cannot assert them: it holds
  // **25 `days` and one `seconds`**, and that one `seconds` is the operand of `expect duration
  // is less than 2 seconds` — a subject `A1-1` still refuses. The mutation that hardcodes the
  // unit therefore SURVIVED a table whose only offset was a `days`, which is the percentage
  // finding from `A0-1` in a second costume: a fixture whose value equals the mutant's constant
  // asserts nothing.
  'let a = today + 3 days',
  'let a = today + 2 weeks',
  'let a = today - 6 hours',
  'let a = now - 30 minutes',
  'let a = now + 45 seconds',
  'let a = now - 10s',
  'let a = format {d} as "yyyy-MM-dd"',
  'let a = base64 encode("x")',
  'let a = url decode({t})',
  'let a = create order("Widget", 2)',
  'let a = unique("ord")',
  'let a = unique email',
  'let a = unique number',
  'let a = unique like "ORD-######"',
  'let a = unique uuid',
  'let a = random number 1 to 10',
  'let a = random decimal 0 to 1',
  'let a = random date in past',
  'let a = random date in future',
  'let a = random date between today - 7 days and today',
  'let a = random of "a", "b", "c"',
  'let a = random string 8',
  'let a = random like "SKU-####"',
  'let a = random uuid',
  'let a = random password',
  'let a = random password 16',
];

function step(line: string): Step {
  const { program, diagnostics } = parseSource(`test "t"\n  ${line}\n`);
  assert.deepEqual(diagnostics.filter((d) => d.severity === 'error'), [], line);
  const node = program.tests[0]?.body[0];
  assert.ok(node, line);
  return node;
}

test('every kind the value grammar has prints back as the line it was written as', () => {
  for (const line of VALUE_SPELLINGS) {
    const printed = print(step(line), { indent: 1 });
    assert.equal(printed.ok, true, `${line}: ${printed.reason ?? ''}`);
    assert.equal(printed.text, `  ${line}`, line);
  }
  // The table is the claim, so it has to actually hold every kind. 16 `Value` members and 15
  // generators; `Field` is context-bound and reached through `ObjectLit` on the row above.
  const kinds = new Set<string>();
  for (const line of VALUE_SPELLINGS) {
    const visit = (n: unknown): void => {
      if (Array.isArray(n)) { for (const x of n) visit(x); return; }
      if (!n || typeof n !== 'object') return;
      const node = n as Record<string, unknown>;
      if (typeof node.type === 'string' && PRINTABLE.has(node.type)) kinds.add(node.type);
      for (const [k, v] of Object.entries(node)) { if (k !== 'span') visit(v); }
    };
    const let_ = step(line);
    assert.equal(let_.type, 'LetStmt');
    visit(let_.value);
  }
  for (const kind of [
    'StringLit', 'NumberLit', 'DurationLit', 'BoolLit', 'NullLit', 'VarRef', 'Interp', 'EnvRef',
    'ObjectLit', 'ArrayLit', 'BinaryExpr', 'DateAtom', 'DateOffsetLit', 'FormatExpr',
    'TransformExpr', 'CallExpr', 'UniquePrefixExpr', 'UniqueEmailExpr', 'UniqueNumberExpr',
    'UniqueLikeExpr', 'UniqueUuidExpr', 'RandomNumberExpr', 'RandomDecimalExpr',
    'RandomDateInPastExpr', 'RandomDateInFutureExpr', 'RandomDateBetweenExpr', 'RandomOfExpr',
    'RandomStringExpr', 'RandomLikeExpr', 'RandomUuidExpr', 'RandomPasswordExpr',
  ]) {
    assert.ok(kinds.has(kind), `${kind} is in PRINTABLE but no row of VALUE_SPELLINGS contains one`);
  }
});

test('a value kind PRINTABLE claims is a value kind `print` will take on its own', () => {
  // **`PRINTABLE` means *printable on its own* — its own docblock says so — and for twenty-six of
  // its thirty-one value kinds that was false** (`M210` `S3a`). `printNode`'s switch listed the
  // five scalar literals and sent `ObjectLit`, `Interp`, `EnvRef`, every generator and the rest to
  // `default`, where they refused by name: `no printer for ObjectLit`, about a kind this module
  // has had a `printObject` for since `A1-1`.
  //
  // **The test above cannot see it, and that is the interesting half.** It prints the `let` LINE
  // and then asserts each kind *occurs* somewhere beneath it — which is the right instrument for
  // the spelling and says nothing about reachability, because every one of those nodes is reached
  // THROUGH ITS PARENT. So the claim the set makes about itself was defended by a verdict that
  // could not fail if it were false. Found from the far end, by a form needing a matcher's operand
  // as editable text: **77 operands across the two corpora refuse** — 35 `ObjectLit`, 32 `Interp`,
  // 7 `EnvRef`, 2 `TransformExpr`, 1 `DateOffsetLit`.
  //
  // This walks the same table and prints each value node **itself**, so a kind that is listed and
  // unreachable is a red test rather than a silence.
  const seen = new Set<string>();
  for (const line of VALUE_SPELLINGS) {
    const let_ = step(line);
    assert.equal(let_.type, 'LetStmt');
    const visit = (n: unknown): void => {
      if (Array.isArray(n)) { for (const x of n) visit(x); return; }
      if (!n || typeof n !== 'object') return;
      const node = n as { type?: unknown };
      if (typeof node.type === 'string' && PRINTABLE.has(node.type)) {
        seen.add(node.type);
        const printed = print(node as Parameters<typeof print>[0]);
        assert.equal(printed.ok, true, `${node.type} is declared PRINTABLE and refused on its own: ${printed.reason ?? ''} (from \`${line}\`)`);
      }
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) { if (k !== 'span') visit(v); }
    };
    visit((let_ as { value: unknown }).value);
  }
  // The control: a claim about "every kind" is worth nothing if the walk found two of them.
  assert.ok(seen.size >= 31, `the value table should reach at least 31 printable kinds, reached ${seen.size}`);

  // And the round trip that makes it useful to a form — node out as text, text back in as the same
  // node. This is the direction `M210`'s expect card lives on: an operand is read out of the file
  // into a field, typed into, and parsed back.
  for (const [line, operand] of [
    ['let a = { id: 1, "user name": "x" }', '{ id: 1, "user name": "x" }'],
    ['let a = {order.items[0].id}', '{order.items[0].id}'],
    ['let a = env(API_KEY)', 'env(API_KEY)'],
    ['let a = today - 6 hours', 'today - 6 hours'],
  ] as const) {
    const value = (step(line) as { value: Parameters<typeof print>[0] }).value;
    const printed = print(value);
    assert.equal(printed.ok, true, printed.reason);
    assert.equal(printed.text, operand, line);
  }
});

test('a negative literal is the unary spelling, and both spellings are the same node', () => {
  // `-x` is sugar for `0 - x` and the parser records only the result (`parser.ts:4986`), so the
  // AST cannot say which was written and the printer picks. It picks the short one — which is
  // what every negative number in a request body is — and that is safe precisely because the two
  // parse to one node.
  const unaryStmt = step('let a = -5');
  const spelledStmt = step('let a = 0 - 5');
  assert.equal(unaryStmt.type, 'LetStmt');
  assert.equal(spelledStmt.type, 'LetStmt');
  const unary = unaryStmt.value;
  const spelled = spelledStmt.value;
  assert.deepEqual(stripSpans(unary), stripSpans(spelled));
  assert.equal(print(step('let a = 0 - 5'), { indent: 1 }).text, '  let a = -5');

  // But only while the operand is an atom: `-(a * b)` printed as `-a * b` re-parses as
  // `(-a) * b`, so that shape takes the long spelling instead.
  assert.equal(print(step('let a = 0 - b * c'), { indent: 1 }).text, '  let a = 0 - b * c');
});

test('a tree this grammar has no parentheses for is refused, not approximated', () => {
  // P#25 fences arithmetic at `+ - * /` with **no parens**, so precedence is the only grouping
  // there is and a tree that disagrees with it has no source at all. The parser cannot build one
  // — `parseMulDiv` only ever takes atoms — so this is built by hand, which is exactly the case
  // a form reaches on its first day.
  const n = (raw: string, value: number): Value => ({ type: 'NumberLit', value, raw, span: SYNTHETIC });
  const sum: Value = { type: 'BinaryExpr', op: '+', left: n('1', 1), right: n('2', 2), span: SYNTHETIC };
  const product: Value = { type: 'BinaryExpr', op: '*', left: sum, right: n('3', 3), span: SYNTHETIC };
  const let_: Node = { type: 'LetStmt', name: 'a', value: product, span: SYNTHETIC } as Node;

  const refused = print(let_);
  assert.equal(refused.ok, false);
  assert.match(refused.reason ?? '', /binds too loosely/);
  assert.match(refused.reason ?? '', /no parentheses/);

  // The same refusal one level down, and this one is about associativity rather than binding
  // power: `parseAddSub` folds left, so `a - (b - c)` has no source either — printing
  // `1 - 2 - 3` would re-parse as `(1 - 2) - 3`, which is a different number.
  const nested: Node = { type: 'LetStmt', name: 'a', value: { type: 'BinaryExpr', op: '-', left: n('1', 1), right: { type: 'BinaryExpr', op: '-', left: n('2', 2), right: n('3', 3), span: SYNTHETIC }, span: SYNTHETIC }, span: SYNTHETIC } as Node;
  const rightAssoc = print(nested);
  assert.equal(rightAssoc.ok, false);
  assert.match(rightAssoc.reason ?? '', /binds too loosely/);

  // The control: the same three numbers in the shape the grammar *does* express print fine, so
  // the refusal above is about the tree and not about arithmetic.
  const ok: Node = { type: 'LetStmt', name: 'a', value: { type: 'BinaryExpr', op: '+', left: n('1', 1), right: { type: 'BinaryExpr', op: '*', left: n('2', 2), right: n('3', 3), span: SYNTHETIC }, span: SYNTHETIC }, span: SYNTHETIC } as Node;
  const printed = print(ok);
  assert.equal(printed.ok, true, printed.reason);
  assert.equal(printed.text, 'let a = 1 + 2 * 3');
});

test('a word the value grammar claims cannot be written as a reference to itself', () => {
  // `parseAtom` dispatches on the identifier before it will read one as a variable or a call
  // name, so a variable called `today` prints source that is a `DateAtom` and a call to an
  // action called `unique` prints a generator. Both are refused.
  for (const word of ['unique', 'random', 'format', 'today', 'now', 'true', 'false', 'null']) {
    const ref: Node = { type: 'LetStmt', name: 'a', value: { type: 'VarRef', name: word, span: SYNTHETIC }, span: SYNTHETIC } as Node;
    const r = print(ref);
    assert.equal(r.ok, false, `a variable called \`${word}\` should not print`);
    assert.match(r.reason ?? '', /a word the value grammar claims/);
  }
  // `env` is the exception and it goes the other way: the parser takes `env` only when a `(`
  // follows, so a *variable* called `env` round-trips and a one-argument *call* to an action of
  // that name does not.
  const envVar: Node = { type: 'LetStmt', name: 'a', value: { type: 'VarRef', name: 'env', span: SYNTHETIC }, span: SYNTHETIC } as Node;
  assert.equal(print(envVar).text, 'let a = env');
  const envCall: Node = { type: 'LetStmt', name: 'a', value: { type: 'CallExpr', name: 'env', args: [], span: SYNTHETIC }, span: SYNTHETIC } as Node;
  const r = print(envCall);
  assert.equal(r.ok, false);
  assert.match(r.reason ?? '', /would be read as the value grammar's own `env`/);
});

test('a generator that is still reading cannot have a sibling printed after it', () => {
  // `random of a, b` reads values until the commas stop, so it swallows whatever is printed next
  // in a comma list: `[random of 1, 2]` is ONE generator with two choices and never an array of
  // two. The tree below therefore has no source.
  const n = (v: number): Value => ({ type: 'NumberLit', value: v, raw: String(v), span: SYNTHETIC });
  const greedy: Value = { type: 'RandomOfExpr', choices: [n(1)], span: SYNTHETIC };
  const bad: Node = { type: 'LetStmt', name: 'a', value: { type: 'ArrayLit', elements: [greedy, n(2)], span: SYNTHETIC }, span: SYNTHETIC } as Node;
  const r = print(bad);
  assert.equal(r.ok, false);
  assert.match(r.reason ?? '', /can only be the last array element/);

  // Last is fine, and that is the control: the refusal is about the position, not the generator.
  const good: Node = { type: 'LetStmt', name: 'a', value: { type: 'ArrayLit', elements: [n(2), greedy], span: SYNTHETIC }, span: SYNTHETIC } as Node;
  const okPrint = print(good);
  assert.equal(okPrint.ok, true, okPrint.reason);
  assert.equal(okPrint.text, 'let a = [2, random of 1]');

  // `random password`'s length is optional and taken only when a value-shaped token follows
  // (`looksLikeValueStart`: a string, a number, `{` or `-`), so it absorbs a `-` and not a `+`.
  // Two operators, one tree shape, opposite verdicts — which is what makes this a rule rather
  // than a blanket refusal.
  const pw: Value = { type: 'RandomPasswordExpr', span: SYNTHETIC } as Value;
  const minus: Node = { type: 'LetStmt', name: 'a', value: { type: 'BinaryExpr', op: '-', left: pw, right: n(1), span: SYNTHETIC }, span: SYNTHETIC } as Node;
  const plus: Node = { type: 'LetStmt', name: 'a', value: { type: 'BinaryExpr', op: '+', left: pw, right: n(1), span: SYNTHETIC }, span: SYNTHETIC } as Node;
  const minusPrint = print(minus);
  assert.equal(minusPrint.ok, false);
  assert.match(minusPrint.reason ?? '', /would be swallowed into it/);
  assert.equal(print(plus).text, 'let a = random password + 1');

  // Give that same `random password` a length and it stops being the special case: the length is
  // read by the full `parseValue`, so `random password 16 + 1` makes the sum the length and BOTH
  // operators are refused. Without this row the mutation collapsing the two cases into one
  // survives, because the length-less half behaves identically under it.
  const pw16: Value = { type: 'RandomPasswordExpr', length: n(16), span: SYNTHETIC } as Value;
  for (const op of ['+', '-'] as const) {
    const withLength: Node = { type: 'LetStmt', name: 'a', value: { type: 'BinaryExpr', op, left: pw16, right: n(1), span: SYNTHETIC }, span: SYNTHETIC } as Node;
    assert.equal(print(withLength).ok, false, `random password 16 ${op} 1`);
  }

  // And a generator whose own tail is an open `parseValue` absorbs either operator, because
  // `random number 1 to 10 + 5` reads the sum as the bound.
  const rn: Value = { type: 'RandomNumberExpr', from: n(1), to: n(10), span: SYNTHETIC };
  const after: Node = { type: 'LetStmt', name: 'a', value: { type: 'BinaryExpr', op: '+', left: rn, right: n(5), span: SYNTHETIC }, span: SYNTHETIC } as Node;
  assert.equal(print(after).ok, false);

  // The comma rule has to follow the tail too, not just look at the value in hand. `x + random of
  // 1` ends in a `random of`, so as a non-final array element it swallows the element after it
  // exactly as a bare one would — and a guard that only inspects the top node misses it.
  const throughBinary: Value = { type: 'BinaryExpr', op: '+', left: { type: 'VarRef', name: 'x', span: SYNTHETIC }, right: greedy, span: SYNTHETIC };
  const hidden: Node = { type: 'LetStmt', name: 'a', value: { type: 'ArrayLit', elements: [throughBinary, n(2)], span: SYNTHETIC }, span: SYNTHETIC } as Node;
  const hiddenPrint = print(hidden);
  assert.equal(hiddenPrint.ok, false);
  assert.match(hiddenPrint.reason ?? '', /can only be the last array element/);
  // Last, it prints — the control that keeps the claim about position.
  const hiddenLast: Node = { type: 'LetStmt', name: 'a', value: { type: 'ArrayLit', elements: [n(2), throughBinary], span: SYNTHETIC }, span: SYNTHETIC } as Node;
  assert.equal(print(hiddenLast).text, 'let a = [2, x + random of 1]');
});

test('an object key is bare when it is a name and quoted when it is not', () => {
  // `parseObject` accepts an identifier or a string and stores the same `string` for both
  // (`parser.ts:5395`), so the AST cannot say which was written and the printer chooses. This is
  // the `Stage` normalisation with the opposite resolution: `Stage` refused because the two
  // spellings parse to different programs, and this one picks because they parse to one.
  const printed = print(step('let a = { id: 1, "user name": "x", "2fa": true }'), { indent: 1 });
  assert.equal(printed.ok, true, printed.reason);
  assert.equal(printed.text, '  let a = { id: 1, "user name": "x", "2fa": true }');

  // A quoted key that IS a name comes back bare — a text difference with no tree behind it.
  const quoted = step('let a = { "id": 1 }');
  assert.equal(print(quoted, { indent: 1 }).text, '  let a = { id: 1 }');
  assert.deepEqual(stripSpans(step('let a = { id: 1 }')), stripSpans(quoted));
});

// ---- `A1-2` — the request --------------------------------------------------

/** One source per shape the request half of the grammar has. Text again, not trees, because the
 *  clause ORDER is the whole point of the first row and a tree cannot see it. */
const REQUEST_SPELLINGS: readonly string[] = [
  'api POST /orders body { itemId: 1, qty: 2 }',
  'api POST /orders body [1, 2]',
  'api POST /x body from "./payloads/order.json"',
  'api POST /x body text "not-json-data"',
  'api POST /auth/login form email=env(ADMIN_EMAIL), password=env(ADMIN_PW)',
  'api POST /x upload "../payloads/sample.png" as "image"',
  'api POST /x upload "./f.png" as "image" type "image/png" form caption="hi", n=2',
  'api root GET /health',
  'api GET /x timeout 2s',
  'api GET /x without redirects',
  'api GET /x as "checkout"',
];

test('every shape the request line has prints back as the line it was written as', () => {
  for (const line of REQUEST_SPELLINGS) {
    const printed = print(step(line), { indent: 1 });
    assert.equal(printed.ok, true, `${line}: ${printed.reason ?? ''}`);
    assert.equal(printed.text, `  ${line}`, line);
  }
});

test('the request line is spelled in the grammar’s clause order, not the AST’s field order', () => {
  // THIS IS AN `A0-1` DEFECT, found while reading `parseApiRequestLine` to scope `A1-2`.
  // `ApiRequestSpec` lists `tag` beside `path`, so the first printer emitted `as` right after the
  // path — and the parser takes `as` LAST, after `timeout` and `without redirects`. A step with a
  // tag AND a timeout therefore printed `api GET /x as "l" timeout 2s`, which does not parse at
  // all: `unexpected \`timeout\` at end of step`.
  //
  // NO GATE COULD HAVE SEEN IT. The corpus holds 10 `as` labels and 6 `timeout`s and the two sets
  // are **disjoint**, so the per-node round trip was green on every file that exists. The shape
  // below is the one a form produces the moment somebody names a request and bounds it.
  const all = 'api GET /x body { a: 1 } timeout 2s without redirects as "label"';
  const printed = print(step(all), { indent: 1 });
  assert.equal(printed.ok, true, printed.reason);
  assert.equal(printed.text, `  ${all}`);

  // And it re-parses, which is the claim the text assertion above is standing in for.
  const { diagnostics } = parseSource(`test "t"\n${printed.text}\n`);
  assert.deepEqual(diagnostics.filter((d) => d.severity === 'error'), []);
});

test('an api step’s indented block carries its headers and its retry clause', () => {
  const withHeaders = 'api GET /orders/all\n    header "Authorization" is "Bearer {t}"\n    header "Accept" is "application/json"';
  assert.equal(print(step(withHeaders), { indent: 1 }).text, `  ${withHeaders}`);
  const withRetry = 'api GET /jobs/1\n    retry honoring "Retry-After" up to 3';
  assert.equal(print(step(withRetry), { indent: 1 }).text, `  ${withRetry}`);
});

test('`wait until api` keeps its two timeouts apart', () => {
  // `timeout` is how long one poll’s request may take; `timeout wait` is the whole poll budget
  // (`ast.ts` on `WaitUntilApiStmt.waitMs`). They are different clauses on one line and folding
  // them together would silently change the program rather than the text.
  const both = 'wait until api GET /jobs/1 timeout 3s timeout wait 5m\n    header "X" is "y"\n    expect status equals 200';
  const printed = print(step(both), { indent: 1 });
  assert.equal(printed.ok, true, printed.reason);
  assert.equal(printed.text, `  ${both}`);

  const bare = 'wait until api GET /jobs/1\n    expect status equals 200';
  assert.equal(print(step(bare), { indent: 1 }).text, `  ${bare}`);
});

test('a `with each` table sits above the test it belongs to, and its columns are padded', () => {
  // The one construct whose source position is OUTSIDE the declaration that owns it: the table is
  // parsed between the tags and the `test` header, so it is emitted from `printTest` rather than
  // from the body loop.
  const table = 'with each\n  | a | bb   |\n  | 1 | "xx" |\n  | 2 | "y"  |\ntest "t"\n  api GET /x';
  const { program, diagnostics } = parseSource(`${table}\n`);
  assert.deepEqual(diagnostics.filter((d) => d.severity === 'error'), []);
  const printed = print(program.tests[0]!);
  assert.equal(printed.ok, true, printed.reason);
  // The padding is not decoration: `format` writes it, and the printer must be a fixpoint of
  // `format` or every insertion through `insertIntoSource` is refused.
  assert.equal(printed.text, table);
  const formatted = format(printed.text + '\n');
  assert.equal(formatted.formatted, printed.text + '\n');

  const fromFile = 'with each from "./data/x.csv"\ntest "t"\n  api GET /x';
  assert.equal(print(parseSource(`${fromFile}\n`).program.tests[0]!).text, fromFile);

  // Tags stay above the table, which is where `parseTest` reads them.
  const tagged = '@smoke @orders\nwith each\n  | row     |\n  | "alpha" |\ntest "t {row}"\n  api GET /x';
  assert.equal(print(parseSource(`${tagged}\n`).program.tests[0]!).text, tagged);
});

test('the request half refuses the shapes that have no source', () => {
  const sl = (v: string): Value => ({ type: 'StringLit', value: v, parts: [{ kind: 'text', value: v }], span: SYNTHETIC });
  const n = (v: number): Value => ({ type: 'NumberLit', value: v, raw: String(v), span: SYNTHETIC });

  // `form` with no fields: `parseFormFields` demands one, so `api POST /x form` is not a program.
  const emptyForm: Node = { type: 'ApiStep', service: null, method: 'POST', path: { type: 'PathExpr', raw: '/x', span: SYNTHETIC }, body: { type: 'FormBody', fields: [], span: SYNTHETIC }, headers: [], timeoutMs: null, followRedirects: true, retryAfter: null, tag: null, span: SYNTHETIC } as unknown as Node;
  const ef = print(emptyForm);
  assert.equal(ef.ok, false);
  assert.match(ef.reason ?? '', /at least one field/);

  // A form key is a bare identifier by grammar and has NO quoted spelling — unlike a JSON key,
  // which is the row above this one in `A1-1`. Same-looking field, opposite verdict.
  const badKey: Node = { type: 'ApiStep', service: null, method: 'POST', path: { type: 'PathExpr', raw: '/x', span: SYNTHETIC }, body: { type: 'FormBody', fields: [{ type: 'FormField', key: 'user name', value: sl('x'), span: SYNTHETIC }], span: SYNTHETIC }, headers: [], timeoutMs: null, followRedirects: true, retryAfter: null, tag: null, span: SYNTHETIC } as unknown as Node;
  const bk = print(badKey);
  assert.equal(bk.ok, false);
  assert.match(bk.reason ?? '', /a form key is a bare identifier/);

  // A ragged table: `parseDataTable` reports a cell-count mismatch rather than building one, so a
  // printed one would be a file the author could not have written.
  const ragged: Node = { type: 'InlineDataTable', columns: ['a', 'b'], rows: [[n(1)]], span: SYNTHETIC } as unknown as Node;
  const rg = print(ragged);
  assert.equal(rg.ok, false);
  assert.match(rg.reason ?? '', /1 cell\(s\) and the header has 2/);

  // A table with a header and no rows is `TF0..`'s EMPTY_BLOCK, and one with no columns is not a
  // table at all.
  assert.match(print({ type: 'InlineDataTable', columns: ['a'], rows: [], span: SYNTHETIC } as unknown as Node).reason ?? '', /at least one data row/);
  assert.match(print({ type: 'InlineDataTable', columns: [], rows: [], span: SYNTHETIC } as unknown as Node).reason ?? '', /at least one column/);

  // A `wait until api` with no `expect` waits for nothing: the block is where the condition lives.
  const noCondition: Node = { type: 'WaitUntilApiStmt', request: { service: null, method: 'GET', path: { type: 'PathExpr', raw: '/x', span: SYNTHETIC }, body: null, headers: [], timeoutMs: null, followRedirects: true, retryAfter: null, tag: null }, expects: [], waitMs: null, span: SYNTHETIC } as unknown as Node;
  const nc = print(noCondition);
  assert.equal(nc.ok, false);
  assert.match(nc.reason ?? '', /no condition to wait for/);
});

// ---- `A1-3` — the assertion -------------------------------------------------

/** One row per response subject and per value matcher. Text again: `is` is a copula the AST does
 *  not record, so which rows carry one is a printer decision a tree comparison cannot see. */
const ASSERTION_SPELLINGS: readonly string[] = [
  // the subjects
  'expect status equals 200',
  'expect duration is less than 500ms',
  'expect request connects',
  'expect header "content-type" contains "json"',
  'expect body.items[0].price equals 9.99',
  'expect body equals { a: 1 }',
  'expect body text contains "Not Found"',
  'expect body bytes has count 1024',
  'expect body csv[0].name equals "x"',
  'expect body pdf text contains "Invoice"',
  'expect {orderId} is greater than 0',
  // the matchers
  'expect request fails',
  'expect request fails matching "certificate"',
  'expect body.items has count 3',
  // `D1326` (`M242` `A`)
  'expect body.items has count at least 1',
  'expect body.items has count at most 50',
  'expect body.errors is empty',
  'expect body.items is not empty',
  'expect body has value "x"',
  'expect body matches subset { id: 1 }',
  'expect body text matches "json"',
  'expect body matches schema "ProductDto" from "/openapi.json"',
  'expect body matches schema "ProductDto" from root "/openapi.json"',
  'expect body bytes matches file "expected.pdf"',
  // negation, softness, quantification
  'check status not equals 404',
  'expect body.name is not less than 3',
  'expect all body.id equals 1',
  'check any body.items[0].price is greater than 0',
  // the three statements that read or announce a response
  'capture body.accessToken as token',
  'capture header "X-Trace" as trace',
  'capture status as code',
  'capture header "location" matching "/orders/(\\\\d+)" as id',
  'login("a", "b")',
  'create order(env(K))',
  'log "first item is {firstId}"',
  'log warn "careful"',
  'log error "bad" to console',
];

/** A step in a test that already has an `api` step, so a response subject has something to read. */
function assertionStep(line: string): Step {
  const { program, diagnostics } = parseSource(`test "t"\n  api GET /x\n  ${line}\n`);
  assert.deepEqual(diagnostics.filter((d) => d.severity === 'error'), [], line);
  const node = program.tests[0]?.body[1];
  assert.ok(node, line);
  return node;
}

test('every response subject and value matcher prints back as the line it was written as', () => {
  for (const line of ASSERTION_SPELLINGS) {
    const printed = print(assertionStep(line), { indent: 1 });
    assert.equal(printed.ok, true, `${line}: ${printed.reason ?? ''}`);
    assert.equal(printed.text, `  ${line}`, line);
  }
});

test('a body path dots every property, including the first', () => {
  // The one difference from an interpolation's path, where the first segment IS the name and takes
  // no dot. Both directions still parse, which is what makes the error invisible without this.
  assert.equal(print(assertionStep('expect body.id equals 1'), { indent: 1 }).text, '  expect body.id equals 1');
  assert.equal(print(step('let a = {order.id}'), { indent: 1 }).text, '  let a = {order.id}');

  // The whole body has no path at all, and an index opens one without a dot.
  assert.equal(print(assertionStep('expect body equals { a: 1 }'), { indent: 1 }).text, '  expect body equals { a: 1 }');
  assert.equal(print(assertionStep('expect body[0].id equals 1'), { indent: 1 }).text, '  expect body[0].id equals 1');
});

test('a `log` level is printed only when it is not the default', () => {
  // THIRD INSTANCE OF ONE SHAPE, THIRD DIFFERENT ANSWER. `parseLogStep` defaults an omitted level
  // to `info`, so `log "x"` and `log info "x"` are the same node and the AST cannot say which was
  // written — `Stage`'s situation exactly. `Stage` REFUSED, because its two spellings parse to
  // different programs; a JSON key is PICKED bare; and this is picked *omitted*, because that is
  // what every `log` line in the corpus writes.
  const implicit = assertionStep('log "x"');
  const explicit = assertionStep('log info "x"');
  assert.deepEqual(stripSpans(implicit), stripSpans(explicit));
  assert.equal(print(explicit, { indent: 1 }).text, '  log "x"');
  // A level that is not the default has to survive, or the assertion above is just "drop it".
  assert.equal(print(assertionStep('log warn "x"'), { indent: 1 }).text, '  log warn "x"');
  assert.equal(print(assertionStep('log debug "x" to html'), { indent: 1 }).text, '  log debug "x" to html');
});

test('A2-2: a crawl, its three seeds, and the body order the AST stopped recording', () => {
  const crawl = (src: string): Node => {
    const { program, diagnostics } = parseSource(src);
    assert.deepEqual(diagnostics.filter((d) => d.severity === 'error'), [], src);
    const c = program.crawls?.[0];
    assert.ok(c, src);
    return c;
  };

  // The whole construct, in the order this printer picks.
  const whole = [
    '@crawl @vuln',
    'crawl "the documented surface" as peer, shopper',
    '  seed openapi root "/openapi.json"',
    '  seed traffic',
    '  seed spider adminConsole "/admin"',
    '    max pages 60',
    '    max depth 2',
    '  exclude "/v1/contract-demo/*"',
    '  check response has no critical authorization violations',
    '',
  ].join('\n');
  assert.equal(print(crawl(whole)).text, whole.trimEnd());

  // **The body order is a spelling the AST stopped recording — and this is the test that says so.**
  // `parseCrawlBody` files seeds, excludes and steps into three arrays, so these two sources are
  // ONE node and must print identically. Fourth instance of the normalisation family, and the
  // fourth different answer: `Stage` refuses, a JSON key is picked bare, a `log` level is picked
  // omitted, and this is picked in field order.
  const declared = 'crawl "s"\n  seed traffic\n  exclude "/x"\n  expect status equals 200\n';
  const shuffled = 'crawl "s"\n  expect status equals 200\n  exclude "/x"\n  seed traffic\n';
  assert.deepEqual(stripSpans(crawl(declared)), stripSpans(crawl(shuffled)), 'the two spellings are one node');
  assert.equal(print(crawl(shuffled)).text, print(crawl(declared)).text);
  assert.equal(print(crawl(shuffled)).text, declared.trimEnd());

  // `seed traffic` takes no argument; the other two take an optional service before the string.
  assert.equal(print(crawl('crawl "s"\n  seed traffic\n')).text, 'crawl "s"\n  seed traffic');
  assert.equal(print(crawl('crawl "s"\n  seed openapi "/o.json"\n')).text, 'crawl "s"\n  seed openapi "/o.json"');
  assert.equal(print(crawl('crawl "s"\n  seed spider "/a"\n')).text, 'crawl "s"\n  seed spider "/a"');

  // Each spider cap is independently optional, so all four combinations are different output and a
  // fixture carrying only the both-present case cannot tell them apart.
  assert.equal(print(crawl('crawl "s"\n  seed spider "/a"\n    max pages 5\n')).text, 'crawl "s"\n  seed spider "/a"\n    max pages 5');
  assert.equal(print(crawl('crawl "s"\n  seed spider "/a"\n    max depth 3\n')).text, 'crawl "s"\n  seed spider "/a"\n    max depth 3');

  // A crawl with no `as` and no tags is the commonest shape in the corpus (12 of 22 have no
  // session, 16 of 22 no tag), so the absent case is the one a header bug would hide behind.
  assert.equal(print(crawl('crawl "bare"\n  seed traffic\n')).text, 'crawl "bare"\n  seed traffic');
});

test('A2-2: a crawl the parser will not read back is refused, not written', () => {
  // An empty body is `EMPTY_BLOCK` at the parser, so a printer that emitted the header alone would
  // be writing a declaration the language cannot take back — `A1-2`'s rule. Unreachable from any
  // source text (the parser never builds one), so it is asserted against the contract, the way
  // `A1-4` settled `diagnose`'s unreachable guard.
  const empty: Node = {
    type: 'CrawlDecl', name: { type: 'StringLit', value: 's', parts: [], span: SYNTHETIC },
    tags: [], sessions: [], seeds: [], excludes: [], body: [], span: SYNTHETIC,
  } as unknown as Node;
  const r = print(empty);
  assert.equal(r.ok, false);
  assert.match(r.reason ?? '', /empty body/);

  // A service name that is not a bare identifier cannot be written back either.
  const badService: Node = {
    type: 'OpenApiSeed', service: 'not an ident',
    source: { type: 'StringLit', value: '/o.json', parts: [], span: SYNTHETIC }, span: SYNTHETIC,
  } as unknown as Node;
  assert.match(print(badService).reason ?? '', /not a service name/);
});

test('A2-1: the three response scan families, every severity, and the negation that reads backwards', () => {
  // Three of the four families, because these are the three whose SUBJECT prints — see the a11y
  // test below, which is the finding this slice turned up. `input handling` is the two-word
  // phrase, the only one a naive `split(' ')` would break.
  for (const src of [
    'expect response has no security violations',
    'expect response has no authorization violations',
    'expect response has no input handling violations',
  ]) {
    assert.equal(print(assertionStep(src)).text, src, src);
  }

  // The floor is a word the AST either has or has not — all four of them, because a fixture using
  // only `critical` cannot see a printer that hardcodes one (`A1-1`'s date-offset finding, whose
  // table held 25 `days` and exactly one `seconds`).
  for (const sev of ['minor', 'moderate', 'serious', 'critical'] as const) {
    const src = `expect response has no ${sev} security violations`;
    assert.equal(print(assertionStep(src)).text, src, src);
  }

  // **`not` goes in front of `has`.** `parseMatcher` eats the negation prefix before it reaches
  // `has`, so `has not no …` and `has no not …` are both unparseable — and 57 of the corpus'
  // 102 scan assertions are negated, because that is how an acceptance test says the scanner
  // FOUND something. Asserted with a floor as well as without, since negation and severity are
  // independent positions in one line and a printer can order them wrongly only when both appear.
  assert.equal(
    print(assertionStep('expect response not has no security violations')).text,
    'expect response not has no security violations',
  );
  assert.equal(
    print(assertionStep('expect response not has no moderate authorization violations')).text,
    'expect response not has no moderate authorization violations',
  );

  // `check` is the other statement that carries these, and it reaches the same matcher.
  assert.equal(
    print(assertionStep('check response has no critical authorization violations')).text,
    'check response has no critical authorization violations',
  );
});

test('A2-1: the a11y matcher prints, and not one a11y assertion does', () => {
  // **The finding that re-sliced this round.** `hasNoA11yViolations` is spelled by the same
  // production as the other three and prints for free — but its only subject is `page`, which is
  // `A3`'s, so every one of the corpus' 16 a11y assertions still refuses. The refusal comes from
  // the SUBJECT.
  //
  // This is worth a test rather than a note because the refusal census that sliced `A2` measured
  // `print(node)` per node and therefore counted all 16 as moving from refused to printable, which
  // is true of the matcher and false of anything a user could write. **A node printing is not the
  // statement containing it printing** — and a tool that measures a rule needs a control as much as
  // the rule does.
  const a11y = assertionStep('expect page has no a11y violations');
  assert.equal(a11y.type, 'ExpectStmt');
  const m = a11y.matcher;
  assert.equal(print(m).text, 'has no a11y violations');
  assert.equal(print(m).ok, true);

  // **`A3-3` TAUGHT THE PRINTER `page`, AND ALL 16 A11Y ASSERTIONS NOW PRINT WHOLE.** `A2-1` wrote
  // the line below as *"when `A3` teaches the printer `page`, this assertion starts passing with no
  // change here"* — right about the mechanism and wrong about this file: nothing in the a11y
  // printer moved, exactly as predicted, and the test still had to be inverted, because a claim
  // that something REFUSES goes red the day it stops. That is the third refusal assertion in this
  // arc to come due (`§6t`), and the reason the round now prefers asserting what a refusal SAYS
  // over asserting that one happens.
  const whole = print(assertionStep('expect page has no serious a11y violations'));
  assert.equal(whole.ok, true, whole.reason);
  assert.equal(whole.text.trim(), 'expect page has no serious a11y violations');
});

test('A2-1: a scan matcher never takes an operand', () => {
  // `parseScanViolationsMatcher` builds these with `value: null` and no spelling supplies one, so
  // this guard is unreachable from any source text — the same shape as `connects`, and resolved
  // the way `diagnose`'s unreachable guard was in `A1-4`: the printer is an exported module with a
  // contract, and that contract covers a node built by hand, which `build.ts` does for the forms.
  const withOperand: Node = {
    type: 'Matcher', name: 'hasNoSecurityViolations', negated: false,
    value: { type: 'NumberLit', value: 1, raw: '1', span: SYNTHETIC }, span: SYNTHETIC,
  } as unknown as Node;
  const r = print(withOperand);
  assert.equal(r.ok, false);
  assert.match(r.reason ?? '', /never takes an operand/);
  // Names the phrase the author writes, not the internal matcher name.
  assert.match(r.reason ?? '', /has no security violations/);
});

test('A3-1: every locator kind prints, and the value keeps its interpolation', () => {
  // The corpus gate above round-trips 2,158 locators and refuses none, which is the broad claim.
  // This is the narrow one, and the two are not the same: the corpus proves the kinds it HAPPENS
  // to contain, weighted the way authors happen to write — `button` 803, `css` 516, `text` 498,
  // `field` 476 against `list` 2 and `xpath` 1. A vocabulary whose rarest member occurs once is a
  // vocabulary one deleted fixture makes untested, so all six are named here.
  for (const kind of ['button', 'field', 'text', 'list', 'css', 'xpath']) {
    const stmt = step(`click ${kind} "Sign in"`);
    const locator = (stmt as unknown as { locator: Node }).locator;
    const r = print(locator);
    assert.equal(r.ok, true, `${kind} refused: ${r.reason ?? ''}`);
    assert.equal(r.text, `${kind} "Sign in"`);
  }

  // **A locator's value is interpolation-aware** (`ast.ts` says so of the `StringLit`), so a
  // `{ref}` has to survive as a reference and not as escaped text. This is the claim the corpus
  // cannot be trusted to make — it is a property of one spelling, not of a frequency.
  const interpolated = (step('click field "Card {index}"') as unknown as { locator: Node }).locator;
  const printed = print(interpolated);
  assert.equal(printed.ok, true);
  assert.equal(printed.text, 'field "Card {index}"');

  // A quote inside a selector is the case `css` makes ordinary — 516 of them in the corpus, and
  // `iframe[title='Payment']` is a real one. It must not come back escaped into a different
  // selector.
  const css = (step(`click css "iframe[title='Payment']"`) as unknown as { locator: Node }).locator;
  assert.equal(print(css).text, `css "iframe[title='Payment']"`);

  // **AND THE CASE THAT ACTUALLY SEPARATES `printString` FROM QUOTING THE COOKED VALUE**, which
  // the three assertions above do not. A mutation replacing `printString(l.value)` with
  // `"${l.value.value}"` survived all of them: `StringLit.value` for `Card {index}` is the eight
  // characters `Card {index}`, so the naive form reproduces an interpolation exactly, and neither
  // a single-quoted selector nor plain text needs escaping at all. An embedded DOUBLE quote is
  // where the two diverge — `.value` holds it raw — so the naive form emits `css "a[href="/x"]"`,
  // which is three tokens and not a string. A double-quoted attribute selector is ordinary CSS,
  // so this is a spelling the corpus simply happens not to contain.
  const quoted = (step('click css "a[href=\\"/x\\"]"') as unknown as { locator: Node }).locator;
  const printedQuoted = print(quoted);
  assert.equal(printedQuoted.ok, true, printedQuoted.reason);
  assert.equal(printedQuoted.text, 'css "a[href=\\"/x\\"]"');
  // And it survives the round trip, which is the claim that matters — a string that re-lexes to
  // something else would be caught here and nowhere above.
  const back = (step(printedQuoted.text.replace(/^/, 'click ')) as unknown as { locator: { value: { value: string } } }).locator;
  assert.equal(back.value.value, 'a[href="/x"]');
});

test('A3-2: the three browser statements, including the two click kinds the corpus barely has', () => {
  // The corpus round-trips 728 clicks, 417 fills and 231 opens and refuses none — the broad claim.
  // The narrow one is about distribution: `single` is **770 of 774**, against `double` 2 and
  // `right` 2. `A3-1` recorded the same shape for `xpath` (1 occurrence) and the same argument
  // applies — a variant this rare is one deleted fixture away from being untested, and its printer
  // is a branch that would then be reached by nothing.
  assert.equal(print(step('click button "Buy"')).text, 'click button "Buy"');
  assert.equal(print(step('double click button "Buy"')).text, 'double click button "Buy"');
  assert.equal(print(step('right click button "Buy"')).text, 'right click button "Buy"');

  // The kind is a PREFIX, which the parser fixes in two functions (`parseClickStep` takes `click`;
  // `parseDoubleOrRightClickStep` takes `double`/`right` and then expects `click`). Asserted as a
  // round trip rather than as a string, because word order is the one thing a prefix can get wrong
  // and a re-parse is what notices.
  for (const src of ['double click text "Row"', 'right click css "#menu"']) {
    const back = print(step(src));
    assert.equal(back.ok, true, back.reason);
    assert.deepEqual(stripSpans(step(back.text)), stripSpans(step(src)), src);
  }

  // `open` is one interpolation-aware string — 35 of 281 corpus opens carry a `{ref}`, because a
  // path is usually the first place a captured id is used.
  assert.equal(print(step('open "/orders"')).text, 'open "/orders"');
  assert.equal(print(step('open "/orders/{orderId}"')).text, 'open "/orders/{orderId}"');

  // **AND THE ESCAPING CASE, WHICH IS THE ONE THAT MAKES `printString` NECESSARY — second time in
  // two slices that the interpolation argument turned out to be the wrong argument.** `A3-1`'s doc
  // comment justified `printString` by interpolation and a mutation walked straight through it,
  // because `StringLit.value` holds `/orders/{orderId}` as those exact characters; the naive form
  // reproduces every `{ref}` perfectly. What it cannot reproduce is an escape, because `.value`
  // holds a quote RAW. So the claim is made here, on both statements that carry a string.
  assert.equal(print(step('open "/search?q=\\"blue\\""')).text, 'open "/search?q=\\"blue\\""');
  assert.equal(print(step('fill field "Note" with "he said \\"hi\\""')).text, 'fill field "Note" with "he said \\"hi\\""');

  // **A fill takes a VALUE, not a string**, which is why it routes through `A1-1`'s union rather
  // than through `printString`: the corpus fills with `StringLit` 422 times, `EnvRef` 12 and
  // `Interp` 3. A printer that quoted the value would round-trip 422 of 437 and turn the other
  // fifteen into literal text — green against the common case and wrong where it matters.
  assert.equal(print(step('fill field "Email" with "a@b.c"')).text, 'fill field "Email" with "a@b.c"');
  assert.equal(print(step('fill field "Email" with {email}')).text, 'fill field "Email" with {email}');
  const envFill = print(step('fill field "Email" with env(USER_A_EMAIL)'));
  assert.equal(envFill.ok, true, envFill.reason);
  assert.equal(envFill.text, 'fill field "Email" with env(USER_A_EMAIL)');
});

test('A3-3: the five state words, the copula the tree does not keep, and the two browser subjects', () => {
  // **ALL FIVE, because the parser holds them in ONE closed family** (`STATE_WORDS`) with one
  // spelling. Slicing them by frequency — `visible` 585 against `disabled` 1 — would have invented
  // a distinction the grammar does not make and left `is disabled` refusing while `is hidden`
  // printed, which is not a rule anybody could recover from the output. `§4g` named two; the
  // grammar named five.
  for (const word of ['visible', 'hidden', 'enabled', 'disabled', 'checked']) {
    assert.equal(print(assertionStep(`expect button "Buy" is ${word}`)).text.trim(), `expect button "Buy" is ${word}`);
    assert.equal(print(assertionStep(`expect button "Buy" is not ${word}`)).text.trim(), `expect button "Buy" is not ${word}`);
  }

  // **THE COPULA IS OPTIONAL AND THE TREE DOES NOT KEEP IT** (`FS-08`) — the fifth member of the
  // normalisation family. `expect button "Buy" visible` and `… is visible` parse to the identical
  // node, so both round-trip and the printer must simply choose. The choice is measured, not
  // preferred: **623 of 623** state assertions in the corpus are written with `is`, and `format`
  // preserves whichever spelling it is handed rather than normalising, so there was no formatter
  // answer to inherit. Asserted as a CONVERGENCE — two spellings in, one out — because that is the
  // claim, and a test that only checked the `is` form would pass against a printer that echoed
  // whatever it was given, which is not what this node can do.
  const withCopula = assertionStep('expect button "Buy" is visible');
  const without = assertionStep('expect button "Buy" visible');
  assert.deepEqual(stripSpans(withCopula), stripSpans(without), 'the copula leaves no trace in the tree');
  assert.equal(print(without).text.trim(), 'expect button "Buy" is visible');

  // A state is operand-free — not one of the corpus's 622 carries a value — so the guard exists
  // and is unreachable from source, the same shape as `connects` and resolved the same way: tested
  // against the contract, since the node is constructible by anything holding the type.
  const withOperand: Node = { type: 'Matcher', name: 'visible', negated: false, value: { type: 'BoolLit', value: true, span: SYNTHETIC }, span: SYNTHETIC } as unknown as Node;
  assert.match(print(withOperand).reason ?? '', /never takes an operand/);

  // `page` carries no data at all — `ast.ts` calls it and `response` deliberately parallel — and
  // teaching it is what unblocks the 16 a11y assertions that have printed since `A2-1` and been
  // unreachable because their only subject would not.
  assert.equal(print(assertionStep('expect page has no a11y violations')).text.trim(), 'expect page has no a11y violations');
  assert.equal(print(assertionStep('expect page has no critical a11y violations')).text.trim(), 'expect page has no critical a11y violations');

  // And a state matcher is not tied to a locator: the corpus puts one on a `status` and one on a
  // `{value}`. Nonsense to a reader, accepted by the grammar, and the printer must not assume a
  // subject it was never promised.
  assert.equal(print(assertionStep('expect status is visible')).text.trim(), 'expect status is visible');
});

test('A3-4: `within`, the frame word the corpus barely has, and the nesting it does not have at all', () => {
  /** A block spans lines, so it needs its own parse rather than `step`'s single line. */
  const block = (src: string): Step => {
    const { program, diagnostics } = parseSource(`test "t"\n${src}\n`);
    assert.deepEqual(diagnostics.filter((d) => d.severity === 'error'), [], src);
    const node = program.tests[0]?.body[0];
    assert.ok(node, src);
    return node;
  };
  const roundTrip = (src: string) => {
    const printed = print(block(src), { indent: 1 });
    assert.equal(printed.ok, true, printed.reason);
    assert.equal(printed.text, src, src);
  };

  roundTrip('  within css "#cart"\n    click button "Remove"');

  // **`frame` is 4 of 404 — `A3-1`'s `xpath` again.** It is a word rather than a seventh
  // `LocatorKind` because it is orthogonal: every locator kind is legal after it, and what it
  // changes is which DOCUMENT the locator resolves in, not how it resolves.
  roundTrip('  within frame css "iframe[title=\'Payment\']"\n    fill field "CVC" with "123"');

  // **NESTING, WHICH THE CORPUS CANNOT SHOW.** All 403 blocks are at depth 1, and the grammar
  // accepts a `within` inside a `within` — so a printer written to the measured depth would have
  // been a printer written to a coincidence. The body goes through `printNode` at `level + 1` like
  // any other block, and this is the assertion that the indentation compounds rather than resets.
  roundTrip('  within css "#outer"\n    within css "#inner"\n      click button "Go"');

  // A multi-statement body, since 8 of the corpus's blocks hold more than one and the printer
  // emits them from a loop that a one-step fixture cannot distinguish from a single append.
  roundTrip('  within css "#form"\n    fill field "Email" with "a@b.c"\n    click button "Save"\n    expect text "Saved" is visible');

  // An empty body refuses, for `printCrawl`'s reason: the parser rejects it outright (*this
  // `within` has no steps*), so a printer that emitted one would write a block nothing reads back.
  // Constructed, because the parser will not produce one.
  const empty: Node = { type: 'WithinBlock', locator: { type: 'Locator', kind: 'css', value: { type: 'StringLit', value: '#x', parts: [{ kind: 'text', value: '#x' }], span: SYNTHETIC }, span: SYNTHETIC }, frame: false, body: [], span: SYNTHETIC } as unknown as Node;
  const r = print(empty);
  assert.equal(r.ok, false);
  assert.match(r.reason ?? '', /does not parse/);
});

test('the assertion half refuses what belongs to another door', () => {
  // A locator, a page and an observed network request are the browser's vocabulary. They refuse BY
  // NAME rather than silently, so the census in the gate above can be read as a worklist.
  //
  // **Two halves of this test have now retired** — the scan half in `A2-1`, the locator half in
  // `A3-3`. Neither was deleted, because the claim each was making is about the SHAPE of a
  // refusal (it names the node kind, so the gate's census reads as a worklist) rather than about
  // which node happens to carry it. What is left is the part still nobody's.
  //
  // **AND THE THIRD HALF RETIRED IN `A4-4`**, which is what closing a printer looks like: `of
  // request to "…"` now PRINTS, because a `NetworkRequestRef` has a printer. The assertion is
  // inverted rather than deleted, for the reason the other two were — the claim is about a
  // refusal's shape, and a round-trip through the construct is the stronger statement of the
  // opposite. This is the last of the three.
  const observed = assertionStep('expect status of request to "/api/orders" equals 201');
  const or = print(observed, { indent: 1 });
  assert.ok(or.ok, or.ok ? '' : or.reason);
  assert.equal(or.text.trim(), 'expect status of request to "/api/orders" equals 201');

  // `capture {x} as y` is `TF0..`-rejected by the parser (`D130`), so a printer that emitted it
  // would be writing a step nothing can read back.
  const bad: Node = { type: 'CaptureStmt', subject: { type: 'ValueSubject', ref: [{ kind: 'prop', name: 'orderId' }], span: SYNTHETIC }, name: 'saved', span: SYNTHETIC } as unknown as Node;
  const br = print(bad);
  assert.equal(br.ok, false);
  assert.match(br.reason ?? '', /cannot be a `\{variable\}`/);

  // `connects` is the one matcher that never takes an operand at all.
  const conn: Node = { type: 'Matcher', name: 'connects', negated: false, value: { type: 'NumberLit', value: 1, raw: '1', span: SYNTHETIC }, span: SYNTHETIC } as unknown as Node;
  assert.match(print(conn).reason ?? '', /never takes an operand/);
});
