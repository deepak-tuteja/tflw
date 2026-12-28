# Coming from Playwright

If you have Playwright tests, this page shows what each part becomes in tflw, says plainly what has no
equivalent, and ends with one test moved and passing. There is no importer: you move tests by hand, one
at a time, and the two tools can run side by side for as long as you like.

tflw's browser steps run on Playwright, so the browsers, the waiting and the way a control is found
will feel familiar. What changes is the language around them. The Playwright half was checked against
[Playwright's documentation](https://playwright.dev/docs/intro) in December 2026, and the example below
was run with Playwright 1.66.1.

## When to stay with Playwright

- **Browser automation is the whole job.** Playwright can do far more in a browser than tflw can, and
  the tables below say where.
- **Your tests are programs.** Page objects with real logic, custom fixtures and computed steps are
  TypeScript's strength. tflw has no `if` and no loops.
- **You choose files in an upload dialog, check page addresses, or emulate phones.** tflw has no step
  for any of these.
- **You test components,** or run one suite in three browsers at once.

tflw fits when a page is one part of the test: seed data over the API, use the page, then check what
the backend recorded, in one plain file, next to the load tests and security scans of the same service.

## The same test, side by side

Fill in a delivery form and check that the page says so. In Playwright:

```ts
import { test, expect } from '@playwright/test';

test('the town I type is the town the order goes to', async ({ page }) => {
  await page.goto('/order');
  await page.getByLabel('Town').fill('Bristol');
  await page.getByLabel('Grind').selectOption('Filter');
  await page.getByLabel('Gift wrap this order').check();
  await expect(page.getByText('Delivering to Bristol')).toBeVisible();
  await expect(page.getByText('Ground for Filter')).toBeVisible();
  await expect(page.getByLabel('Gift wrap this order')).toBeChecked();
});
```

In tflw:

```tflw
test "the town I type is the town the order goes to"
  open "/order"
  fill field "Town" with "Bristol"
  select "Filter" from field "Grind"
  tick field "Gift wrap this order"
  expect text "Delivering to Bristol" is visible
  expect text "Ground for Filter" is visible
  expect field "Gift wrap this order" is checked
```

`baseURL` becomes the `web` line in `tflw.config`:

```tflw-config
env local default
  api "http://127.0.0.1:4720"
  web "http://127.0.0.1:4720"
```

## What each part becomes

### Finding things

| Playwright | tflw |
|---|---|
| `page.getByRole('button', { name: 'Save' })` | `button "Save"` |
| `page.getByLabel('Email')`, `page.getByPlaceholder('Email')` | `field "Email"`, which tries the label first and the placeholder second |
| `page.getByText('Welcome')` | `text "Welcome"`, matched the same way: part of the text, in any case |
| `page.getByRole('list', { name: 'Basket' })` | `list "Basket"` |
| `page.getByRole('link', { name: 'Terms' })` | **no equivalent** for the role: `text "Terms"` finds it by its words |
| other roles, such as a heading or a tab | **no equivalent**: use its text or a CSS selector |
| `page.getByTestId('buy')` | `css "[data-testid='buy']"` |
| `page.locator('#total')`, an XPath | `css "#total"`, `xpath "//main"` |
| `list.getByRole('button', …)` | `within list "Basket"`, with the steps indented under it |
| `locator.first()`, `locator.nth(2)`, `locator.filter(…)` | **no equivalent**: narrow it with `within`, or with a CSS selector |
| `page.frameLocator('#pay')` | `within frame css "#pay"` |
| a locator kept in a page object | `element total = css "#total"`, shared with `import` |

### Doing things

| Playwright | tflw |
|---|---|
| `page.goto('/order')` | `open "/order"` |
| `locator.click()`, `locator.dblclick()` | `click button "Save"`, `double click button "Row"` |
| `locator.fill('Ann')`, `locator.clear()` | `fill field "Name" with "Ann"`, `fill field "Name" with ""` |
| `locator.check()`, `locator.uncheck()` | `tick field "Gift wrap"`, `untick field "Gift wrap"`. In tflw `check` is a soft assertion |
| `locator.selectOption('Filter')` | `select "Filter" from field "Grind"` |
| `locator.press('Enter')`, `page.keyboard.press('Escape')` | `press "Enter" on field "Search"`, `press "Escape"` |
| `locator.hover()`, `locator.scrollIntoViewIfNeeded()` | `hover button "Menu"`, `scroll to button "Load more"` |
| `locator.dragTo(target)` | `drag text "First" to text "Second"` |
| `locator.setInputFiles('cv.pdf')` | **no equivalent** for a file input. `drop file "./a.pdf" onto css "#dropzone"` works where the page accepts a dropped file |
| `page.on('dialog', d => d.accept())` | `accept dialog`, on the line before the click |
| `page.waitForEvent('popup')` | `switch to new tab`, with the click indented under it |
| `page.waitForEvent('download')` | `download as saved`, with the click indented under it |
| `page.reload()`, `page.goBack()` | **no equivalent**: `open` the address again |
| `page.evaluate(…)` | **no equivalent** |

### Checking things

| Playwright | tflw |
|---|---|
| `await expect(locator).toBeVisible()`, `toBeHidden()` | `expect text "Saved" is visible`, `expect text "Saved" is hidden` |
| `toBeEnabled()`, `toBeDisabled()`, `toBeChecked()` | `is enabled`, `is disabled`, `is checked` |
| `toHaveValue('Ann')` | `expect field "Name" has value "Ann"` |
| `toHaveCount(3)` | `expect css "#basket li" has count 3` |
| `toContainText('Bristol')` on one element | `within css "#to"`, with `expect text "Bristol" is visible` under it |
| `toHaveAttribute('href', '/terms')` | `expect css "a[href='/terms']" is visible` |
| `toHaveURL(…)`, `toHaveTitle(…)` | **no equivalent**: check something only that page shows |
| `toHaveCSS(…)`, `toBeFocused()`, `toMatchAriaSnapshot()` | **no equivalent** |
| `toHaveScreenshot('cart')` | `expect page matches snapshot "cart"`. Every pixel must match: there is no tolerance setting, but `mask` hides the parts that change |
| `expect.soft(…)` | `check text "Saved" is visible` |
| an accessibility check with `@axe-core/playwright` | `expect page has no critical a11y violations`, built in |

### The network

| Playwright | tflw |
|---|---|
| `page.route(url, r => r.fulfill(…))` | `stub GET "**/estimate" respond status 200 body { day: "Friday" }` |
| `page.waitForResponse('**/orders')` | `wait until request to "/orders" was made` |
| `(await response).status()` | `wait until status of request to "/orders" equals 201` |
| `route.abort()`, or changing a real response | **no equivalent** |
| `request.post('/orders', { data })` | `api POST /orders body { itemId: 1 }`, with checks on the answer under it |
| `expect.poll(…)` around a request | `wait until api GET /jobs/1`, with its checks indented under it |

### The suite

| Playwright | tflw |
|---|---|
| `test.beforeEach`, `test.beforeAll` | `before`, `before file` |
| `test.describe` | the file. Tests are not nested; a tag such as `@checkout` groups them |
| `storageState` from a setup project | a [session](/guide/sessions): it signs in over the API, and the browser gets its cookies |
| a fixture or page object method | an [`action`](/guide/actions) |
| a loop that declares one test per row | `with each from "./data/orders.csv"` |
| `test.skip(…)`, `test.only(…)` | `skip` with a reason on the test, and `--only` with its name |
| `retries: 2` in the config | `retry 2`, on each test that needs it |
| `workers: 4` | `--parallel 4`, which runs that many files at once |
| `--shard=1/4` | `--shard 1/4` |
| `projects` for three browsers | `--browser firefox`: one browser per run, so three runs |
| `devices['iPhone 15']`, `locale`, `geolocation` | **no equivalent**. `viewport` in `tflw.config` sets the window's size |
| `trace: 'retain-on-failure'` | always on: a failed browser test keeps its trace and a screenshot |
| `npx playwright codegen` | `npx tflw record /order`, or `npx tflw pick /order` for one locator |
| `npx playwright test --ui` | `npx tflw ui` |
| the HTML and JUnit reporters | always written, to `report/` |

## What works differently

- **No `await`.** Steps run in the order written, each finished before the next starts. The bug where
  a missing `await` lets a check pass cannot be written.
- **The words name what a person sees.** `button "Save"` is a role and a name, and `field "Town"` is a
  label. If two things match, the step fails and lists them, as Playwright's strict mode does.
- **The waiting is the same idea with its own limits.** A step waits up to 30 seconds and an `expect`
  up to 5. Both are [set in the config](/guide/config#timeouts), and `wait until` takes longer for one
  line.
- **A test can use both sides.** `api` and `open` steps mix freely in one test, and a value captured
  from a response can be typed into the page.
- **A sign-in through the page stays in that test.** Sessions sign in over the API, so an app that can
  only be signed in to through its page has to do that in each test, usually with an `action` in
  `before`.
- **There is no JavaScript in a test.** [What to write instead of if](/guide/patterns) shows what to write instead of an
  `if`, and [a helper file](/guide/actions) holds real code when you need it. A helper cannot reach
  the page.

## Move one test today

This ends in a green run in about five minutes, against a small shop that runs on your machine. You
need **Node 22 or newer**. Every command below is run on every change to tflw, as written here.

**1. A directory with tflw in it, the browser, and the shop.**

```sh runbook
mkdir moving-to-tflw && cd moving-to-tflw
npm init -y
npm install -D https://github.com/deepak-tuteja/tflw/releases/download/v0.6.1/tflw-0.6.1.tgz
npm install -D playwright
npx tflw install-browsers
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
test "the town I type is the town the order goes to"
  open "/order"
  fill field "Town" with "Bristol"
  select "Filter" from field "Grind"
  tick field "Gift wrap this order"
  expect text "Delivering to Bristol" is visible
  expect text "Ground for Filter" is visible
  expect field "Gift wrap this order" is checked
EOF
```

**4. Run it.** Add `--headed` to watch it happen.

```sh runbook
npx tflw run tests/moved.tflw
```

```text runbook-output
09:41:07.310   ✓ the town I type is the town the order goes to (289 ms)

09:41:07.310 PASS 1/1 passed · env local · seed 6120 · now 2026-12-26T09:41:07.000Z · 291 ms
…
```

**5. Now one of yours.** In your own project, install tflw the same way, beside Playwright, and run
`npx tflw init`. tflw uses the `playwright` package; if you have only `@playwright/test`, add it at the
same version so both share one browser. Then:

- **The address:** put your `baseURL` on a `web` line of `tflw.config`.
- **Each locator:** find it in the first table. When you are not sure what a control is called, run
  `npx tflw pick` with the page's address and click it.
- **Each action and assertion:** one line each, from the tables above.
- **The sign-in:** if your app signs in over an API, write a [session](/guide/sessions) and add
  `as` with its name to the test.

Run `npx tflw check` as you go. It reads the file without opening a browser, and names the line and the
fix when something is wrong. Then `npx tflw run`.

When it passes, compare it with the Playwright test it came from: break the thing it checks, and see
that both go red.

## Where to read next

- [Browser basics](/guide/browser-basics), and [Advanced browser](/guide/browser-advanced).
- [Sessions](/guide/sessions#a-session-signs-the-browser-in): signing the browser in without the
  login page.
- [CI](/runbook/start/ci): the lines that install the browser and run the suite.
- [Coming from k6](/runbook/from-k6), if you use that too.
