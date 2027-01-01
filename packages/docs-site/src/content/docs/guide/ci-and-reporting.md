---
scroll: terminal
---

# Reports and CI in detail {#ci-reporting-safety}

Every run writes a report for people and files for machines. You decide what goes in, and what stays
secret.

## What a run leaves behind {#reports}

After every run there is a `report` folder: `report.html` to read, `junit.xml` for your CI, and
`results.json` for scripts.

```tflw
# tests/shop.tflw
test "the shop answers"
  api GET /products
  expect status equals 200
```

```sh
npx tflw run
```

## Keep secrets out {#secrets-are-redacted-automatically #redact}

What you read with `env(NAME)` is always hidden. For everything else, say where the secret stands with
`redact`.

```tflw-config
env local default
  api "http://localhost:3000"
  redact body.accessToken
```

```tflw
# tests/login.tflw
test "a token stays secret"
  api POST /login body { email: "sam@example.com" }
  capture body.accessToken as token
  log "signed in with {token}"
```

```sh
npx tflw run --only "a token stays secret" --verbose
```

## Skip a test, and say why {#skip}

A skipped test stays in the file and in the report, with its reason. `on env ci` skips it only there.

```tflw
# tests/refunds.tflw
test "refunds arrive" skip "the payment company is down until the 3rd"
  api POST /refunds body { orderId: 7 }
  expect status equals 202
```

```sh
npx tflw run --only "refunds arrive"
```

## Run only what matters now {#selecting-what-a-pipeline-runs-—-tag}

Mark tests with a tag. A pull request can run the quick ones, and the night everything.

```tflw
# tests/orders.tflw
@smoke
test "an order can be placed"
  api POST /orders body { item: "Mug" }
  expect status equals 201
```

```sh
npx tflw run --tag smoke
```

## Tell the story of a test {#user-defined-logging-—-the-log-statement}

`log` writes a line into the run and the report, in your own words.

```tflw
# tests/story.tflw
test "an order is placed and paid"
  api POST /orders body { item: "Espresso machine" }
  capture body.id as id
  log "order {id} is placed"
  log warn "only two of these are left"
```

```sh
npx tflw run --only "an order is placed and paid"
```

## When you need more

### A workflow for GitHub

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: 22
- run: npm ci
- run: npx --no-install tflw run
- uses: actions/upload-artifact@v4
  if: always()
  with:
    name: tflw-report
    path: report/
```

`tflw run` fails the job when a test fails. `npx tflw check` before it finds mistakes without sending
anything, and needs no secrets. See [run a whole suite](/runbook/running).

### More about the files {#what-a-run-writes-and-where-—-report}

- `report "./report"` in your config sets the folder.
- `report.html` is one file, unless there are large pictures or recordings. Those are in `report/assets/`
  beside it. Its last lines say so, and what is inside. Read them before you send a report to somebody:
  it can hold whole answers and pictures of your pages.
- `results.json` names its own schema, and so does `events.ndjson`
  ([this one](/schema/events.schema.json)). Your editor can help you with a script that way. A later tflw
  may add fields, so don't refuse the ones you don't know.
- If a test looked for security problems, there is also
  [`findings.sarif`](/guide/findings-and-baselines#sarif) for GitHub code scanning. Without such a test
  there is none, because an empty one would tell GitHub that all your old findings are fixed.
- Every run is also kept in `report/runs/<id>/`.
- All of it comes from the same record of the run, so the report and the terminal can't disagree.

### `junit.xml`, for your CI's list of tests {#junit-xml}

GitHub, GitLab, Jenkins and others read it. There is one `<testsuite>` for each file:

```xml
<testsuites name="tflw" tests="2" failures="1" errors="0" time="1.234" timestamp="…">
  <testsuite name="tests/smoke.tflw" tests="1" failures="0" errors="0" time="0.012" timestamp="…">
    <properties>
      <property name="env" value="local"/>
      <property name="seed" value="42"/>
      <property name="now" value="…"/>
    </properties>
    <testcase name="checkout works" classname="tests/smoke.tflw" time="0.012" file="tests/smoke.tflw" line="1"/>
  </testsuite>
  <testsuite name="tests/regression.tflw" tests="1" failures="1" errors="0" time="0.020" timestamp="…">
    …
    <testcase name="checkout works" classname="tests/regression.tflw" time="0.020" file="tests/regression.tflw" line="7">
      <failure message="expected status to equal 200, but got 500">…</failure>
    </testcase>
  </testsuite>
