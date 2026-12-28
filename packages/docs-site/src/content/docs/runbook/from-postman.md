# Coming from Postman

If you have Postman requests with tests on them, this page shows what each part becomes in tflw, says
plainly what has no equivalent, and ends with one test moved and passing. There is no importer: you
move tests by hand, one at a time, and the two tools can run side by side for as long as you like.

The Postman half was checked against [Postman's documentation](https://learning.postman.com/docs/),
version 12, in December 2026, and the example below was run with Newman 6.2.3.

## When to stay with Postman

- **You mostly explore APIs by hand.** Postman's app is built for sending a request, looking, and
  changing it. tflw is for tests you keep. Many teams will want both.
- **You use what is around the tests:** mock servers, monitors, published API documentation, or shared
  cloud workspaces. tflw has none of these.
- **Your APIs are gRPC, WebSocket, MCP or Kafka.** tflw sends HTTP requests only.
- **Your tests are mostly JavaScript.** If the value is in long scripts, moving them means moving that
  code into helper files, and there may be little left to gain.

tflw fits when the tests matter more than the app: plain text reviewed in a pull request, one file
for API, browser, load and security checks, and a report from every run.

## The same test, side by side

Place an order, then read it back. In Postman that is two requests in a collection, with the order's
id passed between them in a collection variable.

**`POST {{baseUrl}}/orders`**, body `{"itemId": 1, "qty": 2}`, Scripts > Post-response:

```js
pm.test("the order is placed", () => {
  pm.response.to.have.status(201);
  pm.expect(pm.response.json().total).to.eql(2800);
});
pm.collectionVariables.set("orderId", pm.response.json().id);
```

**`GET {{baseUrl}}/orders/{{orderId}}`**, Scripts > Post-response:

```js
pm.test("the order reads back", () => {
  pm.response.to.have.status(200);
  pm.expect(pm.response.json().qty).to.eql(2);
});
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

### Checks

| Postman | tflw |
|---|---|
| `pm.response.to.have.status(200)` | `expect status equals 200` |
| `pm.expect(pm.response.code).to.be.oneOf([200, 201])` | `expect status matches "^(200\|201)$"` |
| `pm.expect(json.name).to.eql("Jane")` | `expect body.name equals "Jane"` |
| `pm.expect(json.age).to.be.above(18)` | `expect body.age is greater than 18` |
| `pm.expect(json.age).to.be.at.least(18)` | `expect body.age is not less than 18` |
| `pm.expect(json.items).to.have.lengthOf(3)` | `expect body.items has count 3` |
| `pm.expect(json.areas).to.include("goods")` | `expect body.areas contains "goods"` |
| `pm.expect(json.errors).to.be.empty` | `expect body.errors is empty` |
| `pm.expect(json.email).to.be.null` | `expect body.email equals null` |
| `pm.expect(json).to.deep.include({…})` | `expect body matches subset { … }` |
| `pm.expect(json.tags).to.have.members(["a", "b"])` | one `contains` line for each, and `has count 2` |
| `pm.expect(pm.response.text()).to.include("ok")` | `expect body text contains "ok"` |
| `pm.response.to.have.header("X-Id")` | `expect header "X-Id" is not empty` |
| `pm.expect(pm.response.headers.get("Content-Type")).to.include("json")` | `expect header "Content-Type" contains "json"` |
| `pm.expect(pm.response.responseTime).to.be.below(200)` | `expect duration is less than 200ms` |
| `pm.response.to.have.jsonSchema(schema)` | `expect body matches schema "Order" from "/openapi.json"`: a schema in your OpenAPI document. **No equivalent** for a schema written in the test |
| `pm.expect(json.age).to.be.a("number")` | **no equivalent**: check the value, use a schema, or a [helper](/guide/actions) |
| `pm.expect(json.password).to.be.undefined` | **no equivalent** for one field: `expect body text not contains "password"` asks it of the whole body |
| `pm.cookies.get("sid")` | `expect header "Set-Cookie" contains "sid="`. Cookies are kept and sent back within a test on their own |

### Values and requests

| Postman | tflw |
|---|---|
| `{{baseUrl}}` in an environment | `api "https://…"` in an `env` block of `tflw.config` |
| choosing an environment | `--env staging` |
| `pm.collectionVariables.set("id", json.id)` | `capture body.id as id`, for the rest of that test |
| `{{id}}` | `{id}` |
| a secret in Postman Vault | `env(API_KEY)`, from the environment or a `.env` file, and hidden in every report |
| `{{$guid}}`, `{{$randomInt}}` | `random uuid`, `random number 0 to 1000` |
| `{{$randomEmail}}` | `unique email` |
| `{{$isoTimestamp}}` | `now`, or `format now as "yyyy-MM-dd"` |
| `{{$randomFullName}}`, `{{$randomCity}}` and the like | **no equivalent**: tflw makes unique and random values, not realistic names. Use `unique("Customer")` or `random of "Ana", "Ben"` |
| form-data with a file | `api POST /files upload "./a.pdf" as "file"` |
| GraphQL body | `api POST /graphql body graphql "…"` |
| Bearer token, OAuth 2.0 | a [session](/guide/sessions), signed in once and used `as` a name |
| API key | a `header` line in the `env` block |
| Basic auth | `let cred = base64 encode("ann:pw")`, then `header "Authorization" is "Basic {cred}"` |
| AWS Signature, or a script that signs the request | a [signer](/guide/signed-requests) |
| Digest, NTLM, OAuth 1.0 | **no equivalent** |

### Scripts and runs

| Postman | tflw |
|---|---|
| a pre-request script that prepares a value | `let`, or a [helper](/guide/actions) for real code |
| a script on a folder or collection | `before` and `after` hooks, for one file |
| a request reused by several others | an [`action`](/guide/actions) |
| `pm.execution.setNextRequest("…")` | **no equivalent**: steps run in the order written. To repeat a request until it is ready, use [`wait until api`](/guide/retry-and-polling) |
| a CSV or JSON data file | `with each from "./data/orders.csv"` above one test. It repeats that test, not the whole collection |
| `postman collection run` or `newman run` | `npx tflw run` |
| `--reporters junit,html` | always written, to `report/` |
| `--bail` | `--bail` |
| running one folder | a tag, `@orders` on the test and `--tag orders`, or the files by name |
| performance test | a [load test](/guide/load-testing), in the same language |
| a monitor | **no equivalent**: run the suite on a schedule in your CI |
| a mock server | **no equivalent** for an API. A browser test can `stub` what its page calls |
| `pm.visualizer` | **no equivalent** |

## What works differently

- **The test is the unit, not the request.** One test holds as many requests as it needs, in the
  order they are written, and has one name in the report.
- **A test that checks nothing is an error.** A request with no `expect` is refused before anything
  is sent. For a plain "is it up?" test, write `expect status is less than 500`.
- **Nothing leaks between tests.** A value from `capture` or `let` belongs to its test, so tests run
  in any order and one failure does not break the next. What several tests share is made in a
  [`before file`](/guide/data-and-hooks) hook.
- **`expect` stops the test, `check` does not.** After a failed `expect` the rest of that test does
  not run. Write `check` where you want every result, as separate `pm.test` calls give you.
- **A missing field fails.** `expect body.note equals null` passes when `note` is there and is
  `null`. If it is not there at all the check fails and says so, with `not` too.
- **There is no JavaScript in a test.** No `if`, no loops. [What to write instead of if](/guide/patterns) shows what to
  write instead, and [a helper file](/guide/actions) holds real code when you need it.

## Move one test today

This ends in a green run in about five minutes, against a small shop that runs on your machine. You
need **Node 22 or newer**. Every command below is run on every change to tflw, as written here.

**1. A directory with tflw in it, and the shop.**

```sh runbook
mkdir moving-to-tflw && cd moving-to-tflw
npm init -y
npm install -D https://github.com/deepak-tuteja/tflw/releases/download/v0.6.1/tflw-0.6.1.tgz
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
- **Each request:** its method and path become an `api` line, its headers become `header` lines
  indented under it, and its JSON body goes after `body`.
- **Each assertion:** find it in the tables above and write the `expect` line.
- **Each `set`:** becomes a `capture` line, straight after the checks.
- **Secrets:** name them on a `require env` line and put their values in `.env`, which
  `init` keeps out of git.

Run `npx tflw check` as you go. It reads the file without sending anything, and names the line and
the fix when something is wrong. Then `npx tflw run`.

When it passes, compare it with the Postman request it came from: break the value it checks, and see
that both go red.

## Where to read next

- [Writing your first test](/guide/first-test), and [Check the answer](/guide/assertions).
- [Setting up a project](/runbook/project): environments, sign-ins and secrets.
- [CI](/runbook/start/ci): the lines that replace a Newman or Postman CLI step.
- [Coming from Bruno](/runbook/from-bruno), if you use that too.
