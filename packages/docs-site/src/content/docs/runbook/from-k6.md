# Coming from k6

If you have k6 scripts, this page shows what each part becomes in tflw, says plainly what has no
equivalent, and ends with one load test moved and passing. There is no importer: you move scripts by
hand, one at a time, and the two tools can run side by side for as long as you like.

The k6 half was checked against [k6's documentation](https://grafana.com/docs/k6/latest/), version 2.4,
in December 2026, and the example below was run with k6 2.1.0.

## When to stay with k6

- **You need a lot of load.** k6 is built in Go and gets more requests out of one machine. tflw runs on
  Node and adds [processes on one machine](/guide/load-testing), not machines. When tflw itself is the
  bottleneck it says so and gives no verdict.
- **You load more than HTTP:** WebSocket, gRPC, a browser, or anything an extension adds.
- **You watch runs live in Grafana,** or keep their metrics in Prometheus or InfluxDB. tflw writes a
  report when the run ends.
- **Your thresholds use custom metrics,** or your scripts do real work in JavaScript.

tflw fits when load is one of the checks on a service you already test: the same steps, sign-in and
data as the functional tests, in the same files, with the result in the same report.

## The same test, side by side

Place 20 orders a second for five seconds. Orders must stay fast, and fewer than 1 in 100 may go wrong.
In k6:

```js
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  scenarios: {
    orders: {
      executor: 'constant-arrival-rate',
      rate: 20,
      timeUnit: '1s',
      duration: '5s',
      preAllocatedVUs: 10,
    },
  },
  thresholds: {
    'http_req_duration{name:place}': ['p(95)<250'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  const placed = http.post('http://127.0.0.1:4720/orders', JSON.stringify({ itemId: 1, qty: 2 }), {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: 'place' },
  });
  check(placed, {
    'the order is placed': (r) => r.status === 201,
    'and costs what it should': (r) => r.json('total') === 2800,
  });
}
```

In tflw:

```tflw
test "orders keep going through at 20 a second"
  hold 20 rps for 5s
  threshold p95 duration for "POST /orders" is less than 250ms
  threshold error rate is less than 1%
  api POST /orders body { itemId: 1, qty: 2 }
  expect status equals 201
  expect body.total equals 2800
```

The address lives in `tflw.config`, once:

```tflw-config
env local default
  api "http://127.0.0.1:4720"
```

## Three differences that change your numbers

Read these before you copy a limit across.

- **`p95 duration` is the whole iteration, not one request.** k6's `http_req_duration` measures each
  request. In a test with three requests, tflw's plain `p95 duration` covers all three, closer to
  k6's `iteration_duration`. To limit one request, name it: `for "POST /orders"`.
- **A failed check is an error.** In k6 a failed `check` does not fail the run unless a threshold on
  `checks` says so. In tflw an `expect` that fails makes that iteration an error, and
  `threshold error rate` counts it.
- **`error rate` counts iterations, and durations leave failures out.** k6's `http_req_failed` is a
  share of requests, and its `http_req_duration` includes the failed ones. A tflw duration limit reads
  only what succeeded, so a server that fails fast cannot look quick. k6 can do that too, with
  `http_req_duration{expected_response:true}`.

## What each part becomes

### How much load

| k6 | tflw |
|---|---|
| `constant-vus`, or `--vus 10 --duration 30s` | `hold 10 users for 30s` |
| `ramping-vus` with one stage, starting from 0 | `ramp to 50 users over 30s` |
| `ramping-vus` with several stages | `spike users`, with a `to 50 over 30s` or `hold 50 for 1m` line for each stage |
| `constant-arrival-rate` | `hold 50 rps for 30s` |
| `ramping-arrival-rate` | `ramp to 50 rps over 30s`, or `spike rps` with stages |
| `shared-iterations` | `run 100 iterations across 10 users` |
| `per-vu-iterations` | `run 10 iterations per user across 10 users` |
| a last stage with `target: 0` | leave it out, or end at `to 1 over 30s`. A target of 0 is refused |
| `preAllocatedVUs`, `maxVUs` | **no equivalent**: with `rps` there is no number of users to set |
| two scenarios at once | two tests in one file, each marked `parallel` |
| `startTime` on a scenario | **no equivalent**: tests that are not `parallel` run one after the other |

`rps` counts iterations a second, as k6's arrival rate does with `timeUnit: '1s'`. A test with two
requests at `hold 20 rps` sends 40 requests a second.

### What must hold

| k6 | tflw |
|---|---|
| `http_req_duration: ['p(95)<250']`, one request in the script | `threshold p95 duration is less than 250ms` |
| `'http_req_duration{name:place}': ['p(95)<250']` | `threshold p95 duration for "POST /orders" is less than 250ms` |
| `http_req_failed: ['rate<0.01']`, `checks: ['rate>0.99']` | `threshold error rate is less than 1%` |
| `med<100`, `p(99)<800` | `threshold p50 duration is less than 100ms`, `threshold p99 duration is less than 800ms` |
| `avg`, `min`, `max`, `p(99.9)` | **no equivalent** as a limit. The report shows the average, the shortest and the longest |
| `http_reqs: ['rate>100']` | **no equivalent**: set the rate with `rps` and limit the errors |
| a threshold on a `Trend`, `Rate`, `Counter` or `Gauge` of your own | **no equivalent** |
| `abortOnFail: true` | **no equivalent**: limits are judged when the run ends. Ctrl-C stops early and keeps the results |

### The script

| k6 | tflw |
|---|---|
| `http.get(…)`, `http.post(…)` | `api GET /items`, `api POST /orders body { itemId: 1 }` |
| `check(res, { 'ok': (r) => r.status === 200 })` | `expect status equals 200` |
| a check that should not stop the iteration | `check status equals 200`. The iteration still counts as an error |
| `res.json('id')` into a variable | `capture body.id as id` |
| `sleep(1)`, `sleep(Math.random() * 3)` | `pause 1s`, `pause 0s to 3s`. Not counted in `p95 duration` |
| `tags: { name: 'place' }` to group addresses | done for you: `/orders/{id}` is one entry whatever the `id`. `api GET /items as "list"` picks the name |
| `setup()`, `teardown()` | `before file`, `after file` |
| code at the start of every iteration | `before`. Its time is not counted either |
| `__ENV.API_KEY` | `env(API_KEY)`, hidden in every report |
| a login in `setup()`, with the token passed on | a [session](/guide/sessions), signed in once and used `as` a name |
| `SharedArray`, a CSV read by each user | **no equivalent**: a load test cannot take rows. `unique("Customer")` and `random number 1 to 3` make a value for each iteration |
| `group(…)` | an [`action`](/guide/actions) shares the steps. **No equivalent** for a limit on the group's time |
| `http.batch([…])` | **no equivalent**: requests in one iteration run one after the other |
| `exec.vu.idInTest`, `__ITER` | **no equivalent** |

### Runs and results

| k6 | tflw |
|---|---|
| `k6 run orders.js` | `npx tflw run` |
| exit code 99 when a threshold fails | exit code 1 |
| the end-of-test summary | the same kind of summary, and `report/report.html` with charts |
| `handleSummary()`, `--summary-export` | always written: `report/results.json` and `report/junit.xml` |
| `--out` to Prometheus, InfluxDB and others | **no equivalent** while it runs |
| k6 Cloud, or load from several machines | **no equivalent**. `--workers 4` uses more of one machine |

## What works differently

- **There is no separate load script.** A test becomes a load test when it has a line such as
  `hold 20 rps for 5s`. Its steps are ordinary steps, and it can call the same actions as your
  functional tests.
- **A load test with no limit is an error.** So is one that limits only the duration, or one that
  checks nothing in its responses: each could pass while the service was failing.
- **A run can end without a verdict.** If tflw could not send fast enough, the run is *inconclusive*
  and exits 3, because the numbers would describe tflw. This is easy to see with `users` against a very
  fast service on the same machine, and it is why the test below uses a fixed rate.
- **There is no JavaScript in a test.** [What to write instead of if](/guide/patterns) shows what to write instead, and
  [a helper file](/guide/actions) holds real code when you need it.

How closely the two agree on the same service was measured: see
[Validated against k6 and Artillery](/guide/load-results#validated-against-k6-and-artillery).

## Move one test today

This ends in a green run in about five minutes, against a small shop that runs on your machine. You
need **Node 22 or newer**. Every command below is run on every change to tflw, as written here.

**1. A directory with tflw in it, and the shop.**

```sh runbook
mkdir moving-to-tflw && cd moving-to-tflw
npm init -y
npm install -D https://github.com/deepak-tuteja/tflw/releases/download/v0.6.2/tflw-0.6.2.tgz
npx tflw init --example
```

**2. Start the shop.** The `&` leaves it running in the background of this terminal; `kill %1` stops
it.

```sh runbook background
npm run shop &
```

```text runbook-output
…
the coffee shelf is on http://127.0.0.1:4720
```

**3. Write the test.** This is the tflw half of the comparison above:

```sh runbook
cat > tests/moved.tflw <<'EOF'
test "orders keep going through at 20 a second"
  hold 20 rps for 5s
  threshold p95 duration for "POST /orders" is less than 250ms
  threshold error rate is less than 1%
  api POST /orders body { itemId: 1, qty: 2 }
  expect status equals 201
  expect body.total equals 2800
EOF
```

**4. Run it.** It takes five seconds.

```sh runbook
npx tflw run tests/moved.tflw
```

```text runbook-output
…
09:52:18.598   ✓ orders keep going through at 20 a second (workload — hold 20 rps for 5000ms (open))
09:52:18.598     iterations: 100  failures: 0  assertions: 200  error rate: 0.00%
…
09:52:18.598       ✓ p95 duration for "POST /orders" < 250ms (actual: 1ms)
09:52:18.598       ✓ error rate < 1.00% (actual: 0.00%)

09:52:18.598 PASS 1/1 passed · env local · seed 6120 · now 2026-12-26T09:52:13.000Z · 5003 ms
…
```

A hundred orders, as k6 sends for the same script. Open `report/report.html` for the charts.

**5. Now one of yours.** In a new directory, install tflw the same way and run `npx tflw init`. Then:

- **The address:** put your base address on the `api` line of `tflw.config`.
- **The load:** find your executor in the first table and write its line under the `test` line.
- **The limits:** start with `threshold error rate is less than 1%`, then add the durations. Name the
  request if the test sends more than one.
- **Each request and check:** an `api` line, with an `expect` line for each check.

Run `npx tflw check` as you go. It reads the file without sending anything, and names the line and
the fix when something is wrong. Then `npx tflw run`.

When it passes, run the k6 script at the same rate against the same service and compare the p95 of the
same request. Make the service return an error, and see that both go red.

## Where to read next

- [Load testing](/guide/load-testing), and [Load results](/guide/load-results).
- [Load and scan](/runbook/start/load-and-scan): a run that gives no verdict, and why.
- [CI](/runbook/start/ci): the lines that run it there.
- [Coming from Playwright](/runbook/from-playwright), if you use that too.
