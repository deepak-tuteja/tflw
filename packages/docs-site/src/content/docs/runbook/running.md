---
scroll: terminal
---

# Run a whole suite {#running-a-suite}

Check it, run it, and let your CI do the same. tflw's exit code says if it is good.

## Run everything {#locally}

Look for mistakes first, then run. `check` sends nothing.

```tflw
# tests/shop.tflw
@smoke
test "the shop answers"
  api GET /products
  expect status equals 200

test "delivery takes two days"
  api GET /delivery
  expect body.days equals 2
```

```tflw
# tests/orders.tflw
@smoke
test "an order can be placed"
  api POST /orders body { item: "Mug" }
  expect status equals 201

test "an order can be read"
  api POST /orders body { item: "Mug" }
  capture body.id as id
  api GET /orders/{id}
  expect status equals 200
```

```sh
npx tflw check
npx tflw run
```

## Run a part of it

Tests marked `@smoke` are the quick ones here. With `--env` you choose the environment.

```sh
npx tflw run --tag smoke
```

## Run it in CI {#in-ci}

Put these lines in your workflow. The report is kept even when a test fails.

```yaml
- run: npx --no-install tflw check
- run: npx --no-install tflw run --forbid-insecure
- uses: actions/upload-artifact@v4
  if: always()
  with: { name: tflw-report, path: report/ }
```

## Split it over several jobs {#sharded}

Each job takes its part of the files. Together they run everything once.

```sh
npx tflw run --shard 1/2
npx tflw run --shard 2/2
```

## When you need more

### Exit codes {#exit-codes}

| Exit | Means |
| --- | --- |
| 0 | every test passed |
| 1 | a test failed |
| 2 | it could not run: a wrong option, or a mistake in the config or in a file |
| 3 | a load test has no result, because tflw itself could not keep up |
| 130 | you stopped it. Nothing new was started, the running tests finished, and the report is kept |

### Join the reports of several jobs

```sh
npx tflw merge shard-*/report --out report   # in one job, after the others
```

This makes one report. Its exit code is the result of the whole suite, so it is the one check your
branch rules need. See [splitting a suite](/guide/ci-and-reporting#shard).

### What is in `report/`

- `report.html` is for reading, `results.json` for scripts, and `junit.xml` for your CI.
- Every run is also kept in `report/runs/<id>/`. tflw keeps the newest 50 full runs and the newest 50 runs
  of a part, or as many of each as `runs keep 10` in your config says. `--no-keep` leaves one run out.

### Has it failed before? {#history-and-flaky-tests}

A failing test says how often it failed lately:

```text
  ✗ checkout applies the coupon (412 ms) — failed in 3 of its last 10 kept runs, flaky
```

*Flaky* means that it passed and failed **with the same file**. If you changed the file in between, tflw
doesn't call it flaky. The page of `tflw ui` shows a dot for each run, with the oldest on the left, and
a small chart for each limit of a load test.

### The options in that workflow

`--forbid-insecure` refuses to run where certificate checks are switched off. The
[CI page](/guide/ci-and-reporting) has the rest: `junit.xml`, results for code scanning, how much the
report keeps, and hiding secrets.

### The GitHub Action {#the-github-action}

tflw has an action that does it all in one step. It installs tflw and the browsers your tests need, runs
tflw, keeps `report/`, marks the failing tests on the pull request, and ends with tflw's own exit code.
[Run it in CI](/runbook/start/ci) shows how to use it.

### Linux, macOS and Windows {#linux-macos-and-windows}

tflw is tested on all three with Node 22, and on Linux with Node 24 too, in Chromium and Firefox. WebKit
gets one real page test, on Linux. A suite that passes on one system should pass on the others. If it
doesn't, that is a bug in tflw. Please report it and name the system.

On Linux, `npx playwright install --with-deps chromium` installs the browser and what it needs from the
system. A CI image made for browsers often has that already. Then `npx tflw install-browsers` is enough.
