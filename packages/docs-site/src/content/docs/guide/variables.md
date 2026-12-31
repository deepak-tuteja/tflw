---
scroll: run
---

# Variables and made-up data {#variables-generators-expressions}

Give a value a name and use it wherever a value can go. tflw can also make values up, so a test
never depends on what is already in your database.

## Give a value a name

`let` names a value. Put the name in braces to use it: in a request, in a check or inside a text.

```tflw
test "a product keeps its price"
  let price = 12.50
  api POST /products body { name: "Filter coffee", price: {price} }
  expect status equals 201
  expect body.price equals {price}
```

## Keep something from the answer {#capture-vs-let}

`capture` takes a value out of the last answer, for the next request. If the value isn't there, the
test fails.

```tflw
test "a new product can be read back"
  api POST /products body { name: "Filter coffee" }
  capture body.id as id
  api GET /products/{id}
  expect body.name equals "Filter coffee"
```

## Make up a value {#unique-vs-random #every-form-and-what-each-is-for}

`unique` never gives the same value twice, so names and emails don't clash. `random` picks a value,
and the report tells you which one.

```tflw
test "a product with made-up details"
  let name = unique("Mug")
  let owner = unique email
  let qty = random number 1 to 20
  let colour = random of "red", "blue", "green"
  api POST /products body { name: {name}, owner: {owner}, qty: {qty}, colour: {colour} }
  expect status equals 201
```

## Work with dates and sums {#expressions}

Add days to `today`, hours to `now`, and calculate with numbers. `format` writes a date the way your
API wants it.

```tflw
test "a table is booked three days ahead"
  let day = format today + 3 days as "yyyy-MM-dd"
  let total = 4 * 45.50
  api POST /bookings body { from: {day}, total: {total} }
  expect status equals 201
  expect body.from equals {day}
```

## Check a value you kept {#asserting-on-a-value}

A name can stand on the left of a check too. Here it proves that the second token is a new one.

```tflw
test "a refresh gives a new token"
  api POST /login body { email: "sam@example.com" }
  capture body.accessToken as first
  api POST /refresh
  capture body.accessToken as second
  expect {second} not equals {first}
```

## When you need more

### Every kind of made-up value

| Write | When |
| --- | --- |
| `unique("Widget")` | a name you will look for later and that must not clash |
| `unique email`, `unique number`, `unique uuid`, `unique like "AB-####"` | the same promise, in another form |
| `random string 12` | you need 12 characters and don't care which |
| `random uuid` | an id the service stores and gives back |
| `random password 16` | a password that must meet the usual rules |
| `random number 1 to 20`, `random decimal 5 to 50` | a number in a range |
| `random of "red", "blue"` | the field accepts only certain words |
| `random like "SKU-####-??"` | the value has a shape: `#` is a digit, `?` is a letter |
| `random date in past` | a date before now. Also `in future`, and `between` one date `and` another |

The [list of generators](/reference/generators) has every form. A random date is a date, not a text, so
write it out with `format` if the API wants `2031-03-14`:

```tflw
test "a room can be booked on any day in the coming year"
  let when = random date between today + 30 days and today + 365 days
  let day = format {when} as "yyyy-MM-dd"
  api POST /bookings body { room: "oak", date: {day} }
  expect status equals 201
  expect body.date equals {day}
```

### Get the same values again

Every made-up value is in the report, such as `qty = 100 (random)`. To run again with the same ones,
copy the seed and the time from the last line of the run:

```sh
npx tflw run --seed 42 --now 2027-03-01T09:00:00Z
```

- `random` follows the seed, and does not change with the clock. When a test is
  [retried](/guide/retry-and-polling), it gets the same random values again.
- `unique` follows the clock, and does not change with the seed. A retry gets new values, so it cannot
  clash with what the failed attempt created. So use `random` for a value that must be the same in
  every attempt.
- Two runs don't clash either, because the time of the run is part of every `unique` value. One
  exception: `unique like` with a short pattern can repeat a value from an earlier run.
- If you fix `--now`, two runs make the same `unique` values. When your database keeps its data between
  runs, fix the seed only.
- `today` and `now` come from one clock for the whole run: the real time, or the one you gave.

### Checking a name: the braces are needed {#what-means}

- `expect total equals 5` is an error. Write `expect {total} equals 5`. Words like `text`, `status` and
  `button` already mean something in a check, so tflw asks you to be clear.
- Only a name can be checked. `expect 2 equals 2` is not allowed. For a sum, name it first:
  `let sum = {a} + {b}`.
- Paths, `any` and `all` work as they do on an answer. The whole path goes inside the braces:

```tflw fragment
capture body.items as items
expect {items[0].price} is greater than 0
expect all {items.price} is greater than 0        # not `{items}.price`
```

Braces have one other meaning. `{ id: 1 }`, with a colon, is an object. `{stock}` is always the value
named `stock`, and never short for `{ stock: stock }`.

```tflw fragment binds=stock
expect body.stock equals {stock}
expect body matches subset { id: 1 }
```

### `let` or `capture`?

`let` is for a value your test decides, so it can't be missing. `capture` is for a value from the
system you test, and it fails when the value isn't there. `capture {orderId} as savedId` is refused,
because it reads nothing from the system. Write `let savedId = {orderId}`.

### Change a value: encode, count, join {#value-transforms}

```tflw
test "a text in base64, hex and a web address"
  let token = base64 encode("hello")
  let decoded = base64 decode({token})
  let hexToken = hex encode("hello")
  let urlSafe = url encode("a b")
```

`length of` counts a list or a text, and `joined with` makes one text from a list:

```tflw
test "a list's length, and the list as one text"
  api GET /orders
  capture body.ids as ids
  let count = length of {ids}
  let csv = {ids} joined with ","
  api GET /orders/summary?ids={csv}
  expect body.count equals {count}
```

`length of {ids} + 1` is the length plus one. A list you join may hold texts and numbers. `joined with`
is worked out last.

### What a value can't do

You can use `+ - * /` on numbers, add time to dates or take it away (`now - 2 hours`), and put names into texts: `"Order {id} for {name}"`.
There is no `+` for texts, because `"{first}{last}"` does that. There is no `if`, no loop and no
`and`/`or`. See [what to write instead](/guide/patterns), or [write a helper](/guide/actions).

Every rule in full is in [SPEC.md §7](https://github.com/deepak-tuteja/tflw/blob/main/SPEC.md#7-variables-data--expressions-p19-p2125-).
