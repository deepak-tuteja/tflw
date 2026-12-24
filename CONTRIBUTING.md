# Contributing to tflw

Source is public and issues are welcome — **pull requests aren't accepted yet** (P#80). GitHub will show you this file when you open one anyway; that is a known cost of having the
file, and it is cheaper than not having it, because the thing this document is really for is
*working in the monorepo* — including future-me at 2am wondering what has to be green before a
branch is pushed.

**One thing this file is not: a summary.** The list of gates below is held to
`.github/workflows/` by `scripts/verify-contributing.test.mjs`, which runs inside `npm test`.
Every gate's command string is compared **exactly**, in both directions: a gate missing from this
file turns the build red, and a command this file *presents* as a gate that CI does not run turns
the build red too. If you are editing the list, edit the classification table in that file in the
same commit — otherwise one of the two will refuse.

That guard exists because this repository has already failed at this three times. The gate set used
to live in five incomplete places: this repo's `README.md`, the sibling repo's `README.md` twice,
the ledger row filed to fix the problem, and the plan written to close that row. The row omitted
`test:links`. The plan, five days later, omitted a gate that had arrived in the sibling's CI in the
meantime. Both were written by someone looking specifically for the complete list.

---

## Setup

```sh
git clone <this repo> && cd testFlow
npm install
npx playwright install --with-deps chromium firefox
```

