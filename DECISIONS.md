# Decisions and milestones

tflw is built against a design record — plan documents, a progress log and a review ledger — that is
not in this repository. That is deliberate: the records carry working notes, host names and a
personal address, and none of that belongs in a public commit. But the code, `SPEC.md`,
`GRAMMAR.md`, `CHANGELOG.md` and the READMEs cite them constantly, in a notation that was only
ever addressed to someone who had them open.

This file is the resolution target for that notation **as it appears in tracked prose**. Every
identifier cited anywhere in tracked prose has an entry below, **lifted verbatim** from the record
that defines it. Nothing here is a summary: if a block reads oddly out of context the fix is written
into the record and this file is regenerated, so the two can never say different things.

**A citation in tracked *source* is answered differently, and it is the one thing to know before
reading on.** A comment addresses a maintainer with the working tree open, so an identifier cited
only in code is required to *resolve* in the records and is deliberately **not** published here.
That is not a gap being tolerated: `scripts/gen-decisions.mjs --demand` reads every tracked
non-prose file and fails on any identifier that resolves to nothing, so a citation in a `.ts` or
`.mjs` file names a real decision even where this file is silent about it. Which identifiers those
are is published — by name, without their text — in
[`scripts/own-identifiers.json`](scripts/own-identifiers.json), so *"is this a live decision or a
dead pointer"* is answerable from a checkout without lifting an unreviewed word of a private record
into a public one.

**Tracked prose means both repositories.** [`tflw-tests`](https://github.com/deepak-tuteja/tflw-tests)
is tflw's dogfood target — a deliberately realistic API and the `.tflw` suites that exercise it —
and it cites the same notation, out of the same records, to the same readers. Its citations are
indexed here too; a provenance line naming `tflw-tests/VULNS.md` is a file in that repository, not
this one.

## The notation

| spelling | means |
| --- | --- |
| `P#43` | item 43 of the original plan's numbered list — the language's founding decisions |
| `D318` | `decision 318` of the later sequence, which runs past 665 |
| `M137d` | a milestone: a slice of work that shipped as one pull request |

**`P#n` and `D<n>` are different sequences that collide on the number.** `P#16` is soft
assertions; `D16` is the load-execution model. The prefix reads as *principle* over a list that is
mostly decisions, which is a wart — it is kept because it was already the spelling in tracked prose,
183 times as of 2026-08-24, and churning those to fix a letter would have been the larger change.

A milestone entry is a one-line statement of what it shipped. A decision entry is the decision
itself, at whatever length it was taken.

## Citations inside an entry

Entries are lifted verbatim, so they cite each other in whatever spelling the record used at the
time. Two of those spellings are not the ones above, and neither names a sequence this file indexes.

| in an entry | means |
| --- | --- |
| `enterprise decision 3a` | item 3a of the enterprise arc's own list, which has no entries here |
| `gap #9` | item 9 of `TFLW-GAPS.md`, a nineteen-item expressiveness backlog — a `testFlow-tests` record, not published |

A third spelling used to be here and is gone: a bare `decision 43` or `#43`, the two forms that
predate `P#n`. All 171 were read in place and rewritten — one sentence at a time, because no rule
on the digits could do it — and `npm run verify:citations` now fails on a new one. They survive only in comments in tracked *source*, which
this index does not answer — see below.

**Why they were read rather than converted.** The founding list runs to 114 and the enterprise list
to 22, so a bare `decision n` at or below 22 does not say which one it means. Eleven citations sat
in that band and four meant the enterprise list — `M12`'s was the docs-site cluster while `P#16` is
soft assertions, and `P#111`'s was CI ergonomics while `P#7` is API vocabulary. Nine more above the
band would also have resolved to the wrong sequence on magnitude alone: `CHANGELOG.md`'s
`decisions 97/98/102` are workload shapes, and `P#102` is an enterprise cluster. A rule keyed on
the digits would have sent each of those to a published entry about something else, which is worse
than the dead pointer it replaced. The survivors say `enterprise decision n`, which names its list.

Not every `#n` is a citation at all: `D147`, `M92` and `M139` number pull requests with it, and
`M130` numbers an OWASP category.

An entry may also name a **file**. Most of those are in this repository — `SPEC.md`, `CHANGELOG.md`,
a docs-site page named by its basename. Eight name a file that is tracked in the **`testFlow-tests`**
repository and so is public: `VULNS.md` and `FINDINGS_M35B_ROOT_CAUSE.md`. The rest name a design
record, which is not published, for the reason at the top of this page — and three of those
(`TFLW-GAPS.md`, `PLAN_CI.md`, `plan_v2.md`) are `testFlow-tests`' **own** records, gitignored
there under the same policy. Being one repository away does not make a file public; being tracked
does.

A bare **`§n`** is a section of `SPEC.md` in fifty of the eighty-six places it appears. Where it is
not, it is a section of whichever record the sentence names — or, if it names none, of the record on
that entry's own `lifted from` line.

**If you arrived from a citation in a `.ts` or `.mjs` file and find nothing below**, the opening
section says why, and `own-identifiers.json` names what is missing. Most code citations do have an
entry here — a comment usually cites something the prose cites too — so a silent one is the
exception, and that file is what makes the exception legible rather than indistinguishable from a
typo.

No count is given for any of that, deliberately: the three that used to stand here were pinned by a
gate to this text and compared to nothing in the tree, and by the time they were measured one of
them had inverted its own claim.

**`A4-05`, `FU-11`, `M130-01`** and the like are rows of the review ledger: a working queue of
open defects, kept out of this repository for a different reason than the plans, and not resolved
here.

<sub>Generated by `scripts/gen-decisions.mjs`. Do not edit between the markers.</sub>

<!-- GENERATED:decisions:start -->

### P#1

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

1. **Language depth** — external DSL on a runtime. Own grammar/parser/checker/semantics; browser
   automation is Playwright-as-a-library, HTTP is fetch. Not an embedded TS DSL, not a
   general-purpose language.

### P#2

<sub>cited from SPEC.md, tflw-tests/scripts/check-acceptance.mjs · lifted from `PLAN.md`</sub>

2. **Reuse as a compiler pass** — the compiler detects similar step sequences across tests and
   reports them as diagnostics with a fully prepared extraction (proposed `action` name, params,
   call-site diff). Applied only explicitly: `tflw refactor apply <id>` or an IDE code action.
   **Builds never mutate source.**

### P#3

<sub>cited from SPEC.md, tflw-tests/tests/api/admin/schema-and-shape.tflw, tflw-tests/tests/helpers/schema-check.ts · lifted from `PLAN.md`</sub>

3. **v1 scope** — browser E2E + HTTP API, freely interleaved in one test (seed via API → drive UI →
   assert backend state). Out of v1: mobile, unit, perf, DB assertions, OpenAPI/contract.

### P#4

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

4. **Execution model** — interpreter walking the AST. Every step emits events (`step:start`/`step:end`
   with timing, screenshot, HTTP trace); the report is the primary consumer of the runtime by
   construction. No transpile-to-Playwright path (no dual-semantics risk).

### P#5

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

5. **Reporting (the centerpiece)** — one self-contained `report.html` per run: step timeline
   mirroring the source, screenshot per browser step, full req/res per API step, failures as
   source line + expected/actual + before/after artifacts. Readable by manual QA, attachable to a
   ticket. Plus CLI summary, `junit.xml`, and exit codes for CI. History/trends/flakiness dashboard
   is v2, layered on the same event stream.

### P#6

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN.md`</sub>

6. **Coding UX v1** — three pillars: (a) teaching-quality compiler errors (source line, caret,
   "did you mean", like Rust/Elm); (b) `tflw watch` — save → affected test re-runs headed, browser
   stays open at failure; (c) thin VS Code extension: syntax highlighting + squiggles from the
   checker. Checker/parser built as a pure library so a real LSP can wrap it later. No LSP, REPL,
   or recorder in v1.

### P#7

<sub>cited from SPEC.md, tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/restful-booker/booking-lifecycle.tflw · lifted from `PLAN.md`</sub>

7. **API vocabulary** — full request spec (method, path relative to per-env base URL, headers,
   query, JSON body, auth presets); response assertions on status, headers, and path-addressed
   body values (`body.items[0].price`); `capture body.id as orderId` binds response values to
   variables usable in later API *and* browser steps (create → use → verify chaining).

### P#8

<sub>cited from SPEC.md, tflw-tests/tests/helpers/wait-seconds.ts · lifted from `PLAN.md`</sub>

8. **Selectors & waiting** — semantic-first: role + visible text (`click button "Add to cart"`,
   `fill field "Email"`) via Playwright getByRole/getByLabel. Documented resolution tier:
   role+name → label → placeholder → visible text. Explicit `css "…"` and `xpath "…"` escape
   syntax (greppable in review). Every step auto-waits; every `expect` auto-retries to timeout;
   `sleep` does not exist — only `wait until <condition>`.

### P#10

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

10. **Orchestration (the TestNG absorption)** — v1: `@tags` + `tflw run --tag`, inline data tables
    (`with each <table>`, each row a reported case), `before/after` hooks at file and test level,
    declarative `retry N` with flaky-marking in the report, parallel workers across files.
    **Rejected:** inter-test `dependsOn` — serializes execution, poisons parallelism; compose
    shared `action`s instead.

### P#11

<sub>cited from SPEC.md, tflw-tests/tests/helpers/receipt.ts · lifted from `PLAN.md`</sub>

11. **Escape hatch** — plain JS/TS files exporting async functions, imported via
    `use "./helpers/sign.ts"` and called like native actions (test context in, values out).
    No inline JS blocks inside `.tflw` files — they stay pure, checkable, QA-readable.

### P#12

<sub>cited from SPEC.md, tflw-tests/scripts/verify-notation-parity.mjs · lifted from `PLAN.md`</sub>

12. **Stack** — TypeScript/Node monorepo; hand-rolled lexer + recursive-descent parser (full
    ownership of diagnostics and error recovery — a pillar, so no parser generator, no tree-sitter).

### P#13

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

13. **Assertion vocabulary (closed matcher grammar)** — one uniform form:
    `expect <subject> <matcher> [value]`. Fixed, checker-known matcher set: `equals`, `contains`,
    `matches` (regex), `is greater/less than`, `has count`, `has value`, `is
    visible/hidden/enabled/disabled/checked`; `not` negates any matcher. Subjects: locators
    (button/field/text/list/element), `status`, `header "…"`, `body.<path>`. New matchers require
    a language release; exotic cases go through the JS escape hatch. **Rejected:** pluggable
    matcher registry (checker can't validate statically, errors degrade).

### P#14

<sub>cited from SPEC.md, tflw-tests/tests/api/admin/schema-and-shape.tflw · lifted from `PLAN.md`</sub>

14. **JSON body assertions** — path-addressed values plus two array quantifiers:
    `expect any body.items.name equals "Widget"` / `expect all body.items.status equals "active"`,
    and `has count`. **No** partial-object literal matching in v1 — multi-field checks are
    multiple expect lines (one failure per line reports better than a blob diff).

### P#15

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

15. **Retry semantics split by subject** — UI expects auto-retry to timeout (web-first). API
    expects on a received response evaluate **once** and fail fast (retrying frozen JSON is a slow
    lie). Eventual consistency is explicit and greppable: `wait until api GET … / expect …`
    re-issues the request until its expect block passes or times out.

### P#16

<sub>cited from SPEC.md, tflw-tests/CONSTRUCTS.md, tflw-tests/apiV2/src/soft-check/soft-check.controller.ts · lifted from `PLAN.md`</sub>

16. **Soft assertions** — `expect` hard-fails the test immediately (trustworthy artifacts).
    `check` is its soft twin: identical grammar/matchers, records pass/fail in the report and
    continues; any failed check fails the test at the end. House style: `expect` = flow gates,
    `check` = final-state audits (multi-field verification pages).

### P#17

<sub>cited from SPEC.md, tflw-tests/CONSTRUCTS.md, tflw-tests/tests/.constructs/action-give.tflw +4 more · lifted from `PLAN.md`</sub>

17. **Actions (the reuse unit, fully specified)** — `action name(param, …)` containing ordinary
    steps; `give <expr>` returns values so actions compose with chaining
    (`let orderId = create order("Widget")`). File-scoped; shared across files via
    `import "./shared/x.tflw"`; the reuse pass extracts into a conventional `shared/` dir. Actions
    returning the IDs they create is what makes them a real `dependsOn` replacement.
    **Rejected:** project-global action namespace (collisions, unscoped diagnostics).

### P#18

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

18. **Element aliases (selector centralization)** — `element <name> = <locator>`, file-scoped and
    importable exactly like actions. House rule + checker lint: `css`/`xpath` escapes SHOULD live
    behind an element alias (warn when an inline escape is duplicated across files); semantic
    locators stay inline where they read best. **Rejected:** page-object blocks (reintroduces the
    indirection/discipline layer the plan rejects).

### P#19

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

19. **Test data** — builtin `unique(…)` generator family (`unique("prefix")`, `unique email`,
    `unique number`), seeded per run/worker so parallel tests never collide, usable anywhere a
    value goes. Cleanup is explicit but conventional: tests delete what they create in `after`
    hooks via shared actions — "create your own data, remove it after" is the house style.
    **Rejected:** runtime auto-tracked cleanup (guesses DELETE routes, noisy failures).

### P#20

<sub>cited from SPEC.md, tflw-tests/tflw-acceptance/restful-booker/booking-lifecycle.tflw · lifted from `PLAN.md`</sub>

20. **Isolation & sessions** — every test gets a fresh browser context (no leakage,
    parallel-safe by construction). Auth cost solved declaratively: named `session` blocks in
    config (login steps or an API token flow) executed once per run per worker with cached
    storage state; `test "…" as admin` starts pre-authenticated. Login itself still gets
    dedicated tests. **Rejected:** context-per-file (ordering coupling — dependsOn's poison
    through the back door).

### P#21

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

21. **`random` vs `unique` — two keywords, distinct contracts.** `unique` = collision-safe
    identity data (run/worker-seeded, guaranteed distinct — for fields/bodies with uniqueness
    constraints). `random` = value-shaped data with ranges and choices, collisions allowed. The
    checker teaches the distinction. **Rejected:** `unique` as a `random` modifier (the safety
    contract becomes a forgettable adjective; `random unique number 1 to 100` self-contradicts
    under range exhaustion).

### P#22

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

22. **Generator breadth — lean core + pattern templates.** `random number A to B` (+ `decimal`),
    `random date in past / in future / between A and B`, `random of <list>`, `random string N`,
    and the power tool `random like "ORD-####-??"` (`#` digit, `?` letter). `unique` keeps
    `unique("prefix")` / `unique email` / `unique number` and gains `unique like "…"`.
    **Rejected:** built-in faker realism (names/addresses/lorem) — locale data blob, endless
    surface; `random of` + own lists covers it readably, JS escape hatch for true faker needs.

### P#23

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

23. **Reproducibility — run seed + `--seed` replay.** All `random` values derive from one seed
    per run (per-test sub-seeds so parallel order doesn't shift values). Seed stamped in CLI
    summary, report.html header, and junit properties; `tflw run --seed <s>` reproduces exact
    values; watch mode auto-reuses the last failing seed. Every generated value is also shown
    inline at its step in the report (`qty = 100 (random)`) so manual QA never needs the seed.

### P#24

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

24. **Tables: generator cells + file-backed rows.** Table cells accept any expression including
    generators (evaluated per row at case start — "same shape, fresh identity").
    `with each from "./data/x.csv"` (also `.json`) loads external rows, columns bound by header
    name; checker verifies the file exists and columns match usage. Inline for illustrative rows,
    files for volume; identical report rendering. **Deferred:** a first-class `dataset` construct
    (third reuse mechanism; revisit if dogfooding shows cross-file dataset sharing).

### P#25

<sub>cited from SPEC.md, tflw-tests/tflw-acceptance/README.md · lifted from `PLAN.md`</sub>

25. **Value expressions — arithmetic + keyword date math, hard fence.** Closed grammar: `+ - * /`
    on numbers, string interpolation, and `today` / `now` with `today + 3 days`-style offsets
    (formattable via `format … as "yyyy-MM-dd"` or a config default). Usable in `let`, fills, api
    bodies, and expect values. The fence stays: **no if/else, no loops, no boolean logic** in
    tests — branching goes to JS helpers (conditional tests make unreadable reports).

### P#26

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

26. **`fill form` block (UI-side data sugar).** Reuses table syntax for label → value pairs
    (values may be generators/expressions); each row executes and reports as its own sub-step
    with the same tiered locator resolution as `fill field`. **Rejected:** fill-and-remember
    auto-verify (`expect form matches filled`) — hidden state, breaks on server-side
    normalization; explicit `check` lines already express the audit.

### P#27

<sub>cited from CONTRIBUTING.md, SPEC.md · lifted from `PLAN.md`</sub>

27. **Config is a tflw dialect.** `tflw.config` is parsed by the same lexer/parser as tests — a
    declaration-only dialect (`env`/`defaults`/`session`/`require` blocks; `test` not allowed).
    Forced by P#20: sessions contain real steps, and steps-in-strings would lose the
    parser/checker/squiggles. Config errors get the same teaching-quality diagnostics as tests.
    **Rejected:** YAML/TOML (steps degrade to strings), JS/TS config (Node semantics in the first
    file manual QA edits).

### P#28

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

28. **Env model — `defaults` + env override, 3-tier selection.** A top-level `defaults` block
    holds shareables (headers, timeouts for step/expect/wait-until, workers, report dir); each
    `env` block overrides only what differs. Checker errors on unknown keys. Active env:
    `--env` flag > `TFLW_ENV` env var > the block marked `default`. **Rejected:** flat
    self-contained envs (copy-paste drift), env-extends-env chains (where-does-this-value-come-from
    debugging).

### P#29

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

29. **Named API services.** An env may declare extra baseUrls: `api billing "https://…"`.
    Steps address them by name (`api billing GET /invoices/{id}`); bare `api` hits the default
    service. Headers/auth scoped per service in config; checker validates service names against
    the active env. Adopted in v1 grammar even though the dogfood has one service — retrofitting
    a service name into step syntax later would be a breaking change.

### P#30

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

30. **Secrets — `require env` + `.env` + taint redaction.** Config declares
    `require env ADMIN_USER, ADMIN_PW`; validated at startup with one error listing *all* missing
    vars. A gitignored `.env` is auto-loaded for local dev (real env vars win). Every value that
    entered via `env(…)` is taint-tracked by the runtime and rendered `•••(NAME)` in report.html,
    traces, and CLI output wherever it flows (header, body, URL) — reports stay ticket-attachable
    by construction. **Rejected:** use-site-only resolution (mid-suite failures, credential leaks
    in reports), header-blocklist redaction (misses login bodies and tokens in URLs).

### P#31

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

31. **Sessions are the auth presets.** No second auth concept: a `session` block's captured
    headers apply to api steps of tests running `as <session>`; its storage state applies to
    their browser contexts. P#7's "auth presets" resolves to this.

### P#32

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

32. **Request bodies — four forms.** Inline `body { … }` (interpolation + generators inside, for
    small payloads); `body from "./payloads/x.json"` for big ones (file is a template — `{vars}`
    interpolate; checker verifies the file exists); `form k=v, …` urlencoded; `upload "./f" as
    "field"` multipart. Raw text via `body text "…"`. **Out of v1:** binary bodies, GraphQL,
    XML helpers.

### P#33

<sub>cited from SPEC.md, tflw-tests/tests/api/identity/cookie-jar.tflw, tflw-tests/tflw.config · lifted from `PLAN.md`</sub>

33. **Response-side breadth.** `expect duration is less than 500ms` (regression tripwire, not
    perf testing); `body text` subject for non-JSON responses (JSON-path expects on non-JSON give
    a teaching error); per-step `timeout 5s` override; redirects followed by default with
    `without redirects` to assert on the 3xx itself (`header "location"`). **v2:** cookie
    subjects, response-to-file downloads.

### P#34

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

34. **SPEC.md + API-first build order.** [SPEC.md](SPEC.md) is the comprehensive language/
    implementation reference, organized by surface **API before UI** (config → api steps →
    assertions → data → UI → CLI/report/architecture); every construct gets syntax + example +
    checker/runtime notes, cross-referenced to its decision number here (PLAN = why, SPEC = what).
    Milestones flipped and renumbered M0–M7: the API vertical slice (no Playwright dependency)
    builds before the browser half. **Rejected:** formal EBNF/spec-suite before the parser exists
    (two grammars would drift; extract EBNF from the parser later).

### P#35

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN.md`</sub>

35. **Ambition — build public-grade, publish when proven.** Public GitHub repo and
    npm-publishable layout from day one (README/docs written for a stranger, semver discipline),
    but no npm publish/announce until the M7 dogfood verdict shows a clear win vs raw Playwright.
    **Rejected:** workspace-only (too much rigor for one consumer, retrofit costs more), publish
    early (pre-dogfood grammar churn would break exactly the stability-valuing QA audience).

### P#36

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

36. **Install — per-project npm dep + lazy browsers.** `npm i -D tflw`, run via `npx tflw`;
    `tflw init` scaffolds config/sample test/`.env.example`/`.gitignore`. Playwright **browsers**
    are never downloaded at install: the first browser step (or `tflw init --ui`) points to
    `tflw install-browsers`. API-only projects stay small forever — packaging mirrors the
    API-first architecture. Node ≥ 20. **Parking lot:** standalone binary (right idea for manual
    QA, wrong milestone — 3-OS release engineering before M1 exists).

### P#37

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

37. **Package shape — one `tflw` on npm + separate Marketplace extension.** cli bundles
    lang/runtime/reporter; internal workspace packages stay `private: true` (refactor freely,
    no cross-package release train). `playwright` is a regular dependency (the npm part is
    small; browsers are the lazy step). VS Code extension ships to the Marketplace on its own
    cadence, embedding `lang/`. **Rejected:** scoped @tflw/* family — publish `lang/` separately
    only the day a third party (LSP, apiTestForge codegen) actually asks.

### P#38

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

38. **Language versioning — deprecate → migrate → remove, freeze at 1.0.** One semver for the
    tool. Pre-1.0 grammar changes are allowed at minors but never silent: removed/renamed syntax
    spends ≥1 release as a checker deprecation warning, and `tflw migrate` (reusing the
    refactor-apply source-rewriting machinery) upgrades suites mechanically. After the M7
    verdict, 1.0 freezes the grammar — additive-only. **Rejected:** Rust-style edition pins
    (N grammars in one hand-rolled parser for an ecosystem that doesn't exist), 0.x-no-promises
    (the dogfood suite itself would be the first casualty).

### P#39

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

39. **CI & onboarding — npx + README/SPEC/examples.** CI is plain `npx tflw run` in any runner
    (exit codes + junit.xml already decided); README carries a copy-paste GitHub Actions snippet
    (browser caching, report.html as artifact). Onboarding funnel: README quickstart reaching a
    green **API** test in <5 min (no browser download in the funnel — API-first pays off here),
    SPEC.md as the reference, `examples/` lifted from the always-passing dogfood suite.
    **Parking lot:** Docker image, official GitHub Action, docs site — until someone asks.

### P#41

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN.md`</sub>

41. **Publish gate re-scoped to an API-only acceptance (amends P#35).** The M7 verdict
    (side-by-side vs raw *Playwright*) is inherently a browser-era comparison and now gates
    **1.0**, not the first publish. New gate for publishing (M2.7): ~10 scenarios side-by-side
    vs **raw `fetch` + `node:test`** (the honest "no tool" baseline) judged on line count,
    readability, and report quality; an **external dogfood against restful-booker** (a public
    QA-practice API with real auth/CRUD/token flows — an API we can't fix when it's awkward);
    and the publish-readiness checklist (`npm pack` clean install elsewhere, README funnel,
    LICENSE, CI). **Rejected:** publish-now-no-gate (only dogfood so far is our own API),
    keeping P#35 as-is (API work would get zero external feedback before the grammar freezes),
    Hurl/newman as the comparison target (benchmarks another tool's philosophy, not value over
    the default).

### P#42

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN.md`</sub>

42. **API-half `session` blocks pulled into the published draft (amends `PLAN.md`'s item 40, the
    M3 attachment).**
    A public API tool lives on auth ergonomics; without sessions every published example repeats
    the login boilerplate the DSL exists to kill. Ship the pure-API half now: a `session` block
    executes once per run, its captured headers auto-apply to the api steps of tests running
    `as <session>`. The browser/storage-state half stays M3. **Rejected:** document-the-hook-
    pattern (flagship examples would look worse than a Postman collection), grammar-reserved-
    but-dead keyword.

### P#43

<sub>cited from CONTRIBUTING.md, README.md, SPEC.md · lifted from `PLAN.md`</sub>

43. **Packaging mechanism + runtime slimming.** `tflw` becomes one publishable package via an
    **esbuild bundle at prepack** (cli+lang+runtime+reporter into `dist/`; `@tflw/*` stay
    private/refactorable — implements P#37's "cli bundles" line, which was never actually built:
    today's package.json depends on private workspace packages and would publish broken).
    **Node ≥ 22** (20 went EOL 2026-04) and **drop the `tsx` runtime dependency**: native
    type-stripping loads `.ts` helpers via plain dynamic `import()`; a teaching error covers the
    unsupported corner (enums/namespaces/parameter properties in helpers). Published tflw has
    essentially zero runtime deps. **Amended by P#99/enterprise decision 13:** `undici` is
    now a real, narrowly-scoped `dependencies` entry of `@tflw/runtime` (mTLS's client-cert path
    only — every other request still uses the plain global `fetch`, untouched); this doesn't
    reverse the promise here since only the bundled CLI artifact is ever published, never
    `@tflw/runtime` standalone. **Rejected:** pack-time dependency rewriting (hand-rolled
    fragility), publishing `@tflw/*` scoped (release train, re-rejected), keeping tsx (~10MB+
    of esbuild binaries in every API-only install), tsx-as-optional-peer (two-tier escape hatch).

### P#44

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

44. **Playwright arrives in the browser release as an optional peer (amends P#37's "regular
    dependency").** v0.2 loads `playwright` via dynamic import at the first browser step;
    missing → teaching error pointing at `tflw install-browsers`, which then does **both** the
    `npm i -D playwright` and the browser download. API-only projects stay small forever — the
    actual P#36 promise — and upgrading API-only users never pull the Playwright npm payload.
    **Rejected:** regular dep (every API-only upgrade downloads it), separate `tflw-browser`
    package (multi-package release train in public).

### P#45

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN.md`</sub>

45. **Stability promise at publish (amends P#38).** The shipped API grammar is declared
    **frozen additive-only** from the first npm release — the browser half adds statement
    keywords (provably additive; old files keep parsing) but never changes existing syntax.
    Escape clause in the README: any breaking change before 1.0 requires a checker deprecation
    warning **one full release** ahead. `tflw migrate` is re-scoped from a 0.x promise to a
    **1.0-gate deliverable** (it reuses M6 machinery that doesn't exist yet). **Rejected:**
    building migrate pre-publish (weeks of work, zero migrations to run), 0.x-no-promises
    (re-rejected — now external suites would be the casualties).

### P#46

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

46. **Publish-gating correctness fixes (from this session's code review).** Must-fix before
    publish: `--tag` matching zero tests anywhere exits 0 with a green CI (make it a hard
    error); `--seed abc` silently coerces NaN→0 (usage error); a parse error in one file lets
    *other* files execute (real side effects) yet exits without writing report.html/junit.xml
    (validate **all** files before running **any**; always write the report for tests that ran);
    the docs claim that retry replays generated values identically (true for `random`, not
    `unique` — the counter deliberately advances so retried attempts can't collide with data the
    failed attempt created; fix the claim, keep the behavior). Documented-not-gating (fix if
    trivial): report.html keeps only the last retry attempt's steps (the flaky badge has no
    evidence trail); JSON-escaped secrets dodge value-based redaction; `equals` on objects is
    key-order-sensitive; header override merging is case-sensitive; an `any` quantifier throws
    if one element lacks the remaining path.

### P#48

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

48. **Repo & license.** `git init` in `testFlow/`, push to a new **public GitHub repo** named
    after the npm package, **MIT** license, GitHub Actions CI (build+typecheck+tests on Node
    22/24 — which also verifies the README CI-snippet claim), `repository`/`license`/`author`
    fields in package.json. (P#35 said "public-grade from day one"; there was no git
    repo at all — this closes that.) The npm name **`tflw` is free** (verified 2026-07-06;
    `testflow` is taken). **Rejected:** Apache-2.0 (ceremony without benefit at this scale),
    publishing from a private repo (kills issues/source-reading, no provenance).

### P#49

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

49. **Published docs split.** README documents **exclusively what the installed package does**
    (API surface) plus one roadmap line; SPEC.md stays the single full design doc with a
    **per-section status badge** (✅ shipped / 🔮 planned), the §12 CLI table split
    shipped/planned. **Rejected:** SPEC/ROADMAP split (shared concepts would duplicate and
    drift), status-paragraph-only (nobody reads it before clicking a §9 anchor).

### P#51

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN.md`</sub>

51. **`body text` response subject — implement it (it's promised, not optional).** SPEC §5.3 marks
    `body text` a ✅ shipped response subject and two runtime errors (`interpreter.ts` :695/:750)
    tell users to "use `body text` for non-JSON" — but the parser never recognised it
    (`SUBJECT_KEYWORDS` is `status/duration/header/body`; no `BodyTextSubject` AST node; no
    `resolveSubject` case), so asserting on a non-JSON (text/HTML/XML) response is impossible and the
    tool's own error messages point at a dead end. Fix: add `BodyTextSubject` end-to-end (lexer/
    parser accept `body text` as a subject, AST node, interpreter resolves it to `response.bodyText`).
    **Rejected:** downgrading SPEC to 🔮 + rewording the two errors — the messages are correct and the
    feature is small; the bug is the missing implementation, not the promise.

### P#52

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

52. **Date generators must honor `--seed` (or the guarantee is narrowed honestly).** `random date in
    past`/`in future` anchor on wall-clock `Date.now()` (`eval.ts` :101–104), so the same `--seed`
    yields different absolute dates every run — a direct contradiction of §7.4 ("reproduces exact
    values"). Fix: capture **one run-clock** at run start, thread it through `EvalCtx`, and derive
    `today`/`now`/`date in past`/`date in future` from it (not `new Date()`); stamp the run-clock in
    the report/CLI/junit next to the seed and accept a `--now <iso>` replay flag so `--seed` +
    `--now` reproduces absolute dates exactly. SPEC §7.4 reworded to state precisely what `--seed`
    alone reproduces vs. what also needs `--now`. Add the date generators to the reproducibility
    test (they're currently untested). **Rejected:** leaving `Date.now()` and quietly keeping the
    "exact values" claim.

### P#53

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

53. **Session generators + splice point must be worker-deterministic.** `SessionCache.ensure`
    (`interpreter.ts` :238) runs a session's steps with the `TestCtx` of *whichever test first opts
    in*, and splices its steps into that test. Under `--workers N>1` that's a race, so a session body
    using `random`/`unique` produces values that depend on scheduling, and the login steps land in a
    non-deterministic test — breaking P#47's own "byte-identical at any worker count" promise.
    Fix: seed a session's generator stream from a **stable** sub-seed derived from the session name +
    run seed (independent of the race), and choose the splice-target test deterministically
    (first opting-in case in sorted order, computed up front). **Rejected:** relying on `workers 1`
    being the default to hide it.

### P#54

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

54. **A failed session must not permanently poison `retry` and the whole authenticated suite.**
    `SessionCache` memoizes the session *promise*, so a single transient auth blip caches
    failure forever: every test running `as <session>` fails, and because the cache is shared across
    a test's retry attempts, `retry N` on those tests can never re-establish — the flagship
    flaky-recovery feature is nullified for exactly the tests most likely to flake. Fix: cache only
    **successful** outcomes; a failed establishment is not cached, so a retry (or a later test) may
    re-attempt it. **Rejected:** the current permanent-failure memoization.

### P#55

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

55. **A soft `check` inside an `action` must stay soft.** `execCall` (`interpreter.ts` :507) throws a
    hard `RuntimeError` whenever an action's steps report `ok:false`, but `execSteps` returns
    `ok:false` for accumulated soft-`check` failures too — so a `check` that fails inside an imported
    action aborts the caller immediately, silently converting `check`→`expect` and violating §6.4's
    closed soft-assertion semantics. Fix: propagate an action's soft failures back to the caller as
    soft (accumulate, don't throw). **Rejected:** documenting actions as hard-only (a surprising
    carve-out in a uniform grammar).

### P#56

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

56. **Close the redaction ordering window.** Traces are redacted per-step as steps run, but a secret
    is registered only when its `env(NAME)` is first *evaluated* (`eval.ts` :57) — so a secret first
    read late in a run won't retroactively mask an earlier step whose trace already contained that
    value. "Ticket-attachable by construction" (§3.4) has an unstated, untested ordering assumption.
    Fix: (a) pre-register every `require env` variable at run start, and (b) run a **final
    full-report redaction pass** at write time with the fully-populated redactor, so a late-registered
    secret still masks earlier steps. **Rejected:** per-step eager redaction alone.

### P#57

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

57. **Honest static-checker scope, plus a conservative unknown-variable pass.** `checker.ts` defers
    "matcher↔subject compatibility, unknown captures" to "later milestones", so the single most
    common authoring mistake — a typo'd `{var}` — surfaces only as a *runtime* error when the request
    fires, not as a checker squiggle, undercutting §1's "diagnostics are a feature" pillar for the
    manual-QA audience the README courts. Fix: add a **conservative** checker pass that flags a
    `{var}`/subject reference provably never bound in its reachable scope (`let`/`capture`/action
    param/table column) with a did-you-mean; matcher↔subject stays runtime for now but §1 gets an
    honest "static scope" note. (Gate: the SPEC note is a must; the conservative pass is a strong
    should — ship it if it lands cleanly, don't hold the push on edge cases.) **Rejected:** claiming
    full teaching-diagnostics coverage while the commonest mistake is runtime-only.

### P#59

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

59. **M2.65 exit = clean tree + green suite as the push gate.** Every fix above lands with a
    regression test, and the reproducibility test is backfilled to cover `unique`, session-internal
    generators, and the date generators (all currently untested); a sessions-under-`--workers` test
    asserts identical output across concurrency. M2.65 is `done` only when `npm run build &&
    typecheck && test` is green **and** `git status` is clean on a single reviewed initial commit —
    that is the gate the first `git push` (and then `npm publish`) waits behind. The
    already-documented last-attempt-only retry-report limitation (SPEC §4.4) stays a known gap, not a
    push blocker.

### P#60

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN.md`</sub>

60. **Lexer: identifiers named after an HTTP verb break arithmetic division (critical, novel bug).**
    `canStartPath()` (`lexer.ts` :272–275) decides a `/` starts a PATH token purely from the
    *previous token's text* — `t.type === 'ident' && METHOD_WORDS.has(t.value.toUpperCase())` —
    with no check that the ident is actually in "HTTP method" position (i.e. right after `api`/
    `wait until api`). A variable named `get`, `post`, `put`, `delete`, or `patch` (any case)
    immediately followed by `/` for division is lexed as a path instead: `let ratio = get / 2`
    tokenizes as `ident "get"`, `path "/"`, `number "2"` — a token stream the parser cannot make
    sense of, producing a confusing parse error that points nowhere near the real cause. Reproduced
    directly against the built lexer. **Not caught by any test:** `lexer.test.ts`'s two contextual-
    `/` tests only exercise `/` after a real HTTP-method step and after a named service — never a
    bare variable whose name collides with a method word. Fix: gate `canStartPath()` on the actual
    grammatical position (immediately after the `api [<service>]` keyword sequence, not just "the
    previous token happens to read GET/POST/…"), and add a regression test lexing `get`/`post`/
    `delete`/`patch` as ordinary variable names next to `/`.

### P#61

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

61. **Duplicate response headers silently collapse to the last value (high, novel bug).**
    `http.ts` :35–37 builds the response header map with
    `res.headers.forEach((value, key) => { headers[key] = value; })` — a same-named repeated header
    (most commonly multiple `Set-Cookie`s, e.g. a session cookie *and* a CSRF cookie on one login
    response) silently overwrites down to whichever value the Fetch API iterates last. `capture
    header "set-cookie" as token` then captures the wrong cookie with no error and no sign anything
    was dropped — invisible in the report because only one value was ever recorded. No test in
    `request-shapes.test.ts` or `sessions.test.ts` exercises a multi-value header. Fix: preserve
    repeated headers (e.g. join with `, ` per HTTP semantics, or expose a list), and add a
    regression test asserting on a response with two `Set-Cookie` headers.

### P#62

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

62. **Interpolated path/URL segments are never percent-encoded (high, novel bug).** `execApi`
    (`interpreter.ts`) builds the request URL from `interpolatePath(spec.path.raw, ctx)`
    (`eval.ts`), which string-concatenates evaluated `{var}` values with no
    `encodeURIComponent`. A captured or generated value containing `&`, `#`, `?`, a space, or
    non-ASCII characters (e.g. a real API's name/email field round-tripped into a later path, or a
    `unique("prefix")` value composed with such data) silently corrupts the request — wrong query
    params, a truncated path, or a request to the wrong resource — instead of erroring or encoding
    correctly. No test covers a path variable containing a URL-special character. Fix:
    percent-encode each interpolated path segment (not the whole path, so intentional `/`s in a
    multi-segment `{var}` — if ever needed — stay a deliberate choice) and add a regression test
    with a captured value containing `&`/space/`#`.

### P#63

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

63. **Nested object/array literals with a quoted string key fail to parse (high, novel bug).**
    `parser.ts`'s `parseFieldValue()` (:1438) only recognises a nested object shape when the first
    key is a bare `ident` immediately followed by `:` (or an empty `{}`); anything else falls
    through to `parseValue()` → `parseAtom()`'s `lbrace` case → `parseInterp()`, which unconditionally
    expects an `ident` token and errors (`TF010`) on a leading string token. A field value shaped
    like `{ "name": "Widget" }` — valid JSON, and something `parseObject()` itself explicitly
    supports at the top level (string keys, :1452) — cannot be nested inside another object/array:
    `body { user: { "name": "Widget" } }` spuriously parse-errors even though the equivalent
    top-level `body { "name": "Widget" }` works fine. No golden fixture or unit test exercises a
    nested object/array element with a string-literal key; the restful-booker dogfood didn't catch
    this because its nested objects (`bookingdates: { checkin: …, checkout: … }`) happen to use bare
    idents. Fix: make the object-vs-interpolation disambiguation in `parseFieldValue()` also
    recognise a leading string-or-ident key followed by `:`, and add a nested-object-with-
    string-key fixture/test.

### P#64

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

64. **Redactor over-redaction: no minimum-length guard on registered secrets (high, novel bug).**
    `Redactor.register()` (`redact.ts` :16–21) registers *any* non-empty `env(NAME)` value for
    substring replacement, with no length floor. A short or common secret value — a numeric ID, a
    port number (`env(PORT)` = `"3001"`), a single-character flag — causes `redact()` to replace
    *every* occurrence of that substring anywhere in the rendered report, including in completely
    unrelated response fields, silently corrupting report content (e.g. an unrelated
    `body.orderId` that happens to also be `3001` renders as `•••(PORT)`) or masking an assertion's
    real actual/expected values. This is the inverse failure mode of the already-tracked ordering
    gap (P#56) and needs its own fix. Not covered by `redact.test.ts` (all its fixtures use
    long, realistically-unique secret values). Fix: require a minimum length (e.g. ≥ 6 chars,
    configurable) before a value is eligible for substring redaction, and add a regression test
    with a short `require env` value asserting it does *not* redact an unrelated matching
    substring elsewhere in the report.

### P#65

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

65. **CSV data tables silently mis-type, mis-align, and mis-count data (medium-high, novel bug).**
    `parseCsvRows` (`runtime/src/dataTable.ts` :56–64) binds every cell as a raw string with a
    naive `line.split(',')` — no quoted-field support, and no row-length validation. Three distinct
    problems, none documented beyond the "deliberately simple" comment nor tested with a case that
    would expose them: (a) **type loss** — a numeric CSV column (e.g. `qty`) is always bound as a
    string, while a JSON-backed table (`.json`) preserves real types via `JSON.parse`; `expect
    body.qty equals {qty}` against a real JSON response then always fails (`deepEqual(3, "3")` is
    `false`) even when the data genuinely matches, because the matcher's `equals` is type-strict.
    (b) **silent misalignment** — any field containing a comma (a quoted address or name, e.g.
    `"Smith, John",30`) desyncs every subsequent column with no error at all — cells shift into the
    wrong named column silently. (c) **silent row-length mismatch** — a row with fewer cells than
    the header fills the missing ones with `''` instead of erroring, and a row with extra cells
    silently drops them; a single mis-aligned row in a large CSV (the exact "for volume" use case
    SPEC §7.5 describes, less likely to be hand-reviewed than inline rows) produces silently-wrong
    test data rather than a clear "row N has M cells, expected K" error. Fix: either document CSV
    as "unquoted, comma-only, strings-only, exact column count" loudly in SPEC §4.3 with a
    checker/runtime warning on suspicious rows, or support minimal RFC-4180 quoting plus row-length
    validation; regardless, coerce numeric-looking CSV cells so `equals` against a real JSON number
    doesn't silently fail. Add tests for a comma-in-quotes row, a numeric-column-vs-JSON-number
    `equals` case, and a short/long row.

### P#66

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

66. **The checker never validates `api <service>` steps declared inside `session` blocks (medium,
    novel gap).** `checkServices(program, knownServices)` (`checker.ts` :100–112) only walks
    `program.tests`, `program.actions`, and `program.hooks` — `SessionDecl`s live on
    `ConfigFile.sessions`, a separate tree, and neither `cli.ts` nor any checker pass runs a service
    check against a session's step bodies. A typo'd/unknown service name inside `session admin`
    (e.g. `api billng POST /auth/login`) produces zero checker diagnostics and is invisible until
    the session actually executes at runtime — the same class of gap P#57 is fixing for
    `{var}` typos, just for a different reference kind. `checker.test.ts` has dedicated tests for
    services-in-actions and services-in-hooks but none for services-in-sessions — a confirmed,
    demonstrable omission, not a hypothetical. Fix: extend `checkServices` (or add a sibling pass)
    to also walk `ConfigFile.sessions`' step bodies; add a regression test.

### P#67

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN.md`</sub>

67. **`wait until api`'s configured timeout only bounds the polling loop, not any individual poll
    (medium, novel bug).** `execWaitUntilApi` (`interpreter.ts` :643–677) checks its `deadline` only
    *after* each `execApi` call returns — a single slow/hanging endpoint can take up to
    `config.timeouts.step` (default 30s) before the loop even re-checks the deadline, so `wait until
    api` configured with `timeouts.wait: 500` can still block for tens of seconds if one poll hangs,
    silently violating the documented timeout. `wait-until-api.test.ts` only covers the
    "condition never true, all polls fast" path, never a slow/hanging individual poll. Fix: race
    each poll against the remaining time-to-deadline (not just `timeouts.step`), and add a
    regression test with an artificially slow single poll.

### P#68

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

68. **A retried, session-authenticated test's final report shows no evidence the session ever ran
    (medium, novel bug, compounds with P#54's fix).** `SessionCache.shown` (`interpreter.ts`
    :236, :244–247) is a set keyed only by session name, marked the *first* time `ensure()` is
    called for that name — regardless of which retry attempt that call happens on. Because
    `report.html` already only keeps the *last* retry attempt's steps (documented gap, SPEC §4.4),
    a test declared `test "…" as admin retry N` that fails on attempt 1 and passes on attempt 2
    calls `ensure()` twice: attempt 1 consumes `shown` and gets the real steps (then attempt 1's
    entire result is discarded since only the last attempt is kept), and attempt 2 — the one whose
    steps actually survive into the report — gets `steps: []` back. The surviving report shows the
    session's headers took effect but zero step evidence that a login ever happened. Not exercised
    by any test (no test combines `retry` with `as <session>`). Fix belongs alongside P#54's
    remediation: `shown` should track "has this *specific attempt's* report already gotten the
    steps" rather than a permanent per-session-name flag, or the interpreter should splice session
    steps into whichever attempt is the one actually kept. Add a retry+session combination test.

### P#70

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

70. **Minor: `random number`/`random decimal` never validate `from <= to`.** Neither the parser,
    checker, nor `eval.ts` reject `random number 10 to 5`; the reversed range silently produces
    values outside the range a reader would expect rather than a clear authoring error. Low
    priority — add a runtime check ("`to` must be ≥ `from`") next time this area is touched.

### P#72

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

72. **Minor: the redactor mislabels a secret when two `require env` vars share the same value**
    (`redact.ts` :16–21, `register()`'s `if (!this.secrets.has(value)) …` guard). If two different
    vars (or a `require env` var and a coincidentally-equal generated/test value) hold the same
    string, every occurrence renders under whichever name registered first — not a leak, but can
    mislead someone reading the report about which credential is actually in play. Fix: track all
    names registered for a given value (or warn on collision) rather than silently keeping only the
    first.

### P#73

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

73. **Minor: `junit.xml`'s `esc()` doesn't strip XML-invalid control characters** (`reporter/src/
    junit.ts` :33–35 escapes `& < > "` but not C0 control characters other than tab/LF/CR, which
    XML 1.0 forbids outright). A test name or error message that happens to contain one — e.g.
    echoed from a garbled/binary response body in an error — produces a `junit.xml` that is not
    well-formed XML, which some CI JUnit parsers will reject outright rather than degrade
    gracefully. Fix: strip (or `&#xFFFD;`-substitute) disallowed control characters in `esc()`; add
    a regression test with a control character in a test name/error.

### P#74

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

74. **Mechanical publish blockers (all found in-repo, all M2.8).** (a) `packages/cli/package.json`
    still has `"private": true` — `npm publish` refuses outright; the publish tail as currently
    handed off is broken. (b) No `tflw --version`/`-v` — table stakes for a public CLI and the
    first thing a bug report needs; version injected from package.json at bundle time (esbuild
    `--define`). (c) The usage banner leaks internal jargon ("testFlow runner (M2.6: …)") —
    rewrite in user language, no milestone numbering. (d) No `CHANGELOG.md` — P#38/P#45 make
    versioning *promises* (deprecation windows, additive-only freeze) with no artifact to live in;
    create one (Keep-a-Changelog style) with a `0.1.0` entry. (e) **The published tarball ships no
    README and no LICENSE** — the verified `npm pack` result is 2 files (`dist/cli.js` +
    `package.json`); npm only auto-includes README/LICENSE from the *package's own directory*, and
    `packages/cli/` has neither, so the npm package page would render essentially blank. Fix: a
    consumer-facing `packages/cli/README.md` (installed-package view, per P#49) + LICENSE
    copied into the package.

### P#75

<sub>cited from CONTRIBUTING.md, SPEC.md, tflw-tests/CONSTRUCTS.md +1 more · lifted from `PLAN.md`</sub>

75. **`tflw check` ships in 0.1, text-only.** Validate-only command: parse + the full checker
    pipeline (exactly what `run` already executes before running) over given or discovered files,
    teaching diagnostics, exit 0 clean / 2 diagnostics, no execution. The standard DSL contract —
    lint in CI/pre-commit without touching a live API — for ~20 lines of exposure. **Rejected:**
    `--format json` now (a frozen diagnostic JSON schema with zero consumers is a liability;
    additive later when the LSP (M5) is a real consumer), defer-to-0.2 (cheapest item on the list
    for the most standard expectation).

### P#76

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

76. **Editor support at launch: highlight-only VS Code extension.** TextMate grammar + language
    registration for `.tflw`/`tflw.config`, published to the Marketplace on its own cadence
    (P#37 already reserved that lane). No checker integration — squiggles/LSP stay M5.
    A brand-new DSL rendering as plain white text is a real adoption barrier; highlighting alone
    removes most of it for ~a day of work. **Rejected:** grammar-file-in-repo-only (nobody finds
    it), defer-entirely-to-M5 (concedes first impressions for months).
    **Superseded 2026-07-07 — see P#94.** The "squiggles/LSP stay M5" deferral turned out to
    be more conservative than needed: child-process-driven diagnostics (`tflw check --format
    json`, no real LSP) is a well-worn, low-effort pattern, not the heavier LSP-wrapping work M5
    was reserved for — P#94 ships it without waiting for a real LSP consumer to exist.

### P#77

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

77. **TF0xx diagnostic codes are public API: index + stability rule.** The codes print on every
    error but appear **zero** times in SPEC.md. Once published they leak into CI grep filters,
    blog posts, and search queries — impossible to renumber after the fact. SPEC gains a
    diagnostics appendix (code → one-line meaning → tiny example) and the stability promise gains
    a rule: a shipped code is never renumbered or reused; new diagnostics get new codes.
    **Rejected:** stability-rule-only (the index is cheap and is what search lands on), codes-stay-
    informal (retroactively breaking by construction).

### P#78

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

78. **Proxy & TLS, zero-dep (the corporate-QA reality).** Node's fetch ignores
    `HTTP_PROXY`/`HTTPS_PROXY` and hard-fails self-signed staging certs — today both die as an
    opaque `fetch failed`, and corporate QA (the exact target audience) lives behind proxies
    against self-signed staging APIs. Ship three zero-dependency pieces: (1) a per-env config key
    `insecure true` — disables TLS cert verification for the run, explicit and greppable in
    review, with a visible warning in the CLI summary and report header; (2) a "corporate
    networks" README/SPEC section — `NODE_EXTRA_CA_CERTS` for private CAs, `NODE_USE_ENV_PROXY=1`
    on Node ≥ 24, and the Node 22 no-proxy limitation stated honestly; (3) unwrap fetch's error
    `cause` chain into teaching errors (CERT_* → "self-signed/private CA? see `insecure` /
    NODE_EXTRA_CA_CERTS"; ENOTFOUND/ECONNREFUSED → named hints). **Rejected:** undici as a real
    dependency (full per-service proxy/CA support, but reverses P#43's zero-runtime-dep win
    for a need nobody has voiced), docs-only (leaves the self-signed case on a global env var with
    a Node warning).

### P#79

<sub>cited from README.md, SPEC.md · lifted from `PLAN.md`</sub>

79. **Platform bar: Linux/macOS, documented; no Windows CI for 0.1.** README states "tested on
    Linux/macOS; Windows via WSL". Deliberately chosen over the recommended
    ubuntu/windows/macos matrix — accepted trade-off: a slice of the QA audience is conceded
    until demand shows up, and nothing has ever executed tflw on Windows (paths, `.env`, ANSI,
    subprocess e2e tests are all unverified there). The free part lands anyway: `prepack`'s
    `rm -rf` becomes a portable `node -e` removal so future Windows work isn't blocked on line
    one. **Rejected (for now):** 3-OS CI matrix, windows-only addition.

### P#80

<sub>cited from CONTRIBUTING.md, README.md, SPEC.md · lifted from `PLAN.md`</sub>

80. **Repo posture: public, contributions closed initially.** No CONTRIBUTING.md / SECURITY.md /
    issue templates at 0.1 — public source is an npm-trust requirement, a community is not. One
    README line states the posture plainly (source public, issues welcome, PRs not accepted yet)
    so strangers aren't left guessing. npm provenance attestation deferred until publishing ever
    moves to a GitHub Actions workflow — the user runs `npm publish` by hand (Round 7 decision,
    unchanged). **Rejected:** full community-file set + provenance workflow (ceremony ahead of a
    community; reverses the manual-publish decision), skip-even-the-posture-line (ambiguity reads
    as abandonment).

### P#82

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

82. **`tflw init` scaffolds secrets hygiene (restores P#36's original promise).** P#36 promised `.env.example` + `.gitignore` in the scaffold; M2.7 fixed the *docs* to match the
    lesser reality instead of building it. For a tool whose flagship feature is "secrets never
    leak into reports", leaving `.env` committable in its own quickstart is off-message: init now
    also writes `.env.example` (matching the scaffold config's `require env`) and creates/appends
    `.gitignore` with `.env` and `report/`. **Rejected:** keep-init-minimal.

### P#83

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

83. **`tflw fmt` explicitly parked.** A canonical formatter is standard modern-DSL kit
    (gofmt/rustfmt precedent), but the offside-rule grammar already constrains layout and there
    are no external users to drift. Parked in the v2 lot — revisit at M5/M6, where
    source-rewriting machinery lands anyway — recorded so it's a decision, not an oversight.
    **Rejected:** minimal-fmt-in-0.1.

### P#84

<sub>cited from README.md · lifted from `PLAN.md`</sub>

84. **Checkout usability: a plain `npm run build` must produce the same portable artifact `npm
    publish` would ship (found 2026-07-06, ahead of M2.8 work, via a direct user question).** The
    repo can go public (P#48) before `npm publish` ever happens — M2.7's push and publish are
    two separate, user-triggered steps with nothing sequencing them. Checked whether a stranger
    cloning the public repo *before* an npm release existed would have any working path to run
    `tflw`: they would not have. `packages/cli`'s own `"build"` script was a plain `tsc` compile
    (thin, per-file output, importing `@tflw/lang`/`runtime`/`reporter` as bare specifiers) while the
    real, portable, zero-runtime-dependency artifact (P#43's esbuild bundle) was only ever
    produced by `prepack`, which nothing but `npm pack`/`npm publish` invokes. The `tsc` output
    happened to run at all only because of incidental npm-workspace symlink hoisting into the
    monorepo's own root `node_modules` — it would not survive being copied or installed outside the
    workspace, and nothing documented or tested this path either way. Fix: `packages/cli`'s
    `"build"` script now runs the same esbuild bundle `prepack` uses (`"build": "npm run bundle"`,
    and `"bundle"` itself now cleans `dist/` first so there's never a stale mixed tsc+bundle output
    directory); `prepack` reuses `"build"` instead of duplicating the bundle command. So
    `git clone` → `npm install` → `npm run build` now always produces the exact self-contained
    `dist/cli.js` a registry install would give — runnable by direct path
    (`node packages/cli/dist/cli.js run`) or pulled into another project with zero registry
    involvement via `npm install --no-save file:<path-to>/packages/cli` (verified working end-to-end;
    plain `npm link` was tried first and rejected — it needs global install permissions this
    environment doesn't have, `file:` doesn't). No new CLI surface, no new milestone: this closes
    drift between "build for development" and "build for distribution" that had no reason to exist,
    and `packages/cli/test/e2e.test.ts` (already builds the workspace, then spawns `dist/cli.js` from
    a separate scratch directory) now exercises exactly this checkout-and-run path as its regression
    test, no new test needed. README's "Contributing" section gained a "using this checkout without
    npm" subsection with both invocation forms. **Rejected:** docs-only fix (leaves an accidental,
    workspace-symlink-dependent mechanism as the public story — untested and liable to silently break
    the moment workspace hoisting changes); a separate dev-only bin shape (two artifacts to keep in
    sync for zero benefit — P#43's entire point is that there's only one shape of the tool);
    documenting `npm link` as the primary path (works in principle but depends on global npm
    write permissions / a Node version manager that not every machine has — `file:` has no such
    dependency and was the one actually verified here).

### P#86

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

86. **`report.html` now shows every `retry` attempt's evidence, not just the final one (closes
    P#46's documented-not-gating gap / SPEC §4.4's known gap); plus two SPEC-only
    clarifications found in the same pass.** `TestResult` gains an optional `attempts:
    AttemptResult[]` (present only when more than one attempt actually ran — a non-retried test's
    shape is untouched); `runTest`'s retry loop now accumulates each attempt's `{attempt, ok,
    durationMs, steps, error?}` instead of overwriting a single `result` variable. `report.html`
    renders every failed prior attempt as a collapsed native `<details>` block (no JS) above the
    final attempt's already-visible steps, each carrying its own fail/pass badge, so a flaky pass
    reads as "attempt 1 failed, attempt 2 failed, attempt 3 passed" rather than a bare badge with
    no trail. `junit.xml`'s existing `flaky` `<system-out>` line gains the attempt count when the
    data is available, falling back to its old fixed text otherwise — kept summary-only by design;
    JUnit's schema has no natural home for step-level evidence, and report.html is already that
    artifact. Also documented (no behavior change): `before file`/`after file` hooks execute in
    their own isolated scope, never shared with any test's scope (SPEC §4.2) — a `let` bound there
    can never be read by a test, only a same-scope `before`/`after` hook can share bindings; and
    `unique(...)`'s run-wide counter keeps advancing across a test's own retry attempts while
    `random`-family values replay identically per attempt (SPEC §7.2) — anything a retry needs to
    reuse identically (an idempotency key, a namespace) must be `random`, never `unique`, or a
    "successful" retry will silently target different data than the attempt it's supposedly
    retrying. **Rejected:** changing junit.xml's `<testcase>` shape to carry per-attempt detail
    (CI JUnit parsers assume the standard schema; report.html is the narrative-evidence artifact,
    junit.xml stays the CI-summary artifact); mining the existing `step:end` event stream instead
    of changing `TestResult` (nothing persists that stream today — the report is built from
    `TestResult[]` alone, so the fix has to live in the data model those types describe, not bolt
    a second read path onto events that already exist for a different purpose).

### P#91

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

91. **`--verbose` step-level console logging + always-on live failure diff — first two of the
    four `/grill-me` UX/tooling tracks (2026-07-07), scoped alongside report.html tabs and the
    VS Code extension.** `packages/cli/src/cli.ts`'s live ticker (`liveEmit`, formerly built only
    when `color` was true) previously showed nothing but a bare `✓/✗ name` line per test, and only
    in an interactive TTY — a piped/CI run showed *nothing* live at all, and even interactively a
    failure gave zero detail without opening `report.html`. Two independent, additive changes:
    - **Always-on failure diff (no flag):** `formatEvent`'s `test:end` branch now always prints a
      failing test's `✗ name` line plus each failing step's already-capped/subset-aware `detail`
      (gap #8's `truncate()`/`subsetMismatches()`, already baked into `StepResult.detail` — no new
      diff logic needed), regardless of `--verbose` or TTY color. A *passing* test's tick stays
      gated on `color`/`--verbose` exactly as before, so a plain CI/piped green run stays exactly
      as terse as it always was (verified: `renderCliSummary`'s own end-of-run recap already
      showed this same per-failing-step detail — that part wasn't a real gap, only the *live*
      mid-run ticker was silent on it).
    - **`--verbose`:** consumes the `step:end` event (`StepResult.kind`/`detail`/`durationMs`, no
      new computation) to print a `test:start` header line plus one indented line per step, pass
      or fail. No `-v` short form — `-v` is already `--version`. Under `--workers > 1`, per-step
      lines from concurrently-running files would interleave illegibly (no file id on any
      `RunEvent`, and `runWithConcurrency` is a real in-process concurrent pool) — so in that
      combination only, each file's worker gets its own `bufferedEmit` sink that collects lines and
      flushes them as one contiguous block once that file's `runProgram` resolves; the shared live
      `liveEmit` is used for everything else (single worker, or non-verbose at any worker count).
      Both sinks share one `formatEvent(ev, color, verbose)` pure mapper so live and buffered output
      stay in lockstep.
    4 new tests in `packages/cli/test/e2e.test.ts` (all spawning the real built `dist/cli.js`):
    live diff visible with `--no-color`+no `--verbose`; a passing test still produces exactly one
    mention of its name (proving no live-tick duplicate was added on the terse path); `--verbose`'s
    per-step line format against a 4-step test; `--verbose --workers 2` against a deliberately
    slow vs. fast file pair, asserting the two files' line ranges never interleave. All 28
    pre-existing cli tests + 133 runtime + 146 lang + 7 reporter tests stayed green (32 cli tests
    total after the 4 new ones).

### P#92

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

92. **report.html: a collapsible per-file sidebar tree + per-test tabs — third of the four
    `/grill-me` UX/tooling tracks (2026-07-07).** Every test used to render as one flat vertical
    `<section>` in document order — fine at a handful of tests, unwieldy once a suite has 77+ tests
    across 23 files (as testFlow-tests' own report already does). `packages/reporter/src/html.ts`
    gains a `TestSlot` (id + file + the `TestResult`) computed once and shared by both a new
    sidebar (`renderSidebar`/`renderFileGroup`/`renderTestLink`) and `<main>`'s existing per-test
    panels (`renderTest`, now also carrying `id`/`data-file` and an `active` class). Grouping key is
    the new optional `TestResult.file` field (`types.ts`) — optional, not required, so every
    existing fixture/report built directly against `TestResult` across `runtime`/`reporter`'s own
    unit tests keeps compiling and rendering unchanged (groups under a `"(no file)"` fallback); the
    real value is stamped once, in `cli.ts`'s worker callback, by mapping each file's `report.tests`
    with `file: relative(cwd, file)` after `runProgram` returns — deliberately not threaded through
    `RunOptions`/the interpreter, since it's a display concern only, not something the interpreter
    itself needs to know.
    - Considered a pure-CSS `:checked`-hack tab UI (keeps report.html JS-free) but rejected it —
      can't do "default-select the first failing test" or a live filter box, which are the two
      things that actually matter once a suite is this size. Went with a small inline `<script>`
      instead (`SCRIPT` in `html.ts`): still one self-contained file (no external requests, opens
      via `file://` unchanged), just no longer JS-free.
    - Default state: a file group with any failing test starts expanded (`<details open>`) and
      shows a red dot + failure count; an all-passing group stays collapsed with a green dot. The
      first failing test's panel is active on load; an all-green run defaults to the first file's
      first test. A text filter + an All/Failed/Passed status toggle narrow the sidebar tree live.
    - `@media print` forces every `.test` panel visible and hides the sidebar, so printing/PDF
      export isn't affected by which tab happened to be open.
    8 new tests: 5 in `packages/reporter/test/html.test.ts` (file-group order/membership, open/
    collapsed + ok/fail state, default-active-section for both a-failure and all-green reports, the
    `"(no file)"` fallback, sidebar/script markup presence) plus fixing 1 pre-existing exact-markup
    test (new `id`/`data-file` attributes on `<section>`) and 1 pre-existing `cli/test/e2e.test.ts`
    regex (`<section class="test[^"]*">` → `[^"]*"[^>]*>`, to tolerate the new attributes). All
    146 lang + 133 runtime + 12 reporter (7→12) + 32 cli tests stayed green. Manually verified in a
    real Chromium tab (Playwright MCP) against testFlow-tests' actual 77-test/23-file report:
    default expand/collapse, click-to-switch between tests (including across file groups),
    text-filter narrowing, and the Failed/Passed status toggle all worked as designed — zero
    console errors beyond an unrelated browser-requested `favicon.ico` 404.

### P#93

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

93. **`tflw docs [topic]` — fourth of the four `/grill-me` UX/tooling tracks (2026-07-07).** A
    static cheatsheet generated from SPEC.md at build time, not hand-maintained separately and not
    parsed live at runtime (SPEC.md isn't shipped in the npm package). New
    `packages/cli/scripts/gen-docs.mjs` exports a pure `parseSpecToTopics(text, aliases?)`
    (no file I/O) that walks SPEC.md's `##`/`###` headings, strips trailing status emoji
    (✅/🔧/🔮) and `(P#...)`/`(TFLW-GAPS.md ...)` parentheticals and leading `N`/`N.M` numbering
    from the title, and collects each heading's own body text (up to the next heading of either
    level — a `##` parent with `###` children only gets its own intro paragraph as a topic, the
    children become their own separate topics). Topic slugs auto-derive from the heading text
    (kebab-cased, backticks stripped, only the part before an em-dash used for slugging so e.g.
    "Partial-object matching — `matches subset {...}`" slugs from just "Partial-object matching");
    a small `ALIASES` table (5 entries: `config`, `subset`, `quantifiers`, `matchers`, `events`)
    covers the handful of headings whose literal-text slug wouldn't be what a user actually types —
    everything else (mostly single backticked keywords like `retry`/`capture`/`let`) needed no
    help. The script's top-level file-read/write only runs when invoked directly
    (`process.argv[1] === fileURLToPath(import.meta.url)` guard), so a test can import
    `parseSpecToTopics` and exercise it against a small fixture string instead of the real
    ~800-line SPEC.md. Output is `packages/cli/src/docs-data.generated.ts` (gitignored, not
    source-committed) — wired into `pretest`/`predev`/`bundle` (which `prepack` already runs) so it
    regenerates automatically and can never drift from the SPEC.md that produced it.
    `docsCommand` in `cli.ts`: no topic lists every slug; a valid topic prints its title (underlined
    with `=`) + body; an unknown topic is a usage error (exit 2) reusing `@tflw/lang`'s existing
    `suggest()` (already public via `export *` from `diagnostic.ts` — no lang API change needed) for
    a "did you mean" hint, same mechanism the checker already uses for typo'd variables/sessions.
    6 new unit tests in `packages/cli/test/gen-docs.test.ts` (fixture-based: topic extraction,
    alias application, parent/child body-splitting, custom-alias-table support, no-topic-for-
    childless-empty-parent, `slugify`); 3 new e2e tests in `e2e.test.ts` against the real built
    `dist/cli.js` (topic listing, a real topic's content, the did-you-mean usage error). All 146
    lang + 133 runtime + 12 reporter + 41 cli tests (32→41) stayed green; `tsc --noEmit` clean.

### P#94

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

94. **VS Code extension: diagnostics + snippets + run — the last of the four `/grill-me`
    UX/tooling tracks (2026-07-07), explicitly supersedes P#76's "highlight-only in v0.1,
    squiggles/LSP wait for a real LSP consumer" deferral.** Not a real LSP (no hover/completion/
    go-to-def) — child-process-driven diagnostics + snippets + a run CodeLens, the same low-effort
    pattern most non-LSP editor extensions use. Two prerequisite CLI additions in `packages/cli/
    src/cli.ts`, both additive (no change to either command's existing default output):
    - `tflw check --format json <file>`: `loadAndValidate` gained an optional `onFileDiagnostics`
      callback parameter — when given, a per-file diagnostic batch (the common case: a syntax/
      checker error in the `.tflw` file itself) is handed to the callback instead of
      `renderDiagnostics`+stderr. `checkCommand`'s new json branch collects into an array and
      prints it as JSON, still returning the same exit code (0/2) as the text mode. Deliberately
      scoped: a broken `tflw.config` or unknown session service (config-level, not this-file's
      problem) still prints text to stderr and returns exit 2 with an empty JSON array on stdout —
      out of scope for a per-file editor check, not worth the complexity of representing every
      failure mode structurally for a v1.
    - `tflw run <file> --only "<exact test name>"`: `--tag` alone can't target one test (tags
      aren't required/unique). Filters `program.tests` by `t.name.value === args.only`, composing
      with `--tag` as AND (both must match) rather than treating them as mutually exclusive — no
      real reason to forbid combining them. A match-count-zero `--only` is a hard usage error
      (P#46), same posture as an unmatched `--tag`.

    Extension itself (`packages/vscode`), previously grammar-only with zero runtime code:
    - `src/lib.ts` (new): every piece of vscode-*independent* logic — `findProjectRoot` (walks up
      for the nearest `tflw.config`, the project's cwd for `tflw check`/`tflw run`),
      `resolveTflwBin` (prefers `node_modules/.bin/tflw`, falls back to a bare `tflw` on PATH),
      `spanToZeroBasedRange` (SPEC.md's 1-based line/column → VS Code's 0-based `Position`),
      `parseTestDeclarationLine` (regex-based `test "..."` matching + `\"`/`\\` unescaping, for
      CodeLens positioning — deliberately not a real parse, since this is editor-only positioning,
      not a correctness-sensitive check). Factored out specifically so it's unit-testable: `vscode`
      isn't a real installable npm package (only its *types* are, via `@types/vscode`) — the real
      module only exists inside a running extension host, so anything importing it can't run under
      a headless `node --test`.
    - `src/extension.ts` (new): thin glue over `lib.ts` — `activate()` wires
      `onDidSaveTextDocument`/`onDidOpenTextDocument` to spawn `tflw check --format json` and
      publish a `vscode.DiagnosticCollection`; a `TflwCodeLensProvider` places "▶ Run test"/
      "▶ Run file" above every `test "..."` line, both sending a command to a shared "tflw"
      integrated terminal (`--only` for the former, plain `tflw run <file>` for the latter).
      `tflw.config` is excluded from the diagnostics path (`doc.fileName.endsWith('.tflw')`) since
      `check --format json` expects a *test* file, not the declaration-only config dialect.
    - `snippets/tflw.json` (new): 7 snippets (`test`, `expect`, `session`, `before`/`after`
      each-scope and file-scope hooks, `with each`), contributed declaratively — no code.
    - Bundling: `scripts/bundle.mjs` (new) — esbuild, forced to CommonJS via a `.cjs` extension
      (`dist/extension.cjs`) regardless of the package's own `"type": "module"` (used for the
      tsx-run test suite), since VS Code's classic extension-host loader expects a `require()`-able
      module; `vscode` marked `external` (supplied by the host at runtime, never a real dependency
      to bundle). `main`/`activationEvents: ["onLanguage:tflw"]` added to `package.json`.
    - Packaging gotcha hit and fixed: `vsce package`'s default dependency-bundling walk followed
      this monorepo's hoisted `node_modules` workspace symlinks and pulled in **the entire
      repository** (671 files, 27MB, including a stray `.env` vsce correctly refused to ship) —
      irrelevant for a package with zero runtime npm dependencies (everything is esbuild-bundled
      into one file). Fixed with `vsce package --no-dependencies` (new `npm run package` script) +
      an explicit `"files"` allowlist in `package.json` (`dist`, `syntaxes`, `snippets`,
      `language-configuration.json`, `LICENSE`) replacing the old `.vscodeignore` (vsce refuses to
      combine both strategies) — the correct, not just expedient, fix for a fully-bundled extension.
    12 new unit tests in `packages/vscode/test/lib.test.ts` (project-root walking, binary
    resolution incl. the win32 `.cmd` filename case, span math incl. a floor-at-zero edge case,
    test-name parsing incl. escape decoding) — the 2 pre-existing grammar tests stayed green
    alongside them (14 total). 5 new e2e tests for the two CLI flags in `packages/cli/test/
    e2e.test.ts` (structured diagnostics on a real error, empty array on a clean file, unsupported
    `--format` value rejected, `--only` runs exactly one test, `--only` matching nothing is a usage
    error). Manually verified beyond unit tests, on the actual installed VS Code on this machine
    (`code --install-extension`, real `vsce package --no-dependencies` .vsix): the extension
    activates in the real extension host with zero errors (confirmed via `~/.config/Code/logs/*/
    windowN/exthost/exthost.log`, twice, in two independent sessions), and `tflw check --format
    json` against a fixture file with a deliberate typo returns the exact diagnostic the extension
    would consume. Screen-capture verification (squiggles/CodeLens actually rendering) was
    attempted but blocked by this machine's ImageMagick policy (`coder rights="none" pattern="*"`)
    — a system security policy, not touched — so the final visual link (does VS Code actually
    *render* the diagnostic/CodeLens once handed valid data) is unverified by this session and
    flagged for the user to spot-check themselves; the extension is already installed on this
    machine for that purpose.

### P#96

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

96. **Multi-session opt-in per test — `test "..." as admin, userA` — closes `TFLW-GAPS.md` gap
    #7.** Sourced from testFlow-tests' gap-hunting backlog (M5, 2026-07-07): only one identity
    could be opted into via session sugar, so every scenario needing two-plus identities in one
    test (a cross-user authz check, an admin acting alongside a shopper) fell back to an inline ad
    hoc login for every identity but one. Comma-separated list, same grammar shape as `require env
    A, B, C` (`parseRequire`) — `parseTest` now loops on `comma` tokens after the first `ident`
    following `as`. `TestDecl.session: string | null` → `TestDecl.sessions: readonly string[]`
    (empty array = anonymous); every AST golden fixture's `TestDecl` node changed shape as a
    result (mechanical rename, regenerated via `UPDATE_GOLDEN=1`, diffed to confirm nothing else
    moved).

    **Semantics — "independent, unrelated sessions," not a merge/compose model:** each opted-into
    session's headers and cookie jar fold into the test's starting state in declared order, a
    **later-listed session winning any header/cookie-name conflict against an earlier one** — the
    same "later source replaces" rule the existing config→session→jar→per-step precedence chain
    (§3.3) already followed, just extended one level. In the overwhelmingly common case this never
    actually collides (different sessions are normally different auth transports — a bearer header
    vs. a cookie), so the rule mostly exists for completeness, not because conflicts are expected.
    `checkSessions` (TF028) now loops per name, emitting one diagnostic per unknown name rather
    than aborting the whole `as` list on the first bad one. `CookieJar` gained `mergeFrom(other)`
    (last-call-wins per cookie name) since `clone()` alone only ever handled one source jar.

    **Splice-owner resolution (P#53) extended to per-session-*name*, not per-test:**
    `findSessionUsages` now emits one `{session, localIndex}` entry per name a case opts into
    (previously one entry per case); the CLI's existing up-front, sorted-file-order
    smallest-global-index-wins precompute (`sessionSpliceOwners: Map<string, number>`) needed no
    structural change at all — it was already generic over "however many usages a case
    contributes." `runProgramInner` now builds a `ReadonlyMap<string, boolean>` of per-name
    ownership per case (`kase.test.sessions.map(name => [name, owners.get(name) === globalIndex])`)
    instead of one boolean; `runTest`/`runTestAttempt` thread that map through instead of a single
    `isSessionOwner`, falling back to `SessionCache.claimShown(name)` per name when ownership
    wasn't precomputed (single-`runProgram`-call callers, e.g. test helpers). A test can therefore
    own one opted-in session's step-splice without owning another's, if some other test already
    claimed that other name first — proven directly by a new CLI e2e test extending P#53's
    own concurrency-determinism fixture to three files with *overlapping* session opt-ins
    (`a` as `auth1`; `b` as `auth1, auth2`; `c` as `auth2`), asserting each name's owner stays
    identical at `--workers 1` vs. `--workers 3`.

    23 new/updated tests: 1 new parser golden fixture (`multi-session`) + 1 new invalid-syntax
    fixture (`trailing-comma-session-list`, exercising the same dangling-comma error `parseRequire`
    already had) + 4 new `checkSessions` unit tests (accepts several known names; flags only the
    bad name(s) among several, one diagnostic each) + 4 new runtime tests in `sessions.test.ts`
    (both sessions' headers/cookies land on one request; later-listed wins a header conflict, and
    reversing the `as` order flips the winner too — confirms it's genuinely opt-in order, not
    config declaration order; each session in a multi-opt-in still shown exactly once,
    independently per name; an unknown name among several valid ones still fails clearly) + 1 new
    CLI e2e test (above). All existing suites stayed green throughout: 157/157 lang, 138/138
    runtime (was 134, +4), 12/12 reporter, 47/47 cli (was 46, +1), 12/12 vscode — 366 total, 0
    regressions. SPEC §3.3 and §4.1 updated with the multi-session prose; `GRAMMAR.md`'s (already
    stale/unmaintained — missing `retry`/`with each` too) `TestDecl` line updated for consistency
    regardless.

### P#99

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN.md`</sub>

99. **M9 — Auth: session refresh-on-401 + TTL, `oauth2` session sugar, mTLS client certs** —
    cluster 1 of the enterprise-readiness arc (`PLAN_ENTERPRISE.md`, a `/grill-me` session,
    2026-07-18, enterprise decisions 1–3/13/14). The arc **displaces M3 (browser half)** as tflw's next work
    (enterprise decision 2) and proceeds in a fixed 6-cluster ping-pong cadence against
    testFlow-tests (enterprise decision 14); this is cluster 1 of 6. Three sub-features, all
    additive grammar/runtime, no breaking change:

    **(a) Session refresh-on-401 + TTL (enterprise decision 3a).** The real pain this closes:
    M14's session cache ran a session's steps *at most once per run* (P#42) and cached
    forever on success — correct for a login that never expires mid-run, wrong the moment a
    session's credential has a real TTL (an OAuth2 access token, a short-lived JWT). `EvalCtx`
    gains `sessionNames: readonly string[]` (the test's own `as <session>` list, `[]` for an
    anonymous test/action call) so an `ApiStep` that comes back `401` knows which session(s) are
    even eligible to refresh — a `401` on an anonymous test, or one whose opted-in sessions are
    already exhausted, is never treated as refreshable. `SessionOutcome` gains an optional
    `expiresAt: number`; `SessionCache.ensure()` now checks `Date.now() >= cached.expiresAt` before
    returning a memoized promise, treating expiry exactly like a cache miss (a plain header-block
    session with no TTL concept never sets `expiresAt`, so its old cache-forever behavior is
    unchanged). A new `SessionCache.invalidate(name)` clears one session's memo on demand. On a
    `401`, `execSteps` now calls a new `refreshSessions(ctx, ctx.sessionNames, …)`: invalidates and
    re-establishes each opted-in session in declared order, mutates the test's live
    `sessionHeaders`/`cookieJar` in place, records synthetic `header`-kind evidence steps in the
    report (so a manual QA sees "session re-established" in the timeline, not just a mysteriously
    passing retry), and retries the failed request **exactly once** — bounded, no infinite
    refresh↔401 loop even if the credential is permanently bad. If the re-establish attempt itself
    fails, the original `401` stands and fails the test with the refresh attempt's own evidence
    attached, never a silent swallow.

    **(b) mTLS client certs (enterprise decision 3b).** Per-`env` `cert "…"` / `key "…"` config
    keys (new `CertDecl`/`KeyDecl` AST nodes, mirroring `WebDecl`'s `parseString`-based shape) —
    `ResolvedConfig.mtls: { certPath, keyPath } | null`, rejected at config-resolve time if only
    one of the pair is set (checked once both `defaults` and `env` blocks are merged, since the
    pair may legally be split across them — a `cert` in `defaults` shared by every env, `key` only
    in one `env`, resolves fine). Node's global `fetch` has no per-request client-cert hook, so the
    mTLS path alone routes through a real, narrowly-scoped **`undici`** dependency (`Agent` +
    `fetch` with a `dispatcher`) — every other request in the codebase is completely untouched,
    still the plain global `fetch`. Cert/key file contents are read once per run and cached by
    resolved path pair (`loadMtlsCreds`), not re-read per request. Reusing §3.5's
    `NODE_EXTRA_CA_CERTS`/`NODE_TLS_REJECT_UNAUTHORIZED` story for the mTLS path surfaced a real
    Node/undici gotcha along the way: both env vars are read only once, at first TLS-context
    creation, by Node's global `fetch` and by a naively-configured `undici.Agent` — a value set or
    changed mid-process (exactly `insecure`'s own reference-counted toggle, §3.5) would silently
    have no effect on an mTLS connection. Fixed proactively via a `mtlsConnectOptions()` helper
    that re-reads both env vars fresh on every connection — the mTLS path is now arguably more
    robust on this specific axis than the pre-existing plain-fetch path, not just at parity with
    it. Proven end-to-end against a real local CA + SAN-bearing server cert + client cert, all
    `openssl`-generated in the test's own `before()` hook (no fixtures committed) — modern Node TLS
    rejects a CN-only cert with `ERR_TLS_CERT_ALTNAME_INVALID`, so the server cert needs a real
    `subjectAltName` extension, not just a `CN`.

    **(c) `oauth2` session sugar (enterprise decision 3c), built on top of (a).** `session <name>
    oauth2` (new `Oauth2SessionConfig` on `SessionDecl`, mutually exclusive with a hand-written
    body — the parser branches on an `oauth2` keyword right after the session name) — `token url`,
    `client id`, `client secret`, optional `scope`, every field a `Value` so `env(...)` works.
    `runOauth2Session` POSTs a standard form-urlencoded client-credentials grant
    (`grant_type=client_credentials&client_id=…&client_secret=…&scope=…`), reads `access_token`
    (required, fails clearly if absent) and `expires_in` (optional — no `expires_in` means no TTL,
    the token is cached exactly like a hand-written session), and sets `expiresAt` with a safety
    margin (`min(2s, 50% of expires_in)` shaved off the end) so a request that lands right at the
    boundary refreshes proactively rather than racing a real `401`. Zero new redaction code needed:
    `client secret`'s `env(...)` value is auto-registered by the existing eager
    `config.requiredEnv` pre-registration (P#56), so it's masked in the token-request
    evidence from the very first step, same as any other secret.

    **Bundling fallout (undici, enterprise decision 13):** esbuild's ESM bundle output couldn't absorb
    undici's CJS internals — undici's own source has `require()` calls inside function bodies
    (lazy/conditional), which esbuild can't hoist into static ESM `import`s; bundled into ESM
    output they became a shim that throws `Dynamic require of "node:assert" is not supported` at
    runtime, breaking the CLI outright. Fixed by switching `packages/cli`'s bundle to CJS output
    (`dist/cli.cjs`, not `dist/cli.js` — the `.cjs` extension is required because the package
    itself is `"type": "module"`) — CJS has no such restriction, `require` is native and
    synchronous there. `package.json`'s `bin` field and every hardcoded `dist/cli.js` reference
    across tests/docs/comments updated to `dist/cli.cjs`; `package-lock.json` regenerated to match.
    `packages/runtime/package.json` gains `undici` as a real `dependencies` entry — this does not
    reverse P#43's zero-runtime-dependency promise for the *published* `tflw` package,
    since only the bundled CLI artifact is ever published (never `@tflw/runtime` standalone); §15
    updated to say so explicitly rather than leave the older "essentially zero runtime deps"
    phrasing overclaiming again.

    75 new/updated tests, all suites green throughout: **169/169 lang** (+12 — grammar/golden/
    checker fixtures for `oauth2`/`cert`/`key`), **162/162 runtime** (+24 — 4 refresh-on-401 cases
    in `sessions.test.ts`, 7 in the new `oauth2-session.test.ts`, 6 in the new `mtls.test.ts`, plus
    supporting fixture/support-file updates), **12/12 reporter** (unchanged), **52/52 cli** (+1 —
    the esbuild-format regression surfaced and fixed the CLI's own `dist/cli.cjs` rename), **12/12
    vscode** (unchanged) — 407 total, 0 regressions.

### P#99a

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/tests/api/admin/tickets.tflw +2 more · lifted from `PLAN.md`</sub>

    **(a) Session refresh-on-401 + TTL (enterprise decision 3a).** The real pain this closes:
    M14's session cache ran a session's steps *at most once per run* (P#42) and cached
    forever on success — correct for a login that never expires mid-run, wrong the moment a
    session's credential has a real TTL (an OAuth2 access token, a short-lived JWT). `EvalCtx`
    gains `sessionNames: readonly string[]` (the test's own `as <session>` list, `[]` for an
    anonymous test/action call) so an `ApiStep` that comes back `401` knows which session(s) are
    even eligible to refresh — a `401` on an anonymous test, or one whose opted-in sessions are
    already exhausted, is never treated as refreshable. `SessionOutcome` gains an optional
    `expiresAt: number`; `SessionCache.ensure()` now checks `Date.now() >= cached.expiresAt` before
    returning a memoized promise, treating expiry exactly like a cache miss (a plain header-block
    session with no TTL concept never sets `expiresAt`, so its old cache-forever behavior is
    unchanged). A new `SessionCache.invalidate(name)` clears one session's memo on demand. On a
    `401`, `execSteps` now calls a new `refreshSessions(ctx, ctx.sessionNames, …)`: invalidates and
    re-establishes each opted-in session in declared order, mutates the test's live
    `sessionHeaders`/`cookieJar` in place, records synthetic `header`-kind evidence steps in the
    report (so a manual QA sees "session re-established" in the timeline, not just a mysteriously
    passing retry), and retries the failed request **exactly once** — bounded, no infinite
    refresh↔401 loop even if the credential is permanently bad. If the re-establish attempt itself
    fails, the original `401` stands and fails the test with the refresh attempt's own evidence
    attached, never a silent swallow.

### P#99b

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

    **(b) mTLS client certs (enterprise decision 3b).** Per-`env` `cert "…"` / `key "…"` config
    keys (new `CertDecl`/`KeyDecl` AST nodes, mirroring `WebDecl`'s `parseString`-based shape) —
    `ResolvedConfig.mtls: { certPath, keyPath } | null`, rejected at config-resolve time if only
    one of the pair is set (checked once both `defaults` and `env` blocks are merged, since the
    pair may legally be split across them — a `cert` in `defaults` shared by every env, `key` only
    in one `env`, resolves fine). Node's global `fetch` has no per-request client-cert hook, so the
    mTLS path alone routes through a real, narrowly-scoped **`undici`** dependency (`Agent` +
    `fetch` with a `dispatcher`) — every other request in the codebase is completely untouched,
    still the plain global `fetch`. Cert/key file contents are read once per run and cached by
    resolved path pair (`loadMtlsCreds`), not re-read per request. Reusing §3.5's
    `NODE_EXTRA_CA_CERTS`/`NODE_TLS_REJECT_UNAUTHORIZED` story for the mTLS path surfaced a real
    Node/undici gotcha along the way: both env vars are read only once, at first TLS-context
    creation, by Node's global `fetch` and by a naively-configured `undici.Agent` — a value set or
    changed mid-process (exactly `insecure`'s own reference-counted toggle, §3.5) would silently
    have no effect on an mTLS connection. Fixed proactively via a `mtlsConnectOptions()` helper
    that re-reads both env vars fresh on every connection — the mTLS path is now arguably more
    robust on this specific axis than the pre-existing plain-fetch path, not just at parity with
    it. Proven end-to-end against a real local CA + SAN-bearing server cert + client cert, all
    `openssl`-generated in the test's own `before()` hook (no fixtures committed) — modern Node TLS
    rejects a CN-only cert with `ERR_TLS_CERT_ALTNAME_INVALID`, so the server cert needs a real
    `subjectAltName` extension, not just a `CN`.

### P#99c

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

    **(c) `oauth2` session sugar (enterprise decision 3c), built on top of (a).** `session <name>
    oauth2` (new `Oauth2SessionConfig` on `SessionDecl`, mutually exclusive with a hand-written
    body — the parser branches on an `oauth2` keyword right after the session name) — `token url`,
    `client id`, `client secret`, optional `scope`, every field a `Value` so `env(...)` works.
    `runOauth2Session` POSTs a standard form-urlencoded client-credentials grant
    (`grant_type=client_credentials&client_id=…&client_secret=…&scope=…`), reads `access_token`
    (required, fails clearly if absent) and `expires_in` (optional — no `expires_in` means no TTL,
    the token is cached exactly like a hand-written session), and sets `expiresAt` with a safety
    margin (`min(2s, 50% of expires_in)` shaved off the end) so a request that lands right at the
    boundary refreshes proactively rather than racing a real `401`. Zero new redaction code needed:
    `client secret`'s `env(...)` value is auto-registered by the existing eager
    `config.requiredEnv` pre-registration (P#56), so it's masked in the token-request
    evidence from the very first step, same as any other secret.

### P#100

<sub>cited from CHANGELOG.md · lifted from `PLAN.md`</sub>

100. **Fix: `parseConfig()` hang/OOM on a malformed `require env` continuation** — found dogfooding
    M22 in testFlow-tests: `require env A, B,\n  C, D` (a trailing comma before the newline —
    `require env` has no line-continuation support) hung the CLI, and on a second attempt drove
    Node to `FATAL ERROR: Reached heap limit`. Root cause: `parseRequire()`'s comma loop fails
    cleanly on the dangling continuation (an `expect('ident', …)` diagnostic, no crash there), but
    the orphaned indented continuation line (`  C, D`) leaves a stray `dedent` token that
    `parseConfig()`'s own top-level recovery loop then gets stuck on forever. `synchronize()`
    deliberately never consumes a `dedent` it's already sitting on (nested blocks consume their
    own — by design, per `parse()`'s own comment on this exact hazard), so every other top-level/
    block-level recovery loop in `parser.ts` (`parse()`, `parseBlock()`, `parseConfigEntries()`,
    `parseSessionBlock()`, `parseOauth2SessionConfig()`, `parseApiHeaders()`, `parseWaitUntilBody()`,
    `parseDataTable()`) independently guarantees forward progress with `if (this.pos === before)
    this.advance();` after calling `synchronize()`. `parseConfig()` alone was missing this guard —
    a plain oversight, not a deliberate asymmetry between the two grammar entry points (`parse()`
    for `.tflw` files, `parseConfig()` for `tflw.config`). Fixed by adding the identical guard.
    Deliberately did **not** add line-continuation support to `require env` itself — that's a
    feature question (unclear if worth the grammar complexity vs. just documenting one-line-only),
    out of scope for a crash fix; the parser now reports three bounded diagnostics (TF010 + two
    TF022s) and recovers to keep parsing the rest of the file, instead of hanging. New golden
    fixture `config-errors/require-env-trailing-comma-continuation` (`packages/lang/test/
    fixtures.ts`) pins this down — its second `env` block only parses if recovery genuinely resumes
    normal parsing, not just that the loop exits. 409/409 lang+runtime+reporter+cli+vscode tests
    green (+2 over P#99's 407, both from this fixture).

### P#101

<sub>cited from CHANGELOG.md · lifted from `PLAN.md`</sub>

101. **M10 — Safety/redaction: `allow hosts`, `--forbid-insecure`, `evidence` levels, `redact`
    fields** — cluster 2 of the enterprise-readiness arc (`PLAN_ENTERPRISE.md`, decisions 5/9/14),
    immediately following cluster 1 (P#99). Four sub-features, all additive grammar/
    runtime, no breaking change:

    **(a) `allow hosts "…"` host allowlist (enterprise decision 9).** New `AllowHostsDecl` AST
    node (`allow` added to `CONFIG_KEYS`, dispatches to `parseAllowHostsDecl` — `allow`, a
    required `hosts` keyword, then a comma-separated list of host strings, mirroring
    `parseTimeoutDecls`'s comma-loop shape). Unlike `insecure`/`workers` (override — env wins),
    `allow hosts` **accumulates** across `defaults` + `env`, the same push semantics `header`
    already uses — a baseline allowlist in `defaults`, extended per env.
    `ResolvedConfig.allowHosts: string[] | null` (`null` = never declared, no enforcement,
    backward compatible). Enforced in `execApi()` (`interpreter.ts`) right after the final `url`
    is computed, **before** `sendRequest` — a violation throws `RuntimeError` with zero network
    I/O attempted, not just a failed request; the `oauth2` token request (`runOauth2Session`) gets
    the identical check before its own `sendRequest` call, since it's a real network request the
    allowlist must cover too, not just ordinary `api` steps. A pattern starting with `*.` matches
    that suffix or the bare domain; anything else must match the hostname exactly
    (`hostMatchesAllowPattern`).

    **(b) `--forbid-insecure` (enterprise decision 9).** A pure CLI boolean, `run` only, no config
    representation — the "anti-pointed-at-prod" CI policy gate the arc named directly. Checked in
    `runCommand()` right after `loadAndValidate()` resolves the active env's config:
    `resolved.insecure` active + the flag set is a usage error (`EXIT_USAGE`), before any test
    runs, before the `missingRequiredEnv` gate. Deliberately reads only the *active* env's resolved
    `insecure` (the config actually in effect for this run), not a scan of every `env` block in
    the file — "active" is the plan's own wording, and an unrelated env's `insecure true` was
    never going to run anyway.

    **(c) `evidence full|headers-only|none` + `--evidence` override (enterprise decision 5a).** New
    scalar `EvidenceDecl` (override semantics, like `insecure`), default `full` — today's
    unchanged behavior. The value is a string literal (`evidence "headers-only"`), not a bare
    word: the lexer has no hyphen in `isIdentCont`, so `headers-only` can't lex as a single ident.
    `--evidence <level>` on the CLI overrides it for that run only, validated the same way
    `--seed`/`--workers` are (a usage error on an unrecognized value, never silently ignored).
    Enforced exactly where the **report-only** trace is already built — `redactRequest`/
    `redactResponse` (`interpreter.ts`), which every step already routes through separately from
    the raw `trace` that `expect`/`capture` read — so trimming a level never affects what an
    assertion can see, only what lands in the report. `headers-only` drops `body`/`bodyText`
    (replaced with a `[omitted by evidence level]` marker so it reads as intentional, never
    confused with a genuinely empty 204 body); `none` drops headers too, keeping only
    method/url/status/statusText/durationMs.

    **(d) `redact body.email, body.*.address` declarative field redaction (enterprise decision
    5b).** New `RedactDecl`/`RedactPattern`/`RedactPathSegment` — deliberately a *separate*,
    minimal path type from the `PathSegment` `expect`/`capture` already use, not an extension of
    it (those never need wildcards and shouldn't silently gain them). `body.*.address` lexes for
    free off the lexer's existing `star` token (already used for arithmetic `*`) — no new lexer
    work. Accumulates across `defaults` + `env`, same as `allow hosts`. New sibling module
    `packages/runtime/src/fieldRedact.ts` (`redactFields`): best-effort JSON parse → mask every
    leaf a pattern's segments reach with `[redacted]` → re-stringify; a non-JSON body, or a
    pattern matching nothing in this particular body, passes through byte-for-byte unchanged (no
    gratuitous reformatting). Applied at the same `redactRequest`/`redactResponse` boundary as
    (c), in order: secret `Redactor.redact()` (existing, P#30) → field redaction → evidence-level
    trim. Distinct mechanism from the existing taint-based secret redaction (`redact.ts`): this one
    masks a field by *path*, regardless of whether its value ever came from `env(...)`.

    29 new/updated tests, all suites green throughout: **183/183 lang** (+12 — golden AST/error
    fixtures for `allow`/`evidence`/`redact`), **175/175 runtime** (+13 — `allow-hosts.test.ts`,
    `evidence-level.test.ts`, `field-redaction.test.ts`), **12/12 reporter** (unchanged), **56/56
    cli** (+4 — `--forbid-insecure`/`--evidence` e2e coverage in `e2e.test.ts`, against the real
    built `dist/cli.cjs`), **12/12 vscode** (unchanged) — 438 total, 0 regressions. SPEC.md
    updated: new §3.7 (host allowlist), §3.4 extended (declarative field redaction alongside the
    existing taint-based secret redaction), §12 (the two new CLI flags), §13 (evidence-level
    vocabulary). `PLAN_ENTERPRISE.md` cluster 2 is done on the tflw side; testFlow-tests' M23
    consumption milestone (new PII profile/export fixture + real `.tflw` coverage) follows next,
    per this workspace's standing git-push/commit confirmation rule commits are created but not
    pushed without asking first.

### P#101a

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

    **(a) `allow hosts "…"` host allowlist (enterprise decision 9).** New `AllowHostsDecl` AST
    node (`allow` added to `CONFIG_KEYS`, dispatches to `parseAllowHostsDecl` — `allow`, a
    required `hosts` keyword, then a comma-separated list of host strings, mirroring
    `parseTimeoutDecls`'s comma-loop shape). Unlike `insecure`/`workers` (override — env wins),
    `allow hosts` **accumulates** across `defaults` + `env`, the same push semantics `header`
    already uses — a baseline allowlist in `defaults`, extended per env.
    `ResolvedConfig.allowHosts: string[] | null` (`null` = never declared, no enforcement,
    backward compatible). Enforced in `execApi()` (`interpreter.ts`) right after the final `url`
    is computed, **before** `sendRequest` — a violation throws `RuntimeError` with zero network
    I/O attempted, not just a failed request; the `oauth2` token request (`runOauth2Session`) gets
    the identical check before its own `sendRequest` call, since it's a real network request the
    allowlist must cover too, not just ordinary `api` steps. A pattern starting with `*.` matches
    that suffix or the bare domain; anything else must match the hostname exactly
    (`hostMatchesAllowPattern`).

### P#101b

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

    **(b) `--forbid-insecure` (enterprise decision 9).** A pure CLI boolean, `run` only, no config
    representation — the "anti-pointed-at-prod" CI policy gate the arc named directly. Checked in
    `runCommand()` right after `loadAndValidate()` resolves the active env's config:
    `resolved.insecure` active + the flag set is a usage error (`EXIT_USAGE`), before any test
    runs, before the `missingRequiredEnv` gate. Deliberately reads only the *active* env's resolved
    `insecure` (the config actually in effect for this run), not a scan of every `env` block in
    the file — "active" is the plan's own wording, and an unrelated env's `insecure true` was
    never going to run anyway.

### P#101c

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

    **(c) `evidence full|headers-only|none` + `--evidence` override (enterprise decision 5a).** New
    scalar `EvidenceDecl` (override semantics, like `insecure`), default `full` — today's
    unchanged behavior. The value is a string literal (`evidence "headers-only"`), not a bare
    word: the lexer has no hyphen in `isIdentCont`, so `headers-only` can't lex as a single ident.
    `--evidence <level>` on the CLI overrides it for that run only, validated the same way
    `--seed`/`--workers` are (a usage error on an unrecognized value, never silently ignored).
    Enforced exactly where the **report-only** trace is already built — `redactRequest`/
    `redactResponse` (`interpreter.ts`), which every step already routes through separately from
    the raw `trace` that `expect`/`capture` read — so trimming a level never affects what an
    assertion can see, only what lands in the report. `headers-only` drops `body`/`bodyText`
    (replaced with a `[omitted by evidence level]` marker so it reads as intentional, never
    confused with a genuinely empty 204 body); `none` drops headers too, keeping only
    method/url/status/statusText/durationMs.

### P#101d

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

    **(d) `redact body.email, body.*.address` declarative field redaction (enterprise decision
    5b).** New `RedactDecl`/`RedactPattern`/`RedactPathSegment` — deliberately a *separate*,
    minimal path type from the `PathSegment` `expect`/`capture` already use, not an extension of
    it (those never need wildcards and shouldn't silently gain them). `body.*.address` lexes for
    free off the lexer's existing `star` token (already used for arithmetic `*`) — no new lexer
    work. Accumulates across `defaults` + `env`, same as `allow hosts`. New sibling module
    `packages/runtime/src/fieldRedact.ts` (`redactFields`): best-effort JSON parse → mask every
    leaf a pattern's segments reach with `[redacted]` → re-stringify; a non-JSON body, or a
    pattern matching nothing in this particular body, passes through byte-for-byte unchanged (no
    gratuitous reformatting). Applied at the same `redactRequest`/`redactResponse` boundary as
    (c), in order: secret `Redactor.redact()` (existing, P#30) → field redaction → evidence-level
    trim. Distinct mechanism from the existing taint-based secret redaction (`redact.ts`): this one
    masks a field by *path*, regardless of whether its value ever came from `env(...)`.

### P#102

<sub>cited from CHANGELOG.md, packages/lang/GRAMMAR.md · lifted from `PLAN.md`</sub>

102. **M11 — Contract + Retry-After: `matches schema ... from ...`, `retry honoring
    "Retry-After" up to N`** — cluster 3 of the enterprise-readiness arc (`PLAN_ENTERPRISE.md`
    decisions 5/6/14), immediately following cluster 2 (P#101). Closes TFLW-GAPS.md gaps
    #6 and #5 — enterprise decision 14's fixed cadence puts gap #12 (assert on a computed local value) in
    cluster 6's "gap tail" instead, despite enterprise decision 6's looser "entire open gap backlog" phrasing.
    Two sub-features, both additive grammar/runtime, no breaking change:

    **(a) `expect body matches schema "Name" from "source"` contract validation (enterprise
    decision 6, gap #6).** A third branch under the existing `matches` matcher keyword
    (`parseMatcher`), alongside `matches subset {...}`/`matches "regex"` — `matches schema`,
    a string schema name, `from`, a string URL/path. New `'matchesSchema'` `MatcherName` +
    optional `schemaName`/`schemaSource` on `Matcher` (`value` stays null, like the state
    matchers). Real **ajv** validation (enterprise decision 13's second bundled dependency,
    alongside `undici`) against an API's own `/openapi.json` — not the hand-rolled minimal
    validator testFlow-tests' `schema-check.ts` JS-escape-hatch used as a workaround; ajv gets
    real `$ref` resolution across `components.schemas` for free. Deliberately **not** evaluated
    inside `evalMatcher`/`matcher.ts` (pure and synchronous by design, P#13) — fetching an
    external document is I/O, so `evaluateExpect`/`execExpect` (`interpreter.ts`) become `async`
    instead (both their call sites: `execSteps`'s `ExpectStmt` case, and `wait until api`'s own
    nested-expects `.map` → `Promise.all`), dispatching `matchesSchema` straight to a new sibling
    module `packages/runtime/src/contract.ts` and bypassing `evalMatcher` entirely for this one
    matcher. `evaluateQuantified` (`any`/`all`) gets a guard throwing `RuntimeError` on
    `matchesSchema` — a per-element quantifier combined with a whole-document async fetch is out
    of scope, same "loud, not silent" philosophy as its existing body-path-subject guard.
    `contract.ts`: a module-level `Map<string, Promise<Ajv>>` cache keyed by resolved URL (same
    precedent as `interpreter.ts`'s existing `mtlsCredCache`, not threaded through
    `RunOptions`/`TestCtx` — dedupes concurrent `--workers N` fetches of the same doc for free); a
    relative source resolves against the **default service's** base URL (`resolveBaseUrl(null,
    …)`, now exported for this reuse, alongside `ensureLeadingSlash`/`checkHostAllowed` — the
    `allow hosts` policy gates this real network fetch too, not just `api` steps); each
    `components.schemas` entry is registered via `ajv.addSchema(schema, '#/components/schemas/' +
    name)`, the standard recipe that makes ajv resolve a DTO's own `$ref` against a sibling
    registration; a `normalizeOpenApiSchema()` pass folds OpenAPI 3.0's `nullable: true` (a
    keyword plain ajv doesn't understand) into `type: [..., 'null']` before registering. `ajv`
    needed no esbuild config to get bundled into `dist/cli.cjs` — it's a transitive dependency of
    `@tflw/runtime` now, and `bundle: true` already picks up every dependency the same way it
    already did for `undici`.

    **(b) `retry honoring "Retry-After" up to N` (enterprise decision 6, gap #5).** Deliberately
    **not** a reuse of `test … retry N` (SPEC §4.4) — that retries the *entire test* immediately,
    which is wrong here: the real workaround it replaces (testFlow-tests'
    `sleep-and-retry.ts` JS helper) re-issues only *one specific request*, not a test's earlier
    setup calls. A new per-`api`-step sub-clause instead, parsed in the same indented block as a
    step's `header "…" is …` lines (`parseApiHeaders`, now also returning `retryAfter`): `retry`
    `honoring` a string (validated against a fixed one-item list, `["Retry-After"]`, the same
    string-literal-validation trick `evidence "headers-only"` used for the lexer's no-hyphen-in-
    identifiers limitation) `up` `to` a number. New `RetryAfterClause` AST node; `ApiRequestSpec`
    gains `retryAfter: RetryAfterClause | null` (always null for `wait until api`, which keeps its
    own poll-until-expect-passes retry mechanism and never parses this clause). `execApi`
    (`interpreter.ts`): after the first `sendRequest`, if set, loops reading
    `response.headers['retry-after']` — absent or unparseable stops immediately (today's
    unchanged single-attempt behavior); otherwise a new `parseRetryAfterMs()` helper (all-digits →
    seconds; else `Date.parse` → clamped `max(0, date - now)`; neither → stop) → `sleep()` (the
    existing helper `wait until api`'s own polling already uses) → re-`sendRequest` the identical
    request, up to `max` extra attempts (same "up to N *extra* attempts" semantics `test … retry
    N` already uses). `ApiExec` gains `retryAfterAttempts`/`retryAfterWaitedMs`; `execSteps`'s
    `ApiStep` case (both its initial and 401-refresh-retry `execApi` call sites) appends a visible
    report-line suffix when attempts > 0 — retry evidence stays visible in the report, the same
    stated principle (P#5/P#16) the 401-refresh-retry code right next to it already follows.

    No config-key, no CLI-flag surface for either feature — pure DSL grammar + runtime behavior;
    `checker.ts` needed no changes (neither touches its `ConfigEntry`-only `keyName()`
    exhaustiveness switch). `GRAMMAR.md` deliberately not touched — confirmed via `git log` that
    P#99/P#101 never touched it either despite their own writeups saying they would; it's a
    frozen M0 snapshot in practice, SPEC.md is the actual living grammar reference.

    20 new/updated tests, all suites green throughout: **193/193 lang** (+10 — golden AST/error
    fixtures for the schema matcher + `retry honoring`), **185/185 runtime** (+10 —
    `retry-after.test.ts` (4: seconds format, HTTP-date format, max-attempts-exhausted, unchanged
    no-clause behavior), `contract-schema.test.ts` (6: positive match with cross-`$ref`
    resolution, missing-required-field mismatch, `not matches schema` polarity, unknown-schema-
    name error, malformed-document error, single-fetch caching across two assertions)), **12/12
    reporter** (unchanged), **56/56 cli** (unchanged — no new CLI surface this cluster), **12/12
    vscode** (unchanged) — 458 total, 0 regressions. SPEC.md updated: §5.1 (the `retry honoring`
    clause), the matcher section (`matches schema … from …`), and the existing "`ajv` … is
    planned for arc cluster 3 but not yet built" sentence corrected to say it's now actually
    bundled. `PLAN_ENTERPRISE.md` cluster 3 is done on the tflw side; testFlow-tests' M24
    consumption milestone (new `retry-demo`/`contract-demo` apiV2 fixtures + real `.tflw`
    coverage + closing TFLW-GAPS.md gaps #5/#6) follows next, per this workspace's standing
    git-push/commit confirmation rule commits are created but not pushed without asking first.

### P#102a

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN.md`</sub>

    **(a) `expect body matches schema "Name" from "source"` contract validation (enterprise
    decision 6, gap #6).** A third branch under the existing `matches` matcher keyword
    (`parseMatcher`), alongside `matches subset {...}`/`matches "regex"` — `matches schema`,
    a string schema name, `from`, a string URL/path. New `'matchesSchema'` `MatcherName` +
    optional `schemaName`/`schemaSource` on `Matcher` (`value` stays null, like the state
    matchers). Real **ajv** validation (enterprise decision 13's second bundled dependency,
    alongside `undici`) against an API's own `/openapi.json` — not the hand-rolled minimal
    validator testFlow-tests' `schema-check.ts` JS-escape-hatch used as a workaround; ajv gets
    real `$ref` resolution across `components.schemas` for free. Deliberately **not** evaluated
    inside `evalMatcher`/`matcher.ts` (pure and synchronous by design, P#13) — fetching an
    external document is I/O, so `evaluateExpect`/`execExpect` (`interpreter.ts`) become `async`
    instead (both their call sites: `execSteps`'s `ExpectStmt` case, and `wait until api`'s own
    nested-expects `.map` → `Promise.all`), dispatching `matchesSchema` straight to a new sibling
    module `packages/runtime/src/contract.ts` and bypassing `evalMatcher` entirely for this one
    matcher. `evaluateQuantified` (`any`/`all`) gets a guard throwing `RuntimeError` on
    `matchesSchema` — a per-element quantifier combined with a whole-document async fetch is out
    of scope, same "loud, not silent" philosophy as its existing body-path-subject guard.
    `contract.ts`: a module-level `Map<string, Promise<Ajv>>` cache keyed by resolved URL (same
    precedent as `interpreter.ts`'s existing `mtlsCredCache`, not threaded through
    `RunOptions`/`TestCtx` — dedupes concurrent `--workers N` fetches of the same doc for free); a
    relative source resolves against the **default service's** base URL (`resolveBaseUrl(null,
    …)`, now exported for this reuse, alongside `ensureLeadingSlash`/`checkHostAllowed` — the
    `allow hosts` policy gates this real network fetch too, not just `api` steps); each
    `components.schemas` entry is registered via `ajv.addSchema(schema, '#/components/schemas/' +
    name)`, the standard recipe that makes ajv resolve a DTO's own `$ref` against a sibling
    registration; a `normalizeOpenApiSchema()` pass folds OpenAPI 3.0's `nullable: true` (a
    keyword plain ajv doesn't understand) into `type: [..., 'null']` before registering. `ajv`
    needed no esbuild config to get bundled into `dist/cli.cjs` — it's a transitive dependency of
    `@tflw/runtime` now, and `bundle: true` already picks up every dependency the same way it
    already did for `undici`.

### P#102b

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/apiV2/src/lifecycle/lifecycle.constants.ts · lifted from `PLAN.md`</sub>

    **(b) `retry honoring "Retry-After" up to N` (enterprise decision 6, gap #5).** Deliberately
    **not** a reuse of `test … retry N` (SPEC §4.4) — that retries the *entire test* immediately,
    which is wrong here: the real workaround it replaces (testFlow-tests'
    `sleep-and-retry.ts` JS helper) re-issues only *one specific request*, not a test's earlier
    setup calls. A new per-`api`-step sub-clause instead, parsed in the same indented block as a
    step's `header "…" is …` lines (`parseApiHeaders`, now also returning `retryAfter`): `retry`
    `honoring` a string (validated against a fixed one-item list, `["Retry-After"]`, the same
    string-literal-validation trick `evidence "headers-only"` used for the lexer's no-hyphen-in-
    identifiers limitation) `up` `to` a number. New `RetryAfterClause` AST node; `ApiRequestSpec`
    gains `retryAfter: RetryAfterClause | null` (always null for `wait until api`, which keeps its
    own poll-until-expect-passes retry mechanism and never parses this clause). `execApi`
    (`interpreter.ts`): after the first `sendRequest`, if set, loops reading
    `response.headers['retry-after']` — absent or unparseable stops immediately (today's
    unchanged single-attempt behavior); otherwise a new `parseRetryAfterMs()` helper (all-digits →
    seconds; else `Date.parse` → clamped `max(0, date - now)`; neither → stop) → `sleep()` (the
    existing helper `wait until api`'s own polling already uses) → re-`sendRequest` the identical
    request, up to `max` extra attempts (same "up to N *extra* attempts" semantics `test … retry
    N` already uses). `ApiExec` gains `retryAfterAttempts`/`retryAfterWaitedMs`; `execSteps`'s
    `ApiStep` case (both its initial and 401-refresh-retry `execApi` call sites) appends a visible
    report-line suffix when attempts > 0 — retry evidence stays visible in the report, the same
    stated principle (P#5/P#16) the 401-refresh-retry code right next to it already follows.

### P#103

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN.md`</sub>

103. **M12 — Documentation site** — cluster 4 of the (now 8-cluster) enterprise-readiness arc
    (`PLAN_ENTERPRISE.md` decision 16, a `/grill-me` session 2026-07-19), immediately following
    cluster 3 (P#102). Unlike clusters 1–3, this cluster adds no DSL grammar or runtime
    behavior, so it has **no testFlow-tests consumption milestone** — the cadence exception
    enterprise decision 16 documents. Six lettered sub-parts, from a canonical `spec-data.ts` manifest
    through a new VitePress `docs-site` workspace, a parse-and-check playground, a `GRAMMAR.md`
    rewrite and a README trimmed to a landing page, to the workflow that publishes the site.

    **(a) `packages/lang/src/spec-data.ts` — a canonical structured manifest** (enterprise decision 16.4).
    Hand-authored `MATCHERS`/`GENERATORS`/`CLI_FLAGS` arrays (there's no `GeneratorName` union or
    CLI-flag type to introspect — generators parse via dedicated functions, `cli.ts`'s arg parsing
    is hand-rolled). New `packages/lang/scripts/gen-spec-tables.mjs` (`renderMatcherTable`/
    `renderGeneratorTable`, pure and tested, mirroring `gen-docs.mjs`'s own split) regenerates
    SPEC.md's §6.2 matcher table in place (byte-identical to the hand-written version it replaced —
    verified via diff) and a new §7.3.1 generators quick-reference table, both between
    `<!-- GENERATED:name:start/end -->` markers. Wired as `@tflw/lang`'s `docs:gen`
    (`pretest`/`predev` hook), and `packages/cli`'s own `docs:gen` now runs it first
    (`npm run docs:gen --prefix ../lang && node scripts/gen-docs.mjs`) so `tflw docs
    matchers`/`generators`'s SPEC.md-prose-parse always sees fresh table content. The `CLI_FLAGS`
    array (13 entries — the 8 that were in README's old table plus 5 real flags that table had
    silently drifted out of sync on: `--only`, `--verbose`, `--forbid-insecure`, `--evidence`,
    `--format json`) doesn't regenerate anything in SPEC.md — it feeds only `docs-site`'s
    `Reference/cli.md`, replacing README's table (enterprise decision 16.10). All three arrays, plus
    `spec-data.ts` itself, are consumed directly (plain TS, no build step) by `docs-site`'s
    Reference pages now and a later LSP's hover/signature-help then (`PLAN_ENTERPRISE.md` enterprise decision
    17.7).

    **(b) `packages/docs-site` — a new workspace member (VitePress)** (enterprise decisions 16.1, 16.3, 16.6,
    16.7, 16.9, 16.12). Nav/sidebar IA: Home · Getting Started · Guide (9 hand-adapted sub-topics,
    enterprise decision 16.2) · Reference (Matchers/Generators/CLI, generated) · Grammar (`@include`s
    `packages/lang/GRAMMAR.md` verbatim) · Changelog (`@include`s root `CHANGELOG.md`) · Playground.
    `appearance` left at VitePress's default (`true`) rather than overridden — the toggle already
    respects the reader's OS/browser preference, satisfying enterprise decision 16.12 with zero extra config.
    Single unversioned site tracking `main`, local search (VitePress built-in), no version switcher
    until first npm publish.

    **(c) Playground — parse+check only** (enterprise decision 16.5). A Vue component importing `@tflw/lang`
    directly (zero runtime deps, confirmed browser-safe — no `node:` imports anywhere in
    `packages/lang/src`), running `parseSource` + `checkUnknownVariables` live against a textarea.
    `checkServices`/`checkSessions`/`checkDataTables` are deliberately skipped — they validate
    against a real `tflw.config`'s declared services/sessions, which a standalone playground
    snippet doesn't have. No execution, no network calls, no backend.

    **(d) `GRAMMAR.md` freshening** (enterprise decision 16.11). Full rewrite, not a patch — the file was a
    frozen M0-only snapshot (confirmed via `git log`: never touched by P#99/P#101/P#102 despite
    their own writeups saying they would). Rewritten to mirror SPEC.md §3–§13's structure in the
    same EBNF-ish notation, covering the config dialect, sessions (`oauth2` sugar, mTLS, cookie
    jar), hooks, `with each`, `retry N` + `retry honoring`, all matcher forms including `matches
    schema`, generators, `allow hosts`/`evidence`/`redact`, and actions/imports/the JS escape
    hatch — everything shipped through this decision. Required going forward per enterprise decision 16.11.
    Cross-links to SPEC.md/`spec-data.ts` use absolute GitHub URLs rather than repo-relative ones,
    since the file is read both directly on GitHub and `@include`-embedded into `docs-site`'s
    `grammar.md` (a relative link correct in one context 404s in the other).

    **(e) README.md trimmed to a landing page** (enterprise decision 16.10). Kept: Why, Project layout,
    Install & quickstart, a short CI pointer, Status & roadmap, Platform support, Contributing.
    Removed: the full walkthrough sections (actions/imports/hooks/polling/data-driven/generators/
    retry code blocks), Corporate networks prose, and the CLI reference table — all now live on
    the docs site, replaced here with pointer links.

    **(f) `.github/workflows/docs.yml`** (enterprise decision 16.8) — a second workflow alongside the existing
    `ci.yml`, push-to-`main` triggered: builds `@tflw/lang` then `packages/docs-site`, deploys via
    `actions/configure-pages` + `actions/upload-pages-artifact` + `actions/deploy-pages` (standard
    two-job build/deploy recipe, `github-pages` environment). Not verifiable end-to-end without
    pushing; YAML confirmed well-formed. **Manual one-time step outside this milestone's scope:**
    the repo's GitHub Pages source must be switched to "GitHub Actions" in repo Settings before
    this workflow's first run can actually publish anything.

    3 new tests (`gen-spec-tables.test.ts`), all suites green: **196/196 lang** (+3), **185/185
    runtime** (unchanged), **12/12 reporter** (unchanged), **56/56 cli** (unchanged), **12/12
    vscode** (unchanged), **`docs-site` builds clean** (VitePress's own dead-link check passing) —
    461 total across the 5 tested packages, 0 regressions from a 458 baseline. `PLAN_ENTERPRISE.md`
    cluster 4 is done — no testFlow-tests consumption milestone follows (cadence exception, enterprise decision
    16.9); cluster 5 (LSP) is next, per this workspace's standing git-push/commit confirmation rule
    commits are created but not pushed without asking first.

### P#104

<sub>cited from CHANGELOG.md · lifted from `PLAN.md`</sub>

104. **M13 — LSP** — cluster 5 of the enterprise-readiness arc (`PLAN_ENTERPRISE.md` decision 17, a
    `/grill-me` session 2026-07-19), immediately following cluster 4 (P#103). Like cluster 4,
    **no testFlow-tests consumption milestone** (cadence exception, enterprise decision 17's own note). Built
    and tracked phase-by-phase in a dedicated `PLAN_M13_LSP.md` rather than inline here, per that
    file's own stated reason (too large a build to track any other way) — this entry is the summary
    written once all 5 phases landed, mirroring the M9–M12 precedent. Five lettered sub-parts:

    **(a) `packages/lang` — symbol table + prefix-based completion** (enterprise decision 17.6, 17.8).
    `collectSymbols`/`collectConfigSymbols` (`packages/lang/src/symbols.ts:126,219`) build a
    def/ref `SymbolTable` for both dialects; a real parser completion mode
    (`getCompletionContext`, `packages/lang/src/completion.ts:27`) parses up to the cursor and
    captures the legal-next-token set on end-of-input-mid-production, rejecting the lower-risk
    line-context/regex heuristic `lib.ts`'s `parseTestDeclarationLine` already uses elsewhere in
    favor of true grammar-awareness, per enterprise decision 17.6. Known v1 limitation, not fixed: a cursor on
    an otherwise-blank line (zero characters typed yet) resolves to `null`, since the lexer emits no
    token for a whitespace-only line — the dominant real-world case (typing, not an empty new line)
    still resolves normally.

    **(b) `packages/lsp-server` — pure resolution functions** (enterprise decision 17.8): a new workspace
    member. `findNodeAtOffset` (offset → AST node walk) backs five pure functions —
    `findDefinition` (`resolution/definition.ts:25`), `getHover` (`resolution/hover.ts:73`),
    `getCompletions` (`resolution/completion.ts:80`), `findRenameTargets`
    (`resolution/rename.ts:32`), `getSignatureHelp` (`resolution/signatureHelp.ts:24`) — over
    `Program`/`SymbolTable`/`spec-data.ts` (enterprise decision 16.4's manifest, consumed here per enterprise decision
    17.7 for hover text and signature-help parameter shapes). Zero `vscode-languageserver` import
    anywhere in this directory, the pure/impure split enterprise decision 17.8 called for.

    **(c) `packages/lsp-server` — I/O layer + protocol wiring** (enterprise decision 17.2–17.4, 17.9): project
    root discovery, `tflw.config`/env resolution (`loadProjectConfig`,
    `workspace/configResolution.ts:42` — `PLAN_M13_LSP.md` decision B slots `tflw.env` into
    `selectEnv`'s existing `--env`/`TFLW_ENV` precedence chain, no changes to `resolve.ts` itself),
    a debounced (~150–300ms) full-reparse `DocumentStore` (`workspace/documentStore.ts:62`)
    branching on `tflw.config` vs. `*.tflw` per `PLAN_M13_LSP.md` decision A (config buffers get
    real diagnostics too — no exclusion filter anywhere in this stack), an mtime-cached
    `CrossFileResolver`
    (`workspace/crossFile.ts:31`) mirroring `buildRegistry`'s import resolution for a long-lived
    server, and a lazy project-wide index backing cross-file rename. `startServer()`
    (`server.ts:76`) wires every handler over `createConnection`, real stdio by default or an
    in-memory stream pair for tests (enterprise decision 17.8's protocol-test idiom).

    **(d) `packages/cli`'s `lsp` subcommand ships** (enterprise decision 17.4): `case 'lsp'`
    (`packages/cli/src/cli.ts:78`) dispatches to `lspCommand` (`cli.ts:585`), which calls
    `startServer()` and returns a promise that deliberately never resolves —
    `vscode-languageserver`'s own `createConnection()` already registers `end`/`close` listeners on
    the input stream and calls `process.exit()` itself (0 after a proper LSP `shutdown`+`exit`
    handshake, 1 on an abrupt disconnect), discovered by trial rather than reimplemented. This is
    the mechanism that actually delivers editor-agnosticism enterprise decision 17.4 names (Neovim/Helix/
    coc.nvim, not just VS Code) — the VS Code extension's own launch reuses this exact entry point.

    **(e) `packages/vscode` rewrite** (enterprise decision 17.3): the old save-triggered `tflw check --format
    json` spawn-and-parse diagnostics path deleted entirely. `activate()`
    (`packages/vscode/src/extension.ts:25`) constructs a real `LanguageClient`
    (`extension.ts:42`), `ServerOptions` spawning `tflw lsp`, `documentSelector: [{ language:
    'tflw' }]` covering both dialects (one selector, no per-dialect branching needed client-side).
    `resolveWorkspaceRoot()` (`extension.ts:57`, not in the original plan sketch — a practical
    necessity once actually wired up) picks the client's single project root from whichever
    `tflw`-language document is already open at `activate()` time, falling back to each open
    workspace folder. `tflw.env` (`PLAN_M13_LSP.md` decision B) reaches the server via
    `initializationOptions.env` + `synchronize.configurationSection` pushing
    `workspace/didChangeConfiguration` on change. CodeLens/`runInTerminal`/`resolveTargetUri` stay
    client-side, untouched, per enterprise decision 17.3.

    546 tests total across the 6 tested packages (218 lang +22, 185 runtime unchanged, 12 reporter
    unchanged, 62 lsp-server new, 59 cli +3, 10 vscode net −2 — two dead `spanToZeroBasedRange`
    cases removed, no new tests possible for `vscode`-host-only code), 0 regressions from the 461
    M12 baseline, verified via a genuine from-scratch build (every package's `dist/` deleted
    first). Two real bugs caught mid-build: a root `package.json` workspaces-array ordering bug
    (`npm run build --workspaces` has no topological sort — `lsp-server` had to move before its
    first dependent, `cli`) that only a from-scratch build ever exercised, and a wrong-exit-code
    design in `lspCommand` corrected once `vscode-languageserver`'s own exit semantics were found.
    Full detail, including every phase's own status note and deviations from the original sketch,
    lives in `PLAN_M13_LSP.md`. **Not yet done:** the manual Extension Development Host walkthrough
    (`PLAN_M13_LSP.md`'s Verification section) — a human-in-the-editor proof this automated pass
    can't cover, left as a follow-up. `PLAN_ENTERPRISE.md` cluster 5 is done — cluster 6 (CI
    ergonomics) resumes the normal ping-pong cadence, per this workspace's standing git-push/commit
    confirmation rule commits are created but not pushed without asking first.

### P#105

<sub>cited from CHANGELOG.md · lifted from `PLAN.md`</sub>

105. **M13 post-ship: manual walkthrough fixes** — P#104 flagged the Extension Development
    Host walkthrough as not-yet-done; this is what surfaced doing it. Three sub-parts, found and
    fixed same-session, 2026-07-20:

    **(a) Interpolation-hole span bug (rename/hover/go-to-def).** `symbols.ts`'s
    `walkStringParts`/`walkRefPath` used a string literal's *entire* span (quotes included, or any
    surrounding literal text like `"Bearer {token}"`) as a `{name}` interpolation hole's ref span,
    because `StringPart.interp` (`ast.ts`) carries no span of its own — `parseStringParts`
    (`parser.ts:2088`) works purely on the already-decoded string value with zero position
    tracking. Renaming `csrf` inside `header "X-CSRF-Token" is "{csrf}"` therefore replaced the
    whole quoted literal, stripping the quotes/braces. Fixed via escape-aware raw-offset mapping
    (`buildRawOffsetMap`/`resolveInterpRefs`, `symbols.ts`) that locates each hole's real `{`/`}`
    bounds in the raw source, then reuses the existing `findIdentifierSpans` windowed re-lex to
    land on just the identifier — the same technique already established elsewhere in this file.
    Fixes rename, hover, and go-to-def uniformly (all three shared the same over-broad span), for
    both quoted-string and unquoted-path interpolation.

    **(b) Diagnostic hint formatting.** `lsp-server/src/server.ts`'s `toLspDiagnostic` appended a
    diagnostic's `hint` as a trailing `(hint)` parenthetical onto `message` — combined with VS
    Code's own hover suffix (`message source(code)`), a `TF011` "unknown step" diagnostic rendered
    as two parentheticals glued together on one line. Changed to a `\n`-separated second line,
    matching the CLI reporter's own `= help:` line convention for the same `hint` field
    (`diagnostic.ts`'s doc comment) rather than inventing a second, LSP-only rendering.

    **(c) Semantic tokens** (this entry's namesake): `packages/lang/src/semanticTokens.ts`
    (`collectSemanticTokens(source, symbols)`) + `lsp-server`'s new
    `connection.languages.semanticTokens.on(...)` handler (`server.ts` — this one LSP feature is
    namespaced differently from every other handler in the file). Closes a coloring gap the static
    `syntaxes/tflw.tmLanguage.json` grammar structurally can't: matcher/operator words and numbers
    *are* correctly grammar-tagged but VS Code's own default theme defines no color rule for
    `keyword.operator`/`constant.numeric` (confirmed by dumping its `tokenColors`), so they render
    unstyled; object-literal field keys and variable/parameter names can never be grammar-colored
    at all since they're arbitrary user text, not fixed vocabulary. Two passes merged and sorted by
    offset: an AST-derived pass reusing the already-computed `SymbolTable` as-is (zero new AST
    walking — variable/parameter/action spans, including inside string/path interpolation holes,
    come free from (a)'s fix), and a lexer-driven pass over a single flat `lex()` of the document,
    classifying `ident`/`number` tokens by wordlist membership (four hand-maintained arrays
    mirroring `tflw.tmLanguage.json`'s own keyword lists — same already-accepted independent-copy
    tradeoff as that file vs. `parser.ts`, which doesn't centralize most keywords into exported
    arrays) plus an exact colon-lookahead for object-literal keys (`colon` has no other role in
    this grammar, confirmed against `parser.ts`'s own object-field parsing — not a heuristic guess).
    A ref's true kind (`variable` vs. `parameter`) is resolved via its `defSpan` against the def
    list rather than trusted directly, since `symbols.ts` tags every *ref* `kind: 'variable'`
    regardless of what it points at (only defs distinguish the two). No `packages/vscode` changes
    needed — `vscode-languageclient` auto-registers the provider from the server's advertised
    `legend`, the same zero-client-code pattern already relied on for every other LSP feature.

    555 tests total (226 lang +8, 185/12 unchanged, 63 lsp-server +1, 59/10 unchanged), 0
    regressions from the 546 M13 baseline, verified via a from-scratch build. Manually verified
    against the real spawned `tflw lsp` binary (not just the automated suite) for all three:
    rename tested live in the Extension Development Host and confirmed correct; the diagnostic
    message format and a full semantic-tokens response both confirmed via hand-rolled raw LSP
    requests piped to the refreshed binary, then semantic tokens additionally confirmed live via
    VS Code's own "Inspect Editor Tokens and Scopes" panel. `testFlow-tests`' vendored `tflw`
    tarball re-packed via `refresh-tflw` after each fix.

    **(c) addendum — theme-fallback gap, found live.** The first Dev Host reload after (c) still
    showed no color for `operator`/`number`/`variable`/`parameter`/`property`. The token inspector
    proved the data itself was correct (`semantic token type: operator`) — VS Code's own built-in
    default tries a scope-based fallback (`keyword.operator` for our `operator` type) when a theme
    has no direct `semanticTokenColors` rule for a type, but the active default theme (Dark Modern/
    Dark+, no theme extension installed) has no rule for that fallback scope either, so it resolves
    to the plain editor foreground — indistinguishable from unstyled. Not a provider bug; a gap in
    this one (very sparse) theme's own coverage. Closed two ways in `packages/vscode/package.json`:
    `contributes.semanticTokenScopes` (idiomatic — gives every theme, including ones with real
    `keyword.operator`/`constant.numeric` rules, a scope-based fallback path) plus
    `contributes.configurationDefaults` → `editor.semanticTokenColorCustomizations` shipping
    explicit colors for the 6 types actually observed falling back to plain foreground (not
    `keyword`/`type`, which already render correctly via the pre-existing static grammar either
    way) — guarantees a correct look in this exact sparse-theme environment too, not just richer
    themes. First attempt scoped these via a `"[tflw]"` settings-override wrapper around the whole
    `editor.semanticTokenColorCustomizations` value — silently inert (a live re-check afterward
    still showed `number`/`property` unstyled while `operator`/`variable` happened to already work,
    the latter purely via the theme's own pre-existing `variable`-scope rule, not this setting).
    The setting is scoped per-rule instead, via the documented `"type:language"` selector suffix on
    each rule key (`"number:tflw"`, `"property:tflw"`, …) directly under the top-level (unwrapped)
    `editor.semanticTokenColorCustomizations.rules` — confirmed working live via the token
    inspector (`semantic token type: number`, `foreground: User settings: number:tflw - #b5cea8`).

    **Reverted the `configurationDefaults` half on request.** It's a global default-value
    override — it wins over *any* theme's own `keyword.operator`/`constant.numeric`/etc. rules, not
    just VS Code's sparse bundled default theme, which is wrong for a publicly distributed
    extension (forces tflw's own palette onto users who picked a theme specifically for its
    colors). Removed; `contributes.semanticTokenScopes` alone remains — the theme-respecting
    fallback mechanism, giving every richer theme (anything with real `keyword.operator`/
    `constant.numeric`/`variable.other.property` coverage) a correct scope-based match
    automatically, at the cost of VS Code's own sparse bundled default theme keeping this one gap
    (a known, accepted limitation of that specific theme, not of the extension). 10/10 vscode tests
    still pass throughout; no automated test possible for theme-resolution behavior itself (needs a
    running editor) — verified live against both the sparse default theme (gap confirmed, as
    accepted) and a richer-theme spot check: installed One Dark Pro (`code --install-extension
    zhuangtongfa.material-theme`), confirmed live that operators/numbers/property keys/variables all
    render distinctly colored purely via the theme's own coverage, with zero tflw-specific overrides
    in play — the generic design works as intended.

### P#108

<sub>cited from CHANGELOG.md · lifted from `PLAN.md`</sub>

108. **M14 — Connection-failure assertions: `request connects`/`fails`** — cluster 5.5 of the
    enterprise-readiness arc (`PLAN_ENTERPRISE.md` decisions 18–19, a third `/grill-me` session
    2026-07-20, prompted by planning `testFlow-tests` CI). Closes the gap enterprise decision 18 identified:
    a request that fails *before* any HTTP response exists (a TLS handshake rejection, DNS
    failure, `ECONNREFUSED`, an `allow hosts` block) always crashed the whole test fail-fast, with
    no way to write a genuinely passing regression test proving a guardrail actually triggers.
    Full fidelity across every package — grammar, checker, runtime, language server, docs and
    tests — the same bar as clusters 1–3.

    **`packages/lang`**: new `RequestSubject` AST node + `connects`/`fails` `MatcherName`s
    (`ast.ts`); parser accepts `request` as a subject (`parseSubject`) and `connects`/`fails` as
    top-level matcher keywords, `fails` with an optional `matching "<regex>"` clause reusing the
    existing string-operand machinery (`parseMatcher`) — deliberately *not* nested under `is`
    like the UI state words, per the user's own correction mid-interview: keep `expect`/`not`/
    `equals`/`not equals` as the general mechanism, but `connects`/`fails` read as natural-
    language opposites for the connection-specific case, the DSL's founding design philosophy.
    `not` composes for free (`expect request not connects` ≡ a bare `expect request fails`,
    P#15's existing negation rule already covers it — no special-cased logic). New checker rule
    `checkRequestAssertions` (`checker.ts`, new code `TF031`): rejects a `request` assertion
    combined with a response-based one (`status`/`header`/`body`/`duration`) in the contiguous
    run of `expect`/`check` steps following one `api` call, and rejects a `request` assertion
    inside `wait until api` outright (structurally meaningless there — polling never opts into
    catching a connection failure). `spec-data.ts` gains `connects`/`fails` matcher rows, feeding
    SPEC.md §6.2's generated table, the docs-site Reference page, and `tflw docs` (a new
    `connection-failure-assertions` topic, auto-generated from the new SPEC.md §6.2.2 prose — 49
    topics now, up from 48).

    **`packages/runtime`**: `execSteps` precomputes which `ApiStep` indices are immediately
    followed by a `request`-subject assertion (`findRequestAssertionApiIndices`) — only those
    opt into catching a connection-level error in a local try/catch instead of letting it
    propagate to the function's own outer catch-all (P#16's unconditional fail-fast, unchanged
    for every other request). A new `lastConnectionError` alongside the existing `lastResponse`
    carries the caught (redacted) error message to `evaluateExpect`, which bypasses
    `resolveSubject`/`evalMatcher` entirely for a `RequestSubject` — the same pattern
    `matchesSchema` already uses for its own different reason — dispatching to a new
    `evalRequestMatcher` (`matcher.ts`) instead. The `api` step's own report line still reports
    `ok: true` when it caught a connection failure (like any other request, whatever it got
    back) — only the following `expect`/`check request connects`/`fails` step judges the
    outcome. `resolveSubject` and `rawMatch`'s default branch both gained a `RequestSubject`/
    `connects`|`fails` case with a clear runtime error for the two structurally-impossible
    misuses the checker doesn't (yet) statically forbid: `capture request as x` (no value to
    capture) and `expect status connects` (wrong subject for this matcher).

    **`packages/lsp-server`**: `request` added to `completion.ts`'s subject candidates,
    `connects`/`fails` added to its matcher candidates and `hover.ts`'s `MATCHER_SPEC_ID` map —
    both sourced from the same `spec-data.ts` rows as every other matcher, no new plumbing.

    **Docs**: SPEC.md gained §6.2.2 (full semantics: opt-in scope, `matching`, negation,
    not-capturable, the two checker rejections, and an explicit note that report-artifact
    verification — e.g. proving `report.html` masks a redacted field — is a separate, unrelated
    concern this feature doesn't and shouldn't cover); §5.3's subject list updated. GRAMMAR.md's
    `Subject`/`MatcherCore` productions updated, plus a note that the mix/`wait until api`
    restriction is checker-enforced, not a grammar restriction. `packages/docs-site/guide/
    assertions.md` gained a matching narrative section (mirroring the existing contract-
    validation one). `packages/vscode/syntaxes/tflw.tmLanguage.json` and `packages/lang/src/
    semanticTokens.ts` both gained `request`/`connects`/`fails`/`matching` to their keyword
    wordlists, so the new grammar highlights correctly both statically (VS Code's TextMate
    grammar) and semantically (the LSP's `textDocument/semanticTokens/full`, P#105's
    addendum). CHANGELOG.md gained an `### Added` bullet under the still-frozen `[0.1.0]`
    heading (enterprise decision 12 — version doesn't bump mid-arc).

    **Testing**: 32 new tests, 0 regressions — 587/587 across all 6 tested packages (238 lang
    +20, 202 runtime +17, 12 reporter unchanged, 66 lsp-server +4, 59 cli unchanged, 10 vscode
    unchanged), up from the 555 M13 baseline. `packages/lang`: a new golden AST fixture +
    error-snapshot fixture (`request-connects-fails`, `fails-matching-missing-string`) plus 9
    `checkRequestAssertions` unit tests. `packages/runtime`: `mtls.test.ts` gained 6 tests reusing
    its own real-TLS-rejection server fixture — most notably one proving the *exact* scenario the
    file's pre-existing "without cert/key... rejects the connection" test shows crashing the run
    today now passes green with `expect request fails`, the headline proof this feature exists
    for. A new `request-connects-fails.test.ts` (12 tests) covers ECONNREFUSED, an `allow hosts`
    block, `matching`/negation/soft-form combinations, the unconditional-crash-when-not-opted-in
    regression proof, `capture request` rejection, an invalid-regex error, and two independent
    `api` calls in one test each tracking their own connection error. `matchers.test.ts` gained
    one test for the wrong-subject error message. `packages/lsp-server`: hover + 2 completion
    tests. No `packages/cli`-level e2e test was added specifically for this feature — the
    runtime-level tests already exercise the real `runProgram` path the CLI itself calls
    unchanged, and the full CLI suite (dist/cli.cjs-driven e2e included) stayed green throughout,
    the same bar M9–M11 held before LSP/docs-site added their own dedicated test layers.

    Not yet done: `testFlow-tests`' consumption (`PLAN_ENTERPRISE.md` decision 19 — the
    `mtlsSidecarNoCert` env, `tests/mtls-rejection.tflw`, `scripts/verify-redaction.mjs`, the two
    new `regression.mjs` phases, and `.github/workflows/ci.yml` itself) — hard-blocked on this
    decision until now, unblocked as of this entry; see `testFlow-tests/PLAN_CI.md` for that
    milestone's own breakdown.

### P#111

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN.md`</sub>

111. **M17 — CI ergonomics + console/log output** — enterprise arc cluster 6
    (`PLAN_ENTERPRISE.md` decision 21, a fifth `/grill-me` session 2026-07-20). Enterprise decision 7's
    original scope (`--format json`/`results.json`, `--failed`, `--bail`) plus a second topic
    folded in at the user's request: console/log output (NDJSON event stream, timestamps, GitHub
    Actions log grouping, `--log-file`). Not cadence-exempted (unlike clusters 4/5/9) — this is a
    real CLI/runtime behavior change, so it gets a normal `testFlow-tests` consumption milestone,
    merged into enterprise decision 19/`PLAN_CI.md` rather than a separate one (see that decision's amended
    note, 2026-07-20).

    **`report/results.json`** — always written, no flag, same footing as `report.html`/
    `junit.xml`. `packages/reporter/src/index.ts` gained `writeResultsJson`: `JSON.stringify` of
    the exact redacted `RunReport` `report.html` already renders from — no second serialization
    to keep in sync, secrets-redaction guarantee inherited for free. Deliberately not the same
    feature as `tflw check --format json` (stdout-replacing) — a file, matching how `junit.xml`
    already solves "read a run's outcome without scraping stdout."

    **`tflw run --failed`** — new `packages/reporter/src/last-run.ts`: `renderLastRun` (pure,
    filters `report.tests` to `!t.ok` — a `flaky`-flagged test that ultimately passed is never in
    the list, since `TestResult.ok` is already the final post-retry verdict) plus `writeLastRun`/
    `readLastRun` I/O against `report/.last-run.json` (already gitignored via `report/`, no new
    entry needed). `writeLastRun` runs unconditionally after every run, including one already
    filtered by `--failed` itself, so repeated `--failed` invocations narrow further as tests get
    fixed — confirmed with a dedicated test that fixes a failing test between two `--failed` runs
    and asserts the state file ends up `{ failed: [] }`. No state file, or a prior run with zero
    failures: `cli.ts` prints "no failed tests from the last run — running the full suite" and
    proceeds as a normal full run, matching pytest's `--lf` default (enterprise decision 21.2) rather than
    erroring or silently running nothing. Composes with `--tag`/`--only` as one combined AND
    filter chain in `runCommand`'s `runnable` computation (a test must pass every active filter);
    a `--failed` filter that matches zero current tests (files changed since the last run) is a
    hard usage error, same treatment as an unmatched `--tag`/`--only`.

    **`--bail`** — `runWithConcurrency` (the existing pull-based worker pool) gained an optional
    `shouldBail` predicate, checked after every result; once true, the pool stops calling
    `runNext()`'s claim step but never touches an in-flight worker — no hard-abort/cancellation-
    token plumbing into `runProgram`/the interpreter, exactly the scoped-down semantics enterprise decision
    21.3 called for. `args.bail ? (r: RunReport) => !r.ok : undefined` as the predicate — since
    `TestResult.ok`/file-level `RunReport.ok` are already post-retry final verdicts, a mid-retry
    failing attempt never trips it. Files never claimed are simply absent from the returned
    reports array (changed `runWithConcurrency`'s internal array from `R[]` to `(R | undefined)[]`
    then filtered nulls out at the end) — `mergeReports`/`results.json`/`report.html` all already
    tolerate a partial run correctly (same code path a mid-run crash already exercised).

    **`--format ndjson`** — a genuinely separate feature from `results.json` (item 1), confirmed
    explicitly with the user mid-interview after an initial ambiguity: a *live*, line-per-event
    stream (`JSON.stringify` of the same `RunEvent`s `--verbose`'s human renderer already
    consumes), not an end-of-run summary. New `ndjsonEmit` sink in `cli.ts`; when active, replaces
    the human ticker entirely (no buffering distinction needed for `--workers > 1` — unlike human
    text, JSON lines are self-contained and safe to interleave). Amended mid-interview: also
    always written to `report/events.ndjson` (new `packages/reporter/src/events-ndjson.ts`) — not
    stdout-only — so the stream survives even when the invoking process didn't capture it.
    `RunEvent` (`packages/runtime/src/types.ts`) gained an optional `file` field on every variant
    to disambiguate concurrent files' events — set by a new `withFileTag` wrapper in `cli.ts`
    around whichever sink actually runs, **not** threaded through `runProgram`/the interpreter
    itself, deliberately mirroring the exact "file is a display concern, stamped by the CLI"
    precedent `TestResult.file` already established (P#92) — `packages/runtime` stays
    unaware `file` exists as a concept.

    **Verbosity ladder: no change, considered and dropped.** A `--quiet` flag (suppress today's
    one-line-per-test default down to failures + a tally, for CI log volume on large green suites)
    and a `--log-level` replacement for the boolean `--verbose` were both raised and dropped
    mid-interview after the user pushed back on `--quiet`'s value — no concrete near-term
    large-suite CI-noise pain point exists, and replacing `--verbose` would break scripts using a
    flag stable since M2.15 for no compensating benefit. Recorded in `PLAN_ENTERPRISE.md` decision
    enterprise decision 21.6 as "considered and rejected," the same pattern enterprise decision 20 used for its own dropped ideas
    — a real design decision, not a silent omission.

    **Timestamps, on by default.** New `timestamp()`/`withTimestamps()` helpers in `cli.ts` —
    `HH:MM:SS.mmm` wall-clock, one instant captured per printed block (not recomputed per physical
    line within a multi-line block), blank spacer lines left bare (no timestamp on nothing — a
    refinement made while implementing, not part of the original interview). `--no-timestamps`
    opts out, symmetric to `--no-color`. This changes the CLI's default output shape: one existing
    e2e test (`--verbose prints one indented line per step under a test-name header`) asserted an
    exact bare-string line match and needed `--no-timestamps` added to keep testing verbose's
    *structure*, not coupling to this unrelated feature — exactly the golden-fixture update
    enterprise decision 21.7 anticipated, not worked around.

    **GitHub Actions log grouping.** Auto-detected via `GITHUB_ACTIONS` env var, no new flag.
    `formatEvent` gained a `githubActions` parameter — `::group::<name>` replaces the plain
    `test:start` header line and `::endgroup::` is appended to the `test:end` block, only when
    `verbose` is also true (normal mode is already one line per test). Not a GitHub annotation —
    pure log folding, enterprise decision 7's "no GitHub annotations" scope boundary unaffected (same
    distinction enterprise decision 21.8 drew).

    **`--log-file <path>`.** New `makeConsole()` in `cli.ts` — every piece of `run`'s console
    output (human or NDJSON) now flows through one `out.write()` call instead of scattered direct
    `process.stdout.write()`s, so `--log-file` can mirror it; buffers the whole run's output in
    memory rather than opening a real file stream (a run's console output is never large enough to
    justify one), written once via `out.save()` at the end. Always plain text — a new `stripAnsi()`
    regex strips ANSI codes on the way into the buffer, independent of whatever `--no-color`/
    `isTTY` decided for stdout itself.

    **testFlow-tests consumption**: merges into enterprise decision 19/`PLAN_CI.md` (enterprise decision 21.12) — not
    built as part of this milestone. `PLAN_CI.md`'s CI workflow will be built using `results.json`
    artifact upload, `--bail`, and GH Actions log grouping from the start once that milestone is
    picked up.

    **Testing**: 21 new tests, 0 regressions — `packages/reporter` (+7: `renderLastRun`/
    `writeLastRun`/`readLastRun` round-trip + overwrite-narrows semantics, `writeEventsNdjson`
    ordering + empty-list edge case) and `packages/cli` e2e (+13: `results.json` content +
    redaction, `--failed` replay/empty-fallback/narrowing, `--bail` stops a later file/unchanged
    without it, `--format ndjson` line-parseability + file-tagging + `report/events.ndjson` parity
    + full detail without `--verbose` + an unsupported-value usage error, default timestamps +
    `--no-timestamps`, GH Actions grouping's three-way verbose×env-var matrix, `--log-file`
    content parity) plus 1 existing test updated (`--no-timestamps` added to keep an unrelated
    verbose-structure assertion exact). 611/611 across all 6 tested packages (240 lang unchanged,
    202 runtime unchanged, 19 reporter [+7], 68 lsp-server unchanged, 72 cli [+13, 1 modified],
    10 vscode unchanged), up from the 591 M16 baseline.
    `tsc --noEmit` clean on all 6 packages, `npm run build` clean workspace-wide. Two real testing
    gotchas hit and fixed, not initial-implementation bugs: (a) a first draft of the timestamp e2e
    test asserted `{2}` (two) leading spaces after the prefix on a verbose step line, but the
    actual line has three (the timestamp helper's own trailing space plus the step line's existing
    two-space indent) — fixed to `\s+`; (b) a first draft of the `--no-timestamps` opt-out test
    used an unanchored regex that false-matched the summary line's own `now 2026-...T20:15:49.955Z`
    ISO field (which legitimately contains an `HH:MM:SS.mmm`-shaped substring) — fixed to anchor
    on line-start (`^`). SPEC.md §12's `tflw run` row and a new §13 "CI ergonomics + console/log
    output" subsection cover the full feature set; `packages/lang/src/spec-data.ts`'s `CLI_FLAGS`
    gained the 5 new flags (feeds `reference/cli.md` and `tflw docs` for free); `docs-site/guide/
    ci-and-reporting.md` gained 3 new sections and `guide/debugging.md`'s "Isolate a test" section
    gained `--failed`/`--bail`. Verified live: `vitepress build` clean, `vitepress dev` + Playwright
    confirmed `reference/cli.md` renders all 5 new flags and both guide pages render their new
    content.

    **Amended same day: doc-completeness audit, user-requested ("does the doc-site clearly depict
    this update in all relevant places").** The above verification confirmed the *new* pages/
    sections rendered — it didn't check whether *pre-existing* "what does `tflw run` write"
    statements elsewhere had gone stale. They had: `getting-started.md`'s quickstart paragraph,
    `index.md`'s feature card + "Why tflw" bullet, root `README.md` (3 spots: "Why tflw" bullet,
    quickstart paragraph, project-layout table row), `packages/cli/README.md` (2 spots, same
    pattern), and SPEC.md (3 spots: project-layout ASCII comment, §14 architecture diagram, §13's
    top capability summary) all still said only "`report.html` and `junit.xml`," silently missing
    `results.json`. Fixed all of them to name `results.json` too. `packages/cli/README.md`'s own
    `## CLI` usage block turned out stale beyond just this milestone — missing `--only`/
    `--forbid-insecure`/`--evidence`/`--verbose`/`tflw docs`/`tflw lsp`, gaps that predate M17
    entirely — brought fully in sync with `cli.ts`'s actual flag set rather than patched to add
    only the M17 flags, since leaving it half-fixed would still be inaccurate. Three internal
    SPEC.md mentions of "`report.html`/`junit.xml`" as informal shorthand in redaction-mechanism
    prose (not artifact inventories) were deliberately left alone — adding `results.json` to every
    such phrase would be diminishing-returns pedantry, not a real gap. Verified: `vitepress build`
    clean, `vitepress dev` + Playwright confirmed `results.json` renders on both the home page and
    `getting-started.md`; full suite re-run, still 611/611.

### P#112

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

112. **Version-line revision: perf and pentest now gate `1.0.0`, not the browser-era M7 verdict
     alone.** Supersedes P#50's mapping (`0.1.0` API-only → `0.2.0` browser → `1.0.0` "final,
     after the browser-era acceptance verdict, P#41/P#38"). By the time M7 actually shipped
     (2026-07-27/28), `PLAN_BROWSER_PERF_SECURITY.md` had already committed two more arcs — perf
     and pentest — as in-scope, pre-1.0 work, so P#50's placement of `1.0.0` right after the
     browser verdict stranded it mid-roadmap instead of at the actual finish line. New mapping:
     `0.1` (API) → `0.2` (+ browser, done) → `0.3` (+ perf) → `0.4` (+ pentest) → `1.0.0` = the
     **actual first npm publish**, gated on all four arcs plus one final integrated acceptance pass
     (API + browser + perf + pentest together, against the real dogfood app) — not before.
     Reaffirms `PLAN_ENTERPRISE.md` decision 12 ("stays `0.1.0` throughout the arc — tflw isn't on
     npm yet"): `package.json`'s literal `version`/`private` fields don't move for any of these
     internal arcs, only at the real publish. The `0.2`/`0.3`/`0.4` labels are bookkeeping in
     planning docs and `CHANGELOG.md`'s `[Unreleased]` section — never a real git tag or npm
     version. M7's "1.0 gate" framing (this file's own milestone bullet below, PROGRESS.md, SPEC.md
     §15, README.md, docs-site, and already-written git commit messages) is retroactively
     understood as **the browser arc's own acceptance gate** (`0.2.0`-equivalent) — P#41/P#45's
     substance (the acceptance methodology, `tflw migrate` shipping as that arc's deliverable)
     doesn't change, only the version label attached to what M7 actually unlocked. **Rejected:**
     keeping `1.0.0` tied to the browser verdict alone and relabeling perf/pentest `1.1.0`/`1.2.0`
     (the scheme `PLAN_BROWSER_PERF_SECURITY.md` D3 originally used) — that leaves no clean home for
     "everything's actually done," which is precisely the gate the user wants before ever
     publishing.

### D1

<sub>cited from SPEC.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D1 — One language, three execution modes.** tflw grows `tflw load` and `tflw scan`
  alongside `tflw run`. Browser steps, a load `scenario` construct, and a security `scan`
  construct all share the existing request model, `session`/auth, env config, redaction, checker,
  reporter and LSP. Single npm package, single SPEC, additive-only versioning (P#13/P#45
  take real pressure — each mode must justify its vocabulary).

### D5

<sub>cited from SPEC.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Driver boundary (D5)**

- Peer stays **`playwright` core** (not `@playwright/test`), optional, dynamic-imported at first
  browser step, installed via `tflw install-browsers` (P#44 unchanged).
- **Delegate actionability, own assertions.** `locator.click()/fill()` inherit Playwright's
  battle-tested action-level waiting (visible/stable/enabled/receives-events). The **assertion
  retry loop, timeout policy, and 100% of failure text are tflw's own**, polling
  `count()/isVisible()/textContent()` on tflw's clock. Reason: P#9 (a UI failure *is* a
  diagnosis) is structurally impossible on top of Playwright's assertion errors; and API-side
  subject-split retry (P#15) must not live in a vendored dep.

### D6

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/CONSTRUCTS.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Selector model (D6) — resolves the SPEC §11 contradiction**

SPEC currently promises both a global cascade (§11:1032) and "never silent fallback" (P#9)
— incompatible. Resolution: **the noun picks the strategy; only `field` cascades; any non-tier-1
resolution is reported.**

### D7

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/CONSTRUCTS.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Ambiguity & scoping (D7)**

- **Strict: N>1 matches is an error**, never "take the first". The error renders as a diagnosis:
  all N candidates, enclosing context, paste-ready disambiguation.
- **`within <locator> { ... }`** block scopes a group of steps (block form only — a one-step scope
  is a one-line block; grammar is frozen additive-only so an inline `in` suffix stays legal to add
  later).
- **No positional selection** (`nth`/`first`/`last`) — rejected outright; `within` covers the
  legitimate cases.

### D9

<sub>cited from SPEC.md, tflw-tests/scripts/lib/tflw-bin.mjs, tflw-tests/scripts/verify-check-diagnostics.mjs +4 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Escape hatch (D9)**

- **No browser access in JS helpers.** Helpers stay context-in/values-out (P#11). Keeps the
  peer genuinely optional, avoids a permanent Playwright-`Page` compat obligation, and forces
  grammar gaps to surface as language feedback. A narrow tflw-owned facade (evaluate-in-page /
  storage / wait-for-predicate — never raw `page`) is held in reserve **only** if dogfooding
  proves a real gap.

### D10

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Sessions & identity (D10) — no bridge**

- SPEC §3.3 already allows browser steps in a `session` (produce storage state) and api steps
  (produce a cookie jar). **The two representations are never converted into each other.**
- A mixed UI+API test's session contains **two logins in its body** (an API token call *and* a UI
  form login). Establishment cost doubles but is cached once per run per worker.
- Consequence to document loudly: a test that logs in *through the UI form* and then issues an
  `api` step finds that step unauthenticated. This will surprise people once; the teaching error
  points at "use a session for shared identity."
- **Amended 2026-09-28 by `M247` `A` (`D1352`): the jar → context direction is bridged.** A test's
  `as <session>` seeds its browser context with the session's cookies, so the page opens signed in
  and the second, UI login is no longer needed where the app authenticates by cookie. The other
  direction is unchanged: a browser context's storage state is never folded back into the jar, and
  the consequence above still holds for a login made *through the page*.

### D11

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Browser matrix (D11)**

- **Chromium default; `--browser firefox|webkit` switches the whole run; no in-run matrix.** Engine
  is a run-level property in the report header → the one-result-per-test model (report.html,
  junit.xml, retry, flaky-marking) is **completely untouched**. CI matrixes three jobs.
- `tflw install-browsers` takes the same flag. Headless default, `--headed` local. Viewport in
  `tflw.config`. **Device/mobile emulation: out** (additive later).

### D12

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/scripts/verify-notation-parity.mjs +1 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Artifacts & report (D12) — report becomes a directory**

- Today `report.html` is a single self-contained file (`packages/reporter/src/html.ts` inlines
  style+script). Browser runs break this.
- **Failure-first capture:** screenshot on failure · explicit `screenshot "<name>"` step ·
  **Playwright trace on failure and on every retry attempt** (time-travel DOM + network + console;
  the single best answer to "passed locally, failed in CI").
- **Output moves to `report/`** = `report.html` + `assets/`. Base64 inlining retained **only**
  under a configurable byte budget, so API-only runs stay single-file (where that UX is loved).
- **Rejected:** screenshot-per-step by default (the setting everyone enables and nobody reads; the
  road to CI-storage-is-our-top-complaint).

### D13

<sub>cited from SPEC.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Concurrency (D13)**

- **One browser process per run · one fresh context per test · existing in-process file-level
  concurrency unchanged.** Contexts are cheap (~tens of MB, ~ms); the browser process is the
  expensive thing and is shared. Keeps `redactor`/`seed`/`uniqueSeq` as in-process singletons —
  the invasive message-passing rework never happens.
- Accepted+measured risk: one event loop polling many contexts could bottleneck. Empirical; M7
  acceptance against a real webV2 suite is where it's decided. "In-process until measured
  otherwise," not forever.

### D14

<sub>cited from SPEC.md, tflw-tests/scripts/discover-mutation-kills.mjs, tflw-tests/scripts/lib/tflw-bin.mjs +2 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Extended UI capabilities — all four in scope (D14)**

Materially larger than the old M3/M4. Slotted so as not to inflate the core:

- **Network observation** (M3d) — `expect request to "/api/orders" was made` / assert its
  status/body. Reuses the existing request model + redaction; catches optimistic-UI-lies bugs.
- **Network mocking / route stubbing** (M3d) — `intercept`/`stub` grammar. **Requires a documented
  house-style position** on when stubbing is legitimate (default: real fixtures; stub only
  third-party/unavailable deps) or it silently becomes the way people avoid fixtures.
- **Accessibility** (M3e) — axe-core as an assertable subject (`expect page has no critical a11y
  violations`). **Must be built so the scan arc reuses it** (scan-and-assert machinery), not twice.
- **Visual regression** (M4b) — its own milestone (baseline store + update/approval flow +
  tolerance + diff viewer). Precondition already met by D12's `report/` directory. See D15.

### D15

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/scripts/verify-notation-parity.mjs · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Visual-regression baselines (D15)**

- **Committed to repo** at `snapshots/<file>/<test>/<name>.png` (diffable in code review).
- **Platform-key pinned** (OS + browser + engine version in a sidecar). Comparing across a
  different platform key is a **hard teaching error**, not a tolerance knob — font hinting / subpixel
  AA between a dev's GNOME session and a CI container never reconcile, and every fuzz threshold that
  tried ended up too loose to catch anything. Docs prescribe generate+verify in the CI image
  (testFlow-tests has compose → free there).
- **`mask <locator>`** clause on the assertion (dynamic regions — timestamps, avatars, order IDs).
- **`tflw run --update-snapshots`** writes baselines with a before/after/diff triptych in the
  report.

### D16

<sub>cited from SPEC.md, tflw-tests/apiV2/src/load-admin/load-admin.service.ts, tflw-tests/scripts/verify-provenance.mjs +1 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Execution model (D16) — dedicated `scenario` blocks (k6-style)**

- A **new top-level `scenario` construct** with a per-VU lifecycle (think time, pacing) — *not*
  riding on `run`. This is a genuinely second execution model.
- `action`s remain the reuse unit — a scenario body composes existing actions, so the functional
  suite's building blocks are reusable without rewriting (the leverage over k6, where the load
  script is a second drifting implementation).
- **Data strategy:** each VU needs its own identity — `unique`/`session` machinery (already
  parallel-safe: `seed.ts` sub-seeds, shared `uniqueSeq`, per-test jar clones) is the foundation.
- `tflw load --scenario <name>`.

### D17

<sub>cited from SPEC.md, tflw-tests/tflw-acceptance/README.md, tflw-tests/scripts/verify-provenance.mjs +1 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Workload model (D17) — both, arrival-rate taught as default**

- `ramp to N users over 30s` (**closed** — VUs loop; back off when the system slows → coordinated
  omission → optimistic latency).
- `ramp to N rps over 30s` (**open** — arrival-rate; queues build; honest saturation; the only
  model that validates an SLA).
- `tflw init --load` scaffolds the **open** form; docs lead with it and explain why.
- **Novel diagnostic:** report warns when a closed run's VUs spent >X% of wall time waiting
  ("your load backed off; results understate latency"). No other tool emits this.

### D18

<sub>cited inside a range only · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Language semantics under load (D18)**

- **`think 2s` / `think 1s to 3s`** legal **only inside `scenario`**; the checker rejects it inside
  `test`. Named `think` (not `sleep`) so P#8's `sleep` ban survives where it was aimed
  (functional sync hacks) — under load, think time is a modeling primitive, not a hack.
- **`expect` inside a scenario aborts the *iteration*** and counts it toward the error rate; never
  aborts the run. Definition unchanged ("hard-fail the unit of execution"), scope changes (test
  under `run` → iteration under `load`). Keeps every existing `expect`-laden action portable into a
  scenario.
- **`check`** keeps its exact meaning (record, continue within the iteration). Both feed the
  error-rate metric that `threshold` reads.

### D19

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +11 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Generator architecture (D19)**

- **Multi-process load generator; API-only scenarios.** Load generation is CPU-bound (TLS / JSON
  parse / ajv / redaction scanning) → one Node process caps at one core; k6 is Go for this reason.
  Processes stripe `uniqueSeq` by index (id ≡ i mod n) — a few lines, **no message passing** (the
  Q13 objection doesn't apply here).
- **Browser steps rejected inside `scenario`** in v1.1 (a browser VU is ~50–100 MB; 500 is
  infeasible) — checker teaching error; revisit additively.
- **Generator self-diagnosis (diagnostics pillar):** track per-process event-loop lag + CPU
  saturation; when tflw *itself* is the bottleneck the report says so and **invalidates its own
  results** — "the load generator saturated at 4,200 rps; measured latency reflects tflw, not your
  system." Almost no load tool tells you this.

### D20

<sub>cited from tflw-tests/ops/systemd/tflw-perf.timer · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Scope (D20) — full active scanner**

tflw crawls and actively probes for OWASP Top 10 including exploitation attempts. Acknowledged as
the largest and most speculative build of the three; the guardrail + oracle design below is what
keeps it honest and safe. Reuses existing assets: `allow hosts` (§3.7), bundled `ajv` + OpenAPI
`$ref` resolution (§6.2.1), `--forbid-insecure`/`--evidence`, the request model, redaction.

### D21

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +13 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Safety / authorization (D21) — layered default-deny**

1. **`allow hosts` mandatory for scans** — an un-allowlisted host is a hard error (existing
   machinery/tests/docs).
2. **Named non-wildcard affirmation in config** — `authorized target "https://localhost:4001"
   reason "self-hosted test fixture"`. Not a boolean; wildcards rejected by the checker; the reason
   is printed in the CLI summary and embedded in the report → every scan artifact records what was
   claimed.
3. **Public targets require a CLI flag that cannot live in config** — so a committed config can
   never make CI scan the internet by itself. Loopback / RFC1918 targets don't need it.
   **✅ M131a** — `--allow-public-target <origin>`, origin-valued and repeatable, `TF065`/`TF066`,
   two doors (checker + probe engine), address class read from the URL with no DNS lookup ever.
4. **Destructive probe classes opt-in per class, default off** (resource exhaustion, data
   destruction, mass enumeration). Default corpus is detection-oriented — reveal a flaw without
   exercising it. **✅ M130b2** — `probe mutating`, an opt-in sub-clause of `authorized target`.
   Shipped as a Tier 2 requirement without anyone noticing it discharged this layer; recorded by
   M131a/D337.
5. **Throttled by default** — a scan never accidentally becomes a DoS. **✅ M131a, as an asserted
   bound rather than a declared pace**: probes are strictly sequential, one in flight per assertion,
   and a test holds that property. A declared pace (`probe rate`) is deferred until the first change
   that permits two probes to be in flight simultaneously — a condition, per D336, not a milestone.

### D22

<sub>cited from SPEC.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Attack surface + oracle (D22)**

- **Surface = OpenAPI seed + captured-traffic seed.** Consume apiV2's `/openapi.json` for the
  endpoint/param/type surface; *also* seed from requests the functional suite actually made (real
  auth, real valid bodies to mutate from) → attacks land on realistic requests that reach real code,
  not synthetic ones that 400 first. Sidesteps building a blind crawler for Tiers 1-3; Tier 4 adds
  the crawl.
- **Oracle = differential + invariant, not a signature DB.** A finding = a mutated request violates
  an invariant the baseline held: differential response vs. a control payload · 5xx / stack trace in
  body · an authz boundary flipping 403→200 · unredacted PII in a body. No CVE/signature corpus to
  maintain and rot (Tier 4's active corpus is the one exception and is versioned deliberately).
- **Every finding emits a runnable `.tflw` repro** — a finding is a failing test you re-run, never a
  mystery flag. Diagnostics pillar applied to security.

### D24a

<sub>cited from SPEC.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**Thresholds & output (D24a)**

- `threshold p95 duration < 800ms` / `threshold error rate < 1%` — aggregate assertions over the
  run.
- **Output:** a **metrics JSON** (percentiles, rps, error rate, timeline) + **each threshold mapped
  to one junit test-case** so existing CI gating works unchanged. HTML report gains a load view
  (timeline, percentile bands, the back-off/saturation warnings). **Full report-generation design:
  `PLAN_REPORTS_PERF_SECURITY.md` R1–R6, R11** (independent `LoadReport` type, `load-report.html`,
  inline-SVG charts, per-second-buckets + HDR histogram, live console + partial-on-SIGINT,
  thresholds+inconclusive gating).

### D25

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D25 — Version-line revision (2026-07-28, amends D3 and the version map above).** The
  browser-era M7 verdict (side-by-side vs. raw Playwright, `tflw migrate`, 266/266 real acceptance
  tests) landed and passed, but the user does not intend to publish until performance and pen-test
  are *also* in and dogfooded against the real app — so `1.0.0` can't sit right after M7 the way the
  original D3 had it. Full detail + rationale in `PLAN.md` decision 112 (the canonical record — D3/
  the version map here were edited in place to match rather than duplicating the reasoning twice).
  One new terminal milestone — an integrated full-scope acceptance pass across API + browser + perf
  + pentest together — is the actual `1.0.0` gate, not yet named/scheduled since perf/pentest
  haven't started. **Rejected:** the original `1.1.0`/`1.2.0` labels for perf/pentest (stranded
  `1.0.0` mid-roadmap instead of at the finish line, same rejection PLAN.md decision 112 records).

### D26

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +2 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D26 — Perf: after-hook-under-load policy (2026-07-30, resolves §5's flagged open item).**
  A scenario's `after` hook is **skipped by default per iteration** under `tflw load` — running it
  every iteration would double request volume and pollute the very metrics the run is trying to
  measure with cleanup-request latency, undermining D19's honest-saturation goal. A scenario that
  genuinely needs teardown (releasing a held resource/seat lock) opts back in with an explicit
  `cleanup` clause. **Rejected:** always running it (same reasoning, inverted) and never running it
  with no override (some scenarios do need teardown to avoid leaving load-test junk data behind).
  **Superseded 2026-08-29 by `D781`/`D782` (`M157`), and left standing rather than amended
  (`D787`).** The text above is unedited on purpose: `D781` adopts *"always running it"* — the first
  of the two alternatives this entry names and refuses — and an entry cannot be edited into adopting
  the option it rejects without erasing the record that the option was considered in 2026-07-30 and
  why it lost, which is the log's whole purpose. The evidence is `PLAN_M157` §2.4's three arms: the
  pollution this policy exists to prevent already happened on the **`before`** side, unconditionally
  and with no keyword, at the same 96 ms p95 against a 37 ms control — so the gate protected the
  rare side (4 bare `after` blocks in the dogfood suite) and left the common one open (61 bare
  `before`). `D782` removes hook time from the reported duration entirely, which is the defect this
  entry observed; `D783` keeps the behaviour reachable as `teardown never` / `teardown on success`.

### D27

<sub>cited from tflw-tests/apiV2/src/load-admin/load-target.constants.ts, tflw-tests/scripts/verify-security-target.mjs · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D27 — Perf: target-sequencing inversion, same shape as browser's (2026-07-30).** Same
  reasoning as D2's rejection of a synthetic browser target: the apiV2 deliberately-contended
  endpoint + load-mode DB reset (§4.2) **land first**, as their own testFlow-tests-side milestone,
  before any `scenario`-grammar work starts. Every later perf milestone then validates against a
  real degrading target from day one rather than a synthetic stand-in that could mask gaps a real
  contended endpoint would surface — the exact trap D2 called out for M3.

### D29

<sub>cited from SPEC.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D29 — Perf: multi-scenario concurrency is in v1 scope (2026-07-30, amends D16/D17).** A
  single `tflw load` invocation can run multiple `scenario` blocks concurrently (mixed workload
  shape, matching k6's `scenarios` map) — not deferred additively as originally assumed. Scheduled
  as its own milestone (D28) after single-scenario correctness is proven, not built into the first
  milestone directly, so the smallest-possible-unit milestone stays smallest. R6's per-scenario
  metric breakdown (`PLAN_REPORTS_PERF_SECURITY.md`) was already designed for this.

### D30

<sub>cited from SPEC.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D30 — Perf: `tflw init --load` scaffold placement (2026-07-30).** Bundled into the first
  grammar milestone rather than deferred — it only needs the `scenario`/`threshold` grammar that
  milestone already builds, and landing it early lets that same milestone's docs-site examples
  point at real scaffold output instead of hand-written prose.

### D31

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/README.md, tflw-tests/tflw-acceptance/perf/k6/checkout-burst.js +6 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D31 — Perf: acceptance bar (2026-07-30).** Mirrors M7's actual method (not a conversion tool —
  `tflw migrate` is unrelated, it rewrites deprecated *tflw* syntax, not raw Playwright/k6 scripts):
  the same load scenario against the contended endpoint is hand-written in both tflw and k6,
  measured numbers compared within tolerance, and the two novel diagnostics (D17's back-off
  warning, D19's self-saturation invalidation) are demonstrated firing — things k6 doesn't surface.
  No k6-to-tflw conversion tooling is in scope; nothing in this plan asked for one.

### D32

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M35B_INVESTIGATION.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D32 — Perf: load-engine hardening scoped as M35, a fast-follow to M34, not a reopening of it
  (2026-07-31).** M34 shipped and passed its own diagnostics/thresholds bar, but was honest that
  D31's numeric half did not hold: tflw trailed k6 by ~3x on the contended checkout scenario, root-
  caused (not just observed) to a ~2x tflw-vs-raw-fetch per-POST-request overhead that compounds
  under real contention. Rather than reopen M34 (already committed, its own write-up already states
  the mixed verdict accurately), the fix is a new milestone, M35, scoped below — same reasoning as
  M4a deferring worker hardening pending real measurement: the measurement now exists, so the work
  is justified, but it's additive to the perf arc, not a correction of M34's own scope.

### D33a

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M35B_INVESTIGATION.md +3 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D33a — acceptance tolerance: within ~10% of k6 (revised 2026-07-31 — user tightened from an
  initial ~25-30% recommendation).** Not 1:1 parity — tflw's interpreted single-process Node
  generator vs. k6's compiled Go one still makes exact parity unrealistic, and D31 itself says
  "agree within tolerance," not "match exactly" — but 10% is a materially tighter bar than the
  original proposal. Closes M34's ~3x gap to something small and explainable rather than zero.
  Practical consequence: D33e's ≥5%-of-overhead cutoff for secondary hot spots is now load-bearing,
  not just opportunistic — a single fix (the redaction hypothesis alone) closing a ~3x gap to
  within 10% is optimistic, so M35b likely needs to actually address multiple hot spots the
  flamegraph surfaces, not just the dominant one, to hit this bar.
  **Amended 2026-08-01 (M40, D55's fallback):** the ~10% bar remains as-is for throughput and for
  p95 on uncontended/light-contention targets (both were met or within noise on every clean
  measurement this arc produced — M38's throughput, M39's rung D). A separate, explicit tolerance
  now applies to **p95 specifically on a real-row-lock-contended target: ~50%** — after M36 (D40,
  D42) and M40 systematically refuted every concrete client-side mechanism candidate (connection
  ceiling, VU-dispatch overhead, per-iteration bookkeeping compounding), the remaining ~46-49% p95
  gap under contention (M38: 46%, M39: 49.2%) is treated as the honest, measured baseline for this
  specific scenario shape — an inherent interpreted-Node-vs-compiled-Go scheduling difference under
  real lock contention, not a fixable bug this arc found evidence for. See §2.11/`acceptance/
  README.md`'s "M40" section for the full elimination trail.
  **Amended again 2026-08-01 (M44, D73) — the ~50% figure is superseded; it was measuring the wrong
  thing.** M43 (§2.14) found that every combined-duration p95 this arc reported since M38 (46%,
  49.2%, 48.1%, and M42's pinned-Client 32.0%) summed the scenario's uncontended `GET /products`
  lookup together with the contended `POST /orders` checkout into one number, while k6's own
  `checkout-burst.js` tags and thresholds the checkout leg alone. With M43's per-endpoint reporter
  fix shipped and `checkout-burst.tflw` retagged (`as "checkout"` / `for "checkout"`), M44 re-ran the
  scenario checkout-scoped and found the true contended-p95 gap is **~17.5%** (80.3ms vs. k6's
  68.4ms, 3 runs each side) — not 46-50%. **The contended-p95 tolerance is now ~20%**, keeping the
  same headroom-above-measured design intent as the original ~10% throughput bar, rather than the
  ~50% figure that was calibrated against an inflated metric. Throughput's ~10% tolerance is
  unaffected (9.5% measured checkout-scoped, unchanged in kind from every prior clean throughput
  reading). See §2.15/`acceptance/README.md`'s "M44" section for the full re-measurement and the old
  metric's own inflation shown side-by-side (combined p95 103.3ms avg vs. checkout-scoped 80.3ms avg,
  same three runs). D74 (§2.16, M45's pinned-connection bar) is anchored to this 17.5%/80.3ms figure
  going forward, not M42's superseded number.
  **Confirmed for good 2026-08-01 (M47, §2.18) — the arc's final closing measurement.** Re-running
  the full ladder fresh (checkout-scoped, 3 runs each side, post-M45-pinning): rung D
  (dogfood-post-uncontended) landed at **-2.6%** (tflw *ahead* of k6 on p95 this round — a sign-flip
  from M46's own +2.90%, both readings noise around a closed gap); rung E (checkout-burst) landed at
  **+6.85%** (tflw behind, same accepted-ceiling story as M46's 5.86%, still comfortably inside the
  ~20% bar). Throughput leads k6 on both rungs. **No further re-scoping — the ~20% contended-p95 /
  ~10% throughput tolerance stands as this arc's final acceptance bar**, met with large headroom on
  real, final numbers. See `acceptance/README.md`'s "M47" section for the full three-way (tflw/k6/
  Artillery) ladder and the pentest-arc (D33d/D52/D56/D64) unblock decision made alongside it.

### D33c

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M35B_INVESTIGATION.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D33c — investigation time-box: one more hypothesis pass, then ship + document.** If M35a's
  flamegraph refutes or only partially explains the gap via the redaction hypothesis, chase the
  next-highest hot function it actually shows, fix that, then close the milestone — ship whatever
  improvement was found and document the residual gap honestly (same standard M34 already set),
  rather than an open-ended chase for a fully-explained 0% gap.

### D33d

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D33d — arc ordering: M35 finishes before the pentest arc starts.** Keeps the established
  one-arc-at-a-time discipline (D3/`PLAN.md` decision 112) instead of splitting attention across
  two open arcs. M35 is small and already bounded (three sub-milestones), so this is a short delay
  before pentest begins, and it leaves the perf arc in a clean, fully-passing state first.

### D33e

<sub>cited from tflw-tests/tflw-acceptance/perf/profile/FINDINGS.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M35B_INVESTIGATION.md, tflw-tests/tflw-acceptance/perf/profile/analyze-profile.mjs · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D33e — secondary hot spots: fix anything ≥ ~5% of measured overhead.** If M35a's flamegraph
  shows other non-trivial costs beyond the primary redaction hypothesis (candidates already flagged
  below: `setHeader`/`buildHeaderMap` per-header allocation, `mkStep`'s spread-object allocation,
  `cookieJar.clone()` per iteration), M35b fixes anything crossing that cutoff, not just the single
  dominant cause and not everything down to noise — the same data-driven boundary D33c's time-box
  already established for the investigation itself.

### D34

<sub>cited from tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M35B_ROOT_CAUSE.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D34 — resolved: invest one more bounded pass (M35b), via direct instrumentation rather than
  another synthetic rebuild.** M35a-2's deeper pass exhausted the checkable-hypothesis list (D32's
  original redaction candidate, every D33e secondary hot spot, and three new ones that pass added —
  chain depth, `sendRequest` shape, full trace/`StepResult` allocation) without confirming a fixable
  mechanism, and found the gap reproduces at 1 VU with zero concurrency (a ~15x per-iteration
  latency gap, 78.9% vs 13.8% idle) — ruling out D33c's original "concurrency/scheduling-density"
  framing too. Eight separate synthetic reimplementations of tflw's request pipeline all failed to
  reproduce the gap, which is itself informative: the cause lives in the real interpreter code, not
  in anything isolable and rebuildable standalone. Resolved via `/grill-me` on 2026-07-31 (D35-D38
  below) — invest in one more bounded, direct-instrumentation pass (M35b) before falling back to
  re-scoping D33a's tolerance.

### D35

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M35B_ROOT_CAUSE.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D35 — M35b time-box: one tick-log pass + one instrumentation pass, then ship + document
  regardless of outcome.** Same bounded-effort convention D33c already established for M35a — one
  `node --prof`/`--prof-process` tick-log pass first (free, no source changes), one
  `performance.now()`-checkpoint instrumentation pass of the real call chain if the tick-log doesn't
  resolve it, then stop and write up whatever was found either way. Not open-ended, and not a fixed
  hypothesis count — a fixed *tool budget* (two distinct diagnostic passes), since the point of this
  round is to escalate to better tools, not to keep guessing candidates the way M35a-2 did.

### D36

<sub>cited inside a range only · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D36 — M35b target: the isolated echo-server harness only, not the real acceptance target.**
  Keeps this measurement directly comparable to M35a/M35a-2's own numbers (`acceptance/perf/
  profile/`) and free of the real target's own DB row-lock contention, which would confound
  fine-grained timing checkpoints. Validating that whatever's found also explains the real ~3x gap
  is M35c's (re-measure's) job, not this one's.

### D37

<sub>cited from tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M35B_ROOT_CAUSE.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D37 — if M35b confirms a fixable mechanism: stop, write up, check in before any fix code.**
  This is an investigative milestone, not a fix milestone. A fix would touch real interpreter
  internals on a hot path — deserves its own scoped go-ahead once the mechanism is actually known,
  the same pattern M35a already used (stopped for direction rather than auto-proceeding into a fix).

### D38

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D38 — if M35b is still inconclusive after its time-box: re-scope D33a's tolerance, not another
  investigation round.** Avoids indefinite sunk-cost investigation on top of what M35a/M35a-2/M35b
  will have already spent. If this triggers, the next conversation is "what tolerance is realistic
  given a genuinely unexplained ~3x gap," not "what else can we try."

### D39

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M36_CONCURRENCY.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D39 — reopening.** M35 (a-d) is treated as complete and its own write-ups stand unchanged;
  M36 is a new, separately-scoped milestone continuing the same investigation thread, not a
  reopening of M35 itself. The pentest arc (D33d) is further delayed until M36 also reaches a
  stop condition (fix shipped and re-measured, or refuted and reported) — same one-arc-at-a-time
  discipline (D3), just with perf's own end pushed later than D33d originally assumed.

### D40

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M36_CONCURRENCY.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M36_SESSION_REFRESH.md +2 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D40 — hypothesis.** Node's global `fetch()` (backed by undici) may cap concurrent connections
  per origin below tflw's configured VU count — so tflw's 60 "VUs" may not actually hold 60
  simultaneous in-flight requests against the server the way k6's Go-native client does. Grounded
  in the shape of M35d's own evidence: VUs measured 84-86% blocked/back-off time on a target whose
  contention is a real, serialized Postgres row lock, and the gap to k6 is a roughly stable
  multiplier (not diffuse) across both M34's and M35d's measurements — exactly what an
  under-utilized client-side concurrency budget would produce, independent of the per-call `fetch()`
  cost M35b/M35c already fixed. Distinct in kind from M35b's finding: that was a process-wide
  per-call CPU/latency tax; this is a request-dispatch/concurrency-management question — how many
  requests tflw actually keeps in flight at once, not how expensive each one is.

### D41

<sub>cited from tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M36_CONCURRENCY.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M36_SESSION_REFRESH.md, tflw-tests/tflw-acceptance/perf/profile/concurrency-groundtruth-instant.mjs +4 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D41 — investigation plan, one bounded pass (same convention as D33c/D35/D38).** Instrument the
  actual concurrent in-flight request / open-socket count during a run — a counter around dispatch
  in `packages/runtime/src/http.ts`, or hooking undici's `diagnostics_channel` events — and compare
  it against the configured VU count, on two targets: the isolated echo-server harness
  (`acceptance/perf/profile/`, control, already re-baselined post-M35c at 4,470 iter/s) and the
  real `checkout-burst.tflw` acceptance target, with k6's equivalent concurrency as the reference
  point on the same targets. One measurement pass: confirm or refute the ceiling exists and, if it
  does, whether it's close enough to the VU count to explain the ~3x gap's *magnitude* (not just
  its existence) — then stop and report either way, before writing any fix code (mirrors D37's
  "stop and check in" pattern from M35b).

### D42

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M36_CONCURRENCY.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M36_SESSION_REFRESH.md +1 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D42 — fallback if refuted.** If in-flight concurrency tracks the configured VU count closely
  (no meaningful ceiling), the next real candidate is scheduling/dispatch overhead inside the
  `RampUsersWorkload` spawn model itself — specifically, how much wall-clock time elapses inside
  one VU's own loop between a request resolving and the next one being issued, which under a
  contended endpoint could look identical to a concurrency ceiling from the outside (fewer
  effective requests reaching the server per second) without actually being a connection-pool
  limit. That would be a second, separately-scoped pass, not automatic. If that pass is also
  inconclusive, D38's original fallback applies: re-scope D33a's tolerance rather than open a third
  investigation round.

### D43

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D43 — the real root cause, found 2026-08-01.** While running D42's own pass against the real
target (above), an instrumentation artifact (impossible negative "dispatch gap" values, real-target
only) led to discovering a genuine bug: `runLoadCore` establishes each scenario's session **once**
(`baseSessionHeaders`, `interpreter.ts:430-438`) before the VU loop starts, and every iteration
clones that same frozen snapshot (`interpreter.ts:453`). `refreshSessions` (`interpreter.ts:1105-1132`)
correctly re-authenticates on a 401 and updates the shared `sessionCache` — but only ever writes
the fresh headers into *that one iteration's own* `ctx.sessionHeaders`, never back into
`baseSessionHeaders`. With `testFlow-tests`' dev-environment `JWT_ACCESS_TTL=5s` (already known and
documented — `acceptance/README.md`'s "session resilience" section, `checkout-burst.js`'s own
comment header — but never measured for cost), this means: once the shared token first expires
(~5s into `checkout-burst.tflw`'s 20s ramp), **every single subsequent iteration** re-authenticates
— not periodically, continuously — because the stale snapshot is never updated. Measured across
three real-target runs: 40-42% of all iterations pay for a full extra `POST /auth/login` round
trip; from the 5s mark to the end of the 20s scenario (75% of its own window), the reauth rate is
100%. **Causally confirmed via an environment-only A/B** (no source touched): temporarily raising
`testFlow-tests/.env`'s `JWT_ACCESS_TTL` from `5s` to `10m` (so the bug structurally can't fire),
then restoring it — throughput went from ~172-219/s to **528.4/s** (vs. k6's 620/s, ~1.17x — down
from ~3.2-3.4x), and the p95 threshold, which had failed on every single prior run in this entire
arc (M34, M35d, every M36 re-check), **passed outright** (105ms vs. the 250ms bar). Full write-up:
`acceptance/perf/profile/FINDINGS_M36_SESSION_REFRESH.md`. **This — not D40's concurrency ceiling
(refuted) and not D42's dispatch overhead (refuted) — is the real, dominant, fixable driver of the
whole M34→M35→M36 gap.** No fix code written; all temporary instrumentation reverted (confirmed
via a clean debug-marker grep + full 372/372 runtime + 106/106 CLI test pass), `testFlow-tests/.env`
restored to `JWT_ACCESS_TTL=5s`. Per this arc's own established stop-and-check-in convention
(D37/M35b→M35c): **stopping here, awaiting explicit direction before scoping or writing the actual
fix** (`runLoadCore`'s session setup needs to stay in sync with `sessionCache` instead of freezing a
one-time snapshot — exact approach not yet decided).

### D44

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/scripts/verify-provenance.mjs, tflw-tests/tflw-acceptance/perf/profile/bench-session.tflw +1 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D44 — fix strategy: re-derive session state from `sessionCache` every iteration, not a frozen
  snapshot.** `runLoadCore`'s scenario setup keeps its existing upfront `sessionCache.ensure(name,
  ..., true)` calls (`interpreter.ts:432-439`) for their fail-fast value (a broken `session` block
  still errors the whole run immediately, before any VU spawns, rather than 60 VUs independently
  discovering it) — but `runIteration` (`interpreter.ts:441-497`) stops cloning the frozen
  `baseSessionHeaders`/`baseCookieJar` snapshot (`interpreter.ts:453/455`) and instead calls
  `sessionCache.ensure(name, decl, config, tc, false)` fresh, per session, at the top of every
  iteration. On a cache hit (the overwhelmingly common case — no expiry in play) this is a `Map.get`
  plus awaiting an already-resolved promise: negligible, and `load.test.ts`'s existing "a session
  opted into via `as <name>` establishes once before the loop, not once per iteration" test should
  keep passing unchanged (a healthy session never triggers a second `runSession()` call). The
  win: reads always come from the one place `refreshSessions` already correctly updates
  (`sessionCache`), so a reactive 401-triggered refresh from *any* VU is immediately visible to
  *every* VU's next iteration — not just the one VU that happened to hit the 401 — and `oauth2`
  sessions get `ensure()`'s existing proactive TTL re-check for free, which the current snapshot
  design never benefited from either. Rejected alternative: patching `baseSessionHeaders` in place
  only when a reactive refresh fires — achieves the same end state but needs new plumbing from deep
  inside `execSteps`/`refreshSessions` back up to `runIteration`, and (being purely reactive) never
  helps `oauth2`'s proactive path. Chosen for being simpler *and* more complete, not just simpler.

### D45

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D45 — also close the relogin-storm race, in the same pass.** `refreshSessions`
  (`interpreter.ts:1105-1132`) currently calls `sessionCache.invalidate(name)` unconditionally
  before re-establishing — if several VUs hit 401 on the same stale token near-simultaneously (the
  expiry-boundary moment this whole bug was found from), each one discards whatever the *previous*
  one just installed and pays for its own redundant `POST /auth/login`, even though the first
  refresh already made the cache current. Bounded and self-limiting (at most one extra login per VU
  genuinely in flight at that exact instant, not proportional to iteration count) — but the user
  chose to close it now rather than leave it, since D44 already touches this exact code path.
  Design: `SessionCache` gains a cheap synchronous accessor exposing the *current* cached promise
  for a name as an opaque handle (e.g. `currentRef(name): SessionRef | undefined`, `SessionRef` a
  type alias for `Promise<SessionOutcome>` — opaque to callers, compared only by `===` identity,
  same guarded-by-identity pattern `ensure()`'s own TTL-eviction already uses at
  `interpreter.ts:926-931`), plus a guarded re-establish method (e.g. `reestablish(name, staleRef,
  decl, config, tc)`) that only actually invalidates + re-logs-in if the cache's live entry is still
  exactly `staleRef` — otherwise it's already been refreshed by someone else, so it just returns the
  current (already-fresh) `ensure()` result with no redundant network call. `EvalCtx` (`eval.ts`)
  gains a new optional field, `readonly sessionRefs?: ReadonlyMap<string, SessionRef>`, populated
  wherever `sessionHeaders`/`cookieJar` are captured from `sessionCache.ensure()` — for this fix,
  scoped to `runLoadCore`'s per-iteration read only (D44's own new call site); the regular `tflw
  run` ctx-building path is left populating nothing (`sessionRefs` stays `undefined` there), so
  `refreshSessions` degrades to today's unconditional-invalidate behavior for that path — zero
  behavior change, zero regression risk outside the load engine, where the 60-VU-scale storm
  scenario doesn't realistically arise the same way. `refreshSessions` itself calls
  `sessionCache.reestablish(name, ctx.sessionRefs?.get(name), ...)` instead of
  `invalidate()`+`ensure()` directly.

### D46

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/bench-session.tflw, tflw-tests/tflw-acceptance/perf/profile/echo-server.mjs +1 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D46 — milestone scope: fix + tests only; re-measurement is a follow-up milestone (M38).**
  Mirrors this arc's own M35b (root cause) → M35c (fix + unit tests) → M35d (re-measure) precedent.
  M37 stops once the fix is implemented, verified by unit tests, and the full suite is green — it
  does **not** re-run `checkout-burst.tflw` against the real testFlow-tests target or update
  `acceptance/README.md`'s verdict. That's M38, scoped separately once M37 lands.

### D47

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D47 — pursue the residual gap now, not defer to the pentest arc.** Both of
  `checkout-burst.tflw`'s own thresholds already pass (p95 < 250ms, error rate < 1%) — the
  remaining ~11.3%/~46% gap is only visible against D33a's stricter tflw-vs-k6 comparison, not a
  functional problem with the scenario. Pursued anyway, at the user's explicit direction, as one
  more bounded pass before accepting it as a permanent open item.

### D48

<sub>cited inside a range only · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D48 — targets: the two existing local harnesses only, no new target.** Considered adding a
  self-hosted `httpbin`-style container for a dialable-latency dimension neither existing harness
  has; rejected — `echo-server.mjs` (zero-latency, no contention) and testFlow-tests' real dogfood
  app (real DB contention) have both been proven reliable and reproducible across M35a-M38, and a
  third target would duplicate most of what they already cover. Public shared instances
  (httpbin.org, reqres.in, etc.) are out of consideration entirely — repeated automated load-test
  traffic against a shared public service the user doesn't control is exactly the kind of usage
  those services ask you not to send, independent of whether it would even give reproducible
  numbers (shared rate limits, noisy neighbors, no control over their infra).

### D49

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/k6/dogfood-get-only.js, tflw-tests/tflw-acceptance/perf/k6/dogfood-post-uncontended.js +7 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D49 — method: rebuild M34's isolation ladder with k6 counterparts at every rung, not just
  repeat checkout-burst for confidence.** M34's own root-cause table (`acceptance/README.md`)
  isolated tflw's per-request overhead by escalating workload shape (GET-only → POST-uncontended →
  POST-contended) but only ever compared tflw against a raw `fetch` script at each rung — never k6,
  which is the actual comparison D33a's tolerance is about. Rebuilding the same ladder with k6
  scripts at each rung answers a question M34 never could: does the tflw-vs-k6 gap already exist on
  a plain GET, only appear once a `POST` body enters the picture, or only widen once real
  contention (the Postgres row lock) is added? Concretely, five rungs (echo-server has no
  contention mechanism, so its ladder is two rungs, not three):
  - **echo-server** (zero-latency, no shared state): (a) GET-only, (b) POST with body — both
    already have tflw-side scripts (`bench.tflw`'s GET/POST pair); new k6 counterparts needed,
    none exist yet for this harness.
  - **dogfood** (real Postgres): (c) GET-only (session auth), (d) POST uncontended
    (`POST /cart/items`, static body, no shared row), (e) POST contended (the acceptance scenario
    itself, already built as `checkout-burst.tflw`/`checkout-burst.js`). (c) and (d) need new
    `.tflw` scenario files (M34's own numbers for these rows came from ad-hoc runs, never saved as
    fixtures) and new k6 scripts (none exist for anything but the full contended scenario).

### D50

<sub>cited inside a range only · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D50 — sample size: 3 tflw runs + 2 k6 runs per rung**, a step up from M35d/M38's 2+1
  baseline since this series exists specifically to separate real signal from noise across more
  configurations (5 rungs) than any prior single-scenario re-measure. Echo-server rungs are cheap
  (~8-20s each) so the extra runs cost little; dogfood rungs need a load-target reset
  (`POST /admin/load/reset`) before every run, so cost is higher there but still bounded.

### D51

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D51 — scope: investigation + write-up only, no fix.** Same precedent D37 already set for
  M35b ("if M35b confirms a fixable mechanism: stop, write up, check in before any fix code") —
  whatever the ladder finds, a fix on this hot path (`execApi`/`prepareBody`/`sendRequest` in
  `packages/runtime/src/interpreter.ts`, the same code M34's original table already implicated but
  never pinned to a line) gets its own scoped go-ahead once the actual mechanism is known, not an
  auto-proceed within the same milestone.

### D52

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D52 — arc ordering + stop condition.** M39 finishes before the pentest arc (v0.4.0) starts —
  same one-arc-at-a-time discipline (D3) as every prior milestone in this thread, and M39 is
  bounded (15 tflw runs + 10 k6 runs total across 5 rungs), so this is a short delay, not another
  reopening of the whole perf arc. **If the ladder is inconclusive** (doesn't clearly localize
  where the tflw-vs-k6 gap opens or widens): re-scope D33a's tolerance and close the thread, the
  same fallback D38 already used for M35b, rather than open an M40. An inconclusive result after
  one well-instrumented, multi-rung pass is itself informative — it would suggest the residual gap
  is an inherent interpreted-Node-vs-compiled-Go architecture difference, not a fixable bug, and
  the tolerance should be loosened to match reality rather than chased indefinitely.

### D53

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D53 — root-cause first, fix separate (a new M41).** M39 localized *where* the gap lives (p95
  tail, specifically under real row-lock contention) but not *why* at a code level — the
  compounding-overhead mechanism is still a hypothesis. Explored `runLoadCore`'s VU-iteration loop
  directly (`packages/runtime/src/interpreter.ts`) before asking: `runIteration` calls the exact
  same `execSteps`/`execApi`/`sendRequest` chain `tflw run` uses for every ordinary test (not a
  load-isolated code path) — so a blind fix attempt on this hot path risks regressing every
  functional test in the suite, not just load runs. Given that blast radius, M40 stays
  investigation-only; mirrors M35a/M35b→M35c's own precedent of stopping to check in once the
  mechanism is known, before any fix code (D37/D51's convention, applied a third time).

### D54

<sub>cited inside a range only · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D54 — method: instrument the real call chain at 1 VU vs. 60 VU on `checkout-burst`, not
  echo-server.** Same direct `performance.now()`-checkpoint technique as M35b's decisive step
  (temporary checkpoints added to the real `interpreter.ts`/`http.ts` source, rebuilt into
  `dist/cli.cjs`, run for real, then reverted — never shipped as permanent code, matching M35b's own
  convention). Echo-server has no contention mechanism at all, so it structurally cannot reproduce a
  p95-under-contention effect — the instrumented target has to be the real dogfood endpoint.
  Concretely: checkpoint every boundary in `runIteration`→`execSteps`→`execApi`→`sendRequest`, run
  `checkout-burst.tflw` once at 1 VU (no contention — an intra-process baseline for tflw's own
  bookkeeping cost) and once at the full 60-VU ramp (real contention), and compare what share of
  each iteration's wall time is *not* spent waiting inside `sendRequest`'s `fetch()` call (i.e.
  session-cache reads, header building, `execSteps` dispatch, trace/redact construction, VU-loop
  continuation) between the two runs. If tflw's own bookkeeping share grows disproportionately at 60
  VU relative to 1 VU, that's direct, real-code evidence for the compounding hypothesis — the same
  kind of decisive, non-speculative finding M35b's own instrumentation step produced (which, notably,
  found a *different* root cause than the candidates first suspected — direct instrumentation reveals
  whatever's actually eating the time, not just confirms one named hypothesis going in).

### D55

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D55 — stop condition: bookkeeping share meaningfully larger at 60 VU confirms the mechanism and
  proposes M41; flat/noise-level refutes it.** If confirmed, M40 writes up the specific mechanism
  (which boundary in the chain, and roughly how much of the tail it accounts for) and proposes a
  separate M41 fix milestone scoped around that mechanism — not an auto-proceed within M40 itself,
  since the fix would touch shared hot-path code and needs its own explicit go-ahead plus the full
  regression suite (currently 374 runtime + 106 CLI tests) green before anything else builds on top
  of it. If the bookkeeping share doesn't move (within noise), that refutes the compounding
  hypothesis — same fallback D38/D52 already used once each: re-scope D33a's tolerance specifically
  for contended-tail-latency scenarios (exact number to be set from what M40 actually measures, not
  pre-committed here) and close the thread, no M41.

### D56

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D56 — arc ordering: M40 (and M41, if it happens) still finish before the pentest arc (v0.4.0)
  starts.** Third time this line gets pushed out (M36 first pushed it, M39 reaffirmed it, now M40/M41
  again) — same one-arc-at-a-time discipline (D3) as every milestone in this thread. Justified by
  M40 being a single bounded investigation pass (not iterative if inconclusive, per D55's stop
  condition), and by the shared-code blast radius identified in D53: starting the pentest arc's own
  work on top of a not-yet-understood hot-path performance characteristic would make any future fix
  here harder to land cleanly against a moving codebase.

### D57

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/raw-fetch-bench-dogfood.mjs · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D57 — one more bounded root-cause pass, aimed at the HTTP-client/protocol layer, not another
  architecture redesign.** Given real OS-level parallelism (just tested) showed zero improvement, a
  parallel-VU-execution-model redesign (worker_threads or multi-process VU sharding) would almost
  certainly not close the gap either — that whole design axis is now off the table. What's left after
  eliminating five separate client-side mechanisms across M36/M40/this session is something at the
  level of how Node's `fetch()`/undici issues and completes an individual HTTP request differently
  from Go's `net/http` client — mirrors this arc's own M35a→b→c and M39→M40 precedent (confirm a
  specific mechanism before committing to any fix) rather than jumping straight to an uncertain fix.

### D58

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/raw-fetch-bench-dogfood.mjs · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D58 — method: adapt `raw-fetch-bench.mjs` (M35a) to the real contended target, compare its p95
  directly against k6.** `raw-fetch-bench.mjs` already exists as a bare Node `fetch()`-loop script
  with zero tflw interpreter/session/redaction machinery, built for M35a's CPU-profiling comparison
  against echo-server. M41 adapts it (or a sibling script) to hit the real dogfood `checkout-burst`
  target with bearer auth, the same 60-VU/20s ramp shape, against **both** rung D (uncontended) and
  rung E (contended) for a proper apples-to-apples read against the existing ladder — not just the
  contended target alone. If the raw loop's p95 gap vs. k6 matches tflw's own (~48% on the contended
  rung): the cause is isolated to Node's fetch()/undici stack itself, not any tflw code. If the raw
  loop's gap collapses toward k6's: something specific in tflw's own `execSteps`/session/redact call
  chain is still responsible despite M40's bookkeeping-share finding, and needs one more targeted
  look. Same sample size as the ladder's own convention (D50): 3 raw-loop runs; k6's side reuses this
  session's already-fresh runs (629.5/s p95=68.13ms, 642.5/s p95=69.62ms on the contended rung) rather
  than re-measuring an unchanged baseline, mirroring M40's own reuse of M36's D40 finding instead of
  redundant re-testing.

### D59

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/raw-fetch-bench-dogfood.mjs · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D59 — stop condition, per outcome.** *Isolated to Node's HTTP stack* (raw loop's gap matches
  tflw's own): confirms by elimination — now a sixth angle, across M36/M40/this session's `--workers`
  test/M41 — that the gap is inherent to Node's runtime HTTP implementation versus Go's, not a bug in
  tflw's own code. An HTTP-client swap (undici's `Pool`/`Client` API tuned directly, or an alternate
  library) is a real but high-effort, uncertain-payoff bet with no guarantee it moves a runtime-level
  characteristic. Per this arc's D51/D52/D55 bounded-effort convention: don't open that bet
  speculatively — re-confirm D33a's ~50% contended-p95 tolerance (already covering 46%/49.2%/48.1%,
  three independent measurements) and let the pentest arc start. No M42. *Isolated to tflw's own code*
  (raw loop's gap collapses toward k6's): the good outcome — a real, fixable target exists. M41 stays
  investigation + write-up only regardless of outcome (same discipline as M39/M40); a fix gets its own
  explicit-go-ahead milestone (M42) scoped around whatever the raw-loop comparison specifically
  isolates, not an auto-proceed inside M41 itself.

### D60

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/raw-fetch-bench-dogfood.mjs · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D60 — scope: isolation test first, in the existing raw harness, zero tflw code touched.**
`raw-fetch-bench-dogfood.mjs` (M41) is a standalone one-off Node process, so importing `undici` there
carries none of M35b's fetch()-poisoning risk — sidesteps that problem entirely for this milestone.
Mirrors this arc's own investigate-before-fix precedent (M35a→b→c, M39→M40, M41 itself): confirm the
hypothesis cleanly in a disposable harness before any real runtime design work.

### D61

<sub>cited from tflw-tests/tflw-acceptance/perf/profile/raw-fetch-bench-dogfood.mjs · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D61 — one clean pinned-Client variant only, no capped-Pool variant in the same pass.** A
pinned-per-VU `undici.Client` (one `Client` per VU, HTTP/1.1, created once at worker spawn, reused
for the VU's full lifetime) is the direct Artillery/k6 mirror and the only variant this milestone
tests. A `Pool` with `connections` capped to exactly `users` is a different hypothesis (bounded
sharing vs. true 1:1 pinning) — deliberately left out to keep this milestone's verdict attributable
to one specific mechanism, not blurred across two.

### D62

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D62 — success bar: must approach ~1-2% to count.** Only a pinned-Client result landing near the
user's original ~1-2% target counts as confirming the hypothesis and justifying a follow-on
milestone. Anything short of that — including a real but partial improvement, e.g. into the 15-20%
range — is treated the same as a refutation: a fourth negative result (after M36's concurrency
ceiling, M40's bookkeeping-share, M41's raw-fetch reproduction), and D33a's ~50% contended-p95
tolerance stands for good, with no further HTTP-client-layer chase after this.

### D63

<sub>cited inside a range only · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D63 — the poisoning-avoidance design question is deferred to a from-scratch M43.** M42 does not
design how tflw's real `sendRequest`/`runLoadCore` could use pinned connections without re-triggering
M35b's ~18.6x fetch()-poisoning landmine for the non-load `run` path that shares the same interpreter
process — that's real implementation design work, and only matters if D62's bar is met. If M43 gets
triggered, it scopes that question itself, from scratch, via its own grill-me round.

### D64

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D64 — arc ordering: re-blocks the pentest arc.** Unlike M41 (which delivered a legitimate close
and left the pentest arc unblocked), M42 is a real, live investigation the user explicitly reopened
knowing that — per this arc's own one-arc-at-a-time discipline (D3, D33d/D52/D56), the pentest arc
(v0.4.0) waits for M42's result. Sixth time this ordering line gets pushed out.

### D65

<sub>cited inside a range only · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D65 — one M42, isolation-test only, no tflw runtime changes.** Same shape as M41/M35a: extend the
script, run 3× on rung E (the rung that matters — rung D's uncontended gap is already small and near
D33a's ~10% tolerance), write up the verdict. No split into sub-milestones; the change is small
enough (one new function in an existing script) not to warrant one.

### D66

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D66 — research grounding: one bounded, inline websearch pass, not delegated.** Run directly by the
main session (not handed to a background agent, per the incident above) before the write-up above —
confirmed the undici/Artillery primary-source claims and surfaced the open undici#1203 issue as
honest supporting (not conclusive) context. No further research pass planned; the isolation test
itself is the actual source of truth from here.

### D67

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/tflw/checkout-burst.tflw · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D67 — endpoint identity ships as automatic AND explicit, together, this milestone.** Every `api`
step gets an identity of `(service, method, path.raw)` for free, zero grammar changes, works
retroactively on every existing fixture. On top of that, a new optional trailing clause —
`api POST /orders as "checkout"` — lets an author assign an explicit label, shipped in this same
milestone rather than deferred (R6 called this "per-tag," a separate axis from "per-endpoint";
D67 reunifies them into one milestone since the explicit form is what this arc's own comparison
actually needs).

### D68

<sub>cited inside a range only · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D68 — an explicit tag replaces the identity, k6-style.** When present, `as "label"` alone
determines the bucket — matching k6's `{name: 'checkout'}` exactly, not merely relabeling a
still-path-keyed bucket. Untagged steps fall back to the automatic `(service, method, path.raw)`
identity. This is what lets `checkout-burst.tflw`'s POST step share an identity with k6's own
`checkout`-tagged request for a true apples-to-apples read.

### D69

<sub>cited inside a range only · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D69 — all three report surfaces, this milestone.** `load-results.json` gets the per-endpoint
breakdown for free (`LoadReport`/`LoadScenarioReport` grow an additive `endpoints` field, no separate
serialization code). `load-report.html` reuses the *already generic* `renderMetricsSection()`
(`packages/reporter/src/load-html.ts:55-74` takes a heading + `LoadMetrics` + thresholds already —
confirmed by reading the file before asking) once per endpoint inside each scenario's section — a
small addition, not a rewrite. Live console gets a compact one-line-per-endpoint table. `junit.xml`
needs no *new* mechanism (it's already threshold-driven, one `<testcase>` per threshold —
`packages/reporter/src/load-junit.ts:25-26`), it just also walks each endpoint's own scoped
thresholds (D70) the same way it already walks a scenario's whole-iteration ones.

### D70

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/tests/.checkonly/threshold-unknown-label.tflw · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D70 — scoped thresholds ship this milestone.** New grammar: `threshold p95 duration for "checkout"
is less than 250ms` — the `for "label"` clause matches either an explicit tag or an automatically-
derived `METHOD path.raw` string. Without it, `threshold` keeps meaning exactly what it means today
(whole-iteration-scoped). This directly replaces `checkout-burst.tflw`'s existing threshold with the
true equivalent of k6's own scoped one (D72).

### D71

<sub>cited inside a range only · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D71 — all four milestones (M43-M46) scoped in full today**, not one-at-a-time. Front-loads M45's
design (the pinned-connection mechanism, D75) and M46's shape before M43/M44 have run — accepted
risk that M44's real numbers could still shift M45/M46's assumptions; scoped anyway per explicit
instruction.

### D72

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/tflw/checkout-burst.tflw · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D72 — fixtures and checker gain real coverage.** `checkout-burst.tflw`/`.js` retag the POST step
`as "checkout"` (already matches k6's own `name: 'checkout'` tag verbatim — no k6-side change
needed) and swap the whole-iteration threshold for the new `for "checkout"`-scoped one. Untagged
fixtures (`bench.tflw`, `echo-*`, `dogfood-get-only`, `dogfood-post-uncontended`) are untouched —
automatic identity covers them with zero edits. New checker diagnostic **TF034** ("threshold `for`
clause references a label no step in this scenario declares or derives") — the next free code after
TF033, catching a typo'd `for "checkotu"` at check-time instead of it silently evaluating against an
empty/missing bucket at runtime.

### D73

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D73 — D33a's contended-p95 tolerance is re-scoped immediately after this milestone**, not deferred
to M46. `leg-split-diag.mjs`'s own diagnostic put the true unpinned gap at ~18% (17.75%, 18.1%);
M44's job is to confirm that number lands the same way inside tflw's real, shipped report (not the
throwaway script) and set D33a's tolerance to match it directly — a real number from a real report,
not a placeholder pending M45.

### D74

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D74 — the strict ~1-2% bar still applies**, now measured against M44's corrected baseline rather
than the original 48-52% numbers it was set against. Re-affirmed explicitly (not assumed) given the
starting gap shrank by roughly an order of magnitude between when D62 set the bar and now — the bar
is about reaching parity with k6, not about how large the gap being closed happens to be.

### D75

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D75 — the mechanism is Node's native `node:http`/`node:https` `Agent({keepAlive: true})`, not
`undici`.** M35b's own root-cause finding is specific to the userland `undici` package; `node:http`
is a structurally separate implementation Node has shipped natively for years, never touched by that
bug. A new load-only send path — `sendRequest`/`fetch()` stays completely untouched for `tflw run` —
uses `http.request()`/`https.request()` with a per-VU `Agent({keepAlive: true})`, created once in the
existing per-VU closure (`interpreter.ts`, the `(async () => { ...while (performance.now() < runEnd)
await runIteration(); })()` block around line 533-541) and reused for that VU's full lifetime, mirroring
Artillery's/k6's own default and M42's own finding that this is what closes most of the gap. Stays in
the main process — no IPC, no child-process complexity, unlike extending `mtlsWorker`'s pattern to
all load traffic (the rejected alternative — would add per-request IPC serialization overhead that
could itself erode a meaningful share of the latency win pinning is meant to deliver).

### D76

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D76 — Candidate A: TCP_NODELAY/Nagle asymmetry (primary suspect).** `httpPinned.ts`'s pinned send
path calls `lib.request(url, {...}, resolve)` then `req.end(bodyBuffer)` and never calls
`req.setNoDelay(true)`. Node's raw `http`/`https` module does not disable Nagle's algorithm on its
own — the caller must opt in explicitly. Confirmed via source reading + web research that every
other client in this comparison already does: `undici`'s own `connect.js` calls
`socket.setNoDelay(true)` unconditionally on every connection (so `fetch()` — tflw's pre-M45
unpinned path, and every non-load `tflw run` — has always had this), and Go (k6's implementation
language) disables `TCP_NODELAY` by default for every `net.Dial`-established TCP connection. tflw's
brand-new pinned path is the one client in this whole arc that leaves Nagle on. Nagle interacting
with a peer's delayed-ACK timer (~40ms) is a well-documented cause of intermittent head-of-line
stalls specifically when a small request body is written in a separate `socket.write()` from its
headers — exactly the checkout POST's shape, and exactly a tail-latency (p95) symptom rather than a
throughput one, consistent with M45's own finding that throughput already leads k6 while only p95
lags (a systemic per-request cost would show in both; an intermittent stall shows in the tail
alone).

### D77

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D77 — fix directly, no isolation diagnostic.** Unlike M41/M42's mechanisms (speculative,
required a throwaway harness to confirm before touching real code), this one already has an
external, citable root cause and a single well-precedented, zero-downside fix
(`req.setNoDelay(true)` right after `lib.request(...)`, trivially revertible). Apply it directly to
`httpPinned.ts` and remeasure with this arc's own standard 3-runs-per-side protocol (load target
reset before every run, both `checkout-burst` and `dogfood-post-uncontended`, fresh k6 baseline in
the same window) rather than building another isolation script first.

### D78

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D78 — Candidate B: percentile algorithm mismatch (documented, not changed — investigated second).**
`LatencyHistogram.percentile()` (`histogram.ts:84-94`) uses nearest-rank over a bucketed histogram
(3-sig-fig rounding at record time, D19's deliberate HDR-histogram-style tradeoff for constant-size,
mergeable IPC payloads regardless of sample count). k6's `TrendSink.P()` (`metrics/sink.go`) uses
linear interpolation over exact, unbucketed raw sample values. Nearest-rank-on-real-samples is
known to bias slightly high vs. interpolation on right-skewed distributions, plus up to ~0.1-0.5%
relative rounding from the bucketing itself. This is real but architectural — D19's tradeoff still
serves every other load report every tflw user sees, so `percentile()`'s algorithm is **not**
changed globally. Instead, after D77's remeasure, a throwaway script (not shipped code) computes
k6-style linear interpolation over that same run's raw per-iteration samples and reports it
alongside the shipped nearest-rank number, so the bias is a measured quantity in the write-up, not
just an asserted direction.

### D79

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D79 — stop condition.** After D77 (Nagle fix, remeasured) and D78 (percentile bias quantified):
if the residual checkout-scoped p95 gap lands clearly small (**<3%**, roughly M45's own
dogfood-side result) once the quantified percentile bias is accounted for, declare this chase
closed and proceed to M47 — this is the practical JS/V8-vs-Go ceiling. If a meaningful residual
remains, allow **at most one further bounded root-cause pass** (D80, mirroring M41's own "one
pass" discipline) before accepting whatever's left as the ceiling regardless of the literal D74
number — no open-ended chase, consistent with this arc's own repeated precedent (D35/D38/D51).

### D80

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D80 — secondary mechanisms, sequential only.** Server-side Nagle on testFlow-tests' NestJS/Node
HTTP server, per-request `AbortSignal.timeout()` allocation overhead in the pinned hot path, and
Node event-loop/GC jitter under sustained load are plausible but weaker candidates. They are **not**
investigated in this pass; they're the reserve for D79's "one further pass" only if the gap is
still ≥3% after D77/D78.

### D81

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/artillery/dogfood-get-only.yml, tflw-tests/tflw-acceptance/perf/artillery/echo-get-only.yml +1 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D81 — extended at the user's explicit direction to a three-way ladder (tflw + k6 + Artillery),
2026-08-01.** M46d added Artillery as a corroborating comparator on two rungs only (D, E). The user
asked for the *final* acceptance round itself to compare all three tools across the whole ladder,
not just the two rungs M46d happened to need. Scope call, made directly (no full grill-me — the
shape is a mechanical extension of M46d's already-proven method, not a new design question):

- **All five rungs get an Artillery counterpart**, including echo-server A/B and dogfood GET-only
  C — cheap to build (echo-server has no auth; C reuses M46d's `processor.cjs`) and the user asked
  for all three tools compared "in this acceptance," not just the two contention-relevant rungs.
- **Rungs A-C keep M39's own exclusion from the D33a tolerance check and from any tflw-vs-other
  conclusion** — tflw's generator self-saturates on these near-zero-latency targets (D19), a
  separately-diagnosed phenomenon unrelated to client-protocol overhead. Artillery's numbers on A-C
  are reported for completeness (a real three-way reading, and a bonus k6-vs-Artillery data point
  neither tool self-saturates on) but, like tflw's own A-C numbers since M39, are not used to draw
  conclusions about the residual gap or D33a's tolerance — same framing M39 already established for
  these rungs, just extended to the third tool.
- **Rungs D and E are the trustworthy three-way comparison**, same as M39/M44/M45/M46d. Artillery's
  configs for these two already exist (`acceptance/perf/artillery/checkout-burst.yml`,
  `dogfood-post-uncontended.yml`) — M47 re-runs them fresh under the same 3×-per-rung protocol as
  the other two rungs, not reusing M46d's own numbers (mirrors M39's "re-measured fresh" precedent
  for checkout-burst rather than reusing M38's numbers).
- **Calibration for the three new Artillery rungs (A/B/C) targets k6's p95**, not tflw's — tflw's
  own numbers on these rungs are the self-saturated, unreliable side per M39, so bisecting against
  them would just be calibrating against noise.

### D82

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/apiV2/src/load-admin/load-admin.service.ts, tflw-tests/tflw-acceptance/perf/k6/search-read.js +3 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D82 — "improve the app" means widen load-test surface, not general fixes.** Two new endpoint
  dimensions, both already implemented in apiV2, neither needing new business logic:
  - **Rung F — search-read** (`GET /products?q=<term>&sort=...`): real Postgres full-text search
    (`to_tsvector`/`plainto_tsquery`), not just an indexed lookup like rung C's `GET /health` —
    genuine query cost on an uncontended, public, read-only path. 120 seeded bulk products
    (`seed.ts`'s `BULK_COUNT`) give it a real result set to search over.
  - **Rung G — ticket-write** (`POST /tickets`): a second uncontended write shape, distinct from
    rung D's single-row `POST /cart/items` — `TicketsService.create` writes a `Ticket` row *and* a
    companion `TicketEvent` row (`logEvent(..., CREATED, ...)`) synchronously, so it's a genuinely
    different write cost, not a repeat of D. No uniqueness constraint on tickets (unlike
    `POST /products/:id/reviews`, which is both rate-limited *and* `@Unique(['userId','productId'])`
    — checked and rejected as a rung candidate: a fixed load user/product pool 409s permanently
    after each pair's first success, which tests the uniqueness wall, not throughput).
  - **One real app change**: `LoadAdminService.reset()` currently deletes the load user's orders
    but not tickets — extend it to also delete the load user's tickets (cascades to `ticket_events`
    at the DB level, mirroring the existing orders-cascade comment), adding `ticketsDeleted` to
    `LoadResetResult`, so repeated `tflw load`/k6 runs against rung G stay repeatable instead of
    accumulating debris between runs.

### D83

<sub>cited inside a range only · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D83 — rungs F/G are tflw-vs-k6 only, not three-way.** Explicit user call this session, diverging
  from M47's own three-way default — no Artillery configs for the new rungs.

### D84

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/k6/checkout-burst.js, tflw-tests/tflw-acceptance/perf/k6/dogfood-post-uncontended.js +2 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D84 — p50/p99 are reported, not gated.** tflw already computes `p50`/`p90`/`p95`/`p99` per
  scenario for free (`interpreter.ts:619`, `timeline.ts`) — no runtime change needed, just extraction
  into the write-up. k6's default `summaryTrendStats` only includes `p(90)`/`p(95)` — every new (F/G)
  and existing authoritative (D/E) k6 script gets `summaryTrendStats` extended to include `p(50)` and
  `p(99)` explicitly. D/E's tflw-side p50/p99 can be read from M47's own already-captured histogram
  output (no tflw re-run needed there); D/E's k6-side needs one fresh 3-run pass per rung since the
  option change only takes effect on a new run. No new D33a-style tolerance is set on p50/p99 this
  milestone — see the real numbers first, especially whether the contended rung (E) shows a
  materially wider gap at p99 than at p95 (lock-queueing tails plausibly bite harder there); that's
  a finding to report, not a bar to pre-commit to.

### D85

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

- **D85 — rung lettering stays contiguous.** F = search-read, G = ticket-write, keeping the A-E
  convention rather than a separate namespace.

### D88

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**D88 — landed the fix.** `req.destroy()` on an in-flight request surfaces as a generic
`ECONNRESET`/"socket hang up" on `error` — not a distinguishable code — so the isolation script's
timeout detection (and the shipped fix) uses a closure flag, not the caught error's shape (verified,
not assumed). `httpPinned.ts`'s `signal: AbortSignal.timeout(opts.timeoutMs)` replaced with a
manually-hoisted `setTimeout`/`clearTimeout` spanning both the request and the body-read loop below
it (matching the original's actual scope — `AbortSignal.timeout()` stayed attached to `req` through
body streaming too, not just time-to-first-byte; an earlier draft of this fix cleared the timer on
the `response` event alone and was caught and corrected before landing, since that would have
silently stopped enforcing the timeout during a slow body drip). Full suite green (390 runtime + 107
CLI, typecheck, build).

### D93

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +3 more · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D93 — single DSL keyword.** `scenario` and its mandatory `as load` clause are removed entirely.
  Every top-level block is `test "name" { ... }`. Breaking change, no deprecation period (project is
  pre-1.0/unpublished, consistent with prior breaking-change precedent in the decision log).

### D94

<sub>cited inside a range only · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D94 — kind inferred from workload presence.** A `test` block containing a workload clause (any
  of D97's new keywords) is a performance test; one without is a functional test, exactly like
  today's `test` blocks. No explicit marker keyword survives.

### D95

<sub>cited inside a range only · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D95 — one AST node type.** `TestDecl`/`ScenarioDecl` collapse into a single `TestDecl` with
  nullable `workload`/`thresholds`/`cleanup` fields. `Program.scenarios` is removed; `Program.tests:
  TestDecl[]` is the only array, in file declaration order (required by D97's execution model).

### D96

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +1 more · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D96 — field exclusivity, checker-enforced.** `retry N` or `with each` together with a workload
  clause in the same block is a hard checker error (extends the existing D19 pattern — browser
  steps inside a workload-bearing test stays rejected the same way).

### D97

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D97 — distinct named keywords per workload shape**, not a generalized stage-sequence construct.
  Five workload kinds total, each its own top-level keyword inside a `test` body:
  - `ramp to N users/rps over <dur>` — existing, unchanged.
  - `hold N users/rps for <dur>` — new: constant/steady-state load (mirrors k6 `constant-vus`/
    `constant-arrival-rate`).
  - `step users` / `step rps` — new: a block header followed by `to N for <dur>` lines, one per
    level (mirrors k6 `ramping-vus`/`ramping-arrival-rate` fed a staircase-shaped stage list, but
    surfaced here as its own keyword rather than a generic stage list per D97's framing).
  - `spike users` / `spike rps` — new: a block header followed by a mix of `hold N for <dur>` and
    `to N over <dur>` lines (baseline → ramp up → hold peak → ramp down → baseline).
  - `run N iterations across M users` (shared-iterations) / `run N iterations per user across M
    users` (per-vu-iterations) — new: count-bounded, no duration at all (mirrors k6
    `shared-iterations`/`per-vu-iterations`).
  Exact token wording may still be refined at implementation time; the forms above are working
  drafts, approved in this session, following house spelled-out style and reusing `ramp to ... /
  over ...` phrasing where it already fits.

### D98

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D98 — every new shape supports both closed (users) and open (rps) variants**, matching `ramp`'s
  existing dual support. Same closed-model back-off diagnostic (D17) applies uniformly to every
  closed (users) kind except the two count-based kinds (D101).

### D99

<sub>cited from packages/runtime/README.md · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D99 — `tflw load` is dropped entirely.** Since kind is inferred per-block rather than
  per-file/per-array, a dedicated load-only command loses its rationale. Its power-user tuning
  flags (`--workers`, duration/ramp overrides) move onto `tflw run` itself, scoped to apply only to
  whichever blocks in the file are workload-bearing.

### D100

<sub>cited inside a range only · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D100 — `tflw run` executes every block in strict file declaration order**, interleaved across
  kinds, single process — not batched by kind. A workload-bearing block's full duration/iteration
  count blocks the next declared block regardless of its kind. `--skip-load` skips every
  workload-bearing block for fast iteration (necessary precisely because of this strict-order
  choice — without it, a functional test declared after a long workload always pays its full cost).

### D101

<sub>cited inside a range only · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D101 — unified single-file reporting.** One `report.html` (no `load-report.html`, no linking
  `index.html`) and one `junit.xml`, each with one entry per block in strict execution order,
  reading top-to-bottom exactly like the file's declaration order. `step`/`spike` blocks require a
  per-stage/per-phase metrics breakdown within their own report entry (separate percentile/
  threshold numbers per level/phase) — an aggregate-only number would hide the exact thing these
  shapes exist to reveal.

### D102

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D102 — count-based workloads keep `think` pacing, drop the D17 diagnostic.** `think`
  (pending the separate rename, see `PLAN_THINK_TO_PAUSE.md`) remains legal inside a count-based
  workload body — it's per-VU-iteration pacing, orthogonal to the outer termination condition. The
  D17 back-off diagnostic is skipped for these two kinds specifically because it has no duration to
  divide by (structurally undefined, not a withheld feature).

### D103

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D103 — migration diagnostic for leftover `scenario`.** A `scenario` keyword found post-removal
  produces a specific, named error pointing at the new syntax (e.g. "`scenario` was removed — write
  `test \"name\" { ramp to ... }` instead"), consistent with this codebase's teaching-diagnostics
  philosophy (the TLS/proxy hint system, TF031/TF034 messages) rather than a bare parse failure.

### D104

<sub>cited inside a range only · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D104 — fixture migration order.** `testFlow/acceptance/perf/`'s 12 `scenario` files move to
  `testflow-tests/tflw-acceptance/` (per `PLAN_UNIFIED_RUN_DOGFOOD_REORG.md` Phase 2) BEFORE being
  migrated to the new unified `test` syntax — the move carries old-syntax files (still valid under
  today's unchanged grammar at move time), and migration happens once, in place, at the new
  location, after this plan's language changes ship.

### D105

<sub>cited from CHANGELOG.md, CONTRIBUTING.md, SPEC.md +2 more · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D105 — generic scope, not workload-only.** `parallel`/`sequential` applies to *every* `test`,
  functional (API/UI) or workload-bearing alike — not just load tests. Confirmed feasible by reading
  `packages/runtime/src/browser.ts`: one shared `PWBrowser` process per run, but a fresh, isolated
  browser **context** per test (and per retry attempt), so concurrent functional/UI tests don't
  require a deeper rearchitecture. `SessionCache` (already built to dedupe concurrent session
  establishment for load scenarios) extends to functional sessions for free.

### D106

<sub>cited inside a range only · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D106 — syntax: a bare header modifier**, same slot as today's `retry N`/`as <session>`:
  `test "name" parallel` / `test "name" sequential`. Fixed position in the existing header sequence
  — after `as <session>`, after `retry N`, before end-of-line — matching `parseTest`'s existing
  fixed-order convention (`packages/lang/src/parser.ts`) rather than free-form placement.

### D107

<sub>cited from packages/lang/GRAMMAR.md · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D107 — both keywords are real, writable keywords.** `sequential` is legal and explicit (a no-op
  vs. omitting it), so an author can self-document intent next to a `parallel` neighbor. Confirmed
  no collision: `grep -n "'parallel'\|'sequential'" packages/lang/src/*.ts` matches nothing today.

### D108

<sub>cited inside a range only · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D108 — default is sequential, for every test kind, amending D100.** No keyword means sequential
  — this already matches `tflw run`'s existing functional-test loop (`runProgramInner`'s plain `for`
  over `cases`, `packages/runtime/src/interpreter.ts`), so functional-only files are unaffected. It
  **is** a behavior change for workload-bearing tests: today's `tflw load` runs every scenario in a
  file concurrently by default (`load-testing.md`'s "Multiple scenarios in one run"); going forward
  that becomes an explicit `parallel` opt-in. Migration cost confirmed near-zero: every real fixture
  under `acceptance/perf/` has exactly one `test` per file (`grep -c "^test "`), so only a handful of
  synthetic multi-scenario tests in `packages/cli/test/e2e.test.ts` need `parallel` added to keep
  demonstrating today's concurrent case.

### D109

<sub>cited from SPEC.md, packages/runtime/README.md · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D109 — grouping rule: consecutive-run batching.** Walking `program.tests` in file order, a
  maximal run of consecutive `parallel`-marked tests forms one batch that executes concurrently; a
  `sequential`/default test always runs alone, blocking before and after. Worked example: tests `A,
  B(parallel), C(parallel), D` execute as `A -> (B || C) -> D`. This supersedes D100's "single global
  order, never batched" wording — declaration order still anchors everything, but consecutive
  `parallel` runs collapse into one concurrent batch instead of forcing every test to fully complete
  before the next starts.

### D110

<sub>cited from SPEC.md · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D110 — `--skip-load` renamed `--skip-workload`.** Matches the new generic vocabulary now that
  `tflw load` no longer exists as a command; identical behavior otherwise (skip every workload-bearing
  test, regardless of which batch it belongs to).

### D111

<sub>cited from SPEC.md · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D111 — execution mechanism: reuse `runLoadCore`'s existing `Promise.all(scenarioTasks)` pattern,
  not the `--workers` fork/IPC mechanism.** Confirmed via code research
  (`packages/runtime/src/interpreter.ts:597-835`) that these are two unrelated axes already living in
  today's codebase:
  - **In-process concurrency between tests** (what `parallel`/`sequential` needs) is exactly
    `runLoadCore`'s existing shape: independent async tasks per scenario, launched together via
    `.map(async (acc) => { ... })`, awaited together via `await Promise.all(scenarioTasks)`. The
    unified engine generalizes this: a batch (D109) becomes one `Promise.all` group over that batch's
    members, each member internally picking functional-single-shot or VU-loop-until-duration
    execution per its own `workload` field; a singleton batch is just `await`ed directly, preserving
    today's plain sequential `for`-loop behavior as the degenerate case.
  - **`--workers N`** (`packages/cli/src/cli.ts`'s `fork(process.argv[1], ['--internal-load-worker'],
    ...)`) is process-level horizontal scaling of *one workload-bearing test's own target
    population/rate* across CPU cores (`shareOfWorkloadTarget` stripes `users`/`rps` across shard
    index/count) — it has no notion of, and needs no change for, which batch a test lives in. Each
    forked worker already only runs the workload-bearing subset of the file (`runLoadShard`/
    `loadWorkerCommand` never touch functional tests today) — that scoping, restated in D99, composes
    unchanged: the main process runs the *entire* unified program (functional tests once, plus its
    own striped shard-0 share of every workload-bearing test, batched per D109); additional forked
    workers each run only the workload-bearing subset as shards 1..N-1; `mergeLoadShardReports`
    pools every shard's contribution to a given test by name, exactly as today, regardless of which
    parallel batch that test was declared in.

### D112

<sub>cited from SPEC.md, packages/runtime/README.md · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D112 — report/console display order is declaration order, independent of completion order.**
  Extends D101's "one entry per block in strict execution order, reading top-to-bottom exactly like
  the file's declaration order" — now that "execution order" and "display order" can genuinely
  diverge (two tests in a `parallel` batch may finish in either order), results are collected keyed
  by each test's original declaration index and rendered/reported in that order, never in
  completion order. A `with each` (data-table) test's own per-row cases are unaffected by
  `parallel`/`sequential` either way — that keyword governs only this test's relation to *other*
  tests in the file; its own row-cases keep iterating sequentially internally, exactly as today.

### D113

<sub>cited from SPEC.md · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D113 — `--workers` is explicitly scoped to workload-bearing tests only, enforced by a CLI check,
  not just a documentation note.** There's no legitimate use case for forking processes over a
  purely functional test — running "the same functional test as different processes" buys nothing
  (no population/rate to stripe, no percentile aggregate to merge; a functional test is a single
  pass/fail, not a target you can divide). D111 already established that forked workers never
  execute functional tests by construction (`runLoadShard`/`loadWorkerCommand` only ever handle the
  workload-bearing subset) — D113 makes the *user-facing* boundary explicit instead of leaving
  `--workers N` on an all-functional file as a silent no-op: `tflw run --workers N` (`N > 1`) on a
  file with zero workload-bearing tests emits a non-fatal warning ("`--workers` has no effect — this
  file has no workload-bearing tests") and proceeds on a single process, matching this codebase's
  existing non-fatal-warning style (the coordinated-omission back-off warning, the
  generator-saturation warning) rather than a hard error — a file mixing functional and workload
  tests is a legitimate, unaffected case, so only the *fully*-functional file triggers it.
  `parallel`/`sequential` themselves stay exactly as decided in D105-D109 — global, generic keywords
  with no kind restriction; this decision narrows `--workers` only, not the new keywords.

### D114

<sub>cited from packages/runtime/README.md · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D114 — live console output for a `parallel` batch buffers per test, flushing atomically on
  completion.** D112 only settled the *final* report/summary order (declaration order); it left open
  how the *live* event stream behaves while a batch is actually in flight. Today's console
  (`formatEvent`, `packages/cli/src/cli.ts`) prints each `RunEvent` (`test:start`/`step:end`/
  `test:end`) the instant it fires — safe today only because functional execution is strictly
  sequential, so the stream can never interleave. Once two tests in the same `parallel` batch run
  concurrently, their events can genuinely interleave in wall-clock time (e.g. two `--verbose` tests'
  indented step lines landing mixed together, no way to tell which line belongs to which test).
  Resolution: each test's events are buffered as they occur; the *whole* block for one test
  (`test:start` line, every step line, the closing `test:end` line) is flushed to the console as one
  atomic write the instant that test finishes — never split mid-block. Two tests' blocks can still
  appear in either order live (whichever finishes first prints first), unlike the final report which
  always reorders to declaration order — this decision fixes live-stream readability only, it doesn't
  change D112. Rejected: prefixing every line with a test name/index (extra noise on the common
  non-parallel path, bigger formatting change) and withholding all output until the whole batch
  completes (simplest, but delays feedback for the whole group behind its slowest member — worse for
  `--verbose`'s actual purpose of watching progress). Implementation: `runProgramInner`'s unified
  dispatch collects each batch member's `RunEvent`s into a local array instead of calling the CLI's
  event callback directly; the callback fires with the full sequence once that member's `test:end`
  event is produced. A singleton (non-batched) test is unaffected — one member, nothing to buffer
  against, same effective behavior as today.

### D115

<sub>cited from CHANGELOG.md, packages/runtime/README.md · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D115 — report.html marks a test that ran in a `parallel` batch with a small inline badge, next
  to its name.** D101/D112 settled *ordering* (one entry per test, declaration order) but not
  whether a batch's concurrency is visible at all. Today's report (`renderTest`,
  `packages/reporter/src/html.ts:111`) renders each test as a flat, independent `<section>` — name,
  status dot, `durationMs` — with no start-time field and no grouping, so two batch members' entries
  look identical to two ordinary sequential tests even though their wall-clock windows overlapped
  (e.g. two 10s tests contributing only ~10s to the run's total, not 20s, otherwise looks
  unexplained). Resolution: reuse the existing `test.flaky` inline-badge mechanism
  (`${test.flaky ? ' <span class="flaky">flaky</span>' : ''}`) — a test whose `concurrency` was
  `'parallel'` (i.e. was a member of a multi-member batch, not a `sequential` singleton) renders a
  `<span class="parallel">parallel</span>` badge the same way, no new report structure, no grouping
  container, no start-time field added. Deliberately minimal, consistent with D101's "reads
  top-to-bottom exactly like declaration order" — the badge only answers "did this overlap with
  something else," not "with which other test specifically" (a reader who needs that can already
  see it in the `.tflw` source, since `parallel` is a consecutive-run batch by construction, D109).

### D116

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D116 — discriminated `ReportEntry` union.** `TestResult` gains a required `readonly kind:
  'functional'` (breaking, pre-1.0 precedent per D99's `tflw load` removal). New
  `WorkloadTestResult extends LoadScenarioReport` adds `kind: 'workload'`, `file?`, `concurrency?`
  — `LoadScenarioReport`'s existing fields (`name`/`workload`/`metrics`/`thresholds`/`ok`/
  `backOff?`/`endpoints`) are reused verbatim, not duplicated. `RunReport.tests` widens to
  `readonly ReportEntry[]` (`ReportEntry = TestResult | WorkloadTestResult`).

### D117

<sub>cited inside a range only · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D117 — `RunReport` absorbs the load envelope, no more standalone `LoadReport` artifact.**
  `selfDiagnosis?`/`inconclusive?`/`aborted?`/`abortedMessage?` become optional top-level
  `RunReport` fields (mirroring `LoadReport`'s own). `LoadReport`/`LoadScenarioReport`/
  `buildLoadReport`/`mergeLoadShardReports` stay as-is *internally* (still what `--workers N>1`
  shard-merging produces before its scenarios get spliced into the real `RunReport`) — only the
  outward-facing artifact changes. `LoadReport.combined` (pooled cross-scenario metrics) is
  dropped from the unified report entirely: D101 renders each test standalone, like a functional
  one: no cross-test pooling. A user wanting a combined number sums the per-test tables themselves.

### D118

<sub>cited inside a range only · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D118 — multi-file merge falls out for free.** `RunReport.tests` already merges across files
  (functional case, `cli.ts`'s `mergeReports`) — once workload entries just live in that same
  array, the CLI's old "only the first file's `LoadReport` is kept, others warn" limitation
  (`cli.ts` comment near the `loadReports.length > 1` branch) disappears with no special-casing.
  `selfDiagnosis` merges via the existing N-way `mergeSelfDiagnosis` (already handles shard
  merging; reused verbatim for merging N *files*); `inconclusive`/`aborted` become "true if any
  contributing file's was."

### D119

<sub>cited inside a range only · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D119 — junit.xml.** One `<testsuite>`, one `<testcase>` per `ReportEntry`. Functional: today's
  `renderTestCase` unchanged. Workload: one `<testcase>` per declared `threshold` (today's
  `load-junit.ts` naming, `${test.name} — ${label} ${op} ${target}`), or one bare
  `<testcase name="${test.name}"/>` when it declared zero thresholds — so a threshold-less workload
  test still shows up in CI output instead of vanishing. `inconclusive` still marks every threshold
  `<skipped>`, unchanged from `load-junit.ts`'s R11 behavior, now keyed off `RunReport.inconclusive`.

### D120

<sub>cited inside a range only · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D120 — report.html.** `renderTest` dispatches on `entry.kind`. Workload path reuses
  `load-html.ts`'s existing `renderMetricsSection`/`renderThresholdsTable`/`renderEndpointsSection`
  (folded into `html.ts`, `load-html.ts` deleted) plus `load-charts.ts`'s chart functions verbatim
  (already pure, already per-block — no changes needed there). A `parallel` badge (D115) renders
  next to the name, same inline-badge pattern as the existing `flaky` badge, for any entry whose
  `concurrency === 'parallel'` (D116 threads this onto both `TestResult` and `WorkloadTestResult`
  at construction time in the interpreter, not derived later in the reporter).

### D121

<sub>cited inside a range only · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D121 — removed.** `load-html.ts`, `load-junit.ts`, `writeLoadReport`/`writeLoadJunitXml`/
  `writeLoadResultsJson` (reporter/index.ts), `cli.ts`'s separate `renderLoadSummary` console block
  and the "only first file" warning. `results.json` (already the redacted `RunReport` verbatim)
  now carries workload entries inline — no separate `load-results.json` file at all.

### D122

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_UNIFIED_TEST_WORKLOAD.md`</sub>

- **D122 — console summary.** `renderCliSummary` (reporter package) gains a workload-entry branch
  — name, ok/fail mark, then its threshold lines (`renderLoadSummary`'s old tick-mark format) —
  folded into the one function/one summary block, in file/declaration order alongside functional
  lines. The *live*, mid-run ticker (`renderLoadProgressLine`/`renderLoadMetricsLine` in `cli.ts`)
  is unchanged — those render *during* a still-in-flight run, before there's a finished report to
  unify; only the *final* summary and on-disk artifacts unify.

### D127

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +5 more · lifted from `PLAN_DISCOVERY_EXCLUDE.md`</sub>

**`D127` — bare discovery gets an `exclude` list, and a path that matches nothing is a no-op.**
`tflw.config` gains a top-level `exclude "<path>"[, "<path>"…]` directive, relative to the config's
own directory, that bare discovery never descends into. It is a *default-scope* knob, not a deny:
an explicit file path on the command line always runs, even inside an excluded directory. An
`exclude` path that does not exist emits no diagnostic — the same tolerance a `.gitignore` line has
for a pattern matching nothing. Shipped at `M58`. The six clauses below are this decision's detail.

### D137

<sub>cited from tflw-tests/tests/.checkonly/action-call-cycle.tflw, tflw-tests/tests/.checkonly/invalid-literal-operand.tflw, tflw-tests/tests/.checkonly/missing-referenced-file.tflw · lifted from `PLAN_M97_CHECKER_CONTRACT.md`</sub>

**D137 — the checker's contract is two-way conformance with the runtime**

Not an absolute promise ("everything statically knowable"), which has no boundary and no
completion condition. Three clauses:

1. **Soundness.** If `tflw check` reports an error, `tflw run` would have failed on that rule.
   `A4-05` is the sole violation and the most severe row here: `loadAndValidate` returns
   `EXIT_USAGE` on any error-severity diagnostic, so a false positive does not merely mislint — it
   makes a valid suite **unrunnable, with no override**.
2. **Completeness where decidable.** If the runtime enforces a rule and it is decidable from the
   AST, the checker decides it first.
3. **The carve-out.** Rules needing I/O are excluded from the **`lang` package** — *not* from
   `tflw check`. See D144; this clause was corrected mid-grill.

### D140

<sub>cited from tflw-tests/tests/.checkonly/capture-uncapturable-subject.tflw · lifted from `PLAN_M97_CHECKER_CONTRACT.md`</sub>

**D140 — the matcher/quantifier compatibility check derives from `MATCHERS`, kind-only**

`spec-data.ts:21` already holds this table. `appliesTo` is the compatibility rule, written as
markdown prose — `` `body bytes` ``, `UI locators`, `` `request` ``. `MATCHERS` is described in its
own header as *"the single source of truth going forward"*: it generates SPEC §6.2, the docs-site
Reference pages and LSP hover. It has simply never been machine-readable, so the runtime restates
it by hand in five places and the checker states it nowhere.

### D144

<sub>cited from tflw-tests/tests/.checkonly/missing-referenced-file.tflw · lifted from `PLAN_M97_CHECKER_CONTRACT.md`</sub>

**D144 — `A4-07`: make SPEC's claim true, in shared code; clause 3 corrected**

**Clause 3 was misdrawn and is corrected here.** The original reading — "the checker cannot do I/O,
so file existence is runtime-only" — is refuted by the code: `cli.ts:962` calls
`resolveImportedActions`, which reads files from disk **during `tflw check`**. The no-I/O invariant
belongs to the `lang` *package* (so the docs-site browser demo can run it), not to the `check`
*command*. The finding said as much: *"the fix is placement, not principle."*

### D147

<sub>cited from SPEC.md, tflw-tests/scripts/verify-check-diagnostics.mjs, tflw-tests/tests/.checkonly/absolute-url.tflw +5 more · lifted from `PLAN_M97_CHECKER_CONTRACT.md`</sub>

**D147 — `TF043` has two severities, and the split is D137 clause 1**

**What happened.** `0fea867` merged PRs #12–#18. The next testFlow-tests CI run went red: four of
four regression groups, 21 of 30 phases, one root cause.

### D165

<sub>cited from tflw-tests/tests/.checkonly/hidden-character.tflw · lifted from `PLAN_M98_LEXER_POSITIONS.md`</sub>

**D165. Flag them as errors, not warnings.** For a general-purpose language a lint is the norm; for a
testing DSL it is not. A reviewed `.tflw` in a pull request can render as asserting one thing and
assert another, and the reviewer's only evidence *is* the rendered source text. `tflw check` is the
gate, exit 0 is the signal, and a warning does not change either. Rust, Go and the major C++
compilers all shipped this after CVE-2021-42574, and `PLAN_LAUNCH_REVIEW.md` §A.1 axis 5 puts the
tool's own security in scope; the `0.4.0` pentest arc will make `.tflw` a security artifact outright.

### D166

<sub>cited from tflw-tests/tests/.checkonly/hidden-character.tflw, tflw-tests/tests/.checkonly/unknown-escape.tflw · lifted from `PLAN_M98_LEXER_POSITIONS.md`</sub>

**D166. `TF049` is not implementable without an escape hatch, and the hatch is `\u{…}`.** This is the
dependency worth not re-deriving: after **D157** an unknown escape is an error, and tflw has no
`\u` escape today, so once `TF049` rejects a literal zero-width character there is **no way at all**
to write one in a `.tflw` string. A rule with no legal alternative is not a lint, it is a removed
capability.

### D174

<sub>cited from SPEC.md, tflw-tests/tests/api/orders/order-receipts.tflw, tflw-tests/tests/helpers/save-temp-file.ts · lifted from `PLAN_M101_MATCHES_FILE_INTERPOLATION.md`</sub>

**D174 — `matches file`'s path goes through `evalValue`, and SPEC changes rather than being corrected**

**Decision.** `matches file` interpolates `{var}` in its path, by the same `String(evalValue(…))`
call its three siblings make. SPEC §6.2.3's bullet asserting the opposite is rewritten, not
footnoted.

### D176

<sub>cited from SPEC.md · lifted from `PLAN_M102_INTERPOLATION_CONFORMANCE.md`</sub>

**D176 — a header name is a value**

Four sites, all reading `.value`, all on a `StringLit` the checker passes to `checkStringLit`:

| site | statement | what it did |
|---|---|---|
| `interpreter.ts` `applyHeaders` | `api … header "X-{t}" is "v"` | sent a header literally named `X-{t}` |
| `interpreter.ts` `HeaderStmt` | a `header` line in a `session` block | same |
| `interpreter.ts` `resolveSubject` | `expect header "X-{t}"` | looked up `x-{t}`, always `null` |
| `interpreter.ts` `resolveNetworkSubjectValue` | `… of request to "…"` | same, on the network log |

### D177

<sub>cited from SPEC.md · lifted from `PLAN_M102_INTERPOLATION_CONFORMANCE.md`</sub>

**D177 — a generator pattern is a value, and interpolating it is additive**

`FormatExpr.pattern`, `UniqueLikeExpr.pattern` and `RandomLikeExpr.pattern` — checked at
`checker.ts`, read with `.value` at `eval.ts`.

### D178

<sub>cited from tflw-tests/tests/.checkonly/confusable-word.tflw · lifted from `PLAN_M103_CONFUSABLE_WORDS.md`</sub>

**D178 — the unit is one word, not one string**

The decision the whole rule stands on. A `.tflw` string is not an identifier; it is prose, and prose
is legitimately multilingual.

### D179

<sub>cited from tflw-tests/tests/.checkonly/confusable-word.tflw · lifted from `PLAN_M103_CONFUSABLE_WORDS.md`</sub>

**D179 — only scripts that have Latin lookalikes**

A word is suspect when it contains **at least one Latin letter** *and* at least one letter from
Cyrillic, Greek, Cherokee or Armenian.

### D180

<sub>cited from tflw-tests/tests/.checkonly/confusable-word.tflw · lifted from `PLAN_M103_CONFUSABLE_WORDS.md`</sub>

**D180 — strings only; comments are out of scope**

`TF049` fires in comments. `TF050` does not, and the reason is D166's own principle: **a rule with
no way to comply is a capability removed, not a lint.**

### D183

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs +4 more · lifted from `PLAN_M104_CONFIG_RELATIVE_PATHS.md`</sub>

**D183 — the mTLS half is a separate row, not a silent ride-along**

`loadMtlsCreds(config, baseDir)` was found while threading `configDir` through `execApi`. It is the
same defect but not the same finding, so it is filed as `M104-01` rather than folded into
`M97c-03`'s scope note:

- **Wider blast radius.** It affects every request on an mTLS env, not only sessions.
- **Not a race.** It is deterministically wrong for any test file not beside `tflw.config` — which
  is the ordinary layout (`tests/*.tflw`).
- **SPEC documents the broken form.** §3.6's own example is `cert "./certs/client.pem"`.

### D185

<sub>cited from tflw-tests/tflw.config · lifted from `PLAN_M104_CONFIG_RELATIVE_PATHS.md`</sub>

**D185 — breaking, and the one real consumer proves the bug rather than defending it**

This changes the meaning of an existing, working config line, so it is breaking. Two facts bound
the risk to nearly nothing and one makes shipping it *more* urgent, not less:

- **tflw has never been published to npm** (0.1.0, private). The complete set of affected consumers
  is this workspace.
- **A repo-wide scan found exactly one** config-declared relative path in `testFlow-tests`:
  `env mtlsSidecar`'s `cert "../../../nginx/certs/client.pem"`.

### D198

<sub>cited from SPEC.md · lifted from `PLAN_M118_FIRST_RUN.md`</sub>

**D198 — the quickstart gets a real target: tflw ships a demo service**

`tflw init` scaffolds a config pointing at tflw's own bundled demo HTTP service, so `init` → `run` is
genuinely green with no network, no third party, and no second terminal. One line in `tflw.config`
swaps it for the user's own API — which is the actual first step of adoption, and is now a *diff*
rather than a blank.

### D199

<sub>cited inside a range only · lifted from `PLAN_M118_FIRST_RUN.md`</sub>

**D199 — spelled `api "tflw://demo"`**

A real URL with a reserved scheme, so **the config grammar does not change**: `api` still takes a
string (`parser.ts:1737`), `new URL("tflw://demo").hostname` still answers (`demo`), and the
`allow hosts` checker at `checker.ts:315` keeps working. A bare `api demo` keyword would have meant
lexer, parser, checker, LSP, completion and docs changes for a scaffold default.

### D200

<sub>cited inside a range only · lifted from `PLAN_M118_FIRST_RUN.md`</sub>

**D200 — the demo runs as a child process, not in-process**

Forced by `--workers N` (D111/D113): it forks N generator **processes**, and an in-process server
lives in none of them. A child process is also the only version where a load run measures the
service instead of measuring the generator and the service contending for one event loop.

### D201

<sub>cited inside a range only · lifted from `PLAN_M118_FIRST_RUN.md`</sub>

**D201 — one endpoint, `GET /health`**

The demo answers `200 {"status":"ok"}` at `/health` and `404` everywhere else. It is deliberately not
a teaching API: the moment a user wants capture-chaining they should be pointed at their own service,
because a second fake endpoint would start to imply tflw ships a mock server, which is a different
product and a real maintenance surface.

### D202

<sub>cited inside a range only · lifted from `PLAN_M118_FIRST_RUN.md`</sub>

**D202 — a demo run says so, everywhere a run says anything**

The CLI summary and the report header both carry it, following `insecure true`'s precedent (P#78): a run with an unusual footing is never silently normal-looking. A green `PASS 1/1`
screenshot must not be mistakable for evidence about a real service — the demo's whole job is to be
obviously itself.

### D203

<sub>cited from SPEC.md · lifted from `PLAN_M118_FIRST_RUN.md`</sub>

**D203 — only `run` starts it; `check` never does**

`tflw check` does no I/O by contract (P#75), and that contract is the reason it can run in CI without
secrets or a live API. Starting a server for it would break the one property it sells. `tflw watch`
gets it for free — it calls `runCommand` (`cli.ts:651`).

### D204

<sub>cited from SPEC.md · lifted from `PLAN_M118_FIRST_RUN.md`</sub>

**D204 — `install-browsers` brackets Playwright rather than replacing it**

Playwright's progress output stays (it is the download bar people expect on a 150 MB fetch), but tflw
opens and closes. Success gets a confirmation naming the engine and the next command; failure gets a
tflw-voice summary — what failed, and the three things that actually cause it (a proxy, an offline
mirror, disk space).

### D206

<sub>cited from SPEC.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M121_OPEN_MODEL_FETCH.md, tflw-tests/scripts/verify-construct-acceptance.mjs +2 more · lifted from `PLAN_M121_OPEN_MODEL_CLIENT.md`</sub>

**D206 — the open model sends over `node:http`, not `fetch`**

`httpPinned.ts` already exists and already is the answer. It was built in `M45` (D75) for exactly
this genus of problem — its header records that it "never imports `undici`" because of the `M35b`
root-cause finding, and that `node:http`'s own `Agent` "was never implicated". `M118-02` is the
same lesson arriving a second time, at a path `M45` explicitly declined to cover.

### D207

<sub>cited from tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M121_OPEN_MODEL_FETCH.md, tflw-tests/scripts/verify-construct-acceptance.mjs, tflw-tests/tflw-acceptance/conformance/self-report.tflw · lifted from `PLAN_M121_OPEN_MODEL_CLIENT.md`</sub>

**D207 — a shared agent pair per open scenario, not per arrival, and explicitly not "pinning"**

`M45`'s comment (`interpreter.ts:916-920`) is right that pinning has no meaning here: an open
arrival is not a VU and has no loop to pin a connection to. But that argument rules out
*per-VU pinning*, not *pooling*. What the open model needs is one `keepAlive` agent pair for the
whole scenario, shared by every arrival, created before the arrival loop and destroyed in its
`finally`.

### D211

<sub>cited from tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M121_OPEN_MODEL_FETCH.md · lifted from `PLAN_M121_OPEN_MODEL_CLIENT.md`</sub>

**D211 — record it internally, and report it nowhere**

**Reversed 2026-08-10, by the user, and this is the standing form.** The original decision was to
file the finding against `nodejs/undici` with the §1.3 table. It will not be filed — not there, not
`nodejs/node`, not anywhere outside tflw and testFlow-tests. Nothing external gets touched on the
strength of this work.

### D224

<sub>cited from tflw-tests/scripts/lib/mutations.mjs · lifted from `PLAN_M123_MUTANT_RESIDUE.md`</sub>

**D224 — A `main` guard, so importing the module runs nothing**

`M122` reproduced `M118-03` by `import()`-ing `mutate.mjs` to read its `MUTATIONS` array; the import
ran a sweep and left a deleted guard in `interpreter.ts`. The response was a rule in the ledger
header — *never `import()` that script*. **Replace the rule with a guard.** A landmine with a sign
next to it is still a landmine, and the sign is in a file the next session may not read.

### D245

<sub>cited from tflw-tests/tests/.checkonly/absolute-url.tflw · lifted from `PLAN_M125_FIRST_USE.md`</sub>

**D245 — an absolute URL is legal in `api` and `open`, and `allow hosts` governs it**

`api GET https://x/y` and `open "https://x/y"` both resolve to that URL. The base URL becomes a
convenience; the allowlist becomes the boundary, which is what M85 built it to be.

### D246

<sub>cited from tflw-tests/tests/.checkonly/absolute-url.tflw · lifted from `PLAN_M125_FIRST_USE.md`</sub>

**D246 — no allowlist plus an absolute URL: the runtime refuses, the checker warns**

Writing an absolute URL opts the suite into declaring where it may reach. With no `allow hosts`
configured the runtime refuses the step; the checker warns.

### D248

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/verify-construct-acceptance.mjs +1 more · lifted from `PLAN_M125_FIRST_USE.md`</sub>

**D248 — `FU-14`: a speculative diagnosis at ~3 s, and the deadline does not move**

At ~3 s with nothing matched, run the nearest-candidate scan and print it as provisional progress —
*still nothing matching `button "Log Inn"` after 3s; the closest thing on the page is
`button "Login"`* — then keep polling to the step deadline exactly as now.

### D266

<sub>cited from tflw-tests/tests/.checkonly/service-with-absolute-url.tflw · lifted from `PLAN_M125_FIRST_USE.md`</sub>

**D266 — `FU-21`: one query, and the caller's count is kept only to name the race**

D253's "query once" lands as a single in-page `evaluateAll` that returns text *and* discriminator
per element — strictly cheaper than what it replaced (a `.count()`, an `.all()`, and N
`innerText()` round-trips) and, more to the point, self-consistent: the reported count, the shown
list and the `… and N more` arithmetic are all read off one array, so "matched 2 … 1 shown … and 1
more" is unconstructible rather than merely unobserved.

### D277

<sub>cited from SPEC.md · lifted from `PLAN_M125_FIRST_USE.md`</sub>

**D277 — the manifest is held to `parser.ts`, not to SPEC prose**

D251 says `spec-data.ts` "is held against `SPEC.md` by the spec-sync check", and takes that as the
reason a copy inside `lsp-server` would be worse. True but weaker than what is available here.
`MATCHERS`/`GENERATORS` have no other authority to answer to — there is no runtime list of matchers
to compare against. Step keywords do: `parser.ts` exports `STATEMENT_KEYWORDS`, and it is the list
the parser actually dispatches on.

### D283

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D283 — Tier 1 is a scan-and-assert over a rule pack, not a set of discrete subjects**

One new subject/matcher pair — `response has no [<severity>] security violations` — evaluated
against a **built-in rule pack**, producing `Finding[]` through `finding.ts` and filtered by the
existing `filterBySeverity` floor.

### D284

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/VULNS.md +2 more · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D284 — a rule declares a precondition; "not applicable" is a third state**

Every rule carries an applicability predicate. A rule whose precondition is unmet is **not
applicable** — never a violation, and never a silent pass. The result carries all three counts.

### D285

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +17 more · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D285 — zero applicable rules is a failure, not a pass**

If no rule in the pack applied, `expect response has no security violations` fails with a dedicated
diagnostic: *the assertion had no power to fail.*

### D286

<sub>cited from SPEC.md · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D286 — asserted explicitly per step; the hook is a documented idiom, not a mechanism**

The assertion is an ordinary `expect`/`check` after an api step, like every other assertion in the
language. Whole-file coverage is taught in the docs as an `after each` hook — **existing machinery,
no new config surface**.

### D287

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/verify-security-acceptance.mjs +1 more · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D287 — cookie rules see this response's `Set-Cookie`, plus session establishment**

Rules run over the `Set-Cookie` headers of the observed response, **and** the `session` block's own
login response is scanned once when the session is established, with findings attributed to the
session by name.

### D288

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D288 — TLS facts come from an out-of-band stdlib `tls.connect()` probe**

Node's `tls` module, no new dependency, P#43 intact: connect to the same `host:port`, read
`getProtocol()` and `getCipher()`, close. Cached **once per `host:port` per run** — a rule that
fires per response must not open a handshake per response.

### D289

<sub>cited from CHANGELOG.md · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D289 — the v1 pack is ten rules: six browser-shaped, four API-shaped**

The §3 sketch listed six browser-oriented header rules. Against apiV2 — a JSON API — `csp-missing`
and `x-frame-options` are never applicable, so the sketched pack would run three or four live rules
against the actual dogfood target. Four API-shaped rules are added so the pack is meaningful where
this tool is actually pointed:

| rule | severity | class |
| --- | --- | --- |
| `sec/cookie-not-httponly` | critical | browser |
| `sec/cookie-not-secure` | critical | browser |
| `sec/cors-wildcard-with-credentials` | critical | **api** |
| `sec/hsts-missing` | serious | browser |
| `sec/csp-missing` | serious | browser |
| `sec/x-frame-options` | moderate | browser |
| `sec/cookie-samesite-none` | moderate | browser |
| `sec/nosniff-missing` | moderate | **api** |
| `sec/authenticated-response-cacheable` | moderate | **api** |
| `sec/server-version-disclosure` | minor | **api** |

### D290

<sub>cited from CHANGELOG.md · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D290 — `response has no [<severity>] security violations`**

`response` becomes a subject, parallel to §9.8's `page`. `violations` matches the existing noun so
one word covers both scan kinds.

### D291

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +10 more · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D291 — D21's declaration half lands now, and Tier 1 requires it**

In scope for `M128b`:

```
authorized target "https://localhost:8443" reason "self-hosted test fixture"
```

### D292

<sub>cited inside a range only · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D292 — output is the run report; no SARIF and no `ScanReport` in this milestone**

A Tier 1 finding is an **assertion failure**. It surfaces in the console and the existing HTML run
report, listing rule id / severity / description / detail, the way §9.8's a11y failures already do.
`PLAN_REPORTS_PERF_SECURITY.md`'s independent `ScanReport` type, `scan-report.html`, R7's
remediation KB and R8's SARIF mapping all land with `tflw scan` — the mode that actually produces a
standalone scan artifact, at Tier 3/4.

### D293

<sub>cited from tflw-tests/VULNS.md, tflw-tests/apiV2/src/common/request-scheme.ts, tflw-tests/apiV2/src/vuln/vuln.controller.ts +9 more · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D293 — target: reuse `M22`'s 8443 sidecar, add `env secureLocal` and a hygiene-only `vuln/` slice**

D2 and D27 both established *the dogfood target lands first, as its own testFlow-tests milestone*.
That applies here, but §0(a) makes it cheap — the listener exists. `M128a` is therefore:

1. **`env secureLocal`** in `testFlow-tests/tflw.config` → `https://localhost:8443/v1`,
   `insecure true` (self-signed, SPEC §3.5), `allow hosts "localhost"`. Its own dedicated env, the
   same blast-radius convention `mtlsSidecar`, `allowHostsBlocked` and `safetyRedaction` already
   follow.
2. **A hygiene-only `vuln/` slice**, env-gated behind `VULN_MODE=1`, off in every other run —
   supplying only the five positives the clean app cannot produce (§0's table):

   ```
   GET  /vuln/cors-wildcard      Access-Control-Allow-Origin: *  +  Allow-Credentials: true
   POST /vuln/weak-cookie        Set-Cookie: sid=…   (no HttpOnly, SameSite=None)
   GET  /vuln/document           text/html, no CSP, no X-Frame-Options
   ```

   Mostly an nginx `location` block plus two small NestJS routes — **no application-logic
   vulnerabilities**, which is what makes the full `vuln/` module expensive at Tier 2/3.
3. **`VULNS.md`**, one row per planted flaw, from day one. This is the known-answer ledger the
   acceptance bar reads; a planted flaw with no ledger row is how a target drifts out of sync with
   the acceptance that depends on it.

### D294

<sub>cited inside a range only · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D294 — three milestones**

| | scope |
| --- | --- |
| **`M128a`** | testFlow-tests: `env secureLocal`, the hygiene `vuln/` slice + `VULNS.md`, the `secure`-cookie fix. Target lands first, with nothing yet consuming it (D2/D27). |
| **`M128b`** | tflw: `response has no [<sev>] security violations` end-to-end — lexer/parser/AST, the applicability model, the eight non-TLS rules, `authorized target … reason …` + wildcard rejection, and D24b's full bar (checker + docs-site + reporter). |
| **`M128c`** | tflw: the `tls.connect()` probe and its rules (`sec/tls-version-old`, `sec/tls-weak-cipher`), plus the acceptance pass over the whole pack. |

### D295

<sub>cited from tflw-tests/VULNS.md, tflw-tests/tflw-acceptance/README.md, tflw-tests/apiV2/src/vuln/vuln.controller.ts +6 more · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D295 — acceptance: a positive, a negative, and a not-applicable case for every rule**

Each rule in the pack must be demonstrated three ways against the real target:

- **fires** against a response that genuinely violates it (clean apiV2 for five of ten; the `vuln/`
  slice for the rest);
- **stays silent** against a response that does not;
- **reports not-applicable** where its precondition is unmet, for every rule that has one.

### D296

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D296 — the severity floor narrows the pack *before* applicability, not the findings after**

Decided during `M128b`, because D283/D284 left it open and `runSecurityScan` had to do one or the
other. `expect response has no critical security violations` considers the three critical rules —
not all ten, filtered down afterwards.

### D297

<sub>cited from SPEC.md · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D297 — the TLS rules are response-scoped; the session channel stays cookie-shaped**

*Decided during `M128c`.* D287 carries a session's login-response findings forward into every
assertion in a test that uses it. The two TLS rules are deliberately **excluded** from that channel:
`scanSessionObservations` leaves `o.tls` absent, so they report not-applicable for every session
observation.

### D298

<sub>cited from CHANGELOG.md · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D298 — the probe offers a TLS 1.0 floor, and does not widen ciphers**

*Decided during `M128c`, from measurement rather than argument.* `tls.DEFAULT_MIN_VERSION` is
`TLSv1.2`. With Node's default client parameters, a host speaking nothing but TLS 1.0 simply refuses
the handshake — so the probe reports `ok: false`, and `sec/tls-version-old` reports **not
applicable** in precisely the case it exists for. The rule would be structurally unfireable. The
probe therefore sets `minVersion: 'TLSv1'`.

### D299

<sub>cited from CHANGELOG.md, tflw-tests/VULNS.md · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D299 — both TLS rules answer "what does this host give a current client?", not "what does it offer?"**

*Decided during `M128c`.* The probe speaks with this run's own client parameters. Two consequences,
both of which the rules state in their own failure text rather than leaving to the docs:

1. **Not the asserted request.** D288 already said this; it is repeated in the message because a
   reader who does not know it will read a finding as being about the request they wrote.
2. **Not the server's whole offer.** A host supporting RC4 *alongside* AES-GCM negotiates AES-GCM
   with a current client and is correctly silent — that is what its callers actually get.

### D300

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/verify-second-run.mjs · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D300 — a rule blocked by a failed instrument is announced; one blocked by its precondition is not**

*Decided during `M128c`, from a test that failed.* The `because` reason for a failed probe was
reaching only D285's not-applicable listing — which prints when *nothing* applied. On an ordinary
pass or failure, a probe that could not connect was completely invisible: `expect response has no
security violations` printed a clean green line whose TLS rules had never run.

### D302

<sub>cited from CHANGELOG.md · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**D302 — no handshake when the floor has already discarded both TLS rules**

*Decided during `M128c`.* D296 narrows the pack **before** applicability, so
`expect response has no critical security violations` never consults a TLS rule. The probe was
nonetheless opening its second connection and throwing the answer away.

### D303

<sub>cited from CHANGELOG.md · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D303 — the input is an observed request, not a static cross-product**

Tier 2 judges **the request the step just made**, re-issued under other principals. It does not
enumerate the suite's endpoints and it does not build a table.

### D304

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D304 — the surface is a per-step assertion: `response has no [<severity>] authorization violations`**

A second matcher on the existing `response` subject, in the exact shape D290 chose for Tier 1.

### D305

<sub>cited from CHANGELOG.md, tflw-tests/VULNS.md · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D305 — the oracle is differential on resource identity**

A violation is: **a resource id from the owner's response appears in a probe's response.**

### D306

<sub>cited from tflw-tests/scripts/verify-check-diagnostics.mjs, tflw-tests/tflw-acceptance/security/tflw.config · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D306 — `anonymous` is a built-in principal, always probed**

The no-credentials probe needs no declaration and is in every probe set.

### D307

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +2 more · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D307 — `privileged` marks a session exempt from probing**

```
session admin privileged
  api POST /auth/login body { email: env(ADMIN_EMAIL), password: env(ADMIN_PW) }
  …
```

One word, declared once, beside the credential it describes. `SessionDecl` grows one boolean;
the grammar is `session <name> [oauth2] [privileged]`.

### D308

<sub>cited from SPEC.md, tflw-tests/tests/api/identity/authz.tflw · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D308 — a step that names its own credential is a checker error (`TF062`)**

```
test "…" as shopper
  api GET /orders/{orderId}
    header "Authorization" is "Bearer {userAToken}"
  expect response has no authorization violations
  ^ error[TF062]: this step names its own credential, so the probe cannot substitute another
                  principal's
    ‖ move the identity into a `session` block and opt in with `as`
```

§0(b) is the reason: the probe would send the owner's own token and report its own `200` as a leak.
The header literal is right there in the AST, so this is decidable at check time — and refusing is
strictly better than answering wrongly, which is the same argument D291 made for an undeclared host.

### D309

<sub>cited inside a range only · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D309 — the assertion requires an owner, so its test must declare one (`TF063`)**

`expect response has no authorization violations` in a test with no `as <session>` is a checker
error. There is no owner to be non-owning *of*.

### D310

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D310 — the probes fire inline, at the assertion**

Where the assertion sits, against the resource the owning request just touched, inside the same
test's lifetime.

### D311

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/VULNS.md +5 more · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D311 — safe methods by default; `probe mutating` opts in, per authorized target**

```
authorized target "http://localhost:4001" reason "self-hosted test fixture"
  probe mutating
```

`GET`/`HEAD`/`OPTIONS` are probed by default. `POST`/`PUT`/`PATCH`/`DELETE` are probed only under
this opt-in, and unprobed mutating endpoints are **named in the counts**, never silently skipped.

### D312

<sub>cited inside a range only · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D312 — probe principals establish lazily, and a failed establishment is announced**

A session no test opts into has never been established. The first probe that needs one establishes
it, cached from then on like any other (SPEC §3.3: once per run per worker).

### D313

<sub>cited from tflw-tests/scripts/verify-security-acceptance.mjs, tflw-tests/tflw-acceptance/security/authz.tflw · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D313 — a probe served *different* content is clean, and counted**

A probe that returns `200` carrying none of the owner's resource ids — a correctly-filtered
collection, or a shared public resource — is **not** a finding. The invariant held.

### D314

<sub>cited from CHANGELOG.md · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D314 — every finding emits a runnable `.tflw` repro**

```
report/authz-repro-orders-id-peer.tflw

# emitted by tflw M130 — sec/authz-object-leak
# GET /orders/{id} served `shopper`'s order to `peer`
test "peer must not read shopper's order" as peer
  api GET /orders/a1e3…
  expect status equals 403
```

D22's *"every finding emits a runnable `.tflw` repro — a finding is a failing test you re-run, never
a mystery flag"*, landing in the tier where it is cheapest rather than the tier where it is hardest.
A BOLA repro is one test with `as <principal>` and an expected `403`; a fuzzer's repro is a mutated
body and an invariant, which is why D292 deferred the artifact machinery to Tier 3 without deferring
this.

### D315

<sub>cited from CHANGELOG.md, tflw-tests/VULNS.md, tflw-tests/tests/.checkonly/authz-assertion-in-wait-until.tflw · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D315 — applicability, and what "not applicable" means here**

Both rules are **not applicable** when the owning response is not `2xx`. There is nothing to leak
about a response the owner did not receive.

### D316

<sub>cited inside a range only · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D316 — the counts name the principals, and the blind spot is one of the counts**

The pass line carries the three rule counts D292 established **plus** the principal counts, and the
report names what it could not judge:

```
2 rules — 2 applicable, 0 not applicable, 0 violations
3 principals probed — 2 refused, 1 served filtered content · 1 privileged (admin) · 1 anonymous
```

### D317

<sub>cited from tflw-tests/VULNS.md, tflw-tests/apiV2/src/vuln/vuln-orders.controller.ts, tflw-tests/apiV2/src/vuln/vuln.module.ts +3 more · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D317 — the target: one peer session, three planted routes, and the control stays**

**`M130a`, testFlow-tests, no tflw changes** (D2/D27: the dogfood target lands first, with nothing
yet consuming it):

1. **`session peer`** — `USER_B_EMAIL`/`USER_B_PW`, already in `.env` and already in `require env`,
   declared nowhere. Cookie transport, mirroring `shopper`. Plain existing grammar, so it is safe
   to land alone.
2. **Three `vuln/` routes**, behind the existing `VULN_MODE=1` flag, matching the two leak shapes
   and the mutating opt-in:

   ```
   GET    /v1/vuln/orders/:id   → any order, no ownership check   (byte-identical to the owner's)
   GET    /v1/vuln/orders       → every user's orders, unfiltered (contains the owner's ids)
   DELETE /v1/vuln/orders/:id   → deletes any order               (D311's opt-in has something to do)
   ```

3. **`VULNS.md` rows `V6`/`V7`/`V8`**, and `scripts/verify-security-target.mjs` extended to assert
   them against the running stack, both halves of the no-route-without-a-row rule preserved.
4. **`authz.tflw` is kept unchanged, as the control.** The generated matrix and the hand-written one
   must agree; a disagreement means one of them is wrong, and *that* is the finding. Two instruments
   that fail differently, which is the argument `M128c` already made for the corpus plus the grader.
   It also keeps a live example of the inline-identity idiom D308 deliberately cannot reach.

### D318

<sub>cited from CONTRIBUTING.md, SPEC.md, tflw-tests/scripts/verify-notation-parity.mjs +1 more · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D318 — three milestones, and the config lines land on the far side of the tflw merge**

| | scope |
| --- | --- |
| **`M130a`** | testFlow-tests: `session peer`, the three `vuln/` routes, `VULNS.md` `V6`–`V8`, the target verifier. **Existing grammar only** — safe to merge alone. |
| **`M130b`** | tflw: the `authorization violations` matcher end-to-end — lexer/parser/AST, `authzRules.ts`, the probe engine, `privileged`, `probe mutating`, `TF062`/`TF063`, `TF060`'s extension, the repro emitter, and D24b's full bar (checker + docs-site + reporter). |
| **`M130c`** | testFlow-tests: `session admin privileged` + `probe mutating` in config, `tflw-acceptance/security/`'s authz corpus, `authz-generated.tflw`, and the D319 acceptance measurement. |

### D319

<sub>cited from tflw-tests/VULNS.md, tflw-tests/scripts/verify-security-acceptance.mjs, tflw-tests/tests/api/identity/authz-generated.tflw +2 more · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**D319 — acceptance: precision, recall, and agreement with the hand-written control**

Three instruments, failing differently:

1. **`tflw-acceptance/security/` grows an authz corpus** — each rule demonstrated **firing** (against
   the plant), **staying silent** (against clean apiV2), and **reporting not applicable** (a `4xx`
   owning response, which also demonstrates D285 through the applicability path). Plus the two
   halves of D311: the default declines the mutating endpoint and *says so*; the opt-in probes it
   and finds the leak.
2. **`scripts/verify-security-acceptance.mjs` grows the authz rules**, comparing the exact set of
   rule ids per response against its ledger copy, printing every gap on every run rather than
   rounding it away — the `M128c` format, unchanged.
3. **`authz-generated.tflw` must agree with `authz.tflw`.** The same four claims, one hand-written
   with inline identities and one produced by the matrix. Agreement is the invariant; disagreement
   is a finding about the generator.

### D320

<sub>cited inside a range only · lifted from `PLAN_M130B_AUTHZ_ENGINE.md`</sub>

**D320 — a rule evaluates one bundle, and its applicability is gated on the owner's body shape**

`authzRules.ts` mirrors `securityRules.ts`'s relationship to `finding.ts` exactly — *this is the only
file that knows what an authorization rule is*, it imports nothing but `finding.ts`, and it performs
no I/O. What changes is the input: Tier 1's `Observation` was one flattened response, and this one is
a bundle.

### D321

<sub>cited from CHANGELOG.md, tflw-tests/scripts/verify-security-acceptance.mjs, tflw-tests/tflw-acceptance/security/crawl.tflw · lifted from `PLAN_M130B_AUTHZ_ENGINE.md`</sub>

**D321 — resource-id extraction reaches the bare shapes only, and says so out loud**

From the owner's response body:

- an **object** → its root `id`, if present;
- an **array** → each element's root `id`;
- **nothing else**. Nothing nested, no key aliases, no envelope unwrapping.

### D322

<sub>cited from CHANGELOG.md · lifted from `PLAN_M130B_AUTHZ_ENGINE.md`</sub>

**D322 — containment is a scalar-leaf walk with exact equality, at any depth**

D305 says an owner id counts if it *"appears anywhere"* in a probe's response, and the asymmetry with
D321's narrow extraction is deliberate: a leak returned under a different key, or wrapped in an
envelope the owner's own response did not use, is still a leak.

### D323

<sub>cited from CHANGELOG.md · lifted from `PLAN_M130B_AUTHZ_ENGINE.md`</sub>

**D323 — `authzProbe.ts` is the only file that sends a probe, and it rebuilds rather than re-runs**

New module, the seam `tlsProbe.ts` established: one file opens the socket, it takes an injected
sender so every branch is unit-testable without a network, and `interpreter.ts` does not grow a
fifth request path.

### D324

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/VULNS.md +2 more · lifted from `PLAN_M130B_AUTHZ_ENGINE.md`</sub>

**D324 — five probe outcomes, and `clean` has to be earned**

| outcome | when | counts as |
| --- | --- | --- |
| `leaked` | an owner id came back | **violation** |
| `refused` | `401`/`403`/`404`, carrying no owner id | boundary confirmed |
| `served different content` | `2xx`, carrying no owner id | boundary confirmed |
| `inconclusive` | the CSRF case (D325), `429`, any `5xx`, a non-JSON body | **not clean** |
| `not probed` | mutating method with no `probe mutating`, failed session establishment, transport failure | **not clean** |

### D325

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/VULNS.md +2 more · lifted from `PLAN_M130B_AUTHZ_ENGINE.md`</sub>

**D325 — a cookie-borne principal refused on a mutating method is `inconclusive` (`M130-01`)**

`M130a` found this in the target and it is a constraint on the engine, not a target bug: apiV2's
`AnyAuthGuard` requires an `X-CSRF-Token` matching the session token's own claim on every mutating
request made with a cookie, and a `session` block does not expose that token to the test. So a
cookie-transport principal is refused **before** authorization is consulted, and a differential
oracle scores that refusal clean.

### D326

<sub>cited from SPEC.md · lifted from `PLAN_M130B_AUTHZ_ENGINE.md`</sub>

**D326 — probes are sequential, in a fixed order**

Declared-session order from `tflw.config`, then `anonymous` last.

### D327

<sub>cited from tflw-tests/VULNS.md, tflw-tests/scripts/verify-security-acceptance.mjs, tflw-tests/tflw-acceptance/security/csrf.tflw · lifted from `PLAN_M130B_AUTHZ_ENGINE.md`</sub>

**D327 — every session a test names is an owner**

`test "…" as admin, shopper` is legal, and live in the dogfood suite twice
(`tests/examples/sessions-explained.tflw:31`, `tests/api/identity/interleaved-sessions.tflw:53` —
the latter titled *"admin (bearer) and shopper (cookie) alternate within one test"*). The observed
request then carries admin's `Authorization` **and** shopper's `Cookie` simultaneously.

### D328

<sub>cited from CHANGELOG.md, tflw-tests/tests/.checkonly/authz-step-names-own-credential.tflw · lifted from `PLAN_M130B_AUTHZ_ENGINE.md`</sub>

**D328 — `TF062` is a lexical refusal plus an exact runtime guard**

D308 wants a step that names its own credential refused before the run. The AST shows that plainly —
for a step in the same body. It does **not** show it for a step inside an `action`/`use` body, because
calls in this language bind late against the entry file's registry, and `checker.ts` already draws
that boundary deliberately (*"a frame whose registry is knowable: a `test` or hook body, never an
`action` body"*, `checker.ts:885`).

### D329

<sub>cited from CHANGELOG.md, tflw-tests/tests/.checkonly/authz-assertion-without-owner.tflw · lifted from `PLAN_M130B_AUTHZ_ENGINE.md`</sub>

**D329 — `TF063` uses the same split, and `before file` hooks are refused**

- **check time** — `TF063` fires on a `test` that declares no `as <session>`, and on a
  `before file`/`after file` hook, which runs in its own scope isolated from every test
  (`ast.ts:57`) and can therefore never have an owner.
- **`before each`/`after each` are fine** — they share the wrapped test's scope, so the test's `as`
  is the hook's owner.
- **inside an `action`/`use` body the checker stays silent**, and the runtime fails the assertion with
  `TF063`'s wording if the executing test declared no owner.

### D330

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M130B_AUTHZ_ENGINE.md`</sub>

**D330 — `probe mutating` is an optional indented sub-clause**

```
authorized target "http://localhost:4001" reason "self-hosted test fixture"
  probe mutating

authorized target "https://staging.example.com" reason "contracted pentest window, ticket SEC-441"
  # no `probe mutating` — safe methods only against staging
```

The config dialect already nests this way for `session`, `defaults` and `env`, so this is an existing
shape applied to one more node rather than a new one. It reads as a property of *that host*, which is
D311's whole argument for attaching it there, and Tier 3's further per-class opt-ins land as sibling
lines instead of needing a second grammar.

### D331

<sub>cited from CHANGELOG.md · lifted from `PLAN_M130B_AUTHZ_ENGINE.md`</sub>

**D331 — the blind spot is two numbers, and one of them is a checker census**

D316 asks the run to count `api` steps it could not attribute to a principal, and names the
`TF062`/`TF063` sites. Those are **errors**, so no run containing one ever executes; the count as
specified would always be zero. The intent survives the correction in two parts — a suite
identity census the checker computes and the run summary prints once, and the run's own
declines aggregated beside it.

### D332

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M130B_AUTHZ_ENGINE.md`</sub>

**D332 — repro templates are per-rule, and mirror the hand-written control**

D314's sketch asserts `expect status equals 403`. That is right for an object leak and **wrong for a
collection leak**, where the correct behaviour is a filtered `200` — so a single template emits a
regression test that goes red once the bug is fixed, handing whoever fixes it an artifact that fails
after they succeed.

### D340

<sub>cited from SPEC.md, tflw-tests/tests/.checkonly/authz-scan-public-target.tflw · lifted from `PLAN_M131_SAFETY_COMPLETION.md`</sub>

**D340 — the flag is origin-valued, must match a declaration, and repeats**

```
tflw run --allow-public-target https://staging.example.com
```

- **Origin-valued, not boolean.** A bare boolean affirms a *category*, so it survives any later
  change of target: CI's existing flag would silently authorize whatever new host someone edits into
  the config, leaving config with sole say over *which* public host gets scanned — most of what
  §3.2(3) was trying to take away from it. Naming the origin makes the two halves have to agree.
  This is `TF061`'s argument, reused: nobody can affirm the scope of a target they have not named.
- **Must match an `authorized target` this run would use**, compared by origin (scheme + host + port),
  the same comparison `TF060` already performs. A flag naming an origin the run does not scan is an
  error, not a no-op — see D344's `TF066`.
- **Repeatable.** D343 widens the gate to service origins, so a run can legitimately scan more than
  one public origin. Each occurrence names exactly one origin; there is no comma-separated form and
  no wildcard, for `TF061`'s reason.
- **No `--reason` on the CLI.** D291 already puts the reason in config, where it travels with the
  report artifact. A second reason on the command line either duplicates it or contradicts it, and
  a contradiction has no defined winner.

### D341

<sub>cited from tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M131_SAFETY_COMPLETION.md`</sub>

**D341 — the flag follows the packet, not the matcher**

`--allow-public-target` gates only scans that **originate** traffic. Today that is
`authorization violations`. Tier 3's fuzzer and Tier 4's crawler will inherit it.

### D342

<sub>cited inside a range only · lifted from `PLAN_M131_SAFETY_COMPLETION.md`</sub>

**D342 — two doors: the checker refuses what it can prove, the runtime refuses what is true**

Exactly the `TF062`/`TF063` pattern `M130b2` established, and for the reason `checker.ts:885` already
records — calls bind late, so a static pass and a runtime guard answer the same question at
different resolutions.

### D343

<sub>cited from SPEC.md, tflw-tests/tflw-acceptance/scan-door/tflw.config, tflw-tests/tflw.config · lifted from `PLAN_M131_SAFETY_COMPLETION.md`</sub>

**D343 — `TF060` widens from "the default `api` base" to every scannable origin**

Today `checkAuthorizedTargets` looks only at the env's default `api` base. A step naming a service
(`api @billing GET /invoices`) reaches a different origin, and a scan there is **completely
ungated** — no `authorized target` required, and under a naive reading of D340 no flag either.

### D344

<sub>cited inside a range only · lifted from `PLAN_M131_SAFETY_COMPLETION.md`</sub>

**D344 — two new codes, one repair each; the runtime twin reuses the checker's code**

Following `M130b2`'s rule that **a diagnostic code is a repair, not a topic**:

| code | fires when | the repair |
| --- | --- | --- |
| `TF065` | an originating scan would reach a public origin and no `--allow-public-target` names it | add the flag |
| `TF066` | `--allow-public-target` names an origin this run does not scan, or one no `authorized target` declares | fix the flag's value |

### D345

<sub>cited from tflw-tests/tests/.checkonly/authz-scan-public-target.tflw · lifted from `PLAN_M131_SAFETY_COMPLETION.md`</sub>

**D345 — `tflw check` accepts the same flag**

`tflw check` currently takes `--env`, `--browser`, `--seed`, `--no-color`. It gains
`--allow-public-target`, repeatable, identical semantics.

### D347

<sub>cited from tflw-tests/scripts/verify-security-acceptance.mjs, tflw-tests/tflw-acceptance/security/public-target/scan.tflw, tflw-tests/tflw-acceptance/security/tflw.config · lifted from `PLAN_M131_SAFETY_COMPLETION.md`</sub>

**D347 — acceptance is three static cases, zero packets**

Because classification is literal (D338), a target at `https://staging.example.invalid` classifies
as public with no lookup. RFC 2606 guarantees `.invalid` never resolves, so the corpus is offline by
construction and stays that way.

### D350

<sub>cited from tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M132_TIER2_DEBT.md`</sub>

**D350 — `M130-07` closes as a written discipline. No machinery, and the window stays unbounded on purpose.**

`M130-07`'s headline grievance is that nothing in testFlow-tests re-runs on a tflw merge, so `main`
can sit red for an arbitrary time. Four fixes were considered: procedural back-to-back merges (the
row's option (a)), a nightly `schedule:` cron, a `repository_dispatch` from tflw's merge-to-`main`,
and splitting the assertion's direction into warn/error (the row's option (c)).

### D351

<sub>cited from tflw-tests/scripts/verify-artifact-contract.mjs, tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M132_TIER2_DEBT.md`</sub>

**D351 — The discipline ships with a command, because a discipline without one is a hope.**

Scoping corrected an assumption in `M130-07`'s own text. The row implies the author cannot trip
this gate locally, and points at `M130-04`. That is wrong, and the correction is the most useful
thing this milestone produces:

```
npm run refresh-tflw && node scripts/verify-check-diagnostics.mjs
```

### D356

<sub>cited from tflw-tests/VULNS.md, tflw-tests/apiV2/src/vuln/vuln-orders.controller.ts, tflw-tests/scripts/verify-security-acceptance.mjs +3 more · lifted from `PLAN_M132_TIER2_DEBT.md`</sub>

**D356 — `M130-05`: plant a vulnerable idempotent `PUT`. One polarity.**

Verified: `apiV2/src/vuln/vuln-orders.controller.ts` carries `@Get()` (`:67`), `@Get(':id')`
(`:91`) and `@Delete(':id')` (`:120`) — **no `PUT`, no `PATCH`** — while nine sibling controllers
have one.

### D363

<sub>cited from tflw-tests/VULNS.md, tflw-tests/apiV2/src/vuln/vuln-input.controller.ts, tflw-tests/scripts/verify-sarif-acceptance.mjs +1 more · lifted from `PLAN_M132_TIER2_DEBT.md`</sub>

**D363 — Added during the `M132b` build, 2026-08-14: the corpus needed a bearer non-owner before D356's plant could be judged at all.**

**D356 was buildable but not sufficient as scoped, and the run is what said so.** The plan measured
that a `PUT` would "leak normally" and stopped there. It did not check whether the acceptance
corpus contained *anybody able to make a mutating probe*, and it did not.

### D364

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D364 — Tier 3 is an assertion inside `tflw run`. D1's "three execution modes" is corrected to one.**

**This is the load-bearing decision and it corrects the arc's trunk.**

### D365

<sub>cited from SPEC.md · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D365 — `tflw scan` is deferred, not cancelled, and D299's orphan is its first named tenant**

D364 removes the mode; it does not remove the *need* the mode was invented for. D299 says
enumerating a server's whole cipher offer takes **one handshake per suite** and is *"a scanner's job,
not an assertion that runs after a response."* That reasoning is still correct, and D364 has just
orphaned it.

### D366

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D366 — the matcher is `has no input-handling violations`**

```
expect response has no input-handling violations
expect response has no serious input-handling violations
```

Spec id `has-no-input-handling-violations`, the third scan subject alongside
`has-no-security-violations` (Tier 1) and `has-no-authorization-violations` (Tier 2). Severity floors
compose exactly as the other two do — `FindingSeverity` is unchanged (`minor` | `moderate` |
`serious` | `critical`), and the floor is a floor, not an exact match.

### D367

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D367 — rule ids stay in the `sec/` namespace**

Measured: every rule this arc has shipped is `sec/*`, *including* Tier 2's — `sec/authz-object-leak`,
`sec/authz-collection-leak` sit in the same namespace as `sec/csp-missing`. The matcher separates the
tiers; the namespace does not. Tier 3 follows: `sec/error-detail-disclosure`,
`sec/reflected-input-unescaped`, `sec/path-traversal-read`, `sec/oversized-input-accepted`.

### D368

<sub>cited from SPEC.md · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D368 — the corpus is fixed and enumerable; "fuzzing" is the wrong word for what ships**

Tier 3's default engine applies **every payload in a curated corpus to every mutable input**, in a
defined order, with no sampling and no RNG. The same suite against the same target produces
byte-identical findings.

### D369

<sub>cited from CHANGELOG.md · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D369 — a seeded extension exists, is opt-in, and never gates**

`packages/runtime/src/seed.ts` already ships `mulberry32`/`subSeed`/`resolveRunSeed`, so generated
payloads are cheap to add and genuinely find things nobody wrote a payload for. It is available as an
opt-in layer on top of the corpus.

### D370

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D370 — the surface is the observed request only. No OpenAPI seed.**

D22 says the surface is *"OpenAPI seed **+** captured-traffic seed."* The OpenAPI half is dropped
here and left to Tier 4's crawler.

### D371

<sub>cited from CHANGELOG.md · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D371 — the mutable inputs are path params, query params and body leaf scalars. Headers are deferred.**

| input | mutated | why |
|---|---|---|
| path parameters | ✅ | traversal and type confusion live here; a `:id` is the classic site |
| query parameters | ✅ | the least-validated surface on most stacks |
| JSON body **leaf scalars** | ✅ | where injection strings and oversized values land |
| request headers | ❌ **deferred** | mutating `Content-Type` breaks the request rather than testing the app, and most header mutation is answered by the reverse proxy, not the code under test |
| the body's **shape** (adding/removing keys) | ❌ **deferred** | that is mass-assignment, a different weakness with a different oracle |

### D372

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +1 more · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D372 — the four classes, and their per-class safety opt-in as sibling lines**

D311 already designed this and said so: *"Tier 3's further per-class opt-ins land as sibling lines
instead of needing a second grammar."* D21 layer 4 is therefore **discharged and stays discharged** —
`probe mutating` is layer 4's first tenant (D337), and Tier 3 adds tenants to a working mechanism
rather than reopening the layer.

### D373

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D373 — the invariants, and the 5xx bar: disclosure, not status**

Tier 1 shipped at zero false positives and that bar is **not renegotiated here.**

### D374

<sub>cited inside a range only · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D374 — module layout follows the seam `tlsProbe.ts`/`authzProbe.ts` established**

`inputCorpus.ts` (the payload matrix, pure data + construction-time vacuity check) ·
`inputProbe.ts` (the **only** file that sends a mutation probe; injected sender, so every branch is
unit-testable with no network) · `inputRules.ts` (the judge; pure functions over an observed response
and a probe response).

### D375

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D375 — `M130-01` is not promoted by this milestone, and this is why**

`M130-01` (S4, open) is the CSRF false-negative: a cookie-borne probe of a mutating endpoint is
refused for CSRF *before* authorization is consulted, and a differential oracle reads the refusal as
a pass. Its S4 severity rests on *"no shipped tflw has this defect… it can bite only under
`probe mutating` with a cookie session declared"* — which reads like a description of Tier 3.

### D376

<sub>cited from CHANGELOG.md, tflw-tests/apiV2/src/vuln/vuln-input.controller.ts · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D376 — R8's fingerprints, re-attached to `RunReport`**

D364 removed `ScanReport`; R8's content survives intact. `partialFingerprints` = a hash of
**`ruleId` + normalized endpoint (method + templated path) + the mutated input's location + the
violated invariant** — excluding timestamps, generated ids, the concrete payload and the seed, so the
same weakness fingerprints identically across runs while two weaknesses on one endpoint stay
distinct.

### D377

<sub>cited from CHANGELOG.md, tflw-tests/VULNS.md, tflw-tests/scripts/sweep-input-volume.mjs · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D377 — the gate: `--fail-on` and `--baseline`**

`--fail-on <severity>` (default: any finding fails) and `--baseline <file>` (a committed JSON list of
accepted fingerprints). Baselined findings **still render**, marked "known/accepted", and do not fail
the build.

### D378

<sub>cited inside a range only · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D378 — D332's repro emitter generalises without changing shape**

`PLAN_M130B_AUTHZ_ENGINE.md:722` predicted this: the emitter *"generalises from a principal and an
expected 403 to a mutated body and an invariant without changing shape."* Verified against the code —
the emitter already builds a runnable `.tflw` from a `ProbeResult`.

### D379

<sub>cited from tflw-tests/VULNS.md, tflw-tests/apiV2/src/vuln/vuln-input.controller.ts, tflw-tests/apiV2/src/vuln/vuln.module.ts +2 more · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D379 — the plants: `V10`–`V13`, and the D363 trap checked before designing them**

**D363's trap, checked first, as it instructs.** `M132b` discovered at build time that the acceptance
corpus had **zero principals able to make a mutating probe** — three correct exclusions composing
until nobody could answer — so planting a positive would have "passed" on nothing. Tier 3's analogue
is *what*, not *who*, and the measurement is worse:

| route | mutable input |
|---|---|
| `V1`,`V2`,`V4`,`V5`,`V7` | none — bare `@Get` |
| `V3` | none — bare `@Post` |
| `V6`,`V8`,`V9` | `:id` behind **`ParseUUIDPipe`** |
| `V9` | `@Body() { status?: string }` — added by `M132b`, 2026-08-14 |

### D380

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/VULNS.md, tflw-tests/.gitignore +7 more · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D380 — the negatives are the real app, untouched**

`plan_v2.md` §4.2's rule stands: real endpoints stay clean. The ~45 real test files' observed requests
are Tier 3's **negative** corpus and its volume measurement — mutating them proves the oracle is
quiet against a correct application, and tells us whether D377's gate is urgent or merely prudent.

### D381

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D381 — the pace bound holds; `probe rate` does not come due**

D21 layer 5 shipped as an **asserted bound rather than a declared pace**: probes are strictly
sequential, one in flight per assertion, and a test holds that property. `probe rate` was deferred on
the condition *"the first change that permits two probes to be in flight simultaneously."*

### D382

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/verify-check-diagnostics.mjs +1 more · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D382 — diagnostic codes, and the coupling**

`M134a` assigns **`TF067`+** (highest currently assigned: `TF066`). At minimum:

- `probe oversized` / `probe traversal` named on a target with no `authorized target` — reuses the
  existing unaffirmed-target codes rather than adding new ones.
- **new:** the input-handling assertion on a step whose request had **no mutable input** — the
  no-power-to-fail shape, which D285 and D373 both say must be speakable.

### D383

<sub>cited from SPEC.md, tflw-tests/scripts/verify-input-acceptance.mjs · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D383 — three milestones, and Tier 4 is not scoped here**

| milestone | repo | contents | codes | coupled |
|---|---|---|---|---|
| **`M134a`** | tflw | `inputCorpus.ts` + `inputProbe.ts` + `inputRules.ts`, the `has no input-handling violations` matcher, the two `probe` sibling lines, checker + docs-site + reporter (D24b's non-negotiable three) | **yes** | **yes** — back-to-back with its fixture companion |
| **`M134b`** | tflw | R8 fingerprints, `--baseline`, `--fail-on`, findings in `RunReport` + `report.html`, the seeded layer as non-gating (D369) | no | no |
| **`M134c`** | testFlow-tests | `V10`–`V13` + `VULNS.md` rows + `verify-input-acceptance.mjs` grader + the real-suite sweep (D380) | n/a | no |

### D385

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D385 — findings ride the report for all three scans, not only Tier 3**

D376 says findings ride `RunReport` as a `findings[]` array. It does not say *whose*. Measured: Tier 1
(`securityRules.ts`), Tier 2 (`authzRules.ts`) and Tier 3 (`inputRules.ts`) all already produce
`finding.ts`'s generic `Finding[]` — the reuse SPEC §9.8 predicted — and all three then **discard it
into the assertion's own prose**. `AuthzFinding` is the single exception and it exists only because
D332's repro emitter needed facts rather than a rendered sentence.

### D386

<sub>cited from CHANGELOG.md · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D386 — the gate can only relax, never tighten, and relaxation is never silent**

The obvious-looking design is a run-level gate that decides `ok` from findings. It is wrong here, and
the reason is structural: `run-verdict.ts` is emphatic that `finalizeVerdict` is **the one derivation
of `RunReport.ok` in the tool**, and a scan finding *already* fails its build — through the assertion
that produced it. A second gate axis would mean two sources of truth for the same question.

### D387

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D387 — `--baseline` reads, `--baseline-write` produces, and stale entries are named**

- **`--baseline <file>`** — a committed JSON document, `{ "version": 1, "accepted": [{ fingerprint,
  rule, endpoint, note? }] }`. A finding whose fingerprint is listed still renders, marked
  `known/accepted`, and is withheld from the verdict.
- **`--baseline-write <file>`** ships in the same milestone and is not optional polish. R8
  fingerprints are hashes; a feature whose adoption step is *hand-transcribe forty hashes* is not
  adoptable, and R11's whole argument for shipping the gate with the tier is adoption on day one.
- **Stale entries are reported** — fingerprints in the baseline that this run did not produce. A
  suppression file that only grows is permanent, and the thing that makes it shrink is a report that
  names what no longer applies. Same self-liquidating instinct as D369's *promote this payload*.
  Reported, never auto-removed: a run with `--tags` naturally produces fewer findings, so silent
  pruning would delete acceptances the next full run needs.
- Seeded findings are excluded **structurally, not by a rule anybody has to remember**: they have no
  fingerprint (D369), and the baseline is keyed on fingerprints.

### D388

<sub>cited from CHANGELOG.md · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D388 — the seeded layer is a run flag, and it grants nothing**

**`--probe-seeded <n>`** draws `n` extra payloads per *already-granted* class from `resolveRunSeed`'s
stream. It **cannot widen what `authorized target` permitted** — seeding is a capability of the run,
safety classes are a claim in the config, and a command-line flag that could reach `traversal`
because it asked for more payloads would undo D372 by the back door. That is layer 4's rule restated,
not a new one.

### D389

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/VULNS.md +1 more · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D389 — `M128-01` is fixed here, and this is the milestone that can**

D384 declined to commit in advance and left it as *"a scope call for `M134b`'s own planning"*. The
call is **fix it**, on three measurements rather than on the row's age:

1. `inputRules.ts` already carries `because` and `disabledClasses` **for this exact purpose** — its
   own comment says the distinction is *"the one `M128-01` is filed about, and the one place this
   milestone can afford to answer it."* The facts exist and are thrown away at the report boundary.
2. The row's own stated fix is *"the rule ids in the JSON report regardless of what the terminal
   prints — the grader reads the report, so the JSON half alone closes the acceptance gap."*
   `M134b`'s entire subject is putting scan facts into the JSON report. The fix is a field on a
   structure this milestone is already building.
3. Deferring again makes it worse on a schedule: Tier 3 added four rules to the instrument, and risk
   4 of §3 says so in advance.

### D395

<sub>cited from tflw-tests/VULNS.md, tflw-tests/apiV2/src/vuln/vuln-input.controller.ts, tflw-tests/tflw-acceptance/security/input.tflw · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D395 — each plant is specified against its rule's detector, not against its rule's name**

| plant | what D379 said | what the shipped rule requires | consequence for the route |
|---|---|---|---|
| `V10` | "reflected input unescaped" | `reflectedInputUnescaped` **refuses a JSON echo**: the response content type must be `text/html`, `application/xhtml` or any `text/*`, and the payload must come back with its angle brackets intact | the route must serve **`text/html`**. A NestJS handler returning an object serves `application/json` and the rule stands down — the plant would be invisible |
| `V11` | "path used in a file read" | `pathTraversalRead` matches a **filesystem signature** (`root:…:0:0:`, a private-key header, a Windows ini section), never a path echo | the route must return the **file's contents**. A route that echoes the rejected path, or 404s with the attempted path in the message, produces nothing |
| `V12` | "`body.text` into a raw query" | `errorDetailDisclosure` matches a stack frame, a SQL error fragment, an **ORM exception class name**, or an absolute source path with a line number | the handler must **catch and serialize** the driver error. Letting it propagate cannot work — see D396 |
| `V13` | "`body.title`, unbounded" | `oversizedInputAccepted` fires **only on a 2xx**; a `400` or `413` is the application behaving correctly | the DTO must carry validation decorators **and no length bound** — see D397 |

### D396

<sub>cited from tflw-tests/VULNS.md, tflw-tests/apiV2/src/vuln/vuln-input.controller.ts · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D396 — the app cannot leak by accident, so `V12` must leak on purpose**

`ProblemDetailsFilter` catches everything, and for anything that is not an `HttpException` it
answers `{"type":"about:blank","title":"Internal Server Error","status":500,"detail":"an unexpected
error occurred"}`, sending the stack to the **logger** and never to the body.

### D397

<sub>cited from tflw-tests/apiV2/src/vuln/dto/vuln-note.dto.ts · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D397 — `whitelist: true` means "no decorators" is not the same as "no bound"**

The global `ValidationPipe` runs `whitelist: true, forbidNonWhitelisted: true, transform: true`. A
DTO with **no** decorators is not a permissive DTO — every property is stripped, and the handler
receives an empty object. The plant is therefore a DTO that validates the *type* and declines to
bound the *length*, which is also the realistic defect: nobody forgets `@IsString()`, plenty of
people forget `@MaxLength()`.

### D398

<sub>cited from tflw-tests/tflw-acceptance/security/input-plaintext.tflw, tflw-tests/tflw-acceptance/security/tflw.config · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D398 — the opt-in lines go on `secureLocal` only, reusing D311's two-env trick**

`probe oversized` and `probe traversal` are declared under the `secureLocal` `authorized target` and
**deliberately not** under `plaintext` — exactly how `probe mutating` is already split, and for the
same reason. One corpus then demonstrates both halves of each opt-in against one app: the granted
half where the rules fire, and the withheld half where `nothingToRead` says *`oversized` payloads
need `probe oversized` under this `authorized target`*.

### D399

<sub>cited from tflw-tests/scripts/verify-input-acceptance.mjs · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D399 — the not-applicable states are expected-to-fail runs in the grader, never passing tests**

Inherited unchanged from `M130c` and restated because it governs how the corpus is written: an
assertion where **no rule applied** fails by D285, so the not-applicable cases cannot be expressed
as green tests. They live in `verify-input-acceptance.mjs` as runs the grader expects to fail, and
it reads the failure text for the *reason*.

### D400

<sub>cited from tflw-tests/scripts/verify-input-acceptance.mjs, tflw-tests/scripts/verify-security-target.mjs, tflw-tests/tflw-acceptance/security/input.tflw · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D400 — one prediction to measure rather than assume: the 64 KiB query**

`oversized/64kib-string` targets `query` as well as `body`, and `V10`'s site is a query parameter.
Node's default `--max-http-header-size` is **16 KiB**, and the request line counts toward it — so the
64 KiB URL should come back `431` (answered, non-2xx, no finding) rather than reaching the handler.

### D401

<sub>cited from tflw-tests/apiV2/src/vuln/vuln-input.controller.ts · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**D401 — `V14`, and why the twelfth cell was worth one more route**

`M134c`'s grader reports one row per rule in three states — fires, silent, not-applicable — and the
first complete run filled eleven of twelve cells. The gap was `sec/reflected-input-unescaped` /
**silent**.

### D402

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M135_SARIF.md`</sub>

**D402 — `M135` is R7 + R8 + R9. R10's `--unsafe-evidence` is deferred.**

The scope is *what R8 cannot be emitted without*: the 18-entry remediation KB, the corrected
severity mapping, and the exporter. R10's evidence-redaction *default* already shipped — it has a
live consumer at `authzRules.ts:309` and D376 reused it unchanged — so what is missing is only the
`--unsafe-evidence` escape hatch, and SARIF carries whatever `detail` already holds either way.

### D403

<sub>cited from CHANGELOG.md · lifted from `PLAN_M135_SARIF.md`</sub>

**D403 — SARIF re-attaches to `RunReport`, and R1/R2's `ScanReport` container is formally dead**

D364 removed the mode; D376 moved the fingerprints; D377 moved the gate. This decision moves the
last piece and states the consequence plainly, since D360 forbids editing the closed plan in place:

| `PLAN_REPORTS_PERF_SECURITY.md` says | what is true after this milestone |
|---|---|
| R1 — "three fully independent report types" | **two**: `RunReport` and `LoadReport`. `ScanReport` never existed and never will |
| R2 — `scan` writes `scan-report.html`, `scan-results.json`, `findings.sarif` | `run` writes `report.html`, `results.json`, `junit.xml` and — new here — `findings.sarif`. The scan HTML is the findings block `M134b` already added |
| R8 — SARIF built by the `scan` writer | built by `@tflw/reporter` from `RunReport.findings[]` |
| R11 — scan's own exit-code contract | shipped as `--fail-on`/`--baseline` inside `run`'s ladder (D386: the gate can only ever turn a red assertion green) |

### D404

<sub>cited from CHANGELOG.md, tflw-tests/scripts/verify-provenance.mjs, tflw-tests/scripts/verify-sarif-acceptance.mjs · lifted from `PLAN_M135_SARIF.md`</sub>

**D404 — `findings.sarif` is written only when the run scanned**

Written to `report/findings.sarif` when the run evaluated at least one `security` /
`authorization` / `input-handling` assertion — that is, when D389's census is non-empty. Otherwise no
file is written at all.

### D405

<sub>cited from CHANGELOG.md, tflw-tests/scripts/verify-sarif-acceptance.mjs · lifted from `PLAN_M135_SARIF.md`</sub>

**D405 — a result points at the `.tflw` assertion, and names the endpoint logically**

```
result.locations[0].physicalLocation.artifactLocation.uri  = the .tflw file, repo-relative
result.locations[0].physicalLocation.region.startLine      = the assertion's line
result.locations[0].logicalLocations[0].fullyQualifiedName = "GET /orders/{orderId}"
result.locations[0].logicalLocations[0].kind               = "resource"
```

SARIF is a static-analysis format and a `result` is anchored to a file and a line. A tflw finding is
about a **running application's endpoint**, whose source is usually not in the repository being
scanned and may not be in any repository at all. The `.tflw` file is the one artifact that genuinely
exists in the scanned tree, `ScanFinding` already carries `file` and `line`, and `endpoint` is
already normalized to `METHOD /templated/path` for the fingerprint.

### D406

<sub>cited from CHANGELOG.md, tflw-tests/scripts/lib/plants.mjs, tflw-tests/scripts/verify-sarif-acceptance.mjs +1 more · lifted from `PLAN_M135_SARIF.md`</sub>

**D406 — four levels into three, plus the numeric GitHub actually ranks on**

| tflw severity | SARIF `level` | `security-severity` |
|---|---|---|
| `critical` | `error` | `"9.5"` |
| `serious` | `error` | `"7.5"` |
| `moderate` | `warning` | `"5.0"` |
| `minor` | `note` | `"2.0"` |

### D407

<sub>cited from CHANGELOG.md · lifted from `PLAN_M135_SARIF.md`</sub>

**D407 — CWE rides in `rule.properties.tags`**

```
"properties": { "tags": ["security", "external/cwe/cwe-79"], "security-severity": "5.0" }
```

The convention CodeQL emits and the one GitHub's UI filters and groups on, so a tflw finding sits
beside native alerts instead of in a bucket of its own. The KB's OWASP and CWE URLs also render as
links inside `help.markdown`, so a human reading one alert has them without a taxonomy walk.

### D408

<sub>cited from CHANGELOG.md · lifted from `PLAN_M135_SARIF.md`</sub>

**D408 — the KB carries remediation and references. It does not carry severity.**

R9 says severity is KB-authored. **That clause is corrected here**, on `M134b`'s precedent that an
overclaim found in the file you are already reading gets rewritten rather than stepped over.

### D409

<sub>cited from CHANGELOG.md · lifted from `PLAN_M135_SARIF.md`</sub>

**D409 — a rule with no KB entry is a compile error**

Each rule module exports its ids as a `const` tuple; their union types the KB as
`Record<RuleId, KbEntry>`. A nineteenth rule that ships without an entry fails `tsc`.

### D410

<sub>cited from CHANGELOG.md, tflw-tests/scripts/verify-sarif-acceptance.mjs · lifted from `PLAN_M135_SARIF.md`</sub>

**D410 — `baseline` suppresses; `--fail-on` does not**

- `withheld: 'baseline'` → `result.suppressions: [{ kind: "external", justification: "accepted in
  <baseline file>" }]`. An exact semantic match: a decision a human recorded outside the tool.
  GitHub renders it as a dismissed alert, which is what R11's "still render, marked known/accepted"
  asks for.
- `withheld: 'fail-on'` → an **ordinary result** at its own `level`.

### D411

<sub>cited from CHANGELOG.md, tflw-tests/scripts/verify-sarif-acceptance.mjs · lifted from `PLAN_M135_SARIF.md`</sub>

**D411 — seeded findings are excluded from the SARIF entirely**

D369's seeded layer carries **no fingerprint by construction**, and that absence is the mechanism
that makes it un-baselinable and non-gating: a rule can be forgotten, a missing field cannot.

### D412

<sub>cited from CHANGELOG.md, tflw-tests/scripts/verify-sarif-acceptance.mjs · lifted from `PLAN_M135_SARIF.md`</sub>

**D412 — `rules[]` declares what applied; what stood down goes in `run.properties`**

```
tool.driver.rules[]                       = every rule this run applied (D389's census)
run.properties["tflw/notApplicable"][]    = { rule, because } for every rule that stood down
```

This is the three-state coverage model expressed in SARIF's own vocabulary:

| state | how it reads in the document |
|---|---|
| **fires** | in `rules[]`, with results |
| **silent** | in `rules[]`, **zero** results — a measured silence |
| **not applicable** | absent from `rules[]`, present in `tflw/notApplicable` with its reason |

### D413

<sub>cited from CHANGELOG.md · lifted from `PLAN_M135_SARIF.md`</sub>

**D413 — repros: wire what exists, defer the generalization behind a condition**

`result.properties["tflw/repro"]` and `report/repros/*.tflw` are both wired to
`reporter/authz-repro.ts`, the emitter that shipped in `M130b`. Authorization findings get R8 in
full; on the other 16 rules the property is simply absent.

### D414

<sub>cited from CHANGELOG.md · lifted from `PLAN_M135_SARIF.md`</sub>

**D414 — `@types/sarif` + `ajv`, validated against the bundled 2.1.0 schema**

A reporter unit test builds a document from a realistic `RunReport` — findings from all three scans,
one baselined, one below the floor, one seeded, at least one rule stood down — and validates it
against the schema. Root `devDependencies` go **4 → 6**; neither dependency reaches a published
artifact, and `@types/sarif` has no runtime at all.

### D415

<sub>cited from tflw-tests/scripts/regression.mjs, tflw-tests/scripts/verify-sarif-acceptance.mjs · lifted from `PLAN_M135_SARIF.md`</sub>

**D415 — the dogfood asserts the document; it does not upload it**

`M135c` runs the acceptance corpus, then asserts over the emitted `findings.sarif`: every planted
`V1`–`V14` present with the expected `ruleId`, `level` and `security-severity`; the fingerprint
stable across two consecutive runs; seeded findings absent; the baselined one carrying
`suppressions`; `tflw/notApplicable` naming the rules that stood down. The file is archived as a
plain CI artifact.

### D416

<sub>cited inside a range only · lifted from `PLAN_M135_SARIF.md`</sub>

**D416 — R10's `--unsafe-evidence` revives on a failed triage, not on a milestone**

**Condition:** *the first finding whose detector-match metadata and shape-preserving partial are not
enough for a maintainer to confirm it is real.*

### D417

<sub>cited from SPEC.md · lifted from `PLAN_M135_SARIF.md`</sub>

**D417 — three milestones, all decoupled**

| | repo | contents | new codes | coupled |
|---|---|---|---|---|
| **`M135a`** | tflw | R7's 18-entry KB (D408) + the `Record<RuleId, KbEntry>` union (D409) + D406's severity table; wired into the `report.html` findings block as "possible fixes" | no | no |
| **`M135b`** | tflw | the SARIF exporter (D403–D407, D410–D413), `report/findings.sarif` write condition (D404), `report/repros/`, `@types/sarif` + `ajv` + schema test (D414), docs-site + SPEC corrections | no | no |
| **`M135c`** | tflw-tests | acceptance over the emitted document (D415) | no | no |

### D421

<sub>cited from tflw-tests/scripts/verify-sarif-acceptance.mjs · lifted from `PLAN_M136_ARC_DEBT.md`</sub>

**D421 — reach: the console line, `results.json`, and SARIF's `tflw/notApplicable`**

CI reads machine files. A blind spot only a human reading a terminal can see is a blind spot with a
short half-life, so it goes all the way down.

### D422

<sub>cited from tflw-tests/scripts/verify-security-acceptance.mjs · lifted from `PLAN_M136_ARC_DEBT.md`</sub>

**D422 — `M130-01` is proven twice, and `D363`'s check is run before either**

`D363`'s trap, checked first as it instructs — *the acceptance corpus had zero principals able to
make a mutating probe, so planting a positive would have "passed" on nothing.* Checked here:
`VULNS.md`'s `V8`/`V9` are `DELETE`/`PUT /v1/vuln/orders/:id` under `probe mutating`, and the corpus
declares a cookie session. **So the corpus can answer this one** — which is exactly why the fixture
alone is not enough.

### D427

<sub>cited from packages/vscode/test/MANUAL.md · lifted from `PLAN_M136_ARC_DEBT.md`</sub>

**D427 — the config dialect gets its own language id, and the selector moves with it**

> **CORRECTION (`M136b`, 2026-08-16) — read `D427a` first.** Two of this decision's load-bearing
> numbers are wrong, both found by measuring rather than by reading, which is `M136a-01`'s whole
> point applied to the row `M136b` is built on. **The row's nine words are eighteen**, and **the
> three wiring sites are six** — one of the three missed sites is `activationEvents`, where the
> failure mode is the extension never starting at all. `D427a` has the measurement; the design
> below is otherwise unchanged and still correct.

### D427a

<sub>cited from packages/vscode/test/MANUAL.md · lifted from `PLAN_M136_ARC_DEBT.md`</sub>

**D427a — the row's nine words are eighteen, and its three wiring sites are five**

`M133-01` prescribes its own fix as *"measure which of the nine the parser actually treats as
keywords"*. Doing that literally — asking `collectSemanticTokens` and the grammar's own wordlists
about every word `parser.ts` passes to `isKw`/`expectKw`/`matchKw`, rather than about the nine the
row happened to enumerate — answers a wider question than the row asked, in both directions.

### D432

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D432` — the crawl is a top-level `crawl` declaration. `D365` is closed by a different shape, not by reviving the mode**

`D365` deferred `tflw scan` and named "a crawler (Tier 4)" as its **second tenant**. The condition
fires. The remedy does not follow.

### D433

<sub>cited from packages/lang/GRAMMAR.md, tflw-tests/VULNS.md, tflw-tests/tflw-acceptance/security/csrf.tflw +1 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D433` — CSRF token capture lives on `session`. It is a session feature the scanner needs, not a scanner feature**

`D423` establishes that capturing a token the app itself issued is not synthesis — *"it is what a
browser does"* — and that `tests/api/identity/sessions.tflw:54` already captures `body.csrfToken` by
hand for exactly this reason, and has since `M22`.

### D434

<sub>cited from tflw-tests/VULNS.md, tflw-tests/scripts/verify-security-acceptance.mjs, tflw-tests/tflw-acceptance/security/csrf.tflw · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D434` — one new rule, `sec/csrf-not-enforced`, expressed as a derived credential**

Once tflw can capture the token, it can **withhold** it — and whether a mutating route still succeeds
is a finding rather than a blind spot. This inverts `M130-01`: the thing that has obstructed the
cookie principal all arc becomes the thing being measured.

### D435

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/scripts/verify-security-acceptance.mjs +1 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D435` — the API surface is enumerated and disclosed; only the spider is capped**

`M134` risk 1 already fixed half of this: *"If it comes back untenable the answer is a cap or a
narrowing (`D381`), **never concurrency**."* This plan does not overturn it. The crawl stays strictly
sequential, `authz-probe-pacing.test.ts:101`'s `maxInFlight() === 1` stays green, and **`probe rate`
stays deferred with its condition unmet** (`D448`).

### D436

<sub>cited from tflw-tests/apiV2/src/vuln/vuln-reports.controller.ts · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D436` — synthesize from the schema, and declare what did not reach**

`D370` dropped the OpenAPI seed from Tier 3 and parked it here, with a warning that applies verbatim:
*"a schema tells you an endpoint accepts a `status` field; it does not tell you a request that reaches
real code, carries real auth, and got a `2xx`."*

### D437

<sub>cited from tflw-tests/VULNS.md, tflw-tests/apiV2/src/vuln/vuln-reports.controller.ts, tflw-tests/apiV2/src/vuln/vuln.module.ts +4 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D437` — every finding carries its seed, and every seed gets a plant only it can reach**

Without this the enumerator — the single largest new component — is **unfalsifiable**. It could
regress to returning nothing and every acceptance gate would stay green on the captured-traffic seed
alone, because the plants are all reachable that way.

### D438

<sub>cited from tflw-tests/VULNS.md, tflw-tests/apiV2/src/vuln/vuln-reports.controller.ts, tflw-tests/apiV2/src/vuln/vuln.module.ts +5 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D438` — a documented plant is possible under `VULN_MODE=1`, and the exclusion's own reason permits it**

`VULNS.md:11-13`'s standing rule is *"no route in `apiV2/src/vuln/` without a row, and no row without
a route"*, and the whole slice is `@ApiExcludeController()`. Taken together those say no plant can
ever be OpenAPI-documented — which would leave `D437`'s enumeration plant unbuildable.

### D439

<sub>cited from tflw-tests/tflw-acceptance/security/crawl.tflw · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D439` — synthesized findings gate, exactly like captured-traffic findings**

A synthesized finding counts toward `--fail-on` and is baselinable like any other. It fingerprints
stably — `rule + normalized endpoint + location + invariant`, with no payload, no seed and no
provenance in the hash — so `R8`'s identity mechanism works unchanged.

### D441

<sub>cited from tflw-tests/VULNS.md, tflw-tests/nginx/offering.conf, tflw-tests/tflw-acceptance/security/ciphers.tflw +1 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D441` — `D299`'s TLS cipher enumeration rides in, last and cuttable**

`D365` named TLS enumeration its **first** tenant. This plan builds the home the second tenant was
waiting for, so the first must be decided now — and deferring it a third time is not honestly
available. Its condition has already fired, and `D416` names the alternative shape ("the first
external request for it") as unmeetable by construction on an unpublished tool: *"a cancellation
wearing a deferral's clothes."*

### D442

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/VULNS.md +4 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D442` — the browser spider fetches and parses. It does not render**

Both halves ship, browser last and separable. The spider is HTML-fetching and link/form extraction —
**no browser engine**.

### D443

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/tests/.checkonly/crawl-body-not-an-assertion.tflw +1 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D443` — two new codes: `TF068` and `TF069`**

Allocated from `TF068` (see §1.4). The bar is `D419`'s — it rejected a code specifically to avoid
*"two rows in the generated codes reference with one repair"* — so each must earn a **distinct**
repair.

### D444

<sub>cited from SPEC.md · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D444` — config-dialect completion is built, in `M137a`**

Per §1.3 it does not exist: no config `CompletionKind`, and `runCompletion` only ever enters the
test-dialect parser. `probe mutating` has never been completable.

### D445

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/VULNS.md, tflw-tests/scripts/lib/constructs.mjs +2 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D445` — what the `vuln/` acceptance is owed: a versioned baseline of the real app's true findings**

§4.2's *"zero findings elsewhere"* is already false (§1.2). `M137` replaces it with something
measurable rather than leaving the arc's final gate resting on a contradiction.

### D447

<sub>cited from tflw-tests/apiV2/src/vuln/vuln-reports.controller.ts, tflw-tests/nginx/offering.conf, tflw-tests/tflw-acceptance/security/ciphers.tflw +1 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D447` — the dogfood target grows with the tool, and that is named work rather than drift**

`testFlow-tests` exists to be a realistic target, and every tier so far has needed it extended:
`M128c` planted `V1`–`V5`, `M130c` `V6`–`V9`, `M134c` `V10`–`V13`, `M134c` again for `V14`, and
`M137e` adds more. That has been read each time as a milestone's fixture chore. It is not: **as tflw
matures, the target it is graded against has to mature with it, or the grade stops meaning
anything.**

### D450

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/tests/.checkonly/crawl-body-not-an-assertion.tflw · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D450` — the `crawl` declaration's shape is derived from existing idioms, and it adds no fourth matcher family**

`D432` settled that a crawl is a top-level declaration. It did not say what one looks like, and a
construct's syntax is the half users actually meet. Every element below is taken from something the
language already does; nothing here is invented where a precedent existed.

### D454

<sub>cited from tflw-tests/VULNS.md, tflw-tests/scripts/verify-security-acceptance.mjs, tflw-tests/tflw-acceptance/security/csrf.tflw · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D454` — `sessions.tflw` keeps its hand-capture. `D433`'s "goes away as a side effect" is wrong**

`D433` reasons from `tests/api/identity/sessions.tflw:54` and concludes the hand-wiring *"goes away as a
side effect, which is the tell that this is the right home"*; §5 carries it as an `M137b` item,
*"`sessions.tflw:54`'s hand-capture removed"*. The diagnosis is right and the conclusion does not
follow from it.

### D455

<sub>cited from tflw-tests/VULNS.md, tflw-tests/scripts/verify-sarif-acceptance.mjs, tflw-tests/scripts/verify-security-acceptance.mjs +2 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D455` — a token-less cookie principal is declared, so the blind-spot control keeps a live positive**

`D431` sells `M137b` as unblocking `shopper` across every existing Tier 2 and Tier 3 probe. It does.
What no decision here noticed is that the corpus has built four assertions on `shopper` being
*blocked*, and they do not survive it.

### D456

<sub>cited from SPEC.md, tflw-tests/scripts/verify-check-diagnostics.mjs, tflw-tests/tests/.checkonly/crawl-body-not-an-assertion.tflw · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D456` — `TF069` is withdrawn. `csrf from` inherits `TF039`, and the path-miss carries no code**

**`M137b` mints no diagnostic code.** `TF068` stays next-free for `D432`'s `crawl`, and §1.4's
statement about it stays true.

### D457

<sub>cited from tflw-tests/VULNS.md, tflw-tests/scripts/verify-security-acceptance.mjs, tflw-tests/tflw-acceptance/security/csrf.tflw · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D457` — the derived probe travels in its own field, because the existing rules would call it a leak**

`D434` says the engine *"derives a 'same cookie session, token withheld' principal and probes it like
any other"*. Building it exposed a false positive that phrase walks straight into, and the fix is
structural rather than a filter.

### D463

<sub>cited from tflw-tests/scripts/verify-check-diagnostics.mjs, tflw-tests/tests/.checkonly/crawl-body-not-an-assertion.tflw · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D463` — `TF069` is skipped permanently, and the crawl-body rule is `TF070`**

`M137c` was scoped to mint one code. Building `TF068` surfaced a second rule that needs one: the crawl
body restriction, which `ast.ts` already documents as the checker's job rather than the grammar's.
It earns a code on `D419`'s bar — one repair, *put the step in a `test`*, shared by nothing else in the
table.

### D464

<sub>cited from tflw-tests/tests/.checkonly/crawl-without-seed.tflw · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D464` — the crawl body is wired into four existing passes, and `TF039` is the omission that had to be decided**

The checker has 20 sites that iterate `program.tests`. A crawl body reaches **none** of them by
default, and this is `D462`'s discovery on the checker side — except worse, because the report side
fails loudly once `exhaustiveEntry` is in place while a checker pass that never sees a construct just
stays quiet.

### D465

<sub>cited from tflw-tests/VULNS.md, tflw-tests/scripts/verify-security-acceptance.mjs, tflw-tests/tflw-acceptance/security/crawl.tflw +2 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D465` — the crawl's own writes are gated by `probe mutating`, the opt-in that already exists**

The gap this closes was not in the plan, and nothing in §5's item list would have led to it. `D435`
says Tier 4 *"multiplies the request count again while adding no new gate"* and `D439` explains why
that is acceptable — but both are about **findings** and about **volume**. Neither notices that a
synthesized request is a *new kind of request*: every prober built in this arc re-issues a request the
author wrote, and the crawl invents one nobody wrote. A synthesized `DELETE /products/{id}` is
categorically further from authored intent than any Tier 2 probe of an authored `DELETE`.

### D480

<sub>cited from SPEC.md, tflw-tests/VULNS.md, tflw-tests/scripts/verify-security-acceptance.mjs +1 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D480` — a crawl resolves the document's paths against the document's own server, never against the `api` base's path**

Found by `M137e`'s scoping, before a line of `M137e` was written, and it is `D478` again one layer up —
in the sibling component, hidden by the same blind spot, with the same failure direction.

### D481

<sub>cited from SPEC.md, tflw-tests/scripts/verify-security-acceptance.mjs · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D481` — a crawl that sent requests and reached none fails, and it is `TF068`, not a new code**

`D480`'s defect was green. That is the part worth fixing permanently: the engine had every number it
needed to know it had judged nothing — `sent 31`, `reached 0` — printed them, and returned success.

### D482

<sub>cited from SPEC.md, tflw-tests/VULNS.md, tflw-tests/scripts/verify-security-acceptance.mjs · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D482` — a resource the public receives has no owner, so it has no boundary to cross**

The second defect the crawler found by existing, and the first one that changes *shape* under it
rather than merely appearing more often.

### D483

<sub>cited from SPEC.md, tflw-tests/VULNS.md, tflw-tests/scripts/verify-security-acceptance.mjs +2 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D483` — a spider walks before it probes, so disclosure bounds two phases rather than one**

`M137f`'s first real design question, and it is not about HTML parsing. It is that **the browser seed
is the first seed whose enumeration is itself traffic**, and two properties this arc has already paid
for are written against the assumption that it never is.

### D485

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/VULNS.md +3 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D485` — enumeration is gated by `probe ciphers`, a fourth `authorized target` sub-clause, and `sec/tls-weak-cipher` is genuinely widened rather than forked**

The item line for `M137g` says *"widened from negotiated-suite to offered-suite"*, and the first
reading of that is impossible. `sec/tls-weak-cipher` is evaluated **per response** by the matcher, so
a literal widening would open one handshake per suite per assertion — contradicting `D435` (the crawl
is the one place volume is deliberately unbounded) and destroying `D288`'s one-handshake-per-host
property, which exists because *"a suite with 400 assertions against one host would otherwise pay 400
handshakes for one unchanging answer."*

### D486

<sub>cited from SPEC.md, tflw-tests/VULNS.md, tflw-tests/nginx/offering.conf +3 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`D486` — the enumeration handshake reads one bit and is forbidden the rest, which is what answers `D298`'s refusal**

`D298` declined to widen the probe's cipher list, and its reasoning is still correct as written:
reaching a legacy-cipher peer needs `@SECLEVEL=0`, *"and OpenSSL's security level is not a cipher
knob — it also lowers what counts as an acceptable certificate, so a strict run would quietly start
trusting keys and signatures it currently rejects."*

### D488

<sub>cited from tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/lib/plants.mjs, tflw-tests/scripts/verify-sarif-acceptance.mjs +1 more · lifted from `PLAN_M139_LEDGER_ACCEPTANCE.md`</sub>

**D488 — One declarative plant manifest, extracted from `PLANTS`, imported by every grader.**

`verify-sarif-acceptance.mjs`'s `PLANTS` is promoted to `scripts/lib/plants.mjs` and imported by all
three graders. Not a new mechanism — the existing one, moved and widened.

### D489

<sub>cited from tflw-tests/VULNS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/lib/perf-ladder.mjs +5 more · lifted from `PLAN_M139_LEDGER_ACCEPTANCE.md`</sub>

**D489 — The manifest is the source; `VULNS.md`'s table is checked against it. Direction matters.**

If `VULNS.md` prose were parsed to build the manifest, a typo in prose would silently retune the
oracle. If the manifest is generated from tflw output, §2.2's "agree by construction" problem returns.
So: **`plants.mjs` is hand-authored and authoritative; a check asserts `VULNS.md`'s ledger table lists
exactly the manifest's ids, and nothing more.** `VULNS.md` stays prose a human reads, and gains one
machine-checked invariant: its id set.

### D490

<sub>cited from tflw-tests/scripts/lib/plants.mjs · lifted from `PLAN_M139_LEDGER_ACCEPTANCE.md`</sub>

**D490 — The manifest's schema must express a subject that is not a request.**

The schema that stopped at `V14` was endpoint-keyed. The widened one keys on a **subject**, one of:

| subject | expresses | plants |
|---|---|---|
| `endpoint` | templated request fingerprint (today's behaviour, unchanged) | `V1`–`V14` |
| `page` | a spider-reached document | `V16`, `V17` |
| `listener` | a TLS listener (host:port), no request | `V18` |
| `via` | a reachability restriction (`openapi` / `traffic` only) | `V15`, `V7` |

### D491

<sub>cited from tflw-tests/scripts/lib/plants.mjs, tflw-tests/scripts/verify-security-acceptance.mjs · lifted from `PLAN_M139_LEDGER_ACCEPTANCE.md`</sub>

**D491 — A plant declares its own discriminator; the grader stops inferring one.**

`PLANT_PREFIX` / `isSpiderPlant` / `isOfferingPlant` collapse into one function that reads the
manifest. The `/v1/vuln/` prefix premise has now broken twice; a third special case is a design, not
an accident.

### D492

<sub>cited from tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/lib/plants.mjs, tflw-tests/scripts/verify-security-acceptance.mjs · lifted from `PLAN_M139_LEDGER_ACCEPTANCE.md`</sub>

**D492 — Plant retirement is the direction that fails silently, and it gets the assertion.**

The user asked what the mechanism costs when a plant is retired rather than added. Addition is easy:
a new id in `VULNS.md` with no manifest row trips D489. Retirement is the dangerous direction — a
manifest row whose plant no longer exists in the target produces *"expected finding not found"*, which
is indistinguishable from a **recall regression in tflw**. That is a false red pointing at the wrong
repo, and it is the same failure class as `M131-05`.

### D493

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/VULNS.md, tflw-tests/scripts/lib/constructs.mjs +4 more · lifted from `PLAN_M139_LEDGER_ACCEPTANCE.md`</sub>

**D493 — Closing `M137e-01` is M139's first item, not a prerequisite.**

`M137e-01` (S3, open) is the blocker and it already carries its own fix design: *"the coverage tables
stay a human-read report run by hand, and `D445`'s precision + staleness assertions become a regression
phase of their own."* `M137g` raised its stakes — `V18` and both `probe ciphers` notes are graded by
that ungated script and by nothing else.

### D494

<sub>cited from tflw-tests/scripts/verify-security-acceptance.mjs · lifted from `PLAN_M139_LEDGER_ACCEPTANCE.md`</sub>

**D494 — The graders read `scanCoverage`, and three of the four gaps close with no engine change.**

Per §2.4. The `silent` column's caveat — *"a necessary condition, not a sufficient one"* — becomes
sufficient for any rule `scanCoverage` names as applied-and-not-firing. `VULNS.md`'s claim that *"the
report cannot say which"* is corrected in the same change, with a note that it was true when written
and was falsified by `M134b`/`D389`.

### D495

<sub>cited from tflw-tests/scripts/regression.mjs, tflw-tests/scripts/verify-security-acceptance.mjs · lifted from `PLAN_M139_LEDGER_ACCEPTANCE.md`</sub>

**D495 — The fourth gap stays open, recorded and accepted. The arc does not require it closed.**

`sec/tls-version-old` **fires** is not constructible on this platform: TLS 1.0/1.1 cannot be made into
a listener. `M137g` already split this bullet correctly — `tls-weak-cipher` was recorded beside it as
"not constructible" from `M128c` until 2026-08-18, and the two were never unconstructible for the same
reason. **Reading them as a pair is what hid the difference for two milestones, and `V18` is what the
distinction was worth.**

### D504

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/verify-contributing.mjs +1 more · lifted from `PLAN_M138_CONTRIBUTING.md`</sub>

**D504 — the document names the commands CI runs, not the phases inside them**

M139's `security-acceptance-gate` is a `regression.mjs` phase in the `core` group; CI's line is
`npm run regression -- --group core`. A contributor who runs the four group commands has run it.

### D509

<sub>cited from tflw-tests/scripts/verify-contributing.mjs · lifted from `PLAN_M138_CONTRIBUTING.md`</sub>

**D509 — the READMEs shrink to pointers, and the correct section moves rather than copies**

Both README sections in §1 are wrong-by-omission today and will be wrong again a week after this
merges if they keep listing commands.

### D511

<sub>cited from CONTRIBUTING.md, tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml +6 more · lifted from `PLAN_M138_CONTRIBUTING.md`</sub>

**D511 — tflw merges first, and the two PRs are chained**

testFlow-tests' guard reads `../testFlow/CONTRIBUTING.md` from a checkout of tflw's **live `main`**
(unpinned on purpose — pinning kills the dogfooding exactly when it matters). So if tflw-tests merges
first, its guard is red against a `main` with no such file.

### D531

<sub>cited from tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M141_VACUOUS_CHECKS.md`</sub>

**D531 — one milestone, and the mechanism is *two answers to one question***

**Reject the seed's §3 split** ("wrong subject" vs "blind predicate"). It survives contact with two
rows and dies on the other three:

| row | the two answers | which one a check reads |
|---|---|---|
| `M115-03` · `M128-04` | vendored tarball vs branch build | varies by file (§1.1); the driver's own two modes disagree (§1.2) |
| `M137a-01` | `scanCoverage` (structured) vs `t.steps[].detail` (prose) | **both, in one file, 20 lines apart** (§1.4) |
| `M128-03` | `PASS 1/1 passed` (evidence) vs a pre-run label (announcement) | the label, on adjacent lines (§1.5) |
| `M138b-01` | `npm test` says tested vs `find` says zero test files | the command name (§1.7) |

### D533

<sub>cited from tflw-tests/scripts/perf-conformance.mjs, tflw-tests/scripts/verify-tflw-resolution.mjs · lifted from `PLAN_M141_VACUOUS_CHECKS.md`</sub>

**D533 — `exec.mjs` stays untracked; the correction lands in the third repo instead**

`D14` stands and this milestone has no standing to reverse it — it was decided and grilled in
`mac-fedora-connect`, on grounds (one person's SSH alias, systemd unit name and checkout layout)
that `M141` does not disturb. `D532` makes the question irrelevant.

### D534

<sub>cited from tflw-tests/scripts/lib/tflw-bin.mjs · lifted from `PLAN_M141_VACUOUS_CHECKS.md`</sub>

**D534 — reject the seed's best idea, on a measurement**

§7 Q4 proposed having tflw print its own entry path so all sites become honest from the emitter side.
**Rejected.** §1.6: both builds are `0.1.0`, so nothing tflw prints today distinguishes them, and the
change that would — printing `process.argv[1]` in the run banner — puts a machine-local absolute path
into every user's output on a pre-1.0 CLI, to solve a problem that exists only in this repo pair's
test harness. The resolver (`D532`) is the consumer's business and stays there.

### D536

<sub>cited from tflw-tests/scripts/lib/regression-shared.mjs, tflw-tests/scripts/regression.mjs, tflw-tests/scripts/verify-watch.mjs · lifted from `PLAN_M141_VACUOUS_CHECKS.md`</sub>

**D536 — `M128-03` closes by deletion plus a negative control**

Delete `verify-watch.mjs:78`. §1.5 proves it is entailed by line 77, that half its predicate matches
a string tflw never prints, and that its label describes a subsystem it does not touch. Strengthening
a tautology is not available; the honest move is removal with the reason written at the site.

### D537

<sub>cited from CONTRIBUTING.md, tflw-tests/scripts/verify-tflw-resolution.mjs · lifted from `PLAN_M141_VACUOUS_CHECKS.md`</sub>

**D537 — every assertion this milestone writes ships with a demonstrated break**

The cluster is *checks that read the wrong answer*, and the repair is more checks. So, non-negotiable
and itemised — this is the `M140-5` discipline (whose staleness tests built throwaway git repos
precisely because a same-commit branch made all 70 citations vacuous):

| new check | its demonstrated break |
|---|---|
| `tflw-bin.mjs` resolution + refusal | unit tests in `test:scripts`: `branch` against a vendored path must throw; a sha mismatch must throw; `released` must not |
| the printed stamp | a test asserting the line is present and names a path that exists |
| the migrated `D285` census read | a mutated report fixture with `notApplicable` emptied → the grader must `fail()`, run and recorded |
| the `results` contract section | `sarif.test.ts`'s two-way walk (contract promises a key the emitter dropped, and vice versa) |
| `verify-watch --expect-no-display` | it *is* the break; record the observed failure text |

### D538

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/lib/tflw-provenance.mjs +3 more · lifted from `PLAN_M141_VACUOUS_CHECKS.md`</sub>

**D538 — `M138b-01`: ANSWERED by the user 2026-08-19 — option A**

Put to the user as three options (A drop `npm test` + drop `--fix`; B write the unit tests; C document
both). **The answer is A**, with a reason that is not in the row and changes how the fix is written:

### D540

<sub>cited from tflw-tests/scripts/lib/tflw-bin.mjs, tflw-tests/scripts/verify-tflw-resolution.mjs · lifted from `PLAN_M141_VACUOUS_CHECKS.md`</sub>

**D540 — green condition, made machine-checkable**

The seed's draft — *"every check in either repo that grades a tflw build prints which build it
graded, and a check whose predicate cannot distinguish success from absence either asserts on
evidence or is gone"* — fails its own test: *"every check in either repo"* is not enumerable and the
second clause is not decidable. Replaced, in two halves, both checkable:

### D546

<sub>cited from tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M141_VACUOUS_CHECKS.md`</sub>

**D546 — what `M141` refuses**

- **It does not reverse `D14`** or touch `exec.mjs` (`D533`).
- **It does not change tflw's user-facing output** (`D534`).
- **It does not migrate all ~50 resolution sites** — it makes them all go through one door and names
  every one that stays as it was (`D532`, `D540`).
- **It did not choose for the user on `apiV2`** — it asked, and builds the answer (`D538`, option A).
- **It does not merge PR #83**, and does not stack on it (`D541`).
- **It does not fix what it finds outside the four rows** — `D539`'s three go in the ledger.

### D623

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

**D623 — config directives take one spelling each, and two of them move.** Closed set → bare
keyword; boolean or open string → literal. `evidence` and `log level` are backwards today and both
change, each earning a retirement diagnostic and `tflw migrate` support per `SPEC.md:3289`. This is
the milestone's only genuinely breaking change (see D627's rider), and it is the reason the refusal
vocabulary has to be one thing first.

### D628

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

**D628 — a closed-set value that cannot be spelled as one bare keyword is spelled as two, and the
CLI keeps the hyphen.** Taken during `M147b`, because `D623` is unbuildable without it: `evidence`'s
closed set contains `headers-only`, `isIdentCont` is `/[A-Za-z0-9_]/`, and `-` lexes as `minus`, so
the rule *"closed set ⇒ bare keyword"* has no spelling for one of its own members. The answer was
already in the repo. `M134a`/`D366` met the identical problem naming the fourth scan `input-handling`,
**measured that this language has zero hyphenated bare keywords** — every multi-word construct it has
is space-separated — and shipped `input handling`. So: `evidence headers only`. The AST value stays
`headers-only` (an internal enum reaching `report.html` and `ResolvedConfig`), and `--evidence
headers-only` stays hyphenated, because a CLI argument is typed into a shell where a space needs
quoting and where this lexer never runs. **One value, three surfaces, and the surface decides the
spelling.**

### D629

<sub>cited from SPEC.md · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

- **D629 — `random string 0` is legal and returns the empty string.** `M124-02` asked which of two
  behaviours was deliberate and the answer is *both*, for different reasons: the empty string **is**
  a string of length 0, so §4.1's promise is kept, while `random password 2` refuses because a
  password bound exists to make a value usable as a password. The asymmetry the row filed is not a
  defect; it is two generators promising two things. `RUNTIME_GAPS` carries it as
  `ruling: 'D629'` — the field that exists for an absence that is an answer, rather than a
  `filedRow` implying somebody still owes a fix.

### D630

<sub>cited from SPEC.md · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

- **D630 — a reversed `random date between` is refused where the ordering is decidable without a
  clock, and only there.** Two bounds measured from the same anchor are ordered at check time; `now`
  against `today` differs by however far into the day the run started and is left to the run. The
  bound-**type** test is the one exception to every other `static-if-literal` site's silence on
  interpolation: those inspect a literal's *content*, this one inspects its *kind*, and no
  interpolation turns a string into a date.

### D631

<sub>cited from SPEC.md, tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

- **D631 — the setting-value rule lives in the parser for the five numeric slots.** The range of a
  number is a fact about its shape and the production reading it already holds everything needed.

### D632

<sub>cited from SPEC.md · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

- **D632 — `M118-01` reuses `TF071` and is decided in the checker.** What a scheme reserves is a
  fact about the language's semantics, not about a token's shape. The row predicted a new code and
  was right against `TF054` and wrong against a code that did not exist when it was written.

### D633

<sub>cited from tflw-tests/tests/.checkonly/duplicate-table-column.tflw · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

- **D633 — a duplicate `with each` column is `TF072`, refused in the production that reads the
  header, and the duplicated name is kept.** New code because `TF027` means *a `{col}` the table
  does not declare* and here it declares it twice. Parser rather than checker for a reason `D631`
  does not supply: `InlineDataTable.columns` is `readonly string[]` with no per-column spans, so the
  checker could only point at the whole multi-line table. And **kept in the header**, because the
  header's width is what every data row is matched against — de-duplicating it answers one repeated
  word with a ragged-row complaint per row, and dropping the name discards the table outright. Both
  alternatives were built and measured before this one.

### D637

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

- **D637** — *a comma list closed by a bracket takes a trailing comma; one terminated by the end of
  the line does not.* The joint is what closes the list, not whether it is a literal.

### D638

<sub>cited from SPEC.md · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

- **D638** — *one time vocabulary across every construct that takes a duration, as the union.* An
  abbreviation must touch its number; a spelled-out word need not.

### D639

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

- **D639** — *a `body` is a JSON document — object or top-level array — at both `body` positions.*
  A top-level scalar is still refused: a document, not any value.

### D640

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +2 more · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

- **D640** — *a `wait until` step may set its own poll budget, spelled `timeout wait <duration>`, on
  both forms.* It is the only per-step override of `timeout wait` in the language, and it is
  deliberately **not** spelled as a bare `timeout`, because that word already means the per-request
  budget on the api form and the two are different quantities that may appear on one line. No other
  step has a poll budget, so no other step takes the clause.

### D641

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

- **D641** — *a subject may follow `wait until` exactly when re-reading it between two polls can
  produce a different answer.* A property, not a list, and it selects the four the runtime already
  re-observes on a retry loop: a UI locator, `page`, `request to "…"`, and any value subject with an
  `of request to "…"` clause. Everything else in subject position reads the response scope, which one
  `api` step writes and nothing between polls can change. `matches snapshot` is the matcher half of
  the same rule and its only member.

### D642

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

- **D642** — *a `session` may be scoped to named envs, spelled `for env <a>[, <b>...]`, and a session
  written without the clause belongs to every env.* The clause only ever narrows, which is what makes
  it additive. Under an env a session is not scoped to, the session does not exist: its body is not
  checked against that env's services, it joins no authorization probe set, and a `test … as <name>`
  there is `TF028` naming the envs it does live in. An env name the config does not declare is
  `TF074`. Read before `oauth2`/`privileged`, so `oauth2 privileged` stays the adjacent pair D310
  settled.

### D643

<sub>cited from tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

- **D643** — *the parser bounds its own recursion, and refuses past the bound with a diagnostic
  rather than a stack overflow.* `parseSource` is documented as never throwing for a syntax error and
  a file of 30 000 unary minuses broke that outright. Unary minus is the only production in this
  grammar that recurses per token, so one guard closes it; the limit is **256**, set two orders of
  magnitude below anything written by hand and an order below the measured cliff, because the stack
  that binds is the smallest the parser might run on and not the machine it was measured on. Its own
  code, `TF075`, because the `-` is legal exactly where it is written and `TF010` would put a false
  word in the only sentence the reader gets. This is the milestone's one code, spent under §6's rule
  on the only row whose message could not be told the truth with an existing one.

### D647

<sub>cited from tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

**Decisions taken:** `D647` — a `header … for <service>` is checked against the union of every service
the file declares rather than the active env, `TF076`, with the under-approximation named and
conditioned. `D648` — `D537` requires a registry entry for a *product* assertion; a scratch sweep is a
weaker grade of evidence, the eleven-milestone backlog (`M138`–`M147b`) is deliberately not
reconstructed, and the rule stands going forward.

### D659

<sub>cited from CONTRIBUTING.md, tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/journeys.mjs +2 more · lifted from `PLAN_M149_DOCS_CURRENT_STATE.md`</sub>

**D659 — a completeness gate beside the denylist: a shipped construct must be mentioned somewhere**

D657 is a denylist. A denylist catches the sentence that goes wrong; it has nothing to say about the
sentence that was never written — and that is the larger half of §1.1's class. The truth pass
demonstrated it: three shipped constructs (`probe ciphers`, `session … csrf from … send as header`
with its critical `sec/csrf-not-enforced`, and `seed spider`) appear **nowhere** on the site, all
three fully specified in `SPEC.md`. No phrase list could ever have found them, because an absent page
matches no grep.

### D669

<sub>cited from tflw-tests/scripts/lib/kill-detail.mjs, tflw-tests/scripts/verify-grader-reachability.mjs · lifted from `PLAN_M152_DECISION_PROVENANCE.md`</sub>

**`D669` — polish lands upstream, never in the output.** `DECISIONS.md` is generated and never
hand-edited. Where an extracted block does not stand alone out of context, the fix is written into
the private record and the generator re-run, so the published text and the design record say the same
thing. This is the user's explicit requirement and it is also what keeps `--check` meaningful.

### D673

<sub>cited from CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/verify-contributing.mjs +1 more · lifted from `PLAN_M152_DECISION_PROVENANCE.md`</sub>

**`D673` — the docs site gets a prohibition, not a declaration.** A reader of `/guide/load-testing`
is a tflw *user*, with no relationship to `M60`. Explaining the notation on a user-facing website
justifies an artifact that should not be there. The four prose citations are reworded to say the
thing without the number, and `verify-docs.mjs` gains the rule — one more property beside `D657`'s
roadmap denylist and `D659`'s completeness gate, not a new instrument. **Fence contents are
excluded**: `# emitted by tflw M137d — sec/error-detail-disclosure` is tflw's own output, reproduced
verbatim, and is not a citation at all.

### D675

<sub>cited from tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M152_DECISION_PROVENANCE.md`</sub>

**`D675` — only cited identifiers get an entry, enforced two ways.** Every citation in tracked prose
must have an entry, and every entry must have a citation. An index that grows past what is cited
becomes an unreviewed publication surface; one that lags becomes a dead pointer wearing a link. The
`--check` mode fails on either direction, which is the shape `gen-spec-tables.mjs` already runs since
`M147e-9`.

### D677

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M152_DECISION_PROVENANCE.md`</sub>

**`D677` — a new gate resolving every `SPEC.md#<anchor>` referenced from tracked files.** 23 exist,
one points into a heading this milestone edits, and nothing watches any of them because they are
absolute GitHub URLs. The gate parses `SPEC.md`'s headings, computes their slugs, and fails on a
fragment that resolves to nothing. It closes the hole `M149` left open rather than merely avoiding
it this once.

### D683

<sub>cited from CONTRIBUTING.md, tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M152_DECISION_PROVENANCE.md`</sub>

**`D683` — the check has two tiers, and the CI tier names what it cannot do**

`R3` requires the generator to run in CI. **It cannot.** The extraction source is 66 gitignored
files that do not exist on a CI runner, and `M152a` would ship a gate that is either absent or
lying. Two tiers instead, both in one `--check`:

| tier | needs the private records | what it proves |
| --- | --- | --- |
| **citation conformance** (`D675`) + **scrub** (`D676`) | no — both sides are tracked | no cited id lacks an entry, no entry lacks a citation, nothing in `§1.7`'s classes leaks |
| **extraction fidelity** | yes | every entry is byte-identical to the block it was lifted from |

### D686

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M152_DECISION_PROVENANCE.md`</sub>

**`D686` — the provenance line names files; the line numbers move to a report**

`D682` had the generator print the record and **line** each block was lifted from, and `renderEntry`
printed the citing sites the same way. Both were line numbers in a **tracked** file pointing into
files that mostly are not.

### D709

<sub>cited from CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/refresh-own-identifiers.mjs +3 more · lifted from `PLAN_M152_DECISION_PROVENANCE.md`</sub>

**`D709` — the sibling's citations do not resolve today, and the repair is the index's input set**

*Taken 2026-08-24, on `M152e`'s scoping measurement.* `§3`'s part reads "**739 citations across the
11 tracked `.md`** repointed", on the assumption that `M152b`'s repair transfers across the repo
boundary: give each tracked prose file a sentence naming `DECISIONS.md`, and its notation becomes
resolvable. Measured against the published index, **that sentence would be false for half of them.**

### D710

<sub>cited from CONTRIBUTING.md, tflw-tests/scripts/refresh-own-identifiers.mjs, tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M152_DECISION_PROVENANCE.md`</sub>

**`D710` — the sibling's citation set is pinned in this repository, not checked out by CI**

*Taken 2026-08-24, following `D709`.* The generator now needs a second repository's prose, and
`verify:decisions` runs in the `test` job, which checks out this repository only. Nothing in this
repository's CI has ever checked out the sibling.

### D711

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/lib/tflw-provenance.mjs +4 more · lifted from `PLAN_M152_DECISION_PROVENANCE.md`</sub>

**`D711` — both repositories number their milestones from 1, and 297 citations sit on the collision**

*Taken 2026-08-24, during `M152e`'s build, and it is the finding `D709` was hiding.* `D687`
established that this repository has at least nine numbered sequences and prohibited resolving a
citation by magnitude. The sibling adds a tenth, and it is the worst-behaved of them: **`testFlow-tests`
runs its own `M0`–`M53`**, and they are not this repository's.

### D716

<sub>cited from tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M153_PUBLISHED_METADATA.md`</sub>

**`D716` — the bare-decision rule becomes alphanumeric.** `/\bdecisions?\s+\d+/` →
`/\bdecisions?\s+[0-9A-Za-z]+\b/`, so `decision B` is seen. Measured need, not speculation: `decision
B` is the citation `M152c-01` calls out by name and the citation every existing matcher misses.
**Re-measure the markdown corpus before this lands** — the rule is shared with the existing prose
scan, and a word like `decision A` in ordinary prose is now a hit. If the markdown corpus produces
false positives, the alphanumeric form is scoped to the `package.json` corpus and that scoping is
written down rather than inferred.

### D722

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md, tflw-tests/apiV2/src/lifecycle/lifecycle.constants.ts +16 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D722` — the dogfood's job is defect yield, and coverage is the gate.**
A construct counts as covered when it is exercised in a way that *could fail* — a known-answer
plant, not a happy path. Presence is necessary and not sufficient. This is the bar under which
§2.2's fourteen constructs are gaps; under a presence-only bar they are all already green, and the
milestone would be a formality. Rejected alternatives: presence-only (recreates today's state
exactly), scenario-realism-first (leaves `spike`/`step`/`cleanup` uncovered because no realistic
flow demands them), and a spec-conformance fixture suite decoupled from the app (abandons
dogfooding, which `plan_v2.md` §4.2 deliberately protects).

### D723

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml +4 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D723` — ground truth is `tflw spec --json`, emitted by the binary under test.**
tflw grows one new subcommand emitting its own surface: statement keywords (from
`STATEMENT_KEYWORDS`), the `directive`/`key`/`probe` slots from `spec-data.ts`, matchers,
diagnostic codes, and each entry's `SPEC.md` status badge. The sibling's gate obtains it by running
**the vendored binary**, so the checklist and the program under test are the same artifact and
cannot disagree. Rejected: a hand-maintained list (`D659` — this repo's guards do not maintain
wordlists, and a stale one reports green forever, which is the exact failure being closed); reading
`SPEC.md` §4.6's generated table (step keywords only — no probes, matchers, directives or
diagnostics, so ~half the surface has no entry); the gate living in tflw and walking the sibling's
corpus (inverts CI's checkout direction and makes tflw red for a corpus it does not control,
which makes `D511`'s merge order harder rather than easier).

### D724

<sub>cited from SPEC.md, tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs +4 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D724` — the manifest is known-answer and repo-wide: `CONSTRUCTS.md`.**
Generalize `VULNS.md` past security. One row per shipped construct: the planted defect in
apiV2/webV2 it must catch, the test that catches it, the expected verdict. Graded by precision and
recall the way `M139` grades the security plants. `VULNS.md` is not merged into it — it stays the
specialist ledger for the `VULN_MODE` slice and `CONSTRUCTS.md` cites it rather than duplicating
it. The `no route without a row, no row without a route` discipline carries over verbatim.

### D725

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/apiV2/src/app.module.ts, tflw-tests/apiV2/src/lifecycle/lifecycle.controller.ts +5 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D725` — plants are always-present fixture modules; `vuln/` keeps its gate.**
New plants follow the `flaky-widget` / `retry-demo` / `contract-demo` / `safety-demo` /
`load-admin` precedent: named modules, unconditionally mounted, each owning the behaviour one
construct family must catch. `vuln/` keeps `VULN_MODE=1` because a live vulnerability is
categorically different from a deliberate 404 or a slow route, and `M137e` already pays the
two-stack cost for it alone. Rejected: a global `PLANT_MODE` (doubles every CI leg and forces the
five existing demo modules to move, breaking ~45 files' targets); data-only plants (most
zero-coverage constructs need *behaviour* the data layer cannot express); a request-scoped fault
injector (a bug in it is indistinguishable from a tflw defect — the instrument becomes the thing
you cannot trust).

### D726

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/regression.mjs +5 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D726` — workload shapes are graded against a server-observed arrival curve.**
`tflw-acceptance/perf/profile/concurrency-groundtruth-{instant,ramped}.mjs` already prove the
idiom: the *server* records arrivals and the run is graded against what landed. Generalize it into
apiV2's `load-admin`. A `spike` must actually spike; `run 500 iterations` must issue exactly 500.
**The generator is graded against physics, not against its own report** — the only formulation that
could catch tflw mis-pacing a shape it still reports green. Calibrated-latency percentile grading
is a *complement*, deferred to `M154e`'s stretch; threshold-breach plants alone grade the verdict
only, and a completely wrong shape still breaches a threshold.

### D727

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/tflw-acceptance/perf/README.md, tflw-tests/.github/workflows/ci.yml +4 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D727` — static gate in CI, perf on a scheduled box run.**
The coverage gate is static (parse the corpus, compare against `tflw spec --json`) so it costs
seconds and runs on every PR. Functional/UI/security plants join the existing four regression legs.
Arrival-curve grading runs box-only on a schedule. GitHub's shared runners cannot produce a
trustworthy arrival curve; the box can.

### D729

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/tests/.constructs/locator-near-miss.tflw +5 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D729` — UI plants prefer a real flow; a harness page is the fallback.**
Most of the uncovered browser surface has a believable home: an invoice PDF download on
`OrderConfirmationPage`, a native `confirm` on admin delete, an iframe payment widget at checkout,
drag-to-reorder in admin categories, a `track shipment` link opening a tab. Build them as product
features and plant the defect in the feature. Fall back to a `RenderFixturePage`-style harness only
where no honest flow exists (viewport matrices, deliberate visual-baseline drift). A construct
proven only on a purpose-built page is proven against the easiest possible case.

### D730

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/lib/constructs.mjs +2 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D730` — the ratchet: an uncovered list that may only shrink.**
The gate ships in `M154b` with an explicit uncovered list and **fails if the list grows**, or if a
listed construct silently disappears from `tflw spec --json`. Each later milestone deletes entries.
This buys the anti-regression property on day one — *a new tflw keyword can never again ship
uncovered* — which is the property that actually decayed, while coverage catches up over
milestones. Precedent: `verify-test-counts.mjs`'s `EXPECTED` is exactly this shape. The list is a
wordlist, but a monotonically shrinking one whose growth is a failure, which is not the thing
`D659` forbids.

### D731

<sub>cited from tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-coverage.mjs · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D731` — spec status gates the demand.**
`✅ shipped` constructs are demanded. `🔮 planned` constructs are **pending** — expected to have
zero coverage, and the gate goes red the day their badge flips. `🔧 mixed` sections are resolved
per-construct rather than per-section. `element` aliases are therefore not a gap today and become
one automatically when built, with nobody having to remember. `SPEC.md` currently carries 49 `✅`,
9 `🔧`, 8 `🔮`.

### D732

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/regression.mjs · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D732` — walking skeleton first, then scale by tier.**
`M154a` + `M154b` prove manifest → plant → test → precision/recall end to end on **exactly three
constructs** (one API, one UI, one workload) before any tier is scaled. Aimed squarely at this
project's documented cost-model error class (`D514`, `D543`, `M142` §11, `M143` §10, `M152` §10.1,
`M153` §10.1 — **six consecutive milestones**, always *the parts not yet scoped are construction*).
The expensive unknowns — arrival-curve grading, plant-manifest discipline, gate ergonomics — get
met at n=3 where being wrong is cheap, and every later estimate is anchored on a measured slice.

### D733

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/tflw-acceptance/perf/README.md, tflw-tests/scripts/perf-conformance.mjs +2 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D733` — the scheduled perf run is a registered box tenant.**
A systemd timer on the shared build box under a new `tflw:perf` lease class, **registered with the
dashboard's `M20` tenant registry** so `statsctl check` and `statsctl conflict --for` can see it
and a forge render is never surprised by it. `~/Documents/CLAUDE.md` is explicit that the mutex's
value is entirely in every heavy job calling it and that *a new tenant belongs on the list*.
Rejected: a GitHub Actions **self-hosted runner** on the box — both repos are public, and a
self-hosted runner on a public repository lets a fork pull request execute arbitrary code on the
machine the forges render on. That is not a trade-off, it is a defect. Also rejected: a Mac-side
`launchd` job, which fires only while the laptop is awake and on the LAN, so *scheduled* would
quietly mean *scheduled when the laptop happens to be open*.

### D734

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs +1 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D734` — a plant that fails because tflw is broken must be distinguishable from a plant that is
wrong.**
The point of defect yield is that plants *will* catch real tflw defects. When one does, the finding
is filed as a row in tflw's ledger and the plant is marked `blocked-on:<row>` in `CONSTRUCTS.md` —
counted as *covered but currently failing for a known reason*, never quietly deleted or moved to
the ratchet. A plant that turns red with no row is a plant that is wrong. Without this the
milestone's own successes look identical to its bugs.

### D736

<sub>cited from SPEC.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-coverage.mjs · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D736` — the manifest lists what the parser dispatches, and nothing else.**
A `🔮 planned` construct is **absent** from `tflw spec --json`, not listed with a `planned` status.
This is the operational form of `D731`, and it came out the opposite way to how `D731` reads. Two
reasons, the second being the one that decided it. First, every table feeding the manifest is
already held two-way to the parser — `STEP_KEYWORDS`/`D277`, `CONFIG_KEYWORDS`/`D444`, and now
`LOCATORS` — so *what the parser accepts* is the only set that can be derived rather than
remembered. Second, a `planned` list would be a hand-maintained wordlist of things that **do not
exist**, which is `D659`'s prohibition exactly, and it buys nothing: a construct that gets built
simply *appears* in the manifest, and `D724`'s `no construct without a row` rule turns the sibling
repo's gate red the same day, with nobody having to flip a badge. `MATCHERS` is the one table
carrying its own `status` field (`M97b`) and is emitted verbatim, so a `planned` matcher would say
so rather than quietly claim to work. The worked case is `element` (SPEC §9.3): absent from the
parser, absent from `LOCATORS`, absent from the manifest, and asserted absent by a test that will
fail the day it ships.

### D737

<sub>cited from tflw-tests/scripts/lib/tflw-bin.mjs, tflw-tests/scripts/lib/tflw-provenance.mjs, tflw-tests/scripts/refresh-tflw.mjs +2 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D737` — the build stamp is never invented.**
`commit` is a short sha or `null`; there is no third answer. Outside a git checkout — a published
tarball, a vendored tree, the Fedora offload's rsynced copy, a Docker context without `.git` — the
bundler learns nothing and the stamp says nothing, because a fabricated sha is strictly worse than
an absent one: it would be *believed*, which is the failure `M153b-01` already cost a PR body once.
`dirty` follows it and is three-valued for the same reason — `null` when there is no commit for it
to be relative to, since `false` there is a claim that the working tree was clean when in fact
nobody looked. That distinction was written as a two-valued `false` first and caught within the
hour by the `e2e` suite running on the box, whose tree genuinely has no `.git`. `source: 'dev'`
marks the unbundled `npm run dev` path, so a consumer can refuse a build with no provenance instead
of grading one.

### D738

<sub>cited from SPEC.md · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D738` — `--json`, not `--format json`.**
`tflw run --format ndjson` and `tflw check --format json` name a member of an open set of
renderings, and each owes a `--format text` counterpart it already has. `spec` has exactly one
machine form and one human one, so the flag is the boolean it looks like. `--format json` is
deliberately **not** accepted as a second spelling: two ways to say one thing is the drift this
repository keeps paying for elsewhere, and the cost of a reader typing the wrong one is a usage
error naming the right one.

### D739

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs +4 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D739` — "uncovered" on the ratchet means *unrostered*, not *unexercised*.**
`M154b`'s ratchet ships with 163 of the 166 constructs on it, and `step:api` is one of them — with
1139 occurrences behind it, `step:expect` with 1692, `step:capture` with 523. Read as "constructs
this suite never exercises" that list is false of a good third of itself, and a list nobody believes
is a list nobody defends. So the entry means exactly one thing: *no row in `CONSTRUCTS.md` states
its known answer.* For the well-covered constructs of §2.4 that will usually be a cheap row, because
the evidence exists and only the claim is missing; for the seven at zero it is a plant that does not
exist yet. Both are unrostered, they cost very different amounts, and the gate deliberately does not
pretend to know which is which — that is what `M154c`–`M154f` are for. The alternative considered
and rejected was two lists, `unrostered` and `unexercised`, which would have required someone to
classify all 163 up front and would have made the *cheap* half of the gate depend on the *expensive*
half being right.

### D740

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-coverage.mjs · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D740` — the ratchet's ceiling is a second, pinned integer.**
`D730` says the uncovered list may only shrink. The list is tracked, so growing it is a visible
diff — but that is social, and this pair of repositories has a documented history of properties that
held only because nobody got round to breaking them (`M141`/`D538`, `M149f-01`, `M115-03`).
`RATCHET_CEILING` is a pinned number the list's length must not exceed, on
`scripts/verify-test-counts.mjs`'s `EXPECTED` model — the precedent `D730` itself names. Adding an
entry therefore takes two edits in two places, the second being a number going *up* in a file whose
entire purpose is that it goes down. Lowering it is the ordinary business of every later milestone
and needs no ceremony.

### D741

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/lib/constructs.mjs +3 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D741` — the coverage gate refuses a stale build; `check-acceptance` only annotates one.**
Both scripts grade the vendored tflw and `M153b-01` is about both, but the same staleness does two
different things to them. `check-acceptance.mjs` answers *does this corpus parse against the
released build* — against a stale one that is an **old** answer about a real program, and its own
docblock argues at length that grading the released build is the correct question there. So it
prints its provenance up front and, when it reports failures on a build that is not current, a
banner after them. `verify-construct-coverage.mjs` cannot do the same, because its ground truth
**is** the manifest that build emits: a vendored copy packed before a new keyword shipped emits a
manifest without it, the ratchet matches, and the gate goes green on precisely the day it was built
to go red. That is not an old answer, it is a confident wrong one, so provenance is a precondition
and a build outside `current`/`dirty`/`unknowable` exits 2 before anything is compared.
`unknowable` is in that set deliberately and is not a synonym for `current`: it is the ordinary
state on the remote build host, whose rsynced trees carry no `.git`, and treating it as a failure
would make the offload path unusable while treating it as a pass would make the check decorative. It
is its own state and it is printed.
---

### D742

<sub>cited from SPEC.md, tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D742` — the manifest has a seventh family, and `M154a` missing it was structural.**
`tflw spec --json` shipped six families; the parser also dispatches seven **declarations** (`test`,
`crawl`, `action`, `import`, `use`, `before`, `after`) and five `test`-header clauses (`tags`,
`with each`, `as`, `retry`, `parallel`/`sequential`), and none of them were constructs. That is not
a cosmetic omission: `D723` makes the manifest the ground truth and `D724` says *no construct
without a row*, so together they made a whole dialect **unrosterable** — the coverage gate could
not have gone red for it on any day, in any state. Found by scoping `M154c`, whose own list names
`retry` and `after` hooks. The argument for fixing it is the one `M154a` already recorded for
*adding* generators: a construct `M154c` plants "cannot be demanded by a gate that cannot see it".
Measured at the time: `after file` used **once** in the corpus, a bare `after` **twice**, `retry`
**five times**.

### D743

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D743` — a pure value transform is graded against a literal, with no target at all.**
A deliberate departure from `D725`, which says plants are always-present fixture modules. `base64`,
`hex` and `url` consume a value and return a value (`SPEC` §7.6); routing one through an apiV2 echo
endpoint would prove the HTTP client works and nothing whatever about the transform, while adding a
module, a route and a serialization layer between the claim and the thing claimed. So `C8`–`C10`
have `target: none` and assert against hand-written literals.

### D744

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/lib/perf-ladder.mjs, tflw-tests/scripts/perf-conformance.mjs · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D744` — the ladder's shared fixture values stay literal, and a gate proves they match the
constant.** `B6-15` asks to "single-source the fixture id", and the obvious reading is an import.
Refused, on a measurement ground rather than a convenience one: `dogfood-post-uncontended` is the
rung that isolates *POST with a static body and zero capture or interpolation overhead*, so
resolving the id at run time would change what that rung measures — and it would change it by a
**different amount in each of the three runners**, which is exactly the comparison the ladder
exists to make. A lookup on the tflw side, `open()` on the k6 side and a `processor.cjs` hook on the
Artillery side are three different costs; Artillery's YAML cannot import at all, so one of the three
needed a different mechanism regardless. Single-sourcing here therefore means *one source of truth
plus a gate proving the copies match it* — `D489`'s shape ("the file is the source and the markdown
is checked against it") applied to a value instead of a document.

### D745

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/lib/mutation-covers.mjs +6 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D745` — the workload-shape plants are graded against a standalone counter, not against apiV2.
This inverts `D726`'s placement in order to keep `D726`'s principle.**
`D726` says *generalize it into apiV2's `load-admin`*, on the principle that **the generator is
graded against physics, not against its own report**. The principle is kept in full; the placement
cannot be, because of what the target does to the measurement:

- In tflw's **closed** model (`N users`), a VU issues its next request when its previous one
  returns, so arrival rate is a function of *target latency*. Grade `ramp to 60 users over 20s`
  against apiV2 and the curve measured is Postgres's row-lock queue — the instrument reads the
  target and reports it as the generator.
- In the **open** model (`N rps`) the requirement arrives from the other side: the generator paces
  on its own clock, so the target must never be the constraint. A target that saturates makes a
  correct generator look broken.

### D746

<sub>cited from tflw-tests/tflw-acceptance/perf/README.md, tflw-tests/tflw-acceptance/perf/founding-runs/README.md, tflw-tests/scripts/perf-conformance.mjs · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D746` — the scheduled run leases as `tflw:load:conformance`, class `tflw:load`. `D733`'s new
`tflw:perf` class would have been a silent downgrade.**
`D733` says *"a new `tflw:perf` lease class"*. Measured against the dashboard's real table before
writing anything:

```
classify('tflw:perf')             -> load-run    requires=()          <-- the trap
classify('tflw:load')             -> tflw:load   requires=('quiet',)
classify('tflw:load:conformance') -> tflw:load   requires=('quiet',)
```

### D747

<sub>cited from tflw-tests/tflw-acceptance/perf/README.md, tflw-tests/tflw-acceptance/perf/founding-runs/README.md, tflw-tests/ops/systemd/tflw-perf.service +1 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D747` — the run acquires through `boxlock.sh acquire`, never through plain `flock`.**
The dashboard decides who holds the box by walking /proc for processes running `boxlock.sh acquire`
and matching the holder file's pid against that walk (`collect/lock.py`). A job that takes the same
flock directly and writes the same holder file itself is reported as
`stale_holder: claim_without_process` with `holder: null` — a live, correctly-labelled holder
advertised as debris — and `statsctl check` then tells a forge render *"an unnamed job has held the
box"*, the least actionable answer it can give. Observed live 2026-08-25 against boxMoeLab's
`moebench.sh`, which re-implements the protocol that way; recorded as dashboard finding 196 and
deliberately **not fixed there**, because the two candidate fixes are not equivalent and choosing
between them needs the box quiet and that script's owner in the room. What this milestone owes is
that the tenant *it* adds does not have the problem. `~/Documents/CLAUDE.md` already says the mutex's
value is entirely in every heavy job calling it; this sharpens it to **calling it is not enough, the
call has to go through `boxlock.sh`** — two jobs can both participate correctly by the mutex's own
semantics and only one of them be visible to the instrument that reports on it.

### D748

<sub>cited from tflw-tests/tflw-acceptance/perf/README.md, tflw-tests/ops/systemd/tflw-perf.service, tflw-tests/scripts/perf-conformance.mjs · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D748` — the scheduled run measures `origin/main` in its own checkout.**
`~/tflw-exec/testFlow-tests` is the rsync target `scripts/exec.mjs` maintains from the Mac. A
scheduled gate pointed at it grades whatever a Mac session last pushed there — arbitrarily stale,
possibly mid-rsync, attributable to no commit. The unit keeps its own checkout, fetches `origin/main`
into it, and the artifact records the sha. That is also the shape `M154f`'s functional leg needs,
with a second checkout of tflw.

### D749

<sub>cited from tflw-tests/tflw-acceptance/perf/README.md, tflw-tests/scripts/perf-conformance.mjs, tflw-tests/scripts/verify-perf-parity.mjs · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D749` — the runners are compared on matched populations, and every extractor fails loudly rather
than defaulting.**
tflw's `threshold … duration` reads *only the iterations that succeeded* (`SPEC` §12, `M89a`); k6's
bare `http_req_duration` reads every request. The sibling's `tflw-acceptance/README.md` §M89 records
that this exact mismatch made `M49`'s published 3.54% p95 gap a comparison of two different
populations for months, and that it held only *"because this scenario runs at a near-zero error
rate, where the populations coincide; that was luck, not design."* So the comparison reads
`http_req_duration{name:<k6Tag>,expected_response:true}`, and `k6Tag` is **declared per rung and
proved to exist** by `verify-perf-parity.mjs` — it is never the rung's own name (`checkout-burst`
measures `checkout`), so an extractor that guessed would have been wrong on all seven. Every reader
throws when its key is absent instead of yielding `undefined`, because a comparison gate whose inputs
quietly became `null` reports "no regression" forever, which is `M141`'s vacuity with extra steps.

### D750

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/tflw-acceptance/perf/README.md, tflw-tests/.github/workflows/ci.yml +11 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D750` — the regression gate compares tflw against its co-runners in the same run, not against
last month's absolute numbers — and two of its rules need no calibration.**
Absolute throughput on the shared build box moves with thermal state, whatever else holds the lease, the
2.4 GHz link and the kernel. A gate on absolutes is either a flake generator or, once widened enough
to stop flaking, vacuous. The ladder already exists to answer a *comparative* question, and a ratio
between two runners measured in the same window cancels most of that variance; the absolutes ride
along in the artifact as history rather than as the gate.

### D751

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-check-diagnostics.mjs +3 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D751` — a construct whose known answer is already enforced by a dedicated gate is rostered by
*reference* to that gate, not by a hand-written row restating it.**
Taken 2026-08-25 while amending acceptance clause 5, and spent by `M154g`. The diagnostic family is
66 of the manifest's 178 and `scripts/verify-check-diagnostics.mjs` already grades every one of
them — against the assigned-code list read out of the **installed bundle's own §17 manifest**, so
the completeness claim is enforced by the binary under test rather than by a list somebody
maintains. Sixty-six hand-written rows would restate that as sixty-six claims *nothing* enforces,
and the roster would get longer while the evidence got weaker.

### D752

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/lib/graders.mjs +4 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D752` — a roster row that cites another gate is checked against that gate, in both directions, on
what the run actually did.**
`M154f` rosters five security constructs by pointing `CONSTRUCTS.md` at
`verify-security-acceptance.mjs` instead of writing five new plants, because that script's `LEDGER`,
`DECLINES` and `APPLICABILITY_PROBES` tables already state their known answers — and state them more
exactly than a plant row can. A `LEDGER` row names the rules that must fire **and** the rules that
are in play at that floor and must stay silent, which is a claim about a rule that produced nothing;
no plant row in this ledger has ever managed to say that. Writing the plants anyway would have
produced a second, weaker copy of an assertion that already runs on every sweep.

### D754

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/tflw-acceptance/perf/README.md, tflw-tests/scripts/perf-conformance.mjs +1 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D754` — the schedule is disarmed; the gate is manual on demand until publish.**
`systemctl --user disable --now tflw-perf.timer` (2026-08-26). Timer and service both `disabled` and
`inactive`, no tflw entry in `list-timers`, lock free. **The units, the two checkouts and the
`tflwperf` tenant registry row stay installed and inert** — the deployment work was not wasted and
the eventual shape amends it rather than rebuilding it. Runs happen by asking, which is what has
actually been happening: today's ladder PASS was a manual invocation, not the timer's. `D733` is
**not reversed** — a scheduled run as a registered box tenant is still the right end state, and
`D747`'s lease ownership and `D748`'s reset-to-`origin/main` discipline are both vindicated and
retained. What is reversed is the claim that it can be scheduled *now*, on *this* box, against a
*clock*.

### D755

<sub>cited from tflw-tests/tflw-acceptance/perf/README.md · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D755` — the approval-gated daytime trigger is scoped and rejected before any code.**
The replacement considered was: auto-trigger during the day, notify through the dashboard, run only
on explicit approval, show the kill list at approval time, offer delay 1h/2h. It was taken far
enough to price and then stopped, and the reasons are recorded so it is not re-proposed from
scratch. (1) **Selectivity, not notification, is the hard part** — the run needs a quiet box
(`tflw:load` declares `requires: quiet`, kept as-is by decision), and a quiet box during working
hours is one nobody is using, so the prompt would mostly be *"may I kill what you are doing, in
order to measure something?"*. An approval prompt that is usually declined stops being read.
(2) **The kill list is the eviction clause wearing consent** — `M20`'s registry decided conflicts
are **refused, not auto-evicted**, and the neighbour is often a parallel session's forge render or a
17 GiB MoE server mid-task. (3) It is a lot of machinery whose own trigger is unattended code, so
the consent problem is relocated rather than solved.

### D756

<sub>cited from tflw-tests/tflw-acceptance/perf/README.md · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D756` — the box's dashboard project is not reopened; `D-CO-15` stands unamended.**
The dashboard was briefly taken back into scope to carry the notification, and then taken back out.
Its freeze names exactly one reopening trigger — *"the box surprised you in a way the instrument
could not explain"* — and that is not what happened: the instrument explains this fine, nobody had
asked it. A fourth reopening on *"a capability that would be useful"* is the precedent that
dissolves the rule, and `tflwperfctl.sh`'s own header already names the endpoint — *"a mutating verb
that kicked off a 20-minute load run because someone clicked a button in a dashboard would be the
worst possible reading of `D20`"*. That sentence stays true only while no such button exists.
`PLAN_M14_WAKE.md`'s W3 (RTC scheduled wake) was re-read and stays won't-do under `D-CO-9`: it
cannot wake the box from the power-off state observed on 26 Aug, and *"a box that wakes at 08:00 to
a sleeping Mac has woken to nobody"*.

### D757

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/tflw-acceptance/perf/README.md · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D757` — `M124-03` is re-deferred against publish, and the closure is retracted rather than
edited away.**
Status `✅ closed` → `⏸ deferred against a condition`, ledger `354 closed / 14 deferred` →
`353 closed / 15 deferred`, total unchanged at 387, `verify:ledger` green. The retracted text is
kept in the cell under *"Superseded, kept for the record"* because the wrong sentence is the
instructive one. **The new condition is publish**: the two shapes this row has named since `M85` —
a scheduled sibling run that catches it late, or a `BREAKING:` convention that catches only what
someone labelled — are still both bad, and nothing since has told us which. Once there is a
published artifact for a sibling to break against, the choice is informed rather than guessed.

### D758

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/tflw-acceptance/perf/README.md, tflw-tests/scripts/perf-conformance.mjs +2 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D758` — the measured perf gate is a phase of the regression sweep, and the sweep is where it
lives now.** `scripts/regression.mjs` gains `perf-ladder`, running
`node scripts/perf-conformance.mjs --profile sweep --in-sweep`. `D733` is still not reversed: a
registered box tenant remains the right end state and the units, both `~/tflw-perf/` checkouts and
the `tflwperf` registry row stay installed and inert. What changed is that the gate no longer waits
for that end state to arrive before it guards anything.

### D759

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/tflw-acceptance/perf/README.md, tflw-tests/scripts/perf-conformance.mjs · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D759` — inside the sweep the lease is inherited, verified, and neither re-taken nor waived.**
This is the finding that made the whole shape work, and it was not visible from the design.
`scripts/exec.mjs` already holds the whole-box lock as `tflw:<label>` for the entire sweep, by the
same mechanism this file uses (`D747`): an open stdin that dies with the driver. `boxlock.sh` is a
whole-box mutex and is **not reentrant**, so a phase calling `acquire` inside that would have waited
out its own parent and failed `EX_TEMPFAIL` after the timeout. Worth being precise about: that
deadlock is the *correct* behaviour of a correct mutex. There was nothing to fix in the lock, only
something to stop asking of it.

### D760

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/tflw-acceptance/perf/README.md, tflw-tests/scripts/perf-conformance.mjs · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D760` — the sweep phase runs a new `sweep` profile (`ladder` + `functional`), not `full`.** The
omission is `curve`. `full` is right for a run whose entire purpose is the measurement; as a *phase*
the arithmetic differs. The sweep already costs 30 phases each paying a Docker restart, and `curve`
is the breaking-point search: the longest leg, the most sensitive to a neighbour, and the one whose
answer moves least between two commits on a branch. `ladder` is the leg that catches a regression
(7 rungs, ratio bands, ~4 min measured) and `functional` is 55 s. Those two are a cost a developer
keeps paying; adding the breaking-point search is one they start skipping, and **a gate that gets
skipped is worth less than a smaller gate that does not.** `--profile full` is exactly as available
as it was.

### D761

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md, tflw-tests/tflw-acceptance/perf/README.md +1 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D761` — the phase is `localOnly` by declaration, and "not this machine" is a third verdict.**
`perf-ladder` carries `localOnly: true` in a field `regression.mjs`'s partition guard reads: an
ungrouped phase still fails the build, and a `localOnly` phase found *inside* a `PHASE_GROUPS` entry
now fails it too, because that would put a four-minute box measurement onto a GitHub runner where it
can only fail in a way that reads as a perf regression. Off the box `perf-conformance` exits **3**,
which the sweep renders `⊘ skipped (skipped — not the box)`, counts separately, and never totals as
a pass. Two separate refusals to be silent, both of them this pair of repositories' oldest failure
shape.

### D763

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-check-diagnostics.mjs +1 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D763` — a roster row may state a *rule* instead of a list, and the anti-regression duty moves to
the gate it cites.**
Taken 2026-08-27, spending `D751` on the diagnostic family. `D751` settled that a construct already
enforced by a dedicated gate is rostered by citing that gate; it did not settle how **sixty-six of
them at once** are rostered, and the obvious answer is the wrong one. A `coveredBy: [...]` list of
sixty-six ids would be a hand-maintained wordlist inside the very gate whose header refuses hand-
maintained wordlists (`D659`), and it would go stale in the one direction nobody checks — silently
reading as evidence. So `REFERENCE_ROSTERS` names a **family and a grader**, and
`verify-construct-coverage.mjs` expands it against `tflw spec --json` on the day it runs. The ids
exist in exactly one place, which is tflw.

### D764

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/lib/constructs.mjs +6 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D764` — a ratchet condition is audited against the decision it cites, never read as provenance.**
Taken 2026-08-28 while judging acceptance clause 5. `D739` settled what a `RATCHET` entry *asserts*
— no known-answer row, never *never exercised* — and nothing settled what its stated **condition**
has to be. It has to name a requirement, and any decision it cites has to actually state that
requirement. Three entries here read *"a Tier 3 assertion costs an order of magnitude more requests
than a Tier 2 one (`D380`) and the cost was judged too high for every-PR"*, and `D380` decides
something else entirely: that the ~45 real test files are Tier 3's **negative corpus and its volume
measurement**, which is `sweep-input-volume.mjs` and its 240 observed requests. A different script,
a different corpus, a different question.

### D765

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/lib/graders.mjs +2 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D765` — the Tier 3 grader becomes a `regression.mjs` phase, and the cost claim is retracted as
measured rather than argued.**
Taken 2026-08-28, built the same day. `verify-input-acceptance.mjs` states its known answers in
full, asserts them, exits non-zero, and ran in **no automated pass at all** — which is `M137e-01`
for the third time, and `D493` already settled that remedy in `M139-5` for the Tier 1/2 grader
sitting one phase above it. So this needs no new mechanism: `input-acceptance`, `VULN_MODE=1`, group
`core`, an ordinary gated phase.

### D766

<sub>cited from tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/refresh-own-identifiers.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D766` — `matcher:was-made` rosters against a browser plant, and its condition was an address
rather than a requirement.**
Taken 2026-08-28. The entry read *"a browser-network assertion and does not belong in an API fixture
— it rosters with the UI work, not here"*. "The UI work" is `M154d`, which **closed**, so the
sentence pointed at a milestone that no longer exists. It is a sharper case than the
`declaration:concurrency` one step 4b found: that condition named the right requirement at the wrong
address, and this one named no requirement at all.

### D767

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml +14 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`D767` — a count in prose is a copy with no guard, so `D504` deletes the number as well as the
list.**
Taken 2026-08-28, from a defect found by touching the sentence rather than by looking for it.
`D504` keeps the sweep's phase *list* out of `CONTRIBUTING.md` because a copy of it in prose would
be a copy with no guard, and `PHASE_GROUPS` is already held to `PHASES` by a partition guard. It
left the **count** in, and the count said `30` while `PHASES` held `38` — eight phases arriving
across six milestones with nothing anywhere able to notice. Seven occurrences across four files.

### D768

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/CONSTRUCTS.md +4 more · lifted from `PLAN_M155_TIMEOUT_TRANSPORT.md`</sub>

**D768 — `timeout api`/`timeout browser` narrow `timeout step`; the broad key stays the fallback**

One rule: *an HTTP request uses `timeout api` if set, otherwise `timeout step`; a browser step uses
`timeout browser` if set, otherwise `timeout step`.*

### D769

<sub>cited from CHANGELOG.md · lifted from `PLAN_M155_TIMEOUT_TRANSPORT.md`</sub>

**D769 — the resolved shape has no `step` field**

`ResolvedTimeouts` resolves to `{ api, browser, expect, wait }`. `timeout step` exists in the
**grammar** as the fallback input and does not survive **resolution**.

### D770

<sub>cited from CHANGELOG.md · lifted from `PLAN_M155_TIMEOUT_TRANSPORT.md`</sub>

**D770 — the `0s` floor is a property of the target family, not a list of names**

**Budget targets** — `step`, `api`, `browser` — refuse `0` (`TF071`): the value is handed to an
operation as `setTimeout(abort, 0)` and every such operation fails identically before doing
anything. **Poll targets** — `expect`, `wait` — accept `0` and it means *"evaluate once, don't
poll"*, because both loops read before testing their deadline.

### D771

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M155_TIMEOUT_TRANSPORT.md`</sub>

**D771 — `timeout wait` keeps one number, with the reason recorded and a condition for revisiting**

A poll budget is the **condition's** patience, not the transport's speed: two seconds of patience
for a job to finish means the same thing whether the thing polled is an endpoint or a button. And
the case where the two genuinely differ is **already writable** — `timeout wait <dur>` on the step
itself, on both forms, since `D640`.

### D772

<sub>cited from CHANGELOG.md · lifted from `PLAN_M155_TIMEOUT_TRANSPORT.md`</sub>

**D772 — the two-tier merge stays per key, and the one surprising case is documented, not ruled out**

`defaults: timeout api 10s` + `env staging: timeout step 20s` resolves to **api 10s, browser 20s**.
That is same-key-wins applied per key, identical to how `header`, `workers` and every other config
key already behave, and it needs no new rule. It gets **one sentence in SPEC** because a reader may
reasonably expect the env's broader key to reset the narrower inherited one, and it does not.

### D773

<sub>cited from SPEC.md · lifted from `PLAN_M155_TIMEOUT_TRANSPORT.md`</sub>

**D773 — the spelling is `browser`, not `ui`**

Three reasons, in order of weight: it is the word `spec-data.ts:317` uses, so the row closes
*literally*; it matches the existing vocabulary of `--browser chromium|firefox|webkit`; and the
language does not carry aliases for a closed keyword set (`D623` — *a directive whose value comes
from a closed set the language defines is a bare keyword*, one spelling). `ui` appears nowhere in
the config dialect and is not introduced here.

### D774

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-check-diagnostics.mjs +3 more · lifted from `PLAN_M156_REQUIRE_ENV.md`</sub>

**`D774` — the disposition is reversed: the code changes, and the sentence changes because the code did**

`M154g-11` was filed as *"correct the manifest to match the code"*, and `C95`'s known answer
records that as settled: *"So the repair is the sentence, never the gate."* **That is overturned
here**, and the plan says so rather than quietly diverging.

### D775

<sub>cited from tflw-tests/scripts/verify-check-diagnostics.mjs, tflw-tests/tests/.checkonly/undeclared-env-ref.tflw · lifted from `PLAN_M156_REQUIRE_ENV.md`</sub>

**`D775` — `D147`'s prediction/observation test decides the severity, and it splits the row**

`SPEC:3690` states the existing rule, on `TF051` vs `TF043`: *"a path a step opens may be created
by an earlier step, so `TF043`'s run tier is a prediction; a base URL cannot appear after the
config is resolved, so this is an observation."* Applied here:

| question | prediction or observation | verdict |
|---|---|---|
| is `MY_TOKEN` **set** right now? | **prediction** — a secretless lint job and a run with secrets are different invocations by design; the environment is the one input guaranteed to differ | may not be an error at check time; see `D779` |
| is `env(MY_TOKEN)` **declared** in `require env`? | **observation** — the reference is in the source, the declaration is in the config, neither can change between check and run | **error** — `TF077` |
| does a string literal contain `{env(...)}`? | **observation** — the bytes are in the source | warning — `TF078`, see `D778` |

### D776

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs +1 more · lifted from `PLAN_M156_REQUIRE_ENV.md`</sub>

**`D776` — `require env` stays a precondition on the environment; `TF077` is the converse rule, not a redefinition**

`C95` pins the doctrine and it is correct: a declared variable is required whether or not anything
reads it. **Declared-but-unreferenced stays silent, permanently** — no `TF0xx`, no warning, no
"unused declaration" lint. A secret needed by a session another file establishes, or one that only
has to exist for the redactor to pre-register it (`SPEC:431`), is an ordinary shape.

### D777

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs · lifted from `PLAN_M156_REQUIRE_ENV.md`</sub>

**`D777` — `P#75` forbids touching a live API, not touching the filesystem**

The filing cited `P#75` as the reason a check-time gate is impossible. The principle does not say
what that reading needs it to say, and the codebase already settled this twice:

- `tflw check` calls `buildEnviron`, which **reads `.env` off disk** (§2.2) — file I/O, in the
  shared path, today.
- `SPEC:3682` (`TF043`) says it outright: the row *"concluded the checker 'could not' do it because
  it does no I/O, which mistook a `@tflw/lang` package invariant for a `tflw check` command one —
  the CLI has read imported files at check time since M87."*

### D778

<sub>cited from tflw-tests/scripts/verify-check-diagnostics.mjs, tflw-tests/tests/.checkonly/config-directives/require.config · lifted from `PLAN_M156_REQUIRE_ENV.md`</sub>

**`D778` — `TF078`: `"{env(NAME)}"` in a string literal is reported, at warning severity**

Folded in rather than filed, for one reason: `TF077` alone would ship and **still not catch the
config in the sibling's own `require env` plant**, because a braced `env()` is not a reference —
it is text. A rule that misses the commonest spelling of the mistake it exists to catch is `D722`
wearing a diagnostic code.

### D779

<sub>cited from SPEC.md, tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs +3 more · lifted from `PLAN_M156_REQUIRE_ENV.md`</sub>

**`D779` — `tflw check` reports unset required variables as an advisory note, with no flag**

Three routes were costed for saying something about *values* at check time. Two were rejected and
the third — which scoping missed — is what ships:

| route | verdict |
|---|---|
| `check` **errors** when a required var is unset | **no.** Breaks `SPEC:3237`'s published promise and fails `D775`'s test: whether a variable is set is a prediction, and a prediction must not make a valid suite unlintable |
| `check` emits a **`severity: 'warning'` diagnostic** per unset var | **no.** Ten carets on a ten-variable config, on every run of the job it was built for. A warning that always fires in its own primary use case is one people silence, and then it is `D722` |
| `check` prints **one advisory line** in its summary | **yes** |

### D780

<sub>cited from SPEC.md, tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M156_REQUIRE_ENV.md`</sub>

**`D780` — the manifest summary is rewritten to name which command does what**

`spec-data.ts:313` becomes:

### D781

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/CONSTRUCTS.md +2 more · lifted from `PLAN_M157_TEARDOWN.md`</sub>

**D781 — teardown runs by default under load; the `cleanup` gate is deleted**

`after` hooks run after **every** iteration, passing or failing, exactly as `before` hooks already
do. The `cleanup` keyword is removed from the language.

### D782

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/CONSTRUCTS.md +4 more · lifted from `PLAN_M157_TEARDOWN.md`</sub>

**D782 — hook time leaves `durationMs`; this is the defect `D26` actually found**

`iterStart`/`iterEnd` narrow to `scenario.body` only. Hook steps stop contributing time to
`durationMs`, and therefore to `successHistogram` and every `threshold pNN duration` clause.

### D783

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/CONSTRUCTS.md +2 more · lifted from `PLAN_M157_TEARDOWN.md`</sub>

**D783 — `teardown` is a three-valued level, and every value answers the same question**

```
teardown always      # default — after every iteration
teardown on success  # only after iterations that passed
teardown never       # after none of them
```

A `CONFIG_KEYS` entry (`parser.ts:537`) with a `--teardown LEVEL` flag overriding it for one run,
which is `evidence`'s shape verbatim — a config key plus a run-only flag override (`SPEC:3236`),
serving the same forensic purpose. A level rather than a boolean for `evidence`'s reason;
`insecure <bool>` is the only closed-set directive shaped otherwise.

### D784

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M157_TEARDOWN.md`</sub>

**D784 — workload-only, matching what `cleanup` gated**

`teardown` governs `after` hooks under `run … iterations` and nothing else. Functional `after` hooks
run unconditionally, as they do today (`:2754`).

### D785

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M157_TEARDOWN.md`</sub>

**D785 — any level other than `always` announces itself on every run**

Unconditional, on the existing advisory channel (`cli.ts:2382`'s reuse-hint block, `ℹ demo:`,
`ℹ authz coverage:` — *"advisory only, never affects the exit code"*):

```
ℹ teardown: disabled (`teardown never`) — 8000 iterations left their data in place
ℹ teardown: on success — 400 of 8000 iterations failed and left their data in place
```

### D786

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M157_TEARDOWN.md`</sub>

**D786 — `teardown never` skips the hook, assertions included; documented, not detected**

tflw cannot distinguish teardown from verification inside an `after` block, and
`tests/examples/hooks-explained.tflw` shows why the distinction is not academic:

```tflw
after
  api DELETE /products/{productId}
    header "Authorization" is "Bearer {adminToken}"
  expect status equals 204
```

### D787

<sub>cited from CHANGELOG.md · lifted from `PLAN_M157_TEARDOWN.md`</sub>

**D787 — `D26` is superseded and left standing, not amended and not deleted**

`D26` keeps its text; `D781` opens by superseding it, and `D26` gains one pointer line naming the
successor and §2.4's three arms as the evidence.

### D788

<sub>cited from SPEC.md · lifted from `PLAN_M157_TEARDOWN.md`</sub>

**D788 — the manifest loses a row and gains one**

- **Deleted:** `spec-data.ts:230`, the `cleanup` row (family `step`, tier `workload`).
- **Added:** a `teardown` row in `config`, `slot: 'key'`, following `evidence`'s shape.

### D789

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M157_TEARDOWN.md`</sub>

**D789 — plant `C48` is rewritten, not deleted**

`constructs.mjs` `C48` (`step:cleanup`) grades the contrast this milestone removes: *"exactly 8
requests — one per iteration of the test that carries `cleanup`, and none from the sibling test that
omits it."* Under `D781` the correct answer becomes 16.

### D790

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M158_GATE_MANIFEST.md`</sub>

**D790 — the completeness gate derives its construct set from `specConstructs()`**

`scanConstructCoverage` stops building a set and reads one. The four ad-hoc sources go away,
`grammarPhrases` included.

### D791

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M158_GATE_MANIFEST.md`</sub>

**D791 — diagnostics are excluded by name, and the exclusion is the only one**

`specConstructs()` returns 178; 66 are diagnostics, already held to the docs by
`diagnosticsCoverage.test.ts` since `M86`. The gate excludes family `diagnostic` **explicitly**, in
one line, with that citation beside it — not by omitting a manifest and letting the number come out
right by accident, which is exactly how 111 happened.

### D792

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M158_GATE_MANIFEST.md`</sub>

**D792 — every construct is matched on its syntax shape, never on its bare id**

This is the decision the milestone turns on, and it is not in the row.

### D794

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M158_GATE_MANIFEST.md`</sub>

**D794 — `NOTATION` is deleted and `doc-blocks.mjs` calls the citation classifier it does not own**

The half of `M153a-01` that `specConstructs()` cannot serve is served by *the other classifier*.
`verify-citations.mjs`'s `JSON_RULES` is the strictly better of the two — it resolves shapes
`NOTATION` provably cannot (`E4` with no pattern for `E4`) because it reads context, not shape.

### D795

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M158_GATE_MANIFEST.md`</sub>

**D795 — a cross-package import needs a stated direction, and it is scripts -> docs-site**

`packages/docs-site/scripts/doc-blocks.mjs` importing from the repo-root `scripts/` is a new edge.
It is taken in that direction (docs-site depends on the root guard, never the reverse) because
`verify-citations.mjs` already reads **both repositories** and has no docs-site knowledge, while
`doc-blocks.mjs` is scoped to one package. The dependency follows the breadth.

### D797

<sub>cited from SPEC.md, tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs +2 more · lifted from `PLAN_M159_DIALOGS.md`</sub>

**D797 — `armedDialog` becomes a queue**

A `readonly armedDialogs: DialogArming[]`, pushed by the step, shifted by the handler. An empty
queue keeps today's behaviour exactly: dismiss, which is what an unarmed page already does.

### D798

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/tests/.constructs/dialog-one-shot.tflw +2 more · lifted from `PLAN_M159_DIALOGS.md`</sub>

**D798 — `dialog message` becomes a value subject**

    click button "Delete"
    expect dialog message is "Delete this product? This cannot be undone."

### D799

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M159_DIALOGS.md`</sub>

**D799 — `dialog type` becomes a value subject**

    expect dialog type is "confirm"

### D800

<sub>cited from SPEC.md, tflw-tests/tests/.constructs/dialog-kinds.tflw · lifted from `PLAN_M159_DIALOGS.md`</sub>

**D800 — `accept dialog with "<text>"` answers a prompt**

    accept dialog with "Blue"
    click button "Set favourite colour"
    expect dialog type is "prompt"

### D801

<sub>cited from SPEC.md, tflw-tests/tests/.constructs/dialog-one-shot.tflw · lifted from `PLAN_M159_DIALOGS.md`</sub>

**D801 — `accept dialog with` on a non-prompt is `TF080`, at runtime**

Playwright **silently ignores** `promptText` when the dialog is not a prompt. That is precisely the
silent-no-op class this milestone exists to remove, so tflw does not inherit it:

### D802

<sub>cited from SPEC.md, tflw-tests/tests/.constructs/dialog-one-shot.tflw · lifted from `PLAN_M159_DIALOGS.md`</sub>

**D802 — an unconsumed arming at the end of a test is `TF079`, a warning**

A `dismiss dialog` that no dialog ever answers is a test asserting something that did not happen.
Under a single slot this was invisible; under a queue it is a leftover entry, which is free to
detect.

### D803

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/tests/.constructs/dialog-kinds.tflw, tflw-tests/tests/.constructs/dialog-one-shot.tflw · lifted from `PLAN_M159_DIALOGS.md`</sub>

**D803 — the dialog state is per page state, and resets with it**

`armedDialogs`, `lastDialogMessage` and the new type field live on `BrowserPageState`, created fresh
per test attempt (`runTestAttempt`, `interpreter.ts`) exactly as the trace/screenshot state is — the
comment at `:222-224` already states that invariant for `networkLog`.

### D804

<sub>cited from SPEC.md · lifted from `PLAN_M159_DIALOGS.md`</sub>

**D804 — `SPEC` §9.1 states, per kind, what can and cannot be asserted**

The table in §2.2 goes into `SPEC`, and with it the sentence the corpus has never needed:

### D805

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs · lifted from `PLAN_M159_DIALOGS.md`</sub>

**D805 — a plant per dialog kind, and the two vacuous uses are repaired not deleted**

`storefront.tflw:380` and `webv2-admin.tflw:228` each gain a `dialog message` assertion, so the step
they arm becomes load-bearing. `M154b`'s `C2` plant — which grades the one-shot property and
deliberately does **not** assert the two-dialog case, because at the time it could not — is extended
to grade the queue.

### D806a

<sub>cited from tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M159_DIALOGS.md`</sub>

**D806a — the runtime warning channel, and the manifest's `runtime` evidence kind**

*(`M159c`, taken during the build. Numbered `D806a` rather than `D807` because `D807` is `M160`'s
and already spent; this is an amendment to `D801`, not a new decision of its own.)*

### D806d

<sub>cited from tflw-tests/scripts/verify-check-diagnostics.mjs, tflw-tests/tests/.constructs/dialog-one-shot.tflw · lifted from `PLAN_M159_DIALOGS.md`</sub>

**D806d — the manifest says which phase decides a diagnostic, and `tflw spec --json` becomes a recorded seam**

*(`M159g`, taken while scoping `M159f`. The tflw half that milestone needs; `D511` puts it in the
same merge as the rest.)*

### D806e

<sub>cited from tflw-tests/CONSTRUCTS.md · lifted from `PLAN_M159_DIALOGS.md`</sub>

**D806e — in `testFlow-tests`, `dismiss dialog` is graded by ORDER, not by overwrite**

*(`M159f`. Sibling-side, numbered here because this record is the numbering authority for both
repositories and the sibling's prose resolves against `DECISIONS.md`.)*

### D806f

<sub>cited from tflw-tests/CONSTRUCTS.md · lifted from `PLAN_M159_DIALOGS.md`</sub>

**D806f — the third state gets a test of its own**

Two armings, two dialogs, one click, and the delete really happens: `M154b-02`'s closing condition,
measured on the box against `webV2/admin` (acceptance clause 1). It is a second `test` rather
than a fourth block of the first, for two reasons that are both about state. It is **terminal** —
the products are deleted and the button they make appear goes with them — and `D806e`'s block
deliberately leaves an arming unconsumed, which under `D803` a later dialog in the same attempt
would inherit.

### D806h

<sub>cited from tflw-tests/CONSTRUCTS.md · lifted from `PLAN_M159_DIALOGS.md`</sub>

**D806h — `verify-check-diagnostics.mjs` splits its completeness claim by phase**

That gate demands, per code in tflw's manifest, a fixture whose real `tflw check` prints it. For
`TF079`/`TF080` no such fixture can exist. Reading `phase` (`D806d`), it now asks for a check
fixture for every `check` code and a **named runtime witness** for every `run` one, and refuses a
code that satisfies the wrong half.

### D807

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/CONSTRUCTS.md +3 more · lifted from `PLAN_M160_LATENCY_PRECISION.md`</sub>

**D807 — the five precision-critical sites carry a float; the sixteen wall-clock sites do not**

`durationMs` becomes an unrounded `number` at those five sites only. The remaining sixteen keep
`Math.round`, and the reason is stated at each: they measure a span no consumer resolves below a
millisecond, and a `durationMs: 4823.917261` in a test result is noise wearing precision.

### D808

<sub>cited from CHANGELOG.md · lifted from `PLAN_M160_LATENCY_PRECISION.md`</sub>

**D808 — the type does not change; the contract in the comment does**

`durationMs` is already `number`. TypeScript will not notice this milestone, which means nothing
mechanical will catch a consumer that assumed an integer. So the invariant moves into the two places
that state contracts: `types.ts`'s field doc, and `histogram.ts`'s header, which stops claiming
exactness it does not have and starts claiming the one it will.

### D809

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/tflw-acceptance/perf/founding-runs/README.md +4 more · lifted from `PLAN_M160_LATENCY_PRECISION.md`</sub>

**D809 — rendering rounds, and every renderer rounds the same way**

One helper, one rule, applied at every point a duration becomes text or JSON:

- **`>= 10 ms` -> integer.** Nothing below the first decimal matters at that scale.
- **`< 10 ms` -> two significant digits** (`0.37`, `3.3`).

### D810

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M160_LATENCY_PRECISION.md`</sub>

**D810 — `expect duration is less than N` compares the float**

The comparison uses the unrounded value. A 0.6 ms request currently passes `is less than 1`
(rounds to 1, and 1 < 1 is false — it currently **fails**) — that inversion is exactly the class of
surprise this milestone removes.

### D813

<sub>cited from SPEC.md, tflw-tests/tests/.constructs/generator-known-answers.tflw · lifted from `PLAN_M161_VALUE_FORM.md`</sub>

**D813 — `stringify()` is the language's stated string form, promoted out of `eval.ts`**

It is currently an implementation helper that happens to be right. It becomes the named rule, stated
in `SPEC` §7 as a table — date -> ISO-8601 UTC, null -> `null`, number/boolean -> JS default,
object/array -> JSON, string -> itself — and every consumer is checked against it.

### D814

<sub>cited from tflw-tests/CONSTRUCTS.md · lifted from `PLAN_M161_VALUE_FORM.md`</sub>

**D814 — `hex encode` emits lowercase, in `SPEC`**

The sentence `M154c-02` was filed for. Lowercase is what ships, what `Buffer` produces and what
every consumer has, so the content is not in doubt — the row was filed because *choosing* it is a
decision and a plant quietly promoting an implementation detail to a contract is how a spec gap
becomes invisible.

### D815

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/tests/.constructs/generator-known-answers.tflw · lifted from `PLAN_M161_VALUE_FORM.md`</sub>

**D815 — the `unique` family is keyed correctly across every boundary it crosses**

Two defects, one rule: an index only means something inside the space it was minted for, and
`unique` currently crosses two boundaries without saying so.

### D818

<sub>cited from tflw-tests/tests/mixed/storefront.tflw · lifted from `PLAN_M162_FIXTURE_OWNERSHIP.md`</sub>

**D818 — the measurement runs before the fix, and is the first step**

`M154h-01`'s repair looks obvious (create your own product) and that is precisely the argument for
measuring first. If the loop reproduces the failure on a **self-owned** product, the diagnosis was
wrong and the fix would have buried a real intermittent under a plausible story — which is the
substitution this ledger exists to refuse.

### D819

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/lib/constructs.mjs +2 more · lifted from `PLAN_M162_FIXTURE_OWNERSHIP.md`</sub>

**D819 — every browser test creates and addresses the records it asserts on**

The rule `review-submission.tflw` already follows, applied to the three departures. `unique(...)` in
`before`, addressed by the name it created, never by seeded fixture name and never by table
position.

### D820

<sub>cited from tflw-tests/scripts/lib/constructs.mjs · lifted from `PLAN_M162_FIXTURE_OWNERSHIP.md`</sub>

**D820 — `C31` and `C33` are re-planted against self-created rows, and their known answers change**

`C31`'s cart is built by the test: add two known products, drag, assert by the names it added and by
position within the rows it owns. The plant keeps its `catches` clause verbatim — *"a `drag` that
fires no drop, or reorders something else"* — because the discrimination is unchanged; only the
premise moves.

### D822

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/lib/parallel-groups.mjs, tflw-tests/scripts/regression.mjs +1 more · lifted from `PLAN_M162_FIXTURE_OWNERSHIP.md`</sub>

**D822 — no automated guard is built for accumulated-state degradation (amended by `M181c`)**

`M154g-06` records that no automated path reaches it: every CI entry point starts fresh. A gate that
runs eight consecutive full-gate rounds to catch this would cost more than the defect and would be
the only such gate in the repository. **Amended 2026-09-07 by `M181c` (`D934`), on this decision's
own terms and not against them:** that price is the price of *this* condition — stock depletion,
measured at six consecutive runs of one file. A second condition underneath it, which this decision
did not separate out, costs **two** runs of **one file**: a `unique(...)` counter restarting at 0 on
every `tflw run` against columns that outlive the run, which `M162-01` later measured at three
whole-suite runs against one live stack going 323 pass → 5 failed → 8 failed, twelve of the thirteen
failing steps on `user.email`. So the guard refused here is not the guard now available —
`regression.mjs`'s `second-run-check` runs `--tag smoke` twice inside its own ordinary fresh restart,
~3 seconds of graded work and no extra restart, because not restarting is the condition — and it
declares its reach rather than widening (`D896`): stock depletion is still outside it, and `D819`
stays a convention because the class is wider than what two runs can see.

### D823

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-security-acceptance.mjs · lifted from `PLAN_M163_GRADERS_THAT_GRADE.md`</sub>

**D823 — assert-only probes move above the gate line; the coverage tables stay below it**

`D493`'s split is kept and **re-drawn on the property it was actually about**: does this section
assert a known answer that can go red, or does it enumerate coverage whose gaps are accepted?
Assertions go above, enumerations stay below.

### D824

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/verify-security-acceptance.mjs · lifted from `PLAN_M163_GRADERS_THAT_GRADE.md`</sub>

**D824 — the cost is sized before the move, because the phase's budget was measured for what it does today**

`M154f-01` records that this was not done inside `M154f` because *"a Tier 2 probe run costs a corpus
run per probe and the phase's budget was measured for what it currently does; sizing that is its own
change."* That sizing is step one here, not an assumption.

### D825

<sub>cited from tflw-tests/scripts/regression.mjs · lifted from `PLAN_M163_GRADERS_THAT_GRADE.md`</sub>

**D825 — if the probes are too slow for every run, they go to a named second tier, never to a flag**

The fallback, decided now so it is not improvised under time pressure: a separate automated phase
that runs on a stated cadence and **fails the same way**. Not an opt-in flag, and not "run it
manually before a release" — that is the state the row is filed against, with a nicer name.

### D826

<sub>cited from tflw-tests/scripts/list-mutation-candidates.mjs, tflw-tests/scripts/measure-construct-evidence.mjs, tflw-tests/scripts/verify-grader-reachability.mjs · lifted from `PLAN_M163_GRADERS_THAT_GRADE.md`</sub>

**D826 — `--probe` is deleted; the script keeps only the verb it implements**

Not built, not repurposed inside this milestone. `--probe` leaves the usage block, the argv
contract and the closing line; the `give -> give` no-op perturbation goes with it. `--discover`
becomes the only thing the script claims, and the closing line restates the honest position:

### D827

<sub>cited from tflw-tests/scripts/discover-mutation-kills.mjs, tflw-tests/scripts/measure-construct-evidence.mjs · lifted from `PLAN_M163_GRADERS_THAT_GRADE.md`</sub>

**D827 — the roster-vacuity gate is a separate milestone, and this is where it is named**

`--probe`'s perturbations would have been ~80% of an instrument this repository does not have and
visibly needs: **nothing checks that any of the 113 roster plants actually discriminates.**
`verify-construct-coverage.mjs` demands a plant exists; `D722` says presence is not evidence. On the
tflw side that exact gap is closed by `scripts/mutate.mjs` — **311 mutations**, each applied, each
required to kill a test. The sibling has no equivalent for its roster.

### D828

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/list-mutation-candidates.mjs +3 more · lifted from `PLAN_M163_GRADERS_THAT_GRADE.md`</sub>

**D828 — the sibling's own graders are audited against the rule both rows imply**

One pass over `scripts/`: every grader is either reachable from an automated phase, or names in its
own header that it is not and why. `M154f` caught three of its own graders doing this; `M154g` then
shipped a fourth. Two milestones running is a pattern, and the audit is the cheapest thing that
turns it into a checked property.

### D829

<sub>cited from SPEC.md, tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M165_CONFIG_DUPLICATES.md`</sub>

**D829 — a repeated single-valued config key is `TF081`, an error**

    error[TF081]: `timeout step` is declared twice in this `defaults` block — the first is discarded
      note: remove one, or move it into the `env` block it belongs to

### D832

<sub>cited from tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M165_CONFIG_DUPLICATES.md`</sub>

**D832 — the check is per block, and a repeat across `defaults` and `env` is legal**

`env local` overriding a `defaults` value is the point of having both. `TF081` fires only within one
block.

### D834

<sub>cited from CHANGELOG.md, tflw-tests/scripts/derive-perf-bands.mjs, tflw-tests/scripts/verify-artifact-contract.mjs · lifted from `PLAN_M160_LATENCY_PRECISION.md`</sub>

**D834 — tflw publishes its own rounding rule in the artifact contract; the sibling reads it**

`ARTIFACT_CONTRACT` gains a `durations` block naming `D809`'s rule as data, and
`derive-perf-bands.mjs` computes its quantum from that instead of from a local literal. This is the
seam's existing job: the registry exists for exactly "a shape this project can rename out from under
a consumer's gate", and a rounding rule the sibling's band derivation depends on is that, in the
only sense that matters — `M160a` changed it and the sibling had no way to know.

### D835

<sub>cited from tflw-tests/tflw-acceptance/perf/founding-runs/README.md, tflw-tests/scripts/derive-perf-bands.mjs, tflw-tests/scripts/perf-conformance.mjs +1 more · lifted from `PLAN_M160_LATENCY_PRECISION.md`</sub>

**D835 — the reporting bound belongs to the run, not to the checkout**

`D834` published the bound and had `derive-perf-bands.mjs` read it from the **installed** tflw. That
is the same category error `D834` had just fixed, pointed the other way. A bound describes the build
that *produced* a reading; the artifacts on disk were produced by builds that are no longer
installed, and nothing about having a current tflw in `node_modules/` makes a two-month-old
measurement newly precise.

### D836

<sub>cited from tflw-tests/tflw-acceptance/perf/founding-runs/README.md, tflw-tests/scripts/derive-perf-bands.mjs, tflw-tests/tflw-acceptance/perf/baseline.json · lifted from `PLAN_M160_LATENCY_PRECISION.md`</sub>

**D836 — contribution is per-metric, not just per-rung**

`derive-perf-bands.mjs` suppressed a rung's whole `p95Ratio` when **any** contributing run reported
too coarsely. Correct as far as it went, and one axis short: coarse reporting disqualifies a run's
**p95**, not its **rps**. A count of completed iterations does not become less true because the
percentile printed beside it was rendered to a whole millisecond.

### D837

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M158_GATE_MANIFEST.md`</sub>

**D837 — the config family carries no `syntax`, so its matcher comes from `slot` + `id`**

**Minted during the build, not at scoping.** `D792` says the match is the construct's syntax,
*"which every manifest row already carries"*. Measured at HEAD that sentence is false for **25 of the
112** non-diagnostic constructs, and they are exactly the config family: `ConfigKeywordEntry` carries
`id`, `slot` and `summary`, and no shape at all.

### D838

<sub>cited from tflw-tests/scripts/discover-mutation-kills.mjs, tflw-tests/scripts/lib/mutations.mjs · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`D838` — the perturbation surface is tflw's implementation, not the corpus**

A corpus-level pilot was run first because it is far cheaper: delete the first line matching the
row's own `evidence.pattern` and re-run the plant. It killed **8 of 8** sampled plants (`C1`, `C3`,
`C12`, `C30`, `C45`, `C60`, `C75`, `C90`).

### D839

<sub>cited from tflw-tests/scripts/lib/mutations.mjs, tflw-tests/scripts/list-mutation-candidates.mjs · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`D839` — reuse tflw's mutation registry; do not author a second corpus**

The registry is declarative, exported, and 311 entries deep. The alternative — authoring one
mutation per plant in `testFlow-tests` — was going to be this plan's default and is rejected on
three measured grounds:

1. **Mutations cannot be generated**, they must be hand-authored against real code and must compile
   (§3). 102 of them is the largest hand-authored artefact anyone would have built here.
2. **A second corpus drifts.** tflw's mutations are maintained beside the code they mutate, and
   `mutate.mjs` fails when a `find` anchor stops matching. A copy in the sibling has no such
   coupling, and `M147d-5` already records what repointing a stale anchor costs.
3. **It inverts the direction of knowledge.** The sibling would be asserting what tflw's internals
   look like — the same objection `verify-construct-coverage.mjs`'s docblock raises against putting
   its own gate in tflw.

### D840

<sub>cited from tflw-tests/scripts/discover-mutation-kills.mjs, tflw-tests/scripts/read-mutation-matrix.mjs · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`D840` — discovery first, gate second; they are two artefacts, not two modes of one**

The mapping from mutation to plant does not exist and cannot be guessed. So:

- **Discovery** (`M164b`) runs a mutation, then the **whole roster**, and records which plants died.
  Expensive, run deliberately, not in CI. Output is a **kill matrix**: plant × mutations-that-kill-it.
- **The gate** (`M164d`) runs a **covering set** derived from that matrix — enough mutations that
  every graded plant is killed by at least one — and requires every one of those kills to still
  happen.

### D841

<sub>cited from tflw-tests/scripts/lib/mutation-covers.mjs, tflw-tests/scripts/list-mutation-candidates.mjs, tflw-tests/scripts/read-mutation-matrix.mjs · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`D841` — the gate's size is derived, not chosen**

The covering set is computed from the matrix, not picked. From the pilot's blast radius — one
mutation, four plants — a covering set for 102 plants could be well under 53; it could also be far
larger if the tail of constructs is only reachable by mutations that do not exist. **The number is
an output of `M164b`, and `M164c` is the decision point that reads it.**

### D842

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/discover-mutation-kills.mjs +6 more · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`D842` — a collateral kill is recorded as collateral, never counted as coverage**

A plant is **covered** only by a mutation whose `what` is about that plant's own construct, judged
and written down by a person, once, in the matrix. `C60`, `C68` and `C112` dying under a `check`
mutation is a fact about a shared corpus file, not evidence that `matcher:equals` discriminates.

### D843

<sub>cited from tflw-tests/scripts/discover-mutation-kills.mjs, tflw-tests/scripts/lib/mutations.mjs · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`D843` — the harness proves the mutation was installed before it believes a survivor**

A survivor is only information if the mutated build actually reached the plant. The pilot produced a
clean sweep of false survivors from a `tsc` failure (§3). So, before grading any mutation:

- the re-vendor must exit 0, and
- the vendored build's identity must have **changed** from the previous one — `verify-construct-
  coverage.mjs`'s provenance helpers already read that sha, and `M153b-01` is the row that exists
  because a stale vendored build gave a confident wrong answer.

### D844

<sub>cited from tflw-tests/scripts/discover-mutation-kills.mjs, tflw-tests/scripts/list-mutation-candidates.mjs · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`D844` — the sweep does not run on every PR, and does not get a `localOnly` phase either**

It needs a Docker stack, a browser, a sibling checkout and ~7 s of rebuild per mutation. `perf-
ladder` is the existing `localOnly: true` precedent (`D750`/`D761`), but that flag means *a phase CI
declares and skips*, and a 5-hour discovery run is not a phase.

### D846

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/mutation-covers.mjs, tflw-tests/scripts/lib/mutations.mjs +3 more · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`D846` — the subject is the 102 acceptance-graded rows**

`D827` says 113 and §2.1 confirms the arithmetic, but 10 rows are graded by `input`, `security`,
`sarif` or `redaction` gates rather than by `verify-construct-acceptance.mjs`, and `C59` is a
reference roster delegating to tflw's own diagnostics tests. Those 11 are **out of scope and named**:
this milestone reports coverage over 102 and states the 11 it does not claim, rather than quoting a
larger number it did not measure.

### D847

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/discover-mutation-kills.mjs +6 more · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`D847` — the installation proof is the bundle with its build stamp normalised out, and `D843`'s named mechanism does not work**

`D843` is right about the requirement and wrong about the instrument. It says to prove installation
by watching *"the vendored build's identity change"*, and points at `verify-construct-coverage.mjs`'s
provenance helpers as already reading that sha. Measured on the box before `M164b` was built
(`tests/.scratch/m164/instrument-probe.mjs`), both halves of that sentence fail:

- **The provenance helpers read `tflw spec --json`'s `build.commit`.** A mutation edits the working
  tree without committing, so `commit` is *the same string for every mutation in the sweep*. It
  cannot distinguish one from another, let alone an installed one from an absent one.
- **The raw sha256 of `node_modules/tflw/dist/cli.cjs` moves on every rebuild**, because `builtAt`
  is baked into the bundle. Two consecutive refreshes with nothing changed:
  `6f9de43c15181f72` → `23aaf15ddec59800`.

### D848

<sub>cited from tflw-tests/scripts/discover-mutation-kills.mjs, tflw-tests/scripts/lib/reach-verdicts.mjs, tflw-tests/scripts/read-mutation-matrix.mjs · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`D848` — the baseline is a bracket, not a precondition**

`D843` made the harness prove that a *mutation* was installed. It did not make the harness prove
that everything **else** stayed still, and those are different claims. The green baseline
`M164b` runs before a sweep is a **precondition**: true when checked, and silently permitted to stop
being true at any point in the six hours that follow. It reads as an invariant and is not one.

### D849

<sub>cited from tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/lib/mutation-covers.mjs, tflw-tests/scripts/read-mutation-matrix.mjs · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`D849` — how a plant died is measured, not inferred from the glyph**

A red plant is `refusal`, `no-assertions` or `assertion`, read from the acceptance grader's own
per-plant page and stored in `kill-detail.json`. Only `assertion` can be coverage. The census kept
the glyph and the glyph merged the three, which is how §11.18 came to report 34 plants with
"candidate real coverage" when the measured number is 4.

### D850

<sub>cited from tflw-tests/scripts/lib/mutation-covers.mjs · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`D850` — `covers` is judged against the plant's own known answer, not against the mutation's file**

`D842` said "a mutation whose `what` is about that plant's own construct". Applied to the six
measured relations that phrasing is ambiguous in exactly one place — `C99`'s seven false clauses came
from a lexer break, and the lexer *is* where durations become values — so it is sharpened here rather
than left to be re-argued: **a relation covers when the clause that went false is the plant's own
claim about its own construct.** `C99`, `C100` and `C92` all ran, all asserted, all went red, and
none of them went red about the thing they watch.

### D851

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/lib/mutation-covers.mjs +3 more · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`D851` — `M164d` is not built; the covering set of 1 is a finding, not a gate**

`D840` made the gate the expensive half's consumer and said that if that ceases to be true the
discovery half goes with it. The covering set is **one mutation protecting one plant**, and §9's
second clause — *"if most kills are collateral, the matrix is measuring corpus-file sharing rather
than construct discrimination"* — fired harder than it was written: 195 of 207 kills are one layer
cheaper than corpus-file sharing, they are corpus-file **refusal**.

### D853

<sub>cited from tflw-tests/CONTRIBUTING.md · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`D853` — an unmet acceptance clause is recorded unmet, never reworded to fit what shipped**

§7's clause 3 — *"breaking any covering mutation's kill turns an automated pass red"* — is **not
met and will not be**. `D851` declined to build the gate that would have met it.

### D854

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/discover-mutation-kills.mjs, tflw-tests/scripts/lib/reach.mjs +1 more · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`D854` — the census reports its own staleness, and does not fail on it**

`D851` removed the only consumer that would have re-run the sweep, so `tflw-acceptance/mutation/` is
a dated measurement with nothing behind it. That is exactly `D767` — a hand-maintained artefact no
gate reads — and it arrived inside the milestone that cites `D767` three times, which is the
argument for handling it here rather than filing it.

### D855

<sub>cited from tflw-tests/scripts/verify-sweep-size.mjs · lifted from `PLAN_M166_LEDGER_PATH_AVAILABILITY.md`</sub>

**`D855` — `resolve` answers three states, and only one of them is an accusation**

`resolve(path)` becomes `'here' | 'absent' | 'unavailable'`.

### D857

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/verify-contributing.mjs +1 more · lifted from `PLAN_M167_SWEEP_SIZE.md`</sub>

**`D857` — you may quote a stale count; you may not assert one**

A lexical rule that forbade the shape outright would have hit two occurrences that are not defects:

- `CONTRIBUTING.md:273` quotes the sentence that carried the original defect, verbatim, inside double
  quotes, in the paragraph explaining `M154g-14`. Forcing that to be paraphrased would **delete the
  evidence in the name of the finding**.
- `scripts/regression.mjs:381` states what `core` held when `M139-5` placed a phase on it. That one is
  a real fault of a smaller kind — a past fact written in the present tense — and it is reworded, not
  quoted: *"the unique smallest at 8"*. The number survives; the claim about now does not.

### D859

<sub>cited from tflw-tests/scripts/refresh-own-identifiers.mjs, tflw-tests/scripts/verify-contributing.mjs · lifted from `PLAN_M169_CITATION_RESOLUTION.md`</sub>

**`D859` — the check lives in tier 2 and ships as a discipline with a command, not as a CI gate.**
It needs the records, which are gitignored, so no runner can execute it (`D683`, and `M131-03`'s
rule that a check which cannot see its input has not passed). `D828`'s standard — *"a grader that
runs in no automated pass is not a grader"* — is met the way `M163` met it: the script names in its
own header that it is not CI-reachable and why, and the command is written into `CONTRIBUTING.md` so
it is a step someone can run rather than a property someone hopes for.

### D860

<sub>cited from tflw-tests/scripts/refresh-own-identifiers.mjs, tflw-tests/scripts/verify-notation-parity.mjs, tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M169_CITATION_RESOLUTION.md`</sub>

**`D860` — the corpus excludes the gate's own tests, by name and with the reason at the exclusion.**
`scripts/gen-decisions.test.mjs` cites `D888`, `D999` and `M9a2` *because they do not resolve*. An
exclusion list that did not say so would read as an oversight the next time someone widened it.
Follows `D-M164-06-1`'s form: exclusion with a stated reason per exclusion, never an extension
allowlist.

### D861

<sub>cited from tflw-tests/scripts/verify-notation-parity.mjs, tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M169_CITATION_RESOLUTION.md`</sub>

**`D861` — `M164-08`'s grammar repair is a prerequisite, not a follow-up.** Widening the demand
before fixing `RANGE` means the first run reports 258 invented identifiers as dead pointers. The
repair is the one `M164-08` already specifies — `RANGE` must not expand inside a corpus it did not
author, and a citation abutting `+`, `/` or `=` is not a citation — plus the possessive shape §2.4
found: a trailing `s` on an otherwise bare `M<n>` is not a sub-milestone.

### D862

<sub>cited from tflw-tests/scripts/verify-notation-parity.mjs · lifted from `PLAN_M169_CITATION_RESOLUTION.md`</sub>

**`D862` — `expandsRanges` is a question about a corpus, and the sibling's answer is different.**
`D861` scoped `RANGE` to markdown because one file here — `grammarCoverage.test.ts` — names a
coverage span `M29-M53` as a fixture, and expanding it manufactures 23 identifiers nothing cites.
That generalisation does not survive contact with `testFlow-tests`. Measured over its 763 tracked
non-prose files at `552e545`: **15 range-shaped strings, all 15 tight, same-sequence, and written by
a person in a comment** — `D16-D19 never designed one`, `D57-D59`, `D67-D72`, `D340–D345`, `M0-M4`.
Not one is a fixture value.

### D864

<sub>cited from CONTRIBUTING.md, tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M169_CITATION_RESOLUTION.md`</sub>

**`D864` — the pin holds what the sibling ASKS, which is not what the sibling cites.**

### D865

<sub>cited from CONTRIBUTING.md, tflw-tests/scripts/verify-tflw-resolution.mjs · lifted from `PLAN_M169_CITATION_RESOLUTION.md`</sub>

**`D865` — a two-repository change can be exercised before either half is pushed, and the pin it
produces cannot be committed.** `refresh-sibling-citations.mjs --from-checkout <path>` reads the
sibling from a local clone. `D710` refuses a pin built from a working tree and gives a precise
reason — a local read *"would look identical to a correct pin"* — so both halves of that reason are
answered rather than argued around. It reads `HEAD` and **refuses a dirty checkout**, so what it
reads is a commit, the same kind of object `--ref` names; and the pin it writes carries
`local: true`, which `gen-decisions.mjs --check` refuses outright while generation prints a warning
and proceeds. The two verbs want different answers: seeing the index a change would produce is the
whole point, and committing one that names a commit nobody can fetch is what `D710` is about.

### D866

<sub>cited from tflw-tests/scripts/verify-notation-parity.mjs, tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M169_CITATION_RESOLUTION.md`</sub>

**`D866` — qualification is a property of a site, not of the corpus.** `D864`'s third term is
written *"`tflw <id>` **at a site**"*, and `D-M164-06-8` calls it *"the per-site override"*. Both
implementations built it as one set over the whole corpus:

### D875

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/verify-scrub.mjs · lifted from `PLAN_M171_GUARD_CORPORA.md`</sub>

**`D875` — a scrub rule declares the corpus it covers, as data, beside the subject it claims.**
The rule set is no longer a list of patterns with a paragraph over it saying how far they reach.
Each entry carries `corpus` and `subject`, `scrub(text, region)` runs a rule only when the region
lies inside that rule's corpus, and `verify-corpora.mjs` holds the declaration to the three
assertions `M171a` established — it resolves, it is non-empty, and every plant lands.

### D876

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/verify-contributing.mjs, tflw-tests/scripts/verify-scrub.mjs · lifted from `PLAN_M171_GUARD_CORPORA.md`</sub>

**`D876` — the host rule stays at `generated`. This half of `M164-09` is a narrowing, and the
widening it looks like it is asking for is refused.** Nine tracked files here name the build host,
and four are provenance comments in shipped `src` — `diagnostic.ts:344`, `parser.ts:4877`,
`eval.ts:547`, `interpreter.ts:2061` — whose entire job is to tell a reader *this number was not
measured on your machine*. Anonymising those makes them weaker, not safer. The rule's real subject
was always the generated block, where a hostname arrives **by lift** rather than by someone typing
it, and where `D669` already says the repair is to reword the record and regenerate. Widening it
would have reddened nine legitimate files, and a gate red on legitimate files is a gate that gets
deleted.

### D878

<sub>cited from tflw-tests/scripts/verify-scrub.mjs · lifted from `PLAN_M171_GUARD_CORPORA.md`</sub>

**`D878` — a fixture address belongs on a reserved TLD, and the reserved TLDs are allowed.**
RFC 2606 and RFC 6761 set aside `.test`, `.invalid`, `.example` and `.localhost` so a fixture need
not borrow a domain somebody owns. Eleven hits were already on them (`alice@example.test`,
`t@example.invalid`, `tflw@example.invalid`, `a@b.test`) and are now allowed rather than tolerated;
**fifteen were on `x.com`, `y.com` and `b.com`, which are registered to strangers**, and moved onto
the matching reserved TLD with the local part unchanged — `x.com`→`x.test`, `b.com`→`b.test`,
`y.com`→`y.test` — across `data-tables.test.ts`, `symbols.test.ts` and both `browser-steps.test.ts`.
**This block cannot quote the addresses themselves**, and finding that out is the decision proving
itself: `D878` is lifted into `DECISIONS.md` by `D669`, so the four literals that were written here
to record the repair were published by the first run that published the decision — four hits, caught
by this milestone's own scrub gate on `DECISIONS.md`. The domains carry the whole claim; the local
parts (`a`, `g`, `x`) never did. This was not in the row.
The row said *most of them fixture addresses* and did not separate the reserved from the registered,
and the second group is the one that is a real address a real repository publishes.

### D880

<sub>cited from tflw-tests/scripts/verify-argv-contract.mjs, tflw-tests/scripts/verify-notation-parity.mjs · lifted from `PLAN_M171_GUARD_CORPORA.md`</sub>

**`D880` — the tracked sweep announces that it could not run, rather than reporting a clean tree.**
`git ls-files` is the only enumerator of this corpus and the offload driver's copy of the tree has
no `.git/`. An unenumerable corpus and an empty one otherwise print the same number, which is the
sentence this repository has now had to learn in five instruments (`D527`, `D683`, `D855`, `D874`,
here). Both success lines carry the size of what they read: *575 tracked files swept*.

### D882

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/verify-contributing.mjs +1 more · lifted from `PLAN_M171_GUARD_CORPORA.md`</sub>

**`D882` — the sibling's gate imports tflw's rule set; it does not carry a copy.** The rules are
declared once, in `gen-decisions.mjs`, where each states the corpus it covers as data (`D875`).
A second copy here would be two implementations of one grammar with nothing holding them together —
which is `M164-12` exactly, created on purpose in the middle of the milestone about guards whose
corpus does not match the subject they claim. The import goes through `siblingRoot()`, the resolver
this repository already uses to read tflw's mutation registry: one answer to *where is the sibling*,
not a second one invented beside it. And it **does not skip when the sibling is missing** — it runs
in the one CI job that checks out both repositories, the job `verify:contributing` already states
that rule for, and a publication gate that goes quiet when it cannot find its rules reports a clean
repository it never read.

### D883

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/verify-scrub.mjs · lifted from `PLAN_M171_GUARD_CORPORA.md`</sub>

**`D883` — the exemption list is per repository, because the corpus is.** Two entries here, both
lockfiles, both npm's own registry metadata: a lockfile records the maintainer address the registry
publishes for a package. It is not this repository's text to edit and not its leak. The alternative
considered and rejected was an allow-list entry in the shared rule, which would have blinded the
email rule in **both** repositories to a real address in order to excuse one file in one of them —
a corpus-wide override spent on a per-site problem, which is `D866` under a different name. Both
entries are held to `D879`'s non-vacuity check by tflw's own `staleExemptions`.

### D884

<sub>cited from tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/verify-scrub.mjs · lifted from `PLAN_M171_GUARD_CORPORA.md`</sub>

**`D884` — a committed measurement artifact may be redacted in place when the redacted field is not
an input to anything derived from it, and that has to be checked rather than assumed.** The 25 paths
live in `tflw.entry` and in error strings under `legs.ladder.rungs[].runners[].error` and
`regressions[].detail`. What reads these five files is `derive-perf-bands.mjs`, which takes rps and
p95 numbers; `baseline.json` names its sources by filename, not by digest. So the bands re-derive
identically and the artifacts stay what they claim to be. Redaction is `/home/<user>/`, which the
rule does not match at all — deliberately not the placeholder account name the rule *allows*, since
that would put a plausible real path back into a published record.

### D886

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M172_TFLW_LEDGER_FIVE.md`</sub>

**`D886` — `M165-01` is repaired by a staleness guard, and the two costs the row names are both
declined.** The row offers a `pretest` build in `packages/runtime` (a `tsc` on every run of a suite
usually unaffected by lang, and pure waste in CI, which already builds before it tests) or pointing
the runtime tests at `../../lang/src/index.js` (zero cost, but they then exercise something CI does
not ship, so an `exports`-map mistake or a build-only failure goes invisible in exactly the suite that
would have caught it — one silent green traded for another).

### D895

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/lib/graders.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs +5 more · lifted from `PLAN_M171_GUARD_CORPORA.md`</sub>

**`D895` — a hand-maintained corpus that detects its own incompleteness is not an instance of this
property, and is better than a declaration.** The axis in §11.2 had two answers, *enumerated* and
*listed*, and a declaration as the mitigation. There is a third and it is stronger: a list that
**fails loudly on a member it does not know**. `enumerated` never goes stale; `listed` + *declared*
goes stale silently and says so only in prose a reader must find; `listed` + *self-policing* goes
stale **loudly, at the moment it happens**. The keyword rule in §11.2 could not see it, because
these guards write *"fail loudly instead"* rather than *"deliberately"*.

### D896

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/regression.mjs +1 more · lifted from `PLAN_M175_GATE_REACH.md`</sub>

**`D896` — the bare-citation gate's corpus stays prose, and the narrowing is declared with the
number that makes it a judgement rather than an oversight.** Taken by the user, 2026-09-06, against
§9.3's measurement. `M169-04` closes **by declaration, not by widening**: `verify-citations.mjs`
states its subject, states its corpus (42 tracked markdown files), and states that 537 tracked
non-markdown text files carry **716** hits of which **118** are this gate's own rules and fixtures —
so ~598 are real bare citations in shipped comments and test titles that this gate deliberately does
not demand. The alternative — rewriting all ~598 — was costed and refused: it is a very large
diff across 153 files with no behaviour change, and every rewrite needs its number to actually
resolve, which is a second measurement nobody has taken.

### D904

<sub>cited from tflw-tests/scripts/lib/constructs.mjs · lifted from `PLAN_M174_SUBJECT_FAMILY.md`</sub>

**`D904` — the roster is held to the union by `tsc`, not by a test.** `SUBJECTS` is typed
`Record<Subject['type'], SubjectEntry>`, so a seventeenth subject node type is a **compile error in
the manifest** rather than a red test — and a row for a node type that no longer exists is one too.
This mechanism did not exist a week ago: it needs `packages/lang/tsconfig.test.json` to reach
`test/`, which is `M173b`, merged as `#176` three commits before this plan was written. It is the
first use of `M173`'s corpus as a *mechanism* rather than as a guarantee. The behavioural half stays
as well — `specManifest.test.ts` parses one source per row and asserts the parser produces that
node type, because a table and a type agreeing proves only that someone edited both (`D736`).

### D906

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs +1 more · lifted from `PLAN_M174_SUBJECT_FAMILY.md`</sub>

**`D906` — `subject:locator` is rostered even though `locator:*` exists.** They are different
admissions, not the same construct twice: a locator in *subject* position is what `pollable()` and
the matcher-compatibility check judge, and a locator in *action* position (`click button "Submit"`)
never reaches either. The sibling's evidence for the row is therefore a plant that uses a locator as
a subject, which no existing locator plant is. One double-rostered id, stated, with its distinct
obligation named.

### D909

<sub>cited from tflw-tests/scripts/lib/tflw-provenance.mjs, tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M177_LEDGER_CLAIM_AND_RECORD.md`</sub>

**`D909` — a sentence ends a close-claim's clause; it cannot open one.**
Taken 2026-09-06 while building `M177a`. `D872` settled that a claim's corpus is the *clause* and
not the line, split at bold runs. A sentence is the next boundary down, and `PLAN_M175`'s
`Closes …. Files \`M175-01\`.` is what it costs not to have it — `M175-02`, and the reason that
header is split across two lines today.

### D913

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M179_SIBLING_PIN_DURABILITY.md`</sub>

**`D913` — The target is the toil, not the window.** A dead pin's harm was costed three ways —
the recurring PR-per-citation loop, the unverifiable published `cited from` claim, and mere silence —
and the loop is the one being repaired. `main` may carry a stale ref briefly; what it may not do is
require a human to notice.

### D914

<sub>cited from CONTRIBUTING.md, tflw-tests/scripts/verify-sibling-pin-landed.mjs · lifted from `PLAN_M179_SIBLING_PIN_DURABILITY.md`</sub>

**`D914` — The pin's `ref` becomes `refs/pull/N/head`.** Not `main`, and not a branch name. This
is the whole repair, and §2 is its evidence.

### D915

<sub>cited from CONTRIBUTING.md, tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml +2 more · lifted from `PLAN_M179_SIBLING_PIN_DURABILITY.md`</sub>

**`D915` — The landed-guarantee is bought back as a named clause, not left implicit.**
`M176-06` calls the follow-up re-pin *"cheap and lossless — 529 cited identifiers before and after"*.
It is lossless in **content** and not in **meaning**: under `D511` the pin is always taken from an
unmerged branch, and the follow-up re-pin at `main` is the step that retroactively confirms **the
sibling prose actually landed**. Delete the chore and that guarantee leaves with it — tflw could
permanently publish `cited from` lines against a tree abandoned after tflw had already merged its
half, which `D511`'s ordering makes reachable rather than hypothetical. So the property becomes an
explicit clause instead of a side effect of a chore.

### D916

<sub>cited from CONTRIBUTING.md, tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml +2 more · lifted from `PLAN_M179_SIBLING_PIN_DURABILITY.md`</sub>

**`D916` — That clause does not live in tflw's CI, because there it could never fire.** `D511`
means that at the moment any tflw re-pin PR runs, the sibling PR it points at is *necessarily* still
open — not usually, only. `#182` and `#183` both pinned an open `#84`; after `#183` merges, tflw's
push-to-`main` run still sees `#84` open; then `#84` merges and **tflw never pushes again**. The
clause would tolerate `OPEN` on every run it ever had and never once be asked its question. That is
`M141`'s shape — an instrument never pointed at its corpus — and shipping it into the gate that
closes this row would plant a fresh instance of the repo's own named defect.

### D917

<sub>cited from CONTRIBUTING.md, tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml +2 more · lifted from `PLAN_M179_SIBLING_PIN_DURABILITY.md`</sub>

**`D917` — The landed-clause lives in the sibling, on `push: [main]`.** The event that makes the
guarantee true happens in the sibling, so the check belongs there — the same reasoning that makes
this row hard is what says where to put the fix. It needs no new workflow and no new external
target: the sibling's `acceptance-check` job **already checks tflw out**
(`repository: deepak-tuteja/tflw`), so the pin is readable from disk, and the PR-state lookup is
against the sibling's *own* repository, which `GITHUB_TOKEN` covers. It opens no PR and automates no
edit — this is explicitly **not** the rejected "machine opens the re-pin" option.

### D918

<sub>cited from tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/verify-contributing.mjs, tflw-tests/scripts/verify-sibling-pin-landed.mjs · lifted from `PLAN_M179_SIBLING_PIN_DURABILITY.md`</sub>

**`D918` — `OPEN` is resolved, not guessed.** Three states are reachable and only two are
unambiguous: `MERGED` passes, `CLOSED` is the exposure and must fail, and `OPEN` is either a live
`D511` window or a PR abandoned without being closed. On a push to `main` the merge commit says
*which* PR just landed, so the step distinguishes instead of inferring: **if the pin names the PR
that just merged it must be merged; if it names a different one, tolerate `OPEN` and still fail on
`CLOSED`.** An age bound was refused outright — a verdict that changes with the calendar is `M141`'s
other half.

### D919

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M179_SIBLING_PIN_DURABILITY.md`</sub>

**`D919` — Pin once, last.** `#183` exists only because a citation arrived after the pin was
taken. Written into `CONTRIBUTING.md` beside the pin procedure, not enforced by a gate: the failure
is already loud (the sibling's `verify:provenance` names it exactly), and a gate that tried to
predict "is this branch finished" would be guessing.

### D920

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M179_SIBLING_PIN_DURABILITY.md`</sub>

**`D920` — the gate's stated reason for never running in CI was wrong, so it gets a CI home.**
`verify-sibling-pin.mjs`'s docblock, `CONTRIBUTING.md:73` and `verify-contributing.test.mjs`'s
`ABSENT_FROM_CI` entry all said the same thing: it *"needs the network and a credential. CI holds a
depth-1 clone and `verify-provenance.mjs` declines the same check for that reason, correctly."* That
sentence conflates two unrelated blockers. `verify-provenance.mjs` declines because a **depth-1
clone** does not hold the objects it would have to walk — a git problem, and its reason is still
correct for it. This gate uses no git at all; it uses `gh api`, and **both repositories are public**,
so every read it makes is one an unauthenticated runner could already do. The premise had been true
of neither half since it was written, and the cost is measured rather than argued: the only
instrument that can see a dead pin spent its whole life unreachable from CI while the pin died five
times in two days. Taken during `M179`'s build, not its scoping — §4 recorded the wrongness, and
what promoted it to a decision is that three separate files had to be corrected in step, which is
what makes it a rule rather than a typo.

### D921

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M179_SIBLING_PIN_DURABILITY.md`</sub>

**`D921` — a tier that may silently not run is an honest skip locally and a vacuous gate in CI.**
`D683` says a check that cannot look must say so and exit 0, and that is right on a developer machine
where `gh` may genuinely be absent. Putting the same behaviour in CI would have planted `M141`'s
shape inside the milestone that closes `M176-06`: a token that stopped working would make all three
network clauses stop running, the gate would print its skip, exit 0, and stay green about it
indefinitely — an instrument never pointed at its corpus, in the gate built to stop exactly that. So
`verify-sibling-pin.mjs` learns `--require-network`, which turns "did not run" into a failure, and
**only CI passes it**. The flag cannot make a passing clause fail or a failing one pass; its entire
subject is the tier's own reachability. This decision was not in the scoping at all — it was found
by asking what the `D683` tier would do in the new home, which is the question the move creates.

### D922

<sub>cited from CONTRIBUTING.md, tflw-tests/scripts/verify-contributing.mjs · lifted from `PLAN_M179_SIBLING_PIN_DURABILITY.md`</sub>

**`D922` — a reachability probe asks for the capability it gates, and nothing else.**
`verify-sibling-pin.mjs` decided whether its network tier could run by calling `gh api user --jq
.login`. That is a question about **identity**; the three clauses it gates ask about **public
repository metadata**, and the two answers are independent. `GITHUB_TOKEN` is a GitHub App
installation token with no user behind it, so `/user` refuses it while every read the gate makes
succeeds — measured unauthenticated, with no token at all: `repos/<sibling>`, `commits/<sha>` and
`commits/refs%2Fpull%2F85%2Fhead` all answer **200**, and `/user` answers **401**. The probe now
reads the sibling repository, which is the weakest read the clauses themselves depend on. It
deliberately does **not** probe the pinned sha or ref: those *are* the clauses, and a probe that
could fail for the reason a clause fails would convert a real defect into a skip. Taken after CI
refused the build, which is the only place this was visible.

### D923

<sub>cited from tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M180_NULL_RESULT_FLOOR.md`</sub>

**`D923` — `M178a`'s two-member class has one member, and this is the other one being sorted
correctly.** `M178a` put `C45` beside `C48` as *a timing number compared under jitter*. It is not
one. `C45`'s statistic is a count of arrivals at a zero-latency counter under a deterministic
schedule, and §2 measures its floor at exactly `0` over 25 runs on two machine classes. It belongs
with the five clauses `M178a` excluded — the ones with no noise floor for an effect to have to clear
— and the row's question, asked of it properly, is answered rather than repaired. **This is the
distinction the row could not draw without the measurement**, which is why it was left open against a
measurement rather than closed on an argument.

### D924

<sub>cited from tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M180_NULL_RESULT_FLOOR.md`</sub>

**`D924` — the tolerance is derived from the floor rather than inherited: `6` becomes `3`.** `6` was
never derived; it is 24% of a 25-arrival bin, chosen when the clause was written and never compared
against anything. With the floor at `0` and the nearest wrong shape at `15`, `3` sits one full
boundary-slip above a value never once observed to be non-zero and five times below the curve the
clause must refuse. It denies a 500 ms window off its neighbours by more than 3 of 25 — 12%, where
`6` waved through 24%. **The tightening is not the point of this milestone and is the cheapest part
of it**; the point is that the number now has a derivation attached to it in the file.

### D925

<sub>cited from tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M180_NULL_RESULT_FLOOR.md`</sub>

**`D925` — a flatness clause needs a curve it must refuse, and the run already contained one.**
Pointing `hold`'s own predicate at `/ramp` and requiring it to fail is what turns `spread 0` from a
number into evidence. `/ramp` is the closest wrong answer this generator can give, it is produced by
the same corpus run through the same server at the same bin width, and it costs nothing — it was
already being fetched two clauses down. **One definition of the statistic, pointed at two curves**:
`flatness()` is hoisted beside `ownBins` precisely so the control cannot be a second copy of the
predicate that drifts from the first, which is this pair of repositories' most-repeated defect shape.

### D926

<sub>cited from tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M180_NULL_RESULT_FLOOR.md`</sub>

**`D926` — that control bounds the tolerance from above, which nobody asked it for and is the better
half of it.** Mutating `FLAT_TOLERANCE` to `999` on the box: the flatness clause goes on printing
`✓ … the spread across its steady bins is 0 against a tolerance of 999`, entirely confident and
entirely vacuous, and **the control is the only thing in the file that refuses**. So a future edit
cannot loosen this tolerance past the nearest wrong shape without the grader saying so by name. A
tolerance that is checked against a curve is a tolerance that can be wrong out loud (`M166`).

### D927

<sub>cited from tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M180_NULL_RESULT_FLOOR.md`</sub>

**`D927` — the blind spot is stated in place rather than left to be discovered.** 500 ms bins cannot
see sub-bin burstiness: a generator firing 25 requests at once at the top of every bin scores
`spread 0` and passes every clause in `C45`. That is a real defect class for a load generator and
this clause does not claim to cover it. Spacing is `gapsMs`'s subject and `C50`'s claim, and **no
clause anywhere grades `hold`'s spacing** — filed as `M180-01` rather than folded in here, because
its tolerance would need its own derivation and quietly adding an underived one is the exact defect
this milestone exists to remove.

### D928

<sub>cited from tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M180_NULL_RESULT_FLOOR.md`</sub>

**`D928` — no new gate, and the reason is that the class is already covered clause-by-clause.**
The tempting move is a mechanism that stops the class growing — something that reads the grader and
fails on a *does not move* clause with an underived tolerance. Refused: it would be a text-shaped
gate over prose in a 3000-line file, which is `M166`'s *a gate that fails plausibly is worse than one
that refuses* waiting to happen, and this repository has already paid for hand-rolled row parsers
twice. What covers the class instead is per-clause and already built: `C48` carries a 50 ms effect
under a 20 ms tolerance (`M157g`), `C45` now carries a derived tolerance and a control that refuses,
and the other five have no floor to derive. **This is a declaration of reach, not a widening**
(`D896`, `D722`): the class is two, both are answered, and a sixth clause of the same shape arriving
later would be unguarded — which is stated here rather than implied by a gate that could not see it.

### D929

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/verify-construct-acceptance.mjs +2 more · lifted from `PLAN_M181_RUN_SCOPED_UNIQUE.md`</sub>

**`D929` — the run namespace comes from the run clock, never the run seed.** `--seed` means *replay
the RNG*, and `unique`'s entire contract is that it does not consult the RNG; tying it to `--seed`
would re-break `M154g-07` and invert the discriminator three C-clauses are built on. `--now` is
already the documented way to pin the run clock, and `--seed` + `--now` together is already
documented as what makes a run exactly reproducible. So replay keeps working, through the flag that
already means it.

### D930

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M181_RUN_SCOPED_UNIQUE.md`</sub>

**`D930` — each member gains the namespace in the way its own value space allows, and `unique uuid`
gains nothing.** The unbounded members (`unique("prefix")`, `unique email`, `unique number`) mix the
namespace into the rendered counter. `unique like` keys `permuteIndex`'s per-pattern sub-seed by
`(pattern, namespace)` — capacity, bijectivity and the refusal are untouched, because the space is
permuted rather than offset. `unique uuid` already mixes a run-varying value into its shape half and
changes only in that the half carrying the guarantee now carries the namespace too, which is the
correction `PLAN_M154`'s prescription needed.

### D931

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M181_RUN_SCOPED_UNIQUE.md`</sub>

**`D931` — the promise gains an axis rather than a caveat.** SPEC §7.2 currently says *collision-safe
across tests/workers/retries* and, two lines under it, *use for anything with a uniqueness
constraint* — a scope sentence and a usage prescription that contradict each other, and the thirteen
tests followed the second. The replacement is two statements, both observable: **`random` moves with
`--seed` and not with the clock; `unique` moves with `--now` and not with the seed.**

### D932

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M181_RUN_SCOPED_UNIQUE.md`</sub>

**`D932` — `unique like`'s cross-run distinctness is stated as probabilistic, and the others' as
guaranteed.** A permutation of a finite space cannot promise more: at capacity 10^6 and a few hundred
draws a run, two runs can land on a shared code. The unbounded members carry a true guarantee;
`unique like` carries the pattern's. Saying so is the whole lesson of the sentence being replaced.

### D933

<sub>cited from tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M181_RUN_SCOPED_UNIQUE.md`</sub>

**`D933` — `C81`/`C82`/`C113` are re-derived, not deleted.** Each keeps its `catches` sentence; the
discriminator becomes two-axis instead of one. A clause that asserted the defect as a property is
the strongest evidence that the property was believed, and deleting it would remove the record.

### D934

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/regression.mjs, tflw-tests/scripts/verify-second-run.mjs · lifted from `PLAN_M181_RUN_SCOPED_UNIQUE.md`</sub>

**`D934` — `D822` is amended on its own terms, not overruled.** It refused an accumulated-state guard
priced at *"eight consecutive full-gate rounds"*, taken from `M154g-06`'s loop. The condition
reproduces in **two** runs, and in two runs of **one file**. The guard `D822` refused is not the
guard now available, and the amendment says so in place.

### D935

<sub>cited from tflw-tests/CONTRIBUTING.md · lifted from `PLAN_M181_RUN_SCOPED_UNIQUE.md`</sub>

**`D935` — the tickets accumulation is filed, not absorbed.** It is not a `unique` defect and the
repair is a different one (a test scoping itself to a seeded agent). Absorbing it would let this
milestone's own scope grow past what it measured. Its diagnostic naming a token expiry instead of
the count is filed with it.

### D936

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M182_WAIT_UNTIL_HONESTY.md`</sub>

- **`D936` — a `RuntimeError` raised while evaluating a poll's condition is a poll that did not
  satisfy, not a failed step.** `execWaitUntilApi` catches it, records it as that poll's message,
  and keeps polling to its own deadline. The wait then fails, if it fails, through the timeout exit
  it already has, so the detail reads `timed out after 5000ms (7 attempts): ` followed by the exact
  matcher text — naming the expiry *and* the shape where it named only the shape.

  **The cost is stated rather than hidden:** an author who writes `has count` against a body that
  will never be an array now waits the full budget instead of failing in one poll. That is `D248`'s
  trade, taken the same way `D248` took it, and `D937` is what buys it back.

  **Scope, declared not widened (`D896`):** only `execWaitUntilApi`. `expect` outside a wait keeps
  throwing immediately — there is no second observation there, so there is nothing to be patient
  for.

### D937

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M182_WAIT_UNTIL_HONESTY.md`</sub>

- **`D937` — `wait until api` gains `M125c`'s progress line, on `M125c`'s own threshold and guard.**
  `SPECULATIVE_DIAGNOSIS_MS = 3000`, spoken once, only when `budget > 3000 * 2`, stderr only, no
  event in the stream (`C4`/`B3-05`), never buffered. The line names what the locator line names:
  the target, how long it has waited, why the last poll did not satisfy, and how long it will keep
  going.

  **The measured consequence, which the acceptance clause has to carry:** this repository sets
  `defaults: timeout wait 5s`, and `5000 > 6000` is false, so **the dogfood suite's own waits stay
  silent**. `M182a`'s acceptance test must set a longer `timeout wait` explicitly or it will assert
  the absence of a line under a budget that could never produce one — `M141`, an instrument never
  pointed at its corpus.

### D938

<sub>cited from tflw-tests/apiV2/src/admin-users/admin-users.controller.ts, tflw-tests/tests/api/admin/tickets.tflw · lifted from `PLAN_M182_WAIT_UNTIL_HONESTY.md`</sub>

- **`D938` — `PLAN_LIFECYCLE` L1 decision 3 is amended, not overruled, and not in `UsersController`.**
  That decision's reason was scope ("in this plan"), not principle, and it deferred admin user
  management to *"§ Future directions"* — **a parking lot whose five ranked items do not contain
  it.** The deferral pointer is dangling and has been since the plan was written; recording that is
  half of why this amendment is written down rather than assumed.

  The route lands in its **own admin module**, the shape `load-admin` already established, so
  `UsersController`'s self-service invariant stays literally true and its comment stays correct.

### D939

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/tests/api/admin/tickets.tflw · lifted from `PLAN_M182_WAIT_UNTIL_HONESTY.md`</sub>

- **`D939` — the test mints its own agent, and dave stays.** AGENT_B is not deleted from the seed:
  it is still the successful assignee nowhere else, it is still what two other tests in the file
  authenticate as for their `409` and `404` paths, and deleting a seeded fixture to prove a
  different point is how a grader silently stops finding things (`M181d`'s own rule).

### D940

<sub>cited from tflw-tests/tests/api/admin/tickets.tflw · lifted from `PLAN_M182_WAIT_UNTIL_HONESTY.md`</sub>

- **`D940` — the file header's discipline paragraph is amended in place and quotes itself.** It
  claims the count is *"an exact, order-independent count no matter what order these tests execute
  in"*. Every word is true **within a run**, which is exactly the shape `D933` was written for: the
  sentence asserted the defect's boundary as if it were the whole boundary. Re-derived, not deleted.

### D943

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M183_UNHELD_RECORDS.md`</sub>

**`D943` — a pending citation is declared, and the declaration expires.** The sibling's
`verify:provenance` accepts an identifier that does not yet resolve **only** when it is declared
pending with the pull request that will land it. A declaration whose pull request has merged, or
that names no open pull request, is a **red** — the tolerance may not outlive its cause. Without
the expiry this is a hole in a gate in a public repository.

### D944

<sub>cited from tflw-tests/scripts/verify-notation-parity.mjs · lifted from `PLAN_M183_UNHELD_RECORDS.md`</sub>

**`D944` — the two grammars are compared by a property, not by their outputs.** Per `D866`:
comparing what the two implementations *emit* is what already agreed with itself while both were
wrong. The assertion goes where both grammars are readable at once, and it asserts the rule a
third time in a form that is not either implementation.

### D948

<sub>cited from tflw-tests/scripts/verify-notation-parity.mjs, tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M183_UNHELD_RECORDS.md`</sub>

**`D948` — the parity assertion imports both implementations; `D711` is untouched.** That decision
refuses a *shared reading* — *"a shared implementation would agree with itself"* — and what is
shared here is the **assertion**, not the reading. `refresh-sibling-citations.mjs` and
`verify-provenance.mjs` still compute the grammar twice and still do not call each other. The
self-test in the sibling's gate imports tflw's `collectCitations` in order to *contradict* it, and
it can only do that by holding both. The dependency it adds is on the sibling **checkout**, which
this gate already hard-fails without (`M131-03`), so it adds no new precondition either. Written
down because a later reader will meet the import before the reason.

### D949

<sub>cited from tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M183_UNHELD_RECORDS.md`</sub>

**`D949` — the sibling converges onto tflw's product-fence rule, not the reverse.** §3.2's
argument, and the same direction `M171d` took for `RANGE`. The deciding fact is that a demand the
pin structurally cannot satisfy has no clearing edit in either document, while a citation the pin
omits is a dead pointer and `D860` already answers those.

### D950

<sub>cited from tflw-tests/scripts/verify-notation-parity.mjs · lifted from `PLAN_M183_UNHELD_RECORDS.md`</sub>

**`D950` — the refresher's per-file resolution moves into the shared grammar module, and the two
readings stay two.** §3.3. What moves is twelve lines of pure text handling that never needed a
network; what does not move is either side's reading. Proof obligation, not opinion: the pin
`refresh-sibling-citations.mjs --from-checkout` writes must be **byte-identical** before and after
the extraction. That is `D865`'s artefact diff, which `D866` names as one of the two admissible
third statements — so this stage gets both of them.

### D951

<sub>cited from tflw-tests/scripts/verify-notation-parity.mjs · lifted from `PLAN_M183_UNHELD_RECORDS.md`</sub>

**`D951` — the property's input is a construction enumeration, and every construction must be
load-bearing.** A generated corpus is what §3.1 shows is needed, but a list of hand-written strings
is a fixture, and `M168`'s finding is that a fixture default hides the construct. The control is
drop-one: removing any single construction from the list must change what the property can detect,
demonstrated by mutation rather than asserted. A construction that no mutation needs is deleted,
not kept for completeness.

### D952

<sub>cited from tflw-tests/scripts/verify-notation-parity.mjs · lifted from `PLAN_M183_UNHELD_RECORDS.md`</sub>

**`D952` — `M183c` widens the parity gate that exists; it does not add one beside it.** §3.4.
`verify-notation-parity.mjs` already holds the two grammars together at the pattern layer, in CI,
with an exercise-checked exemption map. A second gate asserting an overlapping claim is `D489` —
two hand-maintained copies of one fact, which drift silently — and it would be introduced by the
milestone whose subject is records nothing holds. The reading-layer assertion goes **into that
file**, beside the pattern-layer one, sharing its fixture discipline.

### D954

<sub>cited from tflw-tests/scripts/lib/reach.mjs, tflw-tests/scripts/lib/tflw-bin.mjs, tflw-tests/scripts/lib/tflw-provenance.mjs · lifted from `PLAN_M184_REFRESH_IS_LOCAL.md`</sub>

**`D954` — the refresh is a local act on every machine, and `refresh-tflw` is the only way to
perform it.** No tarball is carried between machines by any mechanism. This is the user's proposal
adopted verbatim; `D953` is what makes it true rather than aspirational.

### D955

<sub>cited from tflw-tests/.gitignore, tflw-tests/scripts/lib/tflw-bin.mjs, tflw-tests/scripts/lib/tflw-provenance.mjs +2 more · lifted from `PLAN_M184_REFRESH_IS_LOCAL.md`</sub>

**`D955` — a branch refresh marks itself, and the mark is not `commit`.** `D737` governs what the
build could *observe*; this records what the packer was *told*. A `'released'` grader may refuse a
build carrying it. Same shape as `--from-checkout`'s `local: true` in
`refresh-sibling-citations.mjs` (`D865`), and adopted on that precedent rather than on preference.

### D956

<sub>cited from tflw-tests/scripts/lib/tflw-bin.mjs, tflw-tests/scripts/verify-tflw-resolution.mjs · lifted from `PLAN_M184_REFRESH_IS_LOCAL.md`</sub>

**`D956` — the announce line names the artifact it resolved, or it stops claiming one.** §1.2. The
current wording is a category label read as a provenance claim. Either the line verifies the
installed entry against `vendor/*.tgz` and says so, or it says "the default entry" and leaves the
tarball out of a sentence that is not about it.

### D961

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/tests/api/admin/tickets.tflw +1 more · lifted from `PLAN_M187_A_WAIT_OUTLIVES_ITS_CREDENTIAL.md`</sub>

**`D961` — a poll is a request, and a `401` on it is refreshable on the same terms as a step's.**
`P#99a`'s eligibility rule is reused unchanged: `ctx.sessionNames` non-empty, opted-in sessions
re-established in declared order, the refresh's evidence steps in the report. Nothing about *which*
credentials the runtime can renew changes; only the set of request sites that ask.

### D962

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/tests/api/identity/token-expiry.tflw · lifted from `PLAN_M187_A_WAIT_OUTLIVES_ITS_CREDENTIAL.md`</sub>

**`D962` — the arming rule: at most one refresh per run of consecutive `401` polls.** A wait starts
armed. A `401` poll while armed refreshes and disarms; any poll that is *not* `401` re-arms. So a
30 s wait over a 5 s TTL refreshes at each expiry — every re-arm is a poll that proved the new
credential worked — while a permanently-bad credential refreshes once and then times out on its own
deadline. `P#99a`'s *exactly once* per step is the same bound expressed for a site that makes one
request; a wait makes many, and *once per step* would leave a wait longer than two TTLs exactly as
dead as today after its first refresh. *Once per expiry* is the bound that means the same thing.

### D963

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M187_A_WAIT_OUTLIVES_ITS_CREDENTIAL.md`</sub>

**`D963` — a failed re-establish does not end the wait, and the timeout exit says what happened.**
`D936` gave the wait one failing exit, the timeout, so that every failure carries the `timed out
after …` prefix; a failed refresh keeps that. The evidence step already records the failed
re-establish. What changes is the timeout message when the last poll was a `401`: it names the
status and the refresh count — `timed out after 5000ms (7 attempts): last poll 401 after 1 session
refresh; has count …` — because otherwise the report has the truth in an evidence row and the step's
own line still blames the matcher, which is the exact complaint `M181-02` filed.

### D964

<sub>cited from CHANGELOG.md, tflw-tests/tests/api/identity/token-expiry.tflw · lifted from `PLAN_M187_A_WAIT_OUTLIVES_ITS_CREDENTIAL.md`</sub>

**`D964` — the refresh's evidence is the wait's, reported before the wait's result.**
`execWaitUntilApi` returns `refreshSteps: StepResult[]`; the `WaitUntilApiStmt` case pushes them
before `waited.result`. Chronology in the report, and no second owner for the steps. Metrics: the
re-establish's own round-trips go to `ctx.metricsSink` exactly as `refreshSessions` already sends
them (`M146b`), and the wait's `billFrom` is untouched — a wait step is not an endpoint sample.

### D965

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M187_A_WAIT_OUTLIVES_ITS_CREDENTIAL.md`</sub>

**`D965` — the boundary is stated once, in §5.5, and cross-referenced from §3.3.** Not built
around. The refused alternative is recorded here so it is not re-proposed: a `refresh` sub-block
inside `wait until api` that runs a login and re-captures. It would be a second credential concept
with all five surfaces of the first, and every case it serves is served by declaring the login as a
`session` — which is what `session` is for.

### D966

<sub>cited from tflw-tests/tests/api/identity/token-expiry.tflw · lifted from `PLAN_M187_A_WAIT_OUTLIVES_ITS_CREDENTIAL.md`</sub>

**`D966` — the dogfood wait starts with a dead cached token, which is the common case and not a
compression of it; the app gains no knob to stage the rare case.** The first draft of this decision
called the sleep-then-wait shape a stand-in for a mid-wait crossing. §1's correction reverses that:
a wait whose *first* poll meets an expired session credential is what a long suite produces in
its last minutes, and the test stages it against the real TTL, the real `401` body and the real
re-login. The mid-wait crossing — two expiries inside one wait, the arming rule's own subject — is
the corner, and it is the fixture test's, where a TTL can be 200 ms and the assertion counts
logins. Measured for the record: nothing in `apiV2` takes longer than 5 s to become true — jobs run
150 ms stages (`STAGE_DELAY_MS`), SLA breach is 1500 ms (`SLA_WINDOW_MS`), every dogfood wait
passes inside 2 s — so staging the corner on the real app would need a `delayMs` on `POST /jobs`
or a tunable SLA window, API surface added so one test can exist. Refused. **What the dogfood does
not show is stated**: no dogfood wait crosses an expiry mid-flight.

### D968

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/discover-mutation-kills.mjs +3 more · lifted from `PLAN_M188_THREE_ROWS_THREE_KINDS_OF_EVIDENCE.md`</sub>

**`D968` — `kill-detail.json` is produced by the sweep, provenance-stamped per mutation, and the
gate counts what is still hand-authored.** The current 16 entries stay as they are — regenerating
them is a ~50 h census that would re-derive 294 relations `M176e` already made falsifiable from
their own fields. The row is **deferred**, trigger: the next census, at which the gate's
hand-authored count is expected to reach 0 and the row closes or reopens on what the producer
finds.

### D969

<sub>cited from tflw-tests/tflw-acceptance/evidence/M154h-01/README.md, tflw-tests/scripts/discover-mutation-kills.mjs, tflw-tests/scripts/lib/kill-detail.mjs · lifted from `PLAN_M188_THREE_ROWS_THREE_KINDS_OF_EVIDENCE.md`</sub>

**`D969` — a transcript is a debugging aid, not evidence; the sweep is the evidence.** Once the
producer writes the file from the grader's table, the source is the sweep, reproducible from the
mutation registry plus the tflw sha `run-meta.json` records — ~93 s to re-derive one entry.
Transcripts stay in `~/.tflw-mutation/transcripts`, untracked and allowed to be perishable; they
carry the box's home path and committing them would need a scrubber for a file whose only value
over re-running is 93 s.

### D970

<sub>cited from tflw-tests/tflw-acceptance/evidence/M154h-01/README.md, tflw-tests/tests/mixed/storefront.tflw · lifted from `PLAN_M188_THREE_ROWS_THREE_KINDS_OF_EVIDENCE.md`</sub>

**`D970` — `M154h-01` closes on the retained artifact, and `M162a` §8.6 is its structural fix.**
The mechanism (§1) is filed with a reproduction the ledger can point at. Nothing new in the runtime
or the app is needed to close it; what the round adds is the assertion that makes the ordering
explicit, and the words.

### D971

<sub>cited from tflw-tests/tflw-acceptance/evidence/M154h-01/README.md, tflw-tests/tests/mixed/storefront.tflw · lifted from `PLAN_M188_THREE_ROWS_THREE_KINDS_OF_EVIDENCE.md`</sub>

**`D971` — evidence that cannot be regenerated is archived in the repository that owns the test;
evidence that can be is not.** `tflw-acceptance/evidence/<row>/`, README states the bar. The
complement of `D969`: a sweep can be re-run, a CI race cannot. Content is seed data — no host path,
nothing to scrub — and the directory is not read by any gate, so it can never become `M176-05`.

### D972

<sub>cited from tflw-tests/tests/mixed/storefront.tflw · lifted from `PLAN_M188_THREE_ROWS_THREE_KINDS_OF_EVIDENCE.md`</sub>

**`D972` — the app's post-success reset is not changed.** A user who enters a second review inside
the 77 ms a POST takes loses it; no user does. Stated so it is not re-found as a defect.

### D974

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml +6 more · lifted from `PLAN_M189_REACHED_BUT_NOT_ASSERTED.md`</sub>

**`D974` — reach is measured, not judged.** Whether a surviving mutation's lines are executed
by any plant is a fact one instrumented roster run produces, so it is produced, stamped, and
re-runnable after every census. The judgement that remains — asserted or not — is confined to
the reached set and lives in a hand table a gate holds equal to the measured set.

### D976

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/lib/reach-verdicts.mjs · lifted from `PLAN_M189_REACHED_BUT_NOT_ASSERTED.md`</sub>

**`D976` — deepening is bounded and each repair carries its own kill.** Eleven constructs, each
verified by a hand mutation reddening its plant, recorded in the row. The census (`M190`) is
the second witness, not the first.

### D977

<sub>cited from tflw-tests/CONSTRUCTS.md · lifted from `PLAN_M189_REACHED_BUT_NOT_ASSERTED.md`</sub>

**`D977` — the registry widens in tflw, with a control per entry.** A runtime mutation the
census needs is also a control tflw's suite needs; the two are one artefact under one rule
(`D840`). Only never-red constructs with no candidate qualify.

### D979

<sub>cited from tflw-tests/scripts/discover-mutation-kills.mjs · lifted from `PLAN_M189_REACHED_BUT_NOT_ASSERTED.md`</sub>

**`D979` — findings are filed when found.** `M189-01` at scoping; the triage bins at the end of
`M189a`; each open until a milestone closes it on evidence.

### D980

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/discover-mutation-kills.mjs, tflw-tests/scripts/lib/mutation-covers.mjs · lifted from `PLAN_M190_THE_RE_CENSUS.md`</sub>

**`D980` — a census is one directory, and a new census is a new one.** The matrix keys a verdict
by mutation id; a resume treats any recorded id as settled. Two censuses against different
rosters and registries in one file would settle the new by the old. `M190` runs in
`~/.tflw-mutation-m190` on the box, from an empty matrix, and the `M164` directory is left as it
is until the committed artefacts are replaced. `--remeasure` stays what it is for: a roster
that changed *within* a census.

### D981

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/mutation-covers.mjs · lifted from `PLAN_M190_THE_RE_CENSUS.md`</sub>

**`D981` — the nine run first, alone, in the same census.** The sweep's order is the registry's,
and a ten-hour run whose most informative answer arrives at hour six is run in the wrong order.
`--only <the nine>` writes rows into the same matrix under the same baseline and does not shrink
`run-meta`'s denominator (the script keeps `allCandidates` apart from what one invocation runs),
so P1 is the first chunk of the census, not a rehearsal for it.

### D984

<sub>cited from tflw-tests/CONSTRUCTS.md · lifted from `PLAN_M190_THE_RE_CENSUS.md`</sub>

**`D984` — the artefacts are replaced whole, in one sibling PR.** `kill-matrix.jsonl`,
`kill-detail.json`, `census-shape.json`, `run-meta.json`, `reach.json` and any verdict rows the
two-way gate demands land together, with `COVERS` extended for every new assertion kill and
`CONSTRUCTS.md`'s eleven graded a second time in their own table. Two censuses are never merged;
the old one is the git history.

### D985

<sub>cited from SPEC.md · lifted from `PLAN_M192_TFLW_UI.md`</sub>

**`D985` — the file is the only truth and the page is a projection of it.** No GUI-owned format,
no export step, no state the file cannot hold. Every edit the page will ever make is an AST edit
written back by span edits (`migrate.ts`'s shape), normalised by `M191`'s `format`; a printer is
needed only to *insert* a node with no span, and is grown one node kind at a time when slice 2
first needs one (`D994`).

### D988

<sub>cited from SPEC.md · lifted from `PLAN_M192_TFLW_UI.md`</sub>

**`D988` — the dogfood is the green condition and the fixture corpus is the CI gate.** The page
is measured against 106 graded constructs before it ships, in the arrangement it will be used
in (box, tunnel, headless), by a browser gate that reads the report directory as its oracle.

### D990

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/discover-mutation-kills.mjs +2 more · lifted from `PLAN_M190B_CONTENDED_KILLS.md`</sub>

**`D990` — an `assertion` kill is recorded only after the plant is re-run alone on the restored
tree.** After `revertMutation`, if the roster's red set has any plant with a tally and a false
clause, the sweep refreshes the vendored build and runs `verify-construct-acceptance.mjs --only
<those plants>` with nothing mutated. A plant that is red *unmutated* is `contended`: its entry
keeps the mutated run's clauses and gains `control: { unmutated: 'red', failed: [...], at }`; a
plant green unmutated gains `control: { unmutated: 'green', at }`. Contended plants leave the row's
`killed` list and enter `contended`; a mutation whose reds are all contended is `survived` with the
list, and its detail block is kept (kind `contended`) so the evidence is in the artefact. Refusals
and `held` get no control — a check-time refusal is deterministic and a held clause proves nothing
either way.

### D991

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/discover-mutation-kills.mjs, tflw-tests/scripts/lib/box-contention.mjs +1 more · lifted from `PLAN_M190B_CONTENDED_KILLS.md`</sub>

**`D991` — the sweep refuses to start or to close a window beside a tenant with work in flight.**
Before the baseline roster and inside `closeWindow` before the re-roster, the sweep reads
`statsctl tenants` and `statsctl check --for tflw:load`. It refuses — exit 75, matrix untouched and
resumable — when a `gpu-render` tenant's queue is non-empty, an `llm`/`moe` tenant is running, or
`psi_mem_full60 ≥ 1.0`. The lock being held is not a reason (the sweep's own lease holds it). On
Linux with no `statsctl` it refuses too — the box has one, and a box without it is not the box; on
macOS the gate is skipped with a printed line (the sweep never runs there for real). Strict at the
two points the plan can afford to stop; mid-window the per-kill control of `D990` is the measure.

### D992

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/lib/exec-argv.mjs +1 more · lifted from `PLAN_M190B_CONTENDED_KILLS.md`</sub>

**`D992` — `exec.mjs` refuses a command whose last token is `&`.** The refusal names the rule: a
detached run takes its lease on the box, never through the driver. The trailing-pipeline trap is
not turned into a refusal here — a `| tee` is sometimes wanted and the false-green is the exit
status, which `bash -c` with `pipefail` would change for every caller; that is its own row if it
is ever taken.

### D993

<sub>cited from tflw-tests/scripts/lib/kill-detail.mjs · lifted from `PLAN_M190B_CONTENDED_KILLS.md`</sub>

**`D993` — `contended` is the fifth kind, derived from fields.** `deriveKind`: asserted, failed
non-empty, `control.unmutated === 'red'` → `contended`; the reader prints it beside the other
four and the two-way `COVERS` gate excludes it (a contended relation must not be labelled).

### D994

<sub>cited from SPEC.md, tflw-tests/scripts/verify-fmt.mjs · lifted from `PLAN_M191_TFLW_FMT.md`</sub>

**`D994` — `fmt` is a formatter over tokens, not a printer over the AST.** Tokens in, the same
tokens out in the same order, only the whitespace between them decided by rules, comments kept
where they are. No AST change, no trivia in nodes. The printer waits for the first real insertion
(`M192` slice 2) and grows one node kind at a time. The GUI's write-back is span edits until then,
the way `migrate.ts` and `reuse.ts` already write.

### D996

<sub>cited from tflw-tests/scripts/verify-fmt.mjs · lifted from `PLAN_M191_TFLW_FMT.md`</sub>

**`D996` — comments never move relative to code, and take their indentation from it.** A comment
line stays a line; it takes the next code line's indent, except directly before a dedent, where it
keeps the block it closes; a trailing comment gets two spaces before `#`; comment text is never
touched, and a `#` inside a string is not a comment (the lexer already knows).

### D997

<sub>cited from CONTRIBUTING.md, SPEC.md, tflw-tests/CONTRIBUTING.md +3 more · lifted from `PLAN_M191_TFLW_FMT.md`</sub>

**`D997` — three surfaces, one function; both corpora reformatted in the round.** `tflw fmt
[paths…]` writes in place and names what changed, `--check` writes nothing, lists what would
change, exit 1; the LSP answers `textDocument/formatting` with the same function (format-on-save
in VS Code with no extension code); `tflw fmt --check` runs in both CIs. The sibling's 261 files
and tflw's 4 are reformatted in this round's own PRs, because a formatter whose corpus fails its
check is one nobody runs; the diff is whitespace by construction and the gate below is the proof.

### D1010

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M194_BOX_SWEEP.md`</sub>

- **D1010 — the registry is frozen at 371.** A mutation is registered only when a plan's green
  condition needs to prove a gate can go red; never one per construct. Decided by the user on the
  re-cut, on the ledger's evidence above. **The number said 372 until 2026-09-15 and was never
  measured**: 374 minus the two retirements S1a named, written down while S1a was also retiring a
  third (`shard-count-of-stale`). `M196` (D1021) added the first entry under this clause the
  same day — `a-window-need-not-be-a-frame`, 372 — which is what the freeze permits and the
  workflow comment now says without a number. `MUTATIONS.length` was 371 at every commit since tflw#212 (325 in
  `mutate.mjs`, 46 in `self-mutations.mjs`) and `sweep-box.sh` printed it on the first sweep it
  ran; a count carried in prose next to a program that prints the count is `D767`'s shape, and
  this line held it for a day. Corrected in the plan, `DECISIONS.md`, `ci.yml`'s comment and the
  workspace records in the same edit.

### D1011

<sub>cited from CONTRIBUTING.md, tflw-tests/scripts/regression.mjs, tflw-tests/scripts/verify-ui.mjs · lifted from `PLAN_M195_REGRESSION_GAP.md`</sub>

- **D1011 — the sweep is tflw's pre-merge dogfood, by rule.** A tflw milestone's close-out runs
  `npm run regression` on the box against the milestone's build (`exec.mjs run` syncs `../testFlow`
  and builds it, so the box run is against the branch, not the pin) and records the result in the
  plan ~~beside the mutation sweep's~~ — **and it is the only standing sweep** (amended at
  close-out, 2026-09-15: the user stopped `M194`'s deferred registry sweep at ~11 min — *"a lot of
  time consumption — we shall focus on writing better functional tests"* — and the ledger's
  evidence for the freeze, no earlier-milestone mutation ever surviving a later sweep, is
  evidence against the close-out sweep too. `npm run sweep` is a tool; `node scripts/mutate.mjs
  <milestone>` at authoring is what a milestone owes the registry). One line in tflw's CONTRIBUTING and one in the milestone
  template; ~20–40 min of box time per milestone. Chosen over (a) six phases with no rule — it
  costs nothing but saying what U7 did by accident — and over (c) cross-repo CI, which is the
  runner treadmill again (Docker on GitHub, four groups, 30-minute limits, a workflow taking a ref
  it does not take today).

### D1013

<sub>cited from tflw-tests/scripts/verify-ui.mjs · lifted from `PLAN_M195_REGRESSION_GAP.md`</sub>

- **D1013 — a hook's pair says it is a hook.** `M192-02`'s fix is a field, not a heuristic: the
  `test:start`/`test:end` a file hook emits carries `hook: 'before file' | 'after file'`, SPEC §13
  says so, and a consumer counts by the field. `tflw ui`'s `liveCounts` keys on it instead of the
  name; a test literally named `before file` counts as a test again.

### D1014

<sub>cited from tflw-tests/scripts/verify-ui.mjs · lifted from `PLAN_M195_REGRESSION_GAP.md`</sub>

- **D1014 — the stream is written as it arrives.** `M192-01`'s fix: `events.ndjson` is a sink the
  runner appends one line to per event, never a string built at the end, and the run's exit is the
  suite's verdict whatever the stream's size. The page's exit note (U7) stays: an exit the report
  cannot explain is still explained.

### D1015

<sub>cited from tflw-tests/scripts/verify-ui.mjs · lifted from `PLAN_M195_REGRESSION_GAP.md`</sub>

- **D1015 — a run owns `report/` whole.** `M192-03`'s fix: before writing, a run removes
  `findings.sarif`, `events.ndjson` and `assets/` from the directory it is about to write, so every
  member present afterwards is this run's. `report/runs/<id>/` kept by the page is untouched — it
  is a run's own directory already.

### D1016

<sub>cited from tflw-tests/scripts/regression.mjs, tflw-tests/scripts/verify-refactor.mjs · lifted from `PLAN_M195_REGRESSION_GAP.md`</sub>

- **D1016 — `refactor apply` is scripted against a copy.** The recorded objection was that it
  mutates the tracked corpus under human review; a phase that copies the corpus to a scratch
  directory, applies one suggestion `check` offers, and asserts `check` is still clean and
  `--tag smoke` still green mutates nothing tracked and answers *can it be applied at all*. The
  human review of *whether* to apply stays human.

### D1017

<sub>cited from tflw-tests/scripts/lib/lsp-client.mjs, tflw-tests/scripts/regression.mjs, tflw-tests/scripts/verify-lsp.mjs · lifted from `PLAN_M195_REGRESSION_GAP.md`</sub>

- **D1017 — `lsp-check` is a real client, not a mock.** A ~120-line stdio JSON-RPC client in the
  sibling's `scripts/lib/` — `initialize`, open every file in one corpus directory, expect zero
  diagnostics on the green corpus, a completion at one known site, a rename in a copy — because
  the unit suite already mocks the transport and the gap is the transport.

### D1018

<sub>cited from SPEC.md · lifted from `PLAN_M196_REUSE_FRAME.md`</sub>

- **D1018 — a window is offered only if it is a frame, judged by the checker's own walk.**
  `detectReuse` runs `checkResponseScopeInSteps` over the window's steps and drops any window it
  diagnoses. Not a start-eligibility heuristic in `reuse.ts` ("must open on `api`"): that would be
  a second statement of `TF039`'s rule, wrong the day `readsResponse` or the frame-opening set
  (`api`, `wait until api`, a malformed `api` head) changes, and a window opening on a
  value-subject `expect` is a legitimate frame the heuristic would refuse. One function, shared,
  exported from `checker.ts` for the purpose. The refusal `refactor apply` makes today
  (`B5-02`'s pre-write re-check) stays as the backstop it was.

### D1020

<sub>cited from tflw-tests/scripts/regression.mjs, tflw-tests/scripts/verify-refactor.mjs · lifted from `PLAN_M196_REUSE_FRAME.md`</sub>

- **D1020 — the sibling's phase applies to a fixpoint.** `verify-refactor.mjs` applies the first
  hint, re-runs `check`, and repeats until `check` offers none — bounded (a hint count that does
  not fall after an accepted apply fails the phase; a hard cap of 40 rounds), every refusal
  printed as today and **counted as a violation** (post-`M196`, a refused hint is a defect in
  the pass, not a fact to print). Then `check` clean over the copy, and `tflw run` over the union
  of every file any apply touched — the extracted actions execute against the stack. The phase
  prints the trajectory (`round n: RFxxx → action … ; k hint(s) remain`) rather than asserting a
  count, because each apply reshapes the next round's hints and the suite moves under it.

### D1022

<sub>cited from SPEC.md · lifted from `PLAN_M196_REUSE_FRAME.md`</sub>

- **D1022 — and the frame's other end** (found in S2, the fixpoint's first run). A window that
  *establishes* a response is not offered when a caller step after the window reads the response
  before the next establishing step: after extraction that step reads whatever response the
  caller had before the `call`, because a response never crosses out of an action. `check` is
  clean over the result — the caller's frame is `established` by an earlier `api` — so the run is
  the only thing that sees it: every one of ten hints applied and checked clean, **10 of 78 tests
  red** (`M196-02`; `capture body.id as agentId` after `get profile v2(…)` reading the
  `/auth/register` response). `readsResponseAfter` in `reuse.ts`, over two predicates the
  checker exports so the three definitions of "establishes"/"reads" are one
  (`stepEstablishesResponse`, `stepReadsResponse`, with a parity test against the walk). A window
  that establishes nothing is offered whatever follows it — it leaves the caller's response as it
  found it (control test). This is what D1020 was for: one apply had passed for a whole day.

### D1023

<sub>cited from CONTRIBUTING.md, tflw-tests/scripts/lib/bundle-identity.mjs, tflw-tests/scripts/verify-contributing.mjs · lifted from `PLAN_M196_REUSE_FRAME.md`</sub>

- **D1023 — the `M195` rule's gate line carries `TFLW_BIN`.** `M196-01`, found when S1's first
  measurement did not move: the sibling's `regression.mjs` resolves the *released* tflw (its
  vendored tarball) unless `TFLW_BIN` names another entry, `M195`'s rule never set it, and
  `M195`'s own close-out sweep graded `main@de62bee` packed into `vendor/` — the log's first line
  says `tflw[released] … <- default (the vendored tarball)`. The gate line is now
  `TFLW_BIN=$PWD/packages/cli/dist/cli.cjs npm run regression --prefix ../testFlow-tests`, the
  guard's `ABSENT_FROM_CI` row holds it, and the bullet says what the first printed line must
  read (`<- TFLW_BIN`) for a close-out run to count. The sibling's driver is not changed: it
  syncs and builds `../testFlow`, and the prefix names that build.

### D1024

<sub>cited from SPEC.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/lib/stack-ports.mjs +5 more · lifted from `PLAN_M197_PARALLEL_SWEEP.md`</sub>

- **D1024 — a config URL may name a non-secret environment override with the literal as its
  default.** `api [service] env NAME default "<url>"`, `web env NAME default "<url>"`,
  `authorized target env NAME default "<url>" reason "…"`. Resolved once at config load
  (`resolveConfig`, from `environ`): the variable's value when set and non-empty, the literal
  otherwise; validated exactly as the literal is (absolute URL, `allow hosts`, `TF0xx` as today).
  **Not a secret** — never registered with the redactor, which is the whole reason it is not
  `env()`; the SPEC says so beside `env()`'s taint rule. No `require env` needed (the default
  makes it optional), so `TF077` does not apply. The bare literal form is unchanged.

### D1025

<sub>cited from tflw-tests/cli.mjs, tflw-tests/scripts/lib/stack-ports.mjs, tflw-tests/tflw-acceptance/load-door/tflw.config +1 more · lifted from `PLAN_M197_PARALLEL_SWEEP.md`</sub>

- **D1025 — the stack takes the same names.** `docker-compose.yml` publishes
  `${TFLW_PORT_API:-4001}`, `${TFLW_PORT_INVENTORY:-4002}`, `${TFLW_PORT_WEB:-8090}`,
  `${TFLW_PORT_WEB_ADMIN:-8091}`, `${TFLW_PORT_MTLS:-8443}` (+1, +2); `cli.mjs start` passes the
  environment through and prints the ports it bound. A bare `node cli.mjs start` is unchanged.
  The suite's config derives its URLs from the same numbers via D1024, and every script or
  helper that names a port reads the variable with the same default — one vocabulary, stated in
  `scripts/lib/stack-ports.mjs` and read by everything else.

### D1026

<sub>cited from CONTRIBUTING.md, tflw-tests/scripts/lib/parallel-groups.mjs, tflw-tests/scripts/regression.mjs · lifted from `PLAN_M197_PARALLEL_SWEEP.md`</sub>

- **D1026 — per group, four fixed stacks, CI's partition.** `regression.mjs --parallel-groups`
  runs the four `PHASE_GROUPS` as four child processes of `regression.mjs --group <g>`, worker
  `k` with `COMPOSE_PROJECT_NAME=tflw-<g>` and ports offset by `100·k`. Not a pool: the partition
  is the one CI runs and the guards hold, and a box result reads leg-for-leg against a CI leg.
  The serial run stays the default; `--parallel-groups` is the box's mode, named in tflw's
  CONTRIBUTING gate line.

### D1028

<sub>cited from tflw-tests/scripts/lib/parallel-groups.mjs · lifted from `PLAN_M197_PARALLEL_SWEEP.md`</sub>

- **D1028 — one summary.** The parent prints each worker's phase lines as they arrive, prefixed
  by group, then one `=== regression summary ===` in `PHASES` order with the group each ran in,
  the four stacks' wall, and the sweep's wall; exit non-zero if any worker did. The partition
  guard and `verify:sweep-size` are unchanged — the number of phases is still printed, never
  written.

### D1030

<sub>cited from SPEC.md, tflw-tests/tflw-acceptance/security/tflw.config · lifted from `PLAN_M197_PARALLEL_SWEEP.md`</sub>

- **D1030 — a document source may name its service** (found in S2's proof run, prediction 3).
  `matches schema "X" from <service> "path"`, `seed openapi <service> "path"` and `seed spider
  <service> "path"` resolve a
  relative source against the named `api` service's base, the shape `api <service> GET /path`
  has; an unknown name is the step's own unknown-service diagnostic. `contract.ts` had
  documented *"a non-default service's document needs an absolute URL — a deliberate
  minimal-scope limitation"*, and that limitation is exactly why three test files and the
  security corpus's crawl wrote `http://localhost:4001/openapi.json` beside a config that
  declared `api root`: the override cannot reach a literal inside a test, so the literal had to
  stop being necessary.

### D1031

<sub>cited from SPEC.md · lifted from `PLAN_M197_PARALLEL_SWEEP.md`</sub>

- **D1031 — a relative `token url` resolves against the default `api` base** (same run). The
  `oauth2` sessions in `tflw.config` carried `token url "http://localhost:4001/v1/oauth/token"`
  — a `Value`, so `env()` could have varied it and would have redacted it (§0). A step path's
  rule applied to it removes the literal instead of parameterising it.

### D1032

<sub>cited from SPEC.md, tflw-tests/scripts/lib/parallel-groups.mjs · lifted from `PLAN_M197_PARALLEL_SWEEP.md`</sub>

- **D1032 — `TFLW_SOURCE_ROOT` names the SARIF root when a run has no `.git` of its own** (found
  by the third full run, the only red left). A result anchors repo-relative, and the root is found
  by walking up to `.git`; from a worker copy the walk lands on the real repository and every URI
  begins `.regression-workers/<g>/`, which `sarif-acceptance` refuses — correctly, D405's own
  rule. A worker sets the variable to its tree; a value that is not a directory is ignored.

### D1033

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/lib/reach-verdicts.mjs · lifted from `PLAN_M198_THE_DRAWDOWN.md`</sub>

- **D1033 — a verdict moves by a hand kill, recorded in the entry.** `reach-verdicts.json`
  gains a third verdict, `asserted`, carrying `{plant, mutation applied, red line, at}` — the
  same four facts `CONSTRUCTS.md`'s hand-kill table carries, so `verify:reach-verdicts` can
  assert the two agree. No census re-measures the id: `kill-matrix.jsonl` keeps saying
  `survived` for these rows, truthfully — it is the record of a sweep that ran on 09-13, and the
  gate's sentence about it (`read:mutation-matrix`) says the reach verdicts are the newer fact.
  Where an honest plant cannot be written, the verdict becomes `out-of-reach-by-design` **with the
  reason in the entry** — the bin shrinks by reclassification only through a sentence a reader
  can dispute.

### D1035

<sub>cited from tflw-tests/tflw-acceptance/conformance/arrival-server.mjs · lifted from `PLAN_M198_THE_DRAWDOWN.md`</sub>

- **D1035 — the arrival server grows the routes the plants need, never apiV2.** A route whose
  answer flips after N ms (`/after/:ms`), one that always fails (`/always-500`), one that records
  the CSRF header by verb. apiV2 is the *target*; the arrival server is the *instrument*, and an
  instrument route can be as artificial as the plant needs (`D745`'s split).

### D1042

<sub>cited from tflw-tests/tflw-acceptance/load-door/README.md · lifted from `PLAN_M200_UI_AUTHORING.md`</sub>

**`D1042` — the landing page is four doors, and a door is a kind of work.** `API`, `BROWSER`,
`LOAD`, `SCANS`. It answers *what am I here to do*, which is the only surface tflw has ever had
that tells a newcomer what the tool is for; it then offers open-a-project or create-one. The
door decides where you land and what the "new test" button scaffolds, and **nothing else**.

### D1044

<sub>cited from tflw-tests/tflw-acceptance/load-door/README.md, tflw-tests/tflw-acceptance/load-door/browser-contrast.tflw, tflw-tests/tflw-acceptance/scan-door/mixed.tflw · lifted from `PLAN_M200_UI_AUTHORING.md`</sub>

**`D1044` — a panel is earned by a construct, not granted by a door.** Inside a project every
test shows the panels its own source earns. Add a `threshold` to an API test and the workload
panel appears on that test, in whatever mode you are in. Nothing is hidden by the door you came
through, so a mixed file — which is every real file — is never shown in thirds.

### D1060

<sub>cited from SPEC.md · lifted from `PLAN_M208_SECURITY_TRIAGE.md`</sub>

**`D1060` — `baseline "<file>"` joins the config dialect, and that is what gives triage a home.**
In `defaults` and per env, single-valued in each, resolved against `tflw.config`'s own directory,
with the `--baseline` flag overriding it. The baseline then *is* what the strip's rule's second
clause already describes — *a project fact that file resolves against* — so security triage gets a
tab **with the rule untouched**, which is the outcome `M206` `Q6` refused to buy by amending the
rule instead. Two properties are load-bearing and neither is free. **Single-valued**: one run grades
against one document, so an env's line *replaces* the `defaults` one rather than merging with it —
merging two accepted sets would need a rule nobody has written, and the failure mode of getting it
wrong is a build that is greener than the evidence. **`--baseline` wins**: the key is the committed
choice and the flag is this run's, which is what keeps a fresh `--baseline-write` output inspectable
before it is committed. A config key that a flag could not override would make the committed
document the only reachable one.

### D1087

<sub>cited from tflw-tests/tflw-acceptance/load-door/README.md · lifted from `PLAN_M212_COMPOSE_LEGIBLE.md`</sub>

**`D1087` — a new test and a new file are each created through one small dialog, built on the
pane's own builders.** A file needs a name before it can exist, and a guided start is worth more to
a newcomer than an empty shell. **The dialog constructs its AST through the same builders the
pane's controls use** — one construction path, not two. This clause is the whole of why the
decision is safe, because two construction paths is exactly how `.legacy` came to show another
example's placeholders.

### D1088

<sub>cited from tflw-tests/tflw-acceptance/load-door/README.md · lifted from `PLAN_M212_COMPOSE_LEGIBLE.md`</sub>

**`D1088` — `D1082`'s legacy form is retired, on its own stated expiry condition.** It was kept
because it was the only way to write a new test; it has not been that since `S2`–`S6`. Deleted, not
hidden — a collapsed 13-field form is still in the tab order.

### D1205

<sub>cited from tflw-tests/tflw-acceptance/load-door/README.md, tflw-tests/tflw-acceptance/load-door/browser-contrast.tflw, tflw-tests/tflw-acceptance/load-door/playback-and-plan.tflw +1 more · lifted from `PLAN_M224_LOAD_DOOR.md`</sub>

**`D1205` — a workload is an ordinary clause of a declaration, and any door that can hold one may edit it**

`D1044` has said since `M200` that **a panel is earned by the construct and never granted by the
door**. The workload row is the one place the product does the opposite: it grants the editor to
LOAD by name, and the grant is enforced by a link rather than by a rule.

### D1206

<sub>cited from tflw-tests/tflw-acceptance/load-door/README.md · lifted from `PLAN_M224_LOAD_DOOR.md`</sub>

**`D1206` — the language gains a workload replacement, mirroring the threshold one**

`Replacement` gains `{ kind: 'workload'; decl: number; node: Workload | null }`, and
`replaceWorkload` is `replaceThreshold` with the index dropped: a test carries at most one, so the
member takes no index, `null` removes it, and a node where there is none inserts under the header
at the place `insertInTest`'s workload branch already computes.

### D1207

<sub>cited from tflw-tests/tflw-acceptance/load-door/README.md · lifted from `PLAN_M224_LOAD_DOOR.md`</sub>

**`D1207` — an insertion anchor stops at the last line that belongs to the declaration**

`endOfTestText` and `endLineOf` walk back over **whitespace**. The line they need is the last one
that belongs to the declaration, and a comment block introducing the *next* declaration belongs to
neither the span's arithmetic nor to this test.

### D1209

<sub>cited from tflw-tests/tflw-acceptance/load-door/README.md · lifted from `PLAN_M224_LOAD_DOOR.md`</sub>

**`D1209` — region 2 is segmented by what the declaration earns, on every door**

The pane under the grip is the response box. A workload-bearing test earns a **plan** panel there —
the planned curve with the achieved run overlaid when one is comparable, which is `D1103`'s
*"planned with achieved overlaid in one frame is the picture a load tool exists to show"*.

### D1211

<sub>cited from tflw-tests/tflw-acceptance/load-door/README.md · lifted from `PLAN_M224_LOAD_DOOR.md`</sub>

**`D1211` — `load`'s vocabulary row**

```
load: {
  constructs: NEUTRAL + ApiStep + WaitUntilApiStmt,
  adds:       [+ request, + let, + wait until],
  sends:      true,
  plays:      true,
  dropsSubjects: api's set,
  scaffold:   'workload',
}
```

`constructs` is API's set and that is `TF033`'s doing rather than a copy: a workload may not sit
beside a browser step, so the body of a workload-bearing test is api steps and the neutral kinds.
The entry stops being the lie its own docblock admits to — *"their `constructs` describes a pane
that is not on the screen"*.

### D1212

<sub>cited from tflw-tests/tflw-acceptance/load-door/README.md · lifted from `PLAN_M224_LOAD_DOOR.md`</sub>

**`D1212` — ▶ states its cost, which is what keeps it from looking like `send`**

`D1168` gave ▶ to BROWSER and warned in the same docblock that *"offering both on one door would be
two gestures that look alike and mean different things"*. On LOAD they mean things that are very
different and look alike, so the control says which:

- `▶ run at this rate · ~2s` — the duration summed from the workload's own stages, for `ramp`,
  `hold`, `step` and `spike`;
- `▶ run at this rate · no clock` — for the two `iterations` shapes, **29 of the corpus's 85
  workload lines**, whose length nothing can predict. That is the existing form's own wording.

### D1213

<sub>cited from tflw-tests/tflw-acceptance/load-door/README.md · lifted from `PLAN_M224_LOAD_DOOR.md`</sub>

**`D1213` — the scaffold writes what is forced and what is measured, and refuses the rest**

`+ new test` on LOAD writes:

```
test "…"
  ramp to 5 users over 2s
  api GET /
  expect status equals 200
  threshold error rate is less than 1%
```

### D1214

<sub>cited from tflw-tests/tflw-acceptance/load-door/README.md · lifted from `PLAN_M224_LOAD_DOOR.md`</sub>

**`D1214` — `[hidden]` is honoured**

`styles.css` gains `[hidden] { display: none !important; }`. The attribute is the page's way of
saying *not now*, and a component's own `display` must not outrank it. §1.6 is one instance;
the rule is written once because the next one will not be found by measurement either.

### D1225

<sub>cited from tflw-tests/tflw-acceptance/load-door/playback-and-plan.tflw · lifted from `PLAN_M226_WORKLOAD_FOOTER.md`</sub>

**`D1225` — the footer is earned by the workload, not granted by the door**

The user asked for it *"for LOAD door"*. It is taken on the **construct** instead, because §1.2
says the construct is what predicts the need: a declaration carrying a workload has the tallest
editor on the page and the shortest sequence beside it, and that is true of a workload test opened
on the API door as well. This is `D1044` (*a panel is earned by the construct, never granted by the
door*) and it is the same axis `D1209` took for region 2's segment one round ago — including
where the gate goes, which is **on API**, so that it cannot pass for a door's reason
(`M223` `F`'s vacuity lesson).

### D1235

<sub>cited from tflw-tests/tflw-acceptance/load-door/playback-and-plan.tflw · lifted from `PLAN_M227_FOOTER_LEGIBILITY.md`</sub>

**`D1235` — the footer yields to a live playback region**

Found by the user on a populated BROWSER playback: the plan band sits above `PLAYBACK` and the
trace, and *a footer that is not the last thing is not a footer*.

### D1238

<sub>cited from tflw-tests/tflw-acceptance/scan-door/crawls.tflw · lifted from `PLAN_M228_SCANS_DOOR.md`</sub>

**`D1238` — a `crawl` is drawn and not built**

`OutlineCrawl` joins `OutlineHook | OutlineTest` in `FileOutline.declarations`, so the sequence and
the sidebar tree both draw it. Its rows are **read-only, and say why** — which is not a compromise
but this table's own written rule, from `DoorVocabulary.constructs`:

### D1239

<sub>cited from tflw-tests/tflw-acceptance/scan-door/mixed.tflw · lifted from `PLAN_M228_SCANS_DOOR.md`</sub>

**`D1239` — the authorization state is a region-2 segment, earned by the construct**

### D1254

<sub>cited from tflw-tests/scripts/verify-ui.mjs · lifted from `PLAN_M229_UI_REVIEW.md`</sub>

**`D1254` — `current` is a property of a run, not a run.**
`report/current` is the newest run copied, so the list drew one run twice. The newest row carries
the marker; there is no second row.

### D1262

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M230_M232_LEDGER_CLOSE.md`</sub>

**`D1262` — a body path segment may be quoted, and quoting is how a key that is not an identifier
is spelled.** `body."content-type"`, `body."0"`, `body.items[0]."unit price"`. Additive: no
spelling that parsed before parses differently, which is what the `1.0.0` freeze will require and
is free to take now. The AST is **unchanged** — a quoted segment is a `{ kind: 'prop' }` segment
like any other, so nothing downstream of the parser needed a branch.

### D1264

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M230_M232_LEDGER_CLOSE.md`</sub>

**`D1264` — `capture` and `{interpolation}` read the same path grammar, so they take the same
spelling in the same round.** This is the decision `M213-18` named as owed and did not take. The
alternative — widening `expect` alone — is refused for the reason `M169d5` records: *a rule spent
in one implementation and not the other lets parity agree with itself.*

### D1271

<sub>cited from tflw-tests/scripts/verify-ui.mjs · lifted from `PLAN_M230_M232_LEDGER_CLOSE.md`</sub>

**`D1271` — `files` is `artefacts`, and `listReports` says which tests a report holds**

`M213-19`. `ReportEntry.files` is the artefact list — `results.json`, `report.html`, `junit.xml` —
and the first consumer to read it as *the `.tflw` files this run executed* matched nothing,
silently. The carry is **a field name that is a category rather than a contract**.

### D1275

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M230_M232_LEDGER_CLOSE.md`</sub>

**`D1275` — the fmt gate's prose says what the walker does, because the walker cannot say what the prose does**

`M215-01`, second half, and it is **settled by measurement rather than preference**.
`verify-contributing.test.mjs:109` documents the gate as covering *"this repository's **tracked**
`.tflw` files"*; `verify-fmt-roundtrip.mjs:50` walks the filesystem. The symmetric repair — make the
walker git-aware — **cannot be taken**: `scripts/exec.mjs` rsyncs this tree to the box **without
`.git/`** and `verify:fmt-roundtrip` runs there (green in `M230`'s own batch).
`verify-corpora.mjs`'s `repoOrNull` docblock already states this: *"a corpus declared over the
tracked set has to be skipped by name there, not resolved to zero."*

### D1309

<sub>cited from CHANGELOG.md · lifted from `PLAN_M240_FIRST_FIVE_MINUTES.md`</sub>

**`D1309` — a door lands on the file with the most of what the door is about, and remembers
where you were.** `landingFor(door, project, remembered)` is a pure function: first visit lands on
the file with the most tests whose `lensesOfTest` includes the door's lens, ties broken by path;
later visits land on the file last opened under that door, read from
`localStorage['tflw.ui.<projectHash>.lastFile.<door>']` where `projectHash` is eight hex of an
FNV-1a over `ProjectView.root`, so two projects on one browser do not share a memory. (Amended in
`A` from SHA-256: `crypto.subtle` is asynchronous, and a landing resolved on a later tick paints the
rule's file and then jumps to the remembered one; the hash is a namespace, not a secret, and a
collision shares a memory the first rule already tolerates.) A file
that no longer exists falls back to the first rule. A door with nothing behind it renders
`EmptyDoor` **where the file's stage would be** — the strip and the Run, Auth and Config tabs stay,
because those are about the project and a door with nothing behind it still has runs to read (found
by two standing tests that open `#/api/run` on a project with no files) — one sentence and a
`+ new file` that opens the create dialog, which scaffolds for the door (`VOCABULARY[door].scaffold`,
`D1189`; the plan's `initArgv(door)` was the CLI's name for the same fact). Within the landed file, the first declaration that is a `test` is the landing
declaration; a file of hooks alone lands on its first hook (`M239-09`). Not taken: deterministic-only
landing (a reload drops you off your file), and a door index page.

### D1310

<sub>cited from CHANGELOG.md · lifted from `PLAN_M240_FIRST_FIVE_MINUTES.md`</sub>

**`D1310` — a directory with no `tflw.config` is a project that has not started, not an error.**
`GET /api/project` answers `{configured: false, root: <basename only>}`; `/api/reports` and the
tree answer empty; the page renders the existing init landing; every other route answers 409 with
one sentence until `init` has run. No response body carries an absolute path (`D1318` already says
so for errors; this extends it to the unconfigured shape). Not taken: refusing to start, and a
"not a project" screen whose only content is an instruction to leave.

### D1311

<sub>cited from CHANGELOG.md, tflw-tests/scripts/lib/ui-budgets.mjs, tflw-tests/tests/.tflw-ui/keyboard.tflw · lifted from `PLAN_M240_FIRST_FIVE_MINUTES.md`</sub>

**`D1311` — every control has a ring, three strips rove, five keys.**
*Amended by the build:* the DOM order stays sidebar-first. The app grid is `sidebar | grip | main`
with the door bar and run strip *inside* `main`, so the "no visual change" reorder the draft named
does not exist — the explorer is the page's left column and Tab reaching it first is visual order.
What the review measured (twenty-five presses to the pane) was the explorer's rows being stops,
and roving is what repairs that. The keys are one table (`shortcuts.ts`) read by two listeners —
`App` for the page's five and `ComposeDoor` for *save*, where the draft and its etag live — and by
the legend. Shift is ignored for a punctuation key, since `?` only arrives with it held. Every control, grips included, is focusable and
shows `:focus-visible` (the three `outline: none` rules go; grips draw the same ring as buttons).
`useRovingFocus(ref, orientation)` makes the door bar, the explorer and the tab strip one Tab stop
each with arrows inside. Five shortcuts on `App`: `Mod+S` save, `Mod+Enter` run file, `Mod+Shift+Enter`
run selection, `Mod+P` open file, `/` focus search; `?` opens the legend that lists them, and the
legend is also where every panel's `?` opens its short explanation. A shortcut never
fires while an input, textarea or `contenteditable` has focus except `Mod+S` and `Mod+Enter`. Not
taken: reachable-only, and shortcuts without roving (25 stops to the pane).

### D1312

<sub>cited from CHANGELOG.md, tflw-tests/scripts/lib/ui-budgets.mjs · lifted from `PLAN_M240_FIRST_FIVE_MINUTES.md`</sub>

**`D1312` — words at rest are budgeted per view, and the budget is a gate.** Excluding statement
text, file text and the reader's own data (test names, paths, counts): Compose 250, Auth 200, Run
150, Landing 120, measured from the rendered DOM's `innerText` after the view has painted. A
sentence that repeats per row draws once or never; permanent footers go; a tooltip is one sentence
of at most 90 characters; one `?` per panel opens the explanation with its docs link. Not taken:
`<details>` folds with no budget (the number drifts again on the next panel), and tooltips-only.

### D1313

<sub>cited from CHANGELOG.md · lifted from `PLAN_M240_FIRST_FIVE_MINUTES.md`</sub>

**`D1313` — product text carries the reason or a docs link, never the record's identifier.**
Runtime strings that reach a report, the page's rendered text and attributes, and `tflw --help`
carry no `M<n>`, `D<n>`, `§`, `SPEC.md`; where a reader needs the long form, the string ends in a
docs URL. Comments and `DECISIONS.md` are untouched. The gate walks string constants in
`packages/runtime/src` and `packages/ui/src` (by AST, not grep, so a template literal counts and a
comment does not), the page's rendered text per view, and `--help` output. Not taken: docs-anchor
links in place of codes (plain text and SARIF still carry a bare code), and page-and-help-only.

### D1314

<sub>cited from CHANGELOG.md · lifted from `PLAN_M240_FIRST_FIVE_MINUTES.md`</sub>

**`D1314` — `door` stays, defined once; `behind`, `construct` and `lens` leave the product.**
The landing defines *door* in one line under the four doors. Counts read *17 tests here*, not *17
behind*; *construct* is *statement*; *lens* never renders. `D1313`'s gate gains the three words.
Not taken: renaming `door` (four docs pages, the landing shots, the scaffolds, the tests), and a
glossary over unchanged sentences.

### D1315

<sub>cited from CHANGELOG.md · lifted from `PLAN_M240_FIRST_FIVE_MINUTES.md`</sub>

**`D1315` — Paper is what a stranger meets; the rest is one click away.** The unstamped root
carries Paper's tokens; the bootstrap stamps whatever the reader chose, `terminal` included, so the
picker keeps four choices and a first visit is not a stored choice. Native controls inherit the
theme's face, and the gate is the computed `font-family` of every `button`, `input`, `select`,
`textarea`, `option`, `summary` and `dialog` on every view carrying no `Arial`/`system-ui` — the
review measured `Arial` and did not name the element, so the first act of the slice is to find it.
Not taken: Terminal as default (a monospace product reads as a terminal to a stranger), and a
stored default.

### D1316

<sub>cited from CHANGELOG.md, CONTRIBUTING.md, tflw-tests/scripts/regression.mjs +2 more · lifted from `PLAN_M239_ENTERPRISE_READINESS.md`</sub>

**`D1316` — the page is opened by a token, and the token has three carriers because the browser has three ways of asking.** A 32-byte token minted per `tflw ui` start travels in the URL the command prints and nowhere else. The page's own `fetch` sends it as `Authorization: Bearer`; its two `EventSource` streams, which cannot set a header, send it as `?token=`; and the token-bearing page load sets a `SameSite=Strict; HttpOnly` cookie that only the two navigational surfaces accept — the report files a reader opens in a tab or downloads (whose own screenshots and trace link resolve relatively), and the trace viewer's assets under `/trace/`. Every other `/api/` route refuses the cookie, so a same-site page on another loopback port cannot spend it: `GET /api/pick` spawns a browser, and an `<img src>` must not be able to. Behind the token, `Host` must name a loopback host — judged on the hostname only, because `ssh -L 9000:127.0.0.1:4141` is the documented remote path and the browser's `Host` then carries the local port — and `Origin`, when sent, must equal `http://<Host>`. A body under `/api/` is `application/json` or 415 before a byte is read, and over 1 MiB it is 413. A bare `http://127.0.0.1:4141/` answers a one-sentence 401 page, or a 302 to the token URL when the browser holds the cookie, so a reload keeps working. Not taken: a `--host` team-serving mode (the page spawns processes and reads files; the answer to "serve it to the team" is `ssh -L`), and cookie-only carriage (a same-site neighbour would spend it on a side-effecting `GET`).

### D1317

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M239_ENTERPRISE_READINESS.md`</sub>

**`D1317` — the page runs what is inside the project, remembers fifty runs, and lets the viewer open report files only.** `files` in `POST /api/run` are resolved with `realpath` and refused with the offending entry unless inside the project root — so a symlink out of the root is outside it — while `tflw run` in a terminal keeps taking any path, because a terminal is the user and a route is not. `?trace=` on the viewer's document must name `/api/reports/<id>/<file>` on a loopback host, judged before the viewer directory is even resolved. The server keeps the last fifty runs (a running run is never evicted) and buffers fifty thousand stdout lines per run for late subscribers, dropping the oldest in blocks and counting what it dropped on the record; the report directory on disk stays whole. Not taken: an unbounded history (the review measured it growing per run for the life of the process) and confining `tflw run` itself.

### D1318

<sub>cited from CHANGELOG.md, CONTRIBUTING.md · lifted from `PLAN_M239_ENTERPRISE_READINESS.md`</sub>

**`D1318` — every response carries its headers, every document its own policy, and a Node error stays in the terminal.** `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer` on every response; `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` on JSON and assets. The page is served under `default-src 'self'` with a per-response nonce that the bundle's one inline script carries via a placeholder the server substitutes; `report.html` and the trace viewer's documents admit exactly their own inline scripts by SHA-256, never `'unsafe-inline'` for script. The trace viewer's policy names no `frame-src` and no `default-src`, measured rather than assumed: it renders each DOM snapshot in a frame whose document its service worker synthesises, and Chromium checks `frame-src` against that response's URL, which is empty and matches no source — so the viewer's policy says `object-src`, `media-src` and `manifest-src` explicitly and leaves framing open, with script, connect and worker sources still `'self'`. The gate is tflw's own `sec/*` rules run over the served page, so the scanner and the product cannot disagree, plus a page suite that records every `securitypolicyviolation` in every frame. A route that throws answers one sentence and logs the stack to the terminal, because the review read an absolute path off the page of an empty directory. Not taken: `'unsafe-inline'` for the viewer (its one inline script hashes fine), and a Report-Only policy first (the page suite is the report).

### D1319

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +10 more · lifted from `PLAN_M239_ENTERPRISE_READINESS.md`</sub>

**`D1319` — `helpers` names where a `use` may load from, the checker judges it as text, and `--no-helpers` is the same rule with an empty list.** A top-level `tflw.config` directive, `helpers "./lib"[, "./more"]`, relative to the config; a config declaring none allows `./helpers` and `./tests/helpers`, which is the dogfood's shape already. The checker resolves a `use` literal against the checked file's own directory — the runtime's rule — and requires the result inside one of the directories; outside is `TF083`, an error, because this is the one declaration that decides what code a run executes. Textual on purpose: no `stat`, no symlink following, so the checker keeps its no-I/O rule and cannot disagree with the runtime about which module a `use` names; a missing module stays `TF043`. The same policy reaches the editor (relative to the config it found) and the page (through `ProjectView.helpers` and the file's own path), so the three judge alike. `tflw check` prints one `helper <module> — \`use\` in <files>` line per module before its verdict; `tflw run --no-helpers` reports every `use` as `TF083` naming the flag. The field is absent-when-empty on `ConfigFile`, for the goldens' sake. Not taken: off by default (the escape hatch would stay unfenced for every existing project), and a per-env key (which code a suite may run does not vary by environment, and a per-env answer would be the loophole).

### D1320

<sub>cited from CHANGELOG.md, tflw-tests/scripts/verify-contributing.mjs · lifted from `PLAN_M239_ENTERPRISE_READINESS.md`</sub>

**`D1320` — the process: a policy, an audit, an SBOM, and a bot that opens pull requests.** `SECURITY.md` at both roots with GitHub private vulnerability reporting and a 72-hour acknowledgement; a `supply-chain` CI job running `npm audit --audit-level=high` and publishing a CycloneDX SBOM (`npm sbom`) as an artefact; Dependabot weekly, grouped, for npm and for GitHub Actions in both repositories, merged by hand. The security guide states what tflw itself does — no telemetry, no network beyond the named targets, the helper fence, the token model, the headers — and the support statement: Node 22 and 24, latest release only before 1.0. Turning on private vulnerability reporting is a repository setting, and Dependabot opens pull requests on its own schedule; both are outward-facing and land on the user's word, not the plan's. Not taken: `SECURITY.md` alone (a policy with no audit behind it is a promise), and auto-merge (a dependency bump in a testing tool changes what every user's run executes).

### D1321

<sub>cited from CHANGELOG.md · lifted from `PLAN_M241_AUTHORING.md`</sub>

**`D1321` — the Source and Config tabs are one CodeMirror 6 editor, and there is one draft owner
at a time.** `@codemirror/state`, `view`, `language` and `commands` (history, default keymap).
Highlighting is `highlight.ts` through a `ViewPlugin`; diagnostics are `diagnose()` on the
editor's text, drawn as marks with the code and message in the line's tooltip. `⌘S` saves through
`writeProjectFile` with the file's etag — the path Compose uses — and a `409` is shown, never
retried. `App` holds `draftOwner: 'compose' | 'source' | null`; switching tabs flushes the leaving
owner's draft into the one buffer both read, so Compose and Source cannot disagree about a file.
Config gets the same editor with the config dialect, keeping its `D1052` rule (an error blocks the
save, a warning does not). The Source index (`D1067`) stays, scrolling the editor instead of spans.

### D1322

<sub>cited from CHANGELOG.md, tflw-tests/tests/.tflw-ui/authoring.tflw · lifted from `PLAN_M241_AUTHORING.md`</sub>

**`D1322` — an action is a declaration with an address.** `StepPath` gains `space: 'decl' |
'action' | 'crawl'` (absent means `'decl'`, so every existing caller is unchanged), each space
indexed by line within its own array — never folded into the hooks-and-tests numbering, which is
the reason `D1238` refused. `Insertion` gains `{ kind: 'action', node }`, `Replacement` an action
header (`name`, `params`), and `buildAction` joins `buildTest`. Compose draws an action as a
third declaration shape: header row (name, parameters — addable, renamable), body rows through
the existing `ScriptRow`; `+ new action`. A `call` row's *open action* resolves the name through
the file's own actions then its imports, opens that file's tab and scrolls to the header.
**Renaming an action does not rewrite its callers** — the checker's unknown-action error names
each one, which is a diagnostic the author reads rather than an edit the page makes in other files.

### D1323

<sub>cited from CHANGELOG.md, tflw-tests/tests/.tflw-ui/authoring.tflw · lifted from `PLAN_M241_AUTHORING.md`</sub>

**`D1323` — a crawl is a declaration with an address, and SCANS can make one.** The `'crawl'`
space of `D1322`; `buildCrawl` (seeds `openapi` / `traffic` / `spider`, sessions, excludes, limits,
the body's assertions); `Insertion` `{ kind: 'crawl', node }`; header and seed `Replacement`s.
SCANS gets `+ new crawl` (start URL or spec, depth, limits, severity matcher) and a crawl's
statements are editable rows. `D1238`'s read-only sentence and its remove-guard are retired; the
limits page's *does not write every construct* shrinks to the config-only pair.

### D1324

<sub>cited from CHANGELOG.md · lifted from `PLAN_M241_AUTHORING.md`</sub>

**`D1324` — the run flags are a table, and the strip's `more…` renders a subject's rows.**
`RUN_FLAGS` in `packages/cli` names each `tflw run` flag with its spelling, value shape and the
subject that can spend it (`scan`, `browser`, `workload`, or `always`); `parseRunArgs` reads it,
and `runArgv` is built from it, so a flag added to the CLI is one row and reaches the page with
no second list. `more…` is a disclosure under the strip: fail-on and baseline while a scan is in
the run, browser and seed while a browser test is, skip-workload while a workload is; bail,
parallel, evidence and now always. Values persist per project in the browser (a convenience —
the argv is what runs). The subject is the run's lens set (`D1250`), never the door.

### D1325

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +7 more · lifted from `PLAN_M241_AUTHORING.md`</sub>

**`D1325` — the explorer scales, the census is judged, and a run says who ran it.** The tree is
virtualised with `@tanstack/react-virtual`; collapse-all; a *this door only* view toggle that
filters rows and **never** the run. Every control and tree row is at least 24 px in both
dimensions and no text is under 11 px — the census that `S-2b` prints becomes an assertion here,
on this repository's fixture, per view. The report gains a filter strip (failed, skipped, file,
text). `runs keep N` in `tflw.config` replaces `RUNS_KEPT` as the in-memory bound the server
prunes past after each run (default 50; the report directories on disk are untouched, as
`D1317` says). Each run record carries the OS user, the hostname and the tflw version, shown in
the report header.

### D1326

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +4 more · lifted from `PLAN_M242_LANGUAGE.md`</sub>

- **`D1326` — `has count at least|at most N`, `is empty`, `is not empty` are matchers.** `is empty`
  holds for `""`, `[]`, `{}` and nothing else (not `null`, which has `is null`); on any other type
  it fails naming the type. The three teaching errors are deleted and their tests become success
  cases; `FU-09`'s paragraph is rewritten to list what exists.

### D1327

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +8 more · lifted from `PLAN_M242_LANGUAGE.md`</sub>

- **`D1327` — `skip "reason"` is a header clause, and skipped is a third outcome.** Written after the
  name, beside `retry`/tags. An empty or blank reason is `TF084` (error), for `TF082`'s reason: a
  skip with no reason is a checkbox. A skipped test runs nothing (no hooks), counts in the summary
  as its own number, is `<skipped message="…"/>` in JUnit, `"status": "skipped"` in results.json,
  a `test:start`/`test:end` pair whose result carries `skipped` (no new event type, so no consumer
  has to learn one), a grey row in the report, and raises no SARIF finding. A run whose only
  non-passes are skips exits 0. `--tag !x` excludes; exclusions AND, inclusions OR.

### D1328

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +3 more · lifted from `PLAN_M242_LANGUAGE.md`</sub>

- **`D1328` — `body graphql` is a request body kind.** `body graphql """…"""` with optional
  `variables { … }` and `operationName "…"` lines under it; sent as
  `{"query","variables","operationName"}` with `content-type: application/json`. On a `GET` it is
  `TF085` (error): GraphQL-over-GET puts the query in the URL, which is a different shape the
  language does not write. The parked-list sentence gains one line per remaining protocol.
  **Amended when built: the query is raw text, never interpolated.** A selection set is `{ id }`,
  which is exactly an interpolation's spelling — the first runtime test sent `{ orders {id} }` with
  `id` read as a variable. Values reach a query through `variables`, which is GraphQL's own rule.
  The page shows a GraphQL body and keeps it as written, as it does `upload`; it is edited in Source.

### D1329

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +3 more · lifted from `PLAN_M242_LANGUAGE.md`</sub>

- **`D1329` — `length of x`, `x joined with y`, and `capture <subject> matching /re/ as n`.**
  `length of` is sugar evaluating exactly as `.length`; `joined with` takes a list and a string
  separator and fails on anything else, naming it; the capture takes the first group, or the whole
  match when the pattern has none, and fails the step when nothing matches. SPEC's "no
  concatenation" sentence is rewritten to say what is and is not allowed.

### D1330

<sub>cited from CHANGELOG.md, tflw-tests/scripts/verify-cli-flags.mjs · lifted from `PLAN_M242_LANGUAGE.md`</sub>

- **`D1330` — `--shard i/n`** partitions the sorted discovered list by index modulo `n` (file `k`
  runs in shard `k mod n + 1`), prints `shard i/n: F of T files` in the header, and refuses
  `i > n`, `n < 1` and non-integers by name. It composes with `--tag` and `--failed` (the filter
  runs first, then the shard). `--failed` is documented where it was not.

### D1331

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/ops/otel/config.yaml +2 more · lifted from `PLAN_M242_LANGUAGE.md`</sub>

- **`D1331` — `tflw export otlp <report-dir> --endpoint URL`** reads `results.json` and posts
  OTLP/HTTP JSON: one trace per run, spans run → file → test → step, a failed step's span status
  `ERROR` with its message. No SDK: the JSON encoding is a documented wire format and a
  dependency would be the larger surface. `--header K=V` for a collector's auth. **Amended when
  built:** it reads `results.json`, not `events.ndjson` — neither records when a test or step
  started, and `results.json` carries the run's `startedAt`; spans are laid end to end from it and
  every span carries `tflw.timing = "reconstructed"`. Ids are hashed from the run, so a re-export is
  the same trace.

### D1332

<sub>cited from CHANGELOG.md, tflw-tests/tests/cookbook/feature-flag.tflw · lifted from `PLAN_M242_LANGUAGE.md`</sub>

- **`D1332` — the cookbook is `guide/patterns.md`**, the three hard-fence patterns the sibling's
  `S-4a` plants — a feature flag, a per-env value, branching on a response — each citing the plant
  that keeps it true. (This line first named three other patterns; the sibling plan's list is the
  arc's and wins.)

### D1333

<sub>cited from CHANGELOG.md, README.md · lifted from `PLAN_M243_PLATFORM.md`</sub>

- **`D1333` — Windows runs build, typecheck and the whole `npm test`, as its own job.** Not a leg of
  the `test` matrix: every step below `npm test` there (coverage, the `verify:*` gates, the
  screenshot manifest) reads the same sources on every OS, and running them twice buys minutes and
  nothing else. `npm test` whole, headcount included, so a file that fails to load on Windows is a
  red rather than a smaller number. No xvfb (a Windows runner has a desktop). Node 22 only — the
  Node line is covered on Linux.

### D1334

<sub>cited from CHANGELOG.md · lifted from `PLAN_M98_LEXER_POSITIONS.md`</sub>

**D1334. `Position` stays UTF-16 and is documented as such; the display coordinate is derived in the
renderer and exists nowhere else.**

### D1342

<sub>cited from CHANGELOG.md · lifted from `PLAN_M162_FIXTURE_OWNERSHIP.md`</sub>

**D1342 — the `KNOWN INTERMITTENT` header is replaced by the measurement, not deleted**

`storefront.tflw:194`'s header is the right artefact for an undiagnosed flake and it is why this
row is actionable at all. It is rewritten to carry the result of `D818` — the loop count, the arm
that failed or the bound that held — and stays as a header if the intermittent survives the fix.

### D1343

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M245_MULTI_UPLOAD.md`</sub>

- **`D1343` — an `upload` names a list of files.** `upload "<path>" as "<field>" [type "<mime>"]`,
  then any number more after a comma, then the optional `form k=v, …`. One line, line-terminated
  like `form`'s, so no trailing comma and no continuation (`D637`). The parts go out in the order
  written, every file and then the fields; a field name may repeat and sends one part per file;
  `type` is per file; `TF043` and `TF032` fire per file at that file's own span; the report's
  request body names every part. `UploadBody` becomes `{ files: UploadFile[], extra }`, and a
  one-file upload prints exactly as before, so no `.tflw` file changes.

### D1344

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/apiV2/src/signed/signed.controller.ts +2 more · lifted from `PLAN_M246_REQUEST_SIGNING.md`</sub>

- **`D1344` — scope.** HMAC and SigV4 together, on one mechanism: a signing hook that runs **after
  the body is serialised and before the request is sent**, so a signature covers the exact bytes on
  the wire (a JSON body, a form body, a multipart body with its boundary). PKCE is not in this
  milestone.

### D1345

<sub>cited from packages/lang/GRAMMAR.md, tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs +4 more · lifted from `PLAN_M246_REQUEST_SIGNING.md`</sub>

- **`D1345` — placement.** A named `signer` is declared in `tflw.config`, secrets through `env(…)`,
  optionally per env like `cert`/`key`. A request uses one with a `sign with <name>` sub-line under
  its `api` step, the way `header` lines sit; a session applies one to every request of a test that
  opts in, `session partner signed with <name>`. A secret never appears in a test file, and the test
  file always shows which requests are signed (by the step line, or by the `as <session>` it opts
  into). Chosen over per-step only (every SigV4 call repeats the line) and over per-service in an env
  (invisible where a reader looks).

### D1346

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-check-diagnostics.mjs +3 more · lifted from `PLAN_M246_REQUEST_SIGNING.md`</sub>

- **`D1346` — HMAC is templates, with no vendor presets.** One general form:

  ```
  signer stripe hmac sha256 hex secret env(STRIPE_WEBHOOK_SECRET)
    signs "{timestamp}.{body}"
    header "Stripe-Signature" is "t={timestamp},v1={signature}"
  ```

  `signs` is the string to sign and may name `{body}`, `{method}`, `{path}`, `{query}` and
  `{timestamp}` as **sent**; `{body sha256}` for the schemes that sign a body hash. The algorithm is
  `sha256` / `sha1` / `sha512`, the output `hex` / `base64`. One or more `header` lines carry
  `{signature}` and `{timestamp}`. GitHub, Stripe, Slack and a method-path-body partner scheme are
  **documented recipes**, not built-ins: tflw carries no vendor format that can change under it.

### D1347

<sub>cited inside a range only · lifted from `PLAN_M246_REQUEST_SIGNING.md`</sub>

- **`D1347` — SigV4 is in-house on `node:crypto`.** No dependency (`@smithy/signature-v4` would be
  the only sizeable runtime tree tflw has).

  ```
  signer aws sigv4 region "eu-west-1" service "execute-api" key env(AWS_ACCESS_KEY_ID) secret env(AWS_SECRET_ACCESS_KEY)
  ```

  With an optional `token env(AWS_SESSION_TOKEN)` for temporary credentials, and
  `x-amz-content-sha256` for S3. Correctness is pinned by **AWS's published SigV4 test-suite cases**
  used as known answers. **Its LICENSE is confirmed and the user asked before any case is
  vendored.**

### D1348

<sub>cited from packages/lang/GRAMMAR.md · lifted from `PLAN_M246_REQUEST_SIGNING.md`</sub>

- **`D1348` — negatives are overrides on the sign line**, each one visible and reading as what it
  does:
  - `sign with stripe secret "not-the-secret"`: the wrong key.
  - `sign with stripe at now minus 10 minutes`: a stale timestamp, the replay case (the time
    expression is the generators' run-clock arithmetic).
  - `sign with stripe then body { amount: 1 }`: the signature is computed over the step's body and a
    different body is sent, the tamper case.
  - No `sign` line at all: the missing-signature case, which needs nothing new.

### D1349

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/apiV2/src/signed/signed.controller.ts +2 more · lifted from `PLAN_M246_REQUEST_SIGNING.md`</sub>

- **`D1349` — the signing clock is the run clock advanced by the run's elapsed time** (taken while
  building, 2026-09-27). The run clock is a fixed instant, the run's first second. Read literally, a
  request twenty minutes into a sweep would carry a timestamp twenty minutes old, which Stripe's
  five-minute tolerance refuses as a replay, and rule 5's "a new timestamp" on a retry would be
  the same timestamp. So a signature carries `runClock + (wall now − wall at the run's start)`:
  `--now` still pins where it starts, so a signed run stays reproducible, and it moves as the run
  does. `at <time>` is evaluated against this clock too, so `at now - 10 minutes` is ten minutes
  before the request, not before the run.

### D1350

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1350` | X9 | **Two runbooks.** The adopter's is a docs-site section (`runbook/`: install · project · running · page · editor · troubleshoot · glossary), and **every slice owes its page before it is green**. The maintainer's is a `RUNBOOK.md` in each repo, written once in `M253`. **Amended 2026-09-30, on the owner's word:** the maintainer's book described one person's machines and workflow, so it left both public repositories — what a contributor needs moved into each `CONTRIBUTING.md`, and the rest is kept locally, unpublished. |

### D1351

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1351` | P1 | **Publishable at the end, not published.** Every publish-day item lands in this arc (the docs' 13 exemptions, README and getting-started, listings prepared, grammar rows decided); `npm publish 1.0.0` is a later word. |

### D1352

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/tests/mixed/storefront.tflw · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1352` | L2 | **A session seeds the browser's cookies.** A test that opts into a session starts its browser context with that session's jar, so the first `open` is signed in. The limit — a token in `localStorage` still needs the form — is documented, not bridged. `D10` amended. |

### D1353

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +5 more · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1353` | L7 | **`skip "reason" on env a, b`** is a header clause resolved at plan time from `tflw.config` (never from a response — inside the fence), reported as skipped with its reason. **`--skip-tag a,b`** excludes tests carrying any listed tag, combinable with `--tag`. |

### D1354

<sub>cited from CHANGELOG.md, packages/lang/GRAMMAR.md, tflw-tests/scripts/verify-check-diagnostics.mjs +2 more · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1354` | L3 | **`session x oauth2 code`**, PKCE: `authorize url`, `token url`, `client id`, `redirect`, `scope`; the session body may hold browser steps to complete the provider's login; tflw mints verifier and challenge, binds the redirect listener, exchanges the code; the token rides API steps as Bearer. Device code and API-key sugar: not taken. |

### D1356

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +8 more · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1356` | L1 | **`element name = <locator>`** at file top level, importable, valid in every locator position, LSP rename/definition/references; **`tflw check` hints (`RF0xx`) when one raw `css`/`xpath` string appears in ≥ 2 files**, with `refactor apply` extracting it. |

### D1359

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +3 more · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1359` | L8 | **Re-score the sibling's `TFLW-GAPS.md` rows 11, 12 and 18** with runtime known-answers. **`with each concurrently`**: the table's rows run at once, each its own reported case; a race is asserted as state afterwards. *Amended 2026-09-28:* the sibling's concurrency helpers retire when gaps `G1` and `G3` (§14) give a row a barrier and a value made once before the race; this decision alone retires none of them. |

### D1360

<sub>cited from CHANGELOG.md, tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1360` | L9 | **The cookbook is one section per fence refusal**, each with the ask, why the fence refuses, the shape that works, a link to the dogfood plant: flag · per-env value · response-driven · env skip · five at once · signed in on both sides · every page of a list · a fixed wait · an outbound call. |

### D1361

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1361` | U2 | **The page's editor completes** from `@tflw/lang`'s completion context (keywords, matchers, subjects, directives, names in scope). No hover, no signature help. |

### D1362

<sub>cited from CHANGELOG.md, tflw-tests/scripts/lib/archive-check.mjs, tflw-tests/scripts/verify-artifact-contract.mjs · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1362` | U3/R1 | **`runs keep N` applies to every run**, so `tflw run` accrues `report/runs/`. The Run tab draws the last N verdicts per test, marks *flaky* when the verdict changed across kept runs with no source change, and draws a threshold's values as a sparkline; the CLI summary says *failed — 3 of the last 10 kept runs*. Computed from disk; nothing new stored. |

### D1364

<sub>cited from CHANGELOG.md, CONTRIBUTING.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1364` | U6 | **The page's coverage floor is a decision**: the page is graded by its four browser suites; `packages/ui`'s unit floor is a ratchet, stated in the maintainer's runbook. |

### D1365

<sub>cited from CHANGELOG.md, packages/cli/test/MANUAL_VOICEOVER.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1365` | U5 | **Reduced motion and live regions, gated** (a stylesheet gate that every transition sits under `prefers-reduced-motion: no-preference`; `aria-live` for run start/end and save); **the VoiceOver pass is a runcard** the user runs once on this Mac. |

### D1366

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1366` | E2 | **The LSP gains code actions** (apply a reuse hint as a workspace edit through the functions `refactor apply` uses; fix-its where a diagnostic carries *did you mean*), **document symbols** (`collectSymbols`), **references**, **folding**. Workspace symbols: not taken. |

### D1367

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1367` | E3 | **A Test Explorer**: a `TestController` discovering from the parse, running through `tflw run --only` as a child process, reading verdicts and failure text from `results.json` into tree and gutter; *rerun failed* → `--failed`. CodeLens delegates to it. |

### D1368

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1368` | E1 | **CI packages the `.vsix` and attaches it to each GitHub release**; Marketplace and Open VSX listings are prepared (publisher, README, changelog, icon) and published on 1.0 day. `editor.md` points at the release asset. |

### D1369

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/.github/workflows/ci.yml +4 more · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1369` | K2 | **`tflw merge <dirs…> --out <dir>`** joins `results.json`, `junit.xml`, `findings.sarif` (deduplicated by fingerprint) and renders one `report.html` from the joined stream. The sibling's `merge-reports` job becomes a call to it. |

### D1370

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/regression.mjs +1 more · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1370` | K3 | **`tflw doctor [--env E] [--json]`**, read-only: versions, the resolved env (services, sessions, signers, timeouts, evidence, redaction, allow hosts, helpers), browsers installed, proxy variables honoured, report directory and runs kept. Exits non-zero only on what would stop a run. |

### D1372

<sub>cited from tflw-tests/scripts/lib/journeys.mjs, tflw-tests/scripts/verify-journeys.mjs, tflw-tests/tests/api/catalog/graphql.tflw +3 more · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1372` | D1 | **The discovered tree owes every construct in a real test, gated**: `verify:journeys`' floor extends from 21 browser statements to every family (steps, declarations, subjects, matchers, generators at ≥ 1 test under `tests/`; browser stays ≥ 3 journeys; every config directive in `tflw.config`). `.constructs` keeps only the known-answers a journey cannot state. |

### D1373

<sub>cited from tflw-tests/scripts/verify-ui-page.mjs, tflw-tests/tests/.tflw-ui/compose-edit.tflw, tflw-tests/tests/.tflw-ui/config.tflw +6 more · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1373` | D2 | **Eight project shapes move onto the real project** in `tests/.tflw-ui/`: compose-edit, source-conflict, config, run-tab, report, load, scans, follow. Fixture shapes stay in tflw. |

### D1375

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1375` | D7 | **A flake is logged at first sight** in the maintainer's runbook (date, job, test, run URL; a gitignored local file since 2026-09-30, `D1350`) **and filed as an S4 row at the second**. This week's two open the table. |

### D1376

<sub>cited from CONTRIBUTING.md, tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/verify-contributing.mjs · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1376` | D9 | **What a new construct owes, in order**, written in both `CONTRIBUTING.md`s and held by `verify:contributing`: lang golden + checker case + printer corpus → runtime known-answer → one use in `examples/storefront` → one journey in the sibling's `tests/` → a `.constructs` plant only for a known-answer no journey can state. |

### D1377

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1377` | P4 | **A macOS CI job** in the Windows job's shape (build + typecheck + test, Node 22, Chromium), not a required check until it has been green a week. First run expected red; its rows are the deliverable. |

### D1379

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1379` | (owner, 2026-09-28) | **Nothing is published without the owner's explicit word** — not npm, not the VS Code Marketplace, not Open VSX, not the GitHub Action's repository, not a `.vsix` on a release. Every "published on 1.0 day" in this plan (`D1351`, `D1368`, `D1378`) means *prepared*, and the publish itself waits for that word. Enforced, not just stated: `packages/cli` is now `"private": true` like every other package (inverting `P#74`, which kept it publishable), `pack.test.ts` asserts it, and no workflow holds a publish step or a registry token. |

### D1381

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +8 more · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1381` | (owner, 2026-09-28, `G1`) | **`together` is the barrier a `with each concurrently` test's rows meet at.** A bare step at the top level of the test body; each row runs up to it, waits until every row still running has reached it, then all go on at once. A row that ends before it (a failed setup) leaves every meeting point it had not reached, so it cannot hold the others; a meeting point that opened stays open, so a retry goes straight through. Several are several meeting points. Anywhere else — a plain or sequential-table test, a block, a hook, an action — is `TF092`, an error. |

### D1382

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/verify-check-diagnostics.mjs +3 more · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1382` | (owner, 2026-09-28, `G3`) | **What `before file` binds is shared, read-only, with the whole file** — every test, row, each-scope hook, virtual user and `after file` seeds its own scope from it, so nothing a test binds reaches another test. Rebinding a shared name (a `let`, a `capture`, an inline column, in a test, an each-scope hook or `after file`) is `TF091`, an error. Reverses SPEC §4.2's isolation on purpose; `after file` reading `before file` is part of it (cleaning up a shared fixture needs its id). |

### D1383

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1383` | (mine, 2026-09-28, `G8`) | **`any`/`all` fan out across every array a path crosses**, rather than refusing the path. A property read that meets an array quantifies over its elements; an array's own properties (`length`) and `[n]` still read off it, and a path that ends on an array hands the matcher that array whole — so every path that worked before reads the same, and only paths that used to read `undefined` change. |

### D1384

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +9 more · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1384` | (owner, 2026-09-29, `G10`) | **A `rows` block judges a table's rows together.** Written directly under a `with each` test; each line is `expect`/`check`, a count (`exactly N`, `N`, `at least N`, `at most N`, `no`, `every`), `row`/`rows`, a subject and a matcher, asked of every row's last body response (or bindings, for a `{value}` subject). Runs once after the last row; reports as its own entry after the rows, counted in `run:start`'s forecast. A failed `expect` stops the block, a failed `check` does not. No table is `TF095`; a subject a finished row cannot answer is `TF096`. `TF093`/`TF094` stay reserved for `M248`. |

### D1385

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/regression.mjs +1 more · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1385` | (owner, 2026-09-29, `G12`) | **`record` and `pick` take `--cdp-port <n>`.** The headed browser opens its DevTools endpoint on `127.0.0.1:<n>` — the address is passed explicitly, never left to Chromium's default — so a script can `connectOverCDP` and act in the window a person would. Chromium only: `--browser firefox`/`webkit` with the flag is a usage error, as is a port outside 1–65535. The endpoint is announced on stderr once the page is ready, so `record`'s stdout stays steps only. |

### D1387

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1387` | (owner, 2026-09-29, `M250` `B`) | **A control's tooltip sentence describes it from the moment it is drawn, not while its tip is shown** (`M235-06`). Every authored `data-tip` is pointed (`aria-describedby`) at a hidden element holding the same sentence, kept in step with the page by one observer in `TooltipLayer`; the visible tip is presentation only and writes no attribute. A derived tip (`D1127`) gets no description — its text is the row's own name. Another description the control carries is kept beside ours. |

### D1389

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1389` | (owner, 2026-09-29, amends `D1368`) | **CI packages the `.vsix` on every PR as a workflow artifact, never onto a release by itself.** Attaching it to a GitHub release is a separate `workflow_dispatch` workflow, run only on the owner's word (`D1379`); `M251`'s green line is the `.vsix` attached to `v1.0.0-rc.1` by that workflow, on the word. No tag triggers a publish. |

### D1391

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1391` | (owner, 2026-09-29, `G13`) | **Compose moves a statement one place at a time**: ↑/↓ on each row and Alt+↑/Alt+↓ on a focused row, within its own block only — never across blocks, into or out of a hook, or past a `rows` block. One byte-preserving `move` replacement in `insert.ts`, beside `remove`. |

### D1392

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/verify-ui-page.mjs +1 more · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1392` | (owner, 2026-09-29, `G15`) | **The page follows a run started from a shell.** `tflw run` writes `report/.running` (pid, start, keep id) at start and removes it at the end; the page server's five-second poll treats a marker whose process is alive as a live run and streams `report/events.ndjson`; a marker whose process is dead is ignored. No flag. |

### D1393

<sub>cited from CHANGELOG.md, tflw-tests/tests/.tflw-ui/source-conflict.tflw · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1393` | (owner, 2026-09-29, `G14`) | **A Source write refused with `409` offers *re-read from disk*,** Config's gesture: a button, because taking it drops the draft. |

### D1394

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1394` | (owner, 2026-09-29, `G16`) | **The first Ctrl-C — and the page's Cancel, which sends it — is one graceful stop for every run**: no new test or file starts, the tests in flight finish, workloads stop issuing iterations as before, and the partial report is written and kept, marked aborted. A second Ctrl-C quits at once, as before. A purely functional run gains the notice and the kept partial report where it used to exit with nothing. |

### D1395

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1395` | (`M252` `A`, 2026-09-29, `G17`) | **The CLI drains stdout and stderr before it exits.** Every verb returns its code to one `process.exit`; on macOS a pipe is asynchronous, so whatever was still queued past 64 KiB was dropped (`tflw spec --json` cut at byte 65 397). The entry waits on an empty write's callback — writes are ordered, so it fires once everything before it is flushed — for both streams, then exits. Linux writes pipes synchronously, which is why no Linux run could have seen it. |

### D1396

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1396` | (`M252` `A`, 2026-09-29, `G18`) | **`TFLW_SOURCE_ROOT` is resolved through `realpath`.** The run's own directory is `process.cwd()`, which is always the real path; a root named by a symlinked spelling (`/var/folders/…` for `/private/var/folders/…` on macOS, a symlinked checkout anywhere) rebased every result to `../…`, which `sarifUri` refuses, and the SARIF shipped with no annotation at all — silently. |

### D1397

<sub>cited from CHANGELOG.md, tflw-tests/CONTRIBUTING.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1397` | (owner, 2026-09-29, amends the sibling's squash-merge convention) | **The sibling's pull requests merge with a merge commit, not a squash.** tflw pins the sibling's pull-request head (D511: tflw merges first), and a squash — or a restack after the pin — leaves that commit outside the sibling's history, so `verify:sibling-pin` on tflw `main` went red after every pair (`main` red from 2026-09-28 21:06). GitHub's *rebase and merge* would not fix it: it always re-writes the commits. A merge commit keeps the pinned commit an ancestor of `main`, and the next stacked pull request needs no restack. tflw's own pull requests still rebase-merge. |

### D1398

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

| id | row | decision |
|---|---|---|
| `D1398` | (`M252` `A`, 2026-09-29, `G19`) | **A file argument is spelled the way `cwd` is**: its directory through `realpath`, its own name kept (`canonicalFile`). `process.cwd()` is real, so a file named through a symlinked directory made every `relative(cwd, file)` climb out and back in, and `TF083` refused every `use "./helpers/…"`. The file itself is not followed, so a symlinked test file keeps the place its `use` and `import` resolve from. |

### D1399

<sub>cited from CHANGELOG.md, tflw-tests/tests/.tflw-ui/kinds.tflw · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`D1399` — a kind is a filter and a scaffold choice, not a mode.** (`D-RC-1`) The four kinds (API,
BROWSER, LOAD, SCAN) are chips at the head of the explorer — the count *and* the filter in one
control — and the choice inside `+ new test ▾`, which is the only place the door ever decided
anything (`D1042`'s scaffold clause, `D1189`). The door bar goes. A test belongs to every kind
whose statements it carries (`D1043` unchanged), so a chip shows a test at more than one kind
under each; `all` shows every test including the ones in none. *Reopens* `D1042`/`D1044` (the
door as landing and scaffold) and `D1063` (a badge never a filter). *Not taken:* the door as a
workspace (a filtered explorer per door; 231 of 761 dogfood tests would appear in two).

### D1400

<sub>cited from CHANGELOG.md, tflw-tests/tests/.tflw-ui/load.tflw, tflw-tests/tests/.tflw-ui/tabs.tflw · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`D1400` — one header.** (`D-RC-2`) `tflw · <project> · env [ ] · [▶ run …] · Auth · Config · ? · theme`.
The run strip folds into it. The tab strip beneath carries the three stages of a file — Compose ·
Source · Run — and nothing else; the Run tab carries a dot from the newest run. Chrome above the
content: two rows. *Not taken:* keeping five tabs with a divider.

### D1401

<sub>cited from CHANGELOG.md, tflw-tests/tests/.tflw-ui/tabs.tflw · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`D1401` — Auth and Config are header panels.** (`D-RC-3`) Two words on the header's right; each opens a
panel over the main column (Config: the editor over `tflw.config` as today; Auth: the read-only
identity view as today), closed by `✕` or `Esc`, addressed `#/config` and `#/auth` so a link
still names them. They are project facts and stop looking like stages of a file. *Not taken:*
rows at the foot of the explorer (scroll with the tree on 84 files).

### D1402

<sub>cited from CHANGELOG.md, tflw-tests/scripts/lib/ui-budgets.mjs, tflw-tests/tests/.tflw-ui/a11y.tflw +1 more · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`D1402` — no landing.** (`D-RC-4`) A first visit opens the shell: every kind shown, the pane on the
remembered file for this project, else the first failed test of the newest run, else the first
file. `D1309`'s memory becomes one key per project (`tflw.ui.<hash>.lastFile`), not one per
door. `Landing.tsx`, `landingRule.ts` and the two landing shots retire. *Not taken:* a project
overview page (a new surface with no record; thin on 12 files), the four cards as a first-visit
question (asks what the shell no longer needs answered).

### D1403

<sub>cited from CHANGELOG.md, tflw-tests/tests/.tflw-ui/kinds.tflw · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`D1403` — ▶ runs what the explorer shows.** (`D-RC-5`) The header button runs exactly the rows visible:
the kind chip, the search or `@tag`, and any file or test clicked to narrow it. The label carries
the subject and its count (`▶ run all · 36`, `▶ run 19 tests`, `▶ run checkout.tflw · 7`,
`▶ run a basket prices…`); the tip reads the argv back (`D1064` unchanged); the per-test ▶ stays
on the row. `D1250` decides `workers`/`headed` from the shown set. *Not taken:* the open file
with a menu; an explicit checkbox selection.

### D1404

<sub>cited from CHANGELOG.md · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`D1404` — explorer rows are files and tests, and each carries a verdict.** (`D-RC-6`) A request belongs
to the steps column and nowhere else, so the request rows go (about half the rows). Every test
row carries the newest run's verdict as a dot (pass / fail / inconclusive / not run); a file
rolls its tests up; `failed` is a chip beside the kinds; the head line reads
`<project> · last run 7d ago · 1 failed`. `+` appears on hover and in the right-click menu;
`+ new file` is pinned to the panel's foot (`M229 S3`). The verdict index is one module read by
the explorer, the tab dot, the steps column and the Run tree, so no two surfaces can disagree.
This is the same shape as the VS Code Test Explorer `M251 C` builds; the two are designed to
agree. *Not taken:* a second, flat list of every test (two indexes of one thing, mac-dashboard
`D274`'s finding) — revisited only if the tree proves too deep on the sibling.

### D1405

<sub>cited from CHANGELOG.md, tflw-tests/tests/.tflw-ui/compose-edit.tflw · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`D1405` — a picked statement edits in place as one line.** (`D-RC-7`) The steps column is the only
picture of a test. Picking a row turns that row into its own editor without leaving the column:
a request becomes `[method ▾] [path]` with `headers n ▸ · body n ▸ · more ▸` folds beneath;
an `expect`/`check` becomes `[subject ▾] [matcher ▾] [value]` on its line with a verdict dot at
the end; `capture`, `let`, `wait until` and every browser step likewise. Six assertions stay six
lines. `Enter`/click opens, `Esc` closes, the buffer is one draft as today (`D1142`). The LOAD
workload editor (18 controls) and the crawl body are cards that open under their row — they are
not lines in the file and are not pretended to be. The editor card, its four tabs and the
right-hand column's rendering of the same statements retire. *Not taken:* today's card opened
inside the row (still two pictures, ~600 px per pick); keeping two columns and moving only the
response (three narrow columns at 1100).

### D1406

<sub>cited from CHANGELOG.md · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`D1406` — the right column is evidence, and it opens on the last run.** (`D-RC-8`) Tabs `response ·
plan · scan`, plus `screenshot` for a browser step, drawn only for what the picked declaration
earns (`D1209`). With a request picked and nothing sent, the column shows what the newest run
recorded for that step — status, headers, body — under a dated line (`from the last run, 7d
ago`) and a flag when the step's text has changed since (`⚠ this step changed since · send to
refresh`, keyed on the statement's text, not its line). Verify and capture are live on it
(`D1116` unchanged — the reader is still ticking evidence). Below `evidence full` the body is
absent and the line says the level (`D987`). `send` replaces it with a fresh response; no
recorded step: `not sent yet` and the button. *Not taken:* empty until sent; read-only until
sent.

### D1407

<sub>cited from CHANGELOG.md · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`D1407` — a run draws itself in the rows and the evidence column; the stage retires.** (`D-RC-9`)
Pressing ▶ lights the rows in order, lands each dot as it is judged, and puts the evidence
column into a *follow* mode that shows the current step's response (or screenshot) and rests on
the failing one. A one-line status under the header reads `running · step 3 of 7 · 1.2 s ·
cancel`; cancel is `D1394`'s one graceful stop. `Stage.tsx` and its gates retire; the trace link
for a browser run moves to the evidence column's `screenshot` tab. *Not taken:* a `playback` tab;
keeping the bottom strip.

### D1408

<sub>cited from CHANGELOG.md · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`D1408` — record lands provisional rows; pick is a button on the field.** (`D-RC-10`) `+ record` in the
steps foot starts the session; each gesture arrives as a provisional row under the picked step
with `keep · drop` on the row, and the evidence column follows the page's screenshot in the same
follow mode as a run. Stopping keeps the kept rows and drops the rest; nothing is written until
save (`D1165`'s rule, unchanged). A locator field in an editing row carries a `⌖ pick` button
that spawns `tflw pick` (`D1055`) and fills that field. The record panel and its 48 words
retire. *Not taken:* a `record` tab in the evidence column; the panel as a card under the test.

### D1409

<sub>cited from CHANGELOG.md, tflw-tests/scripts/lib/ui-budgets.mjs, tflw-tests/tests/.tflw-ui/authoring.tflw +3 more · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`D1409` — Run is a tree by verdict.** (`D-RC-11`) The headline carries one verdict (`1 FAILED · 16
passed · 1 inconclusive · 3.1 s`; a cancelled run says `cancelled` in that position — F8's
lesson), a run picker (`run 7d ago ▾`) in place of the chip row, `compare ▾`, and the artefact
links. The left tree: `failed` (open), `inconclusive`, `passed n ▸` (folded), `security ·
<summary> ▸`, `history ▸` (populated by `M249`'s kept runs; until then the row says so). Picking
a test shows its steps on the right with the failing step open and the passing ones folded, and
the same step from the compared run one line below it; `open in Compose` and `rerun this test`
under it. *Not taken:* by file with passing files folded; no list on Run at all.

### D1411

<sub>cited from CHANGELOG.md, tflw-tests/scripts/lib/ui-budgets.mjs · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`D1411` — Paper and Terminal ship; density is a switch.** (`D-RC-13`) The picker offers Paper (light,
the stranger's default per `D1315`) and Terminal (dark). A `compact` toggle tightens `--unit` by
2 px and the title size to 13 px on either. Instrument and Ribbon stay in the stylesheet as
complete token sets behind `?theme=` (not in the picker, the docs or the gates); the appearance
and contrast gates read two themes × two densities. *Reopens* `D1096`'s four. *Not taken:* four
in the picker; two with no density axis.

### D1412

<sub>cited from CHANGELOG.md · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`D1412` — 900 px stays the floor, and below 1100 the evidence column folds under the
steps.** (`D-RC-14`) Measured: at 1100 the current right column is 259 px, which no evidence view survives.
Between 900 and 1100 the steps take the width and the evidence column becomes a fold beneath
them, opened by the picked row. The docs' *laid out for 900 px and up* stands.

### D1413

<sub>cited from CHANGELOG.md, tflw-tests/tests/.tflw-ui/kinds.tflw · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`D1413` — the address names the tab, the file, the line and the filter.** (`D-RC-15`)
`#/<tab>/<file>/L<n>` with the pane tail carrying the kind chip and the query
(`?kind=api&q=@checkout`), so a shared link opens on the same rows and the same narrowing. The
door segment leaves the hash; `#/api/...` addresses from before this plan redirect to the same
file with `kind=api` set, so no docs link dies. `M229 D`'s rule (an address names what is drawn)
stands and gains the filter.

### D1414

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`D1414` — `--failed` replays the tests that are failing, read from the kept runs.** (`D-RC-16`,
added at `M255`, the user's choice 2026-09-30) A test is *failing* when its newest verdict in
`report/runs/` (`M249`'s history, the pair `file` + declared name) is a failure — pytest's `--lf`
rule, which `P#111`'s second clause already named as the model. `tflw run --failed`, the page's `failed`
chip, the explorer's red dots and ▶ under that chip are then **one set**, and ▶ sends `--failed`
exactly (`D1403` holds). *Reopens* `P#111`'s *the previous run's failures* and `FU-23`'s warning (a
partial run no longer redefines the set, so there is nothing to confess). Nothing failing still
falls back to the full suite with a note (`P#111`). A `--no-keep` run does not move the set, and a
test last run beyond `runs keep N` has no verdict. `.last-run.json` is still written and read by
nothing in tflw — retiring it is §8.3's twelfth item. *Not taken:* keeping `--failed` on the last run and
drawing the chip from it (a red dot outside the `failed` chip — two answers to *what failed*);
the chip as a view filter that runs whole files (▶ would run passing tests).

### D1416

<sub>cited from CHANGELOG.md · lifted from `PLAN_M259_NEW_USER_RUNBOOK.md`</sub>

**`D1416` — the runbook's commands run in CI (asked; recommendation taken)**

A fence tagged ` ```sh runbook ` is **executed** by a new gate, `verify:runbook`:
- in a fresh temp directory;
- against the CLI packed from the commit under test (the same tarball the Action dry-run installs);
- in page order, so the directory accumulates state the way a reader's does.

### D1417

<sub>cited from CHANGELOG.md · lifted from `PLAN_M259_NEW_USER_RUNBOOK.md`</sub>

**`D1417` — the Coffee Shelf ships, through `tflw init --example` (asked; recommendation taken)**

`tflw init --example` writes the Coffee Shelf into the current directory: `server.mjs`, the order
page's three files, `tests/`, `tflw.config`, and a `package.json` script (`"shop": "node
server.mjs"`) if a `package.json` exists. **One source**: `examples/storefront/` stays canonical, and
`bundle.mjs` copies it into `dist/example/` at build. `packages/lang/test/exampleCoverage.test.ts`
therefore still holds the shipped copy to "every statement" with no second corpus.

### D1421

<sub>cited from CHANGELOG.md · lifted from `PLAN_M259_NEW_USER_RUNBOOK.md`</sub>

**`D1421` — the small CLI defects the walk-through found**

- **`G6`:** the `authz coverage` line prints only when the suite declares at least one session.
  Before that it has nothing to judge and nothing to say. The wording loses "unjudgeable" and the
  SPEC section number, and names the fix (`as <session>`) in the reader's words.
- **`G7`:** the `--browser` help reads *"the engine to launch: chromium (default), firefox or
  webkit"*.
- **`G8`:** `runbook/project.md`'s layout section says what `init` writes (`example.tflw` at the
  root) and how a project grows into `tests/`, instead of implying `init` writes the grown layout.

### D1422

<sub>cited from SPEC.md, tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs · lifted from `PLAN_M266_PER_ENV_SECRETS.md`</sub>

| id | decision |
|---|---|
| `D1422` | **`require env A, B` is legal as an entry of an `env` block**, same grammar as the top-level line, repeatable. It is required only when that env is selected. The top-level line keeps its meaning: required under every env. |

### D1423

<sub>cited from SPEC.md · lifted from `PLAN_M266_PER_ENV_SECRETS.md`</sub>

| id | decision |
|---|---|
| `D1423` | **Not in `defaults`.** `defaults` applies to every env, so a `require env` there would be the top-level line with a second spelling. Refused by the checker's existing placement rule (`TF025`), whose hint names the top level first. |

### D1424

<sub>cited from SPEC.md, tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M266_PER_ENV_SECRETS.md`</sub>

| id | decision |
|---|---|
| `D1424` | **What declares a reference depends on where it is written, never on `--env`:** in an `env` block, the top level or that block; in a session or signer scoped `for env a, b`, the top level or **every** env in its scope; anywhere else in the config (unscoped sessions and signers, `defaults`, top-level lines), the top level only. |

### D1425

<sub>cited from SPEC.md · lifted from `PLAN_M266_PER_ENV_SECRETS.md`</sub>

| id | decision |
|---|---|
| `D1425` | **A test file reads top-level declarations only.** A test runs under every env (the language has no per-env test), so a test reading a secret only `staging` declares would make every other env's suite die mid-run. `TF077`'s hint names the envs that do declare it and points at the two repairs: declare it at the top level, or move the read into the env block or into a session scoped to that env. |

### D1426

<sub>cited from SPEC.md, tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs · lifted from `PLAN_M266_PER_ENV_SECRETS.md`</sub>

| id | decision |
|---|---|
| `D1426` | **The startup check requires the top level plus the selected env's block.** Its message names the env when the name came from one: `missing required environment variable: SHOP_TOKEN (required by env staging)`. |

### D1427

<sub>cited from SPEC.md · lifted from `PLAN_M266_PER_ENV_SECRETS.md`</sub>

| id | decision |
|---|---|
| `D1427` | **The redactor pre-registers every declared name that has a value, across all envs**, not just the selected env's. Masking a production token that happens to be set in a staging run costs nothing, and it is the safe direction. |

### D1428

<sub>cited from SPEC.md, tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs · lifted from `PLAN_M266_PER_ENV_SECRETS.md`</sub>

| id | decision |
|---|---|
| `D1428` | **`tflw check`'s note counts the selected env's set** (`ℹ require env: 1 of 3 not set here …`), because that is what the run under the same `--env` would refuse. No change to its shape or exit code. |

### D1429

<sub>cited from tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M266_PER_ENV_SECRETS.md`</sub>

| id | decision |
|---|---|
| `D1429` | **A name declared both at the top level and in an env block is a warning** (new code `TF097`): the block's line says nothing. The quick fix deletes the block's line. |

### D1430

<sub>cited from SPEC.md · lifted from `PLAN_M266_PER_ENV_SECRETS.md`</sub>

| id | decision |
|---|---|
| `D1430` | **`tflw doctor` shows the env's required secrets by name and whether each is set, never a value**, and a required name that is not set is one of the things that fail it (exit 1). This is now the one place a reader can see that two envs differ. *Amended in the build:* the scoping said "informational only, exit codes unchanged", but doctor's own rule is that it fails for exactly the things that stop every run, and `run` refuses before its first request over a missing secret — so doctor printing *nothing here stops a run* would have been false. doctor also resolves against the project's `.env` now, as `run` does; it read the shell alone before. |

### D1431

<sub>cited from SPEC.md, tflw-tests/scripts/verify-doctor.mjs · lifted from `PLAN_M266_PER_ENV_SECRETS.md`</sub>

| id | decision |
|---|---|
| `D1431` | **Chapter 10 drops the `.env` placeholder.** The chapter moves `require env SHOP_TOKEN` into `env staging`, shows `tflw run` under `local` passing without it, and shows the refusal with `--env staging`, which stops before any request, so no staging host is needed. |

### D1432

<sub>cited from SPEC.md, tflw-tests/scripts/verify-doctor.mjs · lifted from `PLAN_M267_DOCTOR.md`</sub>

| id | decision |
| --- | --- |
| D1432 | **A fifth failure: the project does not validate under this env.** One problem line: the count of errors, the first one (`code`, file and line), and the remedy `tflw check --env <env>`. A file that does not parse is one of these errors, so the `suite` line's "do not parse" note goes. Doctor does not print every diagnostic, because `check` is the command that does. |

### D1433

<sub>cited from SPEC.md, tflw-tests/scripts/verify-doctor.mjs · lifted from `PLAN_M267_DOCTOR.md`</sub>

| id | decision |
| --- | --- |
| D1433 | **The browser check names the engine `run` will launch:** Chromium, or the engine `--browser` names. When browser tests exist and that engine is not downloaded, doctor fails and names the engines that are downloaded, so the remedy can be either `tflw install-browsers --browser <engine>` or a different `--browser`. The `browsers` line marks the selected engine. |

### D1434

<sub>cited from SPEC.md · lifted from `PLAN_M267_DOCTOR.md`</sub>

| id | decision |
| --- | --- |
| D1434 | **Doctor accepts the `run` flags whose refusal depends on the project or the machine, with `run`'s meaning:** `--env`, positional files (which narrow validation exactly as they narrow `run`'s), `--browser`, `--allow-public-target`, `--forbid-insecure` and `--no-helpers`, parsed from `run`'s own flag table. Not accepted: a malformed flag value and a filter that selects nothing (`--tag`, `--kind`, `--only`, `--failed`), which are the invocation's mistakes and which `run` names instantly; a `--log-file` that cannot be opened and a demo service that cannot start, which are found only by writing a file and starting a server; and every flag that only changes a run after it starts. |

### D1435

<sub>cited from SPEC.md, tflw-tests/scripts/verify-doctor.mjs · lifted from `PLAN_M267_DOCTOR.md`</sub>

| id | decision |
| --- | --- |
| D1435 | **A warnings tier, marked ⚠, never changes the exit code.** It is printed between the facts and the verdict. It holds probable mistakes: `.env` present and not ignored by git, the count of checker warnings (with `tflw check` as the place to read them), and `insecure true` active for the env. `✓ nothing here stops a run` still prints when only warnings exist. `--json` carries them as `warnings: string[]` beside `problems`. |

### D1436

<sub>cited from SPEC.md, tflw-tests/scripts/verify-doctor.mjs · lifted from `PLAN_M267_DOCTOR.md`</sub>

| id | decision |
| --- | --- |
| D1436 | **Whether git ignores `.env` is git's answer, not a reading of `.gitignore`.** Doctor runs `git check-ignore -q -- .env` in the project: exit 0 is ignored, 1 is a warning, and anything else (not a repository, no git) is no warning. Re-implementing gitignore matching would disagree with git on nested files, negations and global excludes. It is a local process, so doctor stays offline. |

### D1437

<sub>cited from SPEC.md · lifted from `PLAN_M267_DOCTOR.md`</sub>

| id | decision |
| --- | --- |
| D1437 | **`--all-envs` prints one verdict per env** (`✓`, `⚠`, or `✗` with the first problem) and exits 1 if any env fails. It combines with the other accepted flags except `--env`, which is a usage error beside it. `--json` gives `envs: [{ name, ok, problems, warnings }]`. A config with no `env` blocks has one row. |

### D1438

<sub>cited from SPEC.md · lifted from `PLAN_M267_DOCTOR.md`</sub>

| id | decision |
| --- | --- |
| D1438 | **Still out of scope, by decision:** network reachability (`D1370`'s reason stands: a doctor that sends requests is a test run with a different exit code, wrong exactly when the network is the problem); a `--fix` mode (each problem already ends in its remedy, and a read-only command stays read-only); launching a browser to prove it starts (deferred: a downloaded engine can still lack host libraries on Linux, but proving it costs seconds and no user has reported it); comparing the running `tflw` with the project's installed copy (deferred to publish, since nothing is on npm). |

### D1441

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M268_SUPPLY_CHAIN.md`</sub>

| id | decision |
| --- | --- |
| D1441 | **Docs URLs do not change.** Starlight builds with `build.format: 'file'`, `trailingSlash: 'never'` and `base: '/tflw/'`, matching VitePress's `cleanUrls` output on GitHub Pages. A gate compares the old build's page list with the new build's and fails on any page added or lost that the migration did not intend. |

### D1447

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M268_SUPPLY_CHAIN.md`</sub>

| id | decision |
| --- | --- |
| D1447 | **CI audits what ships, and the whole tree at high.** (a) A new gate takes the third-party packages esbuild inlined into every bundle the tarball and the `.vsix` carry, from the same metafiles `collectNotices` reads, at their locked versions, and asks the registry's bulk advisory endpoint about exactly those; it fails on **moderate or worse**. (b) `npm audit --audit-level=high` runs over the whole workspace, dev dependencies included. The `--omit=dev` step and its comment go: they audit a tree no user installs. (a) lands in M268; (b) lands with M269's cutover, since before it the vite advisory is red by known cause. |

### D1448

<sub>cited from tflw-tests/.github/workflows/deps-weekly.yml, tflw-tests/scripts/deprecations-allowlist.json, tflw-tests/scripts/verify-contributing.mjs +1 more · lifted from `PLAN_M268_SUPPLY_CHAIN.md`</sub>

| id | decision |
| --- | --- |
| D1448 | **A weekly deprecation scan in both repositories.** A committed `verify:deprecations` reads every `name@version` in each lockfile against the registry's `deprecated` field and fails on any not in an allowlist; each allowlist entry carries a written reason, and the list starts empty. It runs on a Monday schedule and by hand (`workflow_dispatch`), never per pull request: ~1,200 lookups, and an upstream deprecation must not block an unrelated change. |

### D1450

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M268_SUPPLY_CHAIN.md`</sub>

| id | decision |
| --- | --- |
| D1450 | **The SBOM lists what ships.** The `sbom` artefact is generated from the same bundle list D1447a audits — each package esbuild inlined into the tarball's and the `.vsix`'s bundles, with its version, licence and package URL — as CycloneDX, plus the tarball's declared peers marked optional. `npm sbom --omit=dev` is removed: it describes a tree no user installs and omits the code they run. A gate holds the SBOM's component set equal to the bundle list, so the two cannot drift. |

### D1451

<sub>cited from tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/verify-contributing.mjs · lifted from `PLAN_M268_SUPPLY_CHAIN.md`</sub>

| id | decision |
| --- | --- |
| D1451 | **The sibling's audit fails at moderate.** Both of tflw-tests' audit steps (root and `apiV2`) move from `--audit-level=high` to `--audit-level=moderate`, once M268 has both trees at 0. apiV2 is an application the corpus runs against, so its whole tree is what runs; the same reasoning that holds tflw's shipped code to moderate holds it. |

### D1454

<sub>cited from tflw-tests/.github/dependabot.yml, tflw-tests/.github/workflows/ci.yml, tflw-tests/.github/workflows/deps-weekly.yml +3 more · lifted from `PLAN_M268_SUPPLY_CHAIN.md`</sub>

| id | decision |
| --- | --- |
| D1454 | **Every lockfile the sibling holds is watched.** The CI audit step, the weekly deprecation scan and `dependabot.yml` each cover all five lockfiles (root, `apiV2`, `inventory-service`, `webV2`, `webV2/admin`), and a gate fails when a committed `package-lock.json` exists that any of the three does not name, so a sixth tree cannot be added unwatched. |

### D1457

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M271_DEPENDENCIES.md`</sub>

| id | decision |
|---|---|
| D1457 | **A real version before an override** (amended 2026-12-23, §4a). Two of the three planned overrides are gone. The third, `svgo`, has no clean version, so it keeps one temporary override (owner, 2026-12-23): `SECURITY.md` allows it for a build tool with no fixed release, and `verify:overrides` fails when it is no longer needed. |

### D1460

<sub>cited from tflw-tests/.github/dependabot.yml · lifted from `PLAN_M271_DEPENDENCIES.md`</sub>

| id | decision |
|---|---|
| D1460 | **Dependabot majors stop blocking fixes.** Raise the npm limits so open majors cannot fill them (tflw 2 → 5; the sibling's five entries 1 → 3), and close or take every open major in this milestone. |

### D1461

<sub>cited from tflw-tests/.github/workflows/deps-weekly.yml, tflw-tests/scripts/verify-contributing.mjs, tflw-tests/scripts/weekly-issue.mjs · lifted from `PLAN_M271_DEPENDENCIES.md`</sub>

| id | decision |
|---|---|
| D1461 | **A red weekly scan opens a GitHub issue** (owner, 2026-12-23): one issue, updated in place, closed on green, and the job also runs `npm audit`, so it covers advisories in quiet months. It needs `issues: write` on that one workflow. It does not stop GitHub's inactivity switch-off, but the issue exists before that happens. |

### D1462

<sub>cited from tflw-tests/.github/dependabot.yml · lifted from `PLAN_M271_DEPENDENCIES.md`</sub>

| id | decision |
|---|---|
| D1462 | **TypeScript 7 stays out** (owner, 2026-12-23), as `D1452` had it: its own milestone, both repositories together. tflw#286 and tflw-tests#144 are closed with a pointer, and TypeScript majors go on the Dependabot ignore list until then. |

### D1464

<sub>cited from tflw-tests/.github/dependabot.yml · lifted from `PLAN_M271_DEPENDENCIES.md`</sub>

| id | decision |
|---|---|
| D1464 | `@types/node` stays on the runtime's major. `inventory-service` runs Node 22, so tflw-tests#145 is closed and node-types majors are ignored in the sibling as they are in tflw. |

### D1466

<sub>cited from tflw-tests/.github/dependabot.yml · lifted from `PLAN_M271_DEPENDENCIES.md`</sub>

| id | decision |
|---|---|
| D1466 | The Docker bases move to supported versions and Dependabot gains a `docker` entry per Dockerfile directory. Node stays on 22. |

### D1471

<sub>cited from SPEC.md · lifted from `PLAN_M274_GITHUB_RELEASES.md`</sub>

| id | decision |
|---|---|
| D1471 | **GitHub Releases is how tflw is distributed.** npm happens only on the owner's explicit approval and may be dropped altogether. No page promises it. Supersedes `P#112`'s "the first `npm publish` is `1.0.0`". `D1379` stands: nothing is published without the owner's word, and `"private": true` stays. |

### D1472

<sub>cited from SPEC.md · lifted from `PLAN_M274_GITHUB_RELEASES.md`</sub>

| id | decision |
|---|---|
| D1472 | **The first release is `0.5.0`.** `0.1` to `0.4` are the changelog's internal stages and `0.1.0` already heads an API-only entry. Syntax may change on `0.x`; `1.0.0` still means the grammar is frozen to additions. |

### D1473

<sub>cited from SPEC.md · lifted from `PLAN_M274_GITHUB_RELEASES.md`</sub>

| id | decision |
|---|---|
| D1473 | **Each release carries the CLI `.tgz`, the VS Code `.vsix`, the SBOM and a checksum file, all built from one tag.** |

### D1475

<sub>cited from SPEC.md · lifted from `PLAN_M274_GITHUB_RELEASES.md`</sub>

| id | decision |
|---|---|
| D1475 | **`tflw upgrade` is a new command.** By default it installs fix releases of the same minor line only. When a newer line exists it says so, links the notes and needs `--latest`. After installing it runs `tflw check` and lists the files the new version rejects. |

### D1476

<sub>cited from SPEC.md · lifted from `PLAN_M274_GITHUB_RELEASES.md`</sub>

| id | decision |
|---|---|
| D1476 | **The npm name is not reserved, and the instructions stop trusting it.** CI examples use `npx --no-install tflw`, which fails rather than downloads. The Action installs from the GitHub Release. The remaining risk, somebody else owning `tflw` on npm, is accepted. |

### D1479

<sub>cited from SPEC.md · lifted from `PLAN_M274_GITHUB_RELEASES.md`</sub>

| id | decision |
|---|---|
| D1479 | **`tflw upgrade` ships in `0.5.0`**, works in npm, pnpm and yarn projects, and is the only thing in tflw that contacts GitHub, only when run. |

### D1491

<sub>cited from SPEC.md, tflw-tests/scripts/verify-check-diagnostics.mjs, tflw-tests/tests/.checkonly/nothing-asserted.tflw · lifted from `PLAN_M277_TRUST_AND_ARRIVAL.md`</sub>

| id | decision |
|---|---|
| D1491 | **A test that sends requests and asserts nothing is an error**, in `check` and `run`, functional and workload alike. |

### D1492

<sub>cited from SPEC.md · lifted from `PLAN_M277_TRUST_AND_ARRIVAL.md`</sub>

| id | decision |
|---|---|
| D1492 | **No opt-out**: no marker, no config key. The message suggests `expect status is less than 500` for a plain "is it up?" test. |

### D1493

<sub>cited from SPEC.md · lifted from `PLAN_M277_TRUST_AND_ARRIVAL.md`</sub>

| id | decision |
|---|---|
| D1493 | **`expect all …` on an empty list, and `not equals` on a missing field, always fail** and say why. |

### D1494

<sub>cited from SPEC.md · lifted from `PLAN_M277_TRUST_AND_ARRIVAL.md`</sub>

| id | decision |
|---|---|
| D1494 | **Except `all … not …`**, which passes on an empty list, with a note in the report. The scan's own repro (`expect all body.id not equals "<leaked id>"`) needs it: once the bug is fixed the list may rightly be empty. |

### D1495

<sub>cited from SPEC.md · lifted from `PLAN_M277_TRUST_AND_ARRIVAL.md`</sub>

| id | decision |
|---|---|
| D1495 | **Refused-then-resent requests get their own count and their own threshold.** `error rate` still means iterations that failed. |

### D1496

<sub>cited from SPEC.md · lifted from `PLAN_M277_TRUST_AND_ARRIVAL.md`</sub>

| id | decision |
|---|---|
| D1496 | **The failing check comes first, then the call**: `at shared/a.tflw:3, called from tests/e.tflw:12`. Same in the terminal, the report and VS Code. |

### D1497

<sub>cited from SPEC.md · lifted from `PLAN_M277_TRUST_AND_ARRIVAL.md`</sub>

| id | decision |
|---|---|
| D1497 | **The terminal adds `file:line` only**, no excerpt. |

### D1498

<sub>cited from SPEC.md, tflw-tests/scripts/verify-check-diagnostics.mjs, tflw-tests/tests/.checkonly/empty-data-table.tflw · lifted from `PLAN_M277_TRUST_AND_ARRIVAL.md`</sub>

| id | decision |
|---|---|
| D1498 | **An empty data file is an error** that names the file, in `check` and `run`. |

### D1500

<sub>cited from SPEC.md · lifted from `PLAN_M277_TRUST_AND_ARRIVAL.md`</sub>

| id | decision |
|---|---|
| D1500 | `D1491` covers a test only when nothing in it can fail by itself: browser steps and JS helper calls exempt it, and action calls are followed. `SPEC.md` declined this check because a helper may throw; the exemption answers that. Amend that paragraph. |

### D1501

<sub>cited from SPEC.md · lifted from `PLAN_M277_TRUST_AND_ARRIVAL.md`</sub>

| id | decision |
|---|---|
| D1501 | The new threshold is `threshold resend rate is less than 5%`: resent requests ÷ requests sent. Final wording is checked against the grammar first. |

### D1502

<sub>cited from SPEC.md · lifted from `PLAN_M277_TRUST_AND_ARRIVAL.md`</sub>

| id | decision |
|---|---|
| D1502 | JUnit: `file` and `line` on `testcase`, naming **the test's own file** (the call, for an action), with the full location in the failure text. GitLab shows `file` as the test's file and `mikepenz/action-junit-report` annotates at `file`/`line`; both come from search summaries on 2026-12-25, so confirm at the source. Jenkins' xUnit v2 schema does not allow them on `testcase`: test it, and if it rejects the file, keep the location in the text and make the attributes opt-in. |

### M0

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN.md`</sub>

- **M0 — skeleton + parser.** npm workspace, `lang/` with lexer + recursive-descent parser +
  diagnostics for a minimal **API-flavored** grammar (`test`, `api GET/POST`, `expect
  status/body.path`, `let`/`capture`). Golden tests on AST and on error-message output (errors
  are a feature: snapshot them).

### M1

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

- **M1 — API vertical slice.** Interpreter executes an API-only test via fetch; config dialect
  (envs, `defaults`, 3-tier selection, `require env` + `.env`); core matcher set on
  status/header/body paths; `capture`/chaining; event stream → minimal `report.html` with
  secret redaction from day one; `tflw run` + `tflw init` (API-only scaffold). One real test
  passes against the POC api.

### M2

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

- **M2 — API breadth.** `any`/`all` quantifiers, fail-fast semantics + `wait until api`, named
  services, all four body forms (+ `body text`), `duration`/per-step `timeout`/`without
  redirects`, the `unique`/`random` generator family (incl. `like` templates), seeded runs +
  `--seed` replay, value expressions (arithmetic + date math), actions with `give` returns +
  `import`, JS escape hatch (`use`). An API-only dogfood mini-suite runs green.

### M3

<sub>cited from SPEC.md, tflw-tests/README.md · lifted from `PLAN.md`</sub>

- **M3 — browser half (v0.2.0 public).** Playwright binding: `open/click/fill` + `fill form`,
  tiered selector resolution + `css`/`xpath` escapes + `element` aliases, auto-retrying UI
  expects, the browser half of `session` blocks (cached storage state; the API half shipped in
  M2.6) + fresh context per test, screenshots in the report, lazy `tflw install-browsers`
  (+ `init --ui`) which now also npm-installs the optional `playwright` peer (P#44).
  A mixed UI+API test passes against testFlow-tests' frontend (already built, waiting for this
  milestone — see its own PLAN.md's M2).

### M3a

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/README.md +1 more · lifted from `PROGRESS.md`</sub>

**M3a — browser core: Playwright peer, interaction steps, selector model, UI expects, dialogs**

**Was displaced by the enterprise-readiness arc (`PLAN_ENTERPRISE.md`, decision 2, 2026-07-18);
resumed 2026-07-26 once that arc (M9–M26) finished, re-scoped into M3a–M3e per a same-day
`/grill-me` (`PLAN_BROWSER_PERF_SECURITY.md` §1.12).** M3a is the first slice — the core
vocabulary + selector model + UI-expect retry loop; frames/tabs/downloads/drag-drop (M3b), the
`report/` directory + screenshots (M3c), network observe/mock (M3d), the a11y subject (M3e), LSP
catch-up (M4a), and visual regression (M4b) all follow separately.

### M3b

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/README.md · lifted from `PROGRESS.md`</sub>

**M3b — frames/tabs/windows/downloads, drag-drop, `wait until <ui>`**

Second browser-arc slice, same day as M3a (both under the `PLAN_BROWSER_PERF_SECURITY.md` §1.12
re-scope). Builds directly on M3a's selector model/D6/D7 machinery and `BrowserPageState` — no
architecture changes, only additions.

### M3c

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PROGRESS.md`</sub>

**M3c — `report/` directory, failure screenshots + trace, `--browser`/`--headed`/viewport**

Third browser-arc slice, same day as M3a/M3b's own kickoff (`PLAN_BROWSER_PERF_SECURITY.md`
§1.12). Builds on M3a's `BrowserManager`/`BrowserPageState` — no architecture changes, only
additions: `report/` was already a directory in practice (`report.html`/`junit.xml`/`results.json`/
`.last-run.json` all already lived there, P#111) — what M3c actually adds is the
`assets/` subdirectory plus everything that fills it.

### M3d

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PROGRESS.md`</sub>

**M3d — network observation + `intercept`/`stub`**

Fourth browser-arc slice, same day as M3a/M3b/M3c (`PLAN_BROWSER_PERF_SECURITY.md` §1.12). No
architecture changes — reuses M3a's `BrowserManager`/`BrowserPageState` and (per §5.3's existing
response-subject shape) `status`/`header`/`body`/`body text` rather than inventing parallel
subjects. Decided against a second `intercept` keyword: the plan's "`intercept`/`stub` grammar"
reads as shorthand for one feature area, not two overlapping constructs — `stub` alone covers it.

### M3e

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PROGRESS.md`</sub>

**M3e — accessibility subject (axe-core)**

- [x] `page` subject (ast.ts/parser.ts) — a bare subject like `RequestSubject`, meaningful only
      with the new `hasNoA11yViolations` matcher; `expect`/`check page has no [<severity>] a11y
      violations`, `<severity>` one of `minor`/`moderate`/`serious`/`critical` (axe-core's own
      impact scale), optional
- [x] Severity is a **floor, not an exact match** — `has no serious a11y violations` also counts
      `critical` findings (`filterBySeverity`, `finding.ts`), so a worse violation can't quietly
      slip under a lower bar; deliberate house-style decision, documented in SPEC §9.8
- [x] Real axe-core integration (`a11y.ts`): `axe-core` is a second optional peer dependency
      alongside `playwright` (D5's exact dynamic-import-on-first-use pattern — `import.meta.resolve`
      resolves `axe-core/axe.min.js`, read once and injected via `page.addScriptTag`, cached per
      page via a `window.axe` presence check so a retry-poll doesn't re-inject on every iteration);
      `page.evaluate(() => axe.run())` maps real violations onto the generic `Finding` model
- [x] **Scan-and-assert machinery built for reuse** (D14's explicit requirement): `finding.ts` is
      scanner-agnostic (`Severity`/`SEVERITY_RANK`/`Finding`/`filterBySeverity`) with zero
      axe-core/Playwright imports — `a11y.ts` is the only file that knows axe-core exists. The
      pentest scan arc (v1.2.0) is meant to map its own findings onto this same `Finding` shape
      instead of inventing a second severity vocabulary and filter/count implementation
- [x] `execA11yExpect` (interpreter.ts) retries to `timeout expect` like `execUiExpect`/
      `execNetworkExpect` — re-runs a full scan on *every* poll (not cached once), so a page still
      hydrating (a label attached once data loads) gets the same "not yet, not never" grace a
      not-yet-rendered locator already has; verified with a real page that fixes its own violation
      400ms after load and a test with no explicit wait
- [x] A failing assertion lists up to 5 real violations (rule id/severity/description/target
      pointer) in the failure message, not just a count — the diagnostics pillar applied here too
- [x] `checkRequestAssertions` (checker.ts) updated so `page` is exempt from the connects/fails
      "can't combine with a response-based assertion" restriction (TF031), same reasoning as M3d's
      `NetworkRequestSubject` exemption — it reads the page's DOM, not the `api` step's response
- [ ] Dogfood against testFlow-tests' `webV2` frontend — still waits on the eventual `.tflw` UI
      suite itself (M7's acceptance corpus, not this milestone) and its planned
      deliberately-inaccessible dogfood corner (PLAN_BROWSER_PERF_SECURITY.md §4.1); M3e is
      verified via this repo's own real-browser suite (below), same as M3a–M3d were

### M4

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

- **M4 — browser-era polish.** Trimmed twice (P#40, P#47): tags/hooks/retry/check/tables/
  junit went to M2.5, parallel workers to M2.6. What remains: full report polish once M3 lands
  (screenshots per browser step alongside the API panels/timeline), and hardening workers for
  browser-sized suites (worker_threads/processes behind the same `workers` setting if in-process
  concurrency proves insufficient).

### M4a

<sub>cited from SPEC.md, tflw-tests/tflw-acceptance/README.md · lifted from `PROGRESS.md`</sub>

**M4a — browser-arc LSP + VS Code catch-up**

Batched at the end of the arc rather than per-construct (D24b) — editor support degrades
gracefully mid-arc, and the per-construct multiplier isn't worth paying three times over M3a–M3e.

### M4b

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/tests/mixed/storefront.tflw · lifted from `PROGRESS.md`</sub>

**M4b — visual regression**

PLAN_BROWSER_PERF_SECURITY.md §1.10/§1.11/D15's design, built end to end: a new `matchesSnapshot`
matcher (`expect page|<locator> matches snapshot "<name>" [mask <locator>]*`) plus a runtime-owned
compare/update pipeline — no existing infrastructure to lean on beyond D12's `report/` directory
(already in place) and Playwright's own `screenshot({ mask })` option, which turned out to be the
exact mechanism D15 was asking for.

### M5

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

- **M5 — coding UX.** `tflw watch` (headed re-run, browser stays open, reuses the last failing
  seed), tiered-resolution failure diagnosis with near-match suggestions, `tflw pick`, VS Code
  extension.

### M6

<sub>cited from SPEC.md · lifted from `PLAN.md`</sub>

- **M6 — reuse pass.** Similarity detection across the suite → diagnostics with prepared
  extraction → `tflw refactor apply`. Tested on deliberately duplicated tests in testFlow-tests
  (its own PLAN.md's M4).

### M7

<sub>cited from SPEC.md, tflw-tests/tflw-acceptance/README.md · lifted from `PLAN.md`</sub>

- **M7 — acceptance (the browser arc's own gate, `0.2.0`-equivalent — P#112 amends the
  original "1.0 gate" framing below).** Build out the 10-test dogfood suite (testFlow-tests) + its
  own feature extensions; run the side-by-side vs raw Playwright; write FINDINGS in PROGRESS.md.
  This verdict gates the **browser arc** (P#41, P#50 as originally written; P#112
  clarifies it isn't the literal `1.0.0` publish gate — that now waits on perf + pentest + a final
  integrated acceptance pass too), not the first publish (that happened at M2.7): on a win, ship
  `tflw migrate` (P#45's deliverable) and freeze the grammar additive-only (P#38) —
  both done, unaffected by the version-label correction.

### M9

<sub>cited from CHANGELOG.md · lifted from `PLAN.md`</sub>

- **M9 — Auth (enterprise arc cluster 1 of 6).** Added by `PLAN_ENTERPRISE.md` (decisions 1–3, 13,
  14; see decision 99 for the full writeup) — the first cluster of the enterprise-readiness arc,
  which **displaces M3 (browser half)** as tflw's next work. Session refresh-on-401 + TTL expiry
  (general — works for any session, not just oauth2); `oauth2` session sugar (client-credentials
  grant, built on top of refresh); mTLS client certs (`cert`/`key` config, a narrowly-scoped bundled
  `undici` dependency, `dist/cli.cjs` bundle-format fix). Immediately followed by testFlow-tests'
  M22 consumption milestone (nginx TLS sidecar + `/oauth/token` fixture + real `.tflw` coverage)
  before cluster 2 (Safety/redaction) starts.

### M10

<sub>cited inside a range only · lifted from `PLAN.md`</sub>

- **M10 — Safety/redaction (enterprise arc cluster 2 of 6).** Added by `PLAN_ENTERPRISE.md`
  (decisions 5/9/14; see decision 101 for the full writeup) — immediately follows cluster 1 (M9).
  `allow hosts` config allowlist (accumulates like `header`; enforced before any network I/O, both
  for `api` steps and the `oauth2` token request); `--forbid-insecure` CI policy gate; `evidence
  full|headers-only|none` + `--evidence` override (trims the report-only trace, never what
  `expect`/`capture` see); `redact body.email, body.*.address` declarative field masking (a
  separate path type from `expect`/`capture`'s, distinct mechanism from the existing taint-based
  secret redaction). Immediately followed by testFlow-tests' M23 consumption milestone (a new
  PII-rich profile/export apiV2 fixture + real `.tflw` coverage) before cluster 3 (Contract +
  Retry-After) starts.

### M11

<sub>cited from packages/lang/GRAMMAR.md · lifted from `PLAN.md`</sub>

- **M11 — Contract + Retry-After (enterprise arc cluster 3 of 6).** Added by `PLAN_ENTERPRISE.md`
  (decisions 5/6/14; see decision 102 for the full writeup) — immediately follows cluster 2 (M10),
  closes TFLW-GAPS.md gaps #5 and #6. `expect body matches schema "Name" from "source"` contract
  validation (real ajv against an API's own `/openapi.json`, a second bundled dependency alongside
  `undici`, `evaluateExpect`/`execExpect` now async to fetch it); `retry honoring "Retry-After" up
  to N`, a per-`api`-step retry clause (not a reuse of `test … retry N`, which retries the whole
  test) that re-issues just one request, honoring both seconds- and HTTP-date-format headers.
  Immediately followed by testFlow-tests' M24 consumption milestone (new `retry-demo`/
  `contract-demo` apiV2 fixtures + real `.tflw` coverage) before cluster 4 (CI ergonomics) starts.

### M12

<sub>cited inside a range only · lifted from `PLAN.md`</sub>

103. **M12 — Documentation site** — cluster 4 of the (now 8-cluster) enterprise-readiness arc
    (`PLAN_ENTERPRISE.md` decision 16, a `/grill-me` session 2026-07-19), immediately following
    cluster 3 (P#102). Unlike clusters 1–3, this cluster adds no DSL grammar or runtime
    behavior, so it has **no testFlow-tests consumption milestone** — the cadence exception
    enterprise decision 16 documents. Six lettered sub-parts, from a canonical `spec-data.ts` manifest
    through a new VitePress `docs-site` workspace, a parse-and-check playground, a `GRAMMAR.md`
    rewrite and a README trimmed to a landing page, to the workflow that publishes the site.

### M13

<sub>cited from SPEC.md · lifted from `PLAN_M13_LSP.md`</sub>

**M13 — LSP (enterprise arc cluster 5 of 8)**

The full v1 language-server feature set — diagnostics, hover, go-to-definition, autocomplete,
rename, signature help — in one milestone, behind a new `tflw lsp` subcommand serving a new
`packages/lsp-server`. `packages/vscode` is rewritten as a thin `vscode-languageclient` shell over
it, which is what turns a VS Code feature set into an editor-independent one.

### M14

<sub>cited inside a range only · lifted from `PLAN.md`</sub>

108. **M14 — Connection-failure assertions: `request connects`/`fails`** — cluster 5.5 of the
    enterprise-readiness arc (`PLAN_ENTERPRISE.md` decisions 18–19, a third `/grill-me` session
    2026-07-20, prompted by planning `testFlow-tests` CI). Closes the gap enterprise decision 18 identified:
    a request that fails *before* any HTTP response exists (a TLS handshake rejection, DNS
    failure, `ECONNREFUSED`, an `allow hosts` block) always crashed the whole test fail-fast, with
    no way to write a genuinely passing regression test proving a guardrail actually triggers.
    Full fidelity across every package — grammar, checker, runtime, language server, docs and
    tests — the same bar as clusters 1–3.

### M15

<sub>cited inside a range only · lifted from `PLAN.md`</sub>

109. **M15 — Docs site polish: diagnostic codes reference + home page "Why tflw"** — cluster 9 of
    the enterprise-readiness arc (`PLAN_ENTERPRISE.md` decision 20, a fourth `/grill-me` session
    2026-07-20, a proactive readability/guidance audit of the live docs site — not a reaction to a
    specific complaint). Cadence exception like clusters 4/5: no new DSL grammar or runtime
    behavior, so no `testFlow-tests` consumption milestone.

### M16

<sub>cited inside a range only · lifted from `PLAN.md`</sub>

110. **M16 — Docs site: running & debugging tests guide + getting-started prerequisites** — a
    direct follow-up to M15/P#109 (cluster 9), user-reported this session (not a `/grill-me`
    interview — a scoped, self-contained content gap, same weight as the `.gitignore` fix folded
    into M15). The user pointed out the doc site had almost no material on actually *running* a
    test (what the CLI prints), *debugging* a failure, or the pre-conditions needed before `tflw
    run` works at all — `getting-started.md`/`first-test.md` showed the `.tflw` snippet and the
    `npx tflw run` command but never what success or failure actually look like in a terminal, and
    nothing walked through `--verbose`/`--only`/`--seed`/`tflw check`/`report.html` as a debugging
    workflow (those flags existed only as a bare table in `reference/cli.md`).

### M17

<sub>cited inside a range only · lifted from `PLAN.md`</sub>

111. **M17 — CI ergonomics + console/log output** — enterprise arc cluster 6
    (`PLAN_ENTERPRISE.md` decision 21, a fifth `/grill-me` session 2026-07-20). Enterprise decision 7's
    original scope (`--format json`/`results.json`, `--failed`, `--bail`) plus a second topic
    folded in at the user's request: console/log output (NDJSON event stream, timestamps, GitHub
    Actions log grouping, `--log-file`). Not cadence-exempted (unlike clusters 4/5/9) — this is a
    real CLI/runtime behavior change, so it gets a normal `testFlow-tests` consumption milestone,
    merged into enterprise decision 19/`PLAN_CI.md` rather than a separate one (see that decision's amended
    note, 2026-07-20).

### M18

<sub>cited from SPEC.md · lifted from `PROGRESS.md`</sub>

| Milestone | Status | Started | Finished |
|---|---|---|---|
| M18 — gap #9 backfill: spec-data/LSP/docs-site/VS Code for `base64`/`hex`/`url` (enterprise arc cluster 8 kickoff) | ✅ | 2026-07-23 | 2026-07-23 |

### M19

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/tests/api/mechanics/body-types.tflw · lifted from `PROGRESS.md`</sub>

| Milestone | Status | Started | Finished |
|---|---|---|---|
| M19 — gap #10: `upload ... type "..."` Content-Type (enterprise arc cluster 8) | ✅ | 2026-07-23 | 2026-07-23 |

### M20

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

| Milestone | Status | Started | Finished |
|---|---|---|---|
| M20 — test-coverage audit follow-up: VS Code extension activation test | ✅ | 2026-07-23 | 2026-07-23 |

### M21

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

| Milestone | Status | Started | Finished |
|---|---|---|---|
| M21 — test-coverage audit follow-up: root `c8` coverage tooling | ✅ | 2026-07-23 | 2026-07-23 |

### M22

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/refresh-own-identifiers.mjs, tflw-tests/scripts/verify-notation-parity.mjs +1 more · lifted from `PROGRESS.md`</sub>

| Milestone | Status | Started | Finished |
|---|---|---|---|
| M22 — test-coverage audit follow-up: docs-site `.tflw` sample verification | ✅ | 2026-07-23 | 2026-07-23 |

### M23

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

| Milestone | Status | Started | Finished |
|---|---|---|---|
| M23 — gap #16: `HEAD`/`OPTIONS` HTTP methods | ✅ | 2026-07-25 | 2026-07-25 |

### M24

<sub>cited from tflw-tests/tests/api/orders/order-receipts.tflw · lifted from `PROGRESS.md`</sub>

| Milestone | Status | Started | Finished |
|---|---|---|---|
| M24 — gap #17: binary-safe body assertion (`body bytes` + `matches file`) | ✅ | 2026-07-25 | 2026-07-25 |

### M25

<sub>cited from tflw-tests/README.md, tflw-tests/tests/api/orders/file-formats.tflw · lifted from `PROGRESS.md`</sub>

| Milestone | Status | Started | Finished |
|---|---|---|---|
| M25 — gap #19: content-aware body parsing (`body csv` + `body pdf text`) | ✅ | 2026-07-25 | 2026-07-25 |

### M26

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

| Milestone | Status | Started | Finished |
|---|---|---|---|
| M26 — gap #15: `redact` now masks `capture`/`expect` step-detail text, not just the trace | ✅ | 2026-07-26 | 2026-07-26 |

### M27

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN.md`</sub>

113. **M27 — User-defined logging: the `log` statement.** A `/grill-me` session (2026-07-29,
     `PLAN_LOG.md`) found tflw had no `log`/`print`/`note` statement anywhere — the closest
     precedent was `capture`'s fixed-format one-line `detail`, not a freeform user message. New
     first-class DSL statement: `log [debug|info|warn|error] "message with {var}" [to
     console|html|both]` — level defaults `info`, destination defaults to `tflw.config`'s new `log
     destination` key (itself defaulting `both`). A `log` step is unconditional author signal, not
     step-execution plumbing: it always succeeds (never fails a test), and its console line prints
     regardless of `--verbose`/the enclosing test's pass-fail — the one console-output rule in tflw
     that isn't `--verbose`-gated. Structured output stays complete regardless of destination/level
     (`results.json`/`--format ndjson` always carry every `log` step); only the two human-facing
     renderers (console text, `report.html`) filter by the resolved `log destination`/`log level`
     (new `tflw.config` keys, `--log-output`/`--log-level` CLI overrides — same config-default/
     CLI-override precedence `evidence` already established, P#101c). `--log-output` only
     ever reaches a bare `log "…"` call; an explicit per-statement `to …` always wins. Full grammar/
     data-model/precedence design lives in `PLAN_LOG.md` (decisions 113–124 there, folded into this
     single entry here rather than 12 separate PLAN.md entries, mirroring decision 104's LSP
     precedent). A genuine, incidental consequence: `log` joining `STATEMENT_KEYWORDS` means the
     reuse pass's existing keyword-collision guard (`reuse.ts:615-634`, already defending
     `open`/`close`-shaped names) now also fires for a generated action name starting with "log"
     (e.g. a "Log In" button) — two pre-existing tests' fixtures happened to trigger this and were
     updated to expect the "the "-prefixed name, not a product bug. No testFlow-tests consumption
     milestone was scoped as part of this implementation session — see `PLAN_LOG.md`'s own
     "downstream, not part of this milestone" note.

### M28

<sub>cited from CHANGELOG.md · lifted from `PLAN.md`</sub>

114. **M28 — `log` catches up to editor tooling (LSP + VS Code).** M27 added `log` to
     `STATEMENT_KEYWORDS` but never touched `packages/lsp-server`/`packages/vscode`, per
     `PLAN_LOG.md`'s own flagged follow-on (same pattern M9-M11 each got a dedicated LSP catch-up
     later, at M13/P#104). Full design + direct-read evidence in `PLAN_LOG_LSP.md`. Four
     independently-maintained keyword lists that `STATEMENT_KEYWORDS` additions don't propagate to
     for free each needed `'log'` added by hand: `tflw.tmLanguage.json`'s static TextMate grammar
     (`keywords-statement`, line 58 — `log` rendered fully unstyled before this), `semanticTokens.ts`'s
     `KEYWORDS` set (the richer, theme-independent VS Code coloring path wired through
     `lsp-server/server.ts`'s live `semanticTokens.on` handler, P#105), `lsp-server`'s
     `completion.ts`'s `STEP_KEYWORDS` (autocomplete at a step position never offered `log`), and
     `symbols.ts`'s `walkSteps()` switch (a `{var}` referenced only inside a `log` message was
     invisible to hover/go-to-def/rename — silently, since a checker-clean file just produced an
     empty ref list for that span, no error). `findNodeAtOffset.ts`'s `children()` dispatch also
     gained a `LogStmt` case for consistency with its own stated exhaustiveness invariant, though
     traced-and-confirmed inert (a `log` message is a plain `StringLit`, never nesting a
     `Matcher`/generator/`CallExpr`, so nothing downstream currently needs to walk into it).
     Deliberately left alone: `log`'s own sub-vocabulary (level/destination words) gets no grammar/
     semantic-token treatment, matching `evidence`'s un-colored level words; no VS Code snippet,
     matching every other single-line statement's lack of one; `reuse.ts`'s `ELIGIBLE_STEP_TYPES`
     (unrelated `tflw check`/`refactor` feature, not LSP). No `testFlow-tests` consumption milestone
     — this is editor-only behavior the `.tflw` suite has no way to exercise, same exception M13
     itself carried.

### M29

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +2 more · lifted from `PROGRESS.md`</sub>

**M29 — perf arc: `scenario`/`threshold` grammar + single-scenario load engine**

`PLAN_BROWSER_PERF_SECURITY.md` §2 (D16-D19, D24a) + the milestone-scoping decisions D26-D31
(`/grill-me`, 2026-07-30). First real milestone of the performance arc (v0.3.0) — a second,
dedicated execution model alongside `test`, following perf-0 (testFlow-tests' contended checkout
target, landed first per D27). Scope, per the §2.6 table: `scenario`/`threshold` grammar + checker;
both workload models; `think`/iteration-scoped-`expect` semantics + D26's after-hook-skip-by-
default; single scenario only (M30 lifts this); `tflw init --load` scaffold; docs-site + reporter
stub.

### M30

<sub>cited from SPEC.md · lifted from `PROGRESS.md`</sub>

**M30 — perf arc: concurrent multi-scenario runs**

`PLAN_BROWSER_PERF_SECURITY.md` §2.6 (D29), amending D16/D17 — lifts M29's "at most one `scenario`
per file" restriction: `tflw load` now runs every `scenario` in a file **concurrently**, still
single-process (M31 is where multi-process scaling lands). R6's combined-vs-per-scenario metric
split (`PLAN_REPORTS_PERF_SECURITY.md`) is built now rather than deferred to M32's full reporter,
since a multi-scenario report is meaningless without it.

### M31

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PROGRESS.md`</sub>

**M31 — perf arc: multi-process generator + self-diagnosis**

`PLAN_BROWSER_PERF_SECURITY.md` §2.6 (D19, folded per D28): `tflw load --workers N` (N>1) forks N
OS processes instead of scaling in one — load generation is CPU-bound (TLS, JSON parse, ajv,
redaction scanning) and Node caps at one core per process, the same reason k6 is written in Go.
Each process runs an equal (±1) striped share of every scenario's `users`/`rps` target and reports
back through a compact histogram, not raw samples (R4); every run — 1 process or many — now also
self-diagnoses its own event-loop lag/CPU and warns when tflw's own generator was the bottleneck
(D28, "the same per-process worker loop already being instrumented for the histogram merge").

### M32

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PROGRESS.md`</sub>

**M32 — perf arc: full `LoadReport` design**

`PLAN_BROWSER_PERF_SECURITY.md` §2.6's M32 row: "Thresholds + output: metrics JSON, junit mapping,
`load-report.html` inline-SVG charts, live console + partial-on-SIGINT, inconclusive exit code" —
the reporter half of D24b's completion bar, spec'd in full by `PLAN_REPORTS_PERF_SECURITY.md`
R1-R6/R11. M29-M31 built a correct engine with a deliberate "reporter stub"; this milestone builds
the actual report the plan designed on top of it, without touching the engine's VU/threshold logic.

### M33

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PROGRESS.md`</sub>

**M33 — perf-arc LSP + VS Code catch-up**

`PLAN_BROWSER_PERF_SECURITY.md` §2.6's M33 row / D24b's completion bar: "LSP + VS Code support is
*batched at the end of each arc* rather than per-construct." No new grammar/SPEC surface this
milestone — the actual work was the same kind of audit M4a ran for the browser arc, applied to the
M29-M32 load-testing constructs (`scenario`, `ramp to … users|rps over …`, `threshold`, `cleanup`,
`think`): walk every AST-consuming tooling layer in `packages/lang`/`packages/lsp-server`/
`packages/vscode` and check it against what M29-M32 actually shipped. Unlike M4a — which found a
mix of stale-but-present coverage and a few genuine gaps — this audit found **zero** coverage of
the load-testing grammar in *any* of the five tooling layers, confirmed by grep before touching
anything: `program.scenarios` was never even iterated by `symbols.ts`, and `ScenarioDecl` had no
case at all in `findNodeAtOffset.ts`'s dispatch (silently falling into `default: return []`) — a
`scenario` file wasn't just under-colored the way a browser-arc file was pre-M4a, it was entirely
inert to the LSP: no hover, no go-to-definition, no rename, no semantic coloring, no autocomplete,
and no VS Code syntax highlighting past the bare `expect`/`api` vocabulary a scenario body happens
to share with a `test`.

### M34

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/README.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS.md +2 more · lifted from `PROGRESS.md`</sub>

**M34 — perf arc acceptance**

D31's gate — the perf arc's own dogfood acceptance, `0.3.0`-equivalent (D25: not a publish). Full
write-up lives in `acceptance/README.md`'s new "perf leg" section (numbers table, root-cause
isolation table, both bugs found, both diagnostics' real output) — this entry summarizes it and
records what building it actually required, since this milestone turned out to be far more than a
pure acceptance-testing pass.

### M35

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M36_SESSION_REFRESH.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

| ID | Scope |
|---|---|
| **M35** | Load-engine hardening (D32) — close the tflw-vs-k6 gap M34 found and root-caused but did not fix; re-run M34's own acceptance comparison unchanged once fixed, to see whether D31's numeric half now holds. **M35a/M35a-2/M35b done 2026-07-31 (root cause found: an unconditional `undici` npm import in `http.ts` cripples Node's built-in global `fetch()` — see §2.7/FINDINGS_M35B_ROOT_CAUSE.md). M35c done 2026-07-31 (mTLS dispatch isolated into a dedicated child process; ~12.8x throughput improvement on the isolated 1-VU harness, all 372 runtime + 106 CLI tests green). M35d done 2026-07-31 — real, mixed result: the fix is verified and worth keeping, but does NOT close the gap on M34's real contended acceptance target (tflw still ~173-191/s vs k6's 620/s, same ~3.2-3.4x as before); back-off-dominated real latency swamps the ~1.4ms/call the fix saves. D33a's ~10% tolerance is not met — see acceptance/README.md's "M35d — re-measured" section. M35 complete; residual gap left open, not chased further per D33c/D35/D38.** |

### M35a

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M35B_INVESTIGATION.md +10 more · lifted from `PROGRESS.md`</sub>

**M35a — load-engine hardening: CPU-profile the tflw-vs-k6 gap**

Scoped via `/grill-me` as D32/D33 (`PLAN_BROWSER_PERF_SECURITY.md` §2.7) directly off M34's own
"not built this milestone" line above. D33's starting hypothesis — that `execApi` unconditionally
building a fully-redacted request/response trace on every load iteration, then discarding the
whole thing (`runLoad`'s `runIteration` only ever reads `.ok`/`.error`/a `think`-duration filter,
never the trace) — was grounded in reading the code, not a guess, and predicted the right shape of
symptom (POST costs more than GET, doesn't scale with `--workers`). **M35a's own job was to check
that hypothesis against a real CPU profile before anyone wrote a line of fix code — and the profile
refuted it.**

### M35b

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M35B_INVESTIGATION.md +10 more · lifted from `PROGRESS.md`</sub>

**M35b — root-cause via direct instrumentation**

Two bounded diagnostic passes per D35's time-box, against the isolated echo-server harness only
(D36). Full write-up: `acceptance/perf/profile/FINDINGS_M35B_ROOT_CAUSE.md`. (1) A `node --prof`
V8 tick-log pass resolved `--cpu-prof`'s bare `(idle)` bucket to `__syscall_cancel_arch_end` —
79.1% of ticks, confirming genuinely-blocked-in-syscall but with no resolvable JS caller;
inconclusive alone, as anticipated. (2) Temporary `performance.now()` checkpoints inside the real
`execSteps`/`execApi`/`sendRequest` call chain (not a reimplementation, reverted after use) found
it: interpreter-side overhead is only ~8% of iteration time, but `fetch()` itself averages
~1.4ms/call against a *zero-latency* server — ~20x `raw-fetch-bench.mjs`'s own steady-state
`fetch()` calls, the identical global `fetch()` function. **Root cause: `http.ts` unconditionally
imports the standalone `undici` npm package at module scope** (for the mTLS `Agent` path, SPEC
§3.5) — a decisive isolated test showed merely importing `undici` (any export, never called) is an
**18.6x** slowdown to Node's separate built-in global `fetch()`, independent of whether mTLS is
ever exercised in the run. Per D37, stopped here and checked in with the user before writing any
fix code — no runtime/CLI/reporter code changed this sub-milestone.

### M35c

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M35B_ROOT_CAUSE.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M36_SESSION_REFRESH.md · lifted from `PROGRESS.md`</sub>

**M35c — fix: isolate mTLS dispatch into a dedicated child process**

The entire mTLS dispatch path moved into a dedicated, lazily-spawned child process
(`packages/runtime/src/mtlsWorker.ts` + `mtlsWorkerEntry.ts`) so `undici` is never imported on the
main thread at all, regardless of whether/when mTLS requests happen in the run — a deferred import
alone wouldn't have covered mixed mTLS/non-mTLS runs, since the poisoning is process-global, not
per-call. `bundle.mjs` gains a second `esbuild.build()` call emitting `dist/mtls-worker.cjs`
alongside `dist/cli.cjs`; `http.ts` loses its top-level `undici` import entirely; `cli.ts`'s
`main()` teardown gains `shutdownMtlsWorker()` so the worker child doesn't outlive the run.
**Verified**: all 372 runtime tests + 106 CLI tests pass unchanged, including the real-TLS
`mtls.test.ts` suite both in dev/tsx and end-to-end through the bundled CLI against a real
client-cert-requiring HTTPS server, plus a new `pack.test.ts` assertion confirming
`dist/mtls-worker.cjs` ships alongside `dist/cli.cjs` with zero added runtime dependencies.
Isolated 1-VU harness: 349 → 4,470 iter/s (**~12.8x**). Full write-up:
`acceptance/perf/profile/FINDINGS_M35B_ROOT_CAUSE.md`.

### M35d

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M35B_ROOT_CAUSE.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M36_CONCURRENCY.md +1 more · lifted from `PROGRESS.md`</sub>

**M35d — re-measure against the real acceptance target/k6**

Re-ran M34's own acceptance artifacts unchanged (`acceptance/perf/tflw/checkout-burst.tflw` vs.
`acceptance/perf/k6/checkout-burst.js`) against a fresh testFlow-tests stack + load-target reset —
twice for tflw (noise check), once for k6. k6 reproduced its own M34 baseline almost exactly
(620/s vs. 624/s), confirming a fair, non-noisy re-run. **tflw: 172.6/s and 191.1/s (avg ~182/s)
vs. M34's original 195/s — unchanged within noise, not improved.** Gap to k6 stayed ~3.2-3.4x,
statistically the same as M34's ~3.2x. Mechanism: M35b's own instrumentation found the poisoned
`fetch()` cost ~1.4ms/call more than it should — against a zero-latency echo server that *is* the
whole per-call cost (hence the 12.8-26x isolated win), but against this real target both runs'
back-off diagnostics show VUs 84-86% blocked on genuine network/Postgres row-lock wait — a ~1.4ms
tax is noise against that. A re-check of M34's two GET-only isolation rows (no writes, no
contention confound) did show a small, real gain (+3-11%), consistent with the mechanism, since
those rows were unknowingly running under the same poisoned `fetch()` throughout M34's original
run too. The two POST-uncontended isolation rows were **not** re-measured as a clean comparison —
this environment's single shared `LOAD_USER_EMAIL` for all 60 VUs makes any user-scoped POST land
on one shared DB row regardless of client speed (94% measured back-off); flagged as an environment
limitation rather than chased, per D33c/D35/D38. **Verdict: the M35b/M35c fix is real, verified,
and worth keeping — a genuine process-wide bug that silently taxed every `tflw run`/`tflw load`
invocation, mTLS or not — but it is not the dominant driver of M34's ~3x real-target gap.** That
gap's true cause was left open at the end of this sub-milestone. Full write-up:
`acceptance/README.md`'s "M35d — re-measured after the M35b/M35c fix" section;
`PLAN_BROWSER_PERF_SECURITY.md` §2.7's Acceptance bar marked "Not met." M35 (all of a-d) complete
as of this sub-milestone.

### M36

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M36_CONCURRENCY.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M36_SESSION_REFRESH.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

**M36 — continued investigation: client-side concurrency ceiling**

Scoped 2026-08-01, directly at the user's request immediately following M35d — the user chose to
keep investigating the residual ~3.2-3.4x gap rather than accept it as closed. This explicitly
reopens work past D33d's "M35 completes before the pentest arc starts" ordering; recorded as an
intentional user override, not a process lapse.

### M37

<sub>cited from CHANGELOG.md, tflw-tests/tflw-acceptance/README.md · lifted from `PROGRESS.md`</sub>

**M37 — fix D43's bug (scoped 2026-08-01)**

Scoped 2026-08-01 via a `/grill-me`-style round (D44-D46, `PLAN_BROWSER_PERF_SECURITY.md` §2.8) —
three open branches resolved with the user before any code was written:

- **D44 (fix strategy):** `runLoadCore`'s per-iteration session state stops cloning a frozen
  `baseSessionHeaders`/`baseCookieJar` snapshot and instead calls `sessionCache.ensure(name, ...)`
  fresh every iteration — cheap on a cache hit (the normal case), and it means any VU's reactive
  401-triggered refresh becomes immediately visible to every other VU's next iteration, not just
  its own. The upfront fail-fast session-establishment call before the VU loop starts is unchanged.
- **D45 (relogin-storm guard, user opted to include it in this pass):** `refreshSessions` currently
  invalidates the session cache unconditionally on a 401, even if another VU already refreshed it
  moments earlier — `SessionCache` gains an opaque `currentRef`/guarded `reestablish` pair (same
  identity-guard pattern its own TTL-eviction logic already uses) so a stale-triggered refresh never
  clobbers a fresher one; `EvalCtx` gains an optional `sessionRefs` map, populated only at D44's new
  load-path call site (the regular `tflw run` path is untouched, zero regression risk there).
- **D46 (milestone scope):** fix + unit tests only. Re-measuring `checkout-burst.tflw` against k6
  and updating `acceptance/README.md`'s verdict is a separate follow-up milestone (M38, reserved,
  not yet scoped) — mirrors this arc's own M35b→M35c→M35d split.

### M38

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PROGRESS.md`</sub>

**M38 — re-measured (2026-08-01)**

Picked up immediately after M37 in the same session. Mirrors M35d's own procedure after M35c:

- Brought up testFlow-tests' Docker stack fresh (`node cli.mjs start` in that repo).
- **Rebuilt tflw's CLI bundle first** (`npm run build`) — the checked-in `dist/cli.cjs` predated
  the M37 commit by a couple hours, so the first sanity check would have silently re-measured the
  *pre-fix* code. Caught by comparing the bundle's mtime against `git log -1`'s commit time before
  running anything, not after getting a suspicious number.
- Reset the load target (`POST /admin/load/reset`, bearer admin auth via `admin@example.com`) once
  before each of three runs: tflw twice (noise check), k6 once — same methodology M35d used.

### M39

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/README.md · lifted from `PROGRESS.md`</sub>

**M39 — confirm the residual gap is real (scoped 2026-08-01)**

Scoped 2026-08-01 via `/grill-me`, at the user's explicit request following M38 ("plan out a
series of tests with tflw and k6 to confirm this gap is real"). Rebuilds M34's original
GET-only → POST-uncontended → POST-contended isolation ladder, but with **k6 counterparts at every
rung** — M34's own table only ever compared tflw against a raw `fetch` script, never k6, so it's
never actually shown where along that ladder the tflw-vs-k6 gap (the one D33a's tolerance is about)
opens or widens. Five rungs total: echo-server GET-only + POST (2, new k6 scripts needed, no
contention mechanism on this harness) and dogfood GET-only + POST-uncontended + POST-contended (3
— the contended rung already exists as `checkout-burst.tflw`/`.js`; the other two need new `.tflw`
scenarios and new k6 scripts, since M34's original numbers for them came from ad-hoc runs never
saved as fixtures). 3 tflw runs + 2 k6 runs per rung (15 + 10 total), load target reset before
every dogfood run. Investigation + write-up only, no fix this milestone — mirrors M35a→M35b→M35c's
precedent of stopping to check in before touching the hot-path interpreter code a fix would need.
If the ladder is inconclusive, the fallback is to re-scope D33a's tolerance and close the thread
(same as D38's fallback for M35b), not open an M40. Full design: `PLAN_BROWSER_PERF_SECURITY.md`
§2.10 (decisions D47-D52). This block is the scoping, written before any of it ran; M39 was
implemented the same day and its results are recorded separately, as *M39 — findings*.

### M40

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/tflw-acceptance/README.md · lifted from `PROGRESS.md`</sub>

**M40 — root-cause the p95-under-contention mechanism (scoped 2026-08-01)**

Scoped 2026-08-01 via `/grill-me`, at the user's explicit request following M39 ("lets scope out a
plan for a dedicated hardening milestone") — pursuing the fix, not the re-scope-and-stop fallback.
Explored `runLoadCore`'s VU-iteration loop (`packages/runtime/src/interpreter.ts`) before grilling:
confirmed `runIteration` calls the exact same `execSteps`/`execApi`/`sendRequest` chain `tflw run`
uses for every ordinary test — not load-isolated code — so a blind fix attempt would carry real
regression risk across the whole suite. M40 stays investigation-only (D53): direct
`performance.now()` instrumentation of the real call chain (same technique as M35b's decisive step,
temporary checkpoints, reverted after — never shipped), run on `checkout-burst.tflw` once at 1 VU
(no contention baseline) and once at the full 60-VU ramp (real contention), comparing what share of
iteration time is tflw's own bookkeeping (session cache, header build, execSteps dispatch) vs. real
`fetch()` wait (D54). If tflw's own bookkeeping share grows disproportionately under contention,
that confirms the compounding hypothesis and M40 proposes a separate M41 fix milestone (shared
hot-path code needs its own scoped go-ahead plus the full regression suite green, not an
auto-proceed); if it stays flat, that refutes the hypothesis and falls back to re-scoping D33a's
tolerance for contended-tail-latency specifically and closing the thread — same fallback D38/D52
already used once each (D55). M40 (and M41, if it happens) still finish before the pentest arc
starts — the third time that ordering line gets pushed out (D56). Full design:
`PLAN_BROWSER_PERF_SECURITY.md` §2.11 (decisions D53-D56). This block is the scoping, written
before any of it ran; M40 was implemented the same day and its results are recorded separately,
as *M40 — findings*.

### M41

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/tflw-acceptance/README.md · lifted from `PROGRESS.md`</sub>

**M41 — reopening the tolerance amendment, closed (2026-08-01)**

M40's tolerance amendment lasted exactly one turn. The user overrode D55's re-scope-and-stop
resolution outright, before any `/grill-me` round: re-run the isolated tests and keep hunting for a
cause, because the pentest arc does not start until the gap closes and tflw's load numbers sit
within ~1-2% of k6's.

### M42

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PROGRESS.md`</sub>

**M42 — pinned-per-VU connections, scoped and measured (2026-08-01)**

M41's "no M42" close lasted the same day. The user reopened M41's own investigation-complete
stopping point and asked for a comprehensive plan for an HTTP-client-level change, scoped through
`/grill-me` — this time with an explicit ask to ground the scoping in web research.

### M43

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/CONSTRUCTS.md +2 more · lifted from `PROGRESS.md`</sub>

**M43-M46 — the reporter bug, and a corrected close to the arc (scoped 2026-08-01; M43 shipped 2026-08-01)**

The user held the ~1-2% bar and refused "Node is simply slower than Go" as the answer: dig into
Node's HTTP client against the Go implementation k6 uses, search wider, and keep going, because
something was being missed. A real investigation, not a repeat of M42's own websearch pass — this
one found the actual missing thing, and it wasn't in Node's HTTP stack at all.

### M44

<sub>cited from tflw-tests/tflw-acceptance/README.md · lifted from `PROGRESS.md`</sub>

**M44 shipped (2026-08-01)**

Pure measurement + decision, no source changes beyond M43's own fixture retagging, exactly as scoped.

### M45

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M121_OPEN_MODEL_FETCH.md · lifted from `PROGRESS.md`</sub>

**M45 shipped (2026-08-01)**

Real implementation this time, not a script — `packages/runtime/src/httpPinned.ts` (new):
`createPinnedAgents`/`destroyPinnedAgents` (one `http.Agent`/`https.Agent` pair, `keepAlive: true`)
and `sendPinnedRequest` (manual redirect loop standing in for `fetch`'s `redirect: 'follow'`, sharing
one `start` timestamp across hops so a redirected request's measured duration matches what a single
`await fetch()` would report; 301/302/303 downgrade a POST to a bodyless GET, 307/308 preserve
method+body, matching `fetch`'s own rules). Never imports `undici` (D75) — `node:http`/`node:https`
only, so `sendRequest`'s `fetch()` path for `tflw run` is provably untouched, mirroring
`mtlsWorker.ts`'s own isolation reasoning.

### M46

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/README.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

| ID | Scope |
|---|---|
| **M46** | Depends on M45 (shipped, kept). Root-caused M45's residual checkout-scoped p95 gap (4.9%/3.6%) by comparing tflw's actual measurement *logic* against k6's, not just its numbers (D76-D80). Landed the Nagle fix (`req.setNoDelay(true)` in `httpPinned.ts`) and quantified the percentile-algorithm bias (0.00% at this sample size, `percentile()` left unchanged). Effect was asymmetric: closed `dogfood-post-uncontended`'s gap (3.6% → 2.90%, under the <3% bar) but did not move `checkout-burst`'s (4.9% → 5.86%, within noise); a bounded D80 follow-up ruled out server-side Nagle (nginx fronts the client connection and already defaults `tcp_nodelay on`); a second, user-requested pass ruled out event-loop/GC jitter too (checkout-burst's readings were indistinguishable from an uncontended control). **Shipped 2026-08-01 — checkout-burst's 5.86% residual accepted as the practical ceiling per D79.** Full design + result in §2.17. |

### M46d

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/scripts/lib/perf-ladder.mjs, tflw-tests/tflw-acceptance/perf/artillery/checkout-burst.yml +3 more · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

| ID | Scope |
|---|---|
| **M46d** | Depends on M46 (shipped). At the user's request: adds a third comparator, Artillery (the most enterprise-adopted Node.js load-testing tool), to test whether checkout-burst's residual 5.86% gap is a Node/JS-vs-Go runtime characteristic or tflw-specific. **Shipped 2026-08-01.** Calibrated (bisection) a flat open-model arrival rate whose achieved p95 approximated tflw/k6's on both scenarios — required ~33-47% of tflw/k6's own throughput to get there. The proper 3-run protocol exposed real instability (checkout p95 spread 24-107ms across 3 clean runs; dogfood's 3rd run hit a 54% request-failure rate — `ECONNRESET`/client-side fetch failures, something neither k6 nor tflw ever showed in this arc). Conclusion: directionally supportive (clean-run p95s land in the same order of magnitude as k6's, consistent with tflw's gap being a real, modest, plausible characteristic) but not a controlled proof, given the open-vs-closed workload mismatch; more confidently, Artillery's own default (non-pinned) connection handling is markedly less stable under this load than tflw's M45 pinned-connection implementation — corroborating that this arc's engineering (pinned connections, self-diagnosis) addresses a real class of problem, not a tflw-specific gap. No change to M46's own verdict. Full design + result in §2.19. |

### M47

<sub>cited from tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/README.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M121_OPEN_MODEL_FETCH.md · lifted from `PROGRESS.md`</sub>

**M47 shipped 2026-08-01, extended to a three-way (tflw/k6/Artillery) ladder at the user's request**

Continuing "into the final acceptance round systematically," the user asked to also plan Artillery
tests so all three tools get compared in this acceptance, not just the two rungs M46d covered.
Scoped directly as D81 (`PLAN_BROWSER_PERF_SECURITY.md` §2.18) — mechanical extension of M46d's
already-proven method, no full grill-me needed: all 5 rungs get an Artillery counterpart; rungs A-C
(echo GET/POST, dogfood GET-only) keep M39's own exclusion from any tflw-vs-other conclusion (D19
self-saturation), reported for completeness only; rungs D/E are the authoritative three-way
comparison, re-run fresh (not reusing M46d's numbers) under the same 3×-per-rung protocol as the
rest of the ladder.

### M48

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md, tflw-tests/tflw-acceptance/README.md +1 more · lifted from `PROGRESS.md`</sub>

**M48 shipped 2026-08-02 — acceptance-suite breadth (two new rungs) + p50/p99**

At the user's request: widened the acceptance ladder with two new dogfood rungs the existing A-E set
didn't cover, and added p50/p99 visibility (report-only, no new gate) alongside the existing p95
metric. Full design + results in `PLAN_BROWSER_PERF_SECURITY.md` §2.20 (D82-D85) +
`acceptance/README.md`'s "M48" section.

### M49

<sub>cited from CHANGELOG.md, tflw-tests/CONSTRUCTS.md, tflw-tests/tflw-acceptance/README.md +2 more · lifted from `PROGRESS.md`</sub>

**M49 shipped 2026-08-02 — root-caused M48's p50/p99 widening: AbortSignal.timeout() tail cost**

At the user's request: checked k6's percentile/avg/max computation directly against
`grafana/k6`'s actual source (`metrics/sink.go`, fetched via `gh api`) before treating M48's
widening-with-percentile finding as real rather than a calculation bug, and spent D80's one
remaining untested candidate (`AbortSignal.timeout()` per-request overhead in `httpPinned.ts`).

### M50

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +1 more · lifted from `PROGRESS.md`</sub>

**M50 shipped 2026-08-02 — collapse `scenario` into `test`, kind inferred from a workload clause**

Same day as M49, at the user's request to unify DSL naming: an extended grill-me session found a
cheaper path to `PLAN_UNIFIED_RUN_DOGFOOD_REORG.md`'s Phase 1 goal ("one `tflw run` command handles
both block kinds") than that phase's original `--tests-only`-flag-over-two-arrays design — collapse
`test`/`scenario` into a single `test` keyword, kind inferred from whether a workload clause
(`ramp to …`) is present, since that field was already mandatory on the old `ScenarioDecl` and
nothing else in the grammar ever distinguished the two. The session's scope grew considerably
further (5 total workload kinds matching k6's executor coverage, a unified `report.html`/
`junit.xml`, `tflw load` dropped entirely) — captured as `PLAN_UNIFIED_TEST_WORKLOAD.md`'s D93-D104.
**This milestone ships only that plan's Phase 1**, and a deliberately narrower Phase 1 than
originally written there: the keyword/AST collapse itself (D93-D96, D103), against the *existing*
single `ramp` workload — D97's 4 new workload keywords need their own interpreter-loop and reporter
work regardless of the AST shape, so they're re-scoped as that plan's own "Phase 1b," not bundled
in here. `tflw run`/`tflw load` remain two separate commands after this milestone (D99/D100
untouched); `report.html`/`load-report.html` remain two separate pairs (D101 untouched).

### M51

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

**M51 shipped 2026-08-02 — 4 new workload keywords: `hold`/`step`/`spike`/`run … iterations …`**

`PLAN_UNIFIED_TEST_WORKLOAD.md`'s Phase 1b (D97/D98/D102), the piece M50 split off same-day because
it needed more than a mechanical AST rename. Grammar/AST/checker only — no interpreter-loop
semantics (that's Phase 2, still fully ahead, untouched by this milestone). `tflw load` still only
*executes* `ramp`; the other 4 kinds now parse and check cleanly but get a clear, named "not
implemented yet" usage error instead of a crash if someone points `tflw load` at one today.

### M52

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

**M52 shipped 2026-08-02 — `hold`/`step`/`spike`/`run … iterations …` actually execute now**

`PLAN_UNIFIED_TEST_WORKLOAD.md`'s Phase 2 (interpreter loop semantics), split from its own D99/D100
command-unification half same-day for the reason M50→M51 already established: this is real,
independently shippable value (Phase 1b's 4 new keywords going from "parses" to "runs"), while
D99/D100 removes a documented public command and replaces `tflw load`'s "every scenario runs
concurrently" behavior with strict sequential execution — a genuine behavior change worth its own
checkpoint before starting, re-scoped as "Phase 2b," not bundled in here. `tflw load` remains
today's command, still running its scenarios concurrently with each other exactly as before this
milestone — only *which kinds* it can execute changed.

### M53

<sub>cited from SPEC.md, packages/cli/README.md, packages/lang/GRAMMAR.md · lifted from `PROGRESS.md`</sub>

**M53 shipped 2026-08-02 — `parallel`/`sequential` keyword + `tflw load` folded into `tflw run`**

`PLAN_UNIFIED_TEST_WORKLOAD.md`'s Phase 2b, the checkpoint M52 deliberately left unstarted: D99/D100
originally proposed dropping `tflw load` and making `tflw run` execute every block (functional or
workload-bearing) in strict single-file order — a real behavior change from today's "every
workload-bearing test in a file runs concurrently." A grill-me session the same day produced D105-
D115 instead: a per-test `parallel`/`sequential` header keyword (default `sequential`, matching
`retry N`'s slot), with a "maximal consecutive run of `parallel` tests forms one batch" grouping
rule (D109) that degenerates to today's plain sequential loop when nothing is tagged. This milestone
implements that full redesign, not the original D100.

### M54

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

**M54 shipped 2026-08-02 — fix a real 0-iteration bug found while documenting M53's concurrency model**

Asked to write a README enumerating every functional/performance × `parallel`/`sequential` × `--tag`
× `--workers`/`--parallel` combination and confirm each one "works as expected" — not just read the
code, but build throwaway fixtures against a real build and watch them run. Two combinations that
unit tests hadn't covered (no test exercised two *sequential* workload tests in one file, nor a
`sequential` pair under `--workers N>1`) turned out to be genuinely broken — a stale `runStart`
reused across batches on the main-process path, and `runLoadCore` ignoring the DSL keyword entirely
inside a forked `--workers` shard. Both are fixed here, with three new unit tests and the
concurrency model itself finally written down in `packages/runtime/README.md`.

### M55

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

**M55 shipped 2026-08-02 — regression test for `with each` × `parallel`/`sequential`**

Follow-up to M54: asked how data-driven (`with each`) tests interact with the `parallel`/
`sequential` keyword. Verified from source (no bug this time): `table` and `concurrency` are
independent fields on one `TestDecl`; `partitionIntoBatches` batches at the whole-test level (a
`with each` test with N rows is one item in the batch array); a test's own rows always run via a
plain sequential `for` + `await runTest(...)` loop regardless of its `concurrency` value — there is
no way to make one test's own rows race each other today. The keyword only ever governs the whole
(still internally sequential) row sequence's relation to its neighbors.

### M56

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PROGRESS.md`</sub>

**M56 shipped 2026-08-02 — reporter unification (`PLAN_UNIFIED_TEST_WORKLOAD.md` Phase 3, D116-D122)**

Collapsed `packages/reporter`'s functional/load split into one report: a workload-bearing `test`'s
result now lives inline in `RunReport.tests` as a `WorkloadTestResult` (`kind: 'workload'`,
`file?`, `concurrency?`, otherwise `LoadScenarioReport`'s existing shape reused verbatim), in file
declaration order alongside functional `TestResult`s (`kind: 'functional'`, now required — a
breaking type change, pre-1.0 precedent per D99's `tflw load` removal). `RunReport` itself absorbs
the old standalone `LoadReport`'s run-level envelope (`selfDiagnosis?`/`inconclusive?`/`aborted?`/
`abortedMessage?`); `LoadReport`/`buildLoadReport`/`mergeLoadShardReports` stay as internal
machinery for the `--workers N>1` shard-merge path (a new `spliceLoadReportIntoRunReport` splices
the merged result into the placeholder workload entries `runProgramInner` stamps in for that path)
but are no longer an outward-facing artifact.

### M57

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

**M57 shipped 2026-08-03 — docs (`PLAN_UNIFIED_TEST_WORKLOAD.md` Phase 4, D123-D126)**

Scope turned out narrower than originally planned: `packages/docs-site/guide/load-testing.md`
already documented all 5 workload kinds with worked examples and `parallel`/`sequential` (written
during Phase 2b/M53) — the "existing `ramp` docs carry over with updated framing" premise was
already satisfied. The real gaps were (1) SPEC.md had **zero** prose coverage of the workload
grammar anywhere (only §17's `TF033`/`TF034` diagnostic rows mentioned it) and (2)
`load-testing.md` had 6 spots still describing the pre-M56 separate `load-report.html`/
`load-junit.xml`/`load-results.json` artifacts and a pooled "combined" view D117 dropped.

### M58

<sub>cited from CHANGELOG.md, tflw-tests/README.md, tflw-tests/scripts/regression.mjs +1 more · lifted from `PROGRESS.md`</sub>

**M58 shipped 2026-08-03 — `exclude` config directive (D127, PLAN_DISCOVERY_EXCLUDE.md)**

Found while dogfooding `PLAN_UNIFIED_TEST_WORKLOAD.md` Phase 5's verification step: running
`testFlow-tests`' full `npm run regression` for the first time since its 2026-08-02 reorg
(`PLAN_UNIFIED_RUN_DOGFOOD_REORG.md` Phase 2 moved in `tflw-acceptance/`, a second independent
suite with its own per-subdirectory `tflw.config`s) showed every bare, no-file-args invocation now
also sweeping that suite's files against the *root* config's sessions — `TF028: unknown session`.
Three of the four affected call sites in `testFlow-tests` could work around this with an explicit
file list; the fourth (`scripts/verify-cli-flags.mjs`'s `--failed` proof) couldn't without quietly
narrowing what it proves, which is what justified a real language/CLI feature instead of a fourth
workaround.

### M59

<sub>cited from CHANGELOG.md, packages/lang/GRAMMAR.md, tflw-tests/tests/.checkonly/hidden-character.tflw · lifted from `PROGRESS.md`</sub>

**M59 shipped 2026-08-03 — 3 lexer S1s from the launch review's A1 pass (`REVIEW_FINDINGS_A1.md`)**

First fixes off Track A of the 1.0 launch review. A1 audited `packages/lang/src/lexer.ts` against
real-world input rather than the fixtures the suite already had, and found three S1s plus one
adjacent defect; all four are here, the rest of batch 1's 132 rows are recorded but not fixed.

### M60

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/tflw-acceptance/perf/README.md +19 more · lifted from `PROGRESS.md`</sub>

**M60 shipped 2026-08-03 — checker parity + the A4/A2 checker findings (`REVIEW_FINDINGS_A4.md`, `REVIEW_FINDINGS_A2.md`)**

Four findings that share one root: rules that exist but aren't reached. Three consumers each
assembled their own list of checker passes and had drifted apart, and two bans stopped at a call
boundary they had no reason to stop at.

### M61

<sub>cited from SPEC.md · lifted from `REVIEW_FINDINGS.md`</sub>

| milestone | commit | closes |
|---|---|---|
| **M61** | `c0c7f81` | **cluster C7 closed** — `A3-02` S2, `A3-20` S2, `A4-08` S2, `A3-15` S3, `A3-16` S3, `OBS-04` S3, plus `B6-04` S2 and `B6-11`'s flag half (C5) |

### M62

<sub>cited inside a range only · lifted from `PLAN_DOC_TRUTH.md`</sub>

**M62 — doc truth**

Closes `OBS-01` (`REVIEW_FINDINGS_OBS.md`, S2) and lands the permanent anchor-link guard M65
deferred here. Review baseline `c6409d1`; this milestone's own baseline is `9324427` (M65).

### M63

<sub>cited from SPEC.md · lifted from `PROGRESS.md`</sub>

**M63 shipped 2026-08-03 — the four batch-2 findings that needed no decision (`REVIEW_FINDINGS_B2.md`)**

Batch 2 of the launch review (A12 security-adjacent runtime, A13 reporter, V2 the redaction/evidence
vertical) landed 12 findings. Eight of them wait on the freeze-surface session because they change
grammar or artifact identity. These four don't: each is additive or strictly narrowing, and three of
the four are one edit.

### M64

<sub>cited from packages/lang/GRAMMAR.md · lifted from `PROGRESS.md`</sub>

**M64 shipped 2026-08-03 — milestone A, the artifact security model (`PLAN_FREEZE_SURFACE.md` FS-01/FS-02/FS-03)**

The first of the three verticals `FS-10` scheduled, and the one holding the S1s. Closes `FU-01`,
`V2-01`, `V2-03`, `V2-04`, `V2-06` and `V2-05`'s file sinks. **The pentest arc (`0.4.0`) is
unblocked** — `V2-01` and `redact`'s inability to name a header were its two blockers.

### M65

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

**M65 shipped 2026-08-03 — milestone C, `junit.xml`'s document shape (`PLAN_FREEZE_SURFACE.md` FS-09)**

The second of the three verticals `FS-10` scheduled ("A + C now, B after batches 3–6"). Closes
`A13-01`.

### M66

<sub>cited from CHANGELOG.md · lifted from `PROGRESS.md`</sub>

| commit | what |
|---|---|
| `04b3143` | **M66** — `FS-08` optional copula, `FS-06` keyword lookahead, `FS-07` one value parser, `FS-04` additive half |

### M67

<sub>cited from tflw-tests/scripts/lib/constructs.mjs, tflw-tests/tests/.constructs/step-observables.tflw, tflw-tests/tflw-acceptance/conformance/pacing.tflw +1 more · lifted from `PROGRESS.md`</sub>

| commit | what |
|---|---|
| `601f0ff` | **M67** — `FS-05`: `think` → `pause`, `wait until … for <dur>`, honest `TF033` |

### M68

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

| commit | what |
|---|---|
| `12e90ed` | **M68** — the doc sweep: SPEC + `GRAMMAR.md` + docs-site, once, per D24b |

### M69

<sub>cited from CHANGELOG.md · lifted from `PROGRESS.md`</sub>

| commit | what |
|---|---|
| `7d996ad` | **M69** — `FS-04` strict half. **On branch `b1-step3-check-strict`, deliberately not on `main`** |

### M70

<sub>cited from SPEC.md · lifted from `PROGRESS.md`</sub>

| commit | row | what |
|---|---|---|
| `56d7cc3` | **M70** — `B6-01` (**S1**) | an empty `--tag`/`--only` was indistinguishable from omitting the flag, so a *narrowing* flag ran the whole suite at exit 0. Refused now, in both spellings, for every value-taking flag — same rule shape as M63's `flagValue` |

### M71

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

| commit | row | what |
|---|---|---|
| `b017c9b` | **M71** — `A4-12` ≡ `B6-07` | `check --format json` was a flat `Diagnostic[]` with no file attribution. Now one `{ file, diagnostics }` entry per file checked, clean files included |

### M72

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

| commit | row | what |
|---|---|---|
| `deb7b1c` | **M72** — `A2-06` | the `as`/`retry`/`parallel` header modifiers had a fixed, undocumented order; they are order-independent now, each at most once |

### M73

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

| commit | row | what |
|---|---|---|
| `64b0981` | **M73** — `B6-10` | `exclude "b.tflw"` was a silent no-op — the equality test lived inside the `isDirectory()` branch. Files match now, and paths are separator-normalised |

### M74

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

| commit | row | what |
|---|---|---|
| `9bb73f0` | **M74** — `A2-12` | `ReportDecl.dir` discarded its `StringLit`, freezing `dir: string` into exported public API. It keeps the literal now, at parity with every sibling path directive |

### M75

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

| commit | row | what |
|---|---|---|
| `4821fdc` | **M75** — `B4-07` | SPEC §3.3 claimed a `session` applies browser storage state; §10 says D10 never bridges them. §3.3 and the sessions guide now say what actually happens |

### M76

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

| commit | row | what |
|---|---|---|
| `e00c6c2` | **M76** — `B5-05` | `tflw migrate` cannot act (no rule emits a deprecation) and `--help`/`CLI_FLAGS` presented a working tool. Documented, not demoted |

### M77

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PROGRESS.md`</sub>

| commit | row | what |
|---|---|---|
| `b82a5b4` | **M77** — cluster `C4` | the ndjson stream had no contract: unpaired `test:start`, a `run:start.total` that disagreed with `run:end`, and a crashed file emitting **nothing**. SPEC §13 states three guarantees, each with a test |

### M78

<sub>cited from packages/lang/GRAMMAR.md · lifted from `REVIEW_FINDINGS.md`</sub>

**C13 · Doc/artifact drift about what is shipped — `FU-05`, `FU-26`, `V4-07`, `V4-08`, `V4-09`, `V4-13`, `B6-12`, `A2-OS-01` → ✅ CLOSED (`M78`)**

Swept 2026-08-06: this heading and `V4-13`'s row still read `open` while §4 has recorded the whole
cluster closed by `M78` since it shipped — the same stale-`open` bookkeeping this file warns about
three separate times. `FU-26` and `B6-12` were re-verified and back-annotated 2026-08-05; `V4-13`
was the last one left. No code was owed, and none was written.
Both READMEs and the shipped npm README say performance and security testing "are next" — the perf
arc shipped as `0.3.0` (`V4-13`, `B6-12`); `README.md:104` still names `tflw load` and `scenario`
blocks, both removed (`V4-07`); `GRAMMAR.md` claims currency "through M3e" and is ~7 milestones
stale, documenting a production the parser rejects (`V4-08`, `A2-OS-01`); the npm `description`
undersells by two whole arcs (`FU-26`). One sweep, mechanically checkable now that M62's guard
exists.

### M80

<sub>cited from SPEC.md · lifted from `REVIEW_FINDINGS.md`</sub>

| milestone | commit | closes |
|---|---|---|
| **M80** | `4dcd98e` | `B4-01` **S1** — the pinned client stops leaking credentials across an origin change (C2's S1); `B4-13` S3, found while fixing it |

### M81

<sub>cited from SPEC.md · lifted from `REVIEW_FINDINGS.md`</sub>

| milestone | commit | closes |
|---|---|---|
| **M81** | `3e6bbc7` | `B5-01` **S1** — `tflw refactor apply` stops proposing extractions the checker rejects. **The last open S1** |

### M85

<sub>cited from SPEC.md, tflw-tests/apiV2/src/safety-demo/safety-demo.controller.ts, tflw-tests/scripts/perf-conformance.mjs +4 more · lifted from `PROGRESS.md`</sub>

**M85 — `allow hosts` covers what it claims (cluster C1: `B4-02`, `B4-03`, `A4-10`)**

**Commit `f4a546a`.** Closes cluster `C1`. Landed together with `M84`, which was held back for the
same push.

### M87

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/tests/.checkonly/assert-before-any-request.tflw +4 more · lifted from `PROGRESS.md`</sub>

**M87 — the checker resolves names (cluster C6: `A4-03`, `FU-08`, `A4-16`, `FU-12`)**

Four `tflw check` "no problems found"s over files that cannot run. The root cause is three lines in
`checkValue`:

```ts
case 'CallExpr':
  for (const arg of value.args) checkValue(arg, bound, diags);
  break;
```

### M88

<sub>cited from tflw-tests/apiV2/src/safety-demo/cookie-scope.controller.ts, tflw-tests/inventory-service/src/ops-session/ops-session.controller.ts, tflw-tests/tests/api/identity/cookie-jar.tflw · lifted from `PLAN_M88_CLIENT_CONTRACT.md`</sub>

**PLAN_M88 — the client contract, the stream's second surface, one bad hint**

Scoped 2026-08-05, after re-probing clusters **C2**, **C4** and **C9** against `dist/cli.cjs` and
settling the two open questions the review had been carrying. Source of rows:
`REVIEW_FINDINGS.md` §C2/§C4/§C9. Baseline `07bc5d4` (`M87`).

### M88a

<sub>cited from SPEC.md · lifted from `PLAN_M88_CLIENT_CONTRACT.md`</sub>

**M88a — the redirect cap (`B4-09`, `B4-10`, `B4-14`). ✅ shipped 2026-08-05** (see `PROGRESS.md`;
1,520 tests, negative control fails 4/5 with the defect verbatim, end-to-end parity confirmed
against `dist/cli.cjs`). One decision, three loops
(`http.ts:66`, `httpPinned.ts:179`, `mtlsWorker.ts:106`), and it is the only step that changes an
*outcome* users may have built on — a currently-green loop test starts failing, correctly. Do it
first and alone so the blast radius is legible. `B4-14`'s test is the guarded-vs-unguarded
equality shape `M85` already established.

### M88c2

<sub>cited from tflw-tests/apiV2/src/safety-demo/cookie-scope.controller.ts, tflw-tests/inventory-service/src/ops-session/ops-session.controller.ts, tflw-tests/tests/api/identity/cookie-jar.tflw · lifted from `PLAN_M88_CLIENT_CONTRACT.md`</sub>

**M88c2 — the jar (`B4-05`, `B4-06`). ✅ shipped 2026-08-05** (see `PROGRESS.md`; 1,554 tests, six negative controls, dogfood 320/320 on a clean DB, and the two-repo test run against an unscoped build fails with `:4002` holding apiV2's session JWTs). **Cluster C2 is closed.** Two plan corrections are recorded as `D-M88-15` and, below, the `clone()` note. `B4-05` is a two-line conformance fix. `B4-06` changes a
data structure (`Map<name>` → `Map<origin, Map<name, entry>>`, per D-M88-7), adds `Domain` matching
against declared hosts (D-M88-9), adds the step-trace note (D-M88-12), and touches
`clone()`/`mergeFrom()`, whose session-sharing semantics (`SPEC` §3.3) must survive.
`mergeFrom` becomes last-wins per `(origin, name)` — byte-identical to today within one origin, so
`test "…" as admin, shopper` is unchanged; across origins the cookies now coexist instead of
clobbering, which is the fix. **`clone()` must copy two levels**: it is currently a shallow entry
copy, and a shallow copy of a nested `Map` *shares the inner Maps*. ~~Which is precisely the leak
into a cached session and into siblings under `--workers N` that the method's own comment
forbids.~~ **Not so, as shipped:** all three call sites are `mergeFrom(outcome.cookieJar.clone())`,
and `mergeFrom` builds its own per-origin buckets, so a shallow clone is laundered before it can
reach anything. The two-level copy ships with its own test because the method's contract stands on
its own and the next caller will not be a merge — but no live leak was fixed there, and the claim
above was wrong.

### M88d

<sub>cited from SPEC.md · lifted from `PLAN_M88_CLIENT_CONTRACT.md`</sub>

**M88d — the stream and the hint (`B3-11`, `FU-09`).** ✅ **Shipped 2026-08-05.** Unrelated to C2 and
to each other; grouped because both are small and neither is worth its own milestone. `B3-11` also
gets `SPEC` ~~§16.1~~ **§13** restated, which means `docs-data.generated.ts` regenerates.

### M89

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/tflw-acceptance/README.md +8 more · lifted from `PLAN_M89_WORKLOAD_TRUTH.md`</sub>

**`M89` — workload results are made to describe the run that actually happened.** Cluster C3: a
workload's reported population included iterations that never completed, so percentiles, error
rates and the per-endpoint breakdown all described a run nobody had. Two filed rows survived
re-measurement (`B3-02`, `B3-03`); probing them found three more defects in one 18-line function
and one consequence for the perf arc's own acceptance benchmark. Shipped as `M89a`–`M89d`.

### M89a

<sub>cited from SPEC.md, tflw-tests/tflw-acceptance/README.md, tflw-tests/tflw-acceptance/perf/README.md +3 more · lifted from `PLAN_M89_WORKLOAD_TRUTH.md`</sub>

**M89a — the truthful population (`B3-02`, §3.2, §3.3) · single-repo**

The trap here is that **`errorRate` is derived from the histogram's own count**
(`interpreter.ts:1220`, `errorRate: failures / histogram.count`). Split the histogram naively and
that expression silently becomes `failures / successes` — 960/40 = **2400 %**. Every use of
`histogram.count` as a proxy for *iterations* must be found before anything is split.

### M89b

<sub>cited from SPEC.md · lifted from `PLAN_M89_WORKLOAD_TRUTH.md`</sub>

**M89b — the workload describes itself (`B3-03`) · single-repo, breaking to `results.json`**

```ts
type LoadWorkloadReport =
  | { shape: 'ramp';       model: 'closed' | 'open'; target: number; overMs: number }
  | { shape: 'hold';       model: 'closed' | 'open'; target: number; forMs: number }
  | { shape: 'step';       model: 'closed' | 'open'; stages: readonly { target: number; durationMs: number }[] }
  | { shape: 'spike';      model: 'closed' | 'open'; stages: readonly { target: number; durationMs: number; ramped: boolean }[] }
  | { shape: 'iterations'; iterations: number; vus: number; perVu: boolean }
```

Report-side blast radius is exactly two files — `cli-summary.ts:84-85` and `html.ts:203/220`.
Everything else that greps as `.workload` is the **AST** `test.workload`, untouched.
`LoadShardScenarioResult.workload` is typed as `LoadScenarioReport['workload']`, so the IPC payload
follows for free. `junit.ts` mentions `workload.overMs` only in prose.

### M89c

<sub>cited from SPEC.md, tflw-tests/tflw-acceptance/perf/README.md, tflw-tests/.github/workflows/ci.yml +3 more · lifted from `PLAN_M89_WORKLOAD_TRUTH.md`</sub>

**M89c — `TF033` requires a meaningful threshold · two-repo**

One new arm in `checkWorkloadTests`. **Breaks exactly one dogfood file**:
`tflw-acceptance/perf/tflw/generator-saturation-demo.tflw`, which declares `ramp to 8 users over 3s`
and only `threshold p95 duration is less than 100000ms`. One line to add.

### M90

<sub>cited from SPEC.md · lifted from `PROGRESS.md`</sub>

**M90 — `tflw migrate` becomes a tool that does something · 2026-08-05**

The cluster's premise was that the migration story does not exist: `migrate` shipped in `--help`,
SPEC §12 and `reference/cli.md` as a working command, exited 2 with zero output, and structurally
could not act because no rule populated the field it splices. Probing it before writing code moved
the cluster in both directions at once.

### M91

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

**M91 — the tests that counted without proving · 2026-08-05**

C14's rows came out of the review method's own column — *every S1/S2 names the test that should
have caught it and why it didn't* — and kept returning the same shape: a green, well-named test
that did not check what its name claimed. Probing found the shape one level deeper. **The oversell
was not only in the titles; it was in the code they pointed at.** Three of the four surviving rows
described one object: `runLoad`, a function nothing shipped, returning a report shape no artifact
carried, proved by 46 tests and 15 assertions.

### M92

<sub>cited from tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M92_SHIP_SURFACE.md`</sub>

**M92 — the ship surface tells the truth about what it ships (cluster C15)**

**Status:** ✅ **SHIPPED 2026-08-06** — M92a/M92b/M92c, cluster C15 CLOSED, 1,614 tests,
`104 open / 97 closed`. Two of this plan's own statements were wrong and are corrected inline:
§7's projected counts, and `D-M92-6`'s guard design (§3), which was vacuous as specified.
**Cluster:** C15 · Ship-surface metadata — `B6-06` S2, `B6-09` S3, `B6-12` S3, `FU-17` S3,
`FU-27` S4, `FU-28` S4.
**Predecessor:** M91 (cluster C14), which was still in review when this was written — PR #5, merged
2026-08-05. M92 was branched off it rather than off `main`.

### M92b

<sub>cited from SPEC.md · lifted from `PLAN_M92_SHIP_SURFACE.md`</sub>

| milestone | closes | shape |
|---|---|---|
| **M92b** | `B6-09` S3 | `install-browsers` resolves playwright from the consumer's project via its manifest `bin`, no `npx`, no download on failure; optional peers ship on `tflw`; e2e guard + negative control |

### M93

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

**M93 — two security decisions the tool made silently · 2026-08-06**

**Status: ✅ done.** Cluster **C12 closed**, and with it every cluster C1–C15 in
`REVIEW_FINDINGS.md`. Shipped as two commits: **M93a** (`A12-01`) → **M93b** (`A12-03`).

### M94

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

**M94 — the ledger was lying about how much work was left · 2026-08-06**

No code. A reconciliation of `REVIEW_FINDINGS.md`'s §6 status column against §4's milestone record,
prompted by a question that should have had an easy answer — *what comes after `B5-03`?* — and
didn't.

### M95

<sub>cited inside a range only · lifted from `PROGRESS.md`</sub>

**M95 — `capture` was the one statement whose subject nothing checked · 2026-08-06**

Closes `A4-06` (S2), the first row of the **checker contract** cluster and the sharpest: a false
pass, in the same family as the S1s.

### M96

<sub>cited from SPEC.md, tflw-tests/tests/.checkonly/value-subject-misplaced.tflw, tflw-tests/tests/api/identity/token-refresh-lifecycle.tflw · lifted from `PLAN_M96_VALUE_SUBJECT.md`</sub>

**PLAN — M96: the value subject (`FU-11`)**

Closes review row **`FU-11`** (S2, cluster C9's last open member): *nothing can be asserted on
except the last response and UI locators — a `let`/`capture` value is legal as an operand but
never as a subject.*

### M97

<sub>cited from tflw-tests/tests/api/orders/order-receipts.tflw · lifted from `PLAN_M97_CHECKER_CONTRACT.md`</sub>

**M97 — the checker contract**

**Status:** scoped 2026-08-06 via `grill-me`. **`M97a` shipped 2026-08-06** — see §8. `M97b`–`M97d`
not started.
**Closes:** review rows `A4-04`, `A4-05`, `A4-07` (split), `A4-11`, `A4-13`, `A4-15`, `B5-02`,
`A4-14` (rider), plus the unfiled rule-2 rows the triage below found.
**Decisions:** D137–D146. **Milestones:** `M97a`–`M97d`. **First free code:** `TF042`
(`TF041` is claimed by `PLAN_M96_VALUE_SUBJECT.md`).
**Hard prerequisite:** M96 ships first — see §6.

### M97a

<sub>cited from tflw-tests/tests/.checkonly/capture-uncapturable-subject.tflw, tflw-tests/tests/.checkonly/data-table-extension.tflw, tflw-tests/tests/.checkonly/hold-exceeds-wait-timeout.tflw +3 more · lifted from `PLAN_M97_CHECKER_CONTRACT.md`</sub>

**`M97a` — shipped 2026-08-06**

`packages/lang/src/conformance.ts` (`RUNTIME_RULES`, 90 rows) + `packages/lang/test/conformance.test.ts`
(7 assertions). No behaviour change, exactly as D145 specified. `lang` suite 738/738, typecheck clean.

### M97b

<sub>cited from SPEC.md, tflw-tests/tests/.checkonly/matcher-subject-mismatch.tflw · lifted from `PLAN_M97_CHECKER_CONTRACT.md`</sub>

**`M97b` — shipped 2026-08-06**

`lang` only, as D145 scoped it: D140's compatibility pass, D139's hook split, D142's
`checkSessionBody`, D143 half 1, and the `A4-14` rider. **`TF042`** is the one new code.

### M97c

<sub>cited from SPEC.md, tflw-tests/tests/.checkonly/missing-referenced-file.tflw, tflw-tests/tests/.constructs/session-context.tflw · lifted from `PLAN_M97_CHECKER_CONTRACT.md`</sub>

**`M97c` — shipped 2026-08-06**

D144 and D143 halves 2–3. One new code, **`TF043`**. Closes `B5-02` (all three halves) and splits
`A4-07`; ledger 93 → 95 open, which is the right direction: the rise is `M97c-01`, `M97c-02` and
`M97c-03`, three rows this milestone's own drift guard and coverage test found and filed where
they were found.

### M97d

<sub>cited from SPEC.md, tflw-tests/tests/.checkonly/action-call-cycle.tflw · lifted from `PLAN_M97_CHECKER_CONTRACT.md`</sub>

**`M97d` — shipped 2026-08-06 · the cluster is closed**

D141, review row `A4-13`. New code **`TF044`**. Branch `m97d-cycles-and-depth`.

### M97e

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/.github/workflows/ci.yml +3 more · lifted from `PLAN_M97_CHECKER_CONTRACT.md`</sub>

**M97e — the severity of a prediction (D147, 2026-08-07)**

A follow-on milestone, opened after the stack landed on `main`, because the gate above is wrong.

### M98

<sub>cited from CHANGELOG.md, tflw-tests/tests/api/orders/order-receipts.tflw · lifted from `PLAN_M98_LEXER_POSITIONS.md`</sub>

**M98 — the lexer's coordinate model and the diagnostics it withholds**

Scoped 2026-08-06. Closes the **lexer positions** cluster named in `REVIEW_FINDINGS.md` §"What this
means for picking the next milestone" — `A1-05`, `A1-07`, `A1-08`, `A1-09`, `A1-10` — plus every
open `A1` rider that shares the same three files, and the seven `A1-OS-*` overselling rows that are
statements *about* those files.

### M98b

<sub>cited from packages/lang/GRAMMAR.md, tflw-tests/tests/.checkonly/empty-tag.tflw, tflw-tests/tests/.checkonly/unbalanced-bracket.tflw +1 more · lifted from `PLAN_M98_LEXER_POSITIONS.md`</sub>

**M98b — the facts the lexer withholds**

**Rows:** `A1-05` (S2), `A1-10` (S2), `A1-11` (S3), `A1-18` (S3), `A1-20` (S4). **Package:** `lang`.
**New codes:** `TF045`, `TF046`, `TF047`. Built on M98a, not on `main`.

### M98c

<sub>cited from packages/lang/GRAMMAR.md, tflw-tests/tests/.checkonly/tab-indent.tflw, tflw-tests/tests/.checkonly/unknown-escape.tflw · lifted from `PLAN_M98_LEXER_POSITIONS.md`</sub>

**M98c — the diagnostics that fire and teach nothing**

The third of §2's three kinds: a diagnostic that exists and fires, and then teaches the reader
nothing — or teaches them about the lexer instead of about their source. Eleven rows (`A1-07`,
`A1-09`, `A1-12`, `A1-13`, `A1-15`, `A1-16`, `A1-OS-01/02/05/06/07`), all in `lang`, plus one new
code: `TF048` splits *tabs in indentation* out of `TF003`, which had been carrying two different
conditions with two different fixes under one code while documenting only the other one.

### M98d

<sub>cited from packages/lang/GRAMMAR.md, tflw-tests/tests/.checkonly/confusable-word.tflw, tflw-tests/tests/.checkonly/hidden-character.tflw +1 more · lifted from `PLAN_M98_LEXER_POSITIONS.md`</sub>

**M98d — Trojan Source, and the escape hatch it requires**

> **M98d — shipped, and what measuring first changed about it.**
> `TF049` + `\u{…}`, closing `A1-17` and leaving the A1 pass with exactly one open row (`A1-19`, by
> D164). Suite **832** lang / **1,796** workspace, no golden churn at all. Dogfood inside the
> milestone: 83 files clean, 177 swept → 0 `TF049` **and** 0 `TF047` (the widened one), `verify-docs`
> exit 0.
>
> **1. The scan does not go where the plan implied, because four of six positions were already
> covered.** D165 says "anywhere in the source". Probing first — a hidden character in code, a
> string, a comment, a path, a tag — showed that only *string* and *comment* check clean; the other
> four already reach the author as `TF001`, since none of these characters can start a token and
> `isUnlexable` sends them to recovery. A whole-source pre-pass would therefore have reported four
> of them twice, which is the rule M98c had just spent D161 and D163 establishing. So `TF049` is
> called from exactly the paths that **consume a character without lexing it** — indentation,
> inter-token whitespace, a comment, a string. `U+FEFF` is the one that could not have been left to
> the other half: it is *deliberately* not unlexable, being skipped as whitespace since M59.
>
> **2. That makes the guarantee a split invariant, which is how holes reopen.** Pinned as a property
> — no file containing one of these characters checks clean, in any of eight positions — rather than
> against either mechanism. Two of the eight positions exist only because a mutation survived without
> them.
>
> **3. Two of fifteen mutations survived, and both were vacuous tests of mine — again.** `bomCol`
> and the `\u` recovery both survived because the tests asserted `diags()`, which is **lexer-only**,
> against `TF016` (a *parser* code) and `TF030` (a *checker* code). Neither assertion could ever have
> failed. This is M98c's lesson recurring one milestone later in a new disguise: there, a control
> asserted something unfalsifiable; here, it asserted the right thing through a pipeline that never
> produces it. **Check that a test's harness can observe the code it names.** A third survivor (`M2`)
> was a genuine coverage gap: every "comment" case written was a *comment-only line*, so the
> trailing-comment call site — the more dangerous one, sitting beside real code — was untested.
>
> **4. `TF047` was widened rather than split, and the test is the fix, not the count.** Five new ways
> to get `\u{…}` wrong all report `TF047`. That looks like the thing M98c refused when it split
> `TF003` — the difference is that `TF003`'s two conditions had *unrelated* repairs (re-indent a
> block vs. change an editor setting), while every `\u` case is corrected by spelling the escape the
> way tflw spells it. One row states the whole rule and stays true.
>
> **5. `A1-04` was closed in M59 for the diagnostic and not for the bug** (`M98d-01`, S2, fixed
> here). A `U+FEFF` at offset 0 was skipped as whitespace but still *counted* as an indent column, so
> the first line of every UTF-8-with-BOM file measured one level of indentation and the file failed
> to parse at all — `TF016: … found an indented block` on a file whose first line starts at column 1.
> Windows editors and PowerShell redirection write that BOM by default. Found by the six-position
> probe, and **measured failing identically on the M98c build before being attributed to this
> milestone**.
>
> Also filed: `M98d-02` (S3, open) — `TF049` covers characters that are invisible, not ones that are
> visible and lie (Cyrillic `а` in `"аdmin"`). Deliberately not folded in: the invisible set can be
> rejected outright because nothing legitimate needs it inline, whereas string *data* in a testing
> DSL is legitimately multilingual, so that rule has to be mixed-script-within-a-token and carries a
> different false-positive profile.
>
> The A1 pass ledger's `**disposition:**` lines were stale for **13** rows — every numbered `A1-NN`
> closed by M59, M98a and M98b still said `open`, because M98c's sweep caught the `A1-OS-*` rows and
> not these. Third instance of this lag in three milestones. All 13 reconciled against §6.

### M99

<sub>cited from CHANGELOG.md · lifted from `PLAN_M99_VALUE_TERMINATION.md`</sub>

**M99 — what ends a value**

Closes `REVIEW_FINDINGS.md`'s last open **grammar-decision** row, `A3-05`, together with its
sibling `A3-08` and the `M98c-03` asymmetry filed one milestone ago. Decisions **D167–D172**,
milestones **M99a–b**. **No new diagnostic codes** — next free code stays `TF050`.

### M99a

<sub>cited from SPEC.md · lifted from `PLAN_M99_VALUE_TERMINATION.md`</sub>

**M99a — the widening**

`A3-05`. `packages/lang/src/parser.ts`, `parseIdentOrCall` at `:3588` and the parser's `error()`.

### M99b

<sub>cited from SPEC.md · lifted from `PLAN_M99_VALUE_TERMINATION.md`</sub>

**M99b — the two narrowings**

`A3-08` and `M98c-03`. Both reject a spelling that is accepted today, both with a measured blast
radius of **0 across 169 files**, and both therefore stand or fall on the same evidence standard
`D157`/`TF047` was settled by.

### M100

<sub>cited from CHANGELOG.md, tflw-tests/.github/workflows/ci.yml · lifted from `PLAN_M100_PDF_STREAM_LENGTH.md`</sub>

**M100 — a PDF stream's extent is its `/Length`**

**Status:** SHIPPED 2026-08-07, branch `m100-pdf-stream-length` off `main` @ `a4a09b6`.
**Decision:** D173.
**Found by:** testFlow-tests CI, run `31176634985`, job `regression (tooling)`.

### M101

<sub>cited from SPEC.md, tflw-tests/tests/helpers/save-temp-file.ts · lifted from `PLAN_M101_MATCHES_FILE_INTERPOLATION.md`</sub>

**M101 — `matches file` interpolates its path (`A4-OS-09`)**

One decision, one line of production code, three tests. Filed on 2026-08-07 during M97e and
deliberately kept out of that milestone's hotfix, which was repairing red CI; picked up here as the
head of the unscoped queue.

### M102

<sub>cited from SPEC.md · lifted from `PLAN_M102_INTERPOLATION_CONFORMANCE.md`</sub>

**M102 — the checker and the runtime agree on which strings interpolate**

Closes `A4-OS-11` (S2) and `A4-OS-13` (S4), the two rows the M101 audit turned up where
`tflw check` binds `{var}`s in a `StringLit` that the runtime then reads with `.value`.

### M103

<sub>cited from packages/lang/GRAMMAR.md, tflw-tests/tests/.checkonly/confusable-word.tflw · lifted from `PLAN_M103_CONFUSABLE_WORDS.md`</sub>

**M103 — the characters that are visible and lie**

Closes `M98d-02` (S3 as filed; **re-graded S2 here**, see "What raised the severity").

### M104

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-cli-flags.mjs +6 more · lifted from `PLAN_M104_CONFIG_RELATIVE_PATHS.md`</sub>

**M104 — a config-declared path means one file**

Closes `M97c-03` (S2). Files and closes `M104-01` (S2), found while fixing it.

### M105

<sub>cited from tflw-tests/scripts/verify-pick.mjs · lifted from `PLAN_M105_PICK_INTERRUPT.md`</sub>

**M105 — Ctrl+C is an answer, not an error**

Closes `M104-02` (S3, re-graded on the way in — see D186). Corrects two claims in that row that
measurement did not support.

### M106

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M106_ZERO_EXTENT_CARET.md`</sub>

**M106 — a caret with nothing under it**

Closes `M98c-01` (S3). D162 fixed the *wording* of `found a dedent` and deliberately left the
renderer question open — what a caret should underline when its token has no extent — because
folding a layout decision into a wording change would have buried it.

### M107

<sub>cited from SPEC.md, tflw-tests/scripts/verify-construct-acceptance.mjs, tflw-tests/tflw-acceptance/conformance/self-report.tflw · lifted from `PROGRESS.md`</sub>

**M107 — the flaky control that was telling the truth (2026-08-08)**

`M106` merged and left `main` **red**. Node 24 green, Node 22 green through every test step, and the
job failing only at `Coverage` — one assertion out of 1,853:

```
not ok 334 - a uniformly fast server does not trigger a backOff warning
  packages/runtime/test/load.test.ts:965
  unexpected back-off warning against a healthy server, ratio 0.25492465234067296
```

### M109

<sub>cited from SPEC.md · lifted from `PROGRESS.md`</sub>

**M109 — the cycle that left the file (`M97d-01`), 2026-08-08**

**Closes `M97d-01`** (S3), the half `A4-13` was split around: `TF044` rejected a cycle whose every
action is declared in one file, and a cycle that leaves through an `import` and comes back was left
to the runtime guard. D141's stated reason was true and narrow — `KnownAction` carried a name, an
arity and a source path, but not a body — and the row filed it as a *when*, not a *whether*.

### M110

<sub>cited from SPEC.md · lifted from `PROGRESS.md`</sub>

**M110 — doc truth, part 2 (`V4-02`…`V4-06`), 2026-08-08**

**Closes the four remaining doc-truth rows and one that was already closed.** `M109` merged as PR
`#32` (`a5916c6`), green on both Node versions; this branched off it.

### M110b

<sub>cited from SPEC.md, packages/docs-site/src/content/docs/reference/cli.md, packages/docs-site/src/content/docs/reference/diagnostics.md +2 more · lifted from `PROGRESS.md`</sub>

**`M110b` — every example in `SPEC.md`'s diagnostics table is executed.** The `Example` cell stopped being prose: it is generated from source that `packages/lang/test/diagnosticExamples.test.ts` runs through the same checker pass list `tflw check` runs, asserting both the code it emits and any output quoted after `→`. Four rows were wrong before it, `TF003` among them. `M110b-02` — the four docs-site CLI tables collapsing into one shared module — was filed here and closed later.

### M111

<sub>cited from tflw-tests/tflw-acceptance/conformance/aborted.tflw · lifted from `PROGRESS.md`</sub>

**M111 — report honesty (`FU-06`, `FU-07`, `B6-03`, `B6-05`), 2026-08-08**

Status: ✅ done. Branch `m111-report-honesty`, off `m110-doc-truth-2`. The last queued cluster in
`REVIEW_FINDINGS.md`; four rows, all closed.

### M114

<sub>cited from SPEC.md, tflw-tests/scripts/verify-construct-acceptance.mjs, tflw-tests/tflw-acceptance/conformance/aborted.tflw · lifted from `REVIEW_FINDINGS.md`</sub>

**Filed by `M114` (2026-08-09)**

One row, and **it exists because the observation that prompted it was wrong.** `M114`'s merge run
showed Node 22 at 31m04s against Node 24's 4m43s and that was read, out loud, as a six-fold
Node-version gap on the same work. It is not the same work: `ci.yml:95,122` gate **Mutation
controls** and **Coverage** to `matrix.node-version == 22`. The shared steps are within 11 seconds of
each other (`npm test` 3m46s vs 3m35s). There is no Node 22 anomaly — the row below is about what
those two exclusive steps cost, which is the real finding and a different one.

### M115

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M121_OPEN_MODEL_FETCH.md, tflw-tests/.github/workflows/ci.yml +10 more · lifted from `REVIEW_FINDINGS.md`</sub>

**Filed by `M115` (2026-08-09)**

Three rows, all about the **instruments** rather than the subject — the pattern this arc keeps
reproducing. Neither was the thing `M115` set out to look at; both were found by watching the tools
work rather than by reading them. The mutation sweep's own output is the evidence for the first:
**49 of 49 kills** are labelled with a reason that cannot be true of all of them, and the label was
read past for four milestones because the verdict beside it was right.

### M116

<sub>cited from tflw-tests/tests/.checkonly/capture-uncapturable-subject.tflw, tflw-tests/tests/.checkonly/mask-without-snapshot.tflw, tflw-tests/tests/.checkonly/missing-base-url.tflw · lifted from `PLAN_M97_CHECKER_CONTRACT.md`</sub>

**M116 — the five open rows this cluster left behind (D148–D152, 2026-08-09)**

`M97a`–`M97e` closed the cluster's *milestones*. They did not close the cluster's *rows*: the
`RUNTIME_RULES` enumeration filed 21, and 8 of them are still open — 5 `S2` and 3 `S3`. This
milestone takes all 8, because they collapse into **three new rules and one extension**, not eight.

### M118

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/CONSTRUCTS.md +6 more · lifted from `PLAN_M118_FIRST_RUN.md`</sub>

**M118 — the first two minutes**

Closes `REVIEW_FINDINGS.md`'s two remaining **first-use** S2 rows, `FU-03` and `FU-04` — the pair a
stranger hits before anything else in the product has a chance to be good. Decisions **D198–D205**,
milestones **M118a** (`FU-03`) and **M118b** (`FU-04`). **No new diagnostic codes** — next free code
stays `TF054`.

### M119

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/CONSTRUCTS.md +4 more · lifted from `REVIEW_FINDINGS.md`</sub>

**Filed by `M119` (2026-08-09)**

Two rows from closing `B4-08`, and neither is about where the diagnosis fires. The first is what
the diagnosis *says* once it gets there — surfaced only because `B4-08` pointed the same code at a
new set of failures and the output was read rather than assumed. The second is about the instrument:
a sweep that prints how many tests caught a mutation, on a suite that does not always agree with
itself.

### M121

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/tflw-acceptance/perf/profile/FINDINGS_M121_OPEN_MODEL_FETCH.md +1 more · lifted from `PLAN_M121_OPEN_MODEL_CLIENT.md`</sub>

**M121 — the open model's client**

Closes `M118-02` (S2). Scoped 2026-08-10, not started.

### M122

<sub>cited from tflw-tests/scripts/lib/mutations.mjs · lifted from `PLAN_M122_LSP_PAIR.md`</sub>

**`M122` — the LSP pair: `B5-06` + `B5-07`**

Two of the three remaining open S2 rows, taken together because they are the same package, the same
file (`packages/lsp-server/src/server.ts`), and the same verification setup.

### M123

<sub>cited from tflw-tests/scripts/discover-mutation-kills.mjs · lifted from `PLAN_M123_MUTANT_RESIDUE.md`</sub>

**M123 — the mutation harness cannot leave a mutant behind**

**Rows:** `M118-03` (primary), `M111-02`, `M115-01`.
**Branch:** `m123-mutant-residue`. **Base:** `m122-lsp-pair` (PR #47, not yet merged — M122 touched
`scripts/mutate.mjs`, so branching off `main` would conflict on the same file).

### M124

<sub>cited from CONTRIBUTING.md, tflw-tests/CONTRIBUTING.md, tflw-tests/tflw-acceptance/perf/README.md +7 more · lifted from `PLAN_M124_LITERAL_DECIDABILITY.md`</sub>

**`M124` — a literal the run will reject is a checker sentence**

Closes `M97a-01`, `M97a-02`, `M97a-03`, `M97a-06`, `M97a-16`. **Withdraws `M97a-20`.** Nothing in
`packages/runtime` changes behaviour; one stale comment there is corrected.

### M125b1

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/scripts/lib/constructs.mjs +3 more · lifted from `PLAN_M125_FIRST_USE.md`</sub>

**`M125b1` — reach ✅ DONE 2026-08-10**

`FU-18`, alone, because it is the only grammar change in the arc (D264). All six steps below shipped
as written. Three things the plan did not predict, each recorded where it was found:

- **`TF051` would have blocked programs that run.** Making absolute URLs legal turned an existing
  *error* into a false positive — an absolute step resolves no base URL, and `TF051` demands one.
  Not in any decision here, found by reading the passes that fire on *absence* after changing what
  is legal. The general form is worth keeping: **a change that makes a new input legal changes the
  meaning of every rule that already ran on the old ones.**
- **`TF059` was not in the plan.** `api billing GET https://x/y` names a service *and* an absolute
  URL; one of the two is dead text. Silently picking a winner is the exact failure class `FU-18` was
  filed about, so it could not be left. D266.
- **The first decision-60 control was a control of nothing** — `let ratio = get / 2` contains no
  `://`, so the mutation that strips `canStartPath()` from the *new* branch sailed past it. The
  scoped sweep caught it (1 survived, then 0). **A control has to exercise the branch it controls,
  not the decision that branch is named after.**

### M125b2

<sub>cited from SPEC.md · lifted from `PLAN_M125_FIRST_USE.md`</sub>

**`M125b2` — guardrails & message quality**

`FU-20a` · `FU-20c` · `FU-15`. No grammar.

### M125c

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M125_FIRST_USE.md`</sub>

**`M125c` — browser diagnosis**

`FU-14` · `FU-21`≡`B4-11`. Single-query candidates, the discriminator cascade, the ~3 s speculative
line. Both live in `browser.ts`; neither changes what passes.

### M125d

<sub>cited from SPEC.md · lifted from `PLAN_M125_FIRST_USE.md`</sub>

**`M125d` — report & console**

`FU-16` · `FU-25` · `FU-23` · `FU-19` (or its withdrawal). Failure-first report, attempt counts in
the CLI summary, the `.last-run.json` filter field. **Companion `testFlow-tests` push chained in the
same command**, because four of its scripts assert on `report.html`.

### M125e

<sub>cited from SPEC.md · lifted from `PLAN_M125_FIRST_USE.md`</sub>

**`M125e` — learning surfaces**

`FU-24` · `FU-29` · `FU-30`. The `STEP_KEYWORDS` manifest and its two consumers, the grouped
`tflw docs` listing, the sidebar key.

### M126

<sub>cited from SPEC.md, tflw-tests/scripts/verify-security-target.mjs · lifted from `REVIEW_FINDINGS.md`</sub>

**Filed by `M126` (2026-08-11)**

One row, and it is a number going stale rather than a defect — found by reading the gate output of
the milestone this one was merging, which is where the last two rows of this kind also came from.

### M127

<sub>cited from SPEC.md, tflw-tests/scripts/regression.mjs, tflw-tests/scripts/verify-security-acceptance.mjs +2 more · lifted from `PROGRESS.md`</sub>

**`M127` — a shard that produces no coverage fails the run instead of shrinking the denominator.** CI's coverage reassembly job checks that every shard's artifact arrived. A missing one used to reassemble quietly into a smaller total, so a shard that died reported as better coverage; it now goes red for the true reason. With `upload-artifact`'s `if-no-files-found: error` this is the only reason a lost shard is visible at all (`M143`). `ci.yml:175`'s shard-count value dates from here.

### M128

<sub>cited from CHANGELOG.md, tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml +7 more · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**`M128` — pentest arc Tier 1: hygiene findings, and the safety declaration that gates them**

Opens the **security / pen-test arc (`v0.4.0`)**, the last arc before `1.0.0` and the largest
unclaimed thing on the board. Scopes `PLAN_BROWSER_PERF_SECURITY.md` §3's **Tier 1** (hygiene
assertions) together with the declaration half of **D21** (the layered default-deny safety model).

### M128a

<sub>cited from CHANGELOG.md, tflw-tests/CONTRIBUTING.md, tflw-tests/README.md +1 more · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**`M128a` — testFlow-tests** *(no tflw changes; nothing consumes this yet)*
1. `env secureLocal` → 8443, `insecure true`, `allow hosts "localhost"`.
2. Scheme-conditional `secure: true` in `auth.service.ts`'s `setCookie`; regression-check the
   plaintext suite.
3. `vuln/` module behind `VULN_MODE=1`: `/vuln/cors-wildcard`, `/vuln/weak-cookie`,
   `/vuln/document`. Compose passes the flag; default `docker compose up` leaves it off.
4. `VULNS.md` — id, route, rule it plants, expected severity.
5. Gate: `curl` each planted route and each clean counterpart, confirming the header/cookie facts
   the ledger claims. Nothing asserts them yet — this is the target, not the test.

### M128b

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/VULNS.md +5 more · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**`M128b` — tflw** *(the grammar milestone)*
6. `securityRules.ts` — the eight non-TLS rules as pure `(response, request) → applicability +
   Finding[]`, with no knowledge of the interpreter. `a11y.ts`'s relationship to `finding.ts`,
   repeated: this file is the only one that knows what a hygiene rule is.
7. Lexer/parser/AST for the `response` subject and the `has no [<sev>] security violations` matcher.
8. Checker: `TF0xx` for a missing/wildcard `authorized target`; `TF041`'s live-handle list; the
   soft/`check` form; rejection inside `wait until api`.
9. `authorized target "<url>" reason "<text>"` in config — parse, checker, CLI summary line, report
   embedding.
10. Interpreter: evaluate after api steps, plus D287's session-establishment scan.
11. Reporter + docs-site (D24b's bar) — the three-count line, the failure listing, and the `after
    each` idiom written up.
12. Gates: `npm test`, `verify:ledger`, and **`verify:mutations` unscoped** (M114's rule).

### M128c

<sub>cited from SPEC.md, tflw-tests/VULNS.md, tflw-tests/tflw-acceptance/README.md · lifted from `PLAN_M128_PENTEST_TIER1.md`</sub>

**`M128c` — tflw** *(the probe, and the arc's first acceptance)*
13. `tlsProbe.ts` — `tls.connect()`, per-`host:port` cache, `allow hosts` + D291 enforced, timeout
    and connect-failure paths mapped to real diagnostics.
14. `sec/tls-version-old`, `sec/tls-weak-cipher` into the pack.
15. D295's acceptance pass across all ten rules, written as `tflw-acceptance/security/`.

### M130

<sub>cited from CHANGELOG.md, tflw-tests/VULNS.md, tflw-tests/apiV2/src/vuln/vuln-orders.controller.ts +13 more · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**`M130` — pentest arc Tier 2: the generated authorization matrix**

Scopes `PLAN_BROWSER_PERF_SECURITY.md` §3's **Tier 2** — the generated authorization matrix, the
arc's stated differentiator and its answer to **OWASP API #1 (BOLA/IDOR)**. Second of the two tiers
`PLAN_LAUNCH_REVIEW.md` R3 committed to (*"DECIDED 2026-08-03 (user) — build Tiers 1–2, defer the
Tiers 3–4 call"*).

### M130a

<sub>cited from tflw-tests/VULNS.md · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**`M130a` — testFlow-tests** *(no tflw changes; nothing consumes this yet)*

1. `session peer` in `tflw.config` (`USER_B_*`, cookie transport, mirroring `shopper`).
2. `apiV2/src/vuln/`: `GET /vuln/orders/:id`, `GET /vuln/orders`, `DELETE /vuln/orders/:id`, all
   behind `VULN_MODE=1`, all with a header comment saying they are deliberate and why.
3. `VULNS.md` rows `V6`–`V8`, and the "Not planted, on purpose" BOLA paragraph rewritten now that it
   is planted.
4. `scripts/verify-security-target.mjs` extended: curl each planted route as a non-owner and assert
   the leak is present, and each clean counterpart and assert it is not.
5. File the stale `authz.tflw` comment (`SPEC §3.3: one session per test`, contradicted by
   `P#96`) as a ledger row rather than fixing it inside this milestone.
6. Gate: the full suite still green under `env local`; `VULN_MODE` off by default in
   `docker compose up`.

### M130b

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +1 more · lifted from `PLAN_M130B_AUTHZ_ENGINE.md`</sub>

**`M130b` — the authorization-violations engine**

The tflw half of the pentest arc's Tier 2. Scoped 2026-08-13, by grilling, against
`PLAN_M130_PENTEST_TIER2.md` §2 items 7–14 — eight one-line bullets turned into an implementable
milestone.

### M130b2

<sub>cited from tflw-tests/scripts/verify-check-diagnostics.mjs, tflw-tests/tests/.checkonly/authz-assertion-in-wait-until.tflw, tflw-tests/tests/.checkonly/authz-assertion-without-owner.tflw +1 more · lifted from `PLAN_M130B_AUTHZ_ENGINE.md`</sub>

**`M130b2` — the live feature**

**BUILT AND FULLY GATED.** Branch `m130b2-authz-feature` off `M130b1`'s `0399275`, **six** commits,
unpushed: `dc0a44c` grammar · `235eafb` checker · `d21777f` engine + the D335 fixture · `6a6602f`
blind spot + repro emitter · `f14f087` docs · `dd8c5b5` the mutation-registry repair below.

### M130c

<sub>cited from tflw-tests/VULNS.md, tflw-tests/scripts/verify-check-diagnostics.mjs, tflw-tests/scripts/verify-input-acceptance.mjs +10 more · lifted from `PLAN_M130_PENTEST_TIER2.md`</sub>

**`M130c` — testFlow-tests** *(the config that needs new grammar, and the measurement)*

15. `session admin privileged`; `probe mutating` under the `authorized target` in the acceptance
    corpus's config only, never in the root config.
16. `tflw-acceptance/security/` authz corpus — the three states per rule, plus D311's two halves.
17. `authz-generated.tflw` beside the untouched `authz.tflw`.
18. `scripts/verify-security-acceptance.mjs` extended to the authz rules; `VULNS.md`'s measurement
    table grows the two rules and prints its gaps.
19. Merge **after** `M130b` is on tflw `main`, then re-run and read which revision the log built.

### M131

<sub>cited from CONTRIBUTING.md, tflw-tests/scripts/derive-perf-bands.mjs, tflw-tests/scripts/lib/plants.mjs +9 more · lifted from `PLAN_M131_SAFETY_COMPLETION.md`</sub>

**`M131` — the D21 safety completion**

**Status:** scoped 2026-08-13, not started.
**Numbering confirmed before writing:** the ledger's highest milestone is `M130c`, so `M131` is
free. The highest decision in `PLAN_M130B_AUTHZ_ENGINE.md` is `D335`, so this plan opens at **D336**.
**Answers:** `M130-09` (open, S3).
**Predecessors, both closed as scoped:** `PLAN_M130_PENTEST_TIER2.md` (D303–D319),
`PLAN_M130B_AUTHZ_ENGINE.md` (D320–D335).
**Repos:** `tflw` (`M131a`) and `tflw-tests` (`M131b`), merged back-to-back.

### M131a

<sub>cited from SPEC.md, tflw-tests/tests/.checkonly/authz-scan-public-target.tflw, tflw-tests/tflw-acceptance/scan-door/tflw.config +1 more · lifted from `PLAN_M131_SAFETY_COMPLETION.md`</sub>

**`M131a` — tflw**

1. **`addressClass.ts`** (or equivalent in `@tflw/lang`, since both packages need it): pure
   `(url: string) => 'exempt' | 'public' | 'invalid'`, implementing D339's table. No I/O, no DNS.
   Unit tests over the full table including IPv4-mapped IPv6 and the `0.0.0.0`/`::` rejection.
2. **Widen `checkAuthorizedTargets`** to every scannable origin — default `api` base plus declared
   services (D343). `EnvAuthorizedTargets` grows a service-origin list; `cli.ts:1087` populates it
   from `resolved.services`, which `resolve.ts` already accumulates.
3. **`TF065`/`TF066`** in `diagnostic.ts`'s code table, `spec-data.ts`'s SPEC §17 manifest (with
   `probes` entries, so the golden-fixture mechanism covers them), and the checker pass.
4. **CLI**: `--allow-public-target <origin>`, repeatable, on `run` **and** `check` (D345). Both the
   spaced and `--flag=value` forms, matching every other valued flag in `cli.ts`. Threaded into
   `ProgramCheckOptions` for the static door and into the runtime config for the live one.
5. **Runtime gate** in `authzProbe`: before the first probe of an assertion, classify
   `originOf(observed.url)`; refuse under `TF065` if public and unaffirmed. Refusal is an assertion
   failure carrying the code, not a thrown `RuntimeError` — consistent with `probeAll`'s existing
   rule that a probe which could not run is an outcome, not a crash.
6. **Sequentiality test** (D346), with the reviving condition written into its header comment.
7. **Docs-site** (D24b's bar): the flag, the exemption table, D341's asymmetry, and an explicit
   statement that `tflw check`'s verdict is machine-dependent while the runtime's is not (D342).
8. **Rewrite the record**: `PLAN_M128_PENTEST_TIER1.md` D291's deferral paragraph (mark
   `probe mutating` as the item that closed, restate the remaining deferral as a condition), and
   `PLAN_BROWSER_PERF_SECURITY.md` §3.5's ordering.

### M131b

<sub>cited from tflw-tests/tests/.checkonly/authz-scan-public-target.tflw, tflw-tests/tflw-acceptance/security/public-target/scan.tflw, tflw-tests/tflw-acceptance/security/tflw.config · lifted from `PLAN_M131_SAFETY_COMPLETION.md`</sub>

**`M131b` — tflw-tests**

9. **`.checkonly` fixtures** for `TF065` and `TF066`, each as a **scratch-config pair** — never as a
   bare `FILE_FIXTURES` row that depends on the root config's contents. `M130-08` is the whole
   argument, and both of these have exactly its shape: they turn on what a config *does not* say.
10. **The three-case acceptance corpus** (D347) in `tflw-acceptance/security/`, graded by
    `scripts/verify-security-acceptance.mjs` — which already grades expected-to-fail probes for
    D285's and D311's cases and is the natural home for a control's refusal.
11. **Whatever D343's widening forces** in the root `tflw.config` — the repo declares services, so
    this is the milestone's own dogfood check that the widened gate is livable.

### M132

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/verify-contributing.mjs · lifted from `PLAN_M132_TIER2_DEBT.md`</sub>

**`M132` — Tier 2's debt: the cross-repo coupling, and two plan claims measurement falsified**

**Scoped 2026-08-14 by grilling. Decisions D350–D362. Not started.**

### M132b

<sub>cited from SPEC.md, tflw-tests/VULNS.md, tflw-tests/apiV2/src/vuln/vuln-input.controller.ts +7 more · lifted from `PLAN_M132_TIER2_DEBT.md`</sub>

**`M132b` — testFlow-tests**

1. **`apiV2/src/vuln/vuln-orders.controller.ts`** — vulnerable `PUT /v1/vuln/orders/:id` returning
   the updated order, behind `VULN_MODE` like its siblings (D356). No service change: the fixture
   controller talks to the repository directly, as `V6`–`V8` do, so no authorization bypass is ever
   written into authorization code. Also **corrects this file's own `DELETE` comment**, which still
   claimed the opt-in "probes it and finds the leak" — the overclaim `M130-05` is about, sitting in
   the file being edited.
2. **`VULNS.md`** — row `V9`, the `V8` bound rewritten as a measured contrast, and the cost figures.
   The grader-derives-counts claim was **confirmed before the plant was written** and held.
3. **`scripts/verify-security-target.mjs`** — the `V9` exploitability claim in the `V6`–`V8` shape
   that reads the body as data, plus its clean counterpart
   (`PATCH /v1/orders/:id/items/:itemId`, which routes through the same `findOneScoped` as
   `GET /v1/orders/:id`).
4. **`tflw-acceptance/security/tflw.config`** — `session shopperBearer` (D363), without which the
   plant cannot be judged by anyone.
5. **`tflw-acceptance/security/authz.tflw`** — the `V9` test, placed beside `V8` so the two form a
   controlled comparison.
6. **`scripts/verify-security-acceptance.mjs`** — the `V9` ledger row, and every `probes` row
   re-read off the run after D363 moved the probe set 2 → 3.
7. **`scripts/verify-check-diagnostics.mjs`** — both message rewrites (D352, D354) and the
   discipline comment block (D351).
8. **`README.md`** — the definition-of-done passage beside `npm run refresh-tflw` at `:102` (D351).

### M133

<sub>cited from SPEC.md · lifted from `PLAN_BROWSER_PERF_SECURITY.md`</sub>

| | milestone | what |
|---|---|---|
| editors | `M133` | D24b's LSP/VS Code catch-up, batched across Tier 1 **and** Tier 2 grammar, plus `SPEC.md` §9.11 for the authorization scan (`M131-02`) |

### M134

<sub>cited from CHANGELOG.md · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**tflw — `M134`, pentest arc Tier 3: request mutation + the input-handling oracle — plan**

**Parent plan.** `PLAN_BROWSER_PERF_SECURITY.md` §3 (D20–D24b) — the pentest arc. This plan decides
what Tier 3 *is*, after Tier 1 (`M128a`–`M128c`), Tier 2 (`M130a`–`M130c`), the safety model
(`M131a`/`M131b`), Tier 2's debt (`M132a`/`M132b`) and the D24b editor catch-up (`M133`).

### M134a

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +3 more · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**`M134a`'s coverage repair (2026-08-14 addendum, D392)**

`M134a` was pushed with every gate its author knew about green, and CI went red on the coverage
floor. The uncovered functions were not an instrumentation artifact: the shipped binary's copy of
the Tier 3 engine had never been executed by any test in this repo, because Tiers 2 and 3 run only
from an explicit assertion and no CLI test wrote one. One test through `dist/cli.cjs` closes it.
The lesson is `M130-04`'s in a new costume — the question before pushing is not *did my gates pass*
but *is my gate set the one CI runs*.

### M134b

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/VULNS.md +2 more · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**`M134b` — the gate contract (2026-08-14 addendum, D385–D391)**

D383 gave the gate its own milestone because *"`--fail-on` and `--baseline` change what a green build
means for every mode, and deciding that under build pressure inside the engine milestone is how a
contract acquires a design by accident."* Reading the code with the engine built, D377 leaves four
questions genuinely open and one of them has a wrong-looking obvious answer. These are the decisions,
made before any of `M134b` was written.

### M134c

<sub>cited from tflw-tests/VULNS.md, tflw-tests/scripts/sweep-input-volume.mjs, tflw-tests/scripts/verify-input-acceptance.mjs +4 more · lifted from `PLAN_M134_PENTEST_TIER3.md`</sub>

**`M134c` — the plants, re-derived from the shipped rules (2026-08-15 addendum, D395–D400)**

D379 named four plants and one invariant each, three weeks before the rule pack existed. Read back
against `inputRules.ts` as it merged, **three of the four would have been planted and reported
nothing** — not because the plan was careless but because a one-line invariant name is not a
detector, and every one of these rules ships with a narrowing that exists to hold Tier 1's
zero-false-positive bar.

### M135

<sub>cited from SPEC.md · lifted from `PLAN_M135_SARIF.md`</sub>

**tflw — `M135`, pentest arc: the SARIF reporter + the remediation KB — plan**

Exports what tflw already finds as **SARIF**, so a run's security findings arrive in GitHub code
scanning as alerts, and builds R7's remediation knowledge base behind `rule.help.markdown` so each
alert carries the fix. It widens nothing: not one new rule, payload or probe, and the set of
things reported is exactly the set `M134b` already computes.

### M135a

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M135_SARIF.md`</sub>

| | repo | contents | new codes | coupled |
|---|---|---|---|---|
| **`M135a`** | tflw | R7's 18-entry KB (D408) + the `Record<RuleId, KbEntry>` union (D409) + D406's severity table; wired into the `report.html` findings block as "possible fixes" | no | no |

### M135b

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M135_SARIF.md`</sub>

| | repo | contents | new codes | coupled |
|---|---|---|---|---|
| **`M135b`** | tflw | the SARIF exporter (D403–D407, D410–D413), `report/findings.sarif` write condition (D404), `report/repros/`, `@types/sarif` + `ajv` + schema test (D414), docs-site + SPEC corrections | no | no |

### M135c

<sub>cited from tflw-tests/VULNS.md, tflw-tests/scripts/regression.mjs, tflw-tests/scripts/verify-sarif-acceptance.mjs · lifted from `PLAN_M135_SARIF.md`</sub>

| | repo | contents | new codes | coupled |
|---|---|---|---|---|
| **`M135c`** | tflw-tests | acceptance over the emitted document (D415) | no | no |

### M136a

<sub>cited from CHANGELOG.md, tflw-tests/VULNS.md, tflw-tests/.github/workflows/ci.yml +8 more · lifted from `PLAN_M136_ARC_DEBT.md`</sub>

| milestone | repo | contents | codes | coupled |
|---|---|---|---|---|
| **`M136a`** | tflw | `D418a`, `D421`, `D424`, `D425a`, `D429` — the input tier's blind spot reaching the report, both tiers' reaching SARIF, `authzBlindSpot` → `scanBlindSpot`, two bundle e2e scans, `ci.yml`'s re-measurement (the narrowing measured away), the stylesheet | no | no |

### M136b

<sub>cited from CHANGELOG.md, CONTRIBUTING.md, packages/vscode/test/MANUAL.md · lifted from `PLAN_M136_ARC_DEBT.md`</sub>

| milestone | repo | contents | codes | coupled |
|---|---|---|---|---|
| **`M136b`** | tflw | `D427`, `D428` — the `tflw-config` language id, both wordlists, the three wiring sites, the config-buffer diagnostic test | no | no |

### M136c

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/VULNS.md, tflw-tests/scripts/perf-conformance.mjs +5 more · lifted from `PLAN_M136_ARC_DEBT.md`</sub>

| milestone | repo | contents | codes | coupled |
|---|---|---|---|---|
| **`M136c`** | testFlow-tests | `D422`'s second proof, which survives its row's closure — the un-probed principal named against `apiV2`'s **real** `AnyAuthGuard` rather than against a fixture tflw wrote, plus whatever the `scanBlindSpot` rename touches in the corpus | n/a | **sequenced** |

### M137

<sub>cited from CHANGELOG.md · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**tflw `M137` — Tier 4: active crawl + probe**

**Scoped by grilling, 2026-08-16.** The highest decision anywhere in the repo is `D430`
(`PLAN_M136_ARC_DEBT.md`), so this plan opens at **`D431`**.

### M137a

<sub>cited from tflw-tests/scripts/regression.mjs, tflw-tests/scripts/verify-artifact-contract.mjs, tflw-tests/scripts/verify-check-diagnostics.mjs +1 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

**`M137a` — shipped 2026-08-16, and six things it found that this plan did not predict**

All five items landed, plus `D451`'s two. What is worth carrying forward is where the plan's own
description of the work turned out to be incomplete.

### M137b

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/VULNS.md +5 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

| milestone | repo | contents | codes | coupled |
|---|---|---|---|---|
| **`M137b`** | tflw | `D433` session CSRF capture, `D434` derived credential + `sec/csrf-not-enforced`, `TF069` | **yes** | **yes** — back-to-back with its fixture companion |

### M137c

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/scripts/verify-check-diagnostics.mjs +2 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

| milestone | repo | contents | codes | coupled |
|---|---|---|---|---|
| **`M137c`** | tflw | `D432` the `crawl` declaration, `D435` enumerate-and-disclose, `D436` synthesis + reachability, `D437` seed discriminator, `TF068` | **yes** | **yes** |

### M137c1

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/VULNS.md +2 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

| milestone | repo | contents | codes | coupled |
|---|---|---|---|---|
| **`M137c1`** | tflw | `D480` path resolution against the document's `servers`, `D481` `TF068`'s fourth runtime cause, a base-path-bearing fixture server | no | **blocks `M137e`** |

### M137c2

<sub>cited from CHANGELOG.md, tflw-tests/VULNS.md, tflw-tests/scripts/verify-security-acceptance.mjs · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

| milestone | repo | contents | codes | coupled |
|---|---|---|---|---|
| **`M137c2`** | tflw | `D482` a public resource has no owner, so no leak rule fires against it; the repro emitter follows the rule's findings instead of the raw probe outcomes | no | **blocks `M137e`'s grading** |

### M137d

<sub>cited from CHANGELOG.md, CONTRIBUTING.md · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

| milestone | repo | contents | codes | coupled |
|---|---|---|---|---|
| **`M137d`** | tflw | `D440` repro generalization to Tiers 2/3/4 | no | no |

### M137e

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md, tflw-tests/VULNS.md +14 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

| milestone | repo | contents | codes | coupled |
|---|---|---|---|---|
| **`M137e`** | testFlow-tests | `D438`'s documented plant, `D437`'s exclusive plants, `VULNS.md` rows, grader updates, `D445`'s baseline | n/a | **sequenced** |

### M137f

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +10 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

| milestone | repo | contents | codes | coupled |
|---|---|---|---|---|
| **`M137f`** | both | `D442` the browser spider, the SPA blind-spot entry, a client-side plant | no | **sequenced** |

### M137g

<sub>cited from SPEC.md, packages/lang/GRAMMAR.md, tflw-tests/VULNS.md +11 more · lifted from `PLAN_M137_PENTEST_TIER4.md`</sub>

| milestone | repo | contents | codes | coupled |
|---|---|---|---|---|
| **`M137g`** | tflw | `D441` TLS cipher enumeration | no | no |

### M138

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M138_CONTRIBUTING.md`</sub>

**M138 — `CONTRIBUTING.md`: giving the gate set a home**

Closes one ledger row: **`M136a-02` (S4, open)** — *the gate set a contributor must run before
pushing is written down nowhere, and this repo has no `CONTRIBUTING.md` at all.*

### M138b

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/verify-contributing.mjs +2 more · lifted from `PLAN_M138_CONTRIBUTING.md`</sub>

**`M138b` — testFlow-tests**

5. `scripts/verify-contributing.mjs` — the same classification for §2.3's 11 sites, plus the
   pointer-resolves check against the sibling checkout (D502).
6. `CONTRIBUTING.md` — including the cross-repo section moved from README (D509).
7. `README.md` — pointer replaces the moved section; §Setup untouched.
8. `package.json` `verify:contributing`; `ci.yml` step #21 in `acceptance-check`; classify that step in
   its own table.

### M139

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/VULNS.md, tflw-tests/scripts/lib/constructs.mjs +9 more · lifted from `PLAN_M139_LEDGER_ACCEPTANCE.md`</sub>

**M139 — acceptance vs the `vuln/` ledger: recall per *plant*, and a gate that runs**

**Merged 2026-08-18 as `testFlow-tests` PR #25.** The pentest arc's terminal milestone: one plant
manifest that both the target and the acceptance read, and precision/recall measured **per plant**
rather than per run, gated inside the regression sweep. Closes `M137e-01`.

### M140

<sub>cited from SPEC.md, tflw-tests/tests/.checkonly/unparseable-import.tflw · lifted from `PLAN_M140_REVERIFICATION.md`</sub>

**M140 — the re-verification sweep, and the guard that keeps it true**

**Grilled 2026-08-18.** Decisions **D514–D527**. Closes **`M136a-01` (S3)** and **`M113-01` (S3)**,
which this scoping establishes are the same defect filed twice, ten milestones apart.

### M141

<sub>cited from CONTRIBUTING.md, tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md +37 more · lifted from `PLAN_M141_VACUOUS_CHECKS.md`</sub>

**M141 — two answers to one question (Order 1 of the ledger drawdown)**

**The rows:** `M115-03` · `M128-04` · `M137a-01` · `M128-03` · `M138b-01`
**The brief:** `PLAN_LEDGER_DRAWDOWN.md` §3, Order 1 — *"a check that runs, passes, and is
structurally incapable of seeing what it claims."*
**The grilling's first result:** that description is a symptom, not the mechanism. See `D531`.

### M142

<sub>cited from CHANGELOG.md · lifted from `PLAN_M142_VOCABULARY_GUARD.md`</sub>

**M142 — one parser-derived vocabulary guard (Order 3)**

<!-- plan:closes M136b-01, B5-08, B5-09, B5-10 -->

### M143

<sub>cited from tflw-tests/scripts/lib/regression-shared.mjs · lifted from `PLAN_M143_SWEEP_RELIABILITY.md`</sub>

**`M143` — the sweep stops re-downloading Ubuntu, and starts saying how long it took**

Order 2 of the ledger drawdown. Rows: **`M115-02`** (S3) · **`M137g-03`** (S4). `M107-02` left the
cluster (`M140` closed it; `M126` had deleted its class).

### M143a

<sub>cited from CONTRIBUTING.md, tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml · lifted from `PLAN_M143_SWEEP_RELIABILITY.md`</sub>

**Amendments made while building `M143a` (2026-08-19)**

Two decisions the build forced, both widening what was scoped. `D581` puts the mirror removal on
**both** call sites rather than the `mutations` job alone, because the job that was supposed to
serve as the control stalled 45.9 minutes in the identical step. `D582` sets the soft budget at 20
minutes rather than `M137g-03`'s ~22, so that the instrument's number and `D574`'s re-shard
condition are the same number rather than two to be correlated.

### M143c

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/verify-contributing.mjs · lifted from `PLAN_M143_SWEEP_RELIABILITY.md`</sub>

**`M143c` — the half this milestone did not know it had**

`M143a` shipped with prediction #4: *tflw-only, no `testFlow-tests` commit*. It was falsified the
same day, by the sibling repo's own CI, on the PR that was waiting to merge behind it.

### M143d

<sub>cited from tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/lib/regression-shared.mjs, tflw-tests/scripts/regression.mjs · lifted from `PLAN_M143_SWEEP_RELIABILITY.md`</sub>

**`M143d` — the row that was hiding behind the row**

Fixing `M143-04` made `watch-check` complete in CI for the first time, and it immediately failed a
job three steps downstream. The first reading was wrong and is worth recording as such.

### M144

<sub>cited from SPEC.md · lifted from `PLAN_M144_DOC_HONESTY.md`</sub>

**M144 — documentation that asserts false things (Order 4)**

Order 4 of the ledger drawdown: six rows where tracked prose asserts something that is not true.
Four of them are one defect — documentation naming a thing that no longer exists — and the guard
for that class comes out a **denylist** rather than a derivation, because the authority it would
have derived from is gitignored.

### M144b

<sub>cited from SPEC.md · lifted from `PLAN_M144_DOC_HONESTY.md`</sub>

**`M144b` — corrections and bookkeeping**

| row | what |
|---|---|
| `V4-12` | narrow `SPEC.md:48` and `:70`; **file the runtime-diagnostics gap** as a successor |
| `V4-15` | correct `SPEC.md:2975` **and `:2929`** — the second site the row never named |
| `V4-16` | narrow the page's claim; add the `RF0xx`-is-a-handle sentence |
| `A2-16` | `ast.ts:306`, `:427`, `:568-569` — four instances, one already self-resolved by `M67` |
| `A4-19` | `diagnostic.ts:52` ("M0 lexer/parser" over 57 codes), `checker.ts:1-5` (M2.65 over ~20 passes) |
| `M110b-02` | extract the `.vitepress/` helper, 4 call sites; **file the renderer test** as a successor |
| `A4-07` | close; correct the citation of a group that closed with `M111` |

### M146

<sub>cited from tflw-tests/tflw-acceptance/conformance/pacing.tflw · lifted from `PLAN_M146_REPORT_HONESTY.md`</sub>

**M146 — report honesty (Order 5 of the ledger drawdown)**

The seed named six rows and argued the real membership was four. The grilling agrees on the number
and disagrees about almost everything else: three of the four turned out to be in different files,
at different costs, and with different fix shapes than the seed's measurement implied, and the
milestone's expensive half is not the one the seed predicted.

### M147

<sub>cited from CONTRIBUTING.md, tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

**Plan: M147 — the last order**

**GRILLED 2026-08-20.** Supersedes the seed of the same date. Baseline `main` `eb894fb`.
Ledger at grill time: **341 rows — 45 open (S2 0 · S3 21 · S4 24), 286 closed, 3 deferred,
7 withdrawn**. Decisions open at **D622**.

### M147b

<sub>cited from CHANGELOG.md, CONTRIBUTING.md, SPEC.md +1 more · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

| part | subject | rows |
|---|---|---|
| `M147b` | the vocabulary of refusal: one table the three parser sites read from, plus D623's **three** directive moves (see §9's D628 correction) | `A2-14` `M142-01` `M142-02` |

### M147c

<sub>cited from SPEC.md, tflw-tests/scripts/verify-check-diagnostics.mjs, tflw-tests/tests/.checkonly/duplicate-table-column.tflw +1 more · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

| part | subject | rows |
|---|---|---|
| `M147c` | the checker↔runtime contract — largest, entirely additive | `A2-09` `A2-11` `A4-18` `A4-21` `M118-01` `M124-01` `M124-02` `M140-01` `M140-03` `M140-05` |

### M147d

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +2 more · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

**9.2b The six decisions `M147d` has taken, stated**

Their findings are §9.3; these are the rulings themselves, in one line each, so a reader grepping a
number lands on a statement rather than on a story.

### M147e

<sub>cited from CONTRIBUTING.md, tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

**9.2c The two decisions `M147e` has taken, stated**

- **D643** — *the parser bounds its own recursion, and refuses past the bound with a diagnostic
  rather than a stack overflow.* `parseSource` is documented as never throwing for a syntax error and
  a file of 30 000 unary minuses broke that outright. Unary minus is the only production in this
  grammar that recurses per token, so one guard closes it; the limit is **256**, set two orders of
  magnitude below anything written by hand and an order below the measured cliff, because the stack
  that binds is the smallest the parser might run on and not the machine it was measured on. Its own
  code, `TF075`, because the `-` is legal exactly where it is written and `TF010` would put a false
  word in the only sentence the reader gets. This is the milestone's one code, spent under §6's rule
  on the only row whose message could not be told the truth with an existing one.

### M147f

<sub>cited from CONTRIBUTING.md, tflw-tests/scripts/verify-check-diagnostics.mjs, tflw-tests/tests/api/identity/authz.tflw · lifted from `PLAN_M147_LAST_ORDER.md`</sub>

**9.2f `M147f` — the last part, and what the finish line actually cost**

Order 6's terminal part. Its subject was the twenty rows still open, and `D622` allowed most of them
to be closed by ruling. Five closed by build instead, three of the five because the row's own
disposition turned out to be cheaper than it read.

### M149c

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M149_DOCS_CURRENT_STATE.md`</sub>

**M149c — the three pillar overviews**

Per `D654`. Three new pages, each ~80–120 lines, each carrying exactly one worked end-to-end
example that runs. Homepage feature cards repointed at them, so the front page's four claims each
have a destination that elaborates rather than a chapter chosen arbitrarily.

### M149e

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M149_DOCS_CURRENT_STATE.md`</sub>

**M149e — performance and security rounding**

1. The `D655` split, and the homepage's deep link repointed.
2. The three constructs the truth pass found documented nowhere. `probe ciphers` lands in the
   hygiene chapter, `seed spider` is already in `crawling.md` from `M149a` and needs only the depth
   the other seeds get — and **`session … csrf from … send as header` belongs in `sessions.md`**,
   which sits in *Start here* and is in no other part's scope. This item is widened to reach it
   rather than leaving a construct with no home; the alternative was a seventh part for one page.
3. A pass over the five security chapters for the one thing §1.4's numbers do *not* show: whether
   they say what each scan **does not** claim. The zero-false-positive bar, the three-state coverage
   model and the "a 5xx is not a finding" rule are the tool's strongest properties and are currently
   stated inside individual chapters rather than anywhere a reader meets them.
4. The security overview from `M149c` is where that consolidates — one statement of the bar, linked
   from each chapter, rather than three restatements.

### M149f

<sub>cited from CONTRIBUTING.md, tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/verify-construct-coverage.mjs +1 more · lifted from `PLAN_M149_DOCS_CURRENT_STATE.md`</sub>

**M149f — the guard, the gates and the PR**

1. `D659`'s completeness gate — the construct-manifest set difference, its `DECLARED_UNDOCUMENTED`
   map, and the decision the plan owes on the clause families that have no manifest. The demonstrated
   break is free: the three constructs `M149a` found are the fixture. (`D657`'s roadmap guard is no
   longer here — `D660` moved it to `M149b`.)
2. `CONTRIBUTING.md`'s gate list grows by **two**; `ci.yml` is authoritative and the prose is held to it
   (`M138`).

### M152b

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M152_DECISION_PROVENANCE.md`</sub>

**`M152b` — normalisation and declarations (tflw)**

**BUILT 2026-08-24 — green on its own gate (`D692`), `D695`–`D699` filed.** Scoped `D691`/`D692`;
what the build actually found is `D695` (171 citations, not 90–104 + 47) and `D697` (five more
exemptions than `D691` named, one of which was `D691` clause 2 being wrong).

### M152e

<sub>cited from tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/verify-contributing.mjs, tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M152_DECISION_PROVENANCE.md`</sub>

**`M152e` — `testFlow-tests`**

**Scoped 2026-08-24 (`D694`), resized twice the same day (`D709`, `D711`). BUILT 2026-08-24.**

### M153b

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/check-acceptance.mjs +11 more · lifted from `PLAN_M153_PUBLISHED_METADATA.md`</sub>

**`M153b` — the sibling's two descriptions (testFlow-tests)**

1. Repair `inventory-service/package.json` and `webV2/admin/package.json` per `D714`.
2. **No gate here.** `testFlow-tests` has no `verify:citations`; porting one is a new script, not a
   corpus widening, and it is a separate row (`M153b-01`).
3. Refresh `scripts/sibling-citations.json` in tflw if the repair moves any pinned line.

### M154

<sub>cited from tflw-tests/scripts/verify-construct-coverage.mjs · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`M154` — the dogfood as tflw's conformance target**

**Scoped 2026-08-25, by grilling.** Successor to `M153`. This is the **dogfood-app scoping** that
`M152`/`M153` deferred until the ledger drawdown finished.

### M154a

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/CONSTRUCTS.md +7 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`M154a` — tflw: `tflw spec --json` and the build stamp**

**Repo: tflw. Closes `M153b-01`.**

### M154b

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`M154b` — the walking skeleton**

**Repo: testFlow-tests (+ tflw if `spec --json` needs amending).**

### M154c

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/CONSTRUCTS.md +14 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`M154c` — the functional/API tier**

Plants for the API-side remainder: `check` at scale, `retry`, `after` hooks, `request fails`,
`base64`/`hex`/`url`, `give`, `matches file`, `HEAD`/`OPTIONS` corners. New fixture modules under
`apiV2/src/` per `D725`. Ratchet entries deleted.

### M154d

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/measure-construct-evidence.mjs +12 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`M154d` — the UI/browser tier**

`download as`, `pause`, `accept`/`dismiss dialog`, `switch`/`close tab`, `within frame`, `drag`/
`drop`, `double`/`right click`, `press`, `hover`, `scroll to`, `screenshot`, `viewport`, visual
baseline, `stub`, `select`, `tick`/`untick`. Real flows first, harness page as fallback (`D729`).
Joins the `security-ui` regression leg.

### M154e

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/tflw-acceptance/perf/README.md, tflw-tests/.github/workflows/ci.yml +15 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`M154e` — the perf tier**

**Closes `B6-15` — and see the build note below, because it does not, yet.**

### M154f

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md, tflw-tests/tflw-acceptance/perf/founding-runs/README.md +35 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`M154f` — the security tier and the cross-repo seam**

~~**Closes `M124-03`.**~~ — **retracted 2026-08-26 under `D757`; the row is re-deferred against
publish.** `M154f` shipped the code and the deploy armed a timer that then fired 0 of 3 nights, so
*deployed* was never the condition — *ran* was. Struck rather than deleted for a mechanical reason
as well as an honest one: `DECISIONS.md` is **generated** from this heading (`D735`), so a claim
edited away here would simply disappear from the published index, having been asserted there for a
day and never visibly withdrawn.

### M154g

<sub>cited from SPEC.md, tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md +50 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**`M154g` — the roster completion**

**The terminal milestone, and acceptance clause 5's real home.** Added 2026-08-25 when clause 5 was
re-read against `M154f`'s actual scope; see §8.5 for why it is a rename rather than a widening.

### M154h

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/tflw-acceptance/evidence/M154h-01/README.md, tflw-tests/scripts/regression.mjs +2 more · lifted from `PLAN_M154_DOGFOOD_CONFORMANCE.md`</sub>

**Build note — 2026-08-26, the measured gate moves into the sweep (`M154h`)**

**The question.** With the timer disarmed (`D754`), the gate's coverage depends on someone asking
for it — stated plainly in the note above, and not a good place to leave it. The question put next
was the right narrowing of the whole scheduling problem: *keep the full/ladder run in the local box
regression execution, and keep GitHub CI without it, so it is not missed during development.* That
is not a smaller version of the rejected daytime-trigger design (`D755`); it is a different design
with none of its parts. There is no notification, no approval, no eviction and no unattended code,
because there is **no trigger at all** — the run rides something a developer already invokes on
purpose.

### M155

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/CONSTRUCTS.md +7 more · lifted from `PLAN_M155_TIMEOUT_TRANSPORT.md`</sub>

**`M155` — `timeout` learns which transport it is bounding**

**Status:** scoped 2026-08-28, **built 2026-08-30**. See §9.
**Closes:** `M154g-10`.
**Numbering:** takes `D768`–`D773`. Next free after this plan: **`D774`**, **`TF077`** (unchanged —
this milestone mints no diagnostic), milestone **`M156`**.

### M156

<sub>cited from SPEC.md, tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs +2 more · lifted from `PLAN_M156_REQUIRE_ENV.md`</sub>

**M156 — `require env`: make the check-time promise true by closing the hole it actually has**

Status: **BUILT 2026-08-31** — `M156a`-`M156d` (tflw, PR #150) and `M156e`/`M156f` (sibling, PR #66), merging in that order under `D511`. **Breaking** — `TF077` refuses `env()` references that check green
today, so any suite using `env()` without a `require env` line needs one added. Nothing in either
of these repos is affected (measured, §2.6); a third-party suite would be.

### M156a

<sub>cited from SPEC.md, tflw-tests/tests/.checkonly/undeclared-env-ref.tflw · lifted from `PLAN_M156_REQUIRE_ENV.md`</sub>

**`M156a` — `TF077`, the undeclared-reference rule (error)**

- `checker.ts`: `checkDeclaredEnvRefs(program, opts)` — walks every `EnvRef` node, reports each
  whose `name` is absent from `opts.requiredEnv`. Added to `checkProgram`'s composed list beside
  `checkBaseUrls`, and **skipped entirely when `opts.requiredEnv` is undefined** (the LSP and the
  docs-site editor demo check a file with no config in hand; the rule must go quiet there, exactly
  as `checkHoldWindows` does without `envTimeouts`).
- `cli.ts`: pass `requiredEnv: resolved.requiredEnv` into `checkProgram`, and run the same walk
  over `tflw.config`'s own value positions into `configEnvDiags` (`cli.ts:1195`) — the config
  header case is the one `C95` is built on, and a rule that only sees test files would miss it.
- Message names the variable and the repair. Suggestion machinery (`suggest`) for a near-miss
  against a declared name, the way `TF030`/`TF027` do — a typo'd `env(API_KEYY)` beside a declared
  `API_KEY` is the expected shape of this mistake.
- **Error severity** (`D775`). Breaking; see the status line.

### M156b

<sub>cited from SPEC.md · lifted from `PLAN_M156_REQUIRE_ENV.md`</sub>

**`M156b` — `TF078`, the braced-form warning**

- `checker.ts`: a scan of string literals for `{env(<IDENT>)}`, in both dialects, emitting one
  warning per occurrence with the unbraced repair in the hint.
- Deliberately **not** in the lexer: this is a fact about what a value means, not about a token's
  shape — the same line `TF071` draws between its parse-time and check-time halves.

### M156c

<sub>cited from SPEC.md, tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M156_REQUIRE_ENV.md`</sub>

**`M156c` — the advisory note in `tflw check` (`D779`)**

- `cli.ts` `checkCommand` (~`:2379`): after the `N files checked` line and before the reuse-hint
  block, emit one `ℹ require env:` line when `missingRequiredEnv(resolved, loaded.environ)` is
  non-empty. **Silent otherwise.**
- Reuses `missingRequiredEnv` verbatim rather than re-deriving — the note and the run's refusal must
  never be able to disagree about which variables count as missing, and one function is how that is
  guaranteed rather than hoped for. `loaded.environ` is already on the `loadAndValidate` return.
- **Not a `Diagnostic`.** It carries no span, no code and no severity, does not touch
  `warningCount`, and does not appear in `--format json` — for the reason the reuse block already
  gives at `cli.ts:2381`: a per-file diagnostics array is for things anchored to a span.
- Exit code untouched.

### M156d

<sub>cited from SPEC.md · lifted from `PLAN_M156_REQUIRE_ENV.md`</sub>

**`M156d` — SPEC, manifest, docs**

- `spec-data.ts:313` per `D780`.
- `SPEC.md` §3.4: append the `TF077` sentence and the advisory note to the `require env` bullet; add
  a bullet stating that `env(NAME)` is a **value**, never an interpolation, with the wrong/right
  pair from §2.4 — the table is the documentation this trap has never had.
- `SPEC.md` §3.2 (`tflw check`, `:3237`): the promise is unchanged and must be **verified**
  unchanged, not assumed — acceptance clause 2.
- `SPEC.md` §17: two new rows. `npm run docs:check` regenerates and must stay green (it counts 66
  diagnostic rows today; it will count 68).
- `specConstructs()` goes **178 → 180**.

### M156e

<sub>cited from tflw-tests/tests/.checkonly/config-directives/require.config, tflw-tests/tests/.checkonly/undeclared-env-ref.tflw · lifted from `PLAN_M156_REQUIRE_ENV.md`</sub>

**`M156e` — fixtures, so `C59` stays green on merge day**

The diagnostics family is rostered **by rule**, not by rows (`D751`/`D763`): `C59` cites
`verify-check-diagnostics.mjs`, which reads the assigned-code list out of the installed bundle's own
§17 manifest. `constructs.mjs`'s `--- diagnostic (0) ---` heading says it in as many words —
*"this heading stays at zero even when tflw assigns its sixty-seventh code."*

### M156f

<sub>cited from tflw-tests/scripts/verify-construct-acceptance.mjs, tflw-tests/tests/.checkonly/config-directives/require.config, tflw-tests/tflw.config · lifted from `PLAN_M156_REQUIRE_ENV.md`</sub>

**`M156f` — the sibling, under `D511` (tflw merges first)**

1. **`C95`'s known answer**: its third leg asserts a silence this milestone removes, and its final
   sentence (*"the repair is the sentence, never the gate"*) is now the opposite of what happened.
   Rewrite the leg to assert the new `TF077` output and the advisory note, and record the reversal
   with `D774`'s reason — an amended known answer that hides having been amended is worth less than
   the finding was. Its `catches` line also names the silence and needs the same pass (prediction 5).
2. **`require.config`'s `target` sentence is false** — see §7.2. Repair the fixture's header to the
   working spelling and the sentence to match, or keep the braced spelling *deliberately* as the
   `TF078` fixture and say which it is. Both are defensible; what is not is the current state, where
   the plant's setup does not do what its own comment says.
3. **The suite's own `env()` references must now all be declared** — prediction 1 says `TF077` fires
   somewhere unexpected. Whatever it finds is a real defect in the suite, not a false positive, and
   is fixed rather than suppressed.
4. Two new fixtures from `M156e`.
5. Roster arithmetic: 178 → 180 constructs, coverage still complete, because the diagnostic family
   expands against `tflw spec --json` on the day the gate runs. **`RATCHET_CEILING` stays 0.**

### M157

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/CONSTRUCTS.md +3 more · lifted from `PLAN_M157_TEARDOWN.md`</sub>

**PLAN_M157 — teardown under load: delete the `cleanup` gate, fix the metric it was protecting**

    for f in PLAN_*.md; do grep -oE '^#+ *.{0,3}D[0-9]{3}' "$f" | grep -oE 'D[0-9]{3}' \
      | sort -u | sed "s|^|$f |"; done | sort -k2 | awk '{c[$2]=c[$2]" "$1} END \
      {for (k in c) {n=split(c[k],a," "); if (n>1) print "DUP", k, c[k]}}'

### M157a

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M157_TEARDOWN.md`</sub>

**`M157a` — `D782` first, alone**

Narrow the timing window to `scenario.body`. No language change,
no gate change. Land it and observe the reported percentiles move on the existing conformance
workloads. This is the only step that changes numbers for suites that never touched `cleanup`, so it
ships isolated and is verified isolated.

### M157b

<sub>cited from tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs, tflw-tests/tflw-acceptance/conformance/teardown.tflw · lifted from `PLAN_M157_TEARDOWN.md`</sub>

**`M157b` — `D781`, the gate**

Delete the gate; run `afterEach` unconditionally, restructured so a failing
body no longer skips it (carry failure as a value, as `:2751-2760` does). Preserve the functional
path's parity case: a **`before`-hook** failure still skips teardown, in both paths — nothing was set
up, so there is nothing to tear down, and `:421`/`:558` already hold that rule for the `file` scope.

### M157d

<sub>cited from SPEC.md · lifted from `PLAN_M157_TEARDOWN.md`</sub>

**`M157d` — the `teardown` key (`D783`/`D784`/`D785`/`D786`)**

`CONFIG_KEYS` entry, a `TEARDOWN_PHRASES` list beside
`EVIDENCE_PHRASES` (`parser.ts:2350`), `--teardown` flag, the resolve path, and the advisory line
with its count. The `on success` predicate goes exactly where `D781` removed the gate, so those are
one edit rather than two. Bad values reuse the existing machinery — `TF020` for the key,
`parseClosedSetDirective` for the value — and no further codes are minted.

### M157f

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs +2 more · lifted from `PLAN_M157_TEARDOWN.md`</sub>

**`M157f` — `D789`, in `testFlow-tests`**

Rewrite `C48`, update `verdict.tflw:58-68`, re-run the
roster and ratchet. **`D511` merge order: tflw first, then testFlow-tests.**

### M157g

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs +5 more · lifted from `PLAN_M157_TEARDOWN.md`</sub>

**`M157g` — 2026-08-31, the clause that was vacuous and flaky from one cause**

Reopened from `M155d`'s branch, two days after `M157f` closed, because
`regression (tooling)` went red on `C48`'s fourth clause — the one this milestone was proudest of.

### M158

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M158_GATE_MANIFEST.md`</sub>

**`M158` — the docs-site guard learns what the language is**

`D797` is `M159`'s and was never free for this plan to spend, so the one decision the build needed
and the scope did not foresee took the arc's high-water mark instead. Re-computed before minting,
with the collision check `M160-01` exists for — `D768`–`D836` contiguous across every `PLAN_*.md`
and `DECISIONS.md`, no duplicates — so **`D837`**, and the next free number is now `D838`. The
header line *"Next free after this plan: `D797`"* was true of the arc's reservation scheme and false
as a statement about the repository, which is `M160-01`'s exact shape one plan later.
Gitignored by `.gitignore:35`.

### M159

<sub>cited from packages/lang/GRAMMAR.md, tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/verify-check-diagnostics.mjs +3 more · lifted from `PLAN_M159_DIALOGS.md`</sub>

**`M159` — native dialogs: the whole surface, and something to assert about each kind**

**One correction to this plan's own numbering, and it is not the usual direction.** `D801` and
`D802` both specify a **runtime warning**, and no such thing existed: every one of the 66 `TF` codes
before `TF080` is decided by `tflw check`, `DiagnosticProbe` knows exactly one way to provoke one
(compile source, read the message back), and `TestResult` had no field to carry a non-fatal notice.
The four runtime-detected warnings that already ship — `backOff.warning`, `insecure`,
`inconclusive`, the unmasked-secret band — are each a bespoke field with no code. So `M159c` builds
the channel, and the diagnostic manifest gains a `runtime` evidence kind for rows no probe can
reach. See §3a.
**Closes:** `M154b-02` (S3), `M154b-01` (S4). **Fixes two gaps found while scoping and not
previously filed** (§2.3, §2.4) — recorded here rather than as ledger rows, because they are fixed
in the milestone that found them.
**Numbering:** takes `D797`–`D806`. Next free after this plan: **`D807`** (`M160`). Mints **`TF079`**
and **`TF080`** (next free `TF081`).
Sibling work gated on `D511` (tflw merges first).
Gitignored by `.gitignore:35`.

### M159b

<sub>cited from tflw-tests/tests/.constructs/dialog-one-shot.tflw · lifted from `PLAN_M159_DIALOGS.md`</sub>

**`M159b` — `D798`/`D799`.** The two value subjects: parser, subject-kind manifest, `MATCHERS`
`subjects` field, SPEC, docs.

### M159f

<sub>cited from tflw-tests/CONSTRUCTS.md · lifted from `PLAN_M159_DIALOGS.md`</sub>

**`M159f` — `D805`, in `testFlow-tests`.** Four `webV2` fixtures, four plants, two repairs, `C2`
extended, roster to 181, ratchet re-run.

### M160

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/tflw-acceptance/perf/founding-runs/README.md · lifted from `PLAN_M160_LATENCY_PRECISION.md`</sub>

**`M160` — latency carries a float; rounding happens at render**

Prediction 4 **holds**. Prediction 1 is **false in both clauses**, and the more useful of the two
failures: the `echo-*` gap against k6 halved, from ~170% to +88.5%/+106.9%, but "below 20%" was never
reachable by a rounding change — at 0.9 ms what the ladder measures is tflw's own per-iteration cost.
Filed as **`M160-01`**: a plan's `Next free` line is a claim about the past, and this one was accurate
when written and wrong when read. See the numbering note below.
**Closes:** `M154f-13` (S3).
**Numbering:** takes `D807`–`D811`, then `D834`–`D836` (all three added 2026-08-29 during `M160d`'s
build; see `D811`'s amendment, `D835`'s account of what `D834` got wrong, and `D836`). Next free
after this plan: **`D837`**. Mints no `TF` code.

### M160a

<sub>cited from tflw-tests/scripts/derive-perf-bands.mjs, tflw-tests/scripts/verify-artifact-contract.mjs · lifted from `PLAN_M160_LATENCY_PRECISION.md`</sub>

**`M160a` — `D807`/`D808`.** Drop `Math.round` at the five sites, comment the sixteen, rewrite the
`histogram.ts` header and the `types.ts` field doc. No output changes yet — renderers still round.

### M160d

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/derive-perf-bands.mjs +4 more · lifted from `PLAN_M160_LATENCY_PRECISION.md`</sub>

**`M160d` — `D811`, in `testFlow-tests`.** Re-run the ladder, re-derive the bands, record the
unblocked count.

### M161

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/CONSTRUCTS.md +1 more · lifted from `PLAN_M161_VALUE_FORM.md`</sub>

**`M161` — one string form for a value, stated once**

**Status:** **COMPLETE 2026-08-29** — tflw half (`M161a`–`M161e`) merged as tflw#132 (`54cd00a`),
`D814`/`D815` published and the sibling re-pinned as tflw#133, and `M161f` merged as
tflw-tests#60. All nine acceptance clauses met.
**Behaviour change** — `matches` against a date now passes where it used to fail. No grammar change.
**Closes:** `M154g-08` (S4, re-stamped **S3** per §2.1), `M154c-02` (S4), `M154g-15` (S4).
**Filed three rows on the way out**, none of them about the code this plan changed:
`M161-02` (S4, `ci.yml` justifies `M114`'s unscoped-sweep rule with a case `M122-01`'s own row says
it could not have caught), `M161f-01` (S4, `CONSTRUCTS.md` said `generator:unique-like` "stays on the
ratchet" five hundred lines above the section saying the ratchet is empty — fixed in `M161f`, the
`D767` class it belongs to is not), and `M161f-02` (S3, the retraction of `M154g-07`'s retry claim
reached the plant header and neither of the two records that carry it). Ledger 403 -> 406, 14 -> 17
open.
**Filed and closed one new row**, `M161-01` (**S2**) — `unique` collides across forked load workers,
contradicting a stated `SPEC` guarantee (§2.4); reproduced at 167 draws / 84 distinct before the fix.
**Numbering:** takes `D812`–`D817`. Next free after this plan: **`D818`**. Mints no `TF` code.
Sibling work gated on `D511` (tflw merges first).
Gitignored by `.gitignore:35`.

### M161f

<sub>cited from tflw-tests/CONSTRUCTS.md · lifted from `PLAN_M161_VALUE_FORM.md`</sub>

**`M161f` — `D817`, in `testFlow-tests`.** Three touchpoints, roster and ratchet re-run.

### M162

<sub>cited from CONTRIBUTING.md, SPEC.md, tflw-tests/CONSTRUCTS.md +9 more · lifted from `PLAN_M162_FIXTURE_OWNERSHIP.md`</sub>

**`M162` — a test owns the state it asserts on**

**`testFlow-tests` only** for code — no tflw change, no grammar, no diagnostic. **But the scoping
line "no `D511` ordering" was wrong**, and the sibling's own gate said so: citing `D819`, `D822` and
`M162` in sibling prose makes `verify:provenance` red until tflw's `sibling-citations.json` names
them, so tflw merges first exactly as `D511` says. The rule is about *citations*, not only about
code, and this plan assumed the narrower reading.
**Closes:** `M154g-06` (S4). **Partial:** `M154h-01` (S3) — `🟨`, remainder tracked.
<!-- plan:closes M154g-06 -->

### M162a

<sub>cited from tflw-tests/tests/mixed/storefront.tflw · lifted from `PLAN_M162_FIXTURE_OWNERSHIP.md`</sub>

**`M162a` — the measurement (`D818`), run 2026-08-31 on the Linux build host**

Run under the `tflw:load` class lease, box `go clear` (27.25 GB headroom, lock free). Everything
below is measured on that box on that day; nothing here is inferred from reading the code alone,
and where a reading *was* inferred and then contradicted by the box, the contradiction is kept.

### M162b

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs +1 more · lifted from `PLAN_M162_FIXTURE_OWNERSHIP.md`</sub>

**`M162b` — `D819`/`D820`.** Re-plant `C31` and `C33`, repair the review test, update both known
answers in `scripts/lib/constructs.mjs`, re-run the roster and the ratchet.

### M162e

<sub>cited from tflw-tests/tests/mixed/storefront.tflw · lifted from `PLAN_M162_FIXTURE_OWNERSHIP.md`</sub>

**`M162e` — verification.** Run the full gate **three consecutive times without restarting the
stack**. That is the exact condition `M154g-06` failed under and is the only acceptance that means
anything.

### M163

<sub>cited from tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/lib/graders.mjs +9 more · lifted from `PLAN_M163_GRADERS_THAT_GRADE.md`</sub>

**`M163` — a grader that runs in no automated pass is not a grader**

**`testFlow-tests` only** for code — no tflw change, no grammar, no diagnostic. **The scoping line
"no `D511` ordering" is wrong for the second milestone running**: sibling prose now cites `D823`,
`D824` and `M163a`-`M163c`, and its own `verify:provenance` goes red until tflw's
`sibling-citations.json` names them. `M162` measured this exact thing two days earlier and this
header still said it — a scoping line copied forward faster than the correction it needed.
**Closes:** `M154f-01` (S3), `M154g-02` (S3).
<!-- plan:closes M154f-01, M154g-02 -->
**Numbering:** takes `D823`–`D828`. Next free after this plan: **`D829`** — the line below said
`D824`, which is inside this plan's own range and cannot be free; `M165` already holds `D829`, so
the next genuinely free number is **`D834`**.
Gitignored by `.gitignore:35`.

### M163a

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/regression.mjs, tflw-tests/scripts/verify-security-acceptance.mjs · lifted from `PLAN_M163_GRADERS_THAT_GRADE.md`</sub>

**`M163a` — the sizing (`D824`), run 2026-08-31 on the build box**

Six runs of each form against one `VULN_MODE=1` stack, timed in-process with marks at each section
boundary rather than inferred from the totals.

### M163b

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-security-acceptance.mjs · lifted from `PLAN_M163_GRADERS_THAT_GRADE.md`</sub>

**`M163b` — `D823`** (or `D825` if `M163a` says so). Move the assert-only sections above the gate
line; re-run `regression.mjs`'s security phase.

### M163c

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-security-acceptance.mjs · lifted from `PLAN_M163_GRADERS_THAT_GRADE.md`</sub>

**`M163c` — restore `C52`.** The roster row narrowed away from the granted/withheld contrast goes
back to grading what `probe mutating` is for, now that its graders are gated. **This is the visible
payoff of `M163b`** and the reason `M154f-01` is `S3` rather than a tidy-up.

### M163d

<sub>cited from tflw-tests/scripts/measure-construct-evidence.mjs · lifted from `PLAN_M163_GRADERS_THAT_GRADE.md`</sub>

**`M163d` — `D826`.** Strip `--probe` from the usage block, the argv contract and the closing
line; restate the count; delete the no-op perturbation. Keep all 54 `find` patterns.

### M163e

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/lib/graders.mjs, tflw-tests/scripts/regression.mjs +1 more · lifted from `PLAN_M163_GRADERS_THAT_GRADE.md`</sub>

**`M163e` — `D828`.** The grader audit, result written up either way.

### M164

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/discover-mutation-kills.mjs +16 more · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`M164` — the roster plants must be shown to discriminate**

**`testFlow-tests` for the harness; tflw for its mutation registry, read-only.** Numbering takes
**`D838`–`D854`** (scoped as `D838`-`D847`; `D848` came out of `M164b`, `D849`-`D852` out of
`M164c` and `D853`-`D854` out of `M164e`). Mints no `TF` code. **Closes no existing ledger row** — `D827` is a decision, not
a row, and this milestone discharges it. Expected to *file* rows, not close them.

### M164a

<sub>cited from tflw-tests/scripts/lib/mutations.mjs, tflw-tests/scripts/list-mutation-candidates.mjs · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`M164a` — the reader, built 2026-08-31**

Sibling `1a1294f`, branch `m164a-mutation-reader`. Two files and one `package.json` entry:
`scripts/lib/mutations.mjs` (the library) and `scripts/list-mutation-candidates.mjs` (the report).
Nothing gated, nothing mutated, no stack.

### M164b

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/discover-mutation-kills.mjs +7 more · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`M164b` — discovery, built 2026-09-01**

`scripts/discover-mutation-kills.mjs` in the sibling, plus one `package.json` entry. At the time it
was built this section read **"sibling-only and it opens no `D511` window"**, reasoning that `D847`
is cited in `.mjs` comments alone and that `DECISIONS.md` publishes only what a *tracked public doc*
cites (`D666`/`D668`) — which is also why `D825`-`D828` are absent from it after `M163` merged,
correctly rather than by omission.

### M164c

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/discover-mutation-kills.mjs +3 more · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`M164c` — the reading, done 2026-09-01**

`M164b` answered *which plants a mutation kills*. `M164c` is the decision point `D840` and `D841`
named, and it answers two questions the census could not: **how** each plant died, and **whether**
the mutation that killed it was about that plant's construct. The answer changes the milestone's
result, and it retracts §11.18's headline.

### M164e

<sub>cited from tflw-tests/scripts/discover-mutation-kills.mjs · lifted from `PLAN_M164_ROSTER_VACUITY.md`</sub>

**`M164e` — the write-up, done 2026-09-01**

`M164a` built the reader, `M164b` ran the census, `M164c` read it and refused `M164d`. This section
is the accounting: what `D827` asked, what the measurement answers, and where every prediction and
every acceptance clause landed — including the one that did not.

### M165

<sub>cited from tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M165_CONFIG_DUPLICATES.md`</sub>

**`M165` — a config key declared twice is a mistake, and the language already knows how to say so**

**Status:** scoped 2026-08-29, **built 2026-08-30** (`M165a` + `M165b` + `D833`'s sweep). §8 records what happened. **Breaking** only for a config that is already
ambiguous — any file this refuses today silently discards one of its own declarations.
**Files and closes one row** — no existing ledger row covers this; it was found while scoping `M155`
and recorded in that plan's §7 rather than filed.
**Numbering:** takes `D829`–`D833` (verified unspent at HEAD). Next free after this plan:
**`D838`** — `D834`–`D837` were spent by `M160` and `M158` *after* this plan was written, so the
original footer's `D834` is retracted. Mints **`TF081`** (next free `TF082`). `M164` (the
roster-vacuity gate, `M163`'s `D822`) is named but unscoped and will take its numbers when it is.
**Re-measured against HEAD on 2026-08-30**, after `M157`, `M158` and `M159` landed; §2 records what
changed and why that change is the milestone's own argument.
Gitignored by `.gitignore:35`.

### M165a

<sub>cited from SPEC.md · lifted from `PLAN_M165_CONFIG_DUPLICATES.md`</sub>

**`M165a` — `D829`/`D830`/`D831`/`D832`.** The check, `TF081`, the exemption list, and both of
`D830`'s mechanisms: the total `Record` over `ConfigEntry['type']`, and the seventeen-kind
behavioural test that resolves a doubled declaration of each key and asserts which value survives.

### M166

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/lib/reach.mjs +8 more · lifted from `PLAN_M166_LEDGER_PATH_AVAILABILITY.md`</sub>

**`M166` — `verify:ledger` must not accuse the ledger of a defect it could not have seen**

<!-- plan:closes -->
> `plan:closes` is deliberately empty, for `M164`'s reason: `verify-ledger.mjs` reads a plan's first
> twelve header lines as its close-claims, and `M166-01` is a row this milestone **files**. It closes
> it in the same breath, but it does so by editing the row's own status cell, which is the form the
> gate actually reads.

### M167

<sub>cited from tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/regression.mjs, tflw-tests/scripts/verify-argv-contract.mjs +4 more · lifted from `PLAN_M167_SWEEP_SIZE.md`</sub>

**`M167` — the size of the regression sweep is not stated in tracked prose, and now cannot be**

<!-- plan:closes -->
> Empty for `M166`'s reason: `M166-02`'s close is written into the row's own status cell, which is the
> form `verify-ledger.mjs` reads. A header claim would be a second copy of it.

### M168

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml +9 more · lifted from `PLAN_M168_UNMUTATED_CONSTRUCTS.md`</sub>

**`M168` — the constructs nothing can be shown to test, and the one that was misfiled**

<!-- plan:closes M168-01, M168-03, M168-04, M168-07 -->

### M169

<sub>cited from tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs, tflw-tests/tflw-acceptance/conformance/no-verdict.tflw · lifted from `PLAN_M169_CITATION_RESOLUTION.md`</sub>

**`M169` — a citation must resolve; it does not have to publish**

<!-- plan:closes M164-07, M164-08 -->
<!-- plan:closes-at M169d -->
> The second marker is not decoration. This plan ships in four stages and `milestoneTokens` records
> the bare number as well as the suffixed one, so without it `M169a: …` reaching `main` marks the
> whole of `M169` shipped and the guard immediately reports `M164-07` — which `M169b` owes — as a
> stale claim. That is the failure `M125b1` paid for; `closesAt` exists because of it.
>
> `M164-06` is deliberately **not** in the closes list. This milestone changes the position its row was
> filed under rather than satisfying it, and §8 says why a re-scope is the honest bookkeeping and a
> close would not be.

### M169a

<sub>cited from tflw-tests/scripts/verify-notation-parity.mjs · lifted from `PLAN_M169_CITATION_RESOLUTION.md`</sub>

**`M169a` — the grammar (tflw). BUILT 2026-09-03/04, merged `d0f6465`.**

`D861`: `RANGE` scoped to the corpus that
authored it *and* held to one sequence with a tight dash, the `+`/`=` boundary on both sides
(`/` measured and refused, above), the possessive shape. Negative controls for all five shapes in
§2.4. Closes `M164-08`. Nothing else moves; `DECISIONS.md` must be byte-identical after it.

### M169d3

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M169_CITATION_RESOLUTION.md`</sub>

**`M169d3` — the pin reads the sibling's code (tflw). BUILT 2026-09-04.**

The half that touches this repository. `D862`, `D863`, `D864` above; one tarball fetch in place of
780 `contents/` calls; and `DECISIONS.md` **733 → 829 entries, +96, none removed**.

### M169d5

<sub>cited from tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M169_CITATION_RESOLUTION.md`</sub>

**`M169d5` — qualification per site (both). BUILT 2026-09-05.**

`D866`. Found in the pre-merge review of `M169d3`, before either half merged, by asking the question
`M169d2`'s docblock is written around: *are the identifiers both record sets define still being asked
of the wrong index?* They were — not as whole identifiers, which the manifest does stop, but as
**sites**. `refresh-sibling-citations.mjs` filters a claimed identifier's code sites by whether that
file spells `tflw <id>`; `verify-provenance.mjs` says the same rule in the same shape.

### M170

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/discover-mutation-kills.mjs +3 more · lifted from `PLAN_M170_M164_RESIDUE.md`</sub>

**`M170` — the `M164` residue: four guards and a measurement**

> **No `plan:closes` marker yet, deliberately.** The cut in §3 is a proposal with two open questions
> in §6, and a `closes` list written before those are answered is a claim the plan cannot keep.
> `M169`'s §2.8 is the precedent: the marker goes in when the stages are fixed.

### M170a

<sub>cited from tflw-tests/scripts/verify-contributing.mjs · lifted from `PLAN_M170_M164_RESIDUE.md`</sub>

**`M170a` BUILT 2026-09-05 — and it cost two new rows, both found by building it**

`M164-05` is **closed**. `perf-conformance.mjs` adopts `scripts/lib/argv.mjs` and
`verify-argv-contract.mjs` is table-driven over both consumers: **2 consumers, 23 cases, 14 of them
discriminating, 13 flags each with a reader.**

### M171

<sub>cited from tflw-tests/scripts/measure-construct-evidence.mjs, tflw-tests/scripts/verify-external-targets.mjs, tflw-tests/scripts/verify-grader-reachability.mjs +3 more · lifted from `PLAN_M171_GUARD_CORPORA.md`</sub>

**`M171` — every guard declares its corpus**

> **No `plan:closes` marker yet, deliberately.** §4's cut is a proposal. `M169` §2.8 and `M170`'s
> header are the precedent: the marker goes in when the stages are fixed, because a `closes` list
> written before that is a claim the plan cannot keep. Note the irony and do not resolve it early —
> **`M169-08` is in this plan's own closes list, and it is the defect that makes a marker-less
> plan's close-claim unreadable below line twelve.** Until this ships, this plan's claims are
> invisible to the gate by the same mechanism it exists to repair.

### M171b

<sub>cited from tflw-tests/scripts/verify-scrub.mjs · lifted from `PLAN_M171_GUARD_CORPORA.md`</sub>

**`M171b` — BUILT 2026-09-05**

`SCRUB` now states, per rule and as data, the corpus it covers. Two corpora, nested:

| corpus | what it is | which rules | measured |
|---|---|---|---|
| `generated` | the block between the two GENERATED markers in `DECISIONS.md` | all three | 10 993 lines |
| `tracked` | every tracked text file, `git ls-files` | email, home path | 575 files |

### M171b2

<sub>cited from tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/verify-scrub.mjs · lifted from `PLAN_M171_GUARD_CORPORA.md`</sub>

**`M171b2` — BUILT 2026-09-05**

The sibling's half of `M164-09`. This repository is public and, until this stage, had **no**
mechanical reader of what it publishes at all — the only one lived in tflw and read one region of
one file there.

### M171d

<sub>cited from tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/verify-contributing.mjs, tflw-tests/scripts/verify-notation-parity.mjs +1 more · lifted from `PLAN_M171_GUARD_CORPORA.md`</sub>

**`M171d` — BUILT 2026-09-05, sibling PR pending. The row it is aimed at is `M164-12`.**

### M172

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M172_TFLW_LEDGER_FIVE.md`</sub>

**`M172` — the five tflw-side ledger rows that are one milestone's worth of work**

**Scoped 2026-09-05. COMPLETE 2026-09-05 — `M172a`–`M172e` all built and merged** (`#171`, `#172`,
`#173`), and all five rows are closed in the ledger.

### M172d

<sub>cited from CONTRIBUTING.md, tflw-tests/scripts/verify-notation-parity.mjs · lifted from `PLAN_M172_TFLW_LEDGER_FIVE.md`</sub>

**`M172d` — built 2026-09-05**

Closes `M165-01`. **Decisions taken:** `D886` — a lang-bundle staleness guard, both of the row's
named costs declined; `D887` — the guard is wired to the root `npm test` and not to a workspace
`pretest`, because a `pretest` fires inside the mutation sweep.

### M172e

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/check-fixture-coverage.json +4 more · lifted from `PLAN_M172_TFLW_LEDGER_FIVE.md`</sub>

**`M172e` — built 2026-09-05**

Closes `M155-02`. The last stage, and the only one crossing the repository boundary.

### M174

<sub>cited from CHANGELOG.md, tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs +2 more · lifted from `PLAN_M174_SUBJECT_FAMILY.md`</sub>

**`M174` — the manifest gains a `subject` family**

<!-- plan:closes M159-01, M174-01, M174-02, M174-03 -->

### M175a

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M175_GATE_REACH.md`</sub>

**`M175a` — readback.** BUILT 2026-09-06; this paragraph is amended in place rather than rewritten,
because the correction is part of the record. Two rows, one mechanism, and they are together because
separating them would build the same check twice. `verify-provenance.mjs` declines to check a sha
**by decision** — *"WHY THE SHA IS NOT CHECKED HERE … CI holds a depth-1 clone … It is printed for a
reader and checked by hand"* — and the reason is correct *for CI*: a depth-1 clone cannot resolve an
arbitrary commit. **This plan cited that rationale as `:737` and it sits near `:391`, and it is about
a different sha** — the commit `37edd5c` that `DECLARED_UNRESOLVABLE`'s `M141b` entry names, not the
pin's. The argument transfers and the conclusion is unchanged; the citation was adjacent rather than
identical, which is the kind of drift a line number always eventually is. It is not a reason for the machine doing the pinning, which has the credential, the full
history and the records. So the check belongs in `refresh-sibling-citations.mjs` at write time and in
a developer-machine tier of `verify:provenance` — the `D683` shape the decisions gate already uses,
where the tier that cannot run says out loud that it did not run. `M162-04` rides the same trip: the
regeneration a re-pin makes necessary is performed by the same script on the same machine, so a
re-pin that would change `DECISIONS.md` and does not regenerate it is a *write-time* failure and
never a CI one. **`M172-01`'s reproduction is worth preserving before it is repaired** — from
`1bf108f` until 2026-09-05 the pin named a branch squash-merged as tflw-tests `#79`, whose sha is
not an ancestor of that repository's `main` and survives only because the branch was never deleted.
A check that would not have caught that is not this stage.

### M176

<sub>cited from CONTRIBUTING.md, tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md +13 more · lifted from `PLAN_M176_SIBLING_GATE_REACH.md`</sub>

**`M176` — a gate's reach against its output's claim, one repository over**

| stage | repo | state |
|---|---|---|
| `M176a` | tflw | **merged 2026-09-06 as `#179`, `1aeb8a4`**, onto `M177` (`#178`, `c067098`) |
| `M176b` | tests | **built** `139c54d` — the `orphaned` state, 12 controls against a real repository |
| `M176e` | tests | **built** `a343951` — built before `M176c`/`M176d` on purpose: it needs no `refresh-tflw`, so it does not have to sit inside `D511`'s red window |
| `M176c` | tests | **built** `b9c9d73` — `refresh-tflw` opened the window (manifest `2 ≠ 1`, 16 unaccounted ids, `183/199`); `C114` rostered, 15 ratcheted, ceiling `0 → 15` |
| `M176d` | tests | **built** `4ea3e7a` — the pin moved into `readSpec`; `PLAN_M174` §9 corrected in place under `D669` |
| `M176f` | tests | **built** `4ac634e` — both decisions taken on measurements |
| — | tflw | **merged as `#180`, `31d93a0`** — re-pins the sibling's citations, closing `D511`'s window. Merged **first**, 27/27 |
| — | tests | **merged as `#83`, `7f1dca0`** — carries `M176b`–`M176f`, 7/7 |
| — | tflw | **`#181`** re-pins at `main` — the squash that merged `#83` deleted the branch `#180`'s pin named, and `verify:sibling-pin` went red on `main` for it |

### M176b

<sub>cited from tflw-tests/.github/workflows/ci.yml · lifted from `PLAN_M176_SIBLING_GATE_REACH.md`</sub>

| stage | repo | state |
|---|---|---|
| `M176b` | tests | **built** `139c54d` — the `orphaned` state, 12 controls against a real repository |

### M176c

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/measure-construct-evidence.mjs +4 more · lifted from `PLAN_M176_SIBLING_GATE_REACH.md`</sub>

| stage | repo | state |
|---|---|---|
| `M176c` | tests | **built** `b9c9d73` — `refresh-tflw` opened the window (manifest `2 ≠ 1`, 16 unaccounted ids, `183/199`); `C114` rostered, 15 ratcheted, ceiling `0 → 15` |

### M176d

<sub>cited from tflw-tests/scripts/check-acceptance.mjs, tflw-tests/scripts/lib/tflw-provenance.mjs, tflw-tests/scripts/verify-construct-coverage.mjs · lifted from `PLAN_M176_SIBLING_GATE_REACH.md`</sub>

| stage | repo | state |
|---|---|---|
| `M176d` | tests | **built** `4ea3e7a` — the pin moved into `readSpec`; `PLAN_M174` §9 corrected in place under `D669` |

### M176e

<sub>cited from tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/lib/kill-detail.mjs, tflw-tests/scripts/lib/mutation-covers.mjs +5 more · lifted from `PLAN_M176_SIBLING_GATE_REACH.md`</sub>

| stage | repo | state |
|---|---|---|
| `M176e` | tests | **built** `a343951` — built before `M176c`/`M176d` on purpose: it needs no `refresh-tflw`, so it does not have to sit inside `D511`'s red window |

### M176f

<sub>cited from tflw-tests/scripts/verify-construct-acceptance.mjs, tflw-tests/scripts/verify-provenance.mjs, tflw-tests/tests/mixed/storefront.tflw · lifted from `PLAN_M176_SIBLING_GATE_REACH.md`</sub>

| stage | repo | state |
|---|---|---|
| `M176f` | tests | **built** `4ac634e` — both decisions taken on measurements |

### M178

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/measure-construct-evidence.mjs, tflw-tests/scripts/verify-grader-reachability.mjs · lifted from `PLAN_M178_RECORDS_AND_CHECKS.md`</sub>

**`M178` — a record no instrument reads, and a check nothing runs**

| stage | repo | state |
|---|---|---|
| `M178a` | tests | **merged 2026-09-07 as `#84`, `3b44f9d`**, 7/7 — five rows closed, four filed, two amended |
| — | tflw | **merged as `#182`, `6066db1`** — pins the sibling at `M178a` and publishes its anchors, `D511`, first |
| — | tflw | **merged as `#183`, `c0b946f`** — re-pins the *same* branch a second time, because `M178-04`'s repair cited `D669` after the first pin was taken |
| — | tflw | **`#184`** re-pins at `main` — the squash that merged `#84` deleted the branch `#183`'s pin named, and `verify:sibling-pin` went red for it, naming `M172-01` |

### M178a

<sub>cited from CONTRIBUTING.md, tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml +5 more · lifted from `PLAN_M178_RECORDS_AND_CHECKS.md`</sub>

**`M178a` — the sweep**

**`M176-07`.** `M176c` raised `RATCHET_CEILING` `0` → `15` and five statements of the old value did
not move: `CONSTRUCTS.md`, `lib/constructs.mjs`'s docblock, and three in
`measure-construct-evidence.mjs` — one of them **printed to a user**, reproduced on the box before
repair. Every gate was green throughout, because the gate reads the constant and nothing reads the
sentence. The sharpest of the five is the docblock saying the raise is *"exactly the edit this pin
exists to make loud"*.

### M179

<sub>cited from CONTRIBUTING.md, tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M179_SIBLING_PIN_DURABILITY.md`</sub>

**`M179` — a pin that outlives the merge that used to kill it**

| stage | repo | state |
|---|---|---|
| `M179a` | tflw | **merged 2026-09-07 as `#185`, `157d2c4`**, 27/27 — `--pr <N>`, the shape clause |
| `M179b` | tflw | **merged in `#185`** — a CI home, the wrong premise corrected in three files, `--require-network`, and the probe defect CI found |
| `M179c` | tests | **merged 2026-09-07 as `#85`, `c95cad9`**, 7/7 — the landed-clause, 8 controls, 2 against live API data |

### M179a

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/verify-sibling-pin-landed.mjs · lifted from `PLAN_M179_SIBLING_PIN_DURABILITY.md`</sub>

**`M179a` — tflw. The pin's shape.** `refresh-sibling-citations.mjs` learns `--pr <N>` and writes
`ref: refs/pull/N/head`; `verify-sibling-pin.mjs` keeps all three network clauses unchanged (they
pass against a pull ref, measured) and gains a `ref`-shape clause so a branch-name pin is refused
rather than silently accepted. `D709`/`D710`/`D899` amended in place; `CONTRIBUTING.md` gains
`D919`.

### M179b

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M179_SIBLING_PIN_DURABILITY.md`</sub>

**`M179b` — tflw. A CI home.** `verify:sibling-pin` runs in tflw's CI with
`GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}`. Its `D683` tier message stays: where `gh` cannot answer it
still prints what it did not check. The docblock's credential claim is corrected. This does not close
the window and is not claimed to — it makes the next tflw PR trip over a dead pin instead of a human
remembering, which is what would have caught all four of this arc's incidents.

### M179c

<sub>cited from tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/verify-contributing.mjs, tflw-tests/scripts/verify-sibling-pin-landed.mjs · lifted from `PLAN_M179_SIBLING_PIN_DURABILITY.md`</sub>

**`M179c` — tests. The landed-clause.** `scripts/verify-sibling-pin-landed.mjs`, a step in
`acceptance-check` gated to `github.event_name == 'push'`, implementing `D918`. Controls it must
ship with, per `M172e` — a gate green on the day it lands says so and proves it can refuse:

- a pin naming a merged PR passes;
- a pin naming a **closed, unmerged** PR fails;
- a pin naming a *different*, still-open PR passes;
- a pin naming *the PR that just merged*, found unmerged, fails;
- and the `state`-vs-`merged` trap has a control of its own, because a fixture whose `state` is
  `closed` and whose `merged` is `true` is the exact input that would have shipped the plausible
  failure.

### M180

<sub>cited from tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M180_NULL_RESULT_FLOOR.md`</sub>

**`M180` — a null result whose floor turned out to be arithmetic, not noise**

| stage | repo | state |
|---|---|---|
| `M180a` | tests | **merged 2026-09-07 as `#86`, `d08e61f`**, 7/7 — the derived tolerance, the named effect, and the control that refuses `/ramp` |
| `M180b` | tflw | **merged 2026-09-07 as `#187`, `69793f4`**, 27/27 — `D923`–`D928` published, the pin taken once and last (`D919`) at `refs/pull/86/head`, and `M180-02`'s four stale prescriptions repaired |

### M181

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/CONSTRUCTS.md +11 more · lifted from `PLAN_M181_RUN_SCOPED_UNIQUE.md`</sub>

**`M181` — `unique` is run-scoped, and the constraint it feeds is not**

- **`M181a`, tflw** — the run namespace, all five renderers, SPEC §7.2/§7.3.1/§7.4, the generator
  manifest, the docs site, and the changelog. Suite green on the build box, **3972 tests, 0 fail**
  (from 3970).
- **`M181b`, the sibling** — `C81`/`C82`/`C83`/`C84`/`C113` re-derived per `D933`, the plant's
  known-answer table re-measured, and `CONSTRUCTS.md`'s five rows and its narrative rewritten. All
  five rows green at full recall and precision, with **two controls run against mutated builds**:
  freezing the namespace reddens exactly the five cross-run clauses and nothing else, and giving one
  construct a namespace of its own reddens exactly the two sharing clauses. The sibling's whole
  suite is **`PASS 323/323`** on a clean stack against the new tflw, so `D511`'s red window is shut.

### M181a

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/regression.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs +1 more · lifted from `PLAN_M181_RUN_SCOPED_UNIQUE.md`</sub>

**`M181a` — tflw.** The run namespace in `seed.ts`/`eval.ts`, the five renderers per `D930`, SPEC
§7.2 and §7.5 per `D931`/`D932`, and `packages/lang/src/spec-data.ts`'s three `notes` columns, which
`gen-spec-tables.test.ts` holds the SPEC tables to. tflw's own generator tests assert *distinctness*,
not literal values (`generators.test.ts:128`, `retry.test.ts:114`), so they should pass unchanged —
which is itself a prediction, below.

### M181b

<sub>cited from tflw-tests/tests/.constructs/generator-known-answers.tflw · lifted from `PLAN_M181_RUN_SCOPED_UNIQUE.md`</sub>

**`M181b` — the sibling's grader.** `C81`/`C82`/`C84`/`C113` re-derived per `D933`, and
`generator-known-answers.tflw`'s illustrative counter table rewritten to the new measurement. The
`.tflw` assertions are shape-agnostic already (`matches "^W3-Widget"`, three-distinct); the grader is
where the arithmetic lives and where the work is.

### M181c

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/regression.mjs, tflw-tests/scripts/verify-second-run.mjs · lifted from `PLAN_M181_RUN_SCOPED_UNIQUE.md`</sub>

**`M181c` — the guard `D822` refused.** One sweep phase that runs a small file **twice on one stack**
and requires the second run green. Cheap by construction: it needs no extra restart, because not
restarting is the condition.

### M181e

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/tests/mixed/storefront.tflw · lifted from `PLAN_M181_RUN_SCOPED_UNIQUE.md`</sub>

**`M181e` — verification.** Three consecutive whole-suite runs on one stack, no `cli.mjs stop`, all
green. That is `M162`'s clause 1′ read back verbatim, and it is the only acceptance that means
anything.

### M182

<sub>cited from CHANGELOG.md, tflw-tests/CONTRIBUTING.md · lifted from `PLAN_M182_WAIT_UNTIL_HONESTY.md`</sub>

**`M182` — a wait that gives up early and blames the matcher, and a count that was never this run's**

Closes `M181-01` (S3). Does **not** close `M181-02` (S3), which was filed out of this row on
2026-09-07 at the user's instruction and is deliberately left open — see §9.

### M182a

<sub>cited from SPEC.md · lifted from `PLAN_M182_WAIT_UNTIL_HONESTY.md`</sub>

**`M182a` — tflw: the catch and the line**

`packages/runtime/src/interpreter.ts` only.

### M182b

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/apiV2/src/admin-users/admin-users.controller.ts, tflw-tests/tests/api/admin/tickets.tflw · lifted from `PLAN_M182_WAIT_UNTIL_HONESTY.md`</sub>

**`M182b` — the sibling: the route**

`PATCH /admin/users/:id/role`, in `apiV2/src/admin-users/` (controller + service + module + DTO,
registered in `app.module.ts`), `@Roles(UserRole.ADMIN)` + `AnyAuthGuard` + `RolesGuard`, no
migration. The three statuses are three different layers and the tests say so: `403` is `RolesGuard`
before the handler, `404` is the repository lookup, `422` is the global `ValidationPipe`'s
`IsEnum` — this module raises none of them itself except the `404`. Coverage is `.tflw`, not jest,
because `apiV2` has no unit tests **by decision** (`D538`/`M141`: unit tests would pin a target
whose whole job is to keep being reshaped).

### M182c

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/tests/api/admin/tickets.tflw · lifted from `PLAN_M182_WAIT_UNTIL_HONESTY.md`</sub>

**`M182c` — the sibling: the test**

The collection test registers a user with a `unique` email, reads its id from `/auth/profile`,
promotes it, and assigns to that. Header paragraph amended per `D940` — the old sentence is quoted
inside the new one rather than replaced. Dave stays seeded and stays in the file's other two tests.
Three authz tests for the new route live in the same file, and the comment above them says why:
nothing else calls it, and a reader following `@ticketing` from `README.md` should find the verb the
collection test depends on.

### M183

<sub>cited from tflw-tests/scripts/verify-notation-parity.mjs · lifted from `PLAN_M183_UNHELD_RECORDS.md`</sub>

**`M183` — a record that costs a pull request, a rule stated twice and compared never, and a claim whose evidence is fetched and unread**

**Status:** **`M183a`, `M183b` and `M183c` BUILT, MEASURED and MERGED 2026-09-09** (tflw `2f68fa2`
+ `9b7eeef` + `39b0d8a`, sibling `901bd3e`). **`M183d` was never blocked and is now BUILT — as
`M184d`, on the box** (`D957`): `D946`'s "unrunnable" was a fact about the Mac, and the gate runs on
the box today (`M184` §1.1). Its scope in §6 below stands as written; what changed is where it ran
and that `/spike` turned out to be unusable as its control. `M180-01` is closed. Read
`PLAN_M184_REFRESH_IS_LOCAL.md` for the build, so this file does not become a second place the same
build state is recorded (`D489`).
Written after `M182` merged (tflw `6880679`, sibling `407d264`), against a ledger at **10 open**.

### M183c

<sub>cited from tflw-tests/scripts/verify-notation-parity.mjs, tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M183_UNHELD_RECORDS.md`</sub>

**`M183c` — the two grammars, compared at the layer nothing compares**

`D944`, `D948`-`D952`. **Both repositories.** Re-cut 2026-09-09 after §3.4: the scoping said *build
a parity gate*, and one was built on 2026-09-06. This widens it.

### M184

<sub>cited from tflw-tests/scripts/lib/bundle-identity.mjs, tflw-tests/scripts/lib/tflw-bin.mjs, tflw-tests/scripts/lib/tflw-provenance.mjs +2 more · lifted from `PLAN_M184_REFRESH_IS_LOCAL.md`</sub>

**`M184` — the refresh is a local act, the artifact is rsynced, and the banner names the mode rather than the thing**

Opened by the user's proposal, in their words: *"refresh should be native to both machines … when
refreshed/latest tflw is required on mac side it should be generated/refreshed by
`npm run refresh-tflw` … the same for the box."* The proposal is right. What the measurement adds
is that the arrangement is **already half-doing this, informally, and the halves disagree today**.

### M184a

<sub>cited from tflw-tests/scripts/lib/tflw-bin.mjs · lifted from `PLAN_M184_REFRESH_IS_LOCAL.md`</sub>

**`M184a` — stop the sync from severing the record (`D953`, `D954`)**

- ✅ `vendor/` into `exec.mjs`'s `NEVER_PUSH`, with the reason in the docblock beside its neighbours.
- ✅ `refresh-tflw` run on the **box**, natively, so it holds a build it packed itself.
- ⚠️ **Not** run on the Mac, and that is a deferred decision rather than an omission — see below.

### M184b

<sub>cited from tflw-tests/scripts/lib/tflw-bin.mjs, tflw-tests/scripts/verify-notation-parity.mjs, tflw-tests/scripts/verify-provenance.mjs +1 more · lifted from `PLAN_M184_REFRESH_IS_LOCAL.md`</sub>

**`M184b` — the check that outlives the refresh (`D956`)**

- ✅ `vendorProvenance()` in `scripts/lib/tflw-bin.mjs`: gunzip `vendor/*.tgz`, read
  `package/dist/cli.cjs` out of it, compare sha256 against the resolved entry. **8.6 ms on the box**,
  measured before designing around a cost that turned out not to exist — and no new state file,
  which is the version of this that could itself go stale.
- ✅ Three states on `D737`'s precedent, `unknowable` printed rather than assumed (`M131-03`), with
  **five distinct ways** to reach it. Only `mismatch` is fatal: `released` *means* the vendored
  tarball, so an install that is not from it leaves the question unanswerable.
- ✅ The announce line names the artifact: `… <- default (the vendored tarball) — installed from
  vendor/tflw-0.1.0.tgz (04fe2248), contents verified`.

### M184c

<sub>cited from tflw-tests/.gitignore, tflw-tests/scripts/lib/tflw-bin.mjs, tflw-tests/scripts/lib/tflw-provenance.mjs +2 more · lifted from `PLAN_M184_REFRESH_IS_LOCAL.md`</sub>

**`M184c` — the ref a build was packed from (`D955`, `D737`)**

Only after `M184a`/`M184b`, because a marker on an artifact that gets overwritten is decoration.

### M184d

<sub>cited from tflw-tests/scripts/verify-construct-acceptance.mjs · lifted from `PLAN_M184_REFRESH_IS_LOCAL.md`</sub>

**`M184d` — `M183d`, on the box (`D957`)**

`M183d` as scoped in `PLAN_M183` §6, run where it works. Not a new stage, a relocation, recorded
here so the correction in §1.1 has somewhere to land.

### M185a

<sub>cited from tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M185_SAYS_WHAT_IT_SAW.md`</sub>

**`M185a` — the announcement stops claiming an event it cannot see (`M184-02`)**

**One thing the build sharpened over the plan.** The plan said the caller would pass "the tree's
state"; what it passes is narrower and better. Whether the tree is dirty *somewhere* says nothing
about the index — an uncommitted `packages/` file does not make `DECISIONS.md` a guess. The witness
asks whether **the file that answered** is committed, which is the narrowest fact that can support
or refute *landed*, and it is also exactly the condition `M184-02` walked into.

### M185b

<sub>cited from tflw-tests/scripts/lib/tflw-provenance.mjs, tflw-tests/scripts/refresh-tflw.mjs, tflw-tests/scripts/verify-provenance.mjs · lifted from `PLAN_M185_SAYS_WHAT_IT_SAW.md`</sub>

**`M185b` — provenance reads the records `M184c` wrote (`M184-03`)**

```
! tflw 0.1.0 carries no commit (D737), and the two records beside it DISAGREE:
  packed from main@39b0d8a, tree synced here is main@1ff0381 (dirty).
```

and `verify:construct-acceptance` graded 103 plants underneath it, which is `GRADEABLE` working as
decided. Four mutants, all caught: the `mismatched` branch disabled (3 controls), `sameCommit` made
exact (1), `mismatched` removed from `GRADEABLE` (1), and — the one that matters — agreement
promoted to `current` (3).

### M185c

<sub>cited from tflw-tests/scripts/verify-notation-parity.mjs · lifted from `PLAN_M185_SAYS_WHAT_IT_SAW.md`</sub>

**`M185c` — the two corpus rules are compared, not trusted (`M183-02`)**

The repair then deleted tflw's rule, for the sibling's reason re-measured against **this** side's
grammar rather than inherited: `CITATION` and `RANGE` over the 5 tracked lockfiles, 855,936 bytes,
**0 identifiers**, so the pin does not move. Control: restoring the rule to tflw reddens the gate
naming the rule and the side — a mutation made on the far tree, which is the only side where it
proves anything.

### M186c

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M186_THE_INDEX_ANSWERS_FOR_CODE.md`</sub>

| stage | repo | what |
|---|---|---|
| `M186c` | tflw | **`own-identifiers.json` for tflw**, `M169d4`'s precedent applied to the repository that owns the notation: every identifier the records anchor, names only, generated and gated, so a checkout can answer *is `D911` real* without publishing a word of the block. |

### M187

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/tests/api/admin/tickets.tflw +2 more · lifted from `PLAN_M187_A_WAIT_OUTLIVES_ITS_CREDENTIAL.md`</sub>

**`M187` — a wait outlives its credential the way a step already does**

One row. `M181-02` says a `wait until api` cannot outlive the bearer token it was handed and the
language has no way to say otherwise. Half of that is true and half of it was never true, and the
row could not tell which half it was measuring because the dogfood file it was measured on uses
the kind of credential the language does not renew.

### M187c

<sub>cited from tflw-tests/tests/api/admin/tickets.tflw, tflw-tests/tests/api/orders/return-requests.tflw · lifted from `PLAN_M187_A_WAIT_OUTLIVES_ITS_CREDENTIAL.md`</sub>

| stage | repo | what |
|---|---|---|
| `M187c` | tflw-tests | **The wait meets a real expiry.** After tflw's half merges and `npm run refresh-tflw` re-vendors from `main`: a new test in `tests/api/identity/token-expiry.tflw` — the file whose subject is the 5 s TTL — running `as admin`, sleeping past the TTL with the helper the file already uses, then a `wait until api` with no header line whose first poll therefore answers `401`. Acceptance is the report: the wait passes, and its timeline carries one *re-established session "admin"* step. Then measure `tickets.tflw`'s inline-login paragraph against what it says, and amend it in place if the reason it gives is `P#99a`'s job. |

### M188b

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/discover-mutation-kills.mjs +3 more · lifted from `PLAN_M188_THREE_ROWS_THREE_KINDS_OF_EVIDENCE.md`</sub>

| stage | repo | what |
|---|---|---|
| `M188b` | tflw-tests | **`kill-detail.json` gains a producer.** Inside `discover-mutation-kills.mjs`, from the grader's per-plant table `runRoster` already parses: for each killed mutation, write its relations `{kind, skipped?}` with a provenance stamp per mutation (`producedBy: "discover-mutation-kills.mjs"`, the tflw sha, the run's `startedAt`). `read-mutation-matrix.mjs` reports `produced / hand-authored` counts beside its existing verdict. The existing entries stay hand-authored; the script header and the row say why the transcripts are not evidence. Unit test: the producer over a transcript's table reproduces that mutation's current entry (§4.2). |

### M188c

<sub>cited from tflw-tests/tflw-acceptance/evidence/M154h-01/README.md, tflw-tests/tests/mixed/storefront.tflw · lifted from `PLAN_M188_THREE_ROWS_THREE_KINDS_OF_EVIDENCE.md`</sub>

| stage | repo | what |
|---|---|---|
| `M188c` | tflw-tests | **`M154h-01` closed on its own evidence.** `tflw-acceptance/evidence/M154h-01/` — `failure.png`, `network.txt` (the three review calls, method/status/time), `step.json` (the failing test record, base64 stripped) — and a README stating the bar for the directory: evidence that cannot be regenerated. `storefront.tflw`'s header paragraph rewritten from "did not reproduce, stays open" to the diagnosis. One precondition assertion before the second attempt: the comment field is empty (the reset has rendered), so the ordering the test now rests on is asserted, not implied. |

### M189

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs +9 more · lifted from `PLAN_M189_REACHED_BUT_NOT_ASSERTED.md`</sub>

**`M189` — reached but not asserted**

The dogfood proves tflw *parses and runs* everything it ships — 184 of 199 constructs rostered,
102 of 104 apiV2 routes hit, every page of both frontends opened — and proves tflw *computes the
right answer* for seven constructs by evidence. `M164b`'s census (2026-09-01) is the measurement:
25 of 276 registry mutations killed anything, the 294 kill relations are 267 **refusals** (the
mutated build refused the fixture, so the plant asserted nothing) against 19 assertions, and of
the 123 runtime candidates — the ones that keep a fixture parseable and change what it returns —
**99 survived the whole roster**. Every one of those 99 is killed by tflw's own unit tests
(`mutate.mjs` exits 1 on a survivor), so each is a precise sentence: *tflw's suite can tell this
line from its opposite, and the dogfood cannot.*

### M189a

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml +12 more · lifted from `PLAN_M189_REACHED_BUT_NOT_ASSERTED.md`</sub>

**`M189a` — reach (sibling)**

1. `scripts/measure-mutation-reach.mjs`: run the acceptance roster once against **unmutated**
   tflw under `c8` (the bundle, with source maps back to `packages/*/src`), then for every
   `kill-matrix.jsonl` row with `state: survived` and a runtime file, locate the mutation's
   `find` string in the source and ask whether any of its lines executed. Output
   `tflw-acceptance/mutation/reach.json`: per mutation `{reached: true|false, lines: [..],
   plants: [..]}` under a `$produced` stamp (`D968`'s shape). Two controls in the script's
   self-test and in the artefact: one mutation the census killed by assertion (its lines must
   read reached) and one whose path no fixture can enter (must read unreached).
2. `read-mutation-matrix.mjs` gains a bin line: `N reached / M unreached of the 99 surviving
   runtime mutants` and lists the reached ones.
3. The reading: every reached survivor gets a verdict in a hand table,
   `tflw-acceptance/mutation/reach-verdicts.json` — `not-asserted` (a plant runs through it and
   its known answer does not depend on the result) or `out-of-reach-by-design` (visible only in
   the report, the LSP, an exit code, or a path the roster cannot enter). A gate,
   `verify:reach-verdicts`, asserts the hand table and the measured reached set name exactly the
   same mutations, `mutation-covers.mjs`'s arrangement.
4. Rows filed per construct family from the `not-asserted` bin, open, for the drawdown milestone.
5. Wiring: self-test, CI step in `acceptance-check`, `verify-contributing.mjs` classification,
   `CONTRIBUTING.md` bullet, `CONSTRUCTS.md` paragraph on what reach means and does not.

### M189b

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/mutation-covers.mjs, tflw-tests/scripts/verify-construct-acceptance.mjs +1 more · lifted from `PLAN_M189_REACHED_BUT_NOT_ASSERTED.md`</sub>

**`M189b` — the registry (tflw)**

1. One runtime mutation each for `run … iterations` and `teardown`, and for any other never-red
   construct `M189a`'s reading shows has no candidate. Each perturbs the *result* — the iteration
   count off by one, the teardown step skipped on a passing test — never the parse.
2. Each entry needs a tflw unit test that kills it. Where none exists, that is a tflw test gap
   found on the way: the test is written in the same commit and the fact recorded here (§6).
3. `verify:mutations` on the box for the affected milestone tag; `EXPECTED` in
   `verify-test-counts.mjs` bumped for the new tests; the full `npm test` on the box before push
   (`M188`'s §6 item 1).

### M189c

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/scripts/lib/constructs.mjs, tflw-tests/scripts/lib/mutation-covers.mjs +6 more · lifted from `PLAN_M189_REACHED_BUT_NOT_ASSERTED.md`</sub>

**`M189c` — the eleven (sibling)**

1. The 8 never-red plants: each gets the assertion its known answer was missing, or a fixture
   that reaches the branch, and is verified by **one hand mutation on the box that reddens it** —
   the mutation named and the red line quoted in `CONSTRUCTS.md`'s row, as `M188c` did for
   `M154h-01`.
2. The 3 fixture-less subjects get a fixture and a row each; the ratchet goes 15 → 12 and its
   ceiling with it.
3. `M189-01` closed; `M164-02` and `M176-05` re-stamped, still deferred, naming `M190` as the
   decider.

### M190

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/discover-mutation-kills.mjs +7 more · lifted from `PLAN_M190_THE_RE_CENSUS.md`</sub>

**`M190` — the re-census, and the decider**

`M189` built three things on top of a number it did not re-measure: `M164b`'s census of
2026-09-01, in which 271 registry mutations against 102 plants produced **one** covering kill.
Since then the registry gained nine runtime mutations written for the never-red plants
(`M189b`, `D977`), eleven plants gained a hand kill each (`M189c`, `D976`), and 41 reached
survivors were given a verdict by hand (`M189a`, `D974`). None of that has been run through the
one instrument that grades the dogfood rather than describing it. This milestone runs it.

### M190b

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml, tflw-tests/scripts/lib/box-contention.mjs +4 more · lifted from `PLAN_M190B_CONTENDED_KILLS.md`</sub>

**`M190b` — a kill under contention is not a kill**

`M190` recorded one false `assertion` kill and one baseline drift, both while another session's
ComfyUI swap-thrashed beside the sweep, and caught both by luck of placement: the false kill landed
under a mutation the plant never reaches (so the reach control refused), and the drift landed in a
baseline roster (so the window's re-roster saw it). A red that lands mid-window under a mutation the
plant *does* reach is caught by nothing and stands as `covers`-eligible evidence. This milestone
makes the census tell a kill from a contended run by measurement, and makes it refuse to start or
continue beside a tenant that is rendering. It also closes the driver trap the overnight launch
found.

### M191

<sub>cited from CONTRIBUTING.md, SPEC.md, tflw-tests/CONTRIBUTING.md +3 more · lifted from `PLAN_M191_TFLW_FMT.md`</sub>

**`M191` — `tflw fmt`: the formatter, and the file as the only truth**

`M192` (the UI) rests on a file being the only truth, and a file two tools write needs one
layout or every write is a diff. tflw has no formatter: the lexer consumes indentation and
comments without a token, the AST carries spans and no trivia, and nothing in the CLI, the LSP or
the extension lays a file out. This milestone adds the formatter as a pure function over the
lexer's tokens, three surfaces for it, and reformats both corpora so its check is green from the
day it lands. The printer — source from an AST — is deferred to `M192` slice 2, grown one node
kind at a time against a real insertion (`D994`).

### M192

<sub>cited from CONTRIBUTING.md, SPEC.md, tflw-tests/scripts/regression.mjs +1 more · lifted from `PLAN_M192_TFLW_UI.md`</sub>

**`M192` — `tflw ui`: the page for a `.tflw` project**

tflw is a text DSL with one pipeline behind four kinds of test — API, WebUI, workload, security —
and every tool it ships speaks text: the CLI, the LSP server, the VS Code extension, the HTML
report, JUnit, SARIF, the NDJSON event stream. What it has no answer to is the person who reaches
for Postman to see a request, for JMeter to watch a load run, for Playwright's UI mode to watch a
browser test, and for Burp to triage findings. This arc is that answer, scoped by grilling on
2026-09-13/14 (eight questions, every one answered with the recommendation), and it is shaped by
one rule the grilling settled first: **the `.tflw` file is the only truth, and the page is a
projection of it** — never a second format.

### M192b

<sub>cited from CHANGELOG.md, tflw-tests/scripts/verify-ui.mjs · lifted from `PLAN_M195_REGRESSION_GAP.md`</sub>

**`M192b` — the three U7 rows, fixed in tflw (S0)**

The stream written one line at a time (D1014), a hook's pair carrying `hook` (D1013), a run owning
`report/` whole (D1015): `M192-01`, `M192-02`, `M192-03` closed, with their gates, SPEC §13, the
two docs passages and a changelog section. Built 2026-09-15 as this plan's first stage, before the
phases that grade the three.

### M194

<sub>cited from CONTRIBUTING.md, tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/lib/reach-verdicts.mjs · lifted from `PLAN_M194_BOX_SWEEP.md`</sub>

**`M194` — the mutation sweep leaves the runners**

The mutation registry runs on the build box before a milestone closes, eight trees at once, and
its result is recorded in the milestone's plan (`npm run sweep`). CI's 33-shard matrix, the
per-package cost model that packed it and the re-shard trigger that watched it are deleted, and
the registry is frozen at 371 — a new entry only when a plan's green condition needs to prove a
gate can go red. Decided on the ledger's evidence: across 299 rows, no mutation registered in an
earlier milestone ever survived a later full sweep, so a mutation's value is spent at authoring and
a per-push sweep of the whole registry bought nothing the ledger could show.

### M195

<sub>cited from CHANGELOG.md, CONTRIBUTING.md, SPEC.md +7 more · lifted from `PLAN_M195_REGRESSION_GAP.md`</sub>

**`M195` — the parts of tflw no phase drives**

The sibling's regression sweep becomes tflw's pre-merge dogfood by rule, and gains the
phases for the parts nothing drove: `tflw ui`, an LSP session over a real corpus, `init`,
`refactor apply` against a copy, `docs`/`spec` — and graders for the three defects U7 found by
hand. Those three are fixed first (`M192b`), so the phases are green from the day they exist.

### M196

<sub>cited from CHANGELOG.md, CONTRIBUTING.md, SPEC.md +4 more · lifted from `PLAN_M196_REUSE_FRAME.md`</sub>

**`M196` — a reuse window is a frame**

`tflw check` offers reuse hints that `tflw refactor apply` refuses with the checker's own `TF039`
(`M195-01`: twelve of twenty over the sibling's suite). The cause is not the refusal — an action
body is its own response frame at run time, so an extracted action that opens on `expect status`
has no response to read and would fail when called, not only when checked. The cause is that
`detectReuse` windows step sequences without asking whether the window is a frame. This
milestone makes the window pass the checker's own frame walk before it is offered, and the
sibling's `refactor-check` stops applying *one* hint and applies every hint to a fixpoint,
running the extracted actions against the stack.

### M197

<sub>cited from CHANGELOG.md, CONTRIBUTING.md, SPEC.md +23 more · lifted from `PLAN_M197_PARALLEL_SWEEP.md`</sub>

**`M197` — the sweep runs its four groups at once**

The sibling's regression sweep is tflw's one standing sweep (`M195`, D1011) and a close-out costs
42 minutes on the box — of which about 28 are the stack's fresh restart before every phase
and about 14 are tests. CI already runs the four phase groups on four runners in 16
minutes; the box runs them serially because the stack binds one set of host ports and the
suite's config names them as literals. This milestone gives a config URL a non-secret
environment override with the literal as its default (`api env TFLW_API_BASE default "…"`), gives
the compose stack the same variables, and runs the four groups as four workers, each with its own
stack and its own copy of the tree. Expected: 42 → about 14 minutes per close-out.

### M198

<sub>cited from tflw-tests/CONSTRUCTS.md, tflw-tests/CONTRIBUTING.md, tflw-tests/scripts/lib/constructs.mjs +19 more · lifted from `PLAN_M198_THE_DRAWDOWN.md`</sub>

**`M198` — the drawdown: thirty-four mutations the dogfood runs through and never grades**

`M189a` measured which surviving registry mutations the acceptance roster *reaches*, and gave
each reached survivor a verdict by hand: 34 are `not-asserted` — a plant executes the mutated
line and its known answer does not depend on what the line did. They are the last open rows in
the ledger (`M189-02`–`M189-07`, all S4), and they are exactly the work the user chose over the
mutation sweep after `M194`: better functional tests, not more mutants. This milestone writes the
plants. Its rule is `M189c`'s (`D976`): a plant enters the roster only with its own kill — the
registry mutation it was written for, applied on the box, the vendored build refreshed, the plant
run alone, red, the red line quoted in `CONSTRUCTS.md`. **There is no census.** The plan's first
draft graded the drawdown by re-running the mutation sweep over the 34 ids, and the user asked
the right question — *is this even required? this is the mutation testing we discussed* — and it
is not: the sweep was retired on 2026-09-15 (`M194`/`M195`) in favour of exactly this kind of
test, and the hand kill proves per plant what the census would prove per roster, in two minutes
and one browser instead of an hour and hundreds. The verdict table records the hand kill.

### M199

<sub>cited from CHANGELOG.md · lifted from `PLAN_M199_IDENTIFIER_ARITY.md`</sub>

**`M199` — the identifier arity: the bound nobody chose, and the gate that could not see it**

`M198-01` records that every identifier pattern in the decision apparatus spells its number
`\d{1,3}`, so the day the project passed `D999` its records, its citation grammar and both
repositories' provenance gates went blind together — and stayed green, because the blindness is
**symmetric**: with no four-digit id published, none is ever demanded either, so `conformance()`
sees a corpus in which those decisions do not exist. `DECISIONS.md` cites `D1011` inside its own
`M197` entry and that citation resolves to nothing, while `verify:decisions` reports every cited
identifier resolving. This is `M166`'s family in the one instrument whose whole job is proving
pointers resolve.

### M200

<sub>cited from CHANGELOG.md, tflw-tests/scripts/verify-check-diagnostics.mjs · lifted from `PLAN_M200_UI_AUTHORING.md`</sub>

**`M200` — the page learns to write: four modes over one language**

`M192` slice 1 shipped a page that *reads* — a project, its runs, four views chosen by what the
artefact holds. This arc is the other half: the page writes `.tflw` files. It replaces
`PLAN_M192_TFLW_UI.md` §7's slice list (slices 2–5, "API authoring / WebUI live browser /
workload test plan / security triage"), which named four rounds by *kind of test* — a framing
the grilling found wrong, for a reason recorded as `D1043` below.

### M201

<sub>cited from CHANGELOG.md · lifted from `PLAN_M201_PRINTER_CORPUS.md`</sub>

**`M201` — the printer's own corpus**

**Status:** SCOPED 2026-09-16, off `M200-05`'s open half. Slices `S1`–`S5` in `§4`.

### M203

<sub>cited from CHANGELOG.md, tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml +4 more · lifted from `PLAN_M203_DOORS_MEET_A_PROJECT.md`</sub>

**`M203` — the doors meet a project**

`M202` §7 measured why the LOAD and SCANS doors had never shown a test: not the page, not the
corpus, but that **nine of ten openable projects had never been opened**. This round acts on that,
in four steps agreed with the user, one of which had to be reordered for a reason `§2` records.

### M205

<sub>cited from CHANGELOG.md, tflw-tests/tests/.tflw-ui/tabs.tflw · lifted from `PLAN_M205_API_DOOR_READABLE.md`</sub>

**`M205` — the API door learns to be read: five tabs over one file**

`M192` slice 1 made the page *read* a project; `M200` made it *write* one. Neither asked whether
the result is legible. This round is that question, opened by the user with a screenshot of the API
door and the observation that it should take its clarity cues from Bruno and Postman — **taking
inspiration, not copying** — with tabs that say *what is being done*.

### M206

<sub>cited inside a range only · lifted from `PLAN_M206_STRIP_PROPAGATES.md`</sub>

**`M206` — the strip meets the other three doors, and the rule stops being provisional**

`M205` put a five-tab strip over one file on the **API** door and adopted its rule *provisionally*,
with the reason written into `doors.ts`: *"a rule carrying exceptions from the start is a
description."* This round puts BROWSER, LOAD and SCANS to that rule, builds **BROWSER**, and
either retires the word *provisional* or amends the rule on complete evidence.

### M207

<sub>cited inside a range only · lifted from `PLAN_M207_STRIP_EVERY_DOOR.md`</sub>

**`M207` — the strip reaches the last two doors, and Auth stops presuming a session**

`M205` built the strip for API and adopted its rule provisionally. `M206` put the rule to all four
doors, found it stood unamended, and built BROWSER. This round finishes the propagation: LOAD and
SCANS adopt the strip, and the Auth block `S4` shipped one day earlier is reframed before two more
doors inherit its presumption — including moving its justification paragraph to the door that owns
it (`S5`).

### M208

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/lib/constructs.mjs · lifted from `PLAN_M208_SECURITY_TRIAGE.md`</sub>

**`M208` — security triage gets a home, and the baseline becomes a project fact**

`M205` named **security triage write-back** as the case most likely to break the strip's rule.
`M206` `Q6` confirmed the break is real and repaired it *in the language rather than in the rule*,
then deferred the work. `M207` built the strips and deferred it again, deliberately, because this
is a language change and a new write path rather than a UI round.

### M209

<sub>cited from CHANGELOG.md · lifted from `PLAN_M209_THE_EXPLORER.md`</sub>

**`M209` — the explorer: the sidebar becomes a file tree, and drops to one job**

**Status: BUILT 2026-09-18. All five slices (§6), five commits on tflw `m209-the-explorer`.**
**Scoped the same day by grilling.** Eight questions put, eight answered
(`D1061`-`D1068`), plus two builder's calls and one process decision. Every number in §1 was
measured from the live page at 1440x900 on the day of scoping, not carried over.

### M210

<sub>cited from CHANGELOG.md · lifted from `PLAN_M210_COMPOSE_READS.md`</sub>

**`M210` — Compose reads: the authoring pane becomes the file it writes to**

**Status: `S1`–`S6` BUILT 2026-09-18** on `m210-compose-reads` (cut from `m209-the-explorer`, which is
still unpushed). §7's close-out is what remains. Scoped the same day by grilling, from two screenshots of the
served page. Successor to `M209`.

### M211

<sub>cited from CHANGELOG.md, tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml +6 more · lifted from `PLAN_M211_LEDGER_DRAWDOWN.md`</sub>

**`M211` — the ledger drawdown: six open rows, and what each one turns out to be**

`M209` and `M210` merged on 2026-09-19 and the ledger stood at **534 rows — 6 open (S2 0 · S3 4 ·
S4 2), 502 closed, 17 deferred, 9 withdrawn**. This round is not a feature: it is the six, taken one
at a time, each re-measured before it is touched — because five of the six carry a stamp the
verifier already flags as possibly stale, and a row is a claim about a tree that has moved.

### M212

<sub>cited from CHANGELOG.md, tflw-tests/CONSTRUCTS.md · lifted from `PLAN_M212_COMPOSE_LEGIBLE.md`</sub>

**`M212` — the API Compose pane, made legible; creating from the page; and what a mutation costs**

Successor to `M210`, which made Compose *read* the file. This round makes it **readable**.

### M213

<sub>cited from CHANGELOG.md, tflw-tests/tflw-acceptance/load-door/README.md, tflw-tests/scripts/verify-ui.mjs · lifted from `PLAN_M213_TFLW_UI.md`</sub>

**M213 — the tflw UI: a theme, a base layer, and three doors that can compose**

**Scoped 2026-09-19 by grilling.** `S0` was the only slice specified to build depth; `S1`–`S6`
were specified to decision depth on purpose — see `D1105`.

### M214

<sub>cited from CHANGELOG.md · lifted from `PLAN_M214_API_COMPOSE.md`</sub>

**`M214` — the API door's Compose pane, rebuilt**

**Scoped 2026-09-19 by grilling, on the live page.** Every number in §1 was measured this
evening — the served page at 1440×900 on `examples/storefront`, or a census over all 97 `.tflw`
files in both repositories. Nothing here is inferred from the source.

### M215

<sub>cited from CONTRIBUTING.md · lifted from `PLAN_M215_BODY_AND_SEND.md`</sub>

**`M215` — the body, and what `send` means**

**Scoped 2026-09-20 from the user's own reading of the `M214` pane.** Four asks, measured before
any of them was answered. Three landed as asked; one was answered with a *no* and a reason, which
the user accepted.

### M216

<sub>cited inside a range only · lifted from `PLAN_M216_REMOVE_AND_PRESENT.md`</sub>

**`M216` — what the page can undo, and where it says things**

Scoped by grilling 2026-09-20 (nine questions), after the user opened `tflw ui` on a freshly
enriched `examples/storefront` and filed seven screenshots. Slice `A` was built during the
grilling; `B0`–`F` were built and closed out the same day — build state is each slice's own
heading, and `F` carries the close-out measurements.

### M217

<sub>cited inside a range only · lifted from `PLAN_M217_CREATE_GESTURES.md`</sub>

**M217 — the create gestures: a `+` where the thing is, and a pending buffer you can trust**

**Door:** API only, as every round since `M213`. Compose and the explorer; no other door is touched.

### M218

<sub>cited from CHANGELOG.md · lifted from `PLAN_M218_EXPLORER_MENUS.md`</sub>

**`M218` — the explorer grows a menu, and the page learns to move a file**

> Scoped 2026-09-20 by grilling, on the round after `M217`. Seven questions asked, seven answered.
> Successor to `PLAN_M217_CREATE_GESTURES.md`, which put `+` on the rows this round right-clicks.

### M219

<sub>cited from CHANGELOG.md · lifted from `PLAN_M219_BROWSER_DOOR.md`</sub>

**M219 — the BROWSER door**

### M220

<sub>cited from CHANGELOG.md · lifted from `PLAN_M220_PLAYBACK.md`</sub>

**`M220` — playback, and the recorder's own noise**

*Scoped 2026-09-20, on tflw `m212-compose-legible` at `fef9404`, by dogfooding `M219`'s recorder
against the live webV2 stack on this Mac. Every number below was measured on that stack the same
evening; nothing here is inferred from reading.*

### M221

<sub>cited inside a range only · lifted from `PLAN_M221_PLAYBACK_IN_PLACE.md`</sub>

**M221 — playback in place, and ▶ runs what you are looking at**

Status: **SCOPED 2026-09-21; all three slices BUILT the same day — build state is §9.**

### M222

<sub>cited from CHANGELOG.md · lifted from `PLAN_M222_NEW_TEST_BY_DOOR.md`</sub>

**M222 — the create dialog reads the door**

Status: **SCOPED 2026-09-21; §4 settled by measurement the same day; A/B/C BUILT.**

### M223

<sub>cited from tflw-tests/tflw-acceptance/load-door/README.md · lifted from `PLAN_M223_PANES_FIT.md`</sub>

**`M223` — the panes fit what they hold, and a divider says so**

Status: **SCOPED 2026-09-21 by grilling, on the live page; slices `A`–`E` ALL BUILT the same day, `F` the same evening, `G` the day after — build state is §6.**

### M224

<sub>cited from CHANGELOG.md, tflw-tests/tflw-acceptance/load-door/README.md, tflw-tests/.gitignore +4 more · lifted from `PLAN_M224_LOAD_DOOR.md`</sub>

**`M224` — the LOAD door stops being a form and starts being a door**

The user, after accepting `M223` `G` on the live page: *"lets move to LOAD door now — updating its
compose pane as per the standard we have generalised for API and BROWSER door."*

### M227

<sub>cited from tflw-tests/tflw-acceptance/load-door/playback-and-plan.tflw · lifted from `PLAN_M227_FOOTER_LEGIBILITY.md`</sub>

**`M227` — the footer earns its height, and speaks with one voice**

`M226` moved region 2 to the foot of the pane for a workload-bearing declaration and measured the
move as costing the editor nothing. It did not measure what the footer then *held*. This round is
the consequence: the plan panel is the tallest tenant region 2 can carry and it is the one tenant
that was never given a floor, so on every workload test in the corpus the picture a load tool
exists to show opens clipped to 20% of itself.

### M228

<sub>cited from CHANGELOG.md, tflw-tests/tflw-acceptance/scan-door/README.md, tflw-tests/.gitignore +6 more · lifted from `PLAN_M228_SCANS_DOOR.md`</sub>

**`M228` — the SCANS door stops being a form**

> **Status:** BUILT 2026-09-21, slices `A`–`E`. Three things in this document were contradicted
> by the build and are amended **in place**, each with the measurement that said so — §1.4,
> §1.5/gate 9, and `D1239`'s content.
> **Branch:** to be cut from `m212-compose-legible` (which carries `M223`–`M227`, five commits, unpushed).
> Slices `A`–`E`. Decisions `D1237`–`D1244`.

### M229

<sub>cited from CHANGELOG.md, tflw-tests/scripts/verify-ui.mjs · lifted from `PLAN_M229_UI_REVIEW.md`</sub>

**`M229` — what the six-pass review found, built**

**Source:** `REVIEW_UI_PASSES.md`, sixteen findings taken on the live page across four doors and
four projects. **Structure locked by:** `UI_STRUCTURE.md`. Both local-only.

### M230

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M230_M232_LEDGER_CLOSE.md`</sub>

**§2 — `M230`, two holes in the language**

**`M230` closes two ledger rows a reader meets without ever opening the page: `M228-01`, where
`expect page has no … a11y violations` raises against any page with a strict
`Content-Security-Policy`, and `M213-18`, where a response key that is not a bare identifier cannot
be asserted on at all.** BUILT 2026-09-22. Four decisions, `D1261`–`D1264`: axe-core is injected
through the browser's debugging protocol rather than added to the page as a script, and a body path
segment may be quoted — `body."content-type"`, `body."0"` — with `capture` and `{interpolation}`
taking the same spelling in the same round.

### M231

<sub>cited from CHANGELOG.md · lifted from `PLAN_M230_M232_LEDGER_CLOSE.md`</sub>

**§3 — `M231`, the recorder records what actually happened**

Four rows, one file (`packages/runtime/src/browser.ts`), one subject. The round's claim is a single
sentence: **a recording is either what the user did, or it is evidence of nothing** — and today it
drops a tab wholesale, invents a click, names one element two ways, and cannot tell its own banner
from a gesture the grammar refuses.

### M232

<sub>cited from CHANGELOG.md, CONTRIBUTING.md, tflw-tests/scripts/verify-ui.mjs · lifted from `PLAN_M230_M232_LEDGER_CLOSE.md`</sub>

**`M230`–`M232` — the ledger to zero, before the site describes the page**

- **`M230` BUILT and committed `bf31df1`** — `M228-01` and `M213-18` closed; ledger 12 → 10.
- **`M231` BUILT and committed `7a03d6d`** — `M219-01`, `M219-03`, `M219-04`, `M220-01` closed;
  ledger 10 → 6.
- **`M232` BUILT** — `M213-06`, `M213-07`, `M213-19`, `M215-01`, `M220-02`, `M222-02` closed and
  `M232-01` filed and closed in the round that found it; ledger **6 → 0**.

### M233

<sub>cited from CHANGELOG.md · lifted from `PLAN_M233_DOCS_SITE.md`</sub>

**`M233` — the site catches up with the page, and with twenty-six milestones**

**Decision numbering is no longer provisional.** `M232` closed at `D1276`, so this round's
decisions are **`D1277`–`D1277`** — nine, one more than the eight scoped, because §6's tagline fork
was taken rather than deferred.

### M234

<sub>cited from CHANGELOG.md, CONTRIBUTING.md, tflw-tests/CONSTRUCTS.md +2 more · lifted from `PLAN_M234_CORPUS_AND_SITE.md`</sub>

**`M234` — the corpus the docs photograph, and the site that shows it**

*Scoped 2026-09-22 by grilling. Stages `A`-`C` BUILT and merged 2026-09-22 (`tflw#228`, rebase,
3 commits) — the example corpus, the coverage gate that landed red, and the per-package floor.
Stages `D`-`H`, the docs site itself, are not built.*

### M235

<sub>cited from CHANGELOG.md, packages/cli/test/MANUAL_VOICEOVER.md · lifted from `PLAN_M235_PAGE_SUITE_STABILITY.md`</sub>

**`M235` — the page suite stops flaking**

*Scoped 2026-09-23 by measurement, against the CI record 2026-09-18 → 2026-09-23. Nothing built.*

### M236

<sub>cited inside a range only · lifted from `PLAN_M236_LEDGER_DRAWDOWN.md`</sub>

**`M236` — the ledger drawdown: nine open rows, and they are not one kind of work**

**Status: SCOPED 2026-09-23. Slices `A`, `B` and `C` BUILT the same day** — see §10. Successor to
`M235`, which closed on `tflw#234`.

### M237

<sub>cited from CHANGELOG.md · lifted from `PLAN_M237_THE_REMAINING_FIVE.md`</sub>

**`M237` — the remaining five**

This is a drawdown round, not a feature round. `M236` `G` took the ledger to four open rows; scoping
this one **found a fifth** and **contradicted a sixth's headline**, both by running a control that a
previous round had reasoned about instead of running. That is the round's shape in one sentence, and
§1 is the evidence for it.

### M238

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/lib/constructs.mjs +1 more · lifted from `PLAN_M238_BASELINE_STALE.md`</sub>

**`M238` — the baseline's other half, and the corpus that would have proved it**

**Scoped 2026-09-24 by grilling; slices `A` and `B` built the same day** (§10).
Cross-repo: tflw first (`D511`), then `testFlow-tests`, whose slice `C` is built and not yet
graded. **`M234-04` closed 2026-09-25 when slice `C` merged there** (tflw-tests#107 `c39dacd`, pin tflw#237 `48c49e2`); this plan's tflw half files
`M238-01`..`04`.

### M239

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/CONSTRUCTS.md · lifted from `PLAN_M239_ENTERPRISE_READINESS.md`</sub>

**§3 `M239` — the boundary: token, origin, confinement, helpers, process**

The first milestone because S1–S3 decide whether the page can be recommended at all, and because
everything after it re-shoots and re-measures a page whose server should already be the final one.

### M240

<sub>cited from CHANGELOG.md · lifted from `PLAN_M240_FIRST_FIVE_MINUTES.md`</sub>

**`M240` — the first five minutes: landing, copy, keyboard, a11y, the twelve bugs**

**Scoped 2026-09-26.** Nothing built. The second milestone of `PLAN_M239_ENTERPRISE_READINESS.md`
(its §4 is the outline this plan expands; its §2 decisions 2, 3, 4, 5, 6, 7 and 22's `P8` half are
the decisions this plan lands; `REVIEW_ENTERPRISE_READINESS.md` U1, U3–U9, U13–U16, P1–P6, P8 are
the measurements). The sibling's `S-2` (`testFlow-tests/PLAN_M239_DOGFOOD_EXPANSION.md` §3) waits
on this milestone and is not built here.

### M241

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/CONSTRUCTS.md +8 more · lifted from `PLAN_M241_AUTHORING.md`</sub>

**`M241` — authoring completeness: the Source editor, actions, crawls, the strip, scale**

The fourth milestone of `PLAN_M239_ENTERPRISE_READINESS.md` (§5 there), written on 2026-09-26
from a measurement of the tree at `78aa376` (tflw `main` after `M240` merged). The review
decisions `PLAN_M239_ENTERPRISE_READINESS.md` numbers 8, 9, 10, 11, 21 and the E4 half of 22 land
here. The milestone where the page stops
having a documented fallback it does not have.

### M242

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +2 more · lifted from `PLAN_M242_LANGUAGE.md`</sub>

**`M242` — the language: matchers, skip, GraphQL, strings, shard, exporter, cookbook**

The arc's language milestone (`PLAN_M239_ENTERPRISE_READINESS.md` §6, review decisions 12, 13, 14
and 23). Scoped 2026-09-26 by measuring the tree first, as `M241` was; §1 is what the measurement
changed. Decisions `D1326`–`D1332`, free by `collectAnchors` on the day (the corpus's highest was
`M241`'s `D1325`).

### M243

<sub>cited from CHANGELOG.md, README.md, SPEC.md · lifted from `PLAN_M243_PLATFORM.md`</sub>

**`M243` — the platform: Windows, and the arc's close-out**

The arc's last milestone (`PLAN_M239_ENTERPRISE_READINESS.md` §7, review decision 22 / row E2).
Scoped 2026-09-26. Decisions from `D1333`, free by `collectAnchors` on the day (the corpus's highest
was `M242`'s `D1332`).

### M244

<sub>cited from CHANGELOG.md · lifted from `PLAN_M244_LEDGER_DRAWDOWN.md`</sub>

**`M244` — the ledger after the enterprise arc**

Scoped 2026-09-27, once `M243` (tflw#245) and `S-3d` (tflw-tests#117) closed the `M239` arc.
The ledger's live queue is **5 open: S2 0 · S3 4 · S4 1**. This milestone takes all five in turn,
ordered by who can be hurt by each one. Every row was re-read against main before it was scheduled.

### M245

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +4 more · lifted from `PLAN_M245_MULTI_UPLOAD.md`</sub>

**`M245` — several files in one multipart request**

Scoped 2026-09-27, after the user settled what `L4` (`PLAN_M239` §8) means for this project: HTTP
stays the transport, and WebSocket, SSE, gRPC, XML and binary bodies stay parked. Inside HTTP there
is one real gap. An `api` step's multipart body holds exactly **one** file (`UploadBody.filePath`,
`fieldName`, `contentType`, then `form` fields), so a request carrying two attachments, or an avatar
and a cover, or a `files[]` bulk import, cannot be written at all today. This is the most common
multipart shape outside a single avatar, and it is a gap in a form that already ships (`M19`), not a
new protocol.

### M246

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +14 more · lifted from `PLAN_M246_REQUEST_SIGNING.md`</sub>

**`M246` — signed requests: HMAC and AWS SigV4**

Scoped 2026-09-27 by grilling, from `PLAN_M239` §8's parked `L5`. PKCE / authorization-code stays
parked: it is a browser-to-API bridge and runs into `D10`, and it gets its own plan.

### M247

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md +1 more · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

**§3 `M247` — the language joins its sessions to the browser**

`D1352`, `D1353`, `D1356`, `D1359`, `D1360`. Lang, runtime, reporter, the page's pickers, the
docs. Sibling `T-1` waits on it.

### M248

<sub>cited from CHANGELOG.md, SPEC.md, packages/lang/GRAMMAR.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

**§4 `M248` — a session that signs in through a browser**

`D1354`. Lang, runtime, the page's Auth panel, the docs. Sibling `T-2` waits on it (the target's
authorize endpoint and consent page). Its own milestone because it is the only slice with a
listener, a browser and a token exchange in one declaration.

### M249

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

**§5 `M249` — the CLI and the reports remember**

`D1362`, `D1369`, `D1370`, K1, R2. CLI, reporter, the page's Run tab. Sibling `T-3` waits on it.

### M250

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

**§6 `M250` — the page completes and explains**

`D1361`, `D1363`, `D1364`, `D1365`. Page and CLI server. Sibling `T-4` waits on it.

### M251

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

**§7 `M251` — the editor becomes a run surface**

`D1366`, `D1367`, `D1368`. LSP server, extension, CI. No sibling slice (D9 stands: the editor is
not in the sweep).

### M252

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

**§8 `M252` — platform, proofs and distribution**

`D1374` (tflw's half), `D1375`, `D1377`, `D1378`. CI and `e2e`. Sibling `T-5` has no dependency
and runs beside it.

### M253

<sub>cited from CHANGELOG.md · lifted from `PLAN_M247_WHOLE_PRODUCT.md`</sub>

**`M247`–`M253` — the whole product, made publishable**

**Scoped 2026-09-28 by grilling** (`REVIEW_WHOLE_PRODUCT.md` → 27 questions, one at a time, in
its §9 order → the 29 decisions in §2). **Nothing is built.** The sibling's half is
`testFlow-tests/PLAN_M247_DOGFOOD_WHOLE_PRODUCT.md`, slices `T-1`..`T-5`, each naming the tflw
milestone it waits on. Both files are gitignored; the repositories are public.

### M254

<sub>cited from CHANGELOG.md, tflw-tests/scripts/lib/ui-budgets.mjs, tflw-tests/tests/.tflw-ui/a11y.tflw +4 more · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`M254` — the shell (`D-RC-1`, `D-RC-2`, `D-RC-3`, `D-RC-4`, `D-RC-5`, `D-RC-12`, `D-RC-15`)**

- **A the header.** `DoorBar` and `RunStrip` merge into `Header.tsx`; the run button's label
  is derived from the same narrowing `D1064` reads back; `?`, theme and the two panel words on
  the right.
- **B the kinds as chips.** `vocabulary.ts` unchanged; the chips read the same counts the door
  bar did; `all` and the four; the tail of the address carries the chip.
- **C Auth and Config as panels.** `ConfigPanel` and `AuthPanel` unchanged inside a new
  `HeaderPanel` with `#/config` / `#/auth`; `Esc` closes; focus returns to the header word.
- **D no landing.** `landingFor` re-keyed per project; `Landing.tsx` retires; the address
  redirect for `#/<door>/…`.
- **E words.** The rename in product text; the one-line resting states for the shell's own
  surfaces; `D1313`'s word list extended; `D1312` re-pinned from the rendered DOM.
- **F docs.** `ui/spine.md`, `ui/doors.md`, `ui/index.md` rewritten for the header and the
  chips; the shots re-cut (the manifest reddens on every one — `D1283`'s stated price).

### M255

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`M255` — the explorer and the verdict index (`D-RC-6`)**

- **A the verdict index.** `ran.ts`'s `indexFromReport` generalised to a project-wide index
  from the newest run directory (`results.json`): per test, per file, per step; one module,
  memoised on the report stamp (`D1180`).
- **B the rows.** Request rows go; test rows and file rows carry the dot; `failed` chip; head
  line; `+` on hover and in the menu; `+ new file` pinned (`position: sticky; bottom: 0`).
- **C the tab dot.** Run's tab carries the newest run's worst verdict.
- **D docs.** `ui/spine.md`'s file-list section.

### M256

<sub>cited from CHANGELOG.md · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`M256` — Compose in place (`D-RC-7`, `D-RC-8`, `D-RC-10`, `D-RC-14`)**

- **A the inline editors.** One `StatementEditor` per statement family — request, assertion
  (`expect`/`check`), binding (`let`/`capture`), `wait until`, browser step, `log` — each the
  line's own fields; the request's folds (headers, body, more) reuse today's tab panes as
  folds. The printer and `format` path unchanged (`D1049`).
- **B the evidence column.** `response · plan · scan · screenshot` earned per `D1209`; the
  last-run response with its date and the changed-since flag; verify/capture wired to the
  inline assertion rows; `send` unchanged in what it runs.
- **C record and pick.** Provisional rows from `+ record`; `⌖ pick` on locator fields; the
  follow mode's screenshot feed reused from `M257 A` if it lands first (else stubbed to the
  static screenshot until it does).
- **D the fold below 1100.** `D-RC-14`'s layout.
- **E retirements.** The editor card, `ComposePane`'s right-column rendering of statements,
  the region-2 segment nav (its three tenants are now the evidence tabs), the record panel.
- **F docs.** `ui/api.md`, `ui/browser.md`, `ui/load.md`, `ui/scans.md` re-cut; shots.

### M257

<sub>cited from CHANGELOG.md, tflw-tests/scripts/lib/ui-budgets.mjs · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`M257` — Run and playback (`D-RC-9`, `D-RC-11`)**

- **A playback in place.** The NDJSON stream drives the rows' dots and the evidence column's
  follow mode; the status line and cancel; `Stage.tsx` retires; the trace link moves.
- **B the Run tree.** `RunList` becomes the run picker; `ReportView` becomes the by-verdict
  tree with folded rows; one headline verdict; the compared run's same step inline.
- **C history and findings rows.** `security` as a folded row over the SARIF summary;
  `history` over `M249`'s kept runs (the row exists and says *needs runs keep* if `M249`'s
  reader is absent, which it will not be after `M253`).
- **D docs.** `ui/a-run.md` re-cut; `runbook/page.md`'s run section.

### M258

<sub>cited from CHANGELOG.md · lifted from `PLAN_M254_PAGE_RECUT.md`</sub>

**`M254`–`M258` — the page re-cut**

**Sequenced after `M253`.** `M250`–`M253` are being built in a parallel session on `m250-t4` and
the stack `#258`→`#262` is open. This plan branches from `main` once that stack and `M251`–`M253`
have merged, because it edits the two files `M250` is editing now (`parts.tsx`, `ComposePane.tsx`)
and re-cuts every docs picture `M253` will have just re-shot. The one thing the parallel session
should know today: **a page re-cut follows `M253`; do not start a new page surface beyond what the
`M247` plan names.**

### M259

<sub>cited from CHANGELOG.md · lifted from `PLAN_M259_NEW_USER_RUNBOOK.md`</sub>

**`M259` — the example ships, and the gate (`D1416`, `D1417`, `D1419`, `D1421`)**

- `A` `init --example`: `bundle.mjs` copies `examples/storefront/` into `dist/example/`, and `init`
  writes it. Tests: a non-empty directory is refused, `--force` works, the written tree matches the
  source byte for byte (minus `report/`), and the `SHOP_URL`/`PORT` overrides work.
- `B` `verify:runbook`: the fence runner, the normalisations, the manual count, and the three
  negative controls. Wired into `npm test` and the Linux Node 22 job with `xvfb-run`.
- `C` `G1`: the pre-1.0 install path behind the flag, plus `DECLARED_ROADMAP` entries.
- `D` `G6`, `G7`, each with a test that pins the new text.
- **Green:** `init --example && npm run shop & tflw run` passes 35 of 35 (`--tag functional`; §8 item 4) from a packed tarball in a
  fresh directory, in CI. `verify:runbook` goes red on each of its three controls and green on the
  unchanged tree.

### M260

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M259_NEW_USER_RUNBOOK.md`</sub>

**`M260` — the walkthrough, CLI half (`D1415`, `D1418` chapters 1–6, 8–10, `G2`, `G4`, `G5`, `G8`)**

- One page per chapter, every command fenced `runbook`, and output fences where the output teaches
  something.
- Sidebar: *Start here* first; `runbook/index.md` becomes the contents page.
- `verify-sidebars.mjs` asks for every `runbook/start/` page in chapter order.
- **Green:** all 17 commands appear in a `runbook` fence or a declared `runbook-manual` one, and the
  gate's manual count is printed and ≤ 3. `verify:runbook` passes the whole walkthrough in CI.
  `tflw://demo` is explained where `init` introduces it.

### M261

<sub>cited from CHANGELOG.md · lifted from `PLAN_M259_NEW_USER_RUNBOOK.md`</sub>

**`M261` — the page chapter (`D1418` chapter 7, `G3`); after `M258`**

- Chapter 7 is written against the re-cut page. Its pictures come from new `make-screenshots` states
  taken on the Coffee Shelf at each step the chapter narrates.
- `runbook/page.md` becomes chapter 7's reference companion. Each section links its `ui/` page.
- `ui` is driven in the gate with `--no-open`: the token URL is read and the page's `/api` answered.
  The clicks remain the page's own e2e tests' job.
- **Green:** chapter 7 has at least one picture per step. Every `ui/` page is linked from chapter 7 or
  `page.md`. The screenshot manifest is fresh.

### M262

<sub>cited from CHANGELOG.md · lifted from `PLAN_M259_NEW_USER_RUNBOOK.md`</sub>

**`M259`–`M262` — the new user's runbook**

**Why it exists.** The owner's words: *"the runbook that exists on the docs-site is very primitive —
hardly any detailed information — no mention of UI — it shall be improved comprehensively."* What
they meant by a runbook is **the whole of tflw, CLI and page, for a new user**. It is not a
maintainer's book; that one left both public repositories the same day (`D1350` amended, tflw#268 /
tflw-tests#132).

### M263

<sub>cited from CHANGELOG.md, tflw-tests/scripts/verify-cli-flags.mjs · lifted from `PLAN_M259_NEW_USER_RUNBOOK.md`</sub>

**`M263` — `tflw docs` prints the user's pages, not SPEC (added 2026-10-01, owner's word)**

**Why.** Chapter 4 teaches `tflw docs`, and what it prints is SPEC's prose verbatim: of 71 topics, 63
cite `§` numbers, 43 name `M…`/PLAN, 40 carry `D…` ids and 34 `P#`. Stripping ids would not help —
`tflw docs unique` explains M181's repair and the dogfood suite's thirteen degraded tests, which is
how tflw was built, not how to use it. Taken over the two alternatives (§11 item 5): a third body of
hand-written cheatsheet prose would drift; relabelling SPEC leaves the new user where they are.

### M264

<sub>cited from CHANGELOG.md · lifted from `PLAN_M259_NEW_USER_RUNBOOK.md`</sub>

**`M264` — the manifests' user strings carry no design ids (added 2026-10-01, split from `M263`)**

**Why.** `M263`'s gate found that `spec-data.ts`'s user-facing strings carry the same ids SPEC did.
Measured at the start: 119 strings across five manifests — `CLI_FLAGS` effects, `DIAGNOSTICS`
meanings, `GENERATORS` notes, and the `STEP_KEYWORDS`/`DECLARATIONS` summaries LSP completion shows
— carrying milestone, decision and review-finding ids. `tflw --help`, LSP hover and completion, the
site's reference pages, `tflw docs` and SPEC's generated tables all print them. About a quarter sat
in id-only parentheticals; the rest were woven into sentences, many of them narrating how a rule
came to be rather than stating it.
- Rewrite each affected string as the rule: what triggers it, why it matters, how to fix it. The
  history stays in DECISIONS.md and the changelog; it is not moved into a new field.
- SPEC's generated tables and DECISIONS.md are regenerated from the result.
- Delete `docs-topics.test.ts`'s stated exclusion, so the id check reads the rendered tables too,
  and widen its `D` pattern to two digits.
- **Green:** zero ids in the five manifests' user strings, the exclusion gone, the box suite green.

### M265

<sub>cited from CHANGELOG.md, SPEC.md · lifted from `PLAN_M259_NEW_USER_RUNBOOK.md`</sub>

**`M265` — `.last-run.json` retired, and the walkthrough's live views cut the same way twice (added 2026-10-02)**

**Why.** Two things the arc left half done.
- **`report/.last-run.json`.** It was written by every run and read by nothing in tflw since
  `--failed` moved to the kept runs (`D1414`), yet it was listed on the page's Run header and in
  `tflw run --help`.
- **The walk shots.** Chapter 7's two live views are the only screenshots of a run the shoot starts
  itself, and they could never be re-cut byte-identical: the port, the start time, every duration
  and the shop's `date` header changed every cut. Each milestone that moved the screenshot inputs
  kept the old PNGs and committed only the manifest.

### M266

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/CONSTRUCTS.md +4 more · lifted from `PLAN_M266_PER_ENV_SECRETS.md`</sub>

**PLAN_M266 — a secret one env needs is required by that env**

An `env` block may declare its own `require env` names, required only when that env runs. Scoped
and built 2026-10-02, answering the question the runbook's chapter 10 left open in `M260`: whether
an `env` block should be able to declare its own required variables.

### M267

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/verify-doctor.mjs · lifted from `PLAN_M267_DOCTOR.md`</sub>

**PLAN_M267 — `doctor`'s ✓ means the run starts**

`tflw doctor` ends with `✓ nothing here stops a run`. After this milestone that line is true for the
exact `tflw run` the reader is about to type: doctor runs the same validation `run` runs, under the
same flags, and checks the browser engine `run` will launch. It also gains a warnings tier that
never changes the exit code, and `--all-envs`, one verdict per env. Scoped 2026-10-03.

### M268

<sub>cited from CONTRIBUTING.md, tflw-tests/CONTRIBUTING.md, tflw-tests/.github/workflows/ci.yml +6 more · lifted from `PLAN_M268_SUPPLY_CHAIN.md`</sub>

**M268 — everything but the docs site's vite (both repositories)**

Every advisory and deprecation in both repositories except the docs site's vite is fixed by a
version that does not have it: lockfile updates, `@vscode/vsce` 4, and `apiV2` on NestJS 12. CI
gains an audit of the code the bundles actually ship, at moderate, and an SBOM written from that
same list; both repositories gain a weekly deprecation scan, and the sibling's audit fails at
moderate.

### M268b

<sub>cited from tflw-tests/CONTRIBUTING.md, tflw-tests/.github/dependabot.yml, tflw-tests/.github/workflows/ci.yml +5 more · lifted from `PLAN_M268_SUPPLY_CHAIN.md`</sub>

**M268b — the sibling's other three lockfiles (tflw-tests)**

Every advisory and deprecation in tflw-tests' three lockfiles that M268 did not measure —
`inventory-service`, `webV2` and `webV2/admin` — is fixed by a version that does not have it:
in-range lockfile updates in the two web trees, and `inventory-service` on NestJS 12 the way apiV2
went. All five lockfiles are then audited at moderate in CI, scanned for deprecations weekly and
watched by Dependabot, and a gate fails when a committed lockfile is missing from any of the three.

### M269

<sub>cited from CHANGELOG.md, CONTRIBUTING.md · lifted from `PLAN_M268_SUPPLY_CHAIN.md`</sub>

**PLAN_M268 / M269 — every reported advisory and deprecation, fixed at the root**

Every advisory GitHub and `npm audit` report against tflw and tflw-tests, and every deprecated
package a registry scan finds, is fixed by moving to a version that does not have it — no
dismissals, no overrides. Two milestones: **M268** fixes everything except the docs site's vite, in
both repositories; **M269** moves the docs site from VitePress to Astro Starlight, which removes the
last vulnerable vite from the tree. Scoped 2026-10-04 by grilling (8 questions, §9).

### M269b

<sub>cited from CHANGELOG.md · lifted from `PLAN_M268_SUPPLY_CHAIN.md`</sub>

**M269b — the layout the move did not check (tflw)**

Found after merge, from the owner's screenshot of `/ui/`, and then by a side-by-side of all 61 pages:
the last VitePress build (`9876715`) against the Starlight one, at 390, 1440 and 1920, in both themes.
M269 proved every address and heading id survived and nothing looked at where things land. The
side-by-side found four regressions, each a VitePress-layout rule carried into Starlight's:

- **The `/ui/` shots crossed the "On this page" rail at every width, and the sidebar below 1600px.**
  This hit 9 pages. VitePress centres its text column; Starlight puts it one pad short of the rail.
  So the old ±80px breakout always lands on the rail. Fix: a shot grows only towards the sidebar,
  into what the pane has left (the pane is a size container). That is up to 160px at 1920 and almost
  nothing at 1440.
- **The home page scrolled 540px sideways at every width.** The hero's dot field is `inset: -2rem
  -50vw`, and VitePress's hero container clipped it. Fix: the panel holding the hero clips (`overflow-x:
  clip`).
- **Every page's canonical link and `og:url` read `…/x.html/`.** Starlight formats `build.format:
  'preserve'` as if it were `'directory'`. Fix: the route middleware writes the served address,
  `…/guide/config`, `…/ui/`, `…/`.
- **The Playground and the six editor demos were styled with `--vp-*` variables (54 uses).** Starlight
  defines none of them, so the playground editor had no ground, no edge and no monospace face. Fix:
  Starlight's tokens; the mono face falls back to `--sl-font-system-mono`, because `--sl-font-mono` is
  an override hook and unset.

### M270

<sub>cited from CHANGELOG.md · lifted from `PLAN_M270_DOCS_READING.md`</sub>

**PLAN_M270 — the docs site's reference pages, made readable (tflw)**

Scoped 2026-10-04 by grilling, after M269b. The site's longest pages were hard to read: Grammar
was the language's formal grammar from end to end, the Reference pages were tables that broke a
step across lines of a narrow cell, Diagnostics was one table with no headings (so its "On this
page" rail listed nothing), and the Changelog's rail listed all 90 entries. M269b fixed the
Playground's barely visible editor, which was a regression; nothing else here is: each page read the
same way on VitePress (§1). This plan redraws them for reading.

### M271

<sub>cited from CHANGELOG.md, CONTRIBUTING.md, tflw-tests/.github/dependabot.yml +5 more · lifted from `PLAN_M271_DEPENDENCIES.md`</sub>

**PLAN_M271 — both repositories back to zero, and the watch that went quiet**

Scoped 2026-12-23. **Nothing built.** Covers `tflw` and `tflw-tests`. Follows M268/M269, which took
both repositories to zero advisories and zero deprecations on 2026-10-04. All decisions settled by the
owner 2026-12-23 (§3).

### M273

<sub>cited from CHANGELOG.md · lifted from `PLAN_M273_DEPENDABOT_MAJORS.md`</sub>

**PLAN_M273 — the three majors Dependabot opened after M271**

Scoped 2026-12-23, after tflw#289 merged and Dependabot opened tflw#290, tflw#291 and tflw#292. The owner approved one
milestone and one PR the same day. tflw only. M272 stays reserved for M271's upstream releases.

### M274

<sub>cited from CHANGELOG.md, CONTRIBUTING.md, SPEC.md · lifted from `PLAN_M274_GITHUB_RELEASES.md`</sub>

**PLAN_M274 — tflw ships as a GitHub Release**

Scoped 2026-12-23 by grilling with the owner. **Nothing is built, tagged or published.** Starts after tflw#293 and tflw-tests#161
merge, because the version moves in both repositories. Until now a user had to clone and build; the npm publish everything was
written towards is now optional and may never happen, so GitHub Releases is built as the permanent channel, not a stopgap.

### M277

<sub>cited from CHANGELOG.md, SPEC.md, tflw-tests/scripts/verify-check-diagnostics.mjs +2 more · lifted from `PLAN_M277_TRUST_AND_ARRIVAL.md`</sub>

**PLAN_M277 — no false greens, failures that say where, and pages for people coming from other tools**

**Status: GRILLED 2026-12-25, waiting for the owner's go. Measured on 0.5.0; nothing built. Ships as 0.6.0.** The user chose the three parts and asked for a
release at the end ("a minor release or even 0.6.0"). Replaces the same-day drafts `PLAN_M277_FAILURE_LOCATIONS` and `PLAN_M278_COMING_FROM`.
Decisions are `D1491`–`D1504`; `PLAN_M276` starts after them.

<!-- GENERATED:decisions:end -->
