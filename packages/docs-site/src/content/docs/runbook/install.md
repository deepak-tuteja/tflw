# Installing tflw

tflw is one package with one optional peer: `playwright`, needed only when a test drives a browser.

## 1. Node 22 or newer

```sh
node --version   # v22.x or later
```

## 2. The package, and the browser if you need one

```sh
npm install -D https://github.com/deepak-tuteja/tflw/releases/download/v0.5.0/tflw-0.5.0.tgz
npm install -D playwright     # only if a test opens a page
npx tflw install-browsers     # downloads Chromium into that playwright
```

The first line installs one exact release, from the project's
[releases page](https://github.com/deepak-tuteja/tflw/releases), and `package.json` records it. tflw is not on npm: a package
called `tflw` there is not this project, so in CI write `npx --no-install tflw`, which fails when
tflw is missing instead of downloading that name. With pnpm that is `pnpm exec tflw`, and with yarn
`yarn tflw`; both run only what the project has.

Each release also carries `SHA256SUMS`, a list of what is inside (`sbom.cdx.json`), and a signed
record of the build that made it. `gh attestation verify tflw-0.5.0.tgz --repo deepak-tuteja/tflw`
checks a downloaded file against that record.

`install-browsers --browser firefox` or `--browser webkit` downloads another engine. It never installs
`playwright` for you: without the peer it refuses and says how to add it, so the browser always lands
in the Playwright your project imports.

## 3. Ask the project what it will run with — `tflw doctor`

```sh
npx tflw doctor
```

```text
tflw 0.5.0 · Node v22.11.0
config    tflw.config · env local (of local, staging)
services  api http://localhost:4001/v1
          api inventory http://localhost:4002
proxy     none set — requests go straight to each service
tls       certificates verified; no client certificate
secrets   none required
suite     42 files, 381 tests, 60 in a browser
browsers  playwright 1.62.0: chromium · run uses chromium

✓ nothing here stops a run
```

It is read-only and sends no request. It resolves `tflw.config` the way `tflw run` would, for the env
`--env` names or the default one, and reports what stands between you and a run. It exits 1 exactly
when `tflw run` with the same flags would stop before its first test, and each `✗` line carries its
fix. Lines marked `⚠` are worth fixing but never stop a run. `tflw doctor --all-envs` gives one
verdict per env, and `tflw doctor --json` prints the same facts as one object, which is the thing to
paste into a bug report.

Two lines are worth reading even when doctor is green:

- **proxy** — tflw has no proxy setting of its own. When `HTTPS_PROXY` is set, Node's `fetch` uses it
  only with `NODE_USE_ENV_PROXY=1`, and never for a service reached with a client certificate.
- **tls** — `insecure true` in the env turns certificate checks off, and doctor says so in capitals
  and again as a `⚠`.
  A client certificate that is *not on disk yet* is fine when a `before all` hook writes it.

## 4. Upgrading

```sh
npx tflw upgrade              # the newest fix release of the version you have
npx tflw upgrade --latest     # the newest release, which before 1.0 may change syntax
```

`tflw upgrade` asks GitHub which releases exist, installs the one it names with the package manager
your project uses, and then runs `tflw check`, so a file the new version rejects is listed there and
then. `--check` only says what is available. It is the one command that contacts GitHub, and it does
so only when you run it. By hand, an upgrade is the install line above with the new version in it.

If it lists anything:

```sh
npx tflw migrate              # rewrites deprecated syntax in place and prints what changed
npx tflw check
npx tflw install-browsers     # again, if the upgrade moved your playwright
```

From `1.0.0` the language only grows: a file that checks today still checks after an upgrade. What
a release deprecates, `tflw check` warns about with the replacement, and `tflw migrate` rewrites
mechanically — `scenario` → `test`, `think` → `pause`, `uncheck` → `untick` today. Run it on a
clean working tree, so the diff it leaves is the migration and nothing else.

Next: [setting up a project](/runbook/project), or [running it](/runbook/running).
