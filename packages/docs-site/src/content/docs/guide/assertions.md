---
scroll: answer
---

# Check the answer {#assertions-in-depth}

A check names a part of the answer and says what it should be. If it isn't, tflw shows you both.

The samples on this page all look at the answer to one request:

```tflw
test "two kinds of coffee in one basket"
  api POST /baskets body { lines: [{ itemId: 1, qty: 2 }, { itemId: 2, qty: 1 }] }
  expect status equals 201
```

## Check one value {#the-everyday-matchers}

Name the part you want, then say what it should be. Use dots to go deeper, and `[0]` for the first
item in a list.

```tflw fragment
expect status equals 201
expect body.total equals 3650
expect body.lines[0].name contains "coffee"
expect duration is less than 500ms
```

## Check a list {#array-quantifiers}

Count it, or ask about its items. `any` needs one item that fits. `all` needs every item to fit.

```tflw fragment
expect body.lines has count 2
expect any body.lines.name contains "Espresso"
expect all body.lines.qty is greater than 0
```

## Check a few fields at once {#partial-object-matching}

List only the fields you care about. Anything else in the answer is ignored.

```tflw fragment
expect body matches subset { currency: "GBP", discount: 0 }
```

## Say what must not be true

Put `not` in front of the comparison. A spelling mistake can't slip through: a field that isn't there
fails, with or without `not`.

```tflw fragment
expect body.discount not equals 5
expect body.totl not equals 0
```

## See every problem in one run {#hard-vs-soft}

`expect` stops the test at the first problem. `check` notes the problem and carries on, and the test
still fails at the end.

```tflw fragment
check body.currency equals "EUR"
check body.total equals 3600
```

## When you need more

### Everything a check can look at {#what-an-assertion-can-see}

| Write | To check | Example |
| --- | --- | --- |
| `status` | the status code | `expect status equals 201` |
| `duration` | how long the request took | `expect duration is less than 500ms` |
| `header "<name>"` | one header | `expect header "content-type" contains "json"` |
| `body`, `body.<path>` | the JSON answer, or a part of it | `expect body.items[0].price equals 9.99` |
| `body text` | the answer as plain text: HTML, XML and so on | `expect body text contains "healthy"` |
| `body csv`, `body csv[0].name` | a CSV file, or one of its cells | `expect body csv[0].name equals "Widget"` |
| `body pdf text` | the words in a PDF | `expect body pdf text contains "Invoice"` |
| `body bytes` | the untouched bytes, for pictures and other files | `expect body bytes has count 1024` |
| `request` | whether the request got through at all | `expect request fails` |

- A JSON path on an answer that is not JSON fails, and the message points you to `body text`.
- `body csv` works with every comparison, and with `any` and `all`. A row with too many or too few
  cells is an error that names the row.
- `body pdf text` puts each line on its own line and an empty line between pages. It reads simple PDFs.
  One it cannot read is an error, never an empty text.
- `body bytes` takes two comparisons only: `has count`, for the size, and `matches file`.

### Every comparison

- `equals` compares the whole value, objects and lists included.
- `contains` looks inside a text, or for an item in a list.
- `matches "<pattern>"` looks for a [regular expression](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions)
  anywhere in a text, so `matches "json"` accepts `application/json; charset=utf-8`. Use `^` and `$` to
  fix the ends.
- `has count 3`, `has count at least 1` and `has count at most 5` count a list, bytes, or the
  matching elements on a web page.
- `is empty` and `is not empty` work on a text, a list or an object.
- `is greater than` and `is less than` compare numbers and durations.

`is` is optional and changes nothing: `is not visible`, `not is visible` and `not visible` mean the
same. The [list of matchers](/reference/matchers) has them all, with examples. It is a fixed list. For a
rule of your own, [call a helper in JavaScript](/guide/actions). Every rule in full is in
[SPEC.md §6](https://github.com/deepak-tuteja/tflw/blob/main/SPEC.md#6-assertions-p1316-).

### Field names with spaces, dashes or numbers {#keys-that-are-not-bare-words}

Put the name in quotes. `body."0"` is a field called `0`, and `body[0]` is the first item in a list.

```tflw fragment
api GET /products
expect body."content-type" equals "application/json"
expect body."0".name equals "Widget"
expect body.items[0]."unit price" is greater than 0
```

The same spelling works wherever a path does, such as when you keep a value for later:

```tflw fragment
api GET /products
capture body."content-type" as ct
log "served as {ct}"
```

### Missing values, null and empty lists

- `null` counts as there. Check it with `equals null`: it is not `is empty`, and not `is not empty`.
- A field, header or element that is missing fails the check, and the message says it is missing. The
  one exception is `not is visible`, which passes when the element is not on the page.
- `all` on an empty list fails, because nothing was checked. If the list should be empty, write
  `has count 0`.
- `all … not …` passes on an empty list, because no item breaks the rule. The report says there was
  nothing to check.

### More about checking a few fields

`matches subset` goes into objects inside objects. A list inside must match in full. It works with `any`
and `all`. When it fails, tflw shows only the fields that are missing or different.

```tflw fragment
expect body matches subset { type: "about:blank", title: "Unprocessable Entity", status: 422 }
```

### Compare with your OpenAPI file {#contract-validation-against-a-real-openapi-document}

tflw checks the answer against a schema named in your OpenAPI file:

```tflw fragment binds=productId
api GET /products/{productId}
expect body matches schema "ProductResponseDto" from "/openapi.json"
```

- The address is a full one, or a path on your default `api` service.
- tflw fetches the file once per run, also with `--parallel`. `$ref`s to other schemas in it are
  followed. The check itself is done by ajv, a widely used JSON Schema checker.
- [`allow hosts`](/guide/config) applies to this request too.
- `not matches schema` checks that the answer does **not** fit.

### Compare a file byte for byte {#comparing-a-binary-body-to-a-file}

For pictures, PDFs and other files:

```tflw fragment
api GET /receipts/latest
expect status equals 200
expect body bytes matches file "./receipt.png"
```

You can keep the bytes and compare them after other requests, to check that what went up comes back the
same:

```tflw fragment
api GET /receipts/latest
capture body bytes as receipt

api POST /receipts body { note: "re-filed" }
expect status equals 201

expect {receipt} matches file "./receipt.png"
```

`matches file` is one of the few comparisons that work on a value you kept.

### A request that should not get through {#connection-failure-assertions}

A bad certificate, an unknown address, a refused connection or a host that
[`allow hosts`](/guide/config) blocks normally stops the test. To check that it happens, say so right
after the request:

```tflw fragment
api GET /health
expect request fails matching "certificate"
```

- `request fails` accepts any reason. `matching` also checks the reason. `request connects` is the
  opposite, and `not connects` means the same as `fails`.
- It applies only to the request just above it. Every other request still stops the test when it cannot
  connect.
- Do not mix it with checks of `status`, `header`, `body` or `duration` on the same request. It does not
  work inside `wait until api`, and there is no value to capture.

### `check` inside an action

A failed `check` in an [action](/guide/actions) counts the same as one in the test itself: the test
carries on and fails at the end.

### Very long values in messages {#failure-message-size}

A message shows at most 2000 characters of what was expected and of what came back. `report.html` has
the full answer.
