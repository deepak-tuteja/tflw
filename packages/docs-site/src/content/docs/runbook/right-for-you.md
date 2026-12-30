# Is tflw right for you?

tflw is one plain language for testing an API, a website, its speed and its security, with one report
for all of them. It is good at some jobs, and other tools are better at others.

## Choose tflw when

- **You test more than one thing.** One file can prepare data through the API, use the page and check
  what the server recorded.
- **Not everybody who reads the tests writes code.** A test reads as a list of steps.
- **You want the reason, not a stack trace.** A failure names the line, what was expected and what
  came back.
- **You don't want to build a report.** Every run already has one.

## Choose something else when

| If this is you | Look at |
| --- | --- |
| Browser automation is the whole job | **Playwright** or **Cypress**. tflw's browser steps run on Playwright and cover less of it |
| Your team already works well with Java and Gherkin | **Karate**. It is mature, and switching has a cost |
| You need a few simple request checks and nothing more | **Hurl**. One file, nothing to install beside it |
| Your tests need real program logic | A test runner in your own language. tflw has no `if` and no loops |

tflw is also **not 1.0 yet**. The language can still change between versions; when it does, the
[changelog](/changelog) says what to do.

## Already have tests?

These pages show the same test in both tools, what each part becomes, what has no equivalent, and
when to stay where you are:

- [Postman](/runbook/from-postman)
- [Bruno](/runbook/from-bruno)
- [Playwright](/runbook/from-playwright)
- [k6](/runbook/from-k6)

You can also keep both. The tools don't get in each other's way, and you can move one test at a time.
