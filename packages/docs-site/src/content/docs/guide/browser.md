---
top: browser
template: splash
hero: {}
---

# Browser testing

tflw opens a real browser and uses your page the way a person does. You name things by the words on
the screen, so a test keeps working when the page is rearranged.

```tflw
test "a customer can save an order"
  open "/order"
  fill field "Name" with "Sam Okonjo"
  select "Espresso" from field "Grind"
  click button "Save for later"
  expect text "Your order is saved" is visible
```

There is nothing to wait for by hand. Each step waits until the thing it names is ready, and fails
with a clear message if it never is.

## Set it up once

tflw drives the browser with Playwright, which you add to your project:

```sh
npm install -D playwright
npx tflw install-browsers
```

## Mix it with API steps

A browser test and an API test are the same kind of file. One test can prepare data through the API,
use the page, and then check what the server recorded:

```tflw
test "a new order shows up for the customer"
  api POST /orders body { itemId: 2, qty: 1 }
  capture body.id as order
  open "/orders/{order}"
  expect text "Espresso blend" is visible
```
