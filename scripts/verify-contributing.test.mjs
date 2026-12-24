// M138a (`M136a-02`) — the gate set, held to the workflows that actually decide a merge.
//
// THE ROW said the gate set a contributor must run before pushing is written down nowhere, and
// that this repo has no `CONTRIBUTING.md`. Both halves are wrong in a way that matters. The file is
// absent, but the *artifact* is not: `README.md` has carried a section titled "Contributing
// (working in this monorepo)" listing three commands for as long as the row has been open. The
// problem was never absence. It was **five incomplete copies, none of them checked** —
// `README.md` here, `README.md` in the sibling repo (twice), the row itself, and the plan written
// to close the row.
//
// AND THE COPIES KEPT MISSING DIFFERENT GATES. `M136a-02`'s own list omits `test:links`. The
// milestone seed written five days later to fix the row omits `verify:external-targets`, which had
// arrived in the sibling repo's CI in the meantime. Three consecutive artifacts about the
// missing-gate problem, each missing a gate, each authored by someone reading a source carefully
// and looking for exactly this. That sequence is the argument: prose cannot hold this set, so the
// set is held here and the prose is held to it.
//
// DIRECTION OF AUTHORITY, which is the decision this file encodes (`D452`). `ci.yml` is not a
// description of the gate set — it is the thing that decides whether a merge is allowed. So the
// workflows are authoritative and `CONTRIBUTING.md` is the prose checked against them. That is the
// opposite direction from `M139`'s `plants.mjs` ↔ `VULNS.md` pair, and for a concrete reason: there,
// no machine-readable ledger existed, so one had to be authored and made the source. Here the source
// already exists and already executes.
//
// WHAT IT ACTUALLY ASSERTS, in the order it matters:
//
//   1. Every `run:` step in every workflow is classified below as `gate` / `setup` / `ci-only`,
//      with a written reason. **A step matching no entry fails.** This is the property that would
//      have caught `test:links` and `verify:external-targets`: a new CI step cannot arrive without
//      somebody deciding, in writing, whether a contributor has to run it.
//   2. Every entry still matches a live step, so a deleted step cannot leave a fossil behind.
//   3. Every `gate` carries the command a contributor runs **locally**, which is not always the CI
//      form (the mutation sweep is sharded in CI and positional locally), and `CONTRIBUTING.md`
//      must contain that string **exactly** — not a keyword, the literal command, `xvfb-run -a`
//      prefix included.
//   4. And the reverse: `CONTRIBUTING.md` cannot present a command as a gate that is not in this
//      table.
//
// WHAT IT DELIBERATELY DOES NOT CHECK (`D503`). A gate conditional in YAML — `Coverage` runs only
// on the Node 22 leg — is required to carry a footnote *marker* in `CONTRIBUTING.md`; the
// footnote's prose is not read. Checking sentences for "Node 22" is keyword-guessing, the exact
// failure `verify-coverage-comment.test.mjs` was rewritten to avoid ("a substring ban cannot
// distinguish a claim from a citation"). The same limit is why `CONTRIBUTING.md` labels its
// untestable orientation sections as unguarded: they have no CI counterpart to be compared
// against, so nothing here can hold them honest.
//
// SCOPE, and it is wider than the plan measured. `PLAN_M138_CONTRIBUTING.md` classified `ci.yml`.
// This walks **every** workflow in `.github/workflows/`, because scoping a completeness check to one
// filename leaves a hole of precisely the shape the milestone is about — a gate could arrive in
// `docs.yml` and nothing would ask about it. The extra rows cost six lines and close that.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { load as loadYaml } from 'js-yaml';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const WORKFLOW_DIR = join(ROOT, '.github', 'workflows');

/**
 * Every `run:` command in every workflow, and what a contributor is supposed to do about it.
 *
 *   `gate`    — a contributor runs this before pushing. Carries `local`: the exact command they
 *               type, which may differ from the CI form.
 *   `setup`   — makes a gate runnable. Not a gate itself; a clone does it once, or per environment.
 *   `ci-only` — has no local form at all (log annotations, artifact reassembly across matrix legs).
 *
 * Keyed by `(workflow, job, cmd)` because **class is a property of the step, not of the command**:
 * `npm run build` is a gate in `ci.yml`'s `test` job and setup in its `mutations` job, where it
 * exists only so the sweep has a bundle to mutate.
 *
 * Adding an entry is a deliberate act with a written `why`. That is the whole mechanism.
 */
