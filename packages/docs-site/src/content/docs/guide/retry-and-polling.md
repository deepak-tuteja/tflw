---
scroll: run
---

# Wait and try again {#retry-polling-flaky-handling}

Some things take a moment, and some fail now and then. Tell tflw what to wait for, or what to try again,
and the report shows that it did.

## Wait until something is true {#wait-until-api-—-poll-for-eventual-state}

`wait until api` asks again and again until every check under it passes. It gives up after 30 seconds.

```tflw
test "an order is shipped"
  api POST /orders body { item: "Espresso blend" }
  capture body.id as id
  wait until api GET /orders/{id}
    expect body.status equals "shipped"
```

## Give one wait more time {#two-budgets-on-one-line}

`timeout wait` says how long to keep asking. `timeout` is for a single request.

```tflw
test "a slow order is shipped"
  api POST /orders body { item: "Espresso machine" }
  capture body.id as id
  wait until api GET /orders/{id} timeout 5s timeout wait 5m
    expect body.status equals "shipped"
```

## Try a shaky test again {#retry-n-—-re-run-a-failing-test}

`retry 2` runs a failing test up to two more times. If it passes then, it is marked `flaky`, so you
know it needed help.

```tflw
test "recommendations arrive" retry 2
  api GET /recommendations
  expect status equals 200
```

## Come back when the server says so {#retry-honoring-retry-after-up-to-n-—-one-step-not-the-whole-test}

A busy server can answer "come back in 1 second". This line does that, for one request only.

```tflw
test "a payment goes through on a busy day"
  api POST /payments body { amount: 3650 }
    retry honoring "Retry-After" up to 3
  expect status equals 201
```

## When you need more

### Which one do I need?

| What happens | Write |
| --- | --- |
| something takes time: a job, an order, an email | `wait until api` |
| the server answers `429` or `503` with a `Retry-After` | `retry honoring "Retry-After" up to 3` |
| a test fails now and then and you don't know why yet | `retry 2`, until you do |

For something on a web page, see [what `wait until` can wait for](/guide/browser-advanced).

### Why the request stands inside the wait

`wait until body.status equals "shipped"` is refused. The last answer never changes, so tflw has to ask
again, and it needs to know what to ask. Only checks with `expect` can stand under it.

### Headers on a wait {#headers-on-a-poll}

A `header` line is sent each time. Headers usually come first, but they don't have to.

```tflw fragment binds=jobId,token
wait until api GET /jobs/{jobId}
  header "Authorization" is "Bearer {token}"
  expect body.status equals "done"
```

### A sign-in that runs out while you wait {#a-wait-that-outlives-its-credential}

A `{token}` you captured never changes. When the server stops accepting it, every further answer is a
`401`, and the wait can only run out of time.

Use a [session](/guide/sessions) instead. When a request in the wait gets a `401`, tflw signs in again
and carries on. The report shows it on a line of its own.

```tflw
test "the job finishes, however long that takes" as admin
  api POST /jobs body { kind: "export" }
  expect status equals 202
  capture body.id as jobId

  wait until api GET /jobs/{jobId} timeout wait 5m
    expect body.status equals "done"
```

- tflw signs in again once each time the sign-in runs out. If the server refuses the new one too, the
  wait runs to its limit and says so: `timed out after 5000ms (7 attempts): last poll 401 after 1
  session refresh; …`
- This also helps in a long run. A session signs in once per run, so a later test may start with a
  sign-in that has run out.
- Do you want to test that a sign-in runs out? Keep the token yourself with `capture`, and check for the
  `401`.

### Change the time limits

The limit of 30 seconds is `timeout wait` in [your config](/guide/config), or on the step. A longer
`timeout` for one request doesn't make the wait longer. There is more in
[one slow wait](/guide/browser-advanced#one-slow-wait-timeout-wait-duration-on-the-step).

### More about `retry` {#the-report-keeps-every-attempt}

- The number is how many **more** times the test may run. `retry 0` is allowed. `retry 2.5` is not
  (`TF071`).
- `report.html` keeps every attempt. The failed ones are folded above the last one.
- The terminal shows how many attempts there were: `✗ always fails (2 attempts)`. A test that passed in
  the end shows `(flaky)`. `junit.xml` has only a note with the number of attempts.
- In each attempt, `unique` values are new and `random` values stay the same. See
  [get the same values again](/guide/variables#get-the-same-values-again).
- A session does not sign in again for each attempt. It does after a `401`, or when you told tflw how long
  it lasts. See [sessions](/guide/sessions).

### More about `Retry-After`

- The header can be a number of seconds or a date. tflw waits that long and sends the same request again.
- Without the header, or with one tflw can't read, there is no second try.
- The report says `retried 2x honoring Retry-After (waited 3000ms total)`. In a load test the tries are
  counted as the [`resend rate`](/guide/load-results#resend-rate).
- `up to 0` is allowed: tflw reads the header and does not try again.
- You can't use it inside `wait until api`, which asks again anyway.

Every rule in full is in [SPEC.md §4.4](https://github.com/deepak-tuteja/tflw/blob/main/SPEC.md#4-tests--structure-)
and [§5.1](https://github.com/deepak-tuteja/tflw/blob/main/SPEC.md#5-api-steps-p3-p7-p29-p32-p33-).
