# 1. Install

Ten short chapters take one project from an empty folder to tests that pass in CI. The project is the
**Coffee Shelf**, a small shop that tflw writes for you, with API, browser and load tests and a scan.

Every command here is run in a fresh folder on every change to tflw, exactly as written. If one does
not do what the page says, that is a bug.

You need **Node 22 or newer**:

```sh runbook
node --version
```

## The package

Make a folder for the project, then install tflw from its
[GitHub release](https://github.com/deepak-tuteja/tflw/releases):

```sh runbook
mkdir coffee-shelf && cd coffee-shelf
npm init -y
```

```sh runbook
npm install -D https://github.com/deepak-tuteja/tflw/releases/download/v0.6.3/tflw-0.6.3.tgz
```

That is the one line the check does not run letter for letter: it installs the build being checked in
its place.

## The browser

tflw needs `playwright` only when a test opens a page. The Coffee Shelf has 18 tests that do, so install
it, then the browser it drives:

```sh runbook
npm install -D playwright
npx tflw install-browsers
```

`install-browsers` downloads the Chromium that your project's `playwright` expects. Add another with
`--browser firefox` or `--browser webkit`. It never installs `playwright` itself: without it, the
command stops and says how to add it.

```sh runbook
npx tflw --version
```

## You now have

A `coffee-shelf/` directory with a `package.json`, and `tflw` and `playwright` in its
`node_modules`. No test yet, and no config.

## Next, or instead

- **Next:** [2. The example](/runbook/start/example). The shop, and its tests.
- Upgrading later, and what `tflw doctor` tells you: [Installing tflw](/runbook/install).
- Every command and flag: [the CLI reference](/reference/cli).