const CLASSIFIED = [
  // --- ci.yml, job `test` (matrix Node 22/24) ---------------------------------------------------
  { wf: 'ci.yml', job: 'test', cmd: 'npm ci', class: 'setup', why: 'dependency install' },
  // --- ci.yml, job `windows` (`M243` `A`, `D1333`) ----------------------------------------------
  { wf: 'ci.yml', job: 'windows', cmd: 'npm ci', class: 'setup', why: 'dependency install, on the Windows runner' },
  { wf: 'ci.yml', job: 'windows', cmd: 'npx playwright install chromium firefox', class: 'setup', why: 'the two engines the suite launches, on the Windows runner' },
  { wf: 'ci.yml', job: 'windows', cmd: 'npm run build', class: 'ci-only', why: 'the same command the `test` job gates on Linux, run again on `windows-latest` — no contributor\'s machine here runs Windows, and the Linux form is already a gate above, so there is nothing further to run before pushing; a red here is a platform fact, filed as `M243-nn`' },
  { wf: 'ci.yml', job: 'windows', cmd: 'npm run typecheck', class: 'ci-only', why: 'the same command the `test` job gates on Linux, run again on `windows-latest` — no contributor\'s machine here runs Windows, and the Linux form is already a gate above, so there is nothing further to run before pushing; a red here is a platform fact, filed as `M243-nn`' },
  { wf: 'ci.yml', job: 'windows', cmd: 'npm test', class: 'ci-only', why: 'the same command the `test` job gates on Linux, run again on `windows-latest` — no contributor\'s machine here runs Windows, and the Linux form is already a gate above, so there is nothing further to run before pushing; a red here is a platform fact, filed as `M243-nn`' },
  { wf: 'ci.yml', job: 'macos', cmd: 'npm ci', class: 'setup', why: 'dependency install, on the macOS runner' },
  { wf: 'ci.yml', job: 'macos', cmd: 'npx playwright install chromium firefox', class: 'setup', why: 'the two engines the suite launches, on the macOS runner' },
  { wf: 'ci.yml', job: 'macos', cmd: 'npm run build', class: 'ci-only', why: 'the same command the `test` job gates on Linux, run again on `macos-latest` — contributors are not asked to run tests on a Mac (`D1390`), and the Linux form is already a gate above, so there is nothing further to run before pushing; a red here is a platform fact, filed as `M252-nn`' },
  { wf: 'ci.yml', job: 'macos', cmd: 'npm run typecheck', class: 'ci-only', why: 'the same command the `test` job gates on Linux, run again on `macos-latest` — contributors are not asked to run tests on a Mac (`D1390`), and the Linux form is already a gate above, so there is nothing further to run before pushing; a red here is a platform fact, filed as `M252-nn`' },
  { wf: 'ci.yml', job: 'macos', cmd: 'npm test', class: 'ci-only', why: 'the same command the `test` job gates on Linux, run again on `macos-latest` — contributors are not asked to run tests on a Mac (`D1390`), and the Linux form is already a gate above, so there is nothing further to run before pushing; a red here is a platform fact, filed as `M252-nn`' },
  { wf: 'ci.yml', job: 'action-dry-run', cmd: 'npm ci', class: 'setup', why: 'dependency install, so the CLI can be built and packed' },
  { wf: 'ci.yml', job: 'action-dry-run', cmd: 'npm run build', class: 'setup', why: 'the bundle `npm pack` below packs; the build gate itself is the `test` job\'s' },
  { wf: 'ci.yml', job: 'action-dry-run', cmd: 'npm pack -w tflw --pack-destination "$RUNNER_TEMP"', class: 'ci-only', why: 'the Action\'s dry run (`M252` `C`, `D1378`) — the CLI as npm would ship it, installed by the Action in place of `tflw@<version>` because nothing is on npm before 1.0 day' },
  { wf: 'ci.yml', job: 'action-dry-run', cmd: 'echo "TFLW_TGZ=$(ls "$RUNNER_TEMP"/tflw-*.tgz)" >> "$GITHUB_ENV"', class: 'ci-only', why: 'the Action\'s dry run (`M252` `C`, `D1378`) — names the packed tarball for the Action\'s `package` input without pinning a version into the workflow' },
  { wf: 'ci.yml', job: 'action-dry-run', cmd: 'cp -R examples/storefront "$RUNNER_TEMP/storefront"', class: 'ci-only', why: 'the Action\'s dry run (`M252` `C`, `D1378`) — the storefront outside the tree, so the Action\'s `npm i` installs into a project and not into this workspace' },
  { wf: 'ci.yml', job: 'action-dry-run', cmd: 'node "$RUNNER_TEMP/storefront/server.mjs" &', class: 'ci-only', why: 'the Action\'s dry run (`M252` `C`, `D1378`) — the storefront the suite runs against, for the rest of the job' },
  { wf: 'ci.yml', job: 'action-dry-run', cmd: 'test "${{ steps.tflw.outputs.exit-code }}" = 0 && test -f "$RUNNER_TEMP/storefront/report/junit.xml"', class: 'ci-only', why: 'the Action\'s dry run (`M252` `C`, `D1378`) — the Action reported tflw\'s own exit code and left the report the annotator reads; a contributor tries the Action by pushing' },
  // --- ci.yml, job `supply-chain` (`M239` `E`, `D1320`; `M268`, `D1447`, `D1450`; `M269`) ---
  { wf: 'ci.yml', job: 'supply-chain', cmd: 'npm ci', class: 'setup', why: 'dependency install, again, because this job runs on its own runner' },
  { wf: 'ci.yml', job: 'supply-chain', cmd: 'npm audit --audit-level=high', class: 'gate', local: 'npm audit --audit-level=high', why: '`M269` (`D1447`). The whole workspace, dev dependencies included, at high: the bundle gate below holds the shipped code to moderate, and this holds the tree a contributor installs. Landed with the docs site\'s move off VitePress, before which it was red by known cause (vite 5, no fix in VitePress 1.x). Reads the lockfile against the registry; no install needed. Seconds' },
  { wf: 'ci.yml', job: 'supply-chain', cmd: 'npm run verify:release', class: 'gate', local: 'npm run verify:release', why: '`M274` (`D1478`, `D1476`). The packages, the changelog, the Action and every install link name one version, and no documented CI step can download a package called `tflw` from npm. No other gate opens a release link, so a page a bump missed would send a reader to a 404' },
  { wf: 'ci.yml', job: 'supply-chain', cmd: 'npm run verify:release:self-test', class: 'gate', local: 'npm run verify:release:self-test', why: '`D922`. Offline controls: a workspace, a changelog, a tag and each half of a link left behind, an undated release and a CI step that would download' },
  { wf: 'ci.yml', job: 'supply-chain', cmd: 'npm run verify:overrides', class: 'gate', local: 'npm run verify:overrides', why: '`M271` (`D1457`). An override gives a package a version its author never asked for, so each is explained, development-only and still needed; it fails when the parent accepts the version by itself. Reads the lockfile only, so no upstream release can turn an unrelated change red' },
  { wf: 'ci.yml', job: 'supply-chain', cmd: 'npm run verify:overrides:self-test', class: 'gate', local: 'npm run verify:overrides:self-test', why: '`D922`. Twelve offline controls: an unexplained, stale, global, shipped or unneeded override each fails, and a range the gate cannot read is an error. Milliseconds' },
  { wf: 'ci.yml', job: 'supply-chain', cmd: 'npm run build', class: 'setup', why: 'the bundles, whose metafiles are the shipped-package list the two gates below read; the build gate itself is the `test` job\'s' },
  { wf: 'ci.yml', job: 'supply-chain', cmd: 'npm run verify:bundle-advisories', class: 'gate', local: 'npm run verify:bundle-advisories', why: '`M268` `C` (`D1447`). No moderate-or-worse advisory in any third-party package esbuild inlined into the tarball or the `.vsix`, read off the bundles\' own metafiles and put to the registry\'s bulk advisory endpoint. It replaces `npm audit --omit=dev`, which audited a tree no install carries — the CLI declares no `dependencies` — and was green while `fast-uri` 3.1.7 shipped inside `dist/cli.cjs`. Needs the build and the network; fails rather than skips when either is missing. Seconds' },
  { wf: 'ci.yml', job: 'supply-chain', cmd: 'npm run verify:bundle-advisories:self-test', class: 'gate', local: 'npm run verify:bundle-advisories:self-test', why: '`D922`. Ten offline controls — a moderate fails naming the package and the bundle, a low passes, an empty list and an artifact with no third-party package fail as measuring nothing, a 503, a thrown fetch, an answer about an unasked package and an unknown severity each fail rather than read as clean — and one live one: the real endpoint must report `fast-uri` 3.1.7 at moderate and 3.1.8 clean, so a change in what the endpoint means reddens here. Seconds' },
  { wf: 'ci.yml', job: 'supply-chain', cmd: 'npm run verify:sbom', class: 'gate', local: 'npm run verify:sbom', why: '`M268` `C2` (`D1450`). Writes `sbom.cdx.json` — CycloneDX 1.6, one component per inlined package with the bundle that carries it, plus the tarball\'s peers — from the same list the advisory gate reads, then reads the FILE back and holds it equal to the metafiles. It replaces `npm sbom --omit=dev`, which listed the workspace tree and left out every package a user runs. Needs the build; no network. Milliseconds' },
  { wf: 'ci.yml', job: 'supply-chain', cmd: 'npm run verify:sbom:self-test', class: 'gate', local: 'npm run verify:sbom:self-test', why: '`D922`. Seven offline controls: a package dropped from the document, a component in no bundle, a component naming the wrong bundle, a rewritten peer range and an empty list each fail; the document written from the list passes; a scoped name is percent-encoded in its purl. Milliseconds' },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: "npx playwright install chromium firefox ${{ matrix.node-version == 24 && 'webkit' || '' }}",
    class: 'setup',
    why: 'playwright has no postinstall download hook; the browser-arc suites launch real Chromium/Firefox, and one `e2e.test.ts` test launches WebKit on the Node 24 Linux job (`M252` `B`, gated on `TFLW_E2E_WEBKIT` and skipped by name without it — a contributor need not install WebKit). Once per clone locally, not per run. No `--with-deps` since `M143a` — CONTRIBUTING keeps it because a fresh developer machine may genuinely lack the libraries, and pays the apt cost once rather than fourteen times per run',
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'sudo apt-get update -q && sudo apt-get install -y -q --no-install-recommends libgtk-4-1 libgraphene-1.0-0 libevent-2.1-7t64 libavif16 libflite1 libgles2 libgstreamer-plugins-base1.0-0 libgstreamer-gl1.0-0 libgstreamer-plugins-bad1.0-0 libharfbuzz-icu0 libhyphen0 libmanette-0.2-0 libopus0 libsecret-1-0 libwayland-server0 libsoup-3.0-0 gstreamer1.0-libav libx264-165',
    class: 'ci-only',
    why: 'the libraries WebKit needs and `ubuntu-latest` lacks, named package by package (`M252-03`) — not the closure `M143a` measured. Node 24 only, bounded at 10 minutes. A contributor who wants the WebKit test runs `npx playwright install-deps webkit` once, on their own machine',
  },
  { wf: 'ci.yml', job: 'test', cmd: 'npm run build', class: 'gate', local: 'npm run build', why: 'every workspace compiles, and produces the same bundle `npm publish` would ship' },
  { wf: 'ci.yml', job: 'test', cmd: 'npm run typecheck', class: 'gate', local: 'npm run typecheck', why: 'types across all seven workspaces' },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'xvfb-run -a npm test',
    class: 'gate',
    local: 'xvfb-run -a npm test',
    why: 'the whole suite plus the headcount: `npm test` is `verify-test-counts.mjs`, which chains `test:raw` (seven workspaces) and `test:scripts` and then asserts each ran the number of tests it contains. `xvfb-run -a` is not optional — the watch/pick suites launch real headed browsers and HANG without a display rather than failing',
  },
  { wf: 'ci.yml', job: 'test', cmd: 'npm run verify:observability', class: 'gate', local: 'npm run verify:observability', why: 'a test naming a `TF0xx` its harness cannot emit is a passing test of nothing. Static, seconds' },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:corpora',
    class: 'gate',
    local: 'npm run verify:corpora',
    why: "`M171a`/`D874` — every guard's declared corpus, checked by planting a violation inside it. Same shape as `verify:decisions` above and for the same reason: the plants are synthetic and run identically in both places, while corpus *resolution* needs the gitignored records, so a runner checks half and says so. The contributor's run is the only one that can catch a declared corpus that has quietly gone empty. Static, seconds",
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:fmt-roundtrip -- --check',
    class: 'gate',
    local: 'npm run verify:fmt-roundtrip -- --check',
    why: "`M191`/`D997` — the formatter's own gate over this repository's `.tflw` files, found by walking the filesystem from the declared roots with dot-entries excluded (`M215-01`, `D1275`: it said *tracked* and never was, and the symmetric repair cannot be taken — `scripts/exec.mjs` rsyncs this tree to the box without `.git/` and this gate runs there, so a corpus declared over the tracked set has to be skipped by name rather than resolved to zero; the dot-entry exclusion is also what makes the `.scratch.tflw` the served page writes on purpose a non-event): `format()` yields the same tokens in the same order with trivia excluded, every comment kept, and is idempotent; under `--check` the files are already formatted too, so the formatter's own corpus can never fail the check it asks of the sibling's. A `.checkonly/` fixture that is broken on purpose is refused by design and listed, not counted. Needs `packages/lang/dist` — the `build` step — and no network. Milliseconds",
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:check-coverage',
    class: 'gate',
    local: 'npm run verify:check-coverage',
    why: "`M172e`/`M155-02` — the only gate here whose subject is the OTHER repository's build. A check-phase `TF0xx` code assigned here is a breaking change for `testFlow-tests`' `main` with no additive path, and until this existed nothing on this side read that rule: the author of the breaking commit was never the one who saw the red. It compares this build's manifest against `sibling-citations.json`'s pinned `checkFixtures`, so it needs `packages/lang/dist` — the `build` step — and no network. Static, seconds",
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:sibling-pin -- --require-network',
    class: 'gate',
    local: 'npm run verify:sibling-pin',
    why: "`M179b`/`D920`. It was in ABSENT_FROM_CI for its whole life, on a reason that was wrong: the docblock said it "
      + "needed \"the network and a credential\" and cited `verify-provenance.mjs` declining the same check on a depth-1 "
      + "clone. Those are two different blockers. `verify-provenance.mjs` declines because a depth-1 clone lacks the objects "
      + "it must walk — a git problem, still correct for it; this gate touches no git, only `gh api`, and both repositories "
      + "are public, so a runner can already do every read. The cost of the wrong sentence is measured: `M176-06`, five dead "
      + "pins in two days with the only instrument that could see them unreachable from CI. The local form omits "
      + "`--require-network` deliberately — on a developer machine `gh` may genuinely be absent and the `D683` skip is the "
      + "honest answer; in CI a silent skip would be a green gate that never runs (`D921`), so the flag turns \"did not run\" "
      + "into a failure. Static, four API calls, seconds",
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:sibling-pin:self-test',
    class: 'gate',
    local: 'npm run verify:sibling-pin:self-test',
    why: "`M172e`/`D922`. The gate above had no controls at all for its whole life, and that is exactly how it reached CI with a "
      + "reachability probe asking `gh api user`: green on a developer machine, red on the runner, in the same commit. "
      + "`GITHUB_TOKEN` is a GitHub App installation token with no user behind it, so `/user` refuses it — while every read the "
      + "gate actually makes is public. Measured unauthenticated: the three clause reads answer **200** and `/user` answers "
      + "**401**, so the probe was gating a public capability on an authenticated one. Four controls, no network: the pull-ref "
      + "shape in both directions, and that the probe reads the sibling repository rather than the caller's identity. Restoring "
      + "the `/user` probe reddens two of the four",
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:own-identifiers',
    class: 'gate',
    local: 'npm run verify:own-identifiers',
    why: "`M186d`/`D959`. `verify:decisions` enforces the PROSE half of `D858` — every cited identifier has an entry. This "
      + "enforces the shape of the answer to the other half: an identifier cited only in tracked code resolves in the records "
      + "and is deliberately not published, so `scripts/own-identifiers.json` is what lets a reader of a public file tell a "
      + "live decision from a typo. Its entire safety property is that it carries names and nothing lifted from a record, and "
      + "that is a property which degrades by good intentions — one clause of helpful context per entry, then a title, then a "
      + "first paragraph, and at no point does anybody decide to publish the records. Both sides are tracked so this is a full "
      + "check here rather than a half one; the currency half needs the gitignored records and stays local (`D859`), which the "
      + "gate prints instead of passing over. Static, milliseconds",
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:own-identifiers:self-test',
    class: 'gate',
    local: 'npm run verify:own-identifiers:self-test',
    why: "The controls for the gate above, for `D922`'s reason exactly — a gate whose failure modes nothing demonstrates is a "
      + "gate nobody has seen work. Eleven, no network and no records. The two load-bearing ones fail on an identifier carrying "
      + "one clause of context and on a declaration reason edited by a single character; the second is what keeps the free-text "
      + "exemption checkable, since `unresolvable`'s reasons are allowed only because they are generated from tracked source. "
      + "A twelfth was written and DELETED rather than shipped: an order assertion whose expression ended `|| true` and "
      + "therefore could not fail, in the gate whose subject is checks that do not check. Static, milliseconds",
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:settled-reads',
    class: 'gate',
    local: 'npm run verify:settled-reads',
    why: "`M235` `C3`. The two page gates drive a live, re-rendering React page and read it with `node:assert`, and neither "
      + "half retries — so every one-shot read is a single sample of a frame that may already be gone. Twelve tests have gone "
      + "red that way: eight found by CI over one week, three by a 56-run sweep, and a twelfth by an unrelated close-out at a "
      + "site the sweep never reddened, which is the argument for a classifier rather than more sweeping — a sampler finds what "
      + "it happens to catch. A RATCHET and not a clean-tree gate, measured rather than conceded: 121 of 961 reads follow a "
      + "`waitFor` on exactly their own subject, so demanding a clean tree would have been red on the day it landed and "
      + "switched off by the end of the week. An equality rather than a ceiling (`M201`), so a repair arrives with the number "
      + "it changed and the baseline's diff stays the record of what was fixed. Static, milliseconds",
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:settled-reads:oracle',
    class: 'gate',
    local: 'npm run verify:settled-reads:oracle',
    why: "The census of twelve, run against the classifier above — `D922` again. It is sharp on the five whose failing shape "
      + "the census recorded, and lands on the exact diagnosed read in all five; the other seven were recorded as \"read after "
      + "wait\" or \"a hang, not a wrong read\", which names no shape, so they are listed as carrying no shape claim rather than "
      + "quietly given the weak test and counted as passes. Two negative controls sit beside it because the census alone cannot "
      + "fail a classifier that flags everything. Static, milliseconds",
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:zero-match',
    class: 'gate',
    local: 'npm run verify:zero-match',
    why: "`M237` `A2` — every test file, run with `--test-name-pattern` selecting none of its tests, must exit cleanly. "
      + "`node:test` runs the root `after()` WITHOUT awaiting the root `before()` when nothing is selected (measured, Node "
      + "v22.22.0 and v26.7.0), so a file with an async setup either crashes in its teardown naming an argument or leaks what "
      + "the setup went on to open and never exits. Eleven of 265 files did one or the other. It is a RUN and not a "
      + "source-shape walk on purpose: a walk of each `after()` body for an unguarded binding PASSES `ui-page.test.ts`, "
      + "which had exactly that shape and was hanging anyway. Every invocation is the workspace's own `test` script narrowed "
      + "to one file, never retyped — the census that opened the round retyped one and reported a twelfth defective file that "
      + "is clean under its own command. Needs a display for the browser suites' setups and `packages/*/dist` — the `build` "
      + "step. Minutes, not seconds: it is 265 process launches",
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:zero-match:self-test',
    class: 'gate',
    local: 'npm run verify:zero-match:self-test',
    why: "`D922`. Three throwaway files in a temp package: the crash half alone (a setup that opens nothing, so the file "
      + "EXITS `rc=1` with `hookFailed` — `pack.test.ts`'s shape), the leak half (never exits), and a repaired twin routed "
      + "through `stagedSetup`. The gate must call the first two red and the third green, and it additionally asserts the "
      + "crash control was caught AS a `hookFailed`, because that string is the only thing separating the two failure shapes "
      + "— and it exists only in node's TAP reporter, which node selects by TTY and by version. That is not hypothetical: the "
      + "classifier read `spec` output and saw nothing on a Mac at Node v26.7.0 while passing on the box at v22.22.0, and "
      + "this control is what said so. Static, ~15 s",
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:no-internal-refs',
    class: 'gate',
    local: 'npm run verify:no-internal-refs',
    why: "`M240` `D`/`D1313`/`D1314`. The review counted 22 runtime strings and a page's worth of text pointing a reader at "
      + "`SPEC §9.8`, `(D285)` or `M146a` — identifiers into plans and a ledger that are gitignored on a public repository, so "
      + "every one was a pointer to a document the reader cannot open. The rule: say why, or end in a docs-site URL, and every "
      + "such URL must name a page the site has. By AST over `packages/runtime/src` and `packages/ui/src`, so a comment is free "
      + "and a template literal is not; the page's vocabulary (`behind`, `construct`, `lens`) is judged in the UI only, where it "
      + "is jargon — in the runtime *behind a load balancer* is English. Static, under a second",
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:no-internal-refs:self-test',
    class: 'gate',
    local: 'npm run verify:no-internal-refs:self-test',
    why: "`D922`. One temp tree with four defects the gate must name — a `(D1)` in a runtime string, a docs link to a page the "
      + "site does not have, `behind` and `SPEC §3.3` on the page — and four look-alikes it must leave alone: an import path, "
      + "an attribute name, a comment, and *behind a load balancer* in the runtime. The look-alikes are the half that keeps the "
      + "gate cheap to obey. Static, milliseconds",
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:settled-reads:self-test',
    class: 'gate',
    local: 'npm run verify:settled-reads:self-test',
    why: "Eight synthetic reads pinned by line, each claiming both what settled it and what it is exposed to. Pinned by line "
      + "and not by subject because one selector is written twice on purpose — once settled, once after the action that spends "
      + "the wait — and the first draft, keyed on the subject, failed against a correct classifier. Ten mutations of the "
      + "classifier: 10/10 convicted here, 8/10 by the oracle, and the two the oracle misses are the ones that matter, because "
      + "a classifier blind to an already-converted read would go on flagging every site it repaired. Static, milliseconds",
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:decisions',
    class: 'gate',
    local: 'npm run verify:decisions',
    note: '※',
    why: 'the citation index (`M152`/`D666`). THE SAME COMMAND does different amounts of work in the two places, which is the interesting part: on a runner it checks conformance and scrub — both sides tracked — and PRINTS that it could not check extraction fidelity, because the records it would compare against are gitignored (`D683`). Locally it runs all three. So the `local` form is identical and the obligation is not: a contributor\'s run is the only one that can catch a block polished upstream and never regenerated',
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:citations',
    class: 'gate',
    local: 'npm run verify:citations',
    why: 'the other half of `D666` (`M152b`/`D691`), and unlike the gate above it does the same work in both places because both sides are tracked. It refuses the spelling that predates the index — `decision 57`, a number with no letter — which is worse than an unresolvable identifier BECAUSE it looks resolvable: 22 numbers publish both a `P#n` and a `D<n>` entry, on unrelated subjects. It shares the `git ls-files` constraint, so it cannot run through `scripts/exec.mjs` either',
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:anchors',
    class: 'gate',
    local: 'npm run verify:anchors',
    why: '`D677` — every `SPEC.md#<fragment>` a tracked file links to resolves to a real heading. It runs identically in both places: unlike `verify:decisions` it reads nothing gitignored, and unlike `test:links` it needs no build, because the anchors are computed from `SPEC.md` itself. A contributor has to run it before pushing for one specific reason — renaming a heading in `SPEC.md` silently breaks every link into it, and GitHub answers a dead fragment with the top of the page rather than a 404',
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run test:links -w @tflw/docs-site',
    class: 'gate',
    local: 'npm run test:links -w @tflw/docs-site',
    why: 'docs anchors, sidebars and the published URLs (`D1441`), read off the built `packages/docs-site/dist`, so it needs `npm run build` first. Separate from `npm test` for that reason — and it is the gate `M136a-02`\'s own list forgot',
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'npm run verify:runbook:self-test',
    class: 'gate',
    local: 'npm run verify:runbook:self-test',
    note: '†',
    why: '`M259` `B` (`D1416`). The walkthrough gate\'s controls, against fixture pages: a flag that no longer exists, an output '
      + 'fence that drifted and an untagged fence must each turn it red at the fence they were built for, and the unchanged '
      + 'fixture must stay green. Packs the built CLI; Node 22 leg only',
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'xvfb-run -a npm run verify:runbook',
    class: 'gate',
    local: 'xvfb-run -a npm run verify:runbook',
    note: '†',
    why: '`M259` `B` (`D1416`). Every `sh runbook` fence in the walkthrough, run in one fresh directory in chapter order against '
      + 'the CLI packed from this tree, each output fence compared after the listed normalisations. Needs the network for '
      + '`playwright` and a display for the browser tests; Node 22 leg only, since the page is the same page on every OS',
  },
  {
    wf: 'ci.yml',
    job: 'test',
    cmd: 'xvfb-run -a npm run coverage',
    class: 'gate',
    local: 'xvfb-run -a npm run coverage',
    note: '†',
    why: 'GATES since `M86` put `check-coverage` in `.c8rc.json`. Conditional in YAML (`if: matrix.node-version == 22`), which is why it carries a footnote marker rather than a checked sentence',
  },

  // --- deps-weekly.yml, job `deprecations` (`M268` `D`, `D1448`) ------------------------------
  { wf: 'deps-weekly.yml', job: 'deprecations', cmd: 'npm run verify:deprecations', class: 'ci-only', why: 'scheduled for Mondays and run by hand, never on a pull request (`D1448`): a deprecation published upstream is not something a contributor\'s change caused, so it is not a pre-push obligation. The command runs locally as written, and the job is where its red is meant to land' },
  { wf: 'deps-weekly.yml', job: 'deprecations', cmd: 'npm run verify:deprecations:self-test', class: 'ci-only', why: 'the controls for the scan above, run beside it on the same schedule (`D922`): a deprecated version, an allowlist entry with no reason or a stale one, a 404, a lookup that throws twice and a locked version the registry lacks each fail; a 503 is retried once; one live lookup against the real registry' },
  { wf: 'deps-weekly.yml', job: 'deprecations', cmd: 'npm audit --audit-level=high', class: 'ci-only', why: 'the audit `ci.yml` runs on a push, run on a schedule too, because in a quiet month nothing pushes (`M271`, `D1461`)' },
  { wf: 'deps-weekly.yml', job: 'deprecations', cmd: 'node scripts/weekly-issue.mjs --self-test', class: 'ci-only', why: 'the controls for the issue step below (`D922`): a first failure opens one issue, the next rewrites it, a green run closes it, a person\'s issue is left alone and a cancelled run does nothing' },
  { wf: 'deps-weekly.yml', job: 'deprecations', cmd: 'node scripts/weekly-issue.mjs ${{ job.status }}', class: 'ci-only', why: '`M271` (`D1461`). Opens, rewrites or closes the one issue that reports this job, so a red Monday reaches somebody. It writes to the repository, so it has no local form' },

  // --- ci.yml, jobs `mutations` and `mutation-controls` — gone at `M194` ---------------------
  // Nothing in ci.yml runs `mutate.mjs` or `verify-shards.mjs` any more, so there is no CI form to
  // classify; since `M195` no rule sweeps the registry anywhere (`npm run sweep` is a tool).

  // --- ci.yml, job `sibling-gates` (`M236` `B`, `M234-05`) ---------------------------------------
  //
  // The whole job exists because four gates whose ground truth is THIS tree were triggered only by
  // commits in the OTHER one — `config:key:baseline` left `main` latently red for five days,
  // observed by nothing. So the point of these steps is **when they run**, not who runs them: they
  // move the signal from the sibling's next unrelated run to this pull request's own CI, which under
  // `D511` (tflw merges first) is exactly when it is worth having.
  //
  // That is why all four are `ci-only` rather than `gate`. A local form genuinely exists — it is
  // what demonstrated this slice's green condition, two checkouts side by side and
  // `TFLW_BIN=<tflw>/packages/cli/dist/cli.cjs npm run verify:construct-coverage --prefix
  // ../testFlow-tests` — but making it a pre-push obligation would charge every contributor four
  // cross-repo commands, a vendored build and an environment variable for an event that happens
  // when somebody adds a construct. The CI run is the mechanism; a pre-push rule would be a second,
  // weaker copy of it.
  { wf: 'ci.yml', job: 'sibling-gates', cmd: 'npm ci', class: 'setup', why: 'dependency install, in the tflw checkout — `prepack` needs it before `refresh-tflw` can pack' },
  {
    wf: 'ci.yml',
    job: 'sibling-gates',
    cmd: 'npm run refresh-tflw',
    class: 'setup',
    why: "packs THIS checkout's CLI into the sibling's vendor directory, which is what makes the vendored build and the tree under test the same commit. A precondition and not a verdict: `verify:construct-coverage` refuses to grade otherwise, deliberately (`M153b-01`)",
  },
  {
    wf: 'ci.yml',
    job: 'sibling-gates',
    cmd: 'npm run verify:construct-coverage',
    class: 'ci-only',
    why: "the sibling's roster against `tflw spec --json` built from the head under review. Carries `TFLW_BIN` because `resolveTflw('released')` refuses any build not packed from `main` — right for the sibling's CI, which grades tflw's default branch, and exactly wrong for a job whose purpose is grading the PR head. Red here means the sibling needs a roster edit, which is correct attribution: tflw is what shipped the construct",
  },
  {
    wf: 'ci.yml',
    job: 'sibling-gates',
    cmd: 'npm run verify:notation-parity',
    class: 'ci-only',
    why: "reads this repository's notation patterns out of `scripts/` AS TEXT and compares them against the sibling's implementation. Needs both trees; adds no contributor obligation for the reason given above the block",
  },
  {
    wf: 'ci.yml',
    job: 'sibling-gates',
    cmd: 'npm run verify:provenance',
    class: 'ci-only',
    why: "the sibling's prose against this repository's published `DECISIONS.md` and this repository's tracked pin of the sibling's citations. Needs both trees; same reasoning",
  },
  {
    wf: 'ci.yml',
    job: 'sibling-gates',
    cmd: 'npm run verify:contributing',
    class: 'ci-only',
    why: "the sibling's gate set against its own CONTRIBUTING.md, which points here for the cross-repo diagnostic-code pair — so this asserts that pointer resolves against the head under review rather than against whatever is on `main`. Needs both trees; same reasoning",
  },

  // --- ci.yml, job `vsix` (`M251` `D`, `D1389`) ------------------------------------------------
  { wf: 'ci.yml', job: 'vsix', cmd: 'npm ci', class: 'setup', why: 'dependency install' },
  { wf: 'ci.yml', job: 'vsix', cmd: 'npm run build', class: 'setup', why: 'the bundle the `.vsix` carries; the build gate itself is the `test` job\'s' },
  { wf: 'ci.yml', job: 'vsix', cmd: 'npm run package -w tflw-vscode -- -o "$RUNNER_TEMP/tflw.vsix"', class: 'ci-only', why: 'the `.vsix` as a workflow artifact on every PR (`D1389`) — never onto a release from here; a contributor packages locally with the same script if they want one' },

  // --- release.yml (`M274` `C`) — run by hand on a tag, on the owner's word ----------------------
  { wf: 'release.yml', job: 'check', cmd: 'test "$GITHUB_REF_TYPE" = tag', class: 'ci-only', why: 'a run started on a branch has nothing to release — a release step, started by hand on a tag and ending at a draft (`D1474`), not a gate' },
  { wf: 'release.yml', job: 'check', cmd: 'node scripts/verify-release.mjs --tag "$TAG"', class: 'ci-only', why: 'the `verify:release` gate, plus what only a tag can be asked: that it names this version and the changelog dates it' },
  { wf: 'release.yml', job: 'check', cmd: 'node scripts/release.mjs ci "$GITHUB_SHA"', class: 'ci-only', why: 'reads `ci.yml`\'s run for the tagged commit (`D1477`); a contributor\'s commit is judged by that run itself' },
  { wf: 'release.yml', job: 'build', cmd: 'npm ci', class: 'setup', why: 'dependency install' },
  { wf: 'release.yml', job: 'build', cmd: 'npm run build', class: 'setup', why: 'the bundles the files are packed from' },
  { wf: 'release.yml', job: 'build', cmd: 'mkdir "$RUNNER_TEMP/release"', class: 'setup', why: 'where the files are gathered' },
  { wf: 'release.yml', job: 'build', cmd: 'npm pack -w tflw --pack-destination "$RUNNER_TEMP/release"', class: 'ci-only', why: 'the CLI\'s file — a release step, started by hand on a tag and ending at a draft (`D1474`), not a gate' },
  { wf: 'release.yml', job: 'build', cmd: 'npm run package -w tflw-vscode -- -o "$RUNNER_TEMP/release/tflw-vscode-${TAG#v}.vsix"', class: 'ci-only', why: 'the extension\'s file — a release step, started by hand on a tag and ending at a draft (`D1474`), not a gate' },
  { wf: 'release.yml', job: 'build', cmd: 'node scripts/bundle-sbom.mjs --out "$RUNNER_TEMP/release/sbom.cdx.json"', class: 'ci-only', why: 'the list of what is inside, by the script `verify:sbom` gates — a release step, started by hand on a tag and ending at a draft (`D1474`), not a gate' },
  { wf: 'release.yml', job: 'build', cmd: 'node scripts/release.mjs sums "$RUNNER_TEMP/release"', class: 'ci-only', why: 'the checksum file — a release step, started by hand on a tag and ending at a draft (`D1474`), not a gate' },
  { wf: 'release.yml', job: 'install', cmd: 'node scripts/release-install.mjs "release/tflw-${TAG#v}.tgz"', class: 'ci-only', why: 'the built file installed as a stranger would, on Linux and Windows (`D1477`) — a release step, started by hand on a tag and ending at a draft (`D1474`), not a gate' },
  { wf: 'release.yml', job: 'install-macos', cmd: 'node scripts/release-install.mjs "release/tflw-${TAG#v}.tgz"', class: 'ci-only', why: 'the same on macOS, reported and never blocking (`D1477`)' },
  { wf: 'release.yml', job: 'draft', cmd: 'cd "$RUNNER_TEMP/release" && sha256sum --strict -c SHA256SUMS', class: 'ci-only', why: 'the files are the ones the build job made — a release step, started by hand on a tag and ending at a draft (`D1474`), not a gate' },
  { wf: 'release.yml', job: 'draft', cmd: 'node scripts/release.mjs notes "$TAG" > "$RUNNER_TEMP/notes.md"', class: 'ci-only', why: 'the draft\'s notes — a release step, started by hand on a tag and ending at a draft (`D1474`), not a gate' },
  { wf: 'release.yml', job: 'draft', cmd: 'gh release create "$TAG" --verify-tag --draft --title "tflw $TAG" --notes-file "$RUNNER_TEMP/notes.md" "$RUNNER_TEMP"/release/*', class: 'ci-only', why: 'opens the draft; the owner publishes it — a release step, started by hand on a tag and ending at a draft (`D1474`), not a gate' },
  { wf: 'release.yml', job: 'macos-line', cmd: 'node scripts/release.mjs macos "$TAG" "${{ needs.install-macos.result }}"', class: 'ci-only', why: 'writes the macOS result into the draft — a release step, started by hand on a tag and ending at a draft (`D1474`), not a gate' },

  // --- docs.yml, job `build` --------------------------------------------------------------------
  { wf: 'docs.yml', job: 'build', cmd: 'npm ci', class: 'setup', why: 'dependency install' },
  { wf: 'docs.yml', job: 'build', cmd: 'npm run build -w @tflw/lang', class: 'setup', why: 'the playground/editor pages import it directly; built subset of the `npm run build` gate' },
  { wf: 'docs.yml', job: 'build', cmd: 'npm run build -w @tflw/runtime', class: 'setup', why: 'ditto, transitively via @tflw/lsp-server' },
  { wf: 'docs.yml', job: 'build', cmd: 'npm run build -w @tflw/lsp-server', class: 'setup', why: 'ditto' },
  { wf: 'docs.yml', job: 'build', cmd: 'npm run build -w @tflw/docs-site', class: 'setup', why: 'renders the site the deploy publishes' },
  {
    wf: 'docs.yml',
    job: 'build',
    cmd: 'npm run test:links -w @tflw/docs-site',
    class: 'ci-only',
    why: 'the deploy\'s own copy of the `ci.yml` gate, on push to `main` after review. A contributor has already run it via the row above, so this step adds no obligation — the class differs from the identical command in `ci.yml` for exactly that reason',
  },
];

