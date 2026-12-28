# 1. Install

This walkthrough takes one project from an empty directory to a green run in CI, in the order a
first day goes. The project is the **Coffee Shelf**: a small shop that `tflw init --example` writes
for you, with a test for every kind tflw runs: API, browser, load and scan. Every command on these
pages is run on every change to tflw, in a fresh directory, exactly as written here, so if one of
them does not do what the page says, that is a bug.

You need **Node 22 or newer**:

```sh runbook
node --version
```

## The package

tflw is one file on its [GitHub release](https://github.com/deepak-tuteja/tflw/releases), and npm
installs it from there. Make the project's directory first:

```sh runbook
mkdir coffee-shelf && cd coffee-shelf
npm init -y
```

```sh runbook
npm install -D https://github.com/deepak-tuteja/tflw/releases/download/v0.6.1/tflw-0.6.1.tgz
```

That is the one line the check does not run letter for letter: the release it names is built from
the tree being checked, so the check installs that build in its place. tflw is not on npm; if a
package called `tflw` ever appears there, it is not ours.


## The browser

`playwright` is tflw's one optional peer, and it is needed only when a test opens a page. The
Coffee Shelf has 18 tests that do, so install it, then the browser it drives:

```sh runbook
npm install -D playwright
npx tflw install-browsers
```

`install-browsers` downloads Chromium into *that* `playwright`, the one your project imports, so the
browser and the library cannot disagree about versions. `--browser firefox` or `--browser webkit`
adds another engine. It never installs `playwright` itself: without the peer it refuses and says
how to add it.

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
