// `tflw upgrade` (`M274` `E`, `D1475`, `D1479`). The decisions are pure and tested as such; the
// command itself runs from the bundle against a stand-in for GitHub's releases list and a stand-in
// for npm, so nothing here asks the real one or installs from the network.
import { before, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chooseRelease, findInstall, installCommand, isReleaseSpec, readReleases } from '../src/upgrade.js';

const cliRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const cliEntry = join(cliRoot, 'dist', 'cli.cjs');
const DOWNLOAD = 'https://github.com/deepak-tuteja/tflw/releases/download';
const url = (v: string): string => `${DOWNLOAD}/v${v}/tflw-${v}.tgz`;
const listed = (v: string, over: object = {}): object => ({ tag_name: `v${v}`, draft: false, prerelease: false, assets: [{ name: `tflw-${v}.tgz` }], ...over });

let installed: string;
before(async () => {
  installed = (JSON.parse(await readFile(join(cliRoot, 'package.json'), 'utf8')) as { version: string }).version;
});

test('only a public release that carries its own package can be moved to, newest first by number', () => {
  const got = readReleases([
    listed('0.9.0'),
    listed('0.10.0'),
    listed('0.11.0', { draft: true }),
    listed('0.12.0', { prerelease: true }),
    listed('0.13.0', { assets: [] }),
    listed('1.0.0-rc.1'),
    { tag_name: 'pre-rebase', assets: [] },
    null,
  ]);
  assert.deepEqual(got.map((r) => r.version), ['0.10.0', '0.9.0'], '0.10 is newer than 0.9');
  assert.equal(got[0]!.url, url('0.10.0'));
  assert.throws(() => readReleases({ message: 'Not Found' }), /did not answer with a list/);
});

test('a plain upgrade stays on the installed line and names what is beyond it; `--latest` does not stop', () => {
  const all = readReleases(['0.5.0', '0.5.1', '0.5.2', '0.6.0', '0.7.0'].map((v) => listed(v)));
  const pick = (from: string, latest: boolean) => {
    const c = chooseRelease(from, all, latest);
    return [c.target?.version, c.beyond?.version];
  };
  assert.deepEqual(pick('0.5.0', false), ['0.5.2', '0.7.0']);
  assert.deepEqual(pick('0.5.2', false), [undefined, '0.7.0']);
  assert.deepEqual(pick('0.5.0', true), ['0.7.0', undefined]);
  assert.deepEqual(pick('0.7.0', false), [undefined, undefined]);
  assert.deepEqual(pick('0.8.0', true), [undefined, undefined], 'never a downgrade');
});

