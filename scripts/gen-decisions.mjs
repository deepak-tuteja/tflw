#!/usr/bin/env node
// Generates `DECISIONS.md` — the public resolution target for the private notation both public
// repositories are written in (`M152`, D666-D684).
//
// The problem this exists for: `SPEC.md`, `GRAMMAR.md`, `CHANGELOG.md`, `CONTRIBUTING.md` and the
// package READMEs cite `P#43`, `D318` and `M137d` roughly 950 times. Every one of those names a
// block in a file `.gitignore` excludes (lines 33-37), so every one is a pointer a reader outside
// this working tree cannot follow, with nothing on the page to say it is dead. `M149a-02` and
// `M149b-01` described the 52 that spell a filename; the other ~900 spell an identifier instead and
// are the same defect (D666).
//
// The fix is not to delete the citations and not to publish the records. It is to lift the cited
// blocks — verbatim, never summarised (D668) — into one tracked document the citations can point
// at. Nothing here paraphrases: if an extracted block does not stand alone out of context, the fix
// is written into the private record and this is re-run (D669), so the published text and the
// design record can never say different things.
//
// Three properties are checked, in two tiers, because the extraction source does not exist on a CI
// runner (D683). `--check` says which tier it ran. It never prints a bare green for a tier it
// skipped, which is the whole reason this ledger's `D527` exists.

import { readFileSync, writeFileSync, existsSync, readdirSync, realpathSync } from 'node:fs';
import { committableFiles, describeCorpus } from './committable.mjs';
import { fileURLToPath } from 'node:url';
import { join, dirname, basename, extname } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUTPUT = 'DECISIONS.md';

// ---------------------------------------------------------------------------------------------
// Citation collection — what tracked prose actually asks for
// ---------------------------------------------------------------------------------------------

/**
 * The three citation spellings. `P#n` indexes `PLAN.md`'s ordered list (D671); `D<n>` is the modern
 * decision sequence; `M<n>` is a milestone. `(?<![\w#])` keeps `#D12` and `xM4` out, and the `#` in
 * particular stops `P#43` being re-read as a bare `43`.
 *
 * The `+`/`=` boundaries and the uncaptured `s` tail are `M169a` (`D861`), and both exist because
 * `M164-08` pointed this pattern at *code* instead of prose. `+` and `=` are base64's two non-word
 * characters, so `…Xg+M7w==` — the tail of a `sha512-` integrity hash in the sibling's
 * `package-lock.json` — reads as a citation of `M7w` without them.
 *
 * `M164-08`'s row proposed `/` alongside those two and **that third is wrong**. Measured over the
 * tracked markdown corpus before changing anything (D716): `+` and `=` cost **0 citations** and take
 * the only lockfile that produced a false identifier from 1 to 0, while `/` costs **288 real
 * citations** — `D97/D98/D102` in `CHANGELOG.md`, `D631/D632` in `SPEC.md`, `M130b/M134a` — because
 * a slash is how this corpus writes a list. A repair proposed from one example and applied without
 * measuring is the shape `M167` names; the row is amended in place rather than followed.
 *
 * `s` is not a sub-milestone letter. `packages/lang/test/teaching.test.ts:223` reads *"keeps M84s
 * exact wording"* — a possessive whose apostrophe was dropped — and `M\d{1,4}[a-z]?\d?` reads that
 * `s` as a sub-milestone of `M84`. The site's real citation is lost *and* an identifier nothing
 * defines is demanded in its place, which is the worst of both directions. Taking `s` out of the
 * class and allowing it as an uncaptured tail cites `M84`, which is what the sentence says.
 * Measured: no identifier ending in `s` is defined anywhere in the records or cited in tracked
 * prose, so the narrowing moves nothing today. It does imply a rule worth stating — do not mint a
 * sub-milestone `s`, because English already spells that.
 */
