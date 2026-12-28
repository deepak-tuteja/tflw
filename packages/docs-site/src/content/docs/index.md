---
title: tflw
template: splash
top: home
hero: {}
---

## Why tflw

Compared to writing API tests by hand with `fetch` + a general-purpose test runner:

- **Reporting is built in, not bolted on.** Every step is an event by construction — `report.html`,
  `junit.xml`, and `results.json` all fall out of the same run, with secrets redacted everywhere
  automatically. No logging or capture code to write yourself.
- **Errors read like a compiler's, not a stack trace.** Source line + caret + "did you mean",
  stable `TF0xx` codes you can look up, a conservative unknown-variable checker pass.
- **One language, not several tools glued together.** Sessions, retries, generated test data, and
  data-driven tables are grammar, not helper functions you maintain per project.

Compared to other dedicated tools: if you already have **Karate** working for your team, its
Java/Gherkin ecosystem and maturity are a real reason to stay. **Hurl**'s single-file, no-runtime
`.hurl` scripts are a better fit for simple curl-replacement smoke checks than a full DSL.

Already have tests in another tool? Coming from [Postman](/runbook/from-postman),
[Bruno](/runbook/from-bruno), [Playwright](/runbook/from-playwright) or [k6](/runbook/from-k6): each
page shows the same test in both, what each part becomes, what has no equivalent, and when to stay
where you are.

On the browser side, **Playwright** and **Cypress** remain the right choice if browser automation
is the whole job — tflw's browser steps run on Playwright under the hood, not instead of it. What
tflw replaces is the glue: seeding state over the API, driving the UI, and asserting backend state
afterward, without switching tools or writing a client by hand partway through a test.
