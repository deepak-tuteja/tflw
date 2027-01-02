# Changelog

The extension's own changes. tflw's are in the repository's
[`CHANGELOG.md`](https://github.com/deepak-tuteja/tflw/blob/main/CHANGELOG.md); the extension
starts the `tflw lsp` your project installs, so most of what it can do arrives there.

## 0.6.3 — 2027-01-02

No change to the extension itself. With tflw 0.6.3, **Extract into action** keeps the step after the ones it
moves.

## 0.6.2 — 2027-01-01

- **`minimatch` 11.0.31 is bundled**, for a moderate advisory in the version before it.

## 0.6.1 — 2026-12-27

No change to the extension itself. With tflw 0.6.1 it no longer underlines `… of request to "…"` in a
browser test that has no `api` step.

## 0.6.0 — 2026-12-26

- **A failure opens the check that failed.** When that check is inside an action, it used to open the
  line that called it. The message now names the call too.
- **A failing sign-in opens `tflw.config`**, where the session is written, and not the same line number
  of the test.

## 0.5.0 — 2026-12-24

The first release, installed from the `.vsix` on tflw's
[GitHub release](https://github.com/deepak-tuteja/tflw/releases) of the same version.

- **VS Code 1.91 or later.**
- **The Test Explorer.** Every `.tflw` file in the workspace and its tests. Run a file, a test or
  the previous run's failures; each test's verdict shows where it is written, a failure at the
  step that failed, and the run's `report.html` is linked from its output. The ▶ lenses above a
  test run through it.
- **An outline, references and folding.** Tests, actions, elements and hooks in the Outline view
  and the breadcrumbs, `tflw.config`'s envs and sessions likewise; *Find All References* over the
  file and, for an action, session or element, every file that uses it; every block folds.
- **Code actions.** *Extract into action* and *Extract into element* for each reuse hint
  `tflw check` prints, writing exactly what `tflw refactor apply` writes; a quick fix for every
  diagnostic that says *did you mean*.
- Highlighting, diagnostics, hover, go to definition, completion, rename, signature help,
  semantic colours and format-on-save, for `.tflw` files and `tflw.config`.