test('the install is found upward, with the package manager its lockfile belongs to', async () => {
  const root = await mkdtemp(join(tmpdir(), 'tflw-upgrade-'));
  try {
    const app = join(root, 'packages', 'app');
    await mkdir(join(app, 'tests'), { recursive: true });
    await writeFile(join(root, 'package.json'), '{"name":"root"}');
    await writeFile(join(root, 'pnpm-lock.yaml'), '');
    await writeFile(join(app, 'package.json'), JSON.stringify({ devDependencies: { tflw: url('0.5.0') } }));
    assert.deepEqual(findInstall(join(app, 'tests')), { dir: app, manager: 'pnpm', dev: true, spec: url('0.5.0'), pnpmRoot: false });
    await writeFile(join(app, 'yarn.lock'), '');
    assert.equal(findInstall(app)?.manager, 'yarn', 'the nearest lockfile wins');
    await writeFile(join(app, 'package.json'), JSON.stringify({ dependencies: { tflw: 'file:x.tgz' } }));
    assert.deepEqual([findInstall(app)?.dev, isReleaseSpec(findInstall(app)!.spec)], [false, false]);
    await writeFile(join(app, 'package.json'), '{}');
    assert.equal(findInstall(app), undefined);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
  assert.deepEqual(installCommand({ manager: 'npm', dev: true, pnpmRoot: false }, url('0.5.1')), ['npm', 'install', '--save-dev', `tflw@${url('0.5.1')}`]);
  assert.deepEqual(installCommand({ manager: 'pnpm', dev: false, pnpmRoot: true }, url('0.5.1')), ['pnpm', 'add', '-w', `tflw@${url('0.5.1')}`]);
  assert.deepEqual(installCommand({ manager: 'yarn', dev: true, pnpmRoot: false }, url('0.5.1')), ['yarn', 'add', '-D', `tflw@${url('0.5.1')}`]);
});

/** A project on the running version, a releases list, and an `npm` that records its argv and exits `npmExit`. */
async function withProject(
  o: { releases?: unknown; status?: number; spec?: string; npmExit?: number; bad?: boolean },
  body: (run: (...args: string[]) => Promise<{ code: number; stdout: string; stderr: string }>, npmArgs: () => Promise<string[] | undefined>, asked: () => number) => Promise<void>,
): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), 'tflw-upgrade-'));
  let asked = 0;
  const server = createServer((_req, res) => {
    asked += 1;
    res.writeHead(o.status ?? 200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(o.releases ?? []));
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  try {
    const project = join(dir, 'project');
    const bin = join(dir, 'bin');
    const log = join(dir, 'npm-args.json');
    await mkdir(join(project, 'node_modules', 'tflw', 'dist'), { recursive: true });
    await mkdir(bin);
    await writeFile(join(project, 'package.json'), JSON.stringify({ devDependencies: { tflw: o.spec ?? url(installed) } }));
    await writeFile(join(project, 'package-lock.json'), '{}');
    await writeFile(join(project, 'tflw.config'), 'env local default\n  api "http://127.0.0.1:1"\n');
    await writeFile(join(project, 'a.tflw'), o.bad ? 'test "a"\n  apy GET /\n' : 'test "a"\n  api GET /\n  expect status equals 200\n');
    // The version it "installs" is this build, reached the way the command reaches the new one.
    await writeFile(join(project, 'node_modules', 'tflw', 'dist', 'cli.cjs'), `require(${JSON.stringify(cliEntry)});\n`);
    const fake = join(bin, 'fake-npm.cjs');
    await writeFile(fake, `require('node:fs').writeFileSync(${JSON.stringify(log)}, JSON.stringify(process.argv.slice(2)));\nprocess.exit(${o.npmExit ?? 0});\n`);
    await writeFile(join(bin, 'npm'), `#!/bin/sh\nexec "${process.execPath}" "${fake}" "$@"\n`);
    await chmod(join(bin, 'npm'), 0o755);
    await writeFile(join(bin, 'npm.cmd'), `@"${process.execPath}" "${fake}" %*\r\n`);
    // Windows names it `Path`; a second spelling beside it would be the one that loses.
    const env: NodeJS.ProcessEnv = { ...process.env, NO_COLOR: '1', TFLW_RELEASES_API: `http://127.0.0.1:${(server.address() as AddressInfo).port}/releases` };
    const pathKey = Object.keys(env).find((k) => k.toLowerCase() === 'path') ?? 'PATH';
    env[pathKey] = `${bin}${delimiter}${env[pathKey] ?? ''}`;
    await body(
      (...args) =>
        new Promise((done) => {
          execFile(process.execPath, [cliEntry, 'upgrade', ...args], { cwd: project, env }, (e, stdout, stderr) => done({ code: e ? Number(e.code) : 0, stdout, stderr }));
        }),
      async () => {
        try {
          return JSON.parse(await readFile(log, 'utf8')) as string[];
        } catch {
          return undefined;
        }
      },
      () => asked,
    );
  } finally {
    await new Promise((done) => server.close(done));
    await rm(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

/** The running version's own next fix release and next line, so these hold after any bump. */
const next = (): { fix: string; line: string } => {
  const [a, b, c] = installed.split('.').map(Number) as [number, number, number];
  return { fix: `${a}.${b}.${c + 1}`, line: `${a}.${b + 1}.0` };
};

test('`tflw upgrade` installs the fix release, checks with the new version, and mentions the newer line', async () => {
  const { fix, line } = next();
  await withProject({ releases: [listed(line), listed(fix), listed(installed)] }, async (run, npmArgs, asked) => {
    const r = await run();
    assert.equal(r.code, 0, r.stderr);
    assert.deepEqual(await npmArgs(), ['install', '--save-dev', `tflw@${url(fix)}`]);
    assert.match(r.stdout, /1 file checked, no problems found/, 'the check ran');
    assert.match(r.stdout, new RegExp(`tflw ${line.replaceAll('.', '\\.')} is also out[\\s\\S]*upgrade --latest`));
    assert.equal(asked(), 1, 'one question to GitHub');
  });
});

test('`--latest` crosses the line, and a file the new version rejects is listed with the way back', async () => {
  const { line } = next();
  await withProject({ releases: [listed(line)], bad: true }, async (run, npmArgs) => {
    const r = await run('--latest');
    assert.notEqual(r.code, 0);
    assert.deepEqual(await npmArgs(), ['install', '--save-dev', `tflw@${url(line)}`]);
    assert.match(r.stdout + r.stderr, /a\.tflw/);
    assert.ok(r.stdout.includes(`npm install --save-dev tflw@${url(installed)}`), r.stdout);
  });
});

test('`--check`, an up-to-date project and a project not on a release change nothing', async () => {
  const { fix } = next();
  await withProject({ releases: [listed(fix)] }, async (run, npmArgs) => {
    const r = await run('--check');
    assert.equal(r.code, 0);
    assert.match(r.stdout, new RegExp(`tflw ${fix.replaceAll('.', '\\.')} is available`));
    assert.equal(await npmArgs(), undefined);
  });
  await withProject({ releases: [listed(installed)] }, async (run, npmArgs) => {
    const r = await run();
    assert.equal(r.code, 0);
    assert.match(r.stdout, /is the newest release/);
    assert.equal(await npmArgs(), undefined);
  });
  await withProject({ releases: [listed(fix)], spec: 'file:vendor/tflw.tgz' }, async (run, npmArgs) => {
    const r = await run();
    assert.equal(r.code, 2);
    assert.match(r.stderr, /installs tflw from `file:vendor\/tflw\.tgz`, not from a release/);
    assert.ok(r.stderr.includes(url(fix)), 'and it says what to run');
    assert.equal(await npmArgs(), undefined);
  });
});

test('GitHub limiting, failing or not answering, and npm failing, each say so and exit 2', async () => {
  const { fix } = next();
  await withProject({ status: 403 }, async (run, npmArgs) => {
    const r = await run();
    assert.equal(r.code, 2);
    assert.match(r.stderr, /GitHub is limiting requests/);
    assert.equal(await npmArgs(), undefined);
  });
  await withProject({ status: 500 }, async (run) => assert.match((await run()).stderr, /GitHub answered 500/));
  await withProject({ releases: [listed(fix)], npmExit: 7 }, async (run) => {
    const r = await run();
    assert.equal(r.code, 2);
    assert.match(r.stderr, /exited 7/);
  });
  const dir = await mkdtemp(join(tmpdir(), 'tflw-upgrade-'));
  try {
    await writeFile(join(dir, 'package.json'), JSON.stringify({ devDependencies: { tflw: url(installed) } }));
    const stderr = await new Promise<string>((done) => {
      execFile(process.execPath, [cliEntry, 'upgrade'], { cwd: dir, env: { ...process.env, TFLW_RELEASES_API: 'http://127.0.0.1:1/' } }, (_e, _o, se) => done(se));
    });
    assert.match(stderr, /could not ask GitHub[\s\S]*Nothing was changed/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
