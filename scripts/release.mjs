#!/usr/bin/env node
// What `release.yml` (`M274` `C`, `D1474`, `D1477`) asks and writes, as functions a test can call.
//
//   node scripts/release.mjs ci <commit>        may this commit be released? Reads `ci.yml`'s own run
//                                               for it, and prints what macOS said
//   node scripts/release.mjs notes <tag>        the draft's notes, from the changelog's newest entry
//   node scripts/release.mjs macos <tag> <res>  put the macOS install test's result into the draft
//   node scripts/release.mjs sums <dir>         write SHA256SUMS over the files in <dir>
//
// `ci`, `notes` and `macos` use `gh`, and so the token the workflow gives them.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DOWNLOADS, topEntry } from './verify-release.mjs';

const REPO = fileURLToPath(new URL('..', import.meta.url));
const SLUG = 'deepak-tuteja/tflw';
const MACOS_LINE = /^- macOS: .*$/m;

/** One job, in the words the notes use. A job that never got a runner is not a failure of anything. */
export function jobVerdict(job) {
  if (job === undefined) return 'never ran';
  if (job.conclusion === 'success') return 'passed';
  if (job.status !== 'completed') return (job.steps ?? []).length === 0 && job.status !== 'in_progress' ? 'never ran' : 'still running';
  // Cancelled before a step started: the job waited for a runner until somebody or a limit stopped it.
  if (job.conclusion === 'cancelled' && (job.steps ?? []).length === 0) return 'never ran';
  return 'failed';
}

/**
 * `D1477`: every job must have passed except macOS, which is reported and never blocks — a release
 * must not wait on a runner GitHub may not hand out. A commit CI never ran for is refused.
 */
export function judgeCi(jobs) {
  if (jobs.length === 0) return { problems: ['CI has no run for this commit; it runs on every push to `main`, so release a commit that is on it'], macos: 'never ran' };
  const isMac = (j) => /\bmacOS\b/.test(j.name);
  const rest = jobs.filter((j) => !isMac(j));
  const problems = rest.filter((j) => j.conclusion !== 'success').map((j) => `${j.name}: ${jobVerdict(j)}`);
  if (rest.length === 0) problems.push('CI ran nothing but macOS for this commit');
  return { problems, macos: jobVerdict(jobs.find(isMac)) };
}

/** The draft's text. The macOS line is the one the workflow comes back to change. */
export function releaseNotes({ version, summary }) {
  return `${summary}

## Install

\`\`\`sh
npm install -D ${DOWNLOADS}/v${version}/tflw-${version}.tgz
\`\`\`

Already on a release: \`npx tflw upgrade --latest\`. The VS Code extension is \`tflw-vscode-${version}.vsix\` below.
Every change is in [CHANGELOG.md](https://github.com/${SLUG}/blob/v${version}/CHANGELOG.md).

## Installed and run before release

- Linux: passed
- Windows: passed
- macOS: not finished when this draft was made
`;
}

export function withMacos(body, result) {
  return MACOS_LINE.test(body) ? body.replace(MACOS_LINE, `- macOS: ${result}`) : undefined;
}

/** `sha256sum`'s own format, so `sha256sum -c SHA256SUMS` reads it. */
export function sums(files) {
  return Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, bytes]) => `${createHash('sha256').update(bytes).digest('hex')}  ${name}\n`).join('');
}

const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

function ciJobs(commit) {
  const { workflow_runs: runs } = JSON.parse(gh('api', `repos/${SLUG}/actions/workflows/ci.yml/runs?head_sha=${commit}&event=push&per_page=1`));
  return runs.length === 0 ? [] : JSON.parse(gh('api', `repos/${SLUG}/actions/runs/${runs[0].id}/jobs?filter=latest&per_page=100`)).jobs;
}

function main([verb, arg, result]) {
  if (verb === 'ci' && arg) {
    const { problems, macos } = judgeCi(ciJobs(arg));
    if (problems.length > 0) {
      console.error(`✗ CI does not allow ${arg} to be released:\n${problems.map((p) => `    ${p}`).join('\n')}`);
      return 1;
    }
    console.log(`✓ CI passed for ${arg} · macOS ${macos}`);
    return 0;
  }
  if (verb === 'notes' && arg) {
    const top = topEntry(readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8'));
    if (`v${top?.version}` !== arg) throw new Error(`the changelog's newest entry is ${top?.version}, not ${arg}`);
    process.stdout.write(releaseNotes(top));
    return 0;
  }
  if (verb === 'macos' && arg && result) {
    const words = { success: 'passed', failure: 'failed', cancelled: 'never ran' }[result] ?? result;
    const release = JSON.parse(gh('release', 'view', arg, '-R', SLUG, '--json', 'body,isDraft'));
    const body = withMacos(release.body.replaceAll('\r\n', '\n'), words);
    if (!release.isDraft || body === undefined) {
      console.log(`macOS ${words}; the notes were left alone (${release.isDraft ? 'their macOS line is gone' : 'already published'})`);
      return 0;
    }
    execFileSync('gh', ['release', 'edit', arg, '-R', SLUG, '--notes-file', '-'], { input: body, stdio: ['pipe', 'inherit', 'inherit'] });
    return 0;
  }
  if (verb === 'sums' && arg) {
    const names = readdirSync(arg).filter((n) => n !== 'SHA256SUMS');
    if (names.length === 0) throw new Error(`${arg} has no files`);
    writeFileSync(join(arg, 'SHA256SUMS'), sums(Object.fromEntries(names.map((n) => [n, readFileSync(join(arg, n))]))));
    process.stdout.write(readFileSync(join(arg, 'SHA256SUMS'), 'utf8'));
    return 0;
  }
  console.error('usage: release.mjs ci <commit> | notes <tag> | macos <tag> <result> | sums <dir>');
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(main(process.argv.slice(2)));