</testsuites>
```

- A test is known by its name and its file. Two files can both have a test "checkout works".
- `line` is the step that failed. If that step is in an action, it is the line of the call, and the text
  names both places.
- Each file repeats the `seed`, so you can run it again with the same values: `tflw run --seed 42`.
- A load test has one entry for each `threshold`. If tflw could not
  [keep up](/guide/load-results#the-generator-diagnoses-itself), they are marked as skipped.

### More about `redact`

```tflw-config
env staging
  api "https://staging.example.com"
  redact body.email, body.*.address
  redact header "Authorization", header "X-Api-Key", query "token"
```

- `body.email` is a field. `.*` stands for every field or every item.
- `header "…"` is a header of a request or an answer. Capitals don't matter, and `"*"` is all of them.
- `query "token"` hides the value in an address, and leaves the rest readable. You can't hide a whole
  address.
- Your checks still see the real value.
- If you `capture` a hidden value, it stays hidden wherever it turns up: in an address, in a `log` line,
  in the text of another step.
- What came from `env(NAME)` shows as `•••(NAME)`. See [`require env`](/guide/config).

### How much the report keeps: `evidence` {#evidence-levels}

```tflw-config
env staging
  evidence headers only
```

| Level | Keeps |
| --- | --- |
| `full` | everything, with pictures and recordings. This is the default |
| `headers only` | no bodies, no pictures and no recordings |
| `none` | only the method, the address, the status and the time |

- A failing check doesn't show a value the level leaves out: `expected body.token to equal "…", but got
  [omitted by evidence level]`.
- A picture can't be cleaned of secrets, so below `full` none is taken. A `screenshot` step still passes,
  and says `not captured (evidence level)`. `matches snapshot` still compares, and says how many pixels
  are different.
- So a failed browser test has no recording there.
- `--evidence none` sets it for one run. On the command line it is `headers-only`, with a dash.

### More about skipping

- Nothing of the test runs, not even its hooks. The terminal shows a `-` and the reason. `junit.xml` counts
  it as skipped, and the run can still pass.
- The reason is needed. `skip ""` is error `TF084`.

```tflw
test "refunds settle" skip "no payments sandbox in CI" on env ci, staging
  api POST /refunds body { orderId: 7 }
  expect status equals 202
```

- With `--env ci` you see `no payments sandbox in CI (on env ci)`, and `1 skipped (1 by env)` at the end.
  With `--env local` the test runs.
- An environment your config doesn't have is error `TF088`.

### More about tags

- A tag stands on its own line above a `test` or a `crawl`. There can be several: `@smoke @checkout`.
- `--tag smoke,checkout` runs tests with one or the other.
- `--tag !slow` leaves out everything marked `@slow`. If a test is both in and out, it stays out.

### Failed tests again, or stop at the first {#replaying-failures-—-failed-and-bail}

```sh
npx tflw run --failed
npx tflw run --bail
```

- `--failed` runs every test whose last result was a failure, even if you ran others in between. If there
  is none, it runs everything and says so.
- `--bail` stops after the first failing test, once its retries are done. With `--parallel`, files that
  have started still finish.

### Split a suite over CI jobs: `--shard` {#shard}

```sh
npx tflw run --shard 1/4   # in job 1 of 4
npx tflw run --shard 2/4   # in job 2 of 4, and so on
```

- The files are dealt out like cards, so a folder of slow ones is spread over the jobs.
- `--tag`, `--only` and `--failed` choose within a job's part.
- Each job checks the whole suite first. The run says which part it is: `shard 2/4: 31 of 124 files`.

One last job joins the reports:

```sh
# after downloading every shard's report/ into shard-1/, shard-2/, …
npx tflw merge shard-*/report --out report
```

- The joined report has every test, counted again. `mergedFrom` in `results.json` names its parts.
- The same security finding is there only once.
- It exits with 0 when everything passed and 1 when not, so your branch rules need only this one job.

### Refuse an unsafe setting: `--forbid-insecure` {#forbid-insecure-—-a-ci-policy-gate}

`insecure true` in [your config](/guide/config) switches certificate checks off, for a test server with
its own certificate. With `--forbid-insecure` such a run stops before the first test. Use it in CI, so
that nobody switches it on for everyone by accident.

### Only these hosts: `allow hosts` {#the-hosts-a-run-may-reach-—-allow-hosts}

`allow hosts "api.example.com", "auth.example.com"` in your config stops every request to another host,
before it is sent. If somebody points a run at the wrong system, it fails instead of reaching it.

### Scan a public address: `--allow-public-target` {#allow-public-target-—-the-affirmation-ci-cannot-commit}

```sh
npx tflw run --allow-public-target https://stg.example.com
```

Some security checks send extra requests, such as `has no authorization violations`. For an address on
the public internet, you have to say yes on the command line.

- Without it you get error `TF065`. An address this run doesn't scan, or your config doesn't name, is
  `TF066`.
- You can't put it in the config. `authorized target` there says what may be scanned and why. This says
  that **this run** may do it. Otherwise a pull request could make your CI scan the internet.
- Put it only in the job that needs it.
- `tflw check` takes it too, and still sends nothing.
- `has no security violations` doesn't need it. It only looks at an answer you already have.

### More about `log`

```tflw
test "checkout tells its story"
  api POST /cart/checkout body { email: "shopper@example.com" }
  expect status equals 201
  capture body.orderId as orderId

  log "order {orderId} placed"
  log warn "stock for this order is running low"
  log error "payment gateway retried once before succeeding" to html