/**
 * Gates that are real and are deliberately NOT in any workflow.
 *
 * Checked in **one direction only** — the string must appear in `CONTRIBUTING.md` — because there is
 * no CI step to compare against. That is an honest limit and it is stated rather than papered over.
 */
const ABSENT_FROM_CI = [
  {
    local: 'npm run verify:ledger',
    why: 'its corpus (`REVIEW_FINDINGS.md`) is gitignored on purpose, and a check that skips when its input is missing is green about nothing (`M131-03`). So the guard runs locally before a milestone is called done, and the *suite* verifying the guard runs in CI inside `npm test`',
  },
  {
    local: 'npm run refresh:own-identifiers -- --check',
    why: 'the CURRENCY half of `M186c` (`D859`). It answers *is the manifest still what the records anchor*, so it needs the gitignored records and a CI checkout can never run it. Deliberately split from `npm run verify:own-identifiers`, which is in CI and answers a different question — *is the manifest the right shape, carrying names and no record text*. Both sides of that one are tracked, so putting them in one command would have made the CI half inherit a limit it does not have, and a gate that reports a skip it did not need is the shape `D527` names',
  },
  {
    local: 'node scripts/mutate.mjs <milestone>',
    why: '`M194` moved the mutation sweep off the runners and `M195` retired it as a standing gate: a milestone\'s own mutations are run as it is written, and nothing sweeps the whole registry by rule (`npm run sweep` is a tool, not a gate). Was a `gate` row over `ci.yml`\'s 33-shard matrix from `M124` to `M192`',
  },
  {
    local: 'TFLW_BIN=$PWD/packages/cli/dist/cli.cjs npm run regression --prefix ../testFlow-tests -- --parallel-groups',
    why: "`M195`/`D1011` — the sibling's regression sweep, the end-to-end layer, run at a milestone's close-out against the milestone's own build and recorded in its plan; the `TFLW_BIN` prefix is `M196`/`D1023` (`M196-01`: without it the sweep grades the sibling's vendored tarball, and `M195`'s own close-out did; `--parallel-groups` is `M196`'s successor `M197`/`D1026`, the four groups at once on one machine). It has a CI form, but in the *other* repository against the tflw its `main` last packed — days behind any tflw branch — and a cross-repo CI here would be the runner treadmill `M194` just left. So it is a rule, held by this row and by the plan's close-out line, not by a workflow",
  },
];

