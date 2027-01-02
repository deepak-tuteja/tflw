---
scroll: terminal
---

# Run tests and find the fault {#running-debugging-tests}

One command runs your tests. When one fails, tflw says what it expected, what it got, and on which line.

## Run your tests {#what-a-run-actually-prints}

`tflw run` runs every test in your project. A failing one prints its reason at once, and again at the
end.

```tflw
# tests/shop.tflw
test "the shop answers"
  api GET /products
  expect status equals 200

test "delivery takes one day"
  api GET /delivery
  expect status equals 200
  expect body.days equals 1
```

```sh
npx tflw run
```

## Run only one test {#isolate-a-test}

`--only` runs the test with that name. While you fix it, you don't have to wait for the others.

```sh
npx tflw run --only "delivery takes one day"
```

## See every step {#verbose-—-one-line-per-step}

`--verbose` prints each step as it happens. That also shows you where a test hangs.

```sh
npx tflw run --only "the shop answers" --verbose
```

## Get the same values again {#reproduce-a-failure-exactly}

Did it fail with a value tflw made up? Copy `seed` and `now` from the last line of that run, and you get
the same values.

```tflw
# tests/orders.tflw
test "any number of mugs can be ordered"
  let qty = random number 1 to 99
  api POST /orders body { item: "Mug", qty: {qty} }
  expect status equals 201
```

```sh
npx tflw run --only "any number of mugs can be ordered" --verbose --seed 7 --now 2027-03-01T09:00:00Z
```

## Look for mistakes before you run {#lint-before-you-run-—-tflw-check}

`tflw check` reads your files and sends nothing. It finds spelling mistakes and unknown names in a
moment.

```text
# tests/typo.tflw
test "the shop answers"
  api GET /products
  expect status eq 200
```

```sh
npx tflw check tests/typo.tflw
```

## When you need more

### The report {#the-full-picture-—-report-html}

`report/report.html` has everything: each request with its address, headers and body, the answer, and how
long it took. Open it when the terminal doesn't tell you enough. Secrets are hidden in it.
[`--evidence`](/guide/ci-and-reporting#evidence-levels) sets how much goes in.

### Run the failed ones again

```sh
npx tflw run --failed
npx tflw run --bail
npx tflw run --tag smoke
npx tflw run --only "health check" --tag smoke
```

- `--failed` runs only the tests that failed last. Fix one, run it again, until there are none left. Then
  it runs everything.
- `--bail` stops at the first failure.
- `--tag smoke` runs the tests marked `@smoke`. `--tag smoke,checkout` runs those with one or the other.
- Give `--only` again for one more test: `--only "health check" --only "sign in"`.
- With `--only` and `--tag`, a test must fit both.

### The word on the last line

| Word | Means |
| --- | --- |
| `PASS` | every test passed |
| `FAIL` | a test failed |
| `ABORTED` | you stopped it with Ctrl+C, so there is no result |
| `INCONCLUSIVE` | in a load test, tflw itself could not keep up, so the numbers say nothing about your system |

The last two are red too, because the run is not a pass. For a script, `ok` in `report/results.json` is
`false` then, with `failed: 0`. The [exit codes](/runbook/running#exit-codes) are 130 and 3.

After the word you see how many tests passed, the environment, the `seed` and `now` behind the made-up
values, and the time it took.

### Where it says it went wrong

The last line of a failure is the place. If the check stands in an [action](/guide/actions), you see
that place first, and then the line that called it:

```console
  ✗ checkout totals the basket (31 ms)
    ✗ let id = place order(3)
      action "place order" failed: expected status to equal 201, but got 500
      at shared/orders.tflw:4, called from tests/checkout.tflw:12
```

- A sign-in that fails names its line in `tflw.config`. In a load test it is the line of the `threshold`.
- The report, the page of `tflw ui` and VS Code show the same place. `junit.xml` has it in its text.
- When there is no connection, tflw names the likely reason. See
  [company networks](/guide/config#corporate-networks) for certificates and proxies.

### Write a note in the run: `log` {#printing-from-inside-a-test-—-log}

`log "created order {orderId}"` prints a line, and puts it in the report beside the step. Give it a level
if you like: `log warn "using the old copy"`. Which levels you see is `log level` in your config. Secrets
are hidden here too. There is [more about `log`](/guide/ci-and-reporting#user-defined-logging-—-the-log-statement).

### Run again on every save: `tflw watch` {#tflw-watch-—-live-headed-re-run-while-you-write-a-browser-test}

```sh
npx tflw watch checkout.tflw
```

This opens a real browser window and runs the file again each time you save it.

- The window stays open, and the made-up values stay the same.
- If you save `tflw.config`, everything runs again.
- Ctrl+C stops it. `--env`, `--seed`, `--browser` and `--no-color` work as with `run`.

### Click to get the right words: `tflw pick` {#tflw-pick-—-a-verified-locator-for-a-real-element}

```sh
npx tflw pick http://localhost:3000/checkout
```

Click anything in the window that opens, and tflw prints how to write it in a test, such as
`button "Pay"`. It has made sure that this finds exactly what you clicked. Your clicks don't change the
page. Give it a full address: it doesn't read your config. Close the window or press Ctrl+C to stop.

### More about `tflw check`

It shows the line, the place in the line and what you may have meant. The code, such as `TF014`, is in
the [list of messages](/reference/diagnostics). [Your editor](/editor) shows the same while you type. It
needs no secrets, so it fits well in a commit hook or as a first step in CI.

### Read a failure on the page {#reading-a-failure-in-the-page}

`tflw ui` shows the run beside your test, so the red step and its line are on one screen. From there you
can also open the recording of a failed browser test. See [the page](/ui/).
