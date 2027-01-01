# Coming from Bruno

Bruno and tflw agree on the important part: tests are text files in your repository, with no account
and no cloud. This page shows what each part of a Bruno collection becomes in tflw, says plainly what
has no equivalent, and ends with one test moved and passing. There is no importer: you move tests by
hand, one at a time, and the two can live in the same repository for as long as you like.

The Bruno half was checked against [Bruno's documentation](https://docs.usebruno.com/) in December
2026, and the example below was run with Bruno CLI 4.4.0. It uses the YAML format, Bruno's default
since 3.1; older `.bru` files hold the same parts in a different layout.

## When to stay with Bruno

- **You mostly explore APIs by hand.** Bruno is an app for sending a request, looking, and changing
  it, and the collection doubles as living examples of your API. tflw is for tests you keep. The two
  work well together.
- **Your collection already does the job.** Your files are already plain text in git, so that is not a
  reason to move.
- **You use its mock servers, or your APIs are gRPC or WebSocket.** tflw has no mock server for an
  API and sends HTTP requests only.
- **Your tests are mostly JavaScript.** Moving them means moving that code into helper files.

tflw is worth it when you want more than one request at a time: a whole journey as one readable test,
browser, load and security checks in the same language, and a failure that names its file and line.

## The same test, side by side

Place an order, then read it back. In Bruno that is two request files, with the order's id passed
between them in a runtime variable.

`place-order.yml`:

```yaml
info:
  name: Place an order
  type: http
  seq: 1

http:
  method: POST
  url: "{{baseUrl}}/orders"
  body:
    type: json
    data: |-
      { "itemId": 1, "qty": 2 }

runtime:
  assertions:
    - expression: res.status
      operator: eq
      value: "201"
    - expression: res.body.total
      operator: eq
      value: "2800"
  scripts:
    - type: after-response
      code: |-
        bru.setVar("orderId", res.body.id);
```

`read-order.yml`:

```yaml
info:
  name: Read the order
  type: http
  seq: 2

http:
  method: GET
  url: "{{baseUrl}}/orders/{{orderId}}"

runtime:
  assertions:
    - expression: res.status
      operator: eq
      value: "200"
    - expression: res.body.qty
      operator: eq
      value: "2"
```

In tflw it is one test in one file:

```tflw
test "an order reads back the way it was placed"
  api POST /orders body { itemId: 1, qty: 2 }
  expect status equals 201
  expect body.total equals 2800
  capture body.id as orderId

  api GET /orders/{orderId}
  expect status equals 200
  expect body.qty equals 2
```

The address lives in `tflw.config`, once:

```tflw-config
env local default
  api "http://127.0.0.1:4720"
```

## What each part becomes

### Assertions

Bruno's Assert tab is the closest thing to a tflw `expect` line: a value, an operator and what it
should be.

| Bruno | tflw |
|---|---|
| `res.status` `eq` `200` | `expect status equals 200` |
| `res.status` `in` `200, 201` | `expect status matches "^(200\|201)$"` |
| `res.body.name` `neq` `Ann` | `expect body.name not equals "Ann"` |
| `res.body.age` `gt` / `lt` `18` | `expect body.age is greater than 18` / `is less than 18` |
| `res.body.age` `gte` / `lte` `18` | `expect body.age is not less than 18` / `is not greater than 18` |
| `res.body.age` `between` `18, 65` | two lines: `is not less than 18` and `is not greater than 65` |
| `res.body.name` `contains` `An` | `expect body.name contains "An"` |
| `res.body.name` `startsWith` / `endsWith` | `expect body.name matches "^An"` / `matches "nn$"` |
| `res.body.name` `matches` | `expect body.name matches "…"` |
| `res.body.items` `length` `3` | `expect body.items has count 3` |
| `res.body.items` `isEmpty` / `isNotEmpty` | `expect body.items is empty` / `is not empty` |
| `res.body.note` `isNull` | `expect body.note equals null` |
| `res.headers['content-type']` `contains` `json` | `expect header "content-type" contains "json"` |
| `res.responseTime` `lt` `500` | `expect duration is less than 500ms` |
| `res.body.age` `isNumber`, `isString`, `isArray` | **no equivalent**: check the value, use a schema, or a [helper](/guide/actions) |
| `res.body.password` `isUndefined` | **no equivalent** for one field: `expect body text not contains "password"` asks it of the whole body |
| `res('..price')`, a deep query | **no equivalent**: write the path. `expect all body.items.price is greater than 0` covers a list |

### Tests in JavaScript

| Bruno | tflw |
|---|---|
| `expect(res.getStatus()).to.equal(200)` | `expect status equals 200` |
| `expect(res.getBody()).to.have.jsonBody("user.id", 123)` | `expect body.user.id equals 123` |
| `expect(res.getBody()).to.have.jsonSchema(schema)` | `expect body matches schema "User" from "/openapi.json"`: a schema in your OpenAPI document. **No equivalent** for a schema written in the test |
| `if (res.getStatus() === 200) { … }` | **no equivalent**, on purpose: one test for each answer. See [What to write instead of if](/guide/patterns) |

### Values and requests

| Bruno | tflw |
|---|---|
| `{{baseUrl}}` in an environment file | `api "https://…"` in an `env` block of `tflw.config` |
| `bru run --env staging` | `npx tflw run --env staging` |
| `bru.setVar("id", res.body.id)` | `capture body.id as id`, for the rest of that test |
| `{{id}}` | `{id}` |
| `{{process.env.API_KEY}}` and `.env` | `env(API_KEY)`, from the same kind of `.env` file, and hidden in every report |
| secret managers | **no equivalent** built in: have your CI set them as environment variables |
| `{{$randomUUID}}`, `{{$randomInt}}` | `random uuid`, `random number 0 to 1000` |
| `{{$randomEmail}}` | `unique email` |
| `{{$isoTimestamp}}` | `now`, or `format now as "yyyy-MM-dd"` |
| `{{$randomFullName}}`, `{{$randomCity}}` and the like | **no equivalent**: tflw makes unique and random values, not realistic names. Use `unique("Customer")` or `random of "Ana", "Ben"` |
| `multipart-form` with a file | `api POST /files upload "./a.pdf" as "file"` |
| `form-urlencoded` | `api POST /signin form email="a@b.c", password="pw"` |
| `graphql` body | `api POST /graphql body graphql "…"` |
| `bearer`, `oauth2` | a [session](/guide/sessions), signed in once and used `as` a name |
| `apikey` | a `header` line in the `env` block |
| `basic` | `let cred = base64 encode("ann:pw")`, then `header "Authorization" is "Basic {cred}"` |
| `awsv4` | a [signer](/guide/signed-requests) |
| `digest`, `ntlm`, `wsse`, `oauth1` | **no equivalent** |

### Scripts and runs

| Bruno | tflw |
|---|---|
| a `before-request` script | `let`, or a [helper](/guide/actions) for real code |
| a script on a folder or collection | `before` and `after` hooks, for one file |
| `bru.runRequest("auth/login")` | an [`action`](/guide/actions), or a [session](/guide/sessions) for a sign-in |
| `bru.runner.setNextRequest("…")` | **no equivalent**: steps run in the order written |
| `bru.sleep(1000)` | [`wait until api`](/guide/retry-and-polling), which waits for the answer and not for a time |
| `--csv-file-path`, `--json-file-path` | `with each from "./data/orders.csv"` above one test. It repeats that test, not the whole collection |
| `bru run` | `npx tflw run` |
| `--tags smoke`, `--exclude-tags slow` | `--tag smoke`, `--tag !slow`, with `@smoke` above the test |
| `--parallel` | `--parallel 4`: files run beside each other, and steps in a test stay in order |
| `--bail` | `--bail` |
| `--reporter-junit`, `--reporter-html`, `--reporter-json` | always written, to `report/` |
| a mock server | **no equivalent** for an API. A browser test can `stub` what its page calls |

## What works differently

- **The test is the unit, not the request.** One test holds as many requests as it needs, in the
  order they are written, and has one name in the report.
- **A test that checks nothing is an error.** A request with no `expect` is refused before anything
  is sent. For a plain "is it up?" test, write `expect status is less than 500`.
- **Nothing leaks between tests.** A value from `capture` or `let` belongs to its test, so tests run
  in any order and one failure does not break the next. What several tests share is made in a
  [`before file`](/guide/data-and-hooks) hook.
- **`expect` stops the test, `check` does not.** After a failed `expect` the rest of that test does
  not run. Write `check` where you want every result, as separate `test()` calls give you.
- **A missing field fails.** `expect body.note equals null` passes when `note` is there and is
  `null`. If it is not there at all the check fails and says so, with `not` too.
- **There is no JavaScript in a test.** No `if`, no loops. [What to write instead of if](/guide/patterns) shows what to
  write instead, and [a helper file](/guide/actions) holds real code when you need it.
- **A helper is ordinary Node code.** Bruno runs scripts in a sandbox unless you turn it off. A tflw
  helper file has no sandbox, so review it like any other code. `--no-helpers` refuses to run a suite
  that uses one.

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
test "an order reads back the way it was placed"
  api POST /orders body { itemId: 1, qty: 2 }
  expect status equals 201
  expect body.total equals 2800
  capture body.id as orderId

  api GET /orders/{orderId}
  expect status equals 200
  expect body.qty equals 2
EOF
```

**4. Run it.**

```sh runbook
npx tflw run tests/moved.tflw
```

```text runbook-output
09:32:10.412   ✓ an order reads back the way it was placed (11 ms)

09:32:10.412 PASS 1/1 passed · env local · seed 6120 · now 2026-12-25T09:32:10.000Z · 26 ms
…
```

Open `report/report.html` to see both requests, both responses and each check.

**5. Now one of yours.** In a new directory, install tflw the same way and run `npx tflw init`. Then:

- **The address:** put the value of your `baseUrl` variable on the `api` line of `tflw.config`.
- **Each request file:** `http.method` and the path become an `api` line, `headers` become `header`
  lines indented under it, and the JSON in `body.data` goes after `body`.
- **Each entry under `assertions`:** becomes one `expect` line, from the tables above.
- **Each `bru.setVar`:** becomes a `capture` line, straight after the checks.
- **Secrets:** name them on a `require env` line. The `.env` file can be the same one, copied beside
  `tflw.config`.

Run `npx tflw check` as you go. It reads the file without sending anything, and names the line and
the fix when something is wrong. Then `npx tflw run`.

When it passes, compare it with the Bruno request it came from: break the value it checks, and see
that both go red.

## Where to read next

- [Writing your first test](/guide/first-test), and [Check the answer](/guide/assertions).
- [Setting up a project](/runbook/project): environments, sign-ins and secrets.
- [CI](/runbook/start/ci): the lines that replace a `bru run` step.
- [Coming from Postman](/runbook/from-postman), if you use that too.
