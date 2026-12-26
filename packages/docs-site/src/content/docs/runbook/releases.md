# Releases

tflw is released as files on [GitHub Releases](https://github.com/deepak-tuteja/tflw/releases), and
nowhere else: not on npm, and not on an editor marketplace. The [Changelog](/changelog) says what
each release changed.

## What a release contains

| File | What it is |
|---|---|
| `tflw-0.6.0.tgz` | the package a project installs: the CLI, the runner, the page and the language server |
| `tflw-vscode-0.6.0.vsix` | the VS Code extension |
| `sbom.cdx.json` | every third-party package compiled into those two, as a CycloneDX list |
| `SHA256SUMS` | the checksum of each file above |

GitHub adds two *Source code* archives of its own. They are the repository, not something to install.

## What the version number promises

- **The last number** (`0.6.0` to `0.6.1`) only fixes things. `tflw upgrade` takes these.
- **The middle number** (`0.6` to `0.7`) may change syntax until `1.0.0`. `tflw upgrade` mentions such
  a release and takes it only with `--latest`.
- **From `1.0.0`** the language only grows: a file that checks today still checks after an upgrade.

Only the newest release gets fixes. A problem in an older one is fixed in the next release, never in a
new copy of the old one.

## Checking a file you downloaded

`npm install` records the file's checksum in your lockfile the first time and refuses a different file
afterwards, so a project needs none of this. It is for a file you downloaded yourself, before you
pass it on or install it.

With only the files, from the directory they are in:

```sh
sha256sum --ignore-missing -c SHA256SUMS          # Linux
shasum -a 256 --ignore-missing -c SHA256SUMS      # macOS
```

That proves the file arrived whole. To prove where it came from, use the
[GitHub CLI](https://cli.github.com/):

```sh
gh attestation verify tflw-0.6.0.tgz --repo deepak-tuteja/tflw
gh release verify-asset v0.6.0 tflw-0.6.0.tgz --repo deepak-tuteja/tflw
```

The first checks the signed record of the build: this file was built by this repository's release
workflow. The second checks that it is the file the release was published with. A published
release's files and tag are locked, so neither can be replaced later.

Next: [installing tflw](/runbook/install), or [upgrading](/runbook/install#_4-upgrading).
