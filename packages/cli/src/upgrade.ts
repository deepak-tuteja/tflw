// `tflw upgrade` (`M274` `E`, `D1475`, `D1479`) — move a project to a newer tflw release.
//
// tflw is installed from a file on a GitHub release, so nothing in a package manager can find the
// next one: `npm update` and Dependabot both ask a registry. This is that question, asked of GitHub,
// only when somebody runs the command. No other part of tflw contacts it.
//
// Everything that decides is a pure function over what was read (`chooseRelease`, `installCommand`,
// `findInstall`), and `upgrade` is the thin part that asks, installs and checks.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const REPO = 'deepak-tuteja/tflw';
const RELEASES_PAGE = `https://github.com/${REPO}/releases`;
/** The releases list. The override is for tflw's own tests, which must never ask the real one. */
const releasesApi = (): string => process.env.TFLW_RELEASES_API ?? `https://api.github.com/repos/${REPO}/releases?per_page=100`;
const TIMEOUT_MS = 15_000;

export type Version = readonly [number, number, number];
export interface Release {
  readonly version: string;
  readonly url: string;
  readonly notes: string;
}

/** `1.2.3` → its numbers; anything else, a pre-release included, is not a version to move to. */
export function parseVersion(text: string): Version | undefined {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(text);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : undefined;
}

export function compareVersions(a: Version, b: Version): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/** GitHub's list → the releases that can be installed: public, not a pre-release, carrying their own `.tgz`. */
export function readReleases(body: unknown): Release[] {
  if (!Array.isArray(body)) throw new Error('GitHub did not answer with a list of releases');
  const out: Release[] = [];
  for (const r of body as { tag_name?: unknown; draft?: unknown; prerelease?: unknown; html_url?: unknown; assets?: unknown }[]) {
    if (r === null || typeof r !== 'object' || r.draft === true || r.prerelease === true || typeof r.tag_name !== 'string') continue;
    const version = r.tag_name.replace(/^v/, '');
    if (!parseVersion(version)) continue;
    const assets = Array.isArray(r.assets) ? (r.assets as { name?: unknown }[]) : [];
    if (!assets.some((a) => a?.name === `tflw-${version}.tgz`)) continue;
    // The address is built, not taken from the answer: it reaches a shell on Windows.
    out.push({ version, url: `${RELEASES_PAGE}/download/v${version}/tflw-${version}.tgz`, notes: `${RELEASES_PAGE}/tag/v${version}` });
  }
  return out.sort((a, b) => compareVersions(parseVersion(b.version)!, parseVersion(a.version)!));
}

export interface Choice {
  /** What this run moves to; absent when there is nothing to do. */
  readonly target?: Release;
  /** A newer release a plain `upgrade` leaves alone, because its middle or first number moved. */
  readonly beyond?: Release;
}

/** `D1475`: the newest fix release of the installed line, unless `latest` asks for the newest of all. */
export function chooseRelease(installed: string, releases: readonly Release[], latest: boolean): Choice {
  const now = parseVersion(installed);
  if (!now) return {};
  const newer = releases.filter((r) => compareVersions(parseVersion(r.version)!, now) > 0);
  if (latest) return { target: newer[0] };
  const sameLine = (r: Release): boolean => {
    const v = parseVersion(r.version)!;
    return v[0] === now[0] && v[1] === now[1];
  };
  return { target: newer.find(sameLine), beyond: newer.find((r) => !sameLine(r)) };
}

export type PackageManager = 'npm' | 'pnpm' | 'yarn';
export interface Install {
  /** The directory whose `package.json` names tflw. */
  readonly dir: string;
  readonly manager: PackageManager;
  readonly dev: boolean;
  /** What `package.json` says tflw is. */
  readonly spec: string;
  /** A pnpm workspace's own root, where `pnpm add` refuses without `-w`. */
  readonly pnpmRoot: boolean;
}

const LOCKS: readonly (readonly [string, PackageManager])[] = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['yarn.lock', 'yarn'],
  ['package-lock.json', 'npm'],
  ['npm-shrinkwrap.json', 'npm'],
];

function* upward(from: string): Generator<string> {
  for (let dir = from; ; dir = dirname(dir)) {
    yield dir;
    if (dirname(dir) === dir) return;
  }
}

