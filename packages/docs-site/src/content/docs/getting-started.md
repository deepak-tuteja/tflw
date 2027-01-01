# Getting started

Five minutes from nothing to a passing test. An API test needs nothing but tflw; a browser test also
needs a browser, which tflw [downloads for you](/guide/browser-basics).

## Prerequisites

[Node](https://nodejs.org) 22 or newer. `node -v` prints which one you have.

## Installing tflw

In your project's folder:

```sh
npm install -D https://github.com/deepak-tuteja/tflw/releases/download/v0.6.2/tflw-0.6.2.tgz
```

`package.json` records that address, so everybody on your team gets the same file. tflw is not on
npm: a package called `tflw` there is not ours.

## Quickstart

```sh
npx tflw init   # writes tflw.config, example.tflw, .env.example and .gitignore
npx tflw run    # runs the test
```

```console
  ✓ health check (15 ms)

PASS 1/1 passed · env local · seed 1486355565 · now 2026-07-20T19:09:07.104Z · 15 ms
ℹ demo: this run targeted tflw's built-in demo service, not a service of yours — point `api` at your own in tflw.config

report: report/report.html
```

Open `report/report.html` in your browser to see every request and answer. Your CI reads
`report/junit.xml` beside it, and a script can read `report/results.json`.

## Your first test

This is the test it ran, in `example.tflw`:

```tflw
test "health check"
  api GET /health
  expect status equals 200
```

A test has a name, one or more requests, and what must be true of the answers.

It talked to a small demo service that tflw starts and stops by itself, so it says nothing about your
own yet. To change that, start your service and put its address in `tflw.config`:

```tflw-config
env local default
  api "tflw://demo"          # ← swap for "http://localhost:3001", or wherever your API lives
```

Then change `/health` to an address your service has, and run it again. tflw sends real requests, so
your service has to be running. When a test fails, [Running and debugging tests](/guide/debugging)
shows how to read it.

## Prefer a page to a terminal?

```sh
npx tflw ui
```

This opens your project in the browser, with a form for every step. The address it prints holds a
private key, so use that address to get back to it. [The page](/ui/) shows what is on it. For VS Code
there is an [extension](/editor) that checks a test as you type.

## Start with Claude

Using Claude Code, or another assistant that can run commands? Open it in your project and paste this.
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

## Where to go next

- **Learn by doing:** [the walkthrough](/runbook/start/install), ten short chapters with a small coffee
  shop, from an empty folder to tests in CI.
- **Read the language:** [everything on one page](/guide/first-test).
- **Upgrade later:** before `1.0.0` a release may change how something is written.
  [Upgrading](/runbook/install#_4-upgrading) says how to take one.