// --- reading the workflows ----------------------------------------------------------------------

/** Every `run:` command in a workflow, as `{job, cmd}`.
 *
 *  Multi-line `run: |` blocks are split into one entry per command line, because a block can mix
 *  classes — the sibling repo's apiV2 block is `npm ci` (setup) followed by two gates. Classifying
 *  the block as a unit would be either blind or noisy.
 *
 *  `${{ ... }}` is left as written. Expanding YAML here would mean reimplementing the matrix, and
 *  the `local` field already answers the question the expansion would be for. */
function runSteps(text) {
  const lines = text.split('\n');
  const out = [];
  let job = null;
  let inJobs = false;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^jobs:\s*$/.test(line)) { inJobs = true; continue; }
    const jobMatch = inJobs && /^ {2}([A-Za-z0-9_-]+):\s*$/.exec(line);
    if (jobMatch) { job = jobMatch[1]; continue; }

    const runMatch = /^(\s*)(?:- )?run:(.*)$/.exec(line);
    if (!runMatch) continue;
    const col = line.indexOf('run:');
    const value = runMatch[2].trim();

    if (value !== '|' && value !== '|-' && value !== '>' && value !== '>-') {
      out.push({ job, cmd: value });
      continue;
    }
    // A block scalar: every following line indented past the `run:` key belongs to it.
    for (let j = i + 1; j < lines.length; j += 1) {
      const body = lines[j];
      if (body.trim() === '') continue;
      const indent = body.length - body.trimStart().length;
      if (indent <= col) break;
      if (body.trim().startsWith('#')) continue;
      out.push({ job, cmd: body.trim() });
    }
  }
  return out;
}

