---
scroll: run
---

# What to write instead of if {#patterns-what-to-write-instead-of-an-if}

tflw has no `if` and no loops. A test that can go two ways can pass without having checked anything.
Here is what to write when you miss them.

## Only when a feature is on {#a-feature-behind-a-flag}

Put a tag on the tests that need the feature. Where it is off, leave them out.

```tflw
@gift_message
test "a gift message is kept"
  api POST /orders body { item: "Mug", gift: "Happy birthday" }
  expect body.gift equals "Happy birthday"

test "a plain order works"
  api POST /orders body { item: "Mug" }
  expect status equals 201
```

```sh
npx tflw run --tag !gift_message
```

## Another value for each environment {#a-value-that-differs-by-environment}

Keep the values out of your tests. Your config says which ones each environment has, and `env(NAME)`
reads one from outside.

```tflw-config
env local default
  api "http://localhost:3000"

env staging
  api "https://staging.example.com"
  require env STAGING_KEY
  header "X-Api-Key" is env(STAGING_KEY)
```

```tflw
test "the shop answers"
  api GET /products
  expect status equals 200
```

## Pick something from the answer {#acting-on-what-the-response-said}

"If the list has Office Supplies, open it." Keep the list, and let a small function pick.

```ts
// helpers/categories.ts
export function findCategory(ctx: unknown, list: { id: number; name: string }[], name: string): number {
  const found = list.find((c) => c.name === name);
  if (!found) throw new Error(`there is no category "${name}"`);
  return found.id;
}
```

```tflw
use "./helpers/categories.ts"

test "the office category has products"
  api GET /categories
  capture body as categories
  let office = find category(categories, "Office Supplies")
  api GET /products?categoryId={office}
  expect body has count at least 1
```

## Wait for something, not for a time {#waiting-for-something-not-for-a-time}

"Sleep five seconds, then look" is too long on a good day and too short on a bad one. Say what you are
waiting for.

```tflw
test "an order is shipped"
  api POST /orders body { item: "Mug" }
  capture body.id as id
  wait until api GET /orders/{id}
    expect body.status equals "shipped"
```

## Many at the same moment {#five-requests-at-the-same-moment}

Instead of a loop, write the requests as rows and send them at once. Check the result afterwards.

```tflw
with each concurrently
  | buyer   |
  | "ana"   |
  | "ben"   |
  | "chloe" |
test "{buyer} wants the last mug"
  api POST /reservations body { sku: "LAST-1", buyer: {buyer} }
  expect status is less than 500

test "only one mug was sold"
  api GET /stock/LAST-1
  expect body.reserved equals 1
```

## When you need more

### Skip a test in one environment {#a-test-that-cannot-run-in-one-environment}

Say so on the test. The report then shows that it was skipped, where and why:

```tflw
test "refunds settle" skip "no payments sandbox in CI" on env ci
  api POST /refunds body { orderId: 7 }
  expect status equals 202
```

- Everywhere else the test runs. An environment your config doesn't have is an error (`TF088`).
- In the environment that skips it, the test may use a service or session that isn't there.
- See [skipping a test](/guide/ci-and-reporting#skip).

### Open a page already signed in {#signed-in-on-both-sides}

A [session](/guide/sessions) signs in once, and hands its cookies to the browser too:

```tflw
test "the orders page lists my orders" as shopper
  api POST /orders body { productId: 1, qty: 1 }
  expect status equals 201
  open "/orders"
  expect text "Your orders" is visible
```

- It works when your app signs in with a cookie. A token in a header or in `localStorage` is not
  something a browser gets this way, so sign in through the form.
- The API and the page must be on the same host. See
  [a session signs the browser in](/guide/sessions#a-session-signs-the-browser-in).
- If the sign-in form also stores a CSRF token, the page can show things, but the first change it sends
  is refused. Use the form in tests that change something.

### Every page of a long list {#every-page-of-a-list}

One more page is easy: capture `nextCursor` and send another request. For **all** the pages, put the
loop in a function. The report shows what it returned:

```tflw
use "./helpers/paginate.ts"

test "every tagged product is reachable through the pages"
  let seen = walk all pages("spring-sale", 2)
  expect {seen} equals 5
```

### Check a call your app makes to someone else {#a-call-your-app-makes-outward}

tflw sends requests. It doesn't receive them. A function can start a small server that does:

```tflw
use "./helpers/webhook-receiver.ts"

test "fulfilling an order calls the webhook"
  let receiverUrl = start webhook receiver()
  api POST /orders body { productId: 1, qty: 1, webhookUrl: {receiverUrl} }
  expect status equals 201
  capture body.id as orderId
  let proof = assert webhook received(receiverUrl, "order.fulfilled", orderId, 2000)
```

The last line is the check. The function throws an error if the call doesn't come in time, and the step
fails. If your web page needs an answer from someone else, you can
[`stub` that call](/guide/browser-advanced#network-observation-stub-mocking).

### Secrets and addresses for each environment

- `require env NAME` stops the run before the first request if the value is missing. Inside an `env`
  block, it is needed only there.
- A sign-in belongs in a session, so that its password is read in one place:

```tflw-config fragment
require env ADMIN_EMAIL, ADMIN_PW

session admin
  api POST /auth/login body { email: env(ADMIN_EMAIL), password: env(ADMIN_PW) }
  capture body.token as token
  header "Authorization" is "Bearer {token}"
```

- An address can be replaced from outside too: `api env API_BASE default "http://localhost:4001/v1"`.

### More about waiting and racing

- How long a wait may take is `timeout wait`, in the config or on the step.
- `pause 500ms` waits a fixed time, for the rare test that is about the time itself.
- If each row has to prepare something first, use [`together`](/guide/data-and-hooks#together). What all
  of them need goes into `before file`.
- If there is nothing to look up afterwards, count the answers with
  [`rows`](/guide/data-and-hooks#rows).

### See these in a real project

The [project tflw is tested against](https://github.com/deepak-tuteja/tflw-tests) runs all of them on
every change:

| What | Where |
| --- | --- |
| a feature behind a tag | `tests/cookbook/feature-flag.tflw` |
| picking from an answer | `tests/api/catalog/large-catalog.tflw`, `tests/helpers/find-category.ts` |
| skipping in one environment | `tests/api/identity/secure-local.tflw`, `tests/api/identity/mtls.tflw` |
| rows at the same moment | `tests/api/orders/coupons.tflw`, and with `rows` in `tests/api/identity/auth.tflw` |
| a page already signed in | `tests/mixed/storefront.tflw` |
| every page of a list | `tests/api/catalog/product-query.tflw`, `tests/helpers/paginate.ts` |
| waiting | `tests/api/identity/token-expiry.tflw` |
| a call your app makes | `tests/api/orders/order-webhooks.tflw`, `tests/helpers/webhook-receiver.ts` |