```

- The levels are `debug`, `info`, `warn` and `error`. Without one it is `info`.
- `to console`, `to html` or `to both` says where the line goes. Without it, `log destination` in your config
  decides, or `both`.
- `log level warn` in your config hides everything below `warn`.
- For one run, use [`--log-output` and `--log-level`](/reference/cli#tflw-run). A `to` on the line itself
  still wins over them.
- A `log` never fails. `results.json` has all of them, whatever the level.

### What the terminal prints {#console-ergonomics-—-timestamps-github-actions-grouping-log-file}

- Each line starts with the time. `--no-timestamps` leaves it out.
- `--log-file run.txt` also writes everything to a file, without colours.
- On GitHub, `--verbose` folds the steps of each test.

### One line of JSON for each event: `--format ndjson` {#structured-logs-—-format-ndjson}

```sh
npx tflw run --format ndjson
```

- This prints JSON instead of text, one event a line, always with every step. The events are `run:start`,
  `test:start`, `step:end`, `test:end` and `run:end`, each with its file.
- A load test also sends `load:tick` about once a second while it runs: the time passed, how often it
  ran, how many failed, and its limits so far. With `--workers` there are none, because each process
  knows only its own share.
- `before file` and `after file` have a `test:start` and `test:end` too, marked with `hook`. They are not
  counted in `run:start.total`.
- The same lines are in `report/events.ndjson`. **Keep that file, not the printed lines.** It is cleaned
  once more at the end, when tflw knows every secret of the run.

### Send a run to your tracing tool: `tflw export otlp` {#otlp}

```sh
npx tflw export otlp --endpoint http://localhost:4318/v1/traces
npx tflw export otlp report --endpoint https://otel.example.com/v1/traces --header authorization=Bearer…
```

- A run becomes one OpenTelemetry trace, with a span for the run, each file, each test and each step. It
  is sent as JSON over HTTP.
- A failed test or step is marked `ERROR`, with its message. A skipped test is `OK`, with `tflw.outcome` set
  to `skipped`.
- Sending the same run twice gives one trace, not two.
- The report knows how long each test took, but not when it started. So the spans stand one after another,
  which is not how it was with `--parallel`. Each says so: `tflw.timing = "reconstructed"`.

### After an upgrade: `tflw migrate` {#keeping-a-suite-current-—-tflw-migrate}

```sh
npx tflw migrate
```

If a way of writing something is on its way out, `tflw check` warns you for at least one release.
`tflw migrate` then rewrites your files. Run `tflw check` afterwards. If there is nothing to change, it says
so: `no deprecated syntax found — nothing to migrate.`

Every rule in full is in [SPEC.md §12](https://github.com/deepak-tuteja/tflw/blob/main/SPEC.md#12-cli-) and
[§13](https://github.com/deepak-tuteja/tflw/blob/main/SPEC.md#13-events-report-ci-outputs-p45-p23-p30-).
