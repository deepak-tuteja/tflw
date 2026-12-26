# tflw for VS Code

Language support for **testFlow** — an external DSL for API, browser and load testing, written in
`.tflw` files and run by the [`tflw`](https://www.npmjs.com/package/tflw) CLI.

```tflw
test "a customer can check out"
  api POST /login { "email": "{email}", "password": env(PASSWORD) }
  expect status equals 200
  capture token from body.accessToken

  open "/cart"
  click button "Checkout"
  expect text "Order confirmed" is visible
```

## What it does

- **Syntax highlighting** for `.tflw` files and `tflw.config`, including semantic token scopes so
  captures, env references and matchers stay distinguishable from ordinary strings. The two are
  separate dialects and are highlighted as such — `tflw.config`'s declaration-only vocabulary
  (`allow hosts`, `cert`/`key`, `evidence`, `redact`, `oauth2` and the rest) is coloured there and
  left alone in test files, where the same words are ordinary identifiers.
- **Inline diagnostics** from a real Language Server — the same checker the CLI runs, so an editor
  squiggle and a `tflw check` failure are never two different opinions. Every diagnostic carries its
  `TF0xx` code and the same teaching hint the terminal prints.
- **Completion, hover, signature help and rename**, plus **go-to-definition** that follows a
  `capture`/`let`/parameter binding to where it came from, a `session` reference into `tflw.config`,
  and an `action` call into the file that `import`s or `use`s it.
- **Unsaved buffers work too.** A new, never-saved tab gets highlighting, diagnostics, hover,
  completion, signature help and in-file rename. What it cannot get is anything that needs a
  location on disk — the `session` and service names declared in your `tflw.config`, `import`
  resolution, and go-to-definition or rename *across* files — because a file with no path has
  nothing to resolve `./shared/orders.tflw` against. Save it into your project and those light up.
- **Rename checks the name.** A replacement has to be a name the language accepts — starting with a
  letter or `_`, continuing with letters, digits or `_` — and you get told why if it isn't, instead
  of a rename that silently leaves the file unparseable. tflw's keywords are contextual, so
  `status`, `let` and `expect` are all legal variable names and are not refused.
- **Your tests in the Test Explorer.** Every `.tflw` file in the workspace and the tests in it. Run
  a file, one test, or *tflw: Re-run the failing tests*; each verdict shows beside the
  test, a failure at the step that failed with tflw's own message, and the run's `report.html` is
  linked from its output. The ▶ *Run test* / *Run file* lenses above every `test` run through the
  same explorer, with your project's own `tflw` binary.
- **An outline, references and folding.** Tests, actions, elements and hooks in the Outline view and
  the breadcrumbs (and `tflw.config`'s envs and sessions); *Find All References* across every file
  that imports an action or names a session or element; every block and every run of comments
  folds.
- **Refactors and quick fixes.** Each reuse hint `tflw check` prints is a code action — *Extract
  into action* or *Extract into element* — and it writes exactly what `tflw refactor apply` would.
  A diagnostic that says *did you mean `expect`?* offers that change as a quick fix.
- **Snippets** for the shapes worth not retyping: a `test` skeleton, an `expect`, a `session`, the
  four hook forms (`before`, `before file`, `after`, `after file`), and a data-driven `with each`
  table.

## Requirements

The extension drives your project's own CLI, so a `.tflw` file needs one installed:

```sh
npm install -D https://github.com/deepak-tuteja/tflw/releases/download/v0.6.0/tflw-0.6.0.tgz
```

It resolves `node_modules/.bin/tflw` from the nearest directory containing a `tflw.config`, falling
back to `tflw` on your `PATH`. Nothing is bundled or downloaded — the version that lints your file
is the version your project pinned, and the version CI will run.

## Settings

| Setting | Default | What it does |
|---|---|---|
| `tflw.env` | *(unset)* | The `env` block from `tflw.config` to check and run against. Unset uses the `default` env. |

## Documentation

- [README](https://github.com/deepak-tuteja/tflw#readme) — install, quickstart, the CLI surface
- [SPEC.md](https://github.com/deepak-tuteja/tflw/blob/main/SPEC.md) — the language reference
- Issues and questions: [github.com/deepak-tuteja/tflw/issues](https://github.com/deepak-tuteja/tflw/issues)

## License

MIT — see `LICENSE`. Bundled third-party code and its licenses are listed in
`THIRD-PARTY-NOTICES.md`, shipped inside the extension.