const workflows = readdirSync(WORKFLOW_DIR).filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'));
const steps = workflows.flatMap((wf) => runSteps(readFileSync(join(WORKFLOW_DIR, wf), 'utf8')).map((s) => ({ wf, ...s })));

const key = (s) => `${s.wf} · ${s.job} · ${s.cmd}`;
const contributing = readFileSync(join(ROOT, 'CONTRIBUTING.md'), 'utf8');

/** The delimited region of `CONTRIBUTING.md` that presents commands as gates. Everything outside it
 *  is free prose; everything inside it is checked both ways. Delimiters rather than heading text so
 *  the section can be retitled without silently turning the guard off. */
function gateRegion() {
  const start = contributing.indexOf('<!-- gates:begin -->');
  const end = contributing.indexOf('<!-- gates:end -->');
  assert.ok(start !== -1 && end > start, 'CONTRIBUTING.md has lost its `<!-- gates:begin -->` / `<!-- gates:end -->` markers — the guard reads that region, so removing them disarms it. Retarget this test rather than deleting them.');
  return contributing.slice(start, end);
}

/** Command lines inside fenced blocks in that region, each split from any trailing `#` comment.
 *  The comment is where a footnote marker lives; the command is what is matched exactly. */
function claimedGates() {
  const region = gateRegion();
  const out = [];
  let fenced = false;
  for (const raw of region.split('\n')) {
    if (/^\s*```/.test(raw)) { fenced = !fenced; continue; }
    if (!fenced) continue;
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) continue;
    const hash = line.indexOf(' #');
    out.push({ cmd: (hash === -1 ? line : line.slice(0, hash)).trim(), comment: hash === -1 ? '' : line.slice(hash + 1) });
  }
  return out;
}

// --- the assertions -------------------------------------------------------------------------------

// Every check above reads the workflows a line at a time, so none of them could see that
// one workflow (`release-vsix.yml`, since replaced) did not parse at all: a `: ` in a plain scalar made GitHub refuse the file on
// every push from `M251` `D` onwards (a red run with no jobs), while this file classified its steps
// happily. So each workflow is also handed to a real YAML parser, and the steps `runSteps` finds
// must be the steps the parser finds — the line reader is held to the document it stands in for.
test('every workflow parses as YAML, and runSteps reads the same run: steps the parser does', () => {
  for (const wf of workflows) {
    let doc;
    try {
      doc = loadYaml(readFileSync(join(WORKFLOW_DIR, wf), 'utf8'));
    } catch (e) {
      assert.fail(`${wf} is not valid YAML — GitHub refuses the whole file on every push, which shows as a failed run with no jobs:\n${e.message}`);
    }
    const parsed = Object.entries(doc.jobs ?? {}).flatMap(([job, def]) =>
      (def.steps ?? []).filter((s) => typeof s.run === 'string').flatMap((s) =>
        s.run.split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('#')).map((cmd) => `${job} · ${cmd}`)));
    const read = steps.filter((s) => s.wf === wf).map((s) => `${s.job} · ${s.cmd}`);
    assert.deepEqual(read, parsed, `${wf}: the line reader and the YAML parser disagree about the run: steps`);
  }
});

test('every run: step in every workflow is classified', () => {
  const known = new Set(CLASSIFIED.map(key));
  const unknown = steps.filter((s) => !known.has(key(s)));
  assert.deepEqual(
    unknown.map(key),
    [],
    `unclassified CI step(s). A step must not arrive without somebody deciding, in writing, whether a contributor has to run it before pushing — that decision going unmade is M136a-02 itself.\n` +
      `    Add an entry to CLASSIFIED in this file: gate (and name its local form in CONTRIBUTING.md), setup, or ci-only, each with a why.`,
  );
});

test('every classification entry still matches a live step', () => {
  const live = new Set(steps.map(key));
  const fossils = CLASSIFIED.filter((c) => !live.has(key(c)));
  assert.deepEqual(
    fossils.map(key),
    [],
    'classification entr(ies) matching no CI step. A deleted or edited step leaves a fossil that reads as coverage — this is the direction that makes the table a pair with the workflows rather than a list beside them. Delete the entry, or fix the command text it no longer matches.',
  );
});

test('every gate names the exact command a contributor runs, and CONTRIBUTING.md carries it verbatim', () => {
  const region = gateRegion();
  for (const entry of CLASSIFIED.filter((c) => c.class === 'gate')) {
    assert.ok(entry.local, `${key(entry)} is classed \`gate\` but names no local form — a gate a contributor cannot type is not a gate`);
    assert.ok(
      region.includes(entry.local),
      `CONTRIBUTING.md's gate list does not contain \`${entry.local}\` (the local form of ${key(entry)}).\n` +
        `    Exact string, not a keyword — wrong flags are a mismatch, which is the entire objection this check exists to answer.`,
    );
  }
});

