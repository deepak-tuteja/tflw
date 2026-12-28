---
top: report
template: splash
hero: {}
---

# Reports and CI

Every run writes a report. You don't switch it on, and there is no code to add for it.

| File | Who it is for |
| --- | --- |
| `report/report.html` | You. One page with every step, request and answer |
| `report/junit.xml` | Your CI, to show which tests failed |
| `report/results.json` | Your own scripts |

## Run it and read it

```sh
npx tflw run
```

When something fails, the terminal and the report both name the file and the line, what was expected
and what came back. The command ends with an error code, so your CI stops too.

## Secrets stay out

A value you declare as a secret is hidden in the terminal, in the report and in every file above. A
report still holds whole answers and page pictures, so [read what it keeps](/guide/ci-and-reporting#evidence-levels)
before you send one to somebody.
