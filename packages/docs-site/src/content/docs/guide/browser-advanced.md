---
scroll: run
---

# Tabs, files, dialogs and more {#browser-testing-advanced-scenarios}

Some pages open a new tab, take a file, or need a moment. This is how to test those, and how to look at
what the page does behind the screen.

## Follow a link into a new tab {#frames-tabs-downloads-drag-drop}

Put the click under `switch to new tab`. The steps after it happen in the new tab.

```tflw
test "the terms open in a new tab"
  open "/help"
  switch to new tab
    click text "Read our terms"
  expect text "within 30 days" is visible
```

## Download a file, drop a file

`download as` gives you the name of the file. `drop file` brings one from your project.

```tflw
test "papers in and out"
  open "/files"
  download as file
    click text "Download invoice"
  expect {file} equals "invoice-1042.pdf"
  drop file "./receipt.png" onto css "#zone"
  expect text "Got it: receipt.png" is visible
```

## Wait for the page {#what-a-wait-until-can-wait-for}

A normal check waits 5 seconds. `wait until` waits up to 30, or as long as you say.

```tflw
test "the import finishes"
  open "/import"
  wait until button "Next" is enabled timeout wait 2m
  expect text "248 products are ready" is visible
```

## See what the page asked for {#network-observation-stub-mocking}

You can check the requests the page sends itself. With `stub` you answer one of them, here to see what
happens when a payment fails.

```tflw
test "a failed payment is explained"
  open "/checkout"
  expect status of request to "/delivery" equals 200
  stub POST "/payments" respond status 500 body { error: "down" }
  click button "Pay"
  expect text "Payment is not possible right now" is visible
```

## Check that everyone can use it {#accessibility}

One line looks for problems that keep people out: text that is too pale, or a field without a label.
`a11y` is short for accessibility.

```tflw
test "the newsletter form works for everyone"
  open "/newsletter"
  expect page has no a11y violations
```

## When you need more

### More about tabs and frames

```tflw fragment
switch to new tab
  click text "Open in new tab"
expect text "Second tab" is visible
switch to tab 1                          # counted in the order they were opened
close tab                                # goes back to the tab before

within frame css "#payment-frame"        # a page inside the page, such as a payment form
  click button "Pay"
```

tflw starts to wait for the new tab before the click, so a fast one is not missed. The same goes for a
download.

### Drag and drop

```tflw fragment
drag text "First item" to text "Second item"
drop file "./receipt.png" onto css "#dropzone"
```

This works on pages that use the browser's own drag and drop (`dragstart`, `dragover` and `drop`). The
page gets the real bytes of the file.

### Something must stay away: `for 2s` {#asserting-a-negative-wait-until-for-duration}

`wait until text "Error" is not visible` passes at once, even if the error comes a moment later. Say how
long it has to stay true:

```tflw fragment
wait until text "Error" is not visible for 2s
```

- If the error shows up, the two seconds start again.
- A failure tells you how close it came: `longest unbroken hold 1900ms of 2000ms`.
- The time after `for` must be shorter than the whole wait, or tflw refuses it.
- It is for pages only. To watch an API over time, use a [load test](/guide/load-testing).

### Give one wait more time {#one-slow-wait-timeout-wait-duration-on-the-step}

```tflw fragment
wait until text "Import complete" is visible timeout wait 10m
wait until css "#results li" has count 50 timeout wait 5m
wait until api GET /jobs/latest timeout 5s timeout wait 5m
  expect body.status equals "done"
```

- It stands at the end of the line. A longer limit in your config would make every other failing wait
  slow too.
- On an API wait, `timeout` is for one request, and `timeout wait` is for all of them together.
- `wait until` always stops the test when it fails. There is no softer form, like `check`.

### What `wait until` can wait for

It looks again and again, so it needs something that can change while the test stands still:

```tflw fragment
wait until button "Submit" is enabled                     # something on the page
wait until page has no critical a11y violations           # how easy the page is to use
wait until request to "/api/cart" was made                # a request the page sends
wait until status of request to "/api/cart" equals 200    # and its answer
```

An API answer you already have never changes, so this needs to ask again:

```tflw fragment
wait until api GET /jobs/1
  expect body.state equals "done"
```

For the same reason you can't wait for a value you kept in a name, or for `matches snapshot`. Wait for
the page first, and then compare the picture.

### More about requests and `stub`

- `request to "/api/orders"` finds a request with this text in its address. If there are several, it takes
  the one that finished last. Add `with method "POST"` to be exact.
- You can check `status`, `header`, `body`, `body.total` and `body text` `of request to "…"`, and that it
  `was made`.
- `stub` lasts until the end of the test. Use it for something you don't own, such as a payment company.
  Don't replace the thing you want to test.

### More about "for everyone"

- The check is done by [axe-core](https://github.com/dequelabs/axe-core), on the page as it is at that
  moment. It tries again for 5 seconds, so a page may finish loading.
- `has no serious a11y violations` looks for serious problems **and worse**. The steps are `minor`,
  `moderate`, `serious` and `critical`.
- A failure shows up to five problems.
- It also works on a page with a strict Content-Security-Policy, and doesn't change that policy.

### Notice when a page looks different {#visual-regression}

```tflw fragment
open "/checkout"
expect page matches snapshot "checkout-page" mask css ".timestamp" mask css ".order-id"

click button "Add to cart"
expect list "Cart items" matches snapshot "cart-badge"
```

- tflw compares a picture of the page, or of one part, with one you saved before. They must be the same,
  to the last pixel.
- `mask` covers something that always changes, such as a time. Use the same `mask` lines each time.
- `tflw run --update-snapshots` saves the new picture, when the change is what you wanted. The report
  shows before, after and the difference.
- The pictures are in `snapshots/<file>/<test>/<name>.png`. Keep them in git.
- A picture belongs to one system and one browser version. On another one the check fails right away,
  because the letters look a little different there. Which one it belongs to is in the
  `<name>.platform.json` beside it, so keep that in git too.

### Pictures and recordings {#evidence-screenshots-playwright-trace}

- `screenshot "before payment"` takes a picture of the page.
- When a step fails, tflw takes one by itself.
- A failed attempt also has a trace: a recording of the page, its requests and its messages. With `retry`,
  every attempt has one. Open it with `npx playwright show-trace <path>`.
- They are in `report/assets/`. Small pictures are inside the report itself.

### Another browser

`tflw run --browser firefox` uses Firefox, and `webkit` the engine of Safari. Without it, tflw uses
Chromium. One run uses one browser, so for several, start one CI job for each. `--headed` shows the
window. `viewport 1280 720` in your config sets its size.

Every rule in full is in [SPEC.md §9](https://github.com/deepak-tuteja/tflw/blob/main/SPEC.md#9-ui-steps-p89-p26-).