Playwright's browsers are a separate download — `playwright` has no postinstall hook, and several
suites (`packages/cli`'s `watch`/`pick` tests, the browser-arc runtime tests) launch a **real
headed** browser. Once per clone, not per run.

### Using your build in another project

```sh
npm run build
npm pack -w tflw                                    # writes tflw-<version>.tgz here
cd ../your-project && npm install -D ../testFlow/tflw-<version>.tgz
```

Users install the same file from a [GitHub release](https://github.com/deepak-tuteja/tflw/releases).

**`--with-deps` here and not in CI, deliberately.** It runs `apt-get install`, and your machine may
genuinely be missing the shared libraries an engine needs; you pay that once. CI dropped it in
`M143a` because `ubuntu-latest` already carries the closure, and paying it on every job of every run
cost up to 14.5 minutes per job and cancelled nine of twelve mutation shards on run `32272901684`
with zero mutations applied. If an engine fails to launch on a runner, Playwright names the missing
library on stderr — install that one, by name, and not the closure.

Node **22 or newer** (`engines`). CI runs the suite on 22 and 24.

## The gates

CI is the gate. The two tiers below are how you avoid finding out from CI — a tier is a schedule,
not a subset of the truth.

<!-- gates:begin -->

### Triage — seconds to a few minutes, run constantly

```sh
npm run build
npm run typecheck
```

Plus, **when you have added or changed a `TF0xx` diagnostic code**, the cross-repo pair — see
[the cross-repo pair](#the-cross-repo-pair) below. It is one command and it answers in seconds.

### Before pushing — the whole set

```sh
npm run build
npm run typecheck
xvfb-run -a npm test
npm run verify:observability
npm audit --audit-level=high
npm run verify:release
npm run verify:release:self-test
npm run verify:overrides
npm run verify:overrides:self-test
npm run verify:bundle-advisories
npm run verify:bundle-advisories:self-test
npm run verify:sbom
npm run verify:sbom:self-test
npm run verify:corpora
npm run verify:fmt-roundtrip -- --check
npm run verify:check-coverage
npm run verify:decisions                # ※ does less in CI than it does here
npm run verify:citations
npm run verify:anchors
npm run verify:sibling-pin              # ¶ CI adds --require-network (D921)
npm run verify:sibling-pin:self-test
npm run verify:own-identifiers
npm run verify:own-identifiers:self-test
npm run verify:settled-reads
npm run verify:settled-reads:oracle
npm run verify:settled-reads:self-test
npm run verify:zero-match
npm run verify:zero-match:self-test
npm run verify:no-internal-refs
npm run verify:no-internal-refs:self-test
npm run refresh:own-identifiers -- --check   # § needs the records
npm run test:links -w @tflw/docs-site
xvfb-run -a npm run coverage           # † conditional in CI
npm run verify:runbook:self-test       # † conditional in CI
xvfb-run -a npm run verify:runbook     # † conditional in CI
node scripts/mutate.mjs <milestone>    # § the milestone's own mutations; CI does not run it
TFLW_BIN=$PWD/packages/cli/dist/cli.cjs npm run regression --prefix ../testFlow-tests -- --parallel-groups   # § the sibling's sweep against THIS build, before a milestone closes
npm run verify:ledger                  # § never runs in CI, by decision
```

<!-- gates:end -->

**What each one is for, and the two that are not what they look like:**

- **`npm run build`** — every workspace compiles, and produces the same self-contained,
  esbuild-bundled `packages/cli/dist/cli.cjs` that a release carries (P#43
  and 84: `build` and the released artifact are the same thing, not two). Several gates below read
  that output, so this runs first.
- **`npm run typecheck`** — types across all seven workspaces.
- **`xvfb-run -a npm test`** — the suite *and* the headcount. The root `npm test` is
  `scripts/verify-test-counts.mjs`: it chains `test:raw` (the seven workspaces) and `test:scripts`
  (the root `scripts/` tools' own tests), then asserts each suite ran the number of tests it
  contains. **A test that never reports cannot fail**, which is what that script exists to catch —
  so *adding a test means bumping its `EXPECTED` entry in the same commit.* `xvfb-run -a` is not
  optional: without a display the headed suites **hang** rather than fail.
- **`npm run verify:observability`** — a test naming a `TF0xx` its harness cannot emit is a passing
  test of nothing. Static, seconds.
- **The page's boundary rides inside `npm test`** (`D1316`, `D1317`, `D1318`): `packages/cli/test/
  ui-server-boundary.test.ts` walks every `/api/` route the router's source declares and asserts
  401 without the token — so a route added tomorrow joins the walk that day — and `ui-headers.test.ts`
  grades the served page with tflw's own `sec/*` rules. A change to `ui-server.ts` that loosens
  either is a red in the suite, not a review comment.
- **`npm audit --audit-level=high`** — no high-or-worse advisory anywhere in the workspace, dev
  dependencies included (`M269`, `D1447`). The gate below holds what ships to moderate; this holds
  what a contributor installs. It reads the lockfile against the registry, so no install is needed.
- **`npm run verify:release`** — every package, the changelog's newest entry, the Action's default and
  every install link name one version, and no documented CI step runs `npx tflw` in the form that can
  download another package from npm (`M274`). A version bump that misses a page is a link to a file
  that does not exist. After a release, `-- --published` also asks GitHub for each linked file.
- **`npm run verify:overrides`** — every npm `overrides` entry has a reason in
  `scripts/overrides.json`, touches only development dependencies, and is still needed (`M271`,
  `D1457`). An advisory is fixed by moving to a version without it; an override is for a build tool
  that has no such version yet. When this says one is no longer needed, delete it and its reason.
- **`npm run verify:bundle-advisories`** — no third-party package compiled into what tflw ships has
  a known moderate-or-worse advisory (`M268`, `D1447`). The CLI and the extension declare no runtime
  `dependencies`: esbuild inlines them, so the shipped set is read off each bundle's metafile (the
  one `THIRD-PARTY-NOTICES.md` is generated from) and put to the registry's advisory endpoint, and a
  finding names the bundle that carries the package. `npm audit --omit=dev` is not a substitute — it
  reads the workspace tree, which is not what an install runs. Needs `npm run build` and the network,
  and fails rather than skips without either. Its `:self-test` holds the failure modes, one of them
  against the live endpoint.
- **`npm run verify:sbom`** — writes `sbom.cdx.json`, a CycloneDX bill of materials of that same
  list plus the tarball's peers, then reads the file back and fails if it disagrees with the
  metafiles (`D1450`). CI uploads it as the `sbom` artefact. Needs the build; no network.
- **`npm run verify:corpora`** — every guard states, as data, the corpus it reads, and this plants a
  violation inside each declared corpus to check the guard actually catches it. The point is the
  direction these things fail: a guard whose corpus is narrower than its subject does not report a
  smaller number, it reports a **clean** one, so nothing above it can tell the difference between
  *checked and fine* and *never looked*. Same split as `verify:decisions` below — the plants are
  synthetic and run identically in CI, while resolving each corpus against the design records needs
  files `.gitignore` excludes, so a runner does half and says which half. Static, seconds.
- **`npm run verify:fmt-roundtrip -- --check`** — the formatter's own gate (`M191`, `D997`): every
  `.tflw` under `packages/` and `examples/` round-trips through `format()` to the same tokens in
  the same order, the same indent structure and the same comments, formats idempotently, and —
  under `--check` — is already formatted, so the formatter's own corpus can never fail the check it
  asks of the sibling's. It walks the filesystem with dot-entries excluded, **not** the tracked
  set (`M215-01`, `D1275`): this gate must also run from a copy of the tree made without `.git/` (an rsync, a tarball), and a
  corpus declared over what git tracks would resolve to zero there.
  The dot-entry rule is also what keeps the `.scratch.tflw` the served page writes on purpose out
  of the census. Every refusal is a failure — the `.checkonly/` exemption this line used to
  describe was unreachable twice over and is gone (`M232-01`). Needs the build; milliseconds.
- **`npm run verify:check-coverage`** — the only gate in this list whose subject is the *other*
  repository's build. `testFlow-tests` demands a fixture for every check-phase `TF0xx` code the
  installed tflw assigns, and that rule is enforced one repository away from the change that breaks
  it: assign a code here, pass everything here, merge, and the sibling's `main` goes red with no
  warning to whoever caused it. This reads the same fact before the merge, comparing the built
  manifest against `scripts/sibling-citations.json`'s pinned `checkFixtures` — a pin rather than a
  checkout, for `D710`'s reason. It needs `npm run build` above (it reads the bundle a user
  installs, which is the artifact the sibling reads too) and no network. **It is green today and
  will be until a seventieth check-phase code is assigned** — the sibling's own completeness
  assertions force the two sets equal whenever its `main` is green — so it is a guard you will
  probably never see fire, and the day it does is the day it is worth its whole cost. When it does:
  add the fixture in the sibling on a branch, `npm run refresh:check-coverage` there, re-pin here
  from that branch, and merge this repository first (`D511`). Static, seconds.
- **`npm run verify:decisions`** — **※ it does less in CI than it does here, by design.** `DECISIONS.md`
  is the resolution target for the notation this repo is written in: `P#43`, `D318`, `M137d` are
  cited roughly 730 times in tracked prose and every one of them names a block in a file
  `.gitignore` excludes. On a runner this checks the two tiers whose *both* sides are tracked — every
  cited identifier has an entry, every entry is cited, and nothing in the scrub classes reached a
  public commit — and then **prints that it skipped the third**, because the records it would
  compare against are not on the runner. Your run does all three, including the one that catches an
  entry drifting from the record it was lifted from. That tier has no CI counterpart, so a local run
  before pushing is the only thing that performs it. If it fails, the fix is in the design record and
  then `npm run docs:decisions` — never an edit between the `GENERATED:decisions` markers.
  **It is also the one gate that cannot run from a copy of the tree made without `.git/`.** It reads
  the tracked set through `git ls-files`, so there it fails
  with a message saying exactly that rather than a green it has not earned.
  **The index answers both repositories' prose, and since `M169d3` their code as well** (`D709`,
  `D864`). `testFlow-tests` cites this notation in documents its own readers meet, and the index used
  to publish 91 of the 185 identifiers it uses — the rest had anchors nobody had asked for. Its half
  arrives through `scripts/sibling-citations.json`, a tracked pin re-taken with
  `node scripts/refresh-sibling-citations.mjs --pr <N>` (network, an authenticated `gh`, never CI
  — the same asymmetry `spec-anchors.json` lives with). What the pin holds is what that repository
  *asks of this one*, which is not everything it cites: its own milestones are subtracted using the
  manifest it publishes at `scripts/own-identifiers.json`, and so are the identifiers it declares
  nothing can resolve. Nothing here notices when that pin goes stale: the sibling's own
  `verify:provenance` does, in the only job in either repository with both trees checked out, so a
  cross-repo change merges **tflw first**.

  **To try a cross-repository change before pushing either half**, add `--from-checkout <path>` to
  that command (`D865`). It reads the sibling's `HEAD` from a local clone, refuses a dirty one, and
  marks the pin `local: true` — which `npm run verify:decisions` refuses outright, while generation
  proceeds with a warning. So you can see the index a change would produce and you cannot commit
  one that names a commit nobody else can fetch. Re-pin with `--ref` before committing.
  Each entry's provenance line names **files, never lines** (`D686`) — so it moves when the set of
  documents citing an identifier changes, and not when a paragraph is added above one. The line
  numbers went to **`npm run docs:provenance`**, which is not published and not tracked: per entry
  it prints the anchor that was picked with its line and form, the anchors that lost the ranking,
  and every citing site. That is the report to read when an entry looks like it was lifted from the
  wrong place — the published file names the record, but 57 identifiers have two candidate blocks
  inside the *same* record and only the report can tell you which one you are reading.
  **Since 2026-09-04 it also checks the citations in *code*,** and that half buys something
  different, so it is worth stating separately. This index answers what tracked *prose* cites; the
  notation is used just as heavily in comments, tests and `ci.yml`, and that corpus was checked by
  nothing at all. It still publishes nothing. A citation in code has to **resolve** — the pointer
  must be live — and that is all: no block is lifted and no line is added here. That is deliberate
  and it is the difference between this and simply widening the corpus, which would put thousands of
  lines of unreviewed record text into a public file in one commit, in the one direction that cannot
  be taken back. The first run found ten dead pointers in files a maintainer reads constantly, four
  of them in `ci.yml`.

  **What changed in `M186c` is the reader's side of that bargain.** The sentence that used to stand
  here said a reader who cannot see the design records is *"exactly as well off as before"*, and
  that was true and was the weak point: `--demand` proves there are no dead pointers, but it needs
  the records, so from a checkout the proof was a claim to be taken on trust.
  `scripts/own-identifiers.json` carries it across — every identifier the records anchor, **by name
  and without a word of their text** — so someone who meets a decision id in a docblock and finds
  nothing in `DECISIONS.md` can tell a live decision from a typo, without anything private being
  published. `verify:own-identifiers` asserts that names-only property, because it is the kind that
  erodes one helpful clause at a time.

  Naming an example here would have been worse than useless, which is worth a sentence because it is
  the same rule one level up: this paragraph originally cited a real unpublished identifier to show
  what the manifest is for, and citing it **in tracked prose is the act that publishes it** — the
  example would have refuted itself on the next regeneration.
  Run it alone with **`npm run docs:demand`**; `verify:decisions` runs it as part of its third tier,
  so it inherits that tier's limit exactly — it needs the records **and** `git ls-files`, so it
  cannot run in CI or from a copy of the tree without `.git/`, and there is no CI counterpart to fall back on. It prints, every
  run, both the corpus it read and the identifiers it is declared *not* to check — each cited
  precisely because it resolves to nothing, several of them this gate's own negative fixtures. That
  declaration is checked in the other direction too — if one of the six ever starts resolving, the
  run goes red on the declaration rather than passing quietly, because a declared non-existence that
  has become untrue is a standing exemption for a real citation.
- **`npm run verify:citations`** — the other half of that, and it runs the same in CI as it does
  here. `verify:decisions` keeps every *canonical* citation pointed at an entry; this refuses the
  older spelling, `decision 57`, which names a number without saying which of nine numbered
  sequences indexes it. A bare number is worse than an unresolvable identifier because it looks
  resolvable: 22 numbers publish both a `P#n` and a `D<n>` entry today, on unrelated subjects, so a
  reader who guesses lands on a real entry about the wrong thing. **Read the sentence, never the
  magnitude** — of the 181 identifiers `M152b` wrote into tracked prose, **37 carry a number that
  also publishes an entry in the other sequence**, so a digit-keyed rule would have sent a reader to
  a real entry about something else 37 times. Four exemptions exist and each is narrow: a citation that names its own
  record, a `tflw`/`console` fence (quoted output, not a citation), a `<script setup>` block (a
  source comment that happens to live in a `.md`), and a link target — that last one because a
  fragment like `SPEC.md#45-…-d16-d19d24ad26d70d93-d122` is an address that has to survive
  verbatim, and eight strings inside it read as citations. It reads the tracked set through `git ls-files`, so like the gate above it cannot run from
  a copy of the tree without `.git/`.
- **`npm run verify:anchors`** — every `SPEC.md#<fragment>` a tracked file links to resolves to a
  real heading (`D677`). The failure it catches is invisible to a reader and to a link checker
  alike: GitHub does **not** 404 on a bad fragment, it serves `SPEC.md` and drops you at the top of
  3,700 lines, so a link that says §7 and lands on the title looks like the section is missing
  rather than the pointer wrong. Six were dead when this gate was written, all on user-facing pages,
  five of them for one reason — a heading writes a range with an en-dash, `(P#27–31)`, and GitHub
  deletes punctuation *before* it turns spaces into hyphens, so the anchor is `p2731` while every
  author who read the heading typed the ASCII `p27-31` they could see. **If you rename a heading in
  `SPEC.md`, this is the gate that tells you what you broke**, and it names the nearest real anchor
  rather than only the dead one. The slug rule lives in `scripts/github-slug.mjs` and is not
  trusted on its own: `scripts/spec-anchors.json` holds the anchors **GitHub itself** minted, and
  `github-slug.test.mjs` fails if the two ever disagree. Re-pin that corpus with
  `node scripts/refresh-spec-anchors.mjs --ref <branch>` — after pushing the branch, since GitHub
  can only render a ref it has. That refresh needs the network and an authenticated `gh`; only the
  comparison runs in CI.
- **`npm run test:links -w @tflw/docs-site`** — every internal docs anchor resolves, every page
  renders the sidebar it belongs to, and every URL the site has published — each page and each
  heading id on it — still resolves (`M269`, `D1441`; the record is
  `packages/docs-site/scripts/fixtures/published-urls.json`, and `--write` re-records it when a page
  or heading is meant to go). Separate from `npm test` because it reads the **built**
  `packages/docs-site/dist`, so it needs `npm run build` first. This is the gate the ledger row that
  produced this file forgot to list.
- **`npm run verify:runbook:self-test`** and **`xvfb-run -a npm run verify:runbook`** — **† conditional.**
  The walkthrough under `docs-site/src/content/docs/runbook/start/` is run as a reader runs it: every ` ```sh runbook `
  fence, in chapter order, in one fresh directory, against the CLI packed from this tree, with each
  ` ```text runbook-output ` fence compared to what the command printed. Needs `npm run build` first,
  the network (it installs `playwright` the way chapter 1 says to) and a display. The self-test's
  controls — a flag that no longer exists, an output that drifted, an untagged fence — must each turn
  it red at the fence they were built for. In CI both run on the Node 22 leg only; their static half
  (`scripts/verify-runbook.test.mjs`) is in `npm test` everywhere.
- **`xvfb-run -a npm run coverage`** — **† conditional.** It gates: the floors are per package in
  `coverage-floors.json` (`M234`), each pinned one point under its own measured value, and their
  derivation is documented in `scripts/coverage-floors.mjs`. **Do not lower one to make a red run
  green** — write the test the uncovered line is asking for. In CI it runs on the Node 22 leg only,
  since it is the same source under either runtime.

  **`packages/ui`'s floor is low on purpose, and it is a ratchet, not a target** (`D1364`). The page
  is graded by the four suites that drive the built page and its server the way a person does —
  `ui-page`, `ui-appearance`, `ui-headers` and `ui-server` in `packages/cli/test` — and those are
  what unit coverage cannot see. Its unit floor only guarantees the pure modules it does cover stay covered: it rises when the
  number rises and stays risen, like every other floor, and nobody writes a unit test to move it.
- **`node scripts/mutate.mjs <milestone>`** — **§ CI does not run it.** From `M124` to `M192` the
  registry ran on every pull request across a matrix of two-core runners (six, then thirty-three),
  packed by a cost table and watched by a re-shard trigger, and the maintenance of that arrangement
  took more of the project's time than the mutations did. `M194` moved the sweep off the runners
  and `M195` retired it as a standing gate the same day, on the ledger's evidence: in 299 rows no
  mutation registered in an earlier milestone ever survived a later full sweep, so a sweep of the
  whole registry has never once found anything, and the end-to-end layer (the sibling's
  regression sweep, next bullet) is where a regression in tflw actually shows. What the registry
  still does is prove a *new* gate can go red on the day it is written: a milestone that registers
  a mutation runs it as it is written — `node scripts/mutate.mjs m98d`, or one mutation by id —
  and records the kill in its plan. `--scope` is not a flag. `npm run sweep` (eight copies of the
  tree on one machine, one shard of the registry each, the manifests reassembled and read back into
  `runs/`, 35–65 minutes) exists as a tool for the day a survivor is suspected, and no rule runs it.

  **The registry is frozen** (`M194`, D1010): a new entry only when a plan's green condition needs
  to prove a gate can go red — never one per construct. The rule below stood from `M147f` to
  `M192` and is kept as written because its reasoning was right about the *day* an entry is
  written and wrong about every day after: in 299 ledger rows no mutation registered in an earlier
  milestone ever survived a later full sweep. What a scratch sweep proves once is what a registry
  entry keeps proving, and the ledger says the second proof was never needed.

- **`TFLW_BIN=$PWD/packages/cli/dist/cli.cjs npm run regression --prefix ../testFlow-tests -- --parallel-groups`** —
  **§ the sibling's sweep against this build, before a milestone closes** (`M195`, D1011; the
  `TFLW_BIN` prefix since `M196`, D1023; `--parallel-groups` since `M197`, D1026 — the four
  phase groups at once, one stack and one tree each, which is CI's own partition on one machine
  and takes the sweep from ~42 minutes to the longest group's). The regression sweep in
  [testFlow-tests](../testFlow-tests) is the end-to-end layer this repository has: every `tflw`
  verb driven as a process against a real stack, `run` in every mode, `watch`, `pick`, `migrate`,
  `ui`, `lsp`, `init`, `refactor apply`, the check diagnostics, the CLI flags, the security and
  input acceptance corpora. It runs in *that* repository's CI on every push there — against
  whatever tflw its `main` last packed, which is days behind a tflw branch. So a tflw milestone
  runs it at close-out against its own build and records the result in the plan.
  It is the one standing sweep this project keeps: the mutation registry's left with `M195`,
  because a sweep that has never found anything is time taken from writing the functional test
  that would. **The `TFLW_BIN` prefix is what makes it this build**: the sibling's
  `regression.mjs` resolves the *released* tflw — its vendored tarball — unless `TFLW_BIN` names
  another entry, and its first printed line says which it graded (`regression: tflw[released] …
  <- TFLW_BIN`). `M195` wrote this rule without the prefix and its own close-out sweep graded the
  tarball (`M196-01`); a close-out run whose first line does not say `<- TFLW_BIN` graded the
  wrong build. The sweep needs Docker and ~40 minutes serially, and `--parallel-groups` needs room
  for four stacks.
  A phase red under this build is the milestone's to fix or to file before it closes. Before
  `M195` the sweep had no rule and one accidental run (`M192` U7 drove `tflw ui` by hand and
  found three defects in the run's own artefacts — the reason the rule exists).

  **The registry is frozen** (`M194`, D1010): a new entry only when a plan's green condition needs
  to prove a gate can go red — never one per construct. The rule below stood from `M147f` to
  `M192` and is kept as written because its reasoning was right about the *day* an entry is
  written and wrong about every day after: in 299 ledger rows no mutation registered in an earlier
  milestone ever survived a later full sweep. What a scratch sweep proves once is what a registry
  entry keeps proving, and the ledger says the second proof was never needed.

  ~~**A demonstrated break for a product assertion means a registry entry, not a scratch sweep**
  (`M147-05`, `M147f`).~~ `D537` says every new assertion ships with a demonstrated break, and until
  this was written it was satisfied equally by an entry here and by an ad-hoc mutation run under
  `.mNNN-scratch/` and then deleted. Those are not the same grade of evidence: a scratch sweep proves
  an assertion *could* fail once, on the day it was written, while a registry entry keeps proving it
  on every pull request under `verify:shards`' guarantee that each entry runs. Measured when the rule
  was written: **eleven consecutive milestones — `M138` through `M147b` — shipped assertions and
  added no entry**, and nothing anywhere said so. The backlog is deliberately *not* being
  reconstructed: re-deriving eleven milestones' breaks from their plans is a milestone of its own,
  and the rule earns its keep going forward. The one thing that is not optional is an instrument:
  `verify-ledger.mjs` had shipped three milestones of new checks before `M147f` aimed the first
  mutation in this repo at it.

  **A mutation's `pkg` is the suite that judges it, and it defaults to `@tflw/lang` whatever file the
  mutation names.** A mutation of `packages/runtime/src/interpreter.ts` with no `pkg:` is scored by
  the lang suite, which never runs the runtime, so it can only ever come back `SURVIVED` — and a
  false survival reads as *your assertion is weak*, which invites deleting a test that was right.
  This is `M147-09`'s shape one level out: that row was a mutation scored against the wrong *build*,
  this is one scored by the wrong *suite*. There is no gate, and deliberately so — one shipped entry
  names a different package than its file on purpose (`M147e`'s LSP anchor, where the row is an
  agreement between two surfaces and only the LSP suite reads both), so "file inside pkg" is not an
  invariant. Check it by hand when a `SURVIVED` surprises you.
- **`npm run verify:sibling-pin`** — **it runs in CI since `M179b`, and the sentence that kept it out
  was wrong.** `scripts/sibling-citations.json` records the sibling commit whose prose this index
  publishes (`D709`/`D710`) as a `ref`, a `sha` and a `source` URL, and until `M175a` **nothing
  checked that any of the three still resolved** (`M172-01`). The clause that matters is ancestry: a
  squash-merge leaves the branch commit as a reachable *object* while removing it from every line of
  history anybody reads, so a pin can name a tree that exists and is on no branch. The gate was
  written against a pin in exactly that state — merging the sibling's `#82` had deleted the branch
  its `ref` named twenty minutes earlier — which is also why it is a **read-time** check and not only
  a write-time one: the pin was valid when written and was invalidated later, by a merge in the other
  repository.

  It said for its whole life that it *"needs a credential, so it never runs in CI"*, citing
  `verify-provenance.mjs` declining the same check on a depth-1 clone. **Those are two different
  blockers** (`D920`). `verify-provenance.mjs` declines because a depth-1 clone does not hold the
  objects it would walk — a git problem, and its reason still stands. This gate uses no git at all,
  only `gh api`, and **both repositories are public**, so a runner can already do every read it
  makes. The cost of that one sentence is measured rather than asserted: `M176-06`, five dead pins in
  two days, with the only instrument that could see them unreachable from CI by a premise that was
  never true. CI runs it as `npm run verify:sibling-pin -- --require-network`; the flag is omitted
  here on purpose, because on a developer machine `gh` may genuinely be absent and the `D683` skip is
  then the honest answer, while in CI a silent skip is a gate that is green having checked nothing
  (`D921`).

- **`npm run verify:sibling-pin:self-test`** — **the gate above had no controls at all, and that is
  how it reached CI broken.** `M179b` gave it a CI home and its reachability probe asked `gh api
  user`; it went green on a developer machine and red on the runner **in the same commit**.
  `GITHUB_TOKEN` is a GitHub **App installation** token with no user behind it, so `/user` refuses it
  — while every read the gate actually makes is public. Measured unauthenticated: the three clause
  reads answer **200** and `/user` answers **401**, so the probe was gating a public capability on an
  authenticated one, and the answers are independent (`D922`). Four controls, no network: the
  pull-ref shape in both directions, and that the probe reads the sibling repository rather than the
  caller's identity. Restoring the `/user` probe reddens two of the four. It is only because
  `--require-network` was already there that this was a red build instead of a permanent silent skip.

  **Pin once, and pin last** (`D919`). Refresh the pin when the sibling branch is
  **finished**, not when it is opened. `#183` exists for no other reason: `M178a` added a citation to
  a file *after* `#182` had already pinned that branch, so the same branch was pinned twice and cost
  a second 30-minute CI run to move three lines of JSON. This is not enforced by a gate, and
  deliberately — the failure is already loud and names itself exactly (the sibling's
  `verify:provenance` says which identifier does not resolve), whereas a gate trying to predict
  *"is this branch finished"* would be guessing.

  The pin names **`refs/pull/<N>/head`** and nothing else (`D914`), so refresh it with
  `node scripts/refresh-sibling-citations.mjs --pr <N>`. A branch name dies with the branch on
  squash-merge, and `main` cannot be used at all: `D511` merges tflw **first**, so at pin time the
  sibling commit is not on the sibling's `main` yet, and pinning there afterwards is the follow-up
  chore `M179` exists to delete. Measured on the already-merged `#83`: its branch ref answers 422
  and its pull ref still resolves, `identical` to the sha it records. Where `gh` cannot answer, the
  gate prints the three clauses it did not check and exits 0 (`D683`); the offline clauses — the
  ref's shape, and `source` naming the sha the pin records — always run, because neither needs a
  network and both are what a hand-edit produces.

  **What the pull-ref pin gives up, and where you will find it instead.** Pinning at `main` used to
  prove the sibling prose had actually **landed**; a pull ref does not, because under `D511` that
  pull request is always still open when the pin is taken. That guarantee was never written
  down — it was a side effect of the follow-up chore, and deleting the chore would have deleted it
  silently, so it is now an explicit clause (`D915`). It does **not** live in this repository's CI,
  where it could never fire: `D511` means the sibling pull request is *necessarily* open on every
  tflw run, so the clause would tolerate `OPEN` every time and never once be asked its question
  (`D916` — `M141`'s shape). It lives in the sibling, in the job that runs on a push to its `main`,
  because that is where the event happens (`D917`). If you are looking for *why the chore went away
  rather than getting automated*, the answer is that the toil was the target and the brief stale
  window was not (`D913`).

  Re-pinning **regenerates `DECISIONS.md` in the same process** (`M162-04`). That is not tidiness:
  the pin carries which sibling file cites each identifier, and the index prints it as each entry's
  `cited from` line, so a re-pin moves lines that contain no identifier at all. CI cannot catch the
  omission — `verify:decisions` runs a reduced tier on a runner because the records are gitignored —
  and the first real re-pin after this repair moved **8 lines**, every one an attribution.

- **`npm run verify:zero-match`** — **the one gate here that takes minutes rather than seconds, and
  the cost is the point.** It runs every test file with `--test-name-pattern` selecting none of its
  tests and asserts a clean exit — 265 process launches. It exists because `node:test` runs the root
  `after()` hook *without awaiting* the root `before()` hook when nothing is selected, so a file with
  an async setup either crashes in its teardown naming an argument it never received, or leaks what
  the setup went on to open and hangs forever. Eleven files did one or the other across two ledger
  rows and four milestones. The cheap version of this gate — walking each `after()` body for a
  teardown call on a binding only `before()` assigns — was measured and rejected: it passes
  `packages/cli/test/ui-page.test.ts`, which has precisely that shape and was hanging anyway. If you
  are adding a test file with a `before()` that opens anything, route it through `stagedSetup` in
  `scripts/test-staging.mjs`, which is also where the mechanism is written down.
  `npm run verify:zero-match:self-test` is its control and takes about fifteen seconds.

- **`npm run verify:ledger`** — **§ it never runs in CI, and that is a decision.** Its corpus,
  `REVIEW_FINDINGS.md`, is gitignored on purpose, so in CI its input is simply absent — and a check
  that skips when its input is missing is green about nothing, which is the exact failure it was
  built to stop (`M131-03`). So the guard runs here, before a milestone is called done, and CI runs
  the *suite that verifies the guard* (fixture ledgers carrying known defects), folded into
  `npm test` above.

## Run the suite with `npm test`, not package by package

**Four of `packages/cli`'s test files — `e2e`, `watch`, `pick` and `lsp` — each shell out to
`npm run build` at the repo root.** Not a workspace build: the whole seven-workspace one, the docs
site included. They have to, because what they assert is a property of the shipped
`packages/cli/dist/cli.cjs`, and building it is how it comes to exist.

The only thing stopping those four from doing it *simultaneously* is `--test-concurrency=1` in that
package's `test` script. It is load-bearing and it does not look it, so:

- **Do not drop it** when narrowing an invocation. Filtering the file list is fine —
  `npm run test -w tflw -- --test-name-pattern=...` keeps the script's own flags. Retyping the
  `node --import tsx --test` line by hand does not.
- **Do not run the workspace suites concurrently.** `npm test` and `npm run test --workspaces` are
  both sequential on purpose.

**What it looks like when this goes wrong**, because it has: concurrent root builds race on the
docs site's build cache and each other's `dist/`. When the site was VitePress you got
`ERR_MODULE_NOT_FOUND` on `.vitepress/.temp/guide_*.md.js`; whatever the generator, the expensive
part is the same — `@tflw/runtime` and `@tflw/lsp-server`
start failing with deep-equal diffs and reads of `undefined`, because they are importing a `dist/`
that is being rewritten underneath them. Those read exactly like product defects and are not.

Measured on 2026-08-22 at `03f6793`: a hand-rolled per-package run reported **307 failures** across
`tflw`, `@tflw/runtime` and `@tflw/lsp-server`. Those same three suites, re-run on the same machine
and the same Node through their own `npm run test -w <pkg>` scripts, reported **1582 tests and zero
failures** — and the full `npm test` reported **3574 and zero**. Nothing was fixed in between.

**The headcount is the tell, and it is cheap to read.** `scripts/verify-test-counts.mjs` knows how
many tests each suite contains, so a run that skipped or aborted one cannot hide it. That run
claimed 191 CLI tests against an expected 196, and never reached `@tflw/docs-site` (48) or the root
`scripts/` suite (162) at all. Before diagnosing a failure you did not expect, reproduce it under
`npm test` — a suite that never reported is not a suite that passed.

### A `@tflw/lang` edit is not visible to `@tflw/runtime` until you rebuild

`packages/lang/package.json` publishes `./dist/index.js`, and `node_modules/@tflw/lang` is a
workspace symlink at the *package* root. So `import { validateConfig } from '@tflw/lang'` inside
`packages/runtime/test/**` — 61 import sites — resolves to `packages/lang/dist/index.js`, the
**previous build**. `packages/lang`'s own tests import `../src/index.js` and are unaffected, which
is what makes this hard to notice: the suite that would have caught it is the one that does not read
the bundle.

The failure mode is the expensive one. Those runtime tests do not go stale, they go **green** — they
pass or fail against code you did not write, and say nothing either way.

**So run `npm run build` before `npm test`, or at least `npm run build -w @tflw/lang` after touching
`packages/lang/src/**`.** The root `npm test` refuses to start when the bundle is older than any
source under it (`scripts/verify-lang-build.mjs`, `M172d`/`D886`), naming the command and the files.

**This repository accepts that a runtime test does not observe lang source, and gates the
consequence instead** (`D886`). The two alternatives were both declined and the reasons are worth
knowing, because they look cheaper than they are. A `pretest` build in `packages/runtime` puts a
`tsc` in front of every run of a suite that lang usually does not touch, and is pure waste in CI,
which already builds before it tests. Pointing the runtime tests at `../../lang/src/index.js` costs
nothing and is worse: they would then exercise something CI does not ship, so an `exports`-map
mistake or a build-only failure goes invisible in exactly the suite that would have caught it — one
silent green traded for another.

**If the guard ever becomes noise you learn to ignore, the answer is the `pretest` build, not a
looser guard.** Recorded so it is not re-derived.

**It also fires after a rebase, a branch switch or a stash pop, and that is not a false positive.**
Git rewrites the working-tree files it changes, so their mtimes become *now* even when the content
you end up with is identical — and `dist/` is gitignored, so it does not move with them. The bundle
really was built from a different tree. Rebuild; do not reach for `touch`.

## A new construct owes, in order

A construct — a statement, a declaration, a subject, a matcher, a directive — is not shipped when it
parses. It owes five things, in this order (`D1376`), and the first three are this repository's:

1. **A lang golden, a checker case and a printer-corpus line** — it parses, it is refused where it
   is wrong, and it prints back to what was written.
2. **A runtime known-answer** — it does what `SPEC.md` says against a fixture that states the answer.
3. **One use in `examples/storefront`** — an adopter's first sight of it runs.
4. **One journey in the sibling's `tests/`** — a real test against its stack that would fail if the
   construct did nothing. The sibling's `verify:journeys` holds the roster, so a construct with no
   journey is red there, not merely missing.
5. **Only if step 4 cannot state it: a `.constructs` plant in the sibling** — a known answer no
   journey can reach (a timing, a mutation's `stale`, a refusal the language forbids you to write).

The order is the point: each step is cheaper to fix than the one after it, and a construct that
reaches the sibling without its known-answer fails there for a reason that is this repository's to
find. Steps 4 and 5 are written out in full in
[`testFlow-tests/CONTRIBUTING.md`](https://github.com/deepak-tuteja/tflw-tests/blob/main/CONTRIBUTING.md),
under the same heading.

## The cross-repo pair

**A tflw milestone that assigns a `TF0xx` code is not done until its companion PR in
[testFlow-tests](../testFlow-tests) has merged too.** That repo's CI re-packs tflw from its live
`main` — unpinned on purpose, since pinning would kill the dogfooding exactly when it matters — so
a new code with no fixture there turns *its* `main` red. The two PRs are one unit of work and merge
back-to-back, tflw first.

The command that catches this in seconds, before either PR exists, lives with the repo where it
fails: **[`testFlow-tests/CONTRIBUTING.md`](../testFlow-tests/CONTRIBUTING.md)**. It is documented
there and deliberately not copied here — two homes for one command become one correct home and one
stale one, which is the failure mode this whole document was written to end.

## Writing a docs page

> **Not guarded, deliberately** — it is authoring advice, not a gate. What *is* guarded is the
> result: `npm test -w @tflw/docs-site` and `npm run test:links -w @tflw/docs-site` fail on every
> mistake below, which is why these are traps rather than rules.

- **Read a heading id out of the built HTML. Never derive it from the heading text.** The site's
  slugifier (VitePress's, kept on Starlight by `src/lib/slug.mjs` so no published anchor moved) is
  not the one you would write: it **keeps `—`** and **drops `…`**, so
  `## Scaling across processes — \`--workers N\`` becomes `#scaling-across-processes-—-workers-n`,
  and `## \`csrf from … send as header\` — a token that travels with the credential` drops the
  ellipsis and keeps the dash. Deriving one by eye failed **four times across `M149c`–`M149e`**,
  every time in the same confident direction. `npm run build -w @tflw/docs-site` then
  `grep -o 'id="[^"]*"' packages/docs-site/dist/guide/<page>.html` answers it in one command.
- **A shipped construct needs a page, and it is matched on its syntax, not its name.**
  `verify-docs.mjs` takes the set difference between `specConstructs()` — one manifest, all 178
  constructs, less the 66 diagnostics `diagnosticsCoverage.test.ts` already holds (`D790`/`D791`) —
  and every code string on the site, and fails on a construct that appears nowhere (`M149f`/`D659`).
  What counts as a mention is the construct's own `syntax` cell, so `close tab` is coverage of
  `close` and `close()` is not (`D792`); write the construct the way the manifest spells it. The
  config keys carry no syntax cell, so they match on `slot` + `id` and **only inside a `tflw-config`
  fence** (`D837`) — eight of the sixteen are words the step dialect also uses. If something is
  deliberately undocumented, say so in `DECLARED_UNDOCUMENTED` with the reason; if it is legitimately
  future, that is `DECLARED_ROADMAP` and a different guard.
- **One citation classifier, and it lives in `scripts/citation-rules.mjs`.** The private notation
  (`M158`, `D105`, `P#75`, `A3-05`) does not belong on a page a tflw user reads (`D673`), and the
  rule that spots it is imported by the docs-site guard rather than duplicated there (`D794`/`D795`).
  Widening a shape-based rule to `/i` is a red test, not a preference: GitHub lowercases its heading
  anchors, so case is the only thing separating `SPEC.md#45-retries-d105-` from a citation.
- **A `tflw-config fragment` is completed with a fixture env, so it has to nest.** `authorized
  target` at the top level of a fragment is `TF022` — put it under `defaults` (or an `env`), the way
  a real config carries it.
- **Fence tags are a taxonomy, not decoration.** An untagged or unknown fence fails the run rather
  than being skipped (`DT-01`). `tflw` is a whole file, `tflw fragment` is steps to wrap in a test,
  and `binds=a,b` declares the variables a fragment interpolates but never captures.

## Before parking a claim on "this needs a real editor"

> **This section is not guarded either**, and it is deliberately outside the gate region above.

The editor surfaces are far more reachable from a shell than they look, and assuming otherwise has
now cost two findings that sat parked for milestones before anybody checked. `B5-06` — an unsaved
buffer silently getting no language support at all — carried that excuse for four milestones and
then reproduced *in seconds* in a test file written for exactly this purpose. It happened again at
`M106-01`, where three of the four shapes the claim named answered over stdio.

Two ways in, neither of which needs a display:

- **In-process.** `packages/lsp-server/test/protocol.test.ts` drives `startServer()` over the real
  wire protocol — initialize, open a document, read the `publishDiagnostics` it pushes back, ask for
  hover, semantic tokens or a rename. This is where a diagnostic's *position* and a server's
  *behaviour* are settled.
- **The shipped binary.** `node packages/cli/dist/cli.cjs lsp` speaks the same protocol on stdio, so
  a handful of `Content-Length`-framed messages from a script answers the same questions against the
  artifact a user actually installs. Worth using when the question is whether the CLI and the LSP
  agree — they have disagreed.

What genuinely needs a running Extension Host is **client-side wiring and presentation**: activation
events, language-id association, whether a colour is the one you meant. That set is smaller than it
first looks, and `packages/vscode/test/MANUAL.md` is the checklist for what is left of it — no
automated test in this repo has ever started a real Extension Host (`M136b-02`).

So the question is not *"is this an editor thing?"* but **"which half of this is protocol and which
is presentation?"** Park the presentation half if you must; the protocol half is measurable today,
and a claim parked whole is a claim nobody measured.

## Running from a clone

Using `tflw` from a checkout without publishing to npm, or embedding it in another local project
without a registry: see
[Getting started](https://deepak-tuteja.github.io/tflw/getting-started#using-tflw-from-a-checkout-no-npm-registry-needed).
