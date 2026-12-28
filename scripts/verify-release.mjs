#!/usr/bin/env node
// `verify:release` (`M274`) — one version, said the same way everywhere a reader or a release meets it.
//
// A release is a tag, nine `package.json` files, a changelog heading and an install link printed on
// several pages. Any one of them left behind by a bump sends a reader to a file that does not exist,
// and nothing else here would notice: a link to a release is not fetched by any gate.
//
//   node scripts/verify-release.mjs               the tree agrees with itself
//   node scripts/verify-release.mjs --tag v0.5.0  and it is what this tag names, ready to release:
//                                                 the changelog's top entry carries a date
//   node scripts/verify-release.mjs --notes       print the top entry's summary, the release's notes
//   node scripts/verify-release.mjs --published   after Publish: every release file a page links to answers
//                                                 (uses the network; the links are dead until then)
//   node scripts/verify-release.mjs --self-test   the negative controls
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO = fileURLToPath(new URL('..', import.meta.url));
export const DOWNLOADS = 'https://github.com/deepak-tuteja/tflw/releases/download';

/** The changelog's newest entry: its version, what follows the dash, and the text above its first `###`. */
export function topEntry(changelog) {
  const m = /^## \[([^\]]+)\] — (.+)$/m.exec(changelog);
  if (!m) return null;
  const body = changelog.slice(m.index + m[0].length).split(/^#{2,3} /m)[0].trim();
  return { version: m[1], when: m[2].trim(), summary: body };
}

/** Every problem in `tree`: `{ versions: {file: version}, changelog, texts: {file: text} }`. */
export function problems({ versions, changelog, texts }, tag) {
  const out = [];
  const root = versions['package.json'];
  if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(root ?? '')) return [`package.json: \`${root}\` is not a version`];
  for (const [file, v] of Object.entries(versions)) if (v !== root) out.push(`${file}: ${v}, but package.json says ${root}`);
  const top = topEntry(changelog);
  if (!top) out.push('CHANGELOG.md: no `## [x.y.z] — <date>` entry');
  else {
    if (top.version !== root) out.push(`CHANGELOG.md: the newest entry is ${top.version}, but package.json says ${root}`);
    if (top.summary === '') out.push('CHANGELOG.md: the newest entry has no summary above its first `###`, and that summary is the release notes');
    if (tag !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(top.when)) out.push(`CHANGELOG.md: the newest entry says "${top.when}"; a release needs its date`);
  }
  if (tag !== undefined && tag !== `v${root}`) out.push(`the tag is ${tag}, but this tree is v${root}`);
  let links = 0;
  for (const [file, text] of Object.entries(texts)) {
    // A link carries the version twice, in the tag and in the file name, and either can be left behind.
    for (const m of text.matchAll(/releases\/download\/v([^/\s]+)\/(tflw(?:-vscode)?)-(\d[^\s"'`)]*?)\.(tgz|vsix)/g)) {
      links += 1;
      const line = text.slice(0, m.index).split('\n').length;
      for (const v of new Set([m[1], m[3]])) if (v !== root) out.push(`${file}:${line}: links to ${v}, but this tree is ${root}`);
    }
  }
  // `npx tflw` in a job with no tflw installed downloads whatever npm has under that name, unasked.
  for (const [file, text] of Object.entries(texts)) {
    text.split('\n').forEach((l, i) => {
      if (/^\s*(?:- )?run:.*\bnpx tflw\b/.test(l)) out.push(`${file}:${i + 1}: a CI step runs \`npx tflw\`; write \`npx --no-install tflw\`, which fails instead of downloading a package this project does not own`);
    });
  }
  if (links === 0) out.push('no page links to a release file, so nothing tells a reader how to install this version');
  return out;
}

/** Every release file the pages link to, once each. */
export function releaseLinks(texts) {
  return [...new Set(Object.values(texts).flatMap((t) => t.match(/https:\/\/github\.com\/deepak-tuteja\/tflw\/releases\/download\/v\d[^/\s]*\/[^\s"'`)]+?\.(?:tgz|vsix)/g) ?? []))].sort();
}

/** → the links that do not answer 200, with what they answered. */
export async function deadLinks(links, ask = (url) => fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(15_000) })) {
  const answers = await Promise.all(links.map(async (url) => {
    try { return [url, (await ask(url)).status]; } catch (e) { return [url, e.message]; }
  }));
  return answers.filter(([, status]) => status !== 200).map(([url, status]) => `${url}: ${status}`);
}

function readTree() {
  const versions = { 'package.json': JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')).version };
  for (const d of readdirSync(join(REPO, 'packages'))) {
    const f = `packages/${d}/package.json`;
    if (existsSync(join(REPO, f))) versions[f] = JSON.parse(readFileSync(join(REPO, f), 'utf8')).version;
  }
  const lock = JSON.parse(readFileSync(join(REPO, 'package-lock.json'), 'utf8'));
  for (const f of Object.keys(versions)) versions[`package-lock.json (${f})`] = lock.packages[f.replace(/\/?package\.json$/, '')]?.version;
  // The Action installs its own version's file unless told otherwise.
  versions['.github/action/action.yml (default version)'] = /^  version:\n(?:    .*\n)*?    default: '([^']+)'$/m.exec(readFileSync(join(REPO, '.github', 'action', 'action.yml'), 'utf8'))?.[1];
  // The decision record quotes old links on purpose; the changelog's older entries do too, so only its top entry is read.
  const files = execFileSync('git', ['ls-files', '*.md', '*.mdx', '*.yml', '*/llms.txt', ':!DECISIONS.md', ':!CHANGELOG.md'], { cwd: REPO, encoding: 'utf8' }).split('\n').filter((f) => f && existsSync(join(REPO, f)));
  const texts = Object.fromEntries(files.map((f) => [f, readFileSync(join(REPO, f), 'utf8')]));
  const changelog = readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8');
  texts['CHANGELOG.md (newest entry)'] = topEntry(changelog)?.summary ?? '';
  return { versions, changelog, texts };
}

async function selfTest() {
  const link = (tag, file) => `${DOWNLOADS}/v${tag}/tflw-${file}.tgz`;
  const good = () => ({
    versions: { 'package.json': '0.5.0', 'packages/cli/package.json': '0.5.0' },
    changelog: '# C\n\n## [0.5.0] — 2027-01-02\n\nNotes.\n\n### Added\n\nx\n\n## [0.4.0] — 2026-01-01\n',
    texts: { 'README.md': `npm i -D ${link('0.5.0', '0.5.0')}` },
  });
  const cases = [
    ['an agreeing tree is clean', good(), 'v0.5.0', null],
    ['a workspace left behind', { ...good(), versions: { ...good().versions, 'packages/cli/package.json': '0.4.0' } }, undefined, /packages\/cli/],
    ['a changelog left behind', { ...good(), changelog: '## [0.4.0] — 2026-01-01\n\nNotes.\n' }, undefined, /newest entry is 0\.4\.0/],
    ['no summary, so no notes', { ...good(), changelog: '## [0.5.0] — 2027-01-02\n\n### Added\n' }, undefined, /no summary/],
    ['an undated entry is fine without a tag', { ...good(), changelog: '## [0.5.0] — unreleased\n\nNotes.\n' }, undefined, null],
    ['an undated entry is refused with one', { ...good(), changelog: '## [0.5.0] — unreleased\n\nNotes.\n' }, 'v0.5.0', /needs its date/],
    ['a tag for another version', good(), 'v0.6.0', /the tag is v0\.6\.0/],
    ['a link whose tag is old', { ...good(), texts: { 'a.md': link('0.4.0', '0.5.0') } }, undefined, /a\.md:1: links to 0\.4\.0/],
    ['a link whose file is old', { ...good(), texts: { 'a.md': link('0.5.0', '0.4.0') } }, undefined, /a\.md:1: links to 0\.4\.0/],
    ['a CI step that would download', { ...good(), texts: { ...good().texts, 'ci.md': '      - run: npx tflw run' } }, undefined, /ci\.md:1: a CI step/],
    ['a CI step that would not', { ...good(), texts: { ...good().texts, 'ci.md': '- run: npx --no-install tflw run\nnpx tflw run' } }, undefined, null],
    ['no link anywhere', { ...good(), texts: { 'a.md': 'x' } }, undefined, /no page links/],
  ];
  let bad = 0;
  for (const [name, tree, tag, want] of cases) {
    const got = problems(tree, tag);
    const ok = want === null ? got.length === 0 : got.some((g) => want.test(g));
    if (!ok) bad += 1;
    console.log(`${ok ? '✓' : '✗'} ${name}${ok ? '' : ` — got ${JSON.stringify(got)}`}`);
  }
  const two = { 'a.md': `${link('0.5.0', '0.5.0')} and ${link('0.5.0', 'vscode-0.5.0').replace('.tgz', '.vsix')}`, 'b.md': `(${link('0.5.0', '0.5.0')})` };
  const dead = await deadLinks(releaseLinks(two), async (url) => ({ status: url.endsWith('.vsix') ? 404 : 200 }));
  const ok = releaseLinks(two).length === 2 && dead.length === 1 && /\.vsix: 404$/.test(dead[0]);
  if (!ok) bad += 1;
  console.log(`${ok ? '✓' : '✗'} a published link that does not answer${ok ? '' : ` — got ${JSON.stringify(dead)}`}`);
  return bad === 0 ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argv = process.argv.slice(2);
  if (argv.includes('--self-test')) process.exit(await selfTest());
  const at = argv.indexOf('--tag');
  const tag = at === -1 ? undefined : argv[at + 1] ?? '';
  const known = new Set(['--tag', '--notes', '--published', ...(at === -1 ? [] : [argv[at + 1]])]);
  const unknown = argv.filter((a) => !known.has(a));
  if (unknown.length > 0) {
    console.error(`unknown argument ${unknown.join(' ')}. Usage: verify-release.mjs [--tag vX.Y.Z] [--notes | --published | --self-test]`);
    process.exit(2);
  }
  const tree = readTree();
  const found = problems(tree, tag);
  if (found.length > 0) {
    console.error(`✗ this tree does not agree on what it releases:\n${found.map((f) => `    ${f}`).join('\n')}`);
    process.exit(1);
  }
  if (argv.includes('--published')) {
    const links = releaseLinks(tree.texts);
    const dead = await deadLinks(links);
    if (dead.length > 0) {
      console.error(`✗ a page links to a release file that does not answer:\n${dead.map((d) => `    ${d}`).join('\n')}`);
      process.exit(1);
    }
    console.log(`✓ all ${links.length} release files the pages link to answer`);
  } else if (argv.includes('--notes')) console.log(topEntry(tree.changelog).summary);
  else console.log(`✓ ${tree.versions['package.json']} — every package, the changelog and every install link agree${tag === undefined ? '' : `, and it is what ${tag} names`}`);
}
