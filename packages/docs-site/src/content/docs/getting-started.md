# Getting started

Install & quickstart takes under 5 minutes — no browser install needed for an API-only suite; run
`tflw install-browsers` once a suite adds UI steps (see [Browser testing](/guide/browser-basics)).
Writing tests in VS Code? See [Editor support](/editor) for diagnostics, autocomplete, rename, and
more, live as you type.

## Start with Claude

Using Claude Code or another assistant that can run commands? Open it in your project and paste this.
[Working with Claude](/runbook/with-claude) says what to expect and what to look at afterwards.

```text
Set up tflw in this project and write its first real test.

tflw is a small language for API, browser, load and security
tests. It is not on npm, so do not run "npm install tflw". Read
https://deepak-tuteja.github.io/tflw/llms.txt first: it says how
to install it and how to look up its syntax.

1. Find out how my service starts and at which address. If the
   project does not say, ask me.
2. Install tflw and point tflw.config at my service.
3. Choose one thing this service must never get wrong and write a
   test of it. Check the result, not only the status code.
4. Run "npx tflw check", then the test. Tell me what it proves,
   and what it would miss.

Ask me before a load test, a security scan, or any run against an
address that is not this machine. If a test fails because the
service is wrong, tell me; do not loosen the test. Keep passwords
and tokens out of the test files.
```

## Prerequisites

- **Node ≥ 22** — check with `node -v`. tflw ships zero runtime dependencies but does need a
  recent Node for its `fetch`/TLS behavior.
- **An API to point it at** — tflw sends real HTTP requests; there's no mocking layer. Have the
  service you're testing running and reachable (locally, or a staging URL) before you write a real
  test. You don't need it for the quickstart below: `tflw init` scaffolds against tflw's own demo
  service, so the quickstart is green before you've wired anything up, and repointing it at your
  service is one line.

## Installing tflw

In a project with Node 22 or newer:

```sh
npm install -D https://github.com/deepak-tuteja/tflw/releases/download/v0.6.1/tflw-0.6.1.tgz
```

That is the file from tflw's [GitHub release](https://github.com/deepak-tuteja/tflw/releases), and
`package.json` records it, so a teammate or a CI runner gets the same one from `npm ci`. tflw is not
on npm; if a package called `tflw` ever appears there, it is not ours. Before `1.0.0` a release may
change syntax, and [upgrading](/runbook/install#_4-upgrading) says how to take one.


## Quickstart

In any project with an API you want to test:

```sh
npx tflw init   # scaffolds tflw.config + example.tflw + .env.example + .gitignore
npx tflw run    # runs it — green in seconds
npx tflw ui     # and reads it back as a page, with a form per statement
```

Run them in that order the first time. The last one prints a URL with a token in it and opens it;
that URL is the page, and a copy of it is how you reach the page from another browser on the same
machine. `tflw ui` opens an empty directory too and offers to create
the project for you, but the forms open **empty** — a default request would be a guess about your
service, and a wrong guess is worse than a blank field — so a scaffolded `example.tflw` gives you
something that already works to read and re-run beside them. [The page](/ui/) is the section on
what that third command opens.

`tflw init` scaffolds a health-check test against **tflw's own demo service** — a small HTTP server
tflw starts for the run and stops after it, answering `GET /health` and nothing else. That's what
makes the second command green in an empty directory. A passing run looks like this:

```console
  ✓ health check (15 ms)

PASS 1/1 passed · env local · seed 1486355565 · now 2026-07-20T19:09:07.104Z · 15 ms
ℹ demo: this run targeted tflw's built-in demo service, not a service of yours — point `api` at your own in tflw.config

report: report/report.html
```

That `ℹ demo` line is the point of the exercise: the run proved tflw works, and nothing whatsoever
about your system. Point `tflw.config`'s `api` line at your own service — one line — and edit
`example.tflw` from there:

```tflw-config
env local default
  api "tflw://demo"          # ← swap for "http://localhost:3001", or wherever your API lives
```

The run output above is one line per test, a summary tally, and the report path. It always writes
`report/report.html` (open it in a browser — full request/response detail, redacted secrets), `report/junit.xml` (for
CI), and `report/results.json` (the same redacted report as JSON, for scripting). If a test fails
instead, see [Running & debugging tests](/guide/debugging) for how to read the failure, isolate
it, and reproduce it exactly.

## Your first test

```tflw
test "health check"
  api GET /health
  expect status equals 200
```

That's the whole shape: `test "<name>"`, one or more `api` steps, one or more `expect`/`check`
assertions. Continue to [Writing your first test](/guide/first-test) for the full walkthrough —
sessions, capture-chaining, hooks, and everything else the language does.