export const CITATION = /(?<![\w#+=])(D\d{1,4}[a-rt-z]?|M\d{1,4}[a-rt-z]?\d?|P#\d{1,4}[a-rt-z]?)s?\b(?![+=])/g;

/**
 * A range citation cites its interior (D681). `SPEC.md` writes `D93-D122` and `CHANGELOG.md` writes
 * `M9–M28`; a reader who follows either wants the thirty entries between the endpoints, not the two
 * ends. Measured at the baseline: 52 ranges implying 220 interior identifiers, 92 of them cited
 * nowhere else. An index that resolved only the endpoints would answer two thirtieths of that
 * question and report itself complete.
 *
 * Both endpoints must name the same sequence and the dash must be tight (`M169a`, `D861`). The
 * right-hand letter used to be optional and the dash used to permit surrounding space, and against
 * code that read `M136b — D427` at `packages/lsp-server/test/protocol.test.ts:405` as the span
 * `M136`–`M427`: **290 invented identifiers out of two citations and a piece of sentence
 * punctuation**, the single largest source of false demand in either repository. It is not a range
 * in any sense — this house writes `` `X` — prose `` on most lines of most records. Measured over
 * tracked prose, excluding `DECISIONS.md` as `collectCitations` already excludes it: every range is
 * tight and letter-qualified already, so both narrowings cost nothing.
 *
 * Narrowing a rule that *supplies* citations is the direction that fails silently, so it is worth
 * naming what catches it rather than trusting the measurement to stay true: `D675`'s second clause.
 * An interior identifier reached only through a range has a published entry and no other citation,
 * so a range that quietly stops expanding turns its interior into orphans and `--check` goes red.
 */
export const RANGE = /(?<![\w#])([DM])(\d{1,4})[a-z]?[-–—]\1(\d{1,4})[a-z]?\b/g;

/**
 * Whether a file's range-shaped strings are ranges at all. `D861`: `RANGE` must not expand inside a
 * corpus it did not author. The convention is prose's — `SPEC.md` writes `D93-D122` meaning the
 * thirty entries between the ends — and a range-shaped string in code is not using it:
 * `packages/lang/test/grammarCoverage.test.ts` names a coverage span `M29-M53` as a fixture, and
 * expanding it manufactures 23 identifiers no site cites, each then reading as an unresolved
 * citation demanding an entry.
 *
 * Markdown is that corpus, and it is the whole of today's corpus, so this decides nothing until
 * `M169b` widens the demand over code. It is written now because the widening is what makes it
 * matter, and a rule added in the same edit as its first violation is a rule nobody measured.
 *
 * **`M169d3` (`D862`) — this is a rule about a corpus, and the sibling's is a different corpus.**
 * The paragraph above generalises from one file in THIS repository, and the generalisation does not
 * survive contact with `testFlow-tests`: measured over its 763 tracked non-prose files, there are
 * **15 range-shaped strings and all 15 are tight, same-sequence and written by a person in a
 * comment** — `D16-D19 never designed one`, `D57-D59`, `D67-D72`, `D340–D345`, `M0-M4`. Not one is
 * a fixture value. Refusing to expand them there would have cost seven interior identifiers
 * (`D18 D342 D344 D43 D68 D69 D71`), every one of them already published, and left the pin
 * disagreeing with the sibling's own reading in the direction that cannot be cleared by editing
 * either document — `M154d`'s failure, at corpus scale.
 *
 * So the predicate stays this repository's answer for this repository's files, and
 * `refresh-sibling-citations.mjs` passes its own. What is shared is the *question*, not the answer.
 */
export function expandsRanges(path) {
  return path.endsWith('.md');
}

/**
 * Fences whose info string marks them as tflw's own output, reproduced verbatim. A citation inside
 * one is not a citation — `# emitted by tflw M137d — sec/error-detail-disclosure` is a line tflw
 * prints, quoted so a reader can recognise it (D673). Two exist today, both in the docs site.
 *
 * Every *other* fence counts, and that distinction is load-bearing: 89 of `GRAMMAR.md`'s citations
 * live in comments inside its untagged EBNF fences (`# D105-D107, §4.5`). Those are authored prose
 * addressed to a reader, and a blanket fence exclusion would have dropped them — 99 citations
 * silently, in the milestone whose subject is citations nobody can follow.
 */
export const PRODUCT_FENCE_INFO = new Set(['tflw', 'console']);

/**
 * Whether the position sits inside an inline code span — i.e. whether what follows is being
 * *quoted* rather than made. Shared by both gates that read this corpus, for the reason `D697`
 * records: a rule one of them learned the hard way must not be re-derived by the next one.
 *
 * `verify-citations` needs it becausethe preamble's own glossary row reads `` | `decision 43`, `#43` | `P#43` — … | ``, and
 * that row exists to teach the reader the very spelling this gate objects to. Flagging it would be
 * the gate objecting to its own documentation, and rewriting it would delete the glossary.
 * `verify-anchors` needs it because `CONTRIBUTING.md` illustrates the shape of a SPEC fragment in
 * backticks, with an ellipsis where the middle would be, and that is not an address to check.
 *
 * Counting backticks before the match is enough — a span cannot open on one line and close on
 * another, and the only double-backtick spans in the corpus are the ones quoting single backticks.
 */
export function inCodeSpan(before) {
  return (before.match(/`/g) ?? []).length % 2 === 1;
}

/** @param {string} text @returns {{line: number, inProductFence: boolean, text: string}[]} */
export function scanLines(text) {
  const out = [];
  let fenceChar = null;
  let info = '';
  text.split('\n').forEach((raw, i) => {
    const open = /^\s*(```+|~~~+)\s*(\S*)/.exec(raw);
    if (open) {
      if (fenceChar === null) {
        fenceChar = open[1][0];
        info = (open[2] || '').toLowerCase();
      } else {
        fenceChar = null;
        info = '';
      }
      return;
    }
    out.push({ line: i + 1, inProductFence: fenceChar !== null && PRODUCT_FENCE_INFO.has(info), text: raw });
  });
  return out;
}

/**
 * Every identifier tracked prose cites, with where. `DECISIONS.md` itself is excluded — it is the
 * answer, not a question, and counting its own headings as citations would let it satisfy D675's
 * conformance gate by existing.
 *
 * `expands` is the range predicate, defaulting to this repository's (`D861`). It is a parameter
 * rather than a constant because `refresh-sibling-citations.mjs` reads a corpus this repository did
 * not author and measured a different answer for it (`D862`).
 *
 * @param {{path: string, text: string}[]} files
 * @param {(path: string) => boolean} [expands]
 * @returns {Map<string, {sites: {file: string, line: number}[], viaRange: boolean}>}
 */
export function collectCitations(files, expands = expandsRanges) {
  /** @type {Map<string, {sites: {file: string, line: number}[], viaRange: boolean}>} */
  const cited = new Map();
  const note = (id, site, viaRange) => {
    const e = cited.get(id) ?? { sites: [], viaRange: true };
    if (site) e.sites.push(site);
    if (!viaRange) e.viaRange = false;
    cited.set(id, e);
  };
  for (const { path, text } of files) {
    if (path === OUTPUT) continue;
    for (const { line, inProductFence, text: ln } of scanLines(text)) {
      if (inProductFence) continue;
      for (const m of ln.matchAll(CITATION)) note(m[1], { file: path, line }, false);
      if (expands(path)) {
        for (const m of ln.matchAll(RANGE)) {
          const [, kind, a, b] = m;
          if (Number(b) <= Number(a)) continue;
          for (let n = Number(a) + 1; n < Number(b); n++) note(`${kind}${n}`, null, true);
        }
      }
    }
  }
  return cited;
}

// ---------------------------------------------------------------------------------------------
// Reading the sibling — this repository's half of the pair `M164-12` is about
// ---------------------------------------------------------------------------------------------
//
// MOVED HERE FROM `refresh-sibling-citations.mjs` BY `M183c` (`D950`), UNCHANGED. That file shells
// out to `gh` at module scope, so importing it fetches from GitHub — which is the reason
// `M164-12` gives for why neither half of this pair is reachable from a test, and therefore why
// the two grammars have only ever been compared by a red arriving late. Nothing below needs a
// network, a ref or a checkout; it sat there because that is where it was written.
//
// `D711` IS UNTOUCHED, AND THIS IS THE OBVIOUS PLACE TO MISREAD IT. That decision refuses a
// *shared reading* — "a shared implementation would agree with itself". What moved is this
// repository's reading, from one of its own files into another of its own files. The sibling's
// `verify-provenance.mjs` still implements the grammar independently and still does not call this.
// What the move buys is that the sibling's self-test can now hold both at once and *contradict*
// one with the other (`D948`), which is the third statement of the rule `D866` asks for.
//
// PROOF OBLIGATION, discharged at build time rather than argued: the pin
// `refresh-sibling-citations.mjs --from-checkout` writes is byte-identical across this move.

/** `testFlow-tests M22` — the sibling naming its own sequence. Blanked before collecting. */
const SIBLING_OWN = /`?testFlow-tests\s+(?:M\d{1,4}[a-z]?\d?|D\d{1,4}[a-z]?)`?/g;
/** `tflw M22` — the sibling naming THIS sequence. The one spelling that overrides the default. */
const SIBLING_THEIRS = /`?tflw\s+(M\d{1,4}[a-z]?\d?|D\d{1,4}[a-z]?)`?/g;
/** A bare `M<n>` in a file that has declared the sibling's own sequence as its default. */
const SIBLING_UNQUALIFIED_M = /(?<![\w#])M\d{1,4}[a-z]?\d?\b/g;

/**
 * `D711`'s per-file default, applied to one of the sibling's markdown files before collecting.
 *
 * Three outcomes, and the first is the one that matters most: a file with no `**Notation.**`
 * paragraph contributes NOTHING rather than contributing a guess. The sibling's own gate is what
 * refuses that state; this only declines to invent an answer for it.
 *
 * @param {string} text @returns {string} the text to collect citations from
 */
export function resolveSiblingProse(text) {
  if (!/\*\*Notation\.\*\*/.test(text)) return '';
  if (!/here is this repository's own/.test(text)) return text.replace(SIBLING_OWN, ' ');
  const kept = [...text.matchAll(SIBLING_THEIRS)].map((m) => m[1]).join(' ');
  return `${text.replace(SIBLING_UNQUALIFIED_M, ' ')}\n${kept}\n`;
}

/**
 * The same for one of the sibling's non-prose files. A `.ts` file carries no `**Notation.**`
 * paragraph, so `own-identifiers.json` answers whose sequence a bare `M<n>` means (`M169d2`) and
 * all this does is blank the explicitly-sibling-qualified form.
 *
 * @param {string} text @returns {string}
 */
export function resolveSiblingCode(text) {
  return text.replace(SIBLING_OWN, ' ');
}

/**
 * The identifiers one file qualifies as THIS repository's, by site (`D866`). The site is the unit:
 * a `tflw M22` in one file re-admits `M22` in that file and nowhere else. Reading another file's
 * context IS inferring from context, which is what the override exists not to do.
 *
 * @param {string} text @returns {Set<string>}
 */
export function siblingQualifiedIn(text) {
  const here = new Set();
  for (const [, id] of text.matchAll(SIBLING_THEIRS)) here.add(id);
  return here;
}

/**
 * What this repository pins out of the sibling's prose — the middle of the sandwich the sibling's
 * `citationsOf` ⊆ … ⊆ `citationsLoose` bracket.
 *
 * @param {{path: string, text: string}[]} files
 */
export function siblingProseCitations(files) {
  return collectCitations(files.map(({ path, text }) => ({ path, text: resolveSiblingProse(text) })));
}

/**
 * The same for the sibling's code corpus. Ranges expand here and `D861` says they do not expand in
 * code — both are right, because they are about different corpora. `D862` records the measurement
 * that separates them: all 15 range-shaped strings in the sibling's code are tight, same-sequence
 * and written by a person in a comment, where this repository's one counterexample is a coverage
 * span used as a test fixture. Refusing to expand would drop seven interior identifiers the
 * sibling's own gate reads, and a pin that disagrees with the reading it is compared against is
 * `M154d`'s unclearable red.
 *
 * @param {{path: string, text: string}[]} files
 */
export function siblingCodeCitations(files) {
  return collectCitations(files.map(({ path, text }) => ({ path, text: resolveSiblingCode(text) })), () => true);
}

// ---------------------------------------------------------------------------------------------
// Anchors — where the private records define an identifier
// ---------------------------------------------------------------------------------------------

/**
 * `PLAN_DOCS_REFRESH.md` numbers its own milestones `M1`-`M6` and `PLAN_CODE_THEME.md` numbers its
 * own `M1`-`M5`. Neither is the global sequence: `PLAN_LOG.md:53` names them `DR-M1-M6` and
 * `CT-M1-M5` precisely because they collide. `SPEC.md`'s `M1` is the API vertical slice
 * (`PLAN.md:2150`), and an extractor that took the nearest heading would have published "Full-site
 * content & messaging audit" as its meaning — a confident falsehood, which is worse than the dead
 * pointer it replaced (R1). These files are not sources for a bare `M<n>`.
 */
export const LOCAL_M_NAMESPACE = new Set(['PLAN_DOCS_REFRESH.md', 'PLAN_CODE_THEME.md', 'PLAN_BRAND_MARK.md']);

/**
 * This milestone's own plan is a record *of the index*, so a block in it that names some other
 * identifier is by construction a citation: `§8`'s proofing tables have a row per entry, and `§9`'s
 * section titles name the decision each class turned into. Left alone, 11 of its table rows became
 * anchor candidates for ids they only discuss — including the one row that says `M133` is published
 * from the wrong record, which would have been published *as* `M133`.
 *
 * It is still the record that takes `D666`–`D688`, and those are written the way every plan writes
 * a decision: the block's title *is* the identifier. So the file anchors through the three forms
 * where that is true and through no other. This is a property of a self-documenting record, not of
 * this filename — any later plan that tabulates the index needs the same line.
 *
 * `PLAN_M169_CITATION_RESOLUTION.md` is the second, and it earned the place by demonstrating the
 * failure twice inside one afternoon. Its `§2.5` tabulated ten identifiers under the heading *these
 * resolve to nothing*, and `tableRow` read the lead cell of each row as a definition — so six of the
 * ten resolved, to the table that lists them as dead. `§2.6` then re-measured, wrote the survivors
 * into a table of their own, and retired the remaining four the same way. **A survey is a supply
 * surface, not only a demand one**: to `collectAnchors` there is no difference between naming an
 * identifier and defining it, and a record whose subject *is* the index says both at once.
 *
 * Harmless while the demand corpus was markdown, because none of the ten is cited in tracked prose
 * and `tableRow` ranks below every heading form, so no id with a real anchor could lose one. Under
 * `M169b`'s widened demand it silently retires ten real findings, which is why this line is the
 * milestone's first edit rather than a note in its acceptance.
 *
 * Two entries after seventeen milestones, and nothing checks the set — a record that tabulates
 * identifiers is recognisable from its content, and `M164-12` is where that question belongs.
 */
const SELF_DOCUMENTING = new Set(['PLAN_M152_DECISION_PROVENANCE.md', 'PLAN_M169_CITATION_RESOLUTION.md']);
const TITLES_ITS_OWN = new Set(['h1', 'heading', 'boldLead']);

/**
 * The forms a private record uses to define an identifier. Ordered by how strongly each says
 * "this block *is* the definition" rather than "this block mentions it" — `pickAnchor` reads the
 * order as precedence (D682).
 *
 * THIS SENTENCE SAID "The seven forms" UNTIL 2026-09-06, WHEN THERE WERE THIRTEEN. It was not alone:
 * `M169-03`'s ledger row said nine and `PLAN_M175` said ten in six places. Four documents, four
 * numbers, none of them the array's. The count is **deleted rather than corrected**, on `D767` —
 * *a count in prose is a copy with no guard* — and the gate prints `ANCHORS.length` instead, so the
 * number now has exactly one source and cannot drift from it. The docblock below already said
 * "nothing checks the set"; that was true of the membership and it was true of the size.
 *
 * `roadmap` is first and applies only to `PLAN.md`: its `- **M1 — API vertical slice.**` list is
 * where the global milestone sequence is actually defined, and nothing else defines it at all.
 *
 * `decisionsTaken` is last-written but not weakest — `**Decisions taken:** \`D647\` — …` is the only
 * anchor `D647` has anywhere, which is why `§1.8`'s "265 of 266" was a property of that
 * measurement's pattern set and not of the records (D684).
 */
// A SEPARATOR FOLLOWED BY A DIGIT IS PART OF THE IDENTIFIER (`D910`, `M177c`). The `(?!-\d)`
// half of this lookahead has been here since the forms were written, so a review row `M2-3` is not
// read as the milestone `M2`. Its `.` sibling was never written, and the corpus uses **25 distinct
// `Mn.m` tokens** — `M1.5`, `M4.4`, `M5.4`, `M10.5`, `M21.5`, `M37.6` and nineteen `M2.x`. Every
// form whose separator class contains `.` therefore reads `## M2.9 — documentation completeness ✅`
// as a title for `M2`, which collected **27 of its 32 anchors** that way.
//
// It was latent, not live — measured 1 identifier affected, **0 published titles wrong**, because
// `M2` resolves through `roadmap`, which is ranked first and is the one form with no `.` in its
// separator class. That is `D900`'s fence finding again (*3 candidates inside fences and 0 picked*)
// and the same reason to close it now rather than note it: what keeps it latent is a ranking, and
// `checkDuplicateTitles` below is the first thing in this file that reads the losers.
const ANCHORS = [
  { kind: 'roadmap', only: 'PLAN.md', re: /^\s*[-*]\s+\*\*`?(M\d{1,4}[a-z]?\d?)(?![-.]\d)`?\s*[—:-]/ },
  // `PLAN.md`'s ordered list sometimes titles an item with the milestone it covers —
  // `109. **M15 — Docs site polish…**`. So `P#109` and `M15` name the same block, in the two
  // namespaces at once: the collision of §1.2 seen from the inside.
  { kind: 'roadmapTitle', only: 'PLAN.md', re: /^\d{1,3}\.\s+\*\*`?(M\d{1,4}[a-z]?\d?)(?![-.]\d)`?\s*[—:-]/ },
  { kind: 'h1', re: /^#\s+.*?`?(D\d{1,4}[a-z]?|M\d{1,4}[a-z]?\d?)(?![-.]\d)`?\s*[—:-]/ },
  { kind: 'heading', re: /^#{1,5}\s+(?:\d+\.\s*)?`?(D\d{1,4}[a-z]?|M\d{1,4}[a-z]?\d?)(?![-.]\d)`?\s*[—.:-]/ },
  // `## M50 shipped 2026-08-02 — collapse `scenario` into `test``: a heading whose id is followed by
  // a word rather than a dash. It has to outrank `headingMid`, because that same line ends
  // `(D127, PLAN_DISCOVERY_EXCLUDE.md)` and a weaker rule reading the parenthetical first would
  // resolve the heading to the decision it *cites* instead of the milestone it *is*.
  { kind: 'headingLoose', re: /^#{1,5}\s+`?(M\d{1,4}[a-z]?\d?)(?![-.]\d)`?\s+\w/ },
  { kind: 'boldLead', re: /^\*\*`?(D\d{1,4}[a-z]?|M\d{1,4}[a-z]?\d?)(?![-.]\d)`?\s*[—.:-]/ },
  { kind: 'decisionsTaken', re: /^\*\*Decisions? taken:?\*\*\s*`?(D\d{1,4}[a-z]?)(?![-.]\d)`?\s*[—-]/ },
  { kind: 'listBold', re: /^\s*[-*]\s+\*\*`?(D\d{1,4}[a-z]?|M\d{1,4}[a-z]?\d?)(?![-.]\d)`?\*{0,2}\s*[—.:-]/ },
  // `PROGRESS.md`'s commit table: `| `b017c9b` | **M71** — … |`, and its milestone status table:
  // `| M20 — test-coverage audit follow-up: … | ✅ | … |`. Both are already one-sentence statements
  // of what a milestone shipped, written when it shipped — which is the shape `D670` wants, found
  // rather than reconstructed.
  { kind: 'progressTable', re: /^\|\s*`?[0-9a-f]{6,10}`?\s*\|\s*\*{0,2}`?(M\d{1,4}[a-z]?\d?)(?![-.]\d)`?\*{0,2}\s*[—-]/ },
  // A heading naming an id parenthetically — `### 1.1 Driver boundary (D5)` — is the section that
  // *takes* the decision under `PLAN_BROWSER_PERF_SECURITY.md`'s own numbering, and it outranks the
  // two generic table kinds: a cell in a scope or index table only *names* an id, and letting a name
  // beat a definition sent `D5`, `D6`, `D9`, `D14` and 30 others to a row of this milestone's own
  // proofing list the moment that list was written.
  //
  // It stays **below** `progressTable`, and that boundary was measured rather than guessed:
  // `progressTable` requires a commit sha in the first cell, so it is `PROGRESS.md` recording what
  // shipped — a written statement, which is what `D670` wants. Ranking the heading above it moved
  // `M69` to a *plan* heading mentioning it in passing and `M77` to a review cluster's title, both
  // of which are about the milestone rather than the milestone's own account of itself. And it stays
  // below `boldLead`, which is what keeps `M50`'s `### M50 shipped … (D127, …)` from resolving
  // `D127` to the milestone that cites it.
  { kind: 'headingMid', re: /^#{1,5}\s+.*?[(`]`?(D\d{1,4}[a-z]?|M\d{1,4}[a-z]?\d?)(?![-.]\d)`?[),`]/ },
  { kind: 'tableLead', re: /^\|\s*\*{0,2}`?(D\d{1,4}[a-z]?|M\d{1,4}[a-z]?\d?)(?![-.]\d)`?\*{0,2}\s*[—:-]\s/ },
  { kind: 'tableRow', re: /^\|\s*\*{0,2}`?(D\d{1,4}[a-z]?|M\d{1,4}[a-z]?\d?)(?![-.]\d)`?\*{0,2}\s*\|/ },
  // An index table whose first column is the category and whose second is the id —
  // `| editors | \`M133\` | D24b's LSP/VS Code catch-up… |`. Weakest of all, so it can only ever win
  // where nothing else matched: `M133` is the one milestone in the corpus with neither a plan of its
  // own nor a `PROGRESS.md` entry, and this row of its arc's index is the only block that states it.
  { kind: 'tableSecond', re: /^\|[^|]*\|\s*\*{0,2}`?(D\d{1,4}[a-z]?|M\d{1,4}[a-z]?\d?)(?![-.]\d)`?\*{0,2}\s*\|/ },
  // `> **`D753` — the timer's `Requires=` fired the run it was supposed to schedule.**` — a
  // `boldLead` inside a blockquote. Every form above anchors at the start of a line, so a title
  // written into a quote was invisible to all of them: `M169-03`, 50 accounts in `REVIEW_FINDINGS.md`
  // and 9 more across two plans.
  //
  // IT IS LAST, AND THAT IS THE WHOLE REPAIR (`D897`). The obvious fix is a one-line pre-pass
  // stripping `>` before the forms run, and it was measured over all 91 records rather than argued:
  // it gains the same two identifiers this entry does and **moves four others**. `D764`–`D767` are
  // each written twice in `PLAN_M154_DOGFOOD_CONFORMANCE.md` — once in the blockquote narrating the
  // judgement that took them, once under a heading reading `#### The four decisions, stated` — and
  // `D766`'s two copies disagree about what `matcher:was-made` rosters against. `DECISIONS.md`
  // publishes the stated one. A pre-pass moves it to the narrative, silently, which is the single
  // outcome `D858` exists to prevent. Ranked last, `boldLead` still wins wherever an unquoted copy
  // exists, so only an identifier with no unquoted title anywhere is gained: measured 2 gained,
  // 0 moved, against the pre-pass's 2 and 4. The disagreement itself is `M175-01` and is deliberately
  // not repaired here — this entry's evidence is that the grammar was about to choose between two
  // copies without anyone seeing it.
  //
  // `affine` outranks `RANK` in `pickAnchor`, so "last" is only last *within a file's tier*. That is
  // checked rather than assumed: the before/after map is asserted in `gen-decisions.test.mjs`.
  { kind: 'quotedBoldLead', re: /^(?:>\s?)+\*\*`?(D\d{1,4}[a-z]?|M\d{1,4}[a-z]?\d?)(?![-.]\d)`?\s*[—.:-]/ },
];
const RANK = Object.fromEntries(ANCHORS.map((a, i) => [a.kind, i]));

/** The anchor kinds whose block is one row of a table, and so needs its header to render. */
const TABLE_KINDS = new Set(['progressTable', 'tableRow', 'tableLead', 'tableSecond']);

/**
 * @param {{path: string, text: string}[]} records
 * @returns {Map<string, {file: string, line: number, kind: string, headingLevel: number}[]>}
 */
export function collectAnchors(records) {
  /** @type {Map<string, any[]>} */
  const found = new Map();
  for (const { path, text } of records) {
    const name = basename(path);
    const lines = text.split('\n');
    // A FENCE IS AN ILLUSTRATION, NEVER A DEFINITION (`D900`). `takeStatement` already says this in
    // as many words and `extractBlock` already tracks fences; only this function did not, so a
    // sample of a record's shape counted as the record. Latent at thirteen forms — measured 3
    // candidates inside fences and **0 picked**, so nothing published was ever lifted from one —
    // and `quotedBoldLead` is what activates it, because the natural way to document a blockquoted
    // title is to paste one into a fence. This plan did exactly that and made its own illustration
    // `M123b`'s anchor, which is how the gap was found.
    //
    // DELIBERATELY NOT SYMMETRIC WITH THE CITATION SIDE. `scanLines` excludes only `PRODUCT_FENCE_INFO`
    // fences, because `D105`-`D107`'s 89 citations live in comments inside `GRAMMAR.md`'s untagged
    // EBNF fences and a blanket exclusion would have dropped 99 of them. Demand and supply want
    // opposite answers here: text inside a fence can *cite* an identifier — it is prose a reader
    // reads — but it cannot *define* one, because a definition is a claim the document makes and a
    // fence is a claim it quotes.
    let fence = null;
    lines.forEach((ln, i) => {
      const f = /^\s*(```+|~~~+)/.exec(ln);
      if (fence) { if (f && f[1].startsWith(fence)) fence = null; return; }
      if (f) { fence = f[1]; return; }
      for (const a of ANCHORS) {
        if (a.only && name !== a.only) continue;
        const m = a.re.exec(ln);
        if (!m) continue;
        const id = m[1];
        if (id[0] === 'M' && LOCAL_M_NAMESPACE.has(name)) continue;
        if (SELF_DOCUMENTING.has(name) && !TITLES_ITS_OWN.has(a.kind)) continue;
        const level = /^(#{1,6})\s/.exec(ln)?.[1].length ?? 0;
        const list = found.get(id) ?? [];
        list.push({ file: path, line: i + 1, kind: a.kind, headingLevel: level });
        found.set(id, list);
        break;
      }
    });
  }
  return found;
}

/**
 * The forms whose whole line *is* the statement, rather than a cell or a section that mentions an
 * id. Only these can disagree, and that distinction is the difference between a check with one
 * firing and a check with 165 (`D911`).
 */
const TITLING = new Set(['h1', 'boldLead', 'quotedBoldLead', 'listBold', 'decisionsTaken']);

/**
 * An anchor's statement as a reader reads it: the bold run it opens, which routinely wraps, with
 * markdown furniture and blockquote prefixes removed. Compared normalised, because two copies of one
 * decision differ in quoting far more often than in substance and a check that fires on a backtick
 * is a check nobody keeps.
 */
function statementOf(lines, i) {
  const joined = lines.slice(i, i + 6)
    .map((l) => l.replace(/^(?:>\s?)+/, ''))
    .join(' ')
    .replace(/^\s*[-*]\s+/, '')
    .replace(/^#{1,6}\s+/, '');
  const bold = /^\*\*([\s\S]*?)\*\*/.exec(joined);
  return (bold ? bold[1] : joined.split('  ')[0])
    .replace(/[`*_]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/[.,;:]+$/, '');
}

/**
 * Identifiers stated more than once **in one record**, whose statements disagree (`D911`).
 *
 * `D767` — *a count in prose is a copy with no guard* — turned on this file itself. `D764`-`D767`
 * are each written twice in `PLAN_M154_DOGFOOD_CONFORMANCE.md`, once narrating the judgement and
 * once under `#### The four decisions, stated`, and `D766`'s two copies disagreed about what
 * `matcher:was-made` rosters against. `DECISIONS.md` published the right one **by accident**: every
 * form but `quotedBoldLead` anchors at the start of a line, and a `>` hid the other. That is
 * `M175-01`, and nothing in the repository was in a position to notice it.
 *
 * IT IS A FAILURE AND NOT A REPORT, WHICH THE CENSUS HAD TO SETTLE FIRST. The natural rule — any
 * two definition-rank anchors in one record whose titles differ — gives **165 firings on 168
 * groups**, because a plan is obliged to name a milestone in its scope table and again in its own
 * `#### shipped …` heading, and that is one milestone mentioned twice rather than one decision
 * written twice. Restricted to `TITLING`, the whole corpus holds **five** groups and **one**
 * disagreement. A guard with one firing, which is the defect, can refuse; `M166`'s lesson is what a
 * guard with 165 would have been worth.
 */
export function checkDuplicateTitles(anchors, records) {
  const byPath = new Map(records.map((r) => [r.path, r.text.split('\n')]));
  const out = [];
  for (const [id, list] of anchors) {
    const perFile = new Map();
    for (const a of list) {
      if (!TITLING.has(a.kind)) continue;
      perFile.set(a.file, [...(perFile.get(a.file) ?? []), a]);
    }
    for (const [file, group] of perFile) {
      if (group.length < 2) continue;
      const said = group.map((a) => ({ line: a.line, kind: a.kind, said: statementOf(byPath.get(file), a.line - 1) }));
      if (new Set(said.map((t) => t.said)).size < 2) continue;
      out.push({ id, file, said });
    }
  }
  return out;
}

/**
 * The forms that DEFINE an identifier, for the across-records question below: `TITLING` plus a
 * heading, because the collision that earned this check was a `### D1276 —` heading in one plan
 * against a `**D1276 —**` statement in another.
 */
const DEFINING = new Set([...TITLING, 'heading']);

/**
 * Decision identifiers defined in more than one record **before `M240-04`**, frozen. Every one is
 * `restated` — a later record copies the decision in its own words (`PROGRESS.md`'s log of a round,
 * an arc plan summarising its milestones' decisions). One decision, stated twice.
 *
 * The freeze also held nine `collides` entries: two records that took one number for two different
 * decisions, where `pickAnchor`'s ranking decided which block `DECISIONS.md` published. `M244`
 * renumbered one side of each (`M240-06`) — `M98`'s `D147`–`D152` to `D1334`–`D1339`, `M149`'s
 * `D666`/`D667` to `D1340`/`D1341`, `M162`'s `D821` to `D1342`, in each case the record fewer
 * tracked sites meant — so the kind is gone with its last member.
 *
 * NOTHING MAY JOIN THIS LIST. It exists so the check below can refuse the next collision without
 * first repairing records written a hundred milestones ago; an id is only ever removed from it, and a
 * removal is forced — an entry whose id is defined in one record now is reported as stale.
 */
export const MULTI_RECORD = Object.freeze({
  ...Object.fromEntries(['D43', 'D60', 'D61', 'D62', 'D63', 'D64', 'D65', 'D66', 'D67', 'D68', 'D69', 'D70', 'D71', 'D72', 'D73', 'D74', 'D75', 'D76', 'D77', 'D78', 'D79', 'D80', 'D178', 'D179', 'D180',
    'D336', 'D537', 'D737', 'D792', 'D809', 'D815', 'D864', 'D1044', 'D1045', 'D1047', 'D1049', 'D1071'].map((id) => [id, 'restated'])),
});

/**
 * Decision identifiers defined in more than one record (`M240-04`). `checkDuplicateTitles` asks this
 * inside one file; across files nothing asked, so an id was minted by grepping for the forms its
 * author remembered, and three milestones took numbers already taken: `M239`'s `D1276`–`D1280` were
 * `M230`'s and `M233`'s, and `M240`'s first seven were `M233H`/`M233I`'s. `DECISIONS.md` then
 * published whichever block `pickAnchor` ranked first, under the other milestone's citations.
 *
 * The rule is on the number, not the words: two records defining one id fail whether or not they
 * agree, because a restatement and a collision cannot be told apart by a regex and the cost of
 * asking is one line in `MULTI_RECORD`. Milestone ids are left alone — a milestone is legitimately
 * headed in its own plan, its arc's plan and `PROGRESS.md`.
 *
 * @returns {{ fresh: {id: string, files: string[]}[], stale: string[] }}
 */
export function checkCrossRecordIds(anchors, known = MULTI_RECORD) {
  const fresh = [];
  const stale = [];
  for (const [id, list] of anchors) {
    if (id[0] !== 'D') continue;
    const files = [...new Set(list.filter((a) => DEFINING.has(a.kind)).map((a) => a.file))];
    // Stale means *defined, and in one record now*. An id defined nowhere says nothing — the
    // records are a miniature (the tests' trees) or absent, and neither is a repair.
    if (files.length === 1 && id in known) stale.push(id);
    if (files.length >= 2 && !(id in known)) fresh.push({ id, files });
  }
  return { fresh, stale };
}

/**
 * Overrides for identifiers whose defining block precedence picks wrong (D682). Each carries the
 * reason, because an override with no reason is indistinguishable from a mistake nobody caught.
 *
 * This map selects *which* block is published. It never says what a block contains — that stays in
 * the private record, which is what keeps D669 true and `--check` meaningful.
 *
 * @type {Record<string, {file: string, why: string}>}
 */
export const PICK = {};

/**
 * Which record defines an identifier, when several anchor it. 92 of the cited identifiers are
 * anchored in more than one file — typically the plan that took the decision and `PROGRESS.md`'s
 * log of it, which restates it in the past tense.
 *
 * Filename affinity outranks form: `PLAN_M137_PENTEST_TIER4.md` is where `M137d` is decided, and a
 * `### \`M137d\`` heading in a *later* plan reviewing it is a citation wearing a heading.
 */
export function pickAnchor(id, anchors) {
  if (PICK[id]) {
    const forced = anchors.find((a) => basename(a.file) === PICK[id].file);
    if (forced) return forced;
  }
  // Affinity is two-tier, because the letter is part of the milestone's name and not decoration.
  // `M130b` has its own record, `PLAN_M130B_AUTHZ_ENGINE.md`, and a number-only rule could not see
  // it: after `PLAN_M130` comes `B`, not a separator, so the file scored as unrelated and `M130b`
  // was lifted from a caption inside its *parent* plan instead — a title over four numbered items,
  // published without them. The suffixed filename is tried first and the number-only one second.
  const stem = /^([DM])(\d{1,4})([a-z]?)/.exec(id);
  const affine = (a) => {
    if (!stem || stem[1] !== 'M') return 2;
    const file = basename(a.file);
    if (stem[3] && new RegExp(`^PLAN_M${stem[2]}${stem[3].toUpperCase()}[_.]`).test(file)) return 0;
    return new RegExp(`^PLAN_M${stem[2]}[_.]`).test(file) ? 1 : 2;
  };
  return [...anchors].sort(
    (x, y) => affine(x) - affine(y) || RANK[x.kind] - RANK[y.kind] || x.file.localeCompare(y.file) || x.line - y.line,
  )[0];
}

// ---------------------------------------------------------------------------------------------
// Extraction
// ---------------------------------------------------------------------------------------------

/**
 * One block from `start`: everything up to the next blank line or heading, except that blank lines
 * inside a fenced code block are content. Ending a block at the first blank line inside a fence cut
 * the fence open, and an unterminated fence in a generated file renders every entry after it as
 * code (`D314`, `D330`).
 *
 * @param {string[]} lines @param {number} start @returns {number} the line after the block
 */
function takeBlock(lines, start) {
  let j = start;
  let fence = null;
  while (j < lines.length) {
    const f = /^\s*(```+|~~~+)/.exec(lines[j]);
    if (fence) {
      if (f && f[1].startsWith(fence)) fence = null;
      j++;
      continue;
    }
    if (f) { fence = f[1]; j++; continue; }
    if (lines[j].trim() === '' || /^#{1,6}\s/.test(lines[j])) break;
    j++;
  }
  return j;
}

/**
 * Is the paragraph beginning at `i` nothing but HTML comments?
 *
 * `plan:closes` and `plan:closes-at` are `verify-ledger.mjs`'s markers (`D610`) and they live in the
 * record because a script reads them there. They are addressed to that script and to nobody else, so
 * they are stepped over when the statement is located rather than published as one.
 *
 * Whole lines only, and the whole paragraph: a comment that shares a line with prose is part of that
 * prose's bytes, and `D668` does not let the extractor edit a line it publishes.
 *
 * @param {string[]} lines @param {number} i @returns {boolean}
 */
function isCommentOnly(lines, i) {
  const block = lines.slice(i, takeBlock(lines, i));
  return block.length > 0 && block.every((ln) => /^\s*<!--.*-->\s*$/.test(ln));
}

/**
 * The labels `D941` covers. The reason each one is here is beside it; the rule they share is
 * `isBookkeepingBlock`'s docblock below, stated ONCE — an earlier draft of this file carried that
 * paragraph twice, above this list and above the function, which is `D489` in the milestone whose
 * subject is records nothing holds to their source.
 */
const BOOKKEEPING = [
  // Build state. Volatile by construction: a milestone stamps `BUILT` -> `COMPLETE` on the day it
  // merges.
  'Status',
  // Merge bookkeeping. Strictly worse than `Status`, because the sentence *wants* merge commits and
  // those do not exist until after the merge — so it cannot be written correctly before the event
  // that invalidates the index.
  'Merged',
  // A `D`-number reservation. `PLAN_M171`'s own paragraph ends **"Re-derive it at build time and do
  // not trust this line"**, and publishing an instruction not to trust the thing it is printed in
  // is the clearest case in the corpus.
  'Numbering',
];

/**
 * A plan's leading bookkeeping paragraph — build state, merge record, or a numbering reservation.
 *
 * `D941`: **build state is not a decision**, so it does not belong in the published index. The
 * paragraph is volatile by construction, so lifting it makes every milestone's last act a
 * regeneration, a push and a full CI run whose entire content is one paragraph. Three milestones
 * paid it in a row: `M179` as tflw `#186`, `M180` as `#188`, `M182` as `#191` (2 insertions, 1
 * deletion, one file, 27 checks).
 *
 * `mac-dashboard` arrived at the same rule independently and for a different reason — build state
 * is stated **once**, in `PLAN.md` §7, because four places once stated it and no two agreed.
 *
 * The plan's *stage table*, where the merge commits and the per-stage `merged as #N` states
 * actually live, was never extracted (`M180-03` measured this). So the boundary this moves is the
 * one the plans' own structure already draws; it just had three paragraphs on the wrong side of it.
 *
 * **The set is closed and declared, and it fails open.** A label that is not on it is left alone
 * and published exactly as it is today, which is the conservative direction: the cost of missing
 * one is a pull request this milestone already prices, and the cost of over-matching is a milestone
 * with no statement in the index at all. It was derived by reading every plan's leading paragraphs
 * rather than by guessing — of 26 plans whose entry led with `Status`, exactly one had a second
 * labelled paragraph, and it was `Numbering`.
 */
function isBookkeepingBlock(lines, i) {
  // The FIRST WORD inside the opening bold span, not the whole span. `**Status:**` is the whole
  // span and `**Merged 2026-09-08**` is not — it carries the date inside the emphasis — so a rule
  // written against the whole span matched two of the three labels and silently left the worst one
  // published. Found by regenerating and reading the output rather than by reasoning about the
  // regex, which is this repository's own standing rule about verifying the artifact.
  const m = /^\s*\*\*([A-Za-z]+)/.exec(lines[i] ?? '');
  return m !== null && BOOKKEEPING.includes(m[1]);
}

/**
 * A top-level list marker. Indented markers are continuations of the item above and are matched by
 * the indent rule instead, so this is deliberately anchored at column zero.
 */
const LIST_ITEM = /^([-*+]|\d+[.)])\s/;

/**
 * The enumeration beginning at `k`, or `-1` if what begins there is not one.
 *
 * A table or a fence is one block. A **list is not**: a loose list puts a blank line between its
 * items, and `takeBlock` stops at the first of them. `D293` and `D317` are both loose, so a
 * blank-line rule would have published item 1 and the opening two lines of item 2, cut off at its
 * own colon — a truncated list is worse than the teaser it replaced, because it looks complete. A
 * list therefore runs until a line that is neither blank, nor a marker, nor indented under one.
 *
 * @param {string[]} lines @param {number} k @returns {number} the line after it, or -1
 */
function takeEnumeration(lines, k) {
  const first = lines[k] ?? '';
  if (/^\s*(```+|~~~+)/.test(first) || /^\s*\|/.test(first)) return takeBlock(lines, k);
  if (!LIST_ITEM.test(first)) return -1;
  let j = k;
  let end = k;
  while (j < lines.length) {
    if (/^#{1,6}\s/.test(lines[j])) break;
    if (lines[j].trim() === '') { j++; continue; }
    if (!LIST_ITEM.test(lines[j]) && !/^\s/.test(lines[j])) break;
    j = takeBlock(lines, j);
    end = j;
  }
  return end;
}

/**
 * The statement. One block, except in the two places where a block ends mid-thought.
 *
 * A **fence** is an illustration and never a statement on its own, so the sentence after it is
 * taken too.
 *
 * A **colon** ends a sentence whose object is the block below it. `Three clauses:` with the three
 * clauses withheld is not the statement, it is the statement with its object removed — and the
 * object is already in the record, one blank line down, in the record's own bytes. So the
 * enumeration a colon introduces is taken: a list, a table, or a fence.
 *
 * A **paragraph** after a colon is not taken, and that is the whole of the narrowing. Extending
 * across a colon was tried once before and reverted, because the blanket form pulled in whatever
 * came next and `M54` grew to 3.6 KB of progress log. The distinction that survives the revert is
 * grammatical rather than dimensional: an enumeration is what the sentence promised, a paragraph is
 * the next thought. Where an enumeration really is the section — `M54` again — the colon comes out
 * of the record instead, which is where `D669` puts that repair.
 *
 * One step only. `D293`'s list ends on a colon of its own, introducing a fence nested inside it;
 * chaining would walk the whole section an item at a time.
 *
 * @param {string[]} lines @param {number} i @returns {number} the line after the statement
 */
function takeStatement(lines, i) {
  let j = takeBlock(lines, i);
  if (/^\s*(```+|~~~+)/.test(lines[i] ?? '')) {
    const k = skipBlank(lines, j);
    if (k >= lines.length || /^#{1,6}\s/.test(lines[k])) return j;
    j = takeBlock(lines, k);
  }
  if (!(lines[j - 1] ?? '').trimEnd().endsWith(':')) return j;
  const k = skipBlank(lines, j);
  if (k >= lines.length || /^#{1,6}\s/.test(lines[k])) return j;
  const end = takeEnumeration(lines, k);
  return end > k ? end : j;
}

/** @param {string[]} lines @param {number} j @returns {number} the next line that is not blank */
function skipBlank(lines, j) {
  let k = j;
  while (k < lines.length && lines[k].trim() === '') k++;
  return k;
}

/**
 * The block an anchor names. A heading takes everything down to the next heading of the same or a
 * higher level; every other form takes its own paragraph. Nothing is reflowed, reworded or joined:
 * the output is the record's own bytes, which is the property that makes the index trustworthy
 * without anyone having to trust the extractor's judgement (D668).
 *
 * @param {string} text @param {{line: number, kind: string, headingLevel: number}} anchor
 */
/**
 * A list, from its first item to the line after its last. Blank lines inside it are part of it —
 * a loose list separates its items with them — so the end is the first non-blank line that is
 * neither an item nor indented under one.
 */
function takeList(lines, start) {
  const ITEM = /^\s*(?:[-*]\s|\d+[.)]\s)/;
  const CONTINUATION = /^\s+\S/;
  let last = start;
  for (let j = start; j < lines.length; j++) {
    const ln = lines[j];
    if (ITEM.test(ln)) { last = j; continue; }
    // A blank line may separate two items of a loose list, and an indented one continues the item
    // above; neither ends the list. Anything else does — but the list ends at its last ITEM, not
    // here, so scanning past a blank line that turns out to be the end costs nothing.
    if (ln.trim() === '' || CONTINUATION.test(ln)) continue;
    break;
  }
  let end = last + 1;
  while (end < lines.length && CONTINUATION.test(lines[end])) end++;
  return end;
}

export function extractBlock(text, anchor) {
  const lines = text.split('\n');
  const start = anchor.line - 1;
  let body;
  if (anchor.headingLevel > 0) {
    // A heading's *section* is not its statement. `PLAN_M13_LSP.md`'s `# M13` section is 37 KB of
    // task tables, verification steps and review notes; publishing it would be the mistake `D670`
    // names for milestones, arriving through decisions instead. Take the heading and the paragraph
    // under it: the heading carries the title, the first paragraph carries what was decided, and
    // everything after it is how the work went.
    //
    // "The paragraph under it" is `takeStatement`'s job, not a blank-line scan's: a fence and a
    // colon both end a block mid-thought.
    //
    // A comment-only paragraph is stepped over rather than taken. Four plans open with
    // `<!-- plan:closes-at M128c -->` directly under the title — `verify-ledger.mjs`'s marker, which
    // it reads from anywhere in the file and which by convention sits at the top. It is a paragraph
    // by every blank-line rule, so it was winning the statement slot and the four entries published
    // a title, a marker addressed to a script, and none of the opening paragraph sitting right
    // below it. The marker has to stay in the record; it just is not what anybody asked this file
    // for.
    let i = start + 1;
    while (i < lines.length && (lines[i].trim() === '' || isCommentOnly(lines, i))) {
      i = lines[i].trim() === '' ? i + 1 : takeBlock(lines, i);
    }
    // `D941`. Step over the build-state paragraph the same way a comment-only one is stepped
    // over, and for the same reason: it is a paragraph by every blank-line rule and it is not what
    // anybody asked this file for.
    //
    // ONE paragraph, and only when something publishable follows. The fallback is not defensive
    // padding — a plan whose statement is a rule, a section heading or the end of the file would
    // otherwise publish `---` as its entry, and an entry that publishes its build state is worse
    // than nothing only while a statement exists to replace it. Where none does, the old behaviour
    // is the honest one and the plan is the thing to fix (`D669`).
    while (isBookkeepingBlock(lines, i)) {
      const after = skipBlank(lines, takeBlock(lines, i));
      if (after >= lines.length || /^\s*(?:#{1,6}\s|(?:-{3,}|\*{3,}|_{3,})\s*$)/.test(lines[after])) break;
      i = after;
    }
    const j = takeStatement(lines, i);
    // The heading line is demoted to bold: the identifier is already this entry's own heading, and
    // a second `#` inside an entry would put fake structure in the published document's outline.
    //
    // Emphasis *inside* the heading is dropped rather than carried, because bold does not nest: 38
    // headings emphasise a word against the rest of the title, and wrapping one produced
    // `**a — **b** c**`, which renders as bold "a — ", plain "b", and a literal `c**`. The contrast
    // that emphasis drew has no meaning once the whole line is bold anyway.
    //
    // The section number goes with it, for the same reason. 33 headings open with the record's own
    // numbering — `### 1.1 Driver boundary (D5)`, `## 3. M98b — …` — which addresses a table of
    // contents the reader of this file does not have. It is not even unique across the corpus:
    // `M98b` is section 3 of one plan and `M99b` is section 3 of another, so published side by side
    // the numbers read as a contradiction rather than as a location.
    const title = lines[start]
      .replace(/^#{1,6}\s+/, '')
      .replace(/^\d+(?:\.\d+)*\.?\s+/, '')
      .replace(/\s*[✅🔧🔮⏸]+\s*$/u, '')
      .replace(/\*\*/g, '')
      .trim();
    body = [`**${title}**`, '', ...lines.slice(i, j)].join('\n');
  } else if (TABLE_KINDS.has(anchor.kind)) {
    // A row, with the header it is a row of. On its own a `| a | b |` line is not a table to any
    // markdown renderer — no delimiter row, so it renders as literal pipes, which is how 45 entries
    // published a milestone as `| M18 — … | ✅ | 2026-07-23 | 2026-07-23 |`. Walking up to the
    // delimiter and taking the header above it costs two lines of the record's own bytes and makes
    // the row render as what it is, with its columns named instead of guessed at.
    let head = start;
    while (head > 0 && /^\s*\|/.test(lines[head - 1])) head--;
    const delim = lines.slice(head, start).findIndex((ln) => /^\s*\|[\s|:-]+\|\s*$/.test(ln));
    body = delim >= 0 ? [...lines.slice(head, head + delim + 1), lines[start]].join('\n') : lines[start];
  } else if (/^\s*[-*]\s/.test(lines[start])) {
    // A list item ends at its next sibling, not at the next blank line. `PLAN.md`'s milestone
    // roadmap is one unbroken list, so a blank-line rule read `M1`'s entry as everything from the
    // API vertical slice to the end of the roadmap — 20 KB, and the same 20 KB again under `M2`.
    const indent = /^(\s*)/.exec(lines[start])[1].length;
    let j = start + 1;
    while (j < lines.length) {
      const item = /^(\s*)[-*]\s/.exec(lines[j]);
      if (item && item[1].length <= indent) break;
      if (/^#{1,6}\s/.test(lines[j])) break;
      if (lines[j].trim() === '' && (j + 1 >= lines.length || !/^\s+\S/.test(lines[j + 1]))) break;
      j++;
    }
    body = lines.slice(start, j).join('\n');
  } else {
    // A bold lead or a numbered roadmap item: its own block, and the sentence after it when that
    // block is a fence.
    let j = takeStatement(lines, start);
    // A LABEL IS NOT A STATEMENT. Three plans introduce a milestone's work as a bold line with
    // nothing after it but the numbered list of the work — `**\`M138b\` — testFlow-tests**, and then
    // items 5-8. `takeStatement` stops at the blank line, so the entry published the label and
    // nothing else: 28 characters, naming a repository and a milestone the reader already knew,
    // which is `§1.2`'s dead pointer wearing an entry's clothes.
    //
    // So a *single-line* bold lead reaches forward to the list it introduces, and only then. The
    // narrowness is the point: a lead with any prose of its own has already said something and is
    // left alone, and the heading branch above deliberately does NOT do this — a heading's section
    // is not its statement (`D670`), while a bare label's list is the only statement there is.
    if (j === start + 1 && /^\s*\*\*/.test(lines[start])) {
      let k = j;
      while (k < lines.length && lines[k].trim() === '') k++;
      if (k < lines.length && /^\s*(?:[-*]\s|\d+[.)]\s)/.test(lines[k])) j = takeList(lines, k);
    }
    body = lines.slice(start, j).join('\n');
  }
  return body.replace(/\s+$/, '');
}

// ---------------------------------------------------------------------------------------------
// `P#n` — the legacy sequence
// ---------------------------------------------------------------------------------------------

/**
 * `P#n` indexes `PLAN.md`'s ordered markdown list, which runs 1-114 with 95, 97 and 98 unused. It
 * is not a scheme anyone invented for this milestone: it already appears 130 times across `SPEC.md`
 * and `GRAMMAR.md`, and `P#43` and `PLAN decision 43` are the same item spelled two ways (D671).
 *
 * `P#99b` is the one suffixed citation — item 99 has lettered sub-features, and `**(b) …**` is its
 * anchor. `M99b` is a different thing entirely, in the other namespace, which is the collision this
 * milestone exists to stop being invisible.
 *
 * @param {string} planText @returns {Map<string, string>}
 */
export function collectLegacy(planText) {
  const lines = planText.split('\n');
  /** @type {Map<string, {start: number, end: number}>} */
  const spans = new Map();
  let open = null;
  lines.forEach((ln, i) => {
    // A section heading ends the item above it. The list is interrupted by `### Round N` headings
    // marking the sessions the decisions were taken in, and a span that ran only to the *next
    // numbered item* carried the heading along with it — putting five headings named after dates
    // into the published outline, each looking like an entry with no body.
    if (/^#{1,6}\s/.test(ln)) {
      if (open) spans.get(open).end = i;
      open = null;
      return;
    }
    const m = /^(\d{1,3})\.\s+\S/.exec(ln);
    if (!m) return;
    if (open) spans.get(open).end = i;
    open = m[1];
    spans.set(open, { start: i, end: lines.length });
  });
  const out = new Map();
  for (const [n, { start, end }] of spans) {
    const body = lines.slice(start, end);
    out.set(n, body.join('\n').replace(/\s+$/, ''));
    for (const [j, ln] of body.entries()) {
      const sub = /^\s*\*\*\(([a-z])\)\s/.exec(ln);
      if (!sub) continue;
      let k = j + 1;
      while (k < body.length && body[k].trim() !== '') k++;
      out.set(`${n}${sub[1]}`, body.slice(j, k).join('\n').replace(/\s+$/, ''));
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// The scrub gate (D676), and the corpus each of its rules covers (D875)
// ---------------------------------------------------------------------------------------------

/**
 * What must never reach a public commit, failing on the containers' measured contents rather than
 * on someone having read it. `§1.7` scanned all 66 records: no keys and no real credentials, but
 * one personal email that is not this repository's, and 42 mentions of the internal build host.
 * A public commit is irreversible, so this is a gate and not a review step.
 *
 * **Each rule now declares the corpus it covers, as data** (`D875`, `M171b`). Until then that
 * sentence was this docblock's alone: all three rules ran over the generated region of
 * `DECISIONS.md` and over nothing else, while the paragraph above said *a public commit*. Both
 * statements were here, one in prose and one in code, and nothing compared them — `M164-09`, and
 * the sixth instance of `M167`'s shape. Two corpora, nested, `generated` inside `tracked`:
 *
 * - `generated` — the region between the two GENERATED markers in `DECISIONS.md`. Text this
 *   repository *emits*, and the only text `docs:decisions` can repair by regenerating (`D669`).
 * - `tracked` — every tracked text file, enumerated by `git ls-files`. Text this repository
 *   *publishes*.
 *
 * A rule runs over a region when that region lies inside the rule's declared corpus, so all three
 * run over the generated block and only the `tracked` ones sweep the repository. `scrub`'s default
 * region is the narrower one, which is the failing-closed direction: a call that does not say what
 * it is scrubbing runs more rules, never fewer.
 *
 * **What no corpus here can cover, stated so it is not claimed** (`D876`): the commit itself. Over
 * half of this repository's 314 commits carry a personal `gmail.com` address in their author field
 * — the era before the PR workflow, when the local git config supplied it — and no rule over file
 * *content* can ever see one, because git metadata is not a tracked file. So each rule's `subject`
 * below says *text this repository publishes*, not *a public commit*. The old wording claimed a
 * reach the mechanism never had, which is the defect this milestone is named after.
 */
export const SCRUB = [
  {
    id: 'email',
    name: 'a personal email that is not this repository\'s',
    corpus: 'tracked',
    subject: 'an address that reaches a person, in text this repository publishes',
    // The domain must end in an alphabetic TLD (`D877`). Without that clause eleven of the 41 hits
    // this rule returned over the tracked corpus were npm coordinates — `lang@0.1.0`,
    // `tflw-monorepo@0.1.0`, `tflw@0.1.0` — which no allow-list can separate from an address by
    // domain, because the thing that distinguishes them is that a version is not a hostname.
    re: /\b[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[A-Za-z]{2,}\b/g,
    // The repo's own contact address, the RFC 2606 example domains the docs are written against,
    // the RFC 2606/6761 reserved TLDs fixtures belong on (`D878`), and the GitHub account's noreply
    // address, which is what all 151 commits of the PR era already publish as their author.
    allow: /@(?:example\.(?:com|org|net)|tflw\.dev|users\.noreply\.github\.com)\b|@[\w-]+\.(?:test|invalid|example|localhost)\b/,
  },
  {
    id: 'host',
    name: 'the internal build host',
    corpus: 'generated',
    subject: 'the build host named inside a generated record block',
    // Deliberately NOT widened to `tracked` (`D876`). Nine tracked source files name the host, and
    // four of them are provenance comments in shipped `src` — `diagnostic.ts`, `parser.ts`,
    // `eval.ts`, `interpreter.ts` — whose whole job is to tell a reader *this number was not
    // measured on your machine*. Anonymising those makes them weaker, not safer. The rule's real
    // subject was always the generated block, where a hostname arrives by lift rather than by
    // someone writing it, and where `D669` says the repair is to reword the record and regenerate.
    re: /\bfedora[-.]?(?:box|local)\b/gi,
  },
  {
    id: 'home',
    name: 'an absolute home path',
    corpus: 'tracked',
    subject: 'a filesystem path naming a real account, in text this repository publishes',
    re: /\/(?:Users|home)\/[a-z][\w.-]*\//gi,
    // `user` and `runner` name nobody: the first is the placeholder two synthetic-filesystem tests
    // walk up from, the second is what every GitHub Actions runner's home is called. The allow-list
    // is exactly these two on purpose — the subject is a path that identifies a person, and a set
    // that grew to cover `someone` would swallow this gate's own specimens.
    allow: /^\/(?:Users|home)\/(?:user|runner)\/$/i,
  },
];

/**
 * Which rules a given region is subject to. `generated` lies inside `tracked` because the generated
 * block is part of a tracked file, so scrubbing it runs the repository-wide rules as well.
 */
const WITHIN = { generated: ['generated', 'tracked'], tracked: ['tracked'] };

/**
 * @param {string} text
 * @param {'generated'|'tracked'} region what this text *is*, which decides which rules cover it
 * @returns {{id: string, name: string, hit: string, line: number}[]}
 */
export function scrub(text, region = 'generated') {
  const covers = WITHIN[region];
  if (!covers) throw new Error(`scrub: unknown region ${JSON.stringify(region)} — declare it in WITHIN, or D875 does not mean anything`);
  const rules = SCRUB.filter((r) => covers.includes(r.corpus));
  const out = [];
  text.split('\n').forEach((ln, i) => {
    for (const rule of rules) {
      for (const m of ln.matchAll(rule.re)) {
        if (rule.allow && rule.allow.test(m[0])) continue;
        out.push({ id: rule.id, name: rule.name, hit: m[0], line: i + 1 });
      }
    }
  });
  return out;
}

/**
 * Files the tracked sweep does not read, per rule, with the reason kept in the record (`D879`).
 *
 * An exemption is checked for being *non-vacuous*: if an exempt file is tracked and no longer
 * produces the hit it was exempted for, that is a failure. An exemption outliving its specimen is
 * this milestone's own property inside the exemption list — a line that goes on excusing a whole
 * file from a rule for a reason that stopped being true, silently, and only ever fails open.
 */
export const SCRUB_EXEMPT = [
  {
    file: 'scripts/gen-decisions.test.mjs',
    rules: ['email', 'home'],
    why: 'the scrub rules\' own specimens live here — the addresses and home paths the tests assert are caught. A sweep that read this file would report its negative controls as leaks, and the honest way to say so is a named exemption rather than an allow-list entry that would blind the rules everywhere.',
  },
  {
    file: 'package-lock.json',
    rules: ['email'],
    why: '`M271`: npm copies a package\'s deprecation notice into the lockfile, and `glob` 13\'s ends in its author\'s own published contact address. Every `npm install` writes it back, so it cannot be edited out. It leaves with `glob` 13, and this entry then fails as stale.',
  },
];

const BINARY = /\.(png|jpe?g|gif|ico|webp|bmp|woff2?|ttf|eot|otf|pdf|zip|gz|tgz|wasm|mp4|webm|mp3|wav|ogg)$/i;

/**
 * The `tracked` corpus, swept. Returns `ran: false` rather than an empty result when `git ls-files`
 * cannot answer — an empty corpus and an unenumerable one report the same clean number otherwise,
 * and that is the failure mode this whole milestone exists to stop (`D880`, and `D683`'s shape).
 *
 * @param {string} root
 */
export function scrubTracked(root) {
  let corpus;
  try {
    corpus = committableFiles(root);
  } catch {
    return { ran: false, why: '`git ls-files` did not answer in this tree, so the tracked corpus could not be enumerated' };
  }
  const files = corpus.paths;
  const dirt = [];
  const hits = new Map();
  for (const f of files) {
    if (BINARY.test(f)) continue;
    let text;
    try { text = readFileSync(join(root, f), 'utf8'); } catch { continue; }
    if (text.includes('\0')) continue;
    for (const d of scrub(text, 'tracked')) {
      const key = `${f} ${d.id}`;
      hits.set(key, (hits.get(key) ?? 0) + 1);
      if (!SCRUB_EXEMPT.some((e) => e.file === f && e.rules.includes(d.id))) dirt.push({ ...d, file: f });
    }
  }
  return { ran: true, files: files.length, corpus: describeCorpus(corpus), dirt, stale: staleExemptions(hits, new Set(files)) };
}

/**
 * Which exemptions no longer exempt anything, given what the sweep actually found.
 *
 * Separate from `scrubTracked` so it can be planted without a repository (`D879`). An exemption
 * naming a file this tree does not track is *inapplicable* to the sweep, not stale — a fixture tree
 * tracks none of them, and reporting all of them there would make the rule unusable where it is
 * cheapest to test.
 *
 * @param {Map<string, number>} hits keyed `${file} ${ruleId}`
 * @param {Set<string>} tracked
 */
export function staleExemptions(hits, tracked, exempt = SCRUB_EXEMPT) {
  const stale = [];
  for (const e of exempt) {
    if (!tracked.has(e.file)) continue;
    for (const id of e.rules) if (!hits.get(`${e.file} ${id}`)) stale.push({ file: e.file, rule: id });
  }
  return stale;
}

/**
 * `M171`'s subject, applied to this file's own scrub gate (`D875`, `M171b`).
 *
 * Two declarations because the gate has two corpora, and the whole finding in `M164-09` was that
 * it published one number for both. Each states, as data, the corpus a rule set reads and the
 * one-line subject it claims; `verify-corpora.mjs` asserts the corpus resolves, is non-empty, and
 * that every plant lands.
 *
 * **A guard whose corpus contains its own source cannot spell its own specimens.** The two positive
 * plants below are assembled from pieces rather than written out, because a literal personal
 * address or a literal home path in this file would be a real hit in the tracked sweep — this file
 * is tracked. That is `SCRUB_EXEMPT`'s reason arriving a second time, one level in, and the honest
 * response is to keep the specimen unspellable rather than to exempt the implementation from the
 * rule it implements.
 */
const specimen = (...parts) => parts.join('');

export const CORPORA = [
  {
    id: 'gen-decisions/scrub-generated',
    subject: 'the generated block of DECISIONS.md, which every rule covers — the build host included',
    needs: [],
    resolve: ({ root }) => {
      const text = readFileSync(join(root, OUTPUT), 'utf8');
      const i = text.indexOf(START);
      if (i < 0) throw new Error(`${OUTPUT} carries no generated block`);
      const n = text.slice(i).split('\n').length;
      return { units: n, describe: `${n} line(s) of generated block in ${OUTPUT}, covered by all ${SCRUB.length} rule(s)` };
    },
    plants: [
      {
        what: 'the build host inside the generated block is caught',
        run: () => scrub('measured on fedora-box overnight', 'generated').some((d) => d.id === 'host'),
      },
      {
        what: 'a personal address inside the generated block is caught too, because generated lies inside tracked',
        run: () => scrub(specimen('mail someone', '@gmail.com', ' about it'), 'generated').some((d) => d.id === 'email'),
      },
      {
        what: 'NEGATIVE CONTROL — the build host in an ordinary tracked file is outside this rule\'s declared corpus',
        run: () => scrub('measured on fedora-box overnight', 'tracked').length === 0,
      },
    ],
  },
  {
    id: 'gen-decisions/scrub-tracked',
    subject: 'every tracked text file — an address that reaches a person, or a path naming a real account',
    // `git ls-files` is the only enumerator of this corpus, and the offload driver's copy of this
    // tree has no `.git/`. Declared as a need so that machine reports it *skipped, by name* rather
    // than resolving it to zero — the same sentence `D880` makes the gate itself say.
    needs: ['repo'],
    resolve: ({ repo }) => {
      const s = scrubTracked(repo);
      if (!s.ran) throw new Error(s.why);
      return {
        units: s.files,
        describe: `${s.files} tracked file(s), ${SCRUB_EXEMPT.length} named exemption(s), ${s.dirt.length} unexcused hit(s)`,
      };
    },
    plants: [
      {
        what: 'a personal address in a tracked file is caught',
        run: () => scrub(specimen('mail someone', '@gmail.com', ' about it'), 'tracked').some((d) => d.id === 'email'),
      },
      {
        what: 'a home path naming a real account is caught',
        run: () => scrub(specimen('/home/', 'deepaktuteja', '/git/tflw'), 'tracked').some((d) => d.id === 'home'),
      },
      {
        what: 'NEGATIVE CONTROL — an npm coordinate is a version, not an address',
        run: () => scrub('installed tflw-monorepo@0.1.0 and lang@0.1.0', 'tracked').length === 0,
      },
      {
        what: 'NEGATIVE CONTROL — a fixture on an RFC 2606 reserved TLD is not a leak',
        run: () => scrub('alice@example.test wrote to t@example.invalid', 'tracked').length === 0,
      },
      {
        what: 'NEGATIVE CONTROL — a placeholder home directory names nobody',
        run: () => scrub('/home/user/project and /home/runner/work', 'tracked').length === 0,
      },
      {
        what: 'an exemption whose specimen is gone is reported',
        run: () => staleExemptions(new Map(), new Set(SCRUB_EXEMPT.map((e) => e.file))).length ===
          SCRUB_EXEMPT.reduce((a, e) => a + e.rules.length, 0),
      },
      {
        what: 'NEGATIVE CONTROL — an exemption naming a file this tree does not track is inapplicable, not stale',
        run: () => staleExemptions(new Map(), new Set()).length === 0,
      },
    ],
  },
];

// ---------------------------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------------------------

const START = '<!-- GENERATED:decisions:start -->';
const END = '<!-- GENERATED:decisions:end -->';

const sortKey = (id) => {
  const m = /^(P#|D|M)(\d+)([a-z]?)(\d?)$/.exec(id);
  return m ? [{ 'P#': 0, D: 1, M: 2 }[m[1]], Number(m[2]), m[3], m[4]] : [9, 0, '', ''];
};
export const byId = (a, b) => {
  const x = sortKey(a), y = sortKey(b);
  return x[0] - y[0] || x[1] - y[1] || String(x[2]).localeCompare(String(y[2])) || String(x[3]).localeCompare(String(y[3]));
};

/**
 * One entry. The provenance line names files — which tracked prose cites the identifier, and which
 * record the block was lifted from — and deliberately not the lines within them (D686). A line
 * number made this tracked file churn every time an *untracked* one was edited, which is every
 * milestone: 386 of 439 entries moved for reasons no reader of the diff could see. The line-level
 * detail a proofing pass needs is served better by `--provenance`, which is not published and can
 * therefore also show the anchors that lost the ranking (D682).
 */
export function renderEntry(id, entry) {
  const files = [...new Set(entry.sites.map((s) => s.file))];
  const cites = files.slice(0, 3);
  const more = files.length > cites.length ? ` +${files.length - cites.length} more` : '';
  const where = files.length ? `cited from ${cites.join(', ')}${more}` : 'cited inside a range only';
  return [
    `### ${id}`, '',
    `<sub>${where} · lifted from \`${entry.from}\`</sub>`, '',
    entry.body, '',
  ].join('\n');
}

/** The document's own prose. Written here, not in `DECISIONS.md`, because the file is generated. */
export const PREAMBLE = `# Decisions and milestones

tflw is built against a design record — plan documents, a progress log and a review ledger — that is
not in this repository. That is deliberate: the records carry working notes, host names and a
personal address, and none of that belongs in a public commit. But the code, \`SPEC.md\`,
\`GRAMMAR.md\`, \`CHANGELOG.md\` and the READMEs cite them constantly, in a notation that was only
ever addressed to someone who had them open.

This file is the resolution target for that notation **as it appears in tracked prose**. Every
identifier cited anywhere in tracked prose has an entry below, **lifted verbatim** from the record
that defines it. Nothing here is a summary: if a block reads oddly out of context the fix is written
into the record and this file is regenerated, so the two can never say different things.

**A citation in tracked *source* is answered differently, and it is the one thing to know before
reading on.** A comment addresses a maintainer with the working tree open, so an identifier cited
only in code is required to *resolve* in the records and is deliberately **not** published here.
That is not a gap being tolerated: \`scripts/gen-decisions.mjs --demand\` reads every tracked
non-prose file and fails on any identifier that resolves to nothing, so a citation in a \`.ts\` or
\`.mjs\` file names a real decision even where this file is silent about it. Which identifiers those
are is published — by name, without their text — in
[\`scripts/own-identifiers.json\`](scripts/own-identifiers.json), so *"is this a live decision or a
dead pointer"* is answerable from a checkout without lifting an unreviewed word of a private record
into a public one.

**Tracked prose means both repositories.** [\`tflw-tests\`](https://github.com/deepak-tuteja/tflw-tests)
is tflw's dogfood target — a deliberately realistic API and the \`.tflw\` suites that exercise it —
and it cites the same notation, out of the same records, to the same readers. Its citations are
indexed here too; a provenance line naming \`tflw-tests/VULNS.md\` is a file in that repository, not
this one.

## The notation

| spelling | means |
| --- | --- |
| \`P#43\` | item 43 of the original plan's numbered list — the language's founding decisions |
| \`D318\` | \`decision 318\` of the later sequence, which runs past 665 |
| \`M137d\` | a milestone: a slice of work that shipped as one pull request |

**\`P#n\` and \`D<n>\` are different sequences that collide on the number.** \`P#16\` is soft
assertions; \`D16\` is the load-execution model. The prefix reads as *principle* over a list that is
mostly decisions, which is a wart — it is kept because it was already the spelling in tracked prose,
183 times as of 2026-08-24, and churning those to fix a letter would have been the larger change.

A milestone entry is a one-line statement of what it shipped. A decision entry is the decision
itself, at whatever length it was taken.

## Citations inside an entry

Entries are lifted verbatim, so they cite each other in whatever spelling the record used at the
time. Two of those spellings are not the ones above, and neither names a sequence this file indexes.

| in an entry | means |
| --- | --- |
| \`enterprise decision 3a\` | item 3a of the enterprise arc's own list, which has no entries here |
| \`gap #9\` | item 9 of \`TFLW-GAPS.md\`, a nineteen-item expressiveness backlog — a \`testFlow-tests\` record, not published |

A third spelling used to be here and is gone: a bare \`decision 43\` or \`#43\`, the two forms that
predate \`P#n\`. All 171 were read in place and rewritten — one sentence at a time, because no rule
on the digits could do it — and \`npm run verify:citations\` now fails on a new one. They survive only in comments in tracked *source*, which
this index does not answer — see below.

**Why they were read rather than converted.** The founding list runs to 114 and the enterprise list
to 22, so a bare \`decision n\` at or below 22 does not say which one it means. Eleven citations sat
in that band and four meant the enterprise list — \`M12\`'s was the docs-site cluster while \`P#16\` is
soft assertions, and \`P#111\`'s was CI ergonomics while \`P#7\` is API vocabulary. Nine more above the
band would also have resolved to the wrong sequence on magnitude alone: \`CHANGELOG.md\`'s
\`decisions 97/98/102\` are workload shapes, and \`P#102\` is an enterprise cluster. A rule keyed on
the digits would have sent each of those to a published entry about something else, which is worse
than the dead pointer it replaced. The survivors say \`enterprise decision n\`, which names its list.

Not every \`#n\` is a citation at all: \`D147\`, \`M92\` and \`M139\` number pull requests with it, and
\`M130\` numbers an OWASP category.

An entry may also name a **file**. Most of those are in this repository — \`SPEC.md\`, \`CHANGELOG.md\`,
a docs-site page named by its basename. Eight name a file that is tracked in the **\`testFlow-tests\`**
repository and so is public: \`VULNS.md\` and \`FINDINGS_M35B_ROOT_CAUSE.md\`. The rest name a design
record, which is not published, for the reason at the top of this page — and three of those
(\`TFLW-GAPS.md\`, \`PLAN_CI.md\`, \`plan_v2.md\`) are \`testFlow-tests\`' **own** records, gitignored
there under the same policy. Being one repository away does not make a file public; being tracked
does.

A bare **\`§n\`** is a section of \`SPEC.md\` in fifty of the eighty-six places it appears. Where it is
not, it is a section of whichever record the sentence names — or, if it names none, of the record on
that entry's own \`lifted from\` line.

**If you arrived from a citation in a \`.ts\` or \`.mjs\` file and find nothing below**, the opening
section says why, and \`own-identifiers.json\` names what is missing. Most code citations do have an
entry here — a comment usually cites something the prose cites too — so a silent one is the
exception, and that file is what makes the exception legible rather than indistinguishable from a
typo.

No count is given for any of that, deliberately: the three that used to stand here were pinned by a
gate to this text and compared to nothing in the tree, and by the time they were measured one of
them had inverted its own claim.

**\`A4-05\`, \`FU-11\`, \`M130-01\`** and the like are rows of the review ledger: a working queue of
open defects, kept out of this repository for a different reason than the plans, and not resolved
here.

<sub>Generated by \`scripts/gen-decisions.mjs\`. Do not edit between the markers.</sub>
`;

/**
 * Every design record, this milestone's own included. It was briefly excluded — an unexplained
 * filter, which made `D666`-`D686` the one family of decisions that could not be cited from tracked
 * prose, in the generator built so that every citation resolves. Records are anchor *sources*, not
 * citation surfaces, so a plan discussing the notation contributes its own headings and nothing
 * else.
 *
 * @returns {{path: string, text: string}[]}
 */
function readRecords(root) {
  const names = readdirSync(root).filter((f) => /^PLAN.*\.md$/.test(f) || f === 'PROGRESS.md' || f === 'REVIEW_FINDINGS.md');
  return names.sort().map((f) => ({ path: f, text: readFileSync(join(root, f), 'utf8') }));
}

/**
 * The tracked markdown, which is the question this index answers. Read through `git ls-files`
 * rather than a directory walk, because "tracked" is the whole point: an untracked scratch file is
 * not a surface anyone reads, and the records themselves are excluded precisely by being untracked.
 *
 * A tree with no `.git` therefore cannot be checked here at all, and this says so instead of
 * dying in a stack trace. It is a real configuration: `scripts/exec.mjs` rsyncs this repo to the
 * box **without** `.git/`, so the gate cannot run through the offload driver the way the suite and
 * the typecheck can. It fails rather than skipping — a check that cannot see its input is not a
 * check that passed (`M131-03`).
 *
 * @returns {{path: string, text: string}[]}
 */
function readTracked(root) {
  let corpus;
  try {
    corpus = committableFiles(root, ['*.md']);
  } catch (e) {
    const why = String(e.stderr ?? e.message).trim().split('\n')[0];
    throw new Error(
      `cannot list the tracked files: ${why}\n` +
      `  This gate compares tracked prose against ${OUTPUT}, so it needs the index to know which\n` +
      `  files are tracked. A tree with no \`.git\` (an rsync, a tarball) cannot answer that, so\n` +
      `  run this one from a git checkout.`,
    );
  }
  return corpus.paths.map((p) => ({ path: p, text: readFileSync(join(root, p), 'utf8') }));
}

// ---------------------------------------------------------------------------------------------
// The demand corpus (D858) — tracked text that is not prose
// ---------------------------------------------------------------------------------------------

/**
 * Where a citation in *code* is read from. `D858` splits `D675`'s single contract in two: an
 * identifier cited in tracked prose must resolve **and** publish, and an identifier cited in
 * tracked code must only resolve. So this corpus feeds `checkDemand` and nothing else — it never
 * reaches `build`, `render` or `collectAnchors`, and `DECISIONS.md` does not move when it changes.
 *
 * That separation is the milestone's whole claim, and it is checkable rather than asserted: all
 * ten identifiers `M169c` repaired are cited in code and in no tracked markdown file, so giving
 * them anchors published nothing. `DECISIONS.md` hashed `2efae1cd9be3…` before `M169b` and after it.
 *
 * **Tracked**, for `readTracked`'s reason — an untracked scratch file is not a surface anyone
 * maintains — and therefore unreadable in a tree with no `.git`, which is `D859`'s reason this is a
 * developer-machine discipline rather than a CI gate.
 *
 * Two exclusions, each with the reason at the exclusion (`D-M164-06-1`'s form, and `D860`'s):
 *
 * **Markdown**, because it is the *other* corpus. `readTracked` already reads it under the full
 * publish-and-resolve contract, and reading it here as well would report the same identifier twice.
 *
 * **Images**, because an SVG path is written in a language where `M<number>` means *moveto*. The
 * three tracked SVGs contain `M4`, `M5`, `M9`, `M10`, `M20`, `M21`, `M30` and `M37` as path data —
 * 13 sites — and measured today every one of them resolves, so including them costs nothing and
 * gains nothing. It is a trap rather than a defect: the eight happen to be milestones this project
 * has actually shipped, and the first path outline whose coordinates run past the milestone sequence
 * becomes a dead pointer inside an icon. (Writing that sentence with the number in it made this
 * check report the number, which is `D860`'s subject arriving while `D860` was being written.)
 * A binary file cannot be read as text at all and is skipped on its content, which is how
 * `receipt.png` — an ASCII doc-truth fixture with a misleading name — stays out on the extension
 * rather than on a NUL byte it does not contain.
 *
 * @returns {{files: {path: string, text: string}[], skipped: {images: number, binary: number}}}
 */
export const IMAGE_EXT = new Set(['.png', '.svg', '.jpg', '.jpeg', '.gif', '.ico', '.webp', '.avif']);

/**
 * `M186c`'s manifest, excluded from the demand corpus with the reason at the exclusion.
 *
 * A citation is a reference somebody *made* — a maintainer writing `D911` in a comment because the
 * rule matters there. `own-identifiers.json` is a generated list of names, so every entry in it
 * resolves **by construction**: it is produced from the anchors the demand check would go on to
 * verify. Reading it as a corpus asks the check to confirm its own input, adds roughly 1,556
 * non-citations to a count reported to a human as *"identifiers cited across N files"*, and makes
 * a deleted anchor unobservable from here — the manifest simply regenerates without it and stays
 * self-consistent.
 *
 * It is the third member of a family this repository keeps naming: the sibling's `EXCLUDED` and
 * `EXCLUSIONS` both drop `sibling-citations.json` for the same reason, and `M164-12` calls it out —
 * a gate that reads a corpus tends to end up inside it.
 *
 * NOT extended to `sibling-citations.json` here, which contributes 598 sites to this corpus today
 * and has since `M169d3`. The same argument applies to it and changing that is a measurement, not a
 * tidy-up: it would move a number four gates report. Filed rather than done.
 */
export const OWN_IDENTIFIERS = 'scripts/own-identifiers.json';

export function readCode(root) {
  let corpus;
  try {
    corpus = committableFiles(root);
  } catch (e) {
    const why = String(e.stderr ?? e.message).trim().split('\n')[0];
    throw new Error(
      `cannot list the tracked files: ${why}\n` +
      `  The demand check (D858) reads every committable file that is not prose (D967), so it needs\n` +
      `  git to know which files those are. A tree with no \`.git\` cannot answer that.`,
    );
  }
  const files = [];
  const skipped = { images: 0, binary: 0, generated: 0 };
  /**
   * Tracked, and not on disk — a file deleted in the working tree and not yet staged (`M213-22`).
   *
   * `git ls-files` answers *what is in the index*, which is the right question for **which files
   * are this repository's** and is not the same question as *which files are here right now*. A
   * deletion mid-round is an ordinary state, and this loop used to meet it with a bare
   * `ENOENT: … BrowserForm.tsx` and no other word: no file that cited it, no gate name, no reason.
   * Four commands to learn that the sweep was reading a file the round had just removed.
   *
   * Counted and **named** rather than silently skipped, because the other way to reach this branch
   * is a path that is genuinely missing, and the two are told apart by looking at the list.
   */
  const missing = [];
  for (const path of corpus.paths) {
    if (path.endsWith('.md')) continue;
    if (IMAGE_EXT.has(extname(path).toLowerCase())) { skipped.images++; continue; }
    if (path === OWN_IDENTIFIERS) { skipped.generated++; continue; }
    if (!existsSync(join(root, path))) { missing.push(path); continue; }
    const buf = readFileSync(join(root, path));
    if (buf.includes(0)) { skipped.binary++; continue; }
    files.push({ path, text: buf.toString('utf8') });
  }
  return { files, skipped, missing, corpus: describeCorpus(corpus), untracked: new Set(corpus.untracked) };
}

/**
 * The identifiers this repository cites **because they resolve to nothing**, each with the reason
 * beside it. `D860`, as amended before it shipped.
 *
 * The decision was first written as an exclusion by *file*: `gen-decisions.test.mjs` cites `D888`,
 * `D999` and `M9a2` as its unresolved-citation fixtures. Measuring the widening found the same need
 * in two more files — `gen-decisions.mjs`'s own docblocks quote `M7w` and `M427`, the invented
 * identifiers `M169a` was built to stop manufacturing, and `self-mutations.mjs` quotes them again in
 * the `what:` prose of its controls — so the rule to write is not *"tests are excluded"*. It is:
 * **a file whose subject is what counts as a citation has to be able to quote one that does not.**
 *
 * Excluding those three files by name costs **534 citation sites and 149 resolvable identifiers**
 * going unchecked, in the three files most likely to be edited by whoever is changing these rules.
 * Scoping the exclusion to the five identifiers instead costs **zero** sites, and buys a property a
 * file exclusion cannot have: it is checkable from the other side. An entry here that *starts*
 * resolving is a stale declaration, and `checkDemand` fails on it — the same treatment
 * `removed-commands.test.mjs` gives its own `CITATIONS` array, and the reason a declared
 * non-existence does not quietly become a lie.
 *
 * The trade is that a new invented example in a docblock reddens this check until it is declared
 * here. That is the correct direction: the declaration is the point.
 *
 * **`M169d3` (`D863`) — this list stays about THIS repository's own code, and a test is why.**
 * The first design had it answer for the sibling too: `M141b`, `M164d`, `M404b` and `M154i` are
 * cited in the sibling's code, are unmistakably this repository's sequence, and nothing here can
 * anchor any of them, so declaring them here looked like the same shape one level out. It is not.
 * Exempting a declared identifier from `build`'s unresolved list and from `conformance` reddened
 * three tests, and the third names the decision being overridden: *a pin naming an identifier the
 * records do not define is unresolved, exactly like a local citation*. The other two are `D888` and
 * `D999`, this file's own unresolved-citation fixtures, which the exemption silently stopped
 * reporting — the gate's negative controls disarmed by the change meant to make it lenient.
 *
 * So the exemption lives at the pin instead: the sibling publishes its declarations in
 * `own-identifiers.json` beside its claims, and `refresh-sibling-citations.mjs` never asks for them
 * (`D864`). One source, on the side that owns the reason, travelling by the channel that already
 * carries the other half of the same question. The rule this leaves standing is the stronger one —
 * **if it is in the pin, this repository must be able to define it.**
 */
export const DECLARED_UNRESOLVABLE = new Map([
  ['D888', '`gen-decisions.test.mjs` — an unresolved citation fixture; the gate is tested by demanding an entry that does not exist'],
  ['D999', '`gen-decisions.test.mjs` — the same, in the pair that asserts a second unresolved id is reported alongside the first'],
  ['M9a2', '`gen-decisions.test.mjs` — the milestone-form unresolved fixture, which also pins that `M9a2` stays grammatical'],
  ['M7w', "`gen-decisions.mjs` / `self-mutations.mjs` — the base64 tail of a `sha512-` hash (`…Xg+M7w==`), quoted in the docblock and the control that explain why `+` and `=` are citation boundaries (`D861`)"],
  ['M427', "`gen-decisions.mjs` / `self-mutations.mjs` — the right end of `M136b — D427` read as a range, quoted in the docblock and the control that explain why a range must name one sequence (`D861`)"],
  ['D4', '`refresh-sibling-citations.mjs` — the sibling-qualified example in the comment that explains this file\'s `OWN`/`THEIRS` split. It is defined in NEITHER repository: it survives in one section heading, copied between the two plans, naming a decision nobody wrote. Added by `M169c`, which found it and could not repair it — there is nothing to point the pointer at'],
  // `M169d3`. These four are named in `D863`'s docblock above, which explains why the sibling's
  // unresolvable identifiers are subtracted at the pin instead of exempted here — so the paragraph
  // arguing that this list must NOT answer for them is itself four citations of them. That is
  // `D860`'s own sentence a second time: *a file whose subject is what counts as a citation has to
  // be able to quote one that does not.* Declared for this repository's demand check only; the pin
  // is where they are actually withheld, and `own-identifiers.json` is what withholds them.
  ['M141b', "`gen-decisions.mjs` — quoted in `D863`'s docblock. The sibling's half of `M141`, naming its merged commit `37edd5c` (#27); this repository anchors `M141` whole and names its PR halves only in a build-order table cell"],
  ['M164d', "`gen-decisions.mjs` — quoted in `D863`'s docblock. `D851` records that `M164d` is not built, and an unbuilt milestone has no block to extract"],
  ['M404b', "`gen-decisions.mjs` — quoted in `D863`'s docblock. The invented half of the sibling self-test's planted citation; `D404` beside it is real and resolves"],
  ['M154i', "`gen-decisions.mjs` — quoted in `D863`'s docblock. Defined in NEITHER repository, like `D4`: minted in the sibling's comment and referred back to once in `M164-12`'s row here, and a mention is not an anchor"],
  // `M186`, found the day after it shipped. The same case as `D888`/`D999`/`M9a2` one file
  // over, and it arrived by an ordering trap worth naming here because this list is where
  // somebody met it: `readCode()` read the *tracked* set, so a brand-new gate file was
  // outside the demand corpus until `git add`, and the gates were run before staging. CI
  // cannot be the backstop — `--demand` needs the gitignored records (`D668`), so the half
  // of this repository that checks citations in code is a developer discipline by
  // construction (`D683`, `D859`). `M188a` (`D967`, closing `M186-01`) removed the ordering
  // rather than announcing it: the corpus is now the tree a commit would carry, read through
  // `committable.mjs`, so this file would have been read before it was staged.
  ['M2a', "`verify-own-identifiers.mjs` — the milestone-form entry in `selfTest()`'s three-shape "
    + "fixture, beside a `D` and a `P#`. Deliberately left unresolvable rather than swapped for a "
    + "real id: the fixture exercises `shapeProblems`, which decides what an identifier LOOKS "
    + "like, and a shape test that depends on the corpus containing a particular milestone is a "
    + "shape test coupled to something it does not assert (`M9a2` above is this on purpose)"],
]);

/**
 * The demand check (`D858`/`D859`/`D860`): every identifier cited in code resolves to an anchor in
 * the records, and publishes nothing.
 *
 * Reuses `collectCitations`, which is the point rather than a convenience — the grammar that
 * decides what a citation *is* must not fork by corpus, or the two halves of `D675` stop being the
 * same rule (`M164-12`). Two of its behaviours are worth naming where they meet code:
 *
 * `expandsRanges` is already false off markdown (`D861`), so `M29-M53` in a coverage fixture stays
 * two citations rather than 23 inventions.
 *
 * `scanLines`' fence tracking is inert here and measured so: **no tracked non-markdown file has a
 * line-leading ``` or ~~~ today.** It is kept rather than bypassed because the product-fence rule is
 * about quoted tflw output, which a fixture string can carry as easily as a docs page — but an
 * unbalanced fence in a template literal would silently swallow every citation after it, so if that
 * measurement ever stops holding, this is where to look.
 *
 * A finding-shaped citation like `M150-01` demands `M150`, and that asymmetry with the anchor rules'
 * `(?![-.]\d)` is deliberate: a review finding is filed *at* a milestone and a reader who meets one
 * wants the milestone, but a finding's row is not the milestone's definition. It is also
 * load-bearing rather than incidental — measured over tracked prose, **seven published entries
 * (`M97a`, `M107`, `M131`, `M140`, `M144`, `M147`, `M154g`) are cited by nothing else**, so a
 * narrowing here would orphan all seven and redden `--check` through `D675`'s second clause.
 *
 * @returns {{unresolved: [string, {file: string, line: number}[]][], stale: string[], cited: number}}
 */
export function checkDemand(files, anchors, legacy) {
  const cited = collectCitations(files);
  const resolves = (id) => (id.startsWith('P#') ? legacy.has(id.slice(2)) : (anchors.get(id)?.length ?? 0) > 0);
  const unresolved = [];
  for (const [id, meta] of [...cited.entries()].sort((a, b) => byId(a[0], b[0]))) {
    if (resolves(id) || DECLARED_UNRESOLVABLE.has(id)) continue;
    unresolved.push([id, meta.sites]);
  }
  const stale = [...DECLARED_UNRESOLVABLE.keys()].filter(resolves).sort(byId);
  return { unresolved, stale, cited: cited.size };
}

/** What the demand check read and what it did not, printed on every run of it (`D859`, `D860`). */
export function demandReport({ files, skipped, missing = [], corpus }, { unresolved, stale, cited }) {
  const out = [
    `demand (D858): ${cited} identifiers cited across ${files.length} committable non-prose files (${corpus}; D967)` +
    ` — ${skipped.images} image and ${skipped.binary} binary file(s) not read,`
    + ` ${skipped.generated} generated manifest (${OWN_IDENTIFIERS}, whose every entry resolves by construction),`
    + ` and tracked markdown read by the publish half instead.`,
  ];
  // Named, not just counted — see the comment at the branch that fills this (`M213-22`).
  if (missing.length > 0) {
    out.push(`  tracked and not on disk, so not swept — ${missing.length} path(s), deleted in the working tree and not staged:`);
    for (const path of missing) out.push(`    ${path}`);
  }
  out.push(`  declared unresolvable (D860), ${DECLARED_UNRESOLVABLE.size} identifiers, none of which costs a citation site:`);
  for (const [id, why] of DECLARED_UNRESOLVABLE) out.push(`    ${id.padEnd(5)} ${why}`);
  return out.join('\n');
}

/**
 * Builds every entry the tracked prose asks for. Returns the unresolved ones rather than throwing:
 * an identifier with no anchor is a finding about the records, and the caller decides whether that
 * is a build failure or a line in a report.
 */
/** Where the sibling's citation pin lives. Tracked, so tier 1 can read it on a CI runner. */
export const SIBLING_PIN = join('scripts', 'sibling-citations.json');

/**
 * The one shape a published sibling pin may take (`M179a`, `D914`): `refs/pull/<N>/head`, the ref
 * GitHub never deletes. `refresh-sibling-citations.mjs` refuses to write anything else and
 * `verify-sibling-pin.mjs` refuses to read anything else, and it lives HERE — beside the path it
 * constrains and inside the module both already import — rather than being written twice. A shape
 * rule copied into a second file is `D767`'s defect with a regex in place of a number.
 *
 * It is not in `refresh-sibling-citations.mjs` for a duller reason worth recording: that file parses
 * `process.argv` at module scope, so importing it to borrow one constant RUNS it, and the gate that
 * imported it exited 2 with the refresher's usage text before checking anything. Caught by running
 * the gate rather than by reading it.
 */
export const PULL_REF = /^refs\/pull\/([1-9][0-9]*)\/head$/;

/**
 * The dogfood target's citations, pinned (`D709`, `D710`).
 *
 * `testFlow-tests` cites this repository's notation in prose its own readers meet, and until this
 * existed the index answered 91 of the 185 identifiers it uses — the rest had no entry, not because
 * the records lack them but because nothing here had asked. `D675`'s conformance is evaluated over
 * both repositories' prose or it is evaluated over an arbitrary half.
 *
 * Read rather than fetched: the pin is tracked, so the gate that compares it runs everywhere. It is
 * refreshed by `scripts/refresh-sibling-citations.mjs` from a ref, and checked against the sibling's
 * real prose by the sibling's own `verify:citation-pin`, in the only job that has both trees.
 *
 * NOT OPTIONAL. A missing pin is a broken tree, not a smaller question: the index would silently
 * drop 94 entries and `--check` would then call them orphans, which reads as *delete these* and is
 * the opposite of what happened.
 */
export function readSiblingPin(root) {
  const path = join(root, SIBLING_PIN);
  let pin;
  try {
    pin = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    throw new Error(
      `cannot read ${SIBLING_PIN}: ${String(e.message).split('\n')[0]}\n` +
      `  The index publishes what BOTH repositories' prose asks for (D709). Without this file it\n` +
      `  would drop the sibling's 94 identifiers and then report them as orphans on the next check.\n` +
      `  Re-pin with \`node scripts/refresh-sibling-citations.mjs --pr <N>\`.`,
    );
  }
  if (!pin?.repo || !pin.citations) throw new Error(`${SIBLING_PIN} is missing \`repo\` or \`citations\` — re-pin it rather than hand-editing.`);
  // `M169d3` (`D865`). `--from-checkout` exists so a two-repository change can be verified before
  // either half is pushed, and this is the half of that decision that makes it safe: a pin built
  // from a local clone says so, and nothing will check or publish against one. Without this the
  // flag would reintroduce exactly what `D710` refuses — a pin naming a commit no reader can fetch,
  // indistinguishable from a correct one.
  return pin;
}

/**
 * Folds the pin into a citation map. Sibling files are named with the sibling's repo so the
 * published provenance line cannot be misread as this repository's own `README.md`.
 *
 * An identifier the sibling cites only inside a range arrives with an empty file list and stays
 * `viaRange` — the same "cited inside a range only" the local scan produces, rather than a
 * provenance line pointing at no file.
 */
export function mergeSiblingCitations(cited, pin) {
  const repo = basename(pin.repo);
  for (const [id, files] of Object.entries(pin.citations)) {
    const e = cited.get(id) ?? { sites: [], viaRange: true };
    for (const file of files) e.sites.push({ file: `${repo}/${file}`, line: 0 });
    if (files.length) e.viaRange = false;
    cited.set(id, e);
  }
  return cited;
}

export function build(records, tracked, pin) {
  const cited = mergeSiblingCitations(collectCitations(tracked), pin);
  const anchors = collectAnchors(records);
  const legacy = collectLegacy(records.find((r) => r.path === 'PLAN.md')?.text ?? '');
  const byPath = new Map(records.map((r) => [r.path, r.text]));

  const entries = new Map();
  const unresolved = [];
  for (const [id, meta] of [...cited.entries()].sort((a, b) => byId(a[0], b[0]))) {
    if (id.startsWith('P#')) {
      const body = legacy.get(id.slice(2));
      if (!body) { unresolved.push(id); continue; }
      entries.set(id, { ...meta, from: 'PLAN.md', anchor: null, candidates: [], body });
      continue;
    }
    const found = anchors.get(id);
    if (!found?.length) { unresolved.push(id); continue; }
    const a = pickAnchor(id, found);
    entries.set(id, { ...meta, from: a.file, anchor: a, candidates: found, body: extractBlock(byPath.get(a.file), a) });
  }
  return { entries, unresolved, cited };
}

export function render(entries) {
  const body = [...entries.entries()].map(([id, e]) => renderEntry(id, e)).join('\n');
  return `${PREAMBLE}\n${START}\n\n${body}\n${END}\n`;
}

/**
 * The proofing report (D686). Everything the published provenance line used to carry, and the one
 * thing it never could: for each identifier anchored in more than one record, the anchors that
 * *lost* the precedence ranking. That is the artefact `D682`'s picks are reviewed from — 92 of them
 * took the default ranking unreviewed — and printing it on demand rather than publishing it is what
 * lets `DECISIONS.md` stop moving when a gitignored record does.
 */
export function provenance(entries) {
  const out = [];
  for (const [id, e] of entries) {
    out.push(e.anchor ? `${id}\t${e.anchor.file}:${e.anchor.line} (${e.anchor.kind})`
                      : `${id}\t${e.from} (the legacy numbered list)`);
    for (const c of (e.candidates ?? [])) {
      if (c !== e.anchor) out.push(`\t  not picked  ${c.file}:${c.line} (${c.kind})`);
    }
    if (!e.sites.length) out.push('\t  cited inside a range only');
    for (const site of e.sites) out.push(`\t  cited at    ${site.file}:${site.line}`);
  }
  return out.join('\n');
}

// ---------------------------------------------------------------------------------------------
// The two check tiers (D683)
// ---------------------------------------------------------------------------------------------

/**
 * Conformance, both directions (D675). Every cited identifier must have an entry, or the citation
 * is a link to nothing wearing a link's clothes. Every entry must be cited, or the file has become
 * an unreviewed publication surface that grows on its own.
 *
 * Both sides are tracked, so this runs on a CI runner with no access to the records.
 */
export function conformance(citedIds, publishedIds) {
  return {
    missing: [...citedIds].filter((id) => !publishedIds.has(id)).sort(byId),
    orphan: [...publishedIds].filter((id) => !citedIds.has(id)).sort(byId),
  };
}

/** Reads the ids `DECISIONS.md` actually publishes, from its own headings. */
export function publishedIds(text) {
  const inner = text.slice(text.indexOf(START), text.indexOf(END));
  return new Set([...inner.matchAll(/^### (P#\d{1,4}[a-z]?|D\d{1,4}[a-z]?|M\d{1,4}[a-z]?\d?)$/gm)].map((m) => m[1]));
}

function main() {
  const argv = process.argv.slice(2);
  const checking = argv.includes('--check');
  const reporting = argv.includes('--provenance');
  const demanding = argv.includes('--demand');
  const tracked = readTracked(ROOT);
  const pin = readSiblingPin(ROOT);
  const outPath = join(ROOT, OUTPUT);

  // `M169d3` (`D865`) — a locally-built pin generates and does not verify. `--from-checkout` exists
  // so a two-repository change can be exercised before either half is pushed; this is the half that
  // keeps it from becoming a hole in `D710`. Generation is allowed and says so loudly, because the
  // whole point is to see the index the change would produce. Checking is refused, because the pin
  // names a commit nobody else can fetch — so the committed pair would be unreproducible, and every
  // gate would go green about it. The two verbs want different answers and this is the difference.
  if (pin.local) {
    const banner =
      `${SIBLING_PIN} was built from a LOCAL CHECKOUT (${String(pin.sha).slice(0, 7)}).\n` +
      `  ${pin.source}`;
    if (checking) {
      console.error(
        `✗ ${banner}\n` +
        `  Nobody else can fetch that commit, so this index is not reproducible from this repository\n` +
        `  plus a published ref (D710). Open the sibling pull request, then re-pin with --pr <N>.`,
      );
      return 1;
    }
    console.error(`⚠ ${banner}\n  Generating anyway — this is what --from-checkout is for. Do not commit the pin.\n`);
  }

  const haveRecords = existsSync(join(ROOT, 'PLAN.md'));
  const citedIds = new Set([...mergeSiblingCitations(collectCitations(tracked), pin).keys()]);
  const noRecords = (verb) =>
    `✗ cannot ${verb}: the design records are not in this tree.\n` +
    `  They are gitignored by design (D668). Generation runs where they exist; CI verifies the\n` +
    `  half that does not need them (D683).`;

  /**
   * The demand half (`D858`), run wherever the records are. Reports and fails on its own findings
   * rather than folding them into `unresolved`: those two lists mean different things — an
   * unresolved *prose* citation is a missing entry in a published document, and an unresolved *code*
   * citation is a dead pointer in a file only maintainers read.
   */
  const demand = () => {
    const code = readCode(ROOT);
    const records = readRecords(ROOT);
    const result = checkDemand(code.files, collectAnchors(records), collectLegacy(records.find((r) => r.path === 'PLAN.md')?.text ?? ''));
    console.log(demandReport(code, result));
    if (result.stale.length) {
      console.error(`✗ ${result.stale.length} identifier(s) declared unresolvable in DECLARED_UNRESOLVABLE now resolve:\n` +
        `    ${result.stale.join(' ')}\n` +
        `  A declared non-existence that has become a lie is worse than no declaration: it excuses a\n` +
        `  real citation from the check. Delete the entry (D860).`);
    }
    for (const [id, sites] of result.unresolved) {
      // An untracked site is named as such (D967): the file is in the corpus because a commit
      // taken now would carry it, and the reader should know it has not been staged yet.
      const where = sites.slice(0, 4).map((x) => `${x.file}${code.untracked.has(x.file) ? ' (untracked)' : ''}:${x.line}`).join(', ');
      console.error(`  ${id.padEnd(7)} ${String(sites.length).padStart(3)} site(s)  ${where}${sites.length > 4 ? ', …' : ''}`);
    }
    if (result.unresolved.length) {
      console.error(`✗ ${result.unresolved.length} identifier(s) cited in code resolve to nothing in the design records.\n` +
        `  Under D858 these publish nothing, so the repair is not to widen ${OUTPUT}: anchor the\n` +
        `  identifier in the record that took it, requalify the citation if it names the wrong one, or\n` +
        `  delete it and state the rule in words.`);
    }
    // `D911`. Runs beside the demand check because it needs the same two things — the records and
    // their anchors — and because both answer *is this index's input honest*, one about pointers
    // nothing defines and one about definitions that contradict each other.
    const dup = checkDuplicateTitles(collectAnchors(records), records);
    for (const d of dup) {
      console.error(`  ${d.id.padEnd(7)} ${d.file}`);
      for (const t of d.said) console.error(`          :${String(t.line).padEnd(5)} ${t.kind.padEnd(15)} ${t.said.slice(0, 96)}`);
    }
    if (dup.length) {
      console.error(`✗ ${dup.length} identifier(s) are stated twice in one record, in words that disagree.\n` +
        `  Which copy this index publishes is then decided by anchor precedence, which is a ranking and\n` +
        `  not a judgement (D911). Restate the narrating copy in the words the authoritative one uses,\n` +
        `  or delete it — a decision stated twice is a copy with no guard (D767).`);
    }
    // `M240-04`: the same question across records — one number, two records defining it.
    const cross = checkCrossRecordIds(collectAnchors(records));
    for (const c of cross.fresh) console.error(`  ${c.id.padEnd(7)} defined in ${c.files.join(', ')}`);
    if (cross.fresh.length) {
      console.error(`✗ ${cross.fresh.length} decision id(s) are defined in more than one record.\n` +
        `  Whichever block precedence ranks first is published under every record's citations\n` +
        `  (M240-04). Renumber the later one to an id collectAnchors says is free, in the record and at\n` +
        `  every site that cites it meaning that record.`);
    }
    if (cross.stale.length) {
      console.error(`✗ ${cross.stale.length} MULTI_RECORD entr(y/ies) now defined in one record: ${cross.stale.join(' ')}\n` +
        `  Delete them — the list only ever shrinks.`);
    }
    return result.unresolved.length || result.stale.length || dup.length || cross.fresh.length || cross.stale.length ? 1 : 0;
  };

  if (demanding) {
    if (!haveRecords) { console.error(noRecords('run the demand check')); return 1; }
    return demand();
  }

  if (reporting) {
    if (!haveRecords) { console.error(noRecords(`report on ${OUTPUT}`)); return 1; }
    const { entries, unresolved } = build(readRecords(ROOT), tracked, pin);
    console.log(provenance(entries));
    if (unresolved.length) console.error(`\n✗ ${unresolved.length} unresolved: ${unresolved.join(' ')}`);
    return unresolved.length ? 1 : 0;
  }

  if (!checking) {
    if (!haveRecords) {
      console.error(noRecords(`generate ${OUTPUT}`));
      return 1;
    }
    const { entries, unresolved } = build(readRecords(ROOT), tracked, pin);
    writeFileSync(outPath, render(entries), 'utf8');
    const kinds = { 'P#': 0, D: 0, M: 0 };
    for (const id of entries.keys()) kinds[id.startsWith('P#') ? 'P#' : id[0]]++;
    console.log(`gen-decisions: wrote ${entries.size} entries to ${OUTPUT} — ${kinds['P#']} P#, ${kinds.D} D, ${kinds.M} M`);
    if (unresolved.length) {
      console.error(`✗ ${unresolved.length} cited identifiers have no anchor in the records and were not written:\n` +
        `    ${unresolved.join(' ')}\n` +
        `  Each is either a typo in the citing prose or a decision that was never written down.\n` +
        `  Both are findings; neither is silently omittable, because D675's gate will demand them.`);
      return 1;
    }
    return 0;
  }

  // --- tier 1: runs anywhere, because both sides are tracked ---
  if (!existsSync(outPath)) {
    console.error(`✗ ${OUTPUT} does not exist, and ${citedIds.size} citations in tracked prose point at it.`);
    return 1;
  }
  const text = readFileSync(outPath, 'utf8');
  const published = publishedIds(text);
  const { missing, orphan } = conformance(citedIds, published);
  const dirt = scrub(text.slice(text.indexOf(START)), 'generated');
  // The other half of `D875`: the two rules whose declared corpus is the whole tracked tree are
  // swept over it here. This is tier 1 — both sides are tracked — but it needs `git`, which the
  // offload driver's tree does not have, so it announces its own absence rather than passing.
  const sweep = scrubTracked(ROOT);
  let failed = false;

  if (missing.length) {
    failed = true;
    console.error(`✗ ${missing.length} identifiers are cited in tracked prose with no entry in ${OUTPUT}:\n` +
      `    ${missing.join(' ')}\n` +
      `  A reader following one of those gets nothing. Run \`npm run docs:decisions\` where the design\n` +
      `  records are, and commit the result.`);
  }
  if (orphan.length) {
    failed = true;
    console.error(`✗ ${orphan.length} entries in ${OUTPUT} are cited by nothing:\n` +
      `    ${orphan.join(' ')}\n` +
      `  The index publishes what the repository asks for and nothing else (D675). An entry no prose\n` +
      `  references is design-record text that was never reviewed for publication.`);
  }
  if (dirt.length) {
    failed = true;
    const shown = dirt.slice(0, 8).map((d) => `    line ${d.line}: ${d.name} — ${JSON.stringify(d.hit)}`);
    console.error(`✗ ${OUTPUT} carries ${dirt.length} thing(s) that must not be published:\n${shown.join('\n')}\n` +
      `  Fix the block in the design record it was lifted from, then regenerate (D669). Editing\n` +
      `  ${OUTPUT} by hand puts the leak back on the next run.`);
  }
  if (sweep.ran && sweep.stale.length) {
    failed = true;
    console.error(`✗ ${sweep.stale.length} scrub exemption(s) no longer exempt anything:\n` +
      sweep.stale.map((t) => `    ${t.file} · rule ${t.rule}`).join('\n') + '\n' +
      `  Each of those lines excuses a file from a rule for a reason that has stopped being true,\n` +
      `  and an exemption nobody can see expiring is the defect this gate is named after (D879).\n` +
      `  Delete the entry, or narrow it to the rules the file still needs.`);
  }
  if (sweep.ran && sweep.dirt.length) {
    failed = true;
    const shown = sweep.dirt.slice(0, 8).map((d) => `    ${d.file}:${d.line}: ${d.name} — ${JSON.stringify(d.hit)}`);
    console.error(`✗ ${sweep.dirt.length} thing(s) in tracked files must not be published:\n${shown.join('\n')}\n` +
      `  These are committed files, not the generated block, so regenerating fixes nothing: edit the\n` +
      `  file. A fixture address belongs on an RFC 2606 reserved TLD (.test/.invalid/.example), not\n` +
      `  on a domain somebody owns (D878).`);
  }
  if (!sweep.ran) {
    console.log(`gen-decisions --check: NOT CHECKED HERE: ${sweep.why}. The two rules whose corpus is\n` +
      `  the tracked tree (D875) did not run; only the generated block was scrubbed. This line exists\n` +
      `  so an unenumerable corpus and an empty one do not report the same clean number (D880).`);
  }
  if (failed) return 1;

  // --- tier 2: needs the records, and says so when it cannot run ---
  if (!haveRecords) {
    console.log(
      `gen-decisions --check: ${published.size} entries, ${citedIds.size} cited identifiers — conformance and scrub pass` +
      `${sweep.ran ? `, ${sweep.files} files swept clean (${sweep.corpus})` : ''}.\n` +
      `  NOT CHECKED HERE: that each entry still matches the record it was lifted from. The design\n` +
      `  records are gitignored (D668), so no CI runner can compare them. That half is checked on a\n` +
      `  developer machine and by review — not by this run, which is why this line exists (D683).`);
    return 0;
  }
  const { entries, unresolved } = build(readRecords(ROOT), tracked, pin);
  const want = render(entries);
  if (unresolved.length) {
    console.error(`✗ ${unresolved.length} cited identifiers have no anchor in the records: ${unresolved.join(' ')}`);
    return 1;
  }
  if (want !== text) {
    const w = want.split('\n'), h = text.split('\n');
    const first = h.findIndex((l, i) => l !== w[i]);
    console.error(`✗ ${OUTPUT} is not what the design records produce — first difference at line ${first + 1}.\n` +
      `    committed: ${JSON.stringify((h[first] ?? '').slice(0, 110))}\n` +
      `    generated: ${JSON.stringify((w[first] ?? '').slice(0, 110))}\n\n` +
      `  A generated block is not a place to edit. If the change you want is prose, it belongs in the\n` +
      `  design record the block was lifted from (D669); then run \`npm run docs:decisions\`.`);
    return 1;
  }
  console.log(`gen-decisions --check: ${published.size} entries match the design records; ${citedIds.size} cited identifiers all resolve; scrub clean`
    + `${sweep.ran ? `, ${sweep.files} files swept (${sweep.corpus})` : ''}.`);
  // The demand half runs last because it is the newer and weaker claim: `D858` buys resolution and
  // declines publication, so a finding here never means `DECISIONS.md` is wrong. Reported after the
  // line above rather than instead of it, so a red demand check cannot be misread as a red index.
  return demand();
}

// Run only when invoked directly, and compare REALPATHS. `process.argv[1]` is the path as typed;
// `import.meta.url` has already been resolved through every symlink. On macOS `/tmp` and
// `/var/folders` are symlinks to `/private/...`, so a naive `===` between the two is false for any
// invocation whose path traverses one — and this file's failure mode when the guard is false is to
// exit 0 having done nothing at all. A `--check` that silently no-ops and reports success is the
// exact false green `D527` exists to refuse, arriving in the milestone written to refuse it. Found
// by `gen-decisions.test.mjs`, whose fixtures necessarily live under `/var/folders`.
const invokedDirectly = () => {
  if (!process.argv[1]) return false;
  const self = fileURLToPath(import.meta.url);
  try {
    return realpathSync(process.argv[1]) === self;
  } catch {
    return process.argv[1] === self;
  }
};

if (invokedDirectly()) {
  try {
    process.exit(main());
  } catch (e) {
    console.error(`✗ ${e.message}`);
    process.exit(1);
  }
}
