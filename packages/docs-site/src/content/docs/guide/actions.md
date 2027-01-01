---
scroll: run
---

# Reuse steps {#actions-imports-the-js-ts-escape-hatch}

When the same steps turn up in many tests, give them a name and call them. When a step needs real code,
write it in JavaScript.

## Give steps a name

An `action` is a group of steps with a name. It can take values, and `give` hands one back.

```tflw
action add product(name, price)
  api POST /products body { name: {name}, price: {price} }
  expect status equals 201
  capture body.id as id
  give id

test "a new product can be read"
  let id = add product("Filter coffee", 12.50)
  api GET /products/{id}
  expect body.name equals "Filter coffee"
```

## Share it between files

Put the action in a file of its own. `import` that file in every test file that needs it.

```tflw
# shared/orders.tflw
action place order(item)
  api POST /orders body { item: {item} }
  expect status equals 201
  capture body.id as id
  give id
```

```tflw
import "./shared/orders.tflw"

test "an order starts as packing"
  let id = place order("Espresso blend")
  api GET /orders/{id}
  expect body.status equals "packing"
```

## Use your own code

For anything tflw can't work out itself, write a function in JavaScript or TypeScript. Load it with
`use`, and call it like an action.

```ts
// helpers/price.ts
export function withTax(ctx: { env: NodeJS.ProcessEnv }, price: number): number {
  return Math.round(price * 1.19 * 100) / 100;
}
```

```tflw
use "./helpers/price.ts"

test "the price has the tax in it"
  let total = with tax(12.50)
  api POST /products body { name: "Filter coffee", price: {total} }
  expect body.price equals 14.88
```

## Let tflw find what repeats {#finding-extracting-duplication-automatically}

You don't have to look for it yourself. `tflw check` points out steps that look the same in several
tests, and can turn them into an action for you.

```tflw
test "Sam sees the products"
  api POST /login body { email: "sam@example.com" }
  expect status equals 200
  expect body.accessToken matches "^tok_"
  api GET /products

test "Ana sees the categories"
  api POST /login body { email: "ana@example.com" }
  expect status equals 200
  expect body.accessToken matches "^tok_"
  api GET /categories
```

```sh
npx tflw check
```

## When you need more

### More about names {#keywords-never-take-a-name-away-from-you}

- A name can have several words. In JavaScript, `with tax` is the function `withTax`.
- You can use tflw's own words too. `run` means something in a load test, and this still works, because
  a call always has `(` after its name. A word added to tflw later can't break an action you already
  have.

```tflw
action run checkout(orderId)
  api POST /orders/{orderId}/checkout
  expect status equals 201

test "an action with one of tflw's words in its name"
  run checkout("order-1")
```

### More about your own code

- The function gets a `ctx` first, with the environment variables in `ctx.env`, and then your values.
- What it returns is a value like any other, so you can check it: `expect {total} equals 14.88`.
- If it throws an error, the step fails with that message.

### `check` inside an action {#check-propagates-as-soft-through-an-action}

A failed [`check`](/guide/assertions#hard-vs-soft) in an action counts as if it stood in the test. The
steps after it still run, and the test fails at the end.

### Not inside a session

A `session` can't call an action or your own code. Use plain `api` steps there. Otherwise tflw says
`unknown call`, even if the same call works in a test in that file.

### An action can't call itself {#an-action-can-t-call-itself}

There is no `if` in tflw, so such a call would never end. `tflw check` refuses it, also when the way
back goes through another action or file:

```console
error[TF044]: this call completes a cycle: `retry login → retry login`
 --> login.tflw:2:3
  |
2 |   retry login()
  |   ^^^^^^^^^^^^^
  |
  = help: tflw has no conditionals, so an action that calls itself has no exit — extract
          the steps that should run once into a second action
```

When other files are part of it, the error points at the call in **your** file, the one you can change:

```console
error[TF044]: this call enters a cycle: `a → b → a`
 --> checkout.tflw:4:3
  |
4 |   b()
  |   ^^^
  |
  = help: `b` is imported from "./shared/orders.tflw" and calls `a` — tflw has no
          conditionals, so an action that can reach itself has no exit; break the chain
          here or in that file
```

If tflw can't read the imported file during the check, the run stops at the second call instead:

```console
✗ t (1 ms)
    action "a" failed: this call completes a cycle: `a → b → a` — an action that reaches itself never terminates
    at checkout.tflw:4, called from checkout.tflw:7
```

To do something many times, use [a table](/guide/data-and-hooks) or a [load test](/guide/load-testing).

### What `refactor apply` changes

`tflw refactor apply RF001` writes the action into a new shared file and replaces the steps with a call
to it. `RF001` is the name in the hint.

- tflw looks for three or more steps in a row, in the tests themselves.
- Steps with `let` or `capture` can be part of it. If a test reads one of those values later, the action
  ends with `give` and the call keeps the value: `let id = post orders("Widget")`. An action gives back
  one value, so steps that make two values a test reads later are left alone.
- It only touches steps that are the same, or differ in a value. That value becomes one of the action's
  inputs.
- A step that uses a value only one test has is left alone.
- The hint is advice. It never makes `tflw check` fail.
- Run `tflw check` and `tflw run` afterwards.

### Give it a better name

The name in a hint is tflw's guess. Change it in every file at once:

```sh
npx tflw refactor rename "post orders" "place an order"
```

It works for an `element` too. Comments and test names keep their words.

Every rule in full is in [SPEC.md §8](https://github.com/deepak-tuteja/tflw/blob/main/SPEC.md#8-actions-imports-element-aliases-p2-p1718-)
and [§11](https://github.com/deepak-tuteja/tflw/blob/main/SPEC.md#11-js-escape-hatch-p11-).
