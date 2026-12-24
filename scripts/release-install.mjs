#!/usr/bin/env node
// `M274` `C` (`D1477`) — a release's file, installed and used the way a stranger would, on whatever
// machine this runs on: a fresh project outside this repository, then the walkthrough's shop.
//
//   node scripts/release-install.mjs <tflw-x.y.z.tgz | its release address>
//
// `release.yml` runs it on Linux, Windows and macOS over the file it just built. Run by hand with the
// public address, it is the check that the published link works. Node's own modules only: the job
// that runs it installs nothing of this repository's.
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

const spec = process.argv[2];
const version = /tflw-(\d+\.\d+\.\d+[^/\\]*)\.tgz$/.exec(spec ?? '')?.[1];
if (!version || (!/^https:/.test(spec) && !existsSync(spec))) {
  console.error('usage: release-install.mjs <tflw-x.y.z.tgz | its release address>');
  process.exit(2);
}

const windows = process.platform === 'win32';
const root = mkdtempSync(join(tmpdir(), 'tflw-release-'));
let env = { ...process.env };

/** npm and npx are `.cmd` files on Windows, which only a shell starts; no argument here needs quoting. */
function sh(cwd, line) {
  console.log(`\n$ ${line}`);
  const [cmd, ...args] = line.split(' ');
  const r = spawnSync(cmd, args, { cwd, env, shell: windows, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  process.stdout.write(r.stdout ?? '');
  if (r.status !== 0) throw new Error(`\`${line}\` exited ${r.status ?? r.error?.message ?? r.signal}`);
  return r.stdout;
}

function project(name) {
  const dir = join(root, name);
  mkdirSync(dir);
  sh(dir, 'npm init -y');
  // A bare file name, because the path to it may hold a space.
  if (!/^https:/.test(spec)) copyFileSync(spec, join(dir, basename(spec)));
  sh(dir, `npm install -D ${/^https:/.test(spec) ? spec : `./${basename(spec)}`}`);
  const said = sh(dir, 'npx --no-install tflw --version').trim();
  if (said !== version) throw new Error(`installed ${version}, and it says it is ${said}`);
  return dir;
}

const freePort = () => new Promise((done) => {
  const s = createServer().listen(0, '127.0.0.1', () => {
    const { port } = s.address();
    s.close(() => done(port));
  });
});

let shop;
try {
  const first = project('first');
  sh(first, 'npx --no-install tflw init');
  sh(first, 'npx --no-install tflw check');
  sh(first, 'npx --no-install tflw run');

  const shelf = project('coffee-shelf');
  sh(shelf, 'npm install -D playwright');
  sh(shelf, 'npx --no-install tflw install-browsers');
  sh(shelf, 'npx --no-install tflw init --example');
  env = { ...env, SHOP_URL: `http://127.0.0.1:${await freePort()}` };
  // Node itself rather than `npm run shop`: killing npm on Windows leaves the server running.
  shop = spawn(process.execPath, ['server.mjs'], { cwd: shelf, env, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((up, fail) => {
    shop.stdout.once('data', up);
    shop.once('exit', (code) => fail(new Error(`the shop exited ${code} before it was up`)));
  });
  sh(shelf, 'npx --no-install tflw doctor');
  sh(shelf, 'npx --no-install tflw run');
  console.log(`\n✓ tflw ${version} installs, scaffolds and runs here (${process.platform}, Node ${process.version})`);
} catch (e) {
  console.error(`\n✗ ${e.message}`);
  process.exitCode = 1;
} finally {
  if (shop && shop.exitCode === null) {
    const gone = new Promise((done) => shop.once('exit', done));
    shop.kill();
    await gone;
  }
  rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