/** The nearest `package.json` above `cwd` that names tflw, and the package manager its lockfile belongs to. */
export function findInstall(cwd: string): Install | undefined {
  for (const dir of upward(cwd)) {
    const file = join(dir, 'package.json');
    if (!existsSync(file)) continue;
    let pkg: { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
    try {
      pkg = JSON.parse(readFileSync(file, 'utf8')) as typeof pkg;
    } catch (e) {
      throw new Error(`${file} is not valid JSON: ${(e as Error).message}`);
    }
    const dev = pkg.devDependencies?.tflw;
    const spec = dev ?? pkg.dependencies?.tflw;
    if (spec === undefined) continue;
    const at = { dir, dev: dev !== undefined, spec, pnpmRoot: existsSync(join(dir, 'pnpm-workspace.yaml')) };
    // A workspace keeps its lockfile at the root, above the package that names tflw.
    for (const up of upward(dir)) {
      const lock = LOCKS.find(([name]) => existsSync(join(up, name)));
      if (lock) return { ...at, manager: lock[1] };
    }
    return { ...at, manager: 'npm' };
  }
  return undefined;
}

export function isReleaseSpec(spec: string): boolean {
  return spec.startsWith(`${RELEASES_PAGE}/download/`);
}

/** The command that installs `url`, as argv. `tflw@<url>` is the one spelling all three accept. */
export function installCommand({ manager, dev, pnpmRoot }: Pick<Install, 'manager' | 'dev' | 'pnpmRoot'>, url: string): string[] {
  const what = `tflw@${url}`;
  if (manager === 'npm') return ['npm', 'install', dev ? '--save-dev' : '--save', what];
  return [manager, 'add', ...(dev ? ['-D'] : []), ...(manager === 'pnpm' && pnpmRoot ? ['-w'] : []), what];
}

async function fetchReleases(): Promise<Release[]> {
  const byHand = `\n  Every release and its install address: ${RELEASES_PAGE}`;
  let res: Response;
  try {
    res = await fetch(releasesApi(), { headers: { accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (e) {
    const cause = (e as { cause?: { code?: string } }).cause?.code;
    const why = (e as Error).name === 'TimeoutError' ? `no answer in ${TIMEOUT_MS / 1000} s` : (cause ?? (e as Error).message);
    throw new Error(`could not ask GitHub which releases exist (${why}). Nothing was changed.\n  Behind a proxy, Node reads HTTPS_PROXY only with NODE_USE_ENV_PROXY=1.${byHand}`);
  }
  if (res.status === 403 || res.status === 429) throw new Error(`GitHub is limiting requests from this address (${res.status}). Nothing was changed; try again within the hour.${byHand}`);
  if (!res.ok) throw new Error(`GitHub answered ${res.status} when asked which releases exist. Nothing was changed.${byHand}`);
  return readReleases(await res.json());
}

/** Runs `argv` with the user's terminal, → its exit code. npm, pnpm and yarn are `.cmd` files on Windows, which only a shell starts. */
function run(argv: readonly string[], cwd: string, shell = process.platform === 'win32'): Promise<number> {
  return new Promise((done, fail) => {
    const child = spawn(argv[0]!, argv.slice(1), { cwd, stdio: 'inherit', shell });
    child.on('error', fail);
    child.on('exit', (code) => done(code ?? 1));
  });
}

export interface UpgradeOptions {
  readonly cwd: string;
  readonly installed: string;
  readonly latest: boolean;
  readonly checkOnly: boolean;
  readonly out: (text: string) => void;
}

/**
 * → the exit code: 0 when the project is where it was asked to be and its files check, otherwise what
 * `tflw check` said. Throws, having changed nothing, when it cannot get as far as installing.
 */
export async function upgrade({ cwd, installed, latest, checkOnly, out }: UpgradeOptions): Promise<number> {
  const install = findInstall(cwd);
  if (!install) {
    throw new Error(`no \`package.json\` here or above names tflw, so there is no install to upgrade.\n  Install a release in the project first: ${RELEASES_PAGE}`);
  }
  const releases = await fetchReleases();
  const { target, beyond } = chooseRelease(installed, releases, latest);
  const mention = beyond
    ? `tflw ${beyond.version} is also out. Before 1.0 it may change syntax, so it is not taken unasked.\n  what changed: ${beyond.notes}\n  take it with: tflw upgrade --latest\n`
    : '';
  if (!target) {
    out(`tflw ${installed} is the newest ${latest || !beyond ? 'release' : `${installed.split('.').slice(0, 2).join('.')} release`}.\n${mention}`);
    return 0;
  }
  const argv = installCommand(install, target.url);
  if (checkOnly) {
    out(`tflw ${target.version} is available; this project has ${installed}.\n  what changed: ${target.notes}\n  take it with: tflw upgrade${latest ? ' --latest' : ''}\n${mention}`);
    return 0;
  }
  // A project on a path, a tarball in its own tree or a registry chose that, and moving it to a
  // GitHub address is a decision about the project rather than an upgrade.
  if (!isReleaseSpec(install.spec)) {
    throw new Error(
      `this project installs tflw from \`${install.spec}\`, not from a release, so \`upgrade\` leaves it alone.\n` +
        `  To move it to the release, run this in ${install.dir}:\n    ${argv.join(' ')}`,
    );
  }

  out(`tflw ${installed} → ${target.version}\n  what changed: ${target.notes}\n  ${argv.join(' ')}\n\n`);
  let code: number;
  try {
    code = await run(argv, install.dir);
  } catch (e) {
    throw new Error(`could not run \`${argv[0]}\`: ${(e as Error).message}. This project's lockfile is ${argv[0]}'s, so it is the one that has to install tflw.`);
  }
  if (code !== 0) throw new Error(`\`${argv.join(' ')}\` exited ${code}; its own output is above. tflw ${installed} is what this project had.`);

  const back = installCommand(install, `${RELEASES_PAGE}/download/v${installed}/tflw-${installed}.tgz`).join(' ');
  if (!existsSync(join(cwd, 'tflw.config'))) {
    out(`\ntflw ${target.version} is installed. No tflw.config here, so no files were checked.\n${mention}`);
    return 0;
  }
  // The new version's own checker, not this process's: this one is still the old build.
  const cli = join(install.dir, 'node_modules', 'tflw', 'dist', 'cli.cjs');
  out(`\ntflw ${target.version} is installed. Checking this project's files with it:\n\n`);
  const verdict = existsSync(cli) ? await run([process.execPath, cli, 'check'], cwd, false) : await run([install.manager, 'exec', 'tflw', 'check'], cwd);
  if (verdict !== 0) {
    out(`\ntflw ${target.version} is installed, and it does not accept every file above.\n  tflw migrate   rewrites retired syntax, where the message says it can\n  to go back:    ${back}\n${mention}`);
    return verdict;
  }
  out(`\n${mention}`);
  return 0;
}
