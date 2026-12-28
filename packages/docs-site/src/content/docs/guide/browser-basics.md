---
scroll: run
---

# Use a page like a person {#browser-testing-interacting-with-a-ui}

Open a page, click, type and read what it says. tflw finds things by the words people see, and waits
until they are there.

## Open a page and use it {#interaction-steps}

Each line does one thing a person would do. The words in quotes are the ones on the page.

```tflw
test "Sam orders coffee"
  open "/order"
  fill field "Name" with "Sam"
  select "Espresso" from field "Grind"
  tick field "Gift wrap"
  click button "Place order"
  expect text "Thank you, Sam" is visible
```

## Say which one you mean {#the-locator-model}

If two things have the same name, tflw doesn't guess. It stops and tells you what it found.

```tflw
test "the blue mug goes away"
  open "/cart"
  click button "Remove"
```

`within` looks inside one part of the page. There, the name fits only once.

```tflw
test "the coffee goes away"
  open "/cart"
  within list "Coffee"
    click button "Remove"
  expect text "Espresso blend" is not visible
```

## Check what the page shows {#waiting-ui-state-assertions}

A check on a page waits up to 5 seconds for it to come true, so you never have to sleep.

```tflw
test "the cart is ready to pay"
  open "/cart"
  fill field "Discount code" with "SPRING"
  expect button "Pay" is enabled
  expect field "Discount code" has value "SPRING"
  expect css "ul[aria-label=Mugs] li" has count 2
```

## Fill in a whole form {#fill-form}

Write the fields as a table. Made-up values work here too.

```tflw
test "a new account"
  open "/account"
  fill form
    | "Name"  | "Sam Okonjo" |
    | "Email" | unique email |
    | "Town"  | "Bristol"    |
  click button "Create account"
  expect text "Welcome, Sam Okonjo" is visible
```

## Answer a dialog {#native-dialogs}

A page can ask "Are you sure?" in a box of the browser. Say what you will answer **before** the click
that opens it.

```tflw
test "an order can be cancelled"
  open "/orders-list"
  accept dialog
  click button "Cancel order"
  expect dialog message equals "Really cancel this order?"
  expect text "Your order is cancelled" is visible
```

## When you need more

### Install a browser

Browser tests use Playwright. Install it once in your project, and let tflw get the browsers:

```sh
npm install -D playwright
npx tflw install-browsers
```

API tests don't need it. Both kinds of step can stand in the same test.

### Everything you can do on a page

```tflw fragment binds=orderId,email
open "/orders/{orderId}"                 # added to the `web` address in your config
click button "Add to cart"
double click button "Row"
right click button "Row"
fill field "Email" with {email}
select "Widget" from field "Size"
tick field "Accept terms"                # a checkbox or a radio button
untick field "Accept terms"
hover button "Menu"
press "Enter"                            # on the page
press "Enter" on field "Search"          # in one field
scroll to button "Load more"
```

Each step waits until it finds its element, for up to 30 seconds. That limit is `timeout browser` in
[your config](/guide/config). If only `timeout step` is set, that one counts.

### How tflw finds things

| Write | Finds |
| --- | --- |
| `button "…"` | a button with this name |
| `text "…"` | something that shows this text |
| `list "…"` | a list with this name |
| `field "…"` | an input: first by its label, then by its placeholder, then by its name for screen readers |
| `css "…"`, `xpath "…"` | whatever the selector finds, for when nothing else fits |

- If a field was not found by its label, the report says so: `field "Search" (resolved via placeholder)`.
- When more than one thing fits, the message lists up to five of them.
- When nothing fits, tflw lists up to five things that come close. For `button "Add to Crat"` you see
  `button "Add to Cart"`, ready to paste. It never clicks one of them by itself. For `css` and `xpath`
  there is no such list.
- [`tflw pick`](/guide/debugging) gives you the right words for anything you click on.

### Give an element a name: `element` {#element}

A selector is the first thing to break when a page changes. Write it once, with a name:

```tflw
element cartCount = css "[data-test=cart-count]"
element checkout = button "Checkout"

test "the badge counts what was added"
  open "/"
  click button "Add to cart"
  within cartCount
    expect text "1" is visible
  click checkout
```

- The name is one word. You can keep all of them in `shared/elements.tflw` and `import` it.
- The report shows what the name stands for: `click button "Checkout"`. A name that doesn't exist is error
  `TF089`.
- `tflw check` tells you when the same selector stands in two or more files. `tflw refactor apply` then
  gives it a name and changes the files.

### More about checks on a page

- Everything you can find can be checked: `expect button "Pay" is enabled`. The
  [list of matchers](/reference/matchers) has them all.
- The 5 seconds are `timeout expect` in your config.
- Only `has count` works on several things at once. Every other check needs exactly one.
- If nothing is there, `is hidden`, `is not visible` and `has count 0` pass.
- The word `is` changes nothing: `not visible` and `is not visible` mean the same.

### More about `fill form`

Each row finds its field like `fill field` does, and has its own line in the report. tflw doesn't check
afterwards that the text is really there. Add an `expect` if you want that.

### `tick`, not `check`

In tflw, `check` is a [check that carries on](/guide/assertions#hard-vs-soft). If you know Playwright or
Cypress, you may write `check field "Accept terms"` to tick a box. tflw stops you there and asks which
one you mean: `tick field "…"`, or `check field "…" is checked`. The same goes for `uncheck`.

### More about dialogs {#an-arming-nothing-ever-uses}

- One `accept dialog` or `dismiss dialog` is for one dialog, in the order you wrote them. If one click
  opens two dialogs, write two lines before it.
- Without such a line, the browser says no to a dialog, and nothing tells you.
- `expect dialog type equals "confirm"` checks the kind: `alert`, `confirm`, `prompt` or `beforeunload`.
  Both checks look at the last dialog of the test, and fail if there was none.
- An `alert` has only one button, so accepting and dismissing it are the same. Check its message, or the
  test proves nothing about it. Check the type of a `confirm`: if somebody turns it into an `alert`,
  nobody is asked any more.
- If a test passes and the dialog never came, tflw warns you, because the line did nothing:

```console
⚠ warning[TF079]: `dismiss dialog` armed the next native dialog and no dialog was raised before
  the test ended — the arming did nothing, and deleting the line would not change what this test
  proves
```

A `beforeunload` dialog may not come in a run without a window, because browsers only show it after a
real person did something.

### A dialog that asks for text {#answering-a-prompt}

Put the answer in the line. Without one, the answer is empty.

```tflw fragment
let colour = "Blue"
accept dialog with {colour}
click button "Set favourite colour"
expect text "Favourite: Blue" is visible
```

Only a `prompt` takes text. For another dialog tflw accepts it, leaves out the text and warns you
(`TF080`). The test can still pass.

### Wait a fixed time: `pause` {#waiting-on-purpose-—-pause}

`pause 500ms` waits half a second and does nothing else. If the page is slow, don't use it:
[`wait until`](/guide/retry-and-polling) goes on as soon as the page is ready. `pause` is for when the
time itself matters, such as a person who stops to read in a [load test](/guide/load-testing).

Every rule in full is in [SPEC.md §9](https://github.com/deepak-tuteja/tflw/blob/main/SPEC.md#9-ui-steps-p89-p26-).
