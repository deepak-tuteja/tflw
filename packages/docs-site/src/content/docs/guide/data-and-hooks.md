---
scroll: run
---

# Same test, many inputs {#data-driven-tests-hooks}

Write a test once and run it with every line of a table. You can also set things up before a test, and
clean up after it.

## Run a test once for each row {#data-driven-tests}

Put a table under `with each`. Each row is a test of its own in the report. The column names work as
values, in the test's name too.

```tflw
with each
  | role    | email        |
  | "admin" | unique email |
  | "guest" | unique email |
test "invite a {role}"
  api POST /invites body { role: {role}, email: {email} }
  expect status equals 201
```

## Take the rows from a file {#rows-from-a-file}

A CSV or JSON file works like a table. Numbers in it are numbers in your test.

```csv
# data/products.csv
name,price
"Coffee, dark roast",9.99
Filter papers,3.50
```

```tflw
with each from "./data/products.csv"
test "add {name}"
  api POST /products body { name: {name}, price: {price} }
  expect status equals 201
  expect body.price equals {price}
```

## Set up before, clean up after {#the-four-hooks}

`before` runs before each test in the file, and `after` runs after each one. What `before` names, the
test and `after` can use.

```tflw
before
  api POST /products body { name: unique("Mug") }
  capture body.id as id

test "a new product can be read"
  api GET /products/{id}
  expect body.name contains "Mug"

after
  api DELETE /products/{id}
```

## Make one thing for all tests {#what-a-hook-can-hand-to-a-test}

`before file` runs once, before the first test. Every test in the file can read what it made, and none
can change it.

```tflw
before file
  api POST /products body { name: "House blend" }
  capture body.id as blend

test "the blend can be read"
  api GET /products/{blend}
  expect status equals 200

test "the blend has a name"
  api GET /products/{blend}
  expect body.name equals "House blend"
```

## Send the rows at the same moment {#concurrently}

Three people want the last mug. `concurrently` runs the rows at once, and the test after them checks
who got it.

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

### All four hooks

| Hook | Runs |
| --- | --- |
| `before file` | once, before the first test of the file |
| `before` | before every test |
| `after` | after every test |
| `after file` | once, after the last test |

There is no `before each`: `before` is that already.

### What a hook shares with the tests

- `before`, the test and `after` share their values.
- What `before file` made can be read by every test, every row, `before`, `after` and `after file`. Each
  test gets its own copy, so nothing a test names reaches another test.
- You can't use the same name again in a test, with `let`, `capture` or a column. That is error `TF091`,
  because the name would mean two things.
- `after file` can read what `before file` made, so it can clean up. It can't see what a test named.
- Share something that many tests only look at. If a test changes something, let that test make its own.
  Then the tests can run in any order, or at the same time.

### Two hooks of the same kind {#two-hooks-with-the-same-label}

They run in the order you wrote them, and share their values:

```tflw
before file
  let region = "eu-west"

before file
  api POST /warmup body { region: {region} }
  expect status equals 200

test "the service is ready"
  api GET /health
  expect status equals 200
```

### More about tables

- A cell can hold any value you can write in a test. A made-up value is made again for each row, so two
  rows get two different emails.
- Two columns can't have the same name (`TF072`). The second one would hide the first.

### More about files {#what-the-checker-catches-and-what-the-run-catches}

- In a CSV file, put quotes around a text that has a comma in it, and write `""` for a quote. A JSON file
  is a list of objects.
- `with each from "…" concurrently` sends the rows of a file at once.
- A file with no rows is an error (`TF099`), because the test would never run.
- A missing file is only a warning (`TF043`) from `tflw check`. A hook or an earlier step may still
  create it.
- `tflw check` doesn't look at the columns of a file. If you misspell one, the run tells you:
  ``unknown table column "nmae" … did you mean `name`?``
- A row with too many or too few cells stops the run, with the row's number and both counts.

### More about rows at the same moment

- Any row may win, so each one only checks that the server didn't break. Check the result **afterwards**,
  in the next test.
- Each row keeps its own hooks and its own line in the report, in the order of the table. If one fails,
  the others still finish.
- With only one row, `concurrently` is an error (`TF090`).
- It is about the rows of one table. `parallel` on a test runs it beside the tests next to it, and
  `--parallel 4` runs four files at once.

### Prepare first, then all at once: `together` {#together}

Often each row has to prepare something, such as filling a cart. That takes some rows longer than
others. At `together` they wait for each other, and then all go on at the same moment:

```tflw
before file
  api POST /coupons body { code: unique("RACE"), usageLimit: 1 }
  capture body.code as coupon

with each concurrently
  | shopper |
  | "a"     |
  | "b"     |
  | "c"     |
test "{shopper} redeems the last use"
  api POST /cart/items body { sku: "A-1" }
  together
  api POST /cart/checkout body { couponCode: "{coupon}" }
  expect status is less than 500

test "the coupon was used once"
  api GET /coupons/{coupon}
  expect body.used equals 1
```

A row that fails before `together` doesn't hold up the others, and the report says how many went on.
`together` works only in a `with each concurrently` test, and not inside another block (`TF092`).

### Count the rows' answers: `rows` {#rows}

Sometimes there is nothing to look up afterwards. Then count the answers, in a `rows` block right under
the test:

```tflw
before file
  let raceEmail = unique email

with each concurrently
  | n |
  | 1 |
  | 2 |
  | 3 |
  | 4 |
  | 5 |
test "register attempt {n}"
  together
  api POST /auth/register body { email: {raceEmail}, password: "Passw0rd!" }
  expect status is less than 500
rows
  expect exactly 1 row status equals 201
  expect 4 rows status equals 409
```

- You can write `exactly 3`, `3`, `at least 3`, `at most 3`, `no` or `every`.
- It looks at the last answer of each row, or at a value the row named, such as `{total}`.
- It runs once, after the last row, and has its own line in the report, with the rows that fitted.
- It needs a `with each` table (`TF095`), and can't look at a web page, because the pages are closed by
  then (`TF096`).

Every rule in full is in [SPEC.md §4](https://github.com/deepak-tuteja/tflw/blob/main/SPEC.md#4-tests--structure-).