test('the gates absent from CI are named too, in the one direction that exists', () => {
  const region = gateRegion();
  for (const entry of ABSENT_FROM_CI) {
    assert.ok(
      region.includes(entry.local),
      `CONTRIBUTING.md's gate list does not contain \`${entry.local}\`, which is a real gate with no CI step to compare against — so this assertion is the only thing holding it, and it must not be quietly dropped`,
    );
  }
});

test('CONTRIBUTING.md claims no gate the classification does not carry', () => {
  const allowed = new Set([...CLASSIFIED.filter((c) => c.class === 'gate').map((c) => c.local), ...ABSENT_FROM_CI.map((c) => c.local)]);
  const invented = claimedGates().filter((g) => !allowed.has(g.cmd));
  assert.deepEqual(
    invented.map((g) => g.cmd),
    [],
    'CONTRIBUTING.md presents command(s) as gates that this file does not classify. Prose cannot invent a gate any more than it can omit one — either classify it here, or move it out of the gates region (setup and environment notes belong outside it).',
  );
});

test('a gate that is conditional in YAML is flagged in CONTRIBUTING.md', () => {
  // The marker is checked; the footnote's sentence is NOT read. See this file's header — asserting
  // that prose contains "Node 22" is keyword-guessing, and a check that cannot tell a claim from a
  // citation punishes the comments that document themselves.
  const claimed = claimedGates();
  for (const entry of CLASSIFIED.filter((c) => c.class === 'gate' && c.note)) {
    const line = claimed.find((g) => g.cmd === entry.local);
    assert.ok(line, `\`${entry.local}\` is not in the gate list at all`);
    assert.ok(
      line.comment.includes(entry.note),
      `\`${entry.local}\` does not run unconditionally in CI, and its line in CONTRIBUTING.md carries no \`${entry.note}\` marker. The marker is what sends a reader to the footnote; the footnote's wording is deliberately not checked.`,
    );
  }
});

