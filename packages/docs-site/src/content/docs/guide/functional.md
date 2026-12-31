---
top: api
template: splash
hero: {}
---

# API testing {#functional-testing}

A test sends a request and says what the answer should be. It passes or it fails.

```tflw
test "an order can be placed"
  api POST /orders body { item: "Mug", qty: 2 }
  expect status equals 201
  expect body.item equals "Mug"
```

New here? [Write your first test](/guide/first-test) first.

## What do you want to do? {#what-each-chapter-answers}

| I want to | Read |
| --- | --- |
| say what a good answer is | [Check the answer](/guide/assertions) |
| keep a value for the next step, or make one up | [Variables and made-up data](/guide/variables) |
| run a test with many inputs, or prepare and clean up | [Same test, many inputs](/guide/data-and-hooks) |
| wait for something that takes a while | [Wait and try again](/guide/retry-and-polling) |
| stop writing the same steps again | [Reuse steps](/guide/actions) |
| write an `if` or a loop | [What to write instead of if](/guide/patterns) |
| sign a request, as for a webhook | [Signed requests](/guide/signed-requests) |
| sign in | [Sessions & auth](/guide/sessions) |
| set addresses, environments and secrets | [Config & environments](/guide/config) |

## API and page in one test {#one-file-both-halves}

One test can use both. This one makes a product through the API, fills in a form on its page, and asks the
API if the form arrived:

```tflw
import "./shared/create.tflw"

before
  let widgetId = create widget(unique("Widget"), 9.99)

test "the restock form on a catalog page reaches the API" as admin
  open "/catalog/{widgetId}"
  expect text "Notify me when back in stock" is visible

  fill form
    | "Email" | unique email |

  click button "Notify me"
  expect text "We will email you" is visible

  api GET /widgets/{widgetId}/watchers
  expect status equals 200
  expect body.items has count 1

after
  api DELETE /widgets/{widgetId}
```

- `create widget` is an [action](/guide/actions) from another file. `before` and `after` are
  [hooks](/guide/data-and-hooks#the-four-hooks).
- `unique` makes a new value each time, so two runs don't get in each other's way.
- `as admin` signs in once, for the requests and for the page.
  [It works when your app signs in with a cookie](/guide/sessions#a-session-signs-the-browser-in).

The same tests can also [run under load](/guide/performance) and [look for security
problems](/guide/security).

## Where to go next {#where-to-go-next}

- Moving a suite to tflw? Start with [the config](/guide/config) and [sessions](/guide/sessions). That is
  most of the work.
- Something is red? [Run tests and find the fault](/guide/debugging).
- Ready for CI? [Run a whole suite](/runbook/running).

## Write it on a page {#the-same-work-in-the-page}

`tflw ui` opens a page with a form for each request, and shows your checks beside the answer. It writes the
same `.tflw` files, and you see the text before it is saved. See [the page](/ui/).