test('README.md points at CONTRIBUTING.md rather than listing commands of its own', () => {
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  assert.match(
    readme,
    /CONTRIBUTING\.md/,
    'README.md no longer points at CONTRIBUTING.md. It listed three of the eight gates for the whole life of M136a-02; a pointer is the only version of that section that cannot go stale.',
  );
  for (const entry of CLASSIFIED.filter((c) => c.class === 'gate')) {
    assert.ok(
      !readme.includes(`\n${entry.local}\n`),
      `README.md carries \`${entry.local}\` as a standalone command line again. That is the second copy this milestone deleted — the gate list has one home, and every other place points at it.`,
    );
  }
});

test('CONTRIBUTING.md points at the sibling repo for the cross-repo pair', () => {
  // Owned there (`D502`): it is the repo where it fails, and its README has documented it correctly
  // and at length. Duplicating the command into both files re-creates the drift this milestone
  // exists to stop. That the pointer *resolves* is asserted on the other side, in the one CI job
  // that checks out both trees.
  assert.match(
    contributing,
    /testFlow-tests\/CONTRIBUTING\.md/,
    'CONTRIBUTING.md must point at `testFlow-tests/CONTRIBUTING.md` for the cross-repo diagnostic-code pair. A tflw milestone that assigns a TF0xx code is not done until its companion PR there has merged, and nothing automatic catches it.',
  );
});

test('CONTRIBUTING.md says what a new construct owes, in order (`D1376`)', () => {
  // The sibling carries the same heading and holds it with its own `verify:contributing`; this is
  // tflw's half. The order is asserted, not just the presence, because the order is the rule: a
  // list with the known-answer after the journey would read the same to a keyword check.
  const at = contributing.indexOf('## A new construct owes, in order');
  assert.ok(at >= 0, 'CONTRIBUTING.md has no "## A new construct owes, in order" section (D1376)');
  const section = contributing.slice(at, contributing.indexOf('\n## ', at + 1));
  const steps = ['lang golden', 'runtime known-answer', 'examples/storefront', 'journey', '.constructs'];
  const where = steps.map((w) => section.indexOf(w));
  assert.ok(where.every((i) => i >= 0), `each of the five steps is named: ${steps.filter((_, i) => where[i] < 0).join(', ') || 'all'}`);
  assert.deepEqual([...where].sort((a, b) => a - b), where, 'and in this order: golden, known-answer, storefront, journey, plant');
});
