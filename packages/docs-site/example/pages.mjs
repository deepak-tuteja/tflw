// The guide pages whose picture shows a run: each section's own samples are run by tflw, in a project
// put together from the page, against `service.mjs`.
//
// What a section can hold, all of it read from the page's fences:
//   ```tflw                         tests. One that opens with `# shared/x.tflw` is that file
//   ```tflw-config                  is `tflw.config`, for this section and the ones after it
//   ```ts, ```js, ```csv, ```json   a file, named by its first line's comment
//   ```sh                           with `npx tflw …` lines: those run, in place of `tflw run`
//
// `scroll: run` shows the steps of each test, and `scroll: terminal` what tflw printed.
//
// A `fragment` is not run, and a section with nothing to run has no picture of its own: the one before
// it stays. The seed and the clock are fixed, so a made-up value is the same at every recording.
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SECRET, startService } from './service.mjs';

const CLI = fileURLToPath(new URL('../../cli/dist/cli.cjs', import.meta.url));
const DOCS = new URL('../src/content/docs/', import.meta.url);
const MORE = '\n## When you need more';
const slug = (heading) => /\{#([^\s}]+)/.exec(heading)?.[1] ?? heading.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** A page's sections, up to *When you need more*: `[{ id, fences: [{ lang, info, code }] }]`. */
export function sectionsOf(text) {
  const [, ...sections] = text.split(MORE)[0].split('\n## ');
  return sections.map((s) => ({
    id: slug(s.split('\n')[0]),
    fences: [...s.matchAll(/^```([\w-]+)([^\n]*)\n([\s\S]*?)^```$/gm)].map(([, lang, info, code]) => ({ lang, info, code })),
  }));
}

/** What running a page's sections takes: for each, the files its project has by then and the command. */
export function projectsOf(sections, terminal = false) {
  const files = {};
  let config = '';
  return sections.flatMap(({ id, fences }) => {
    let tests = '';
    const commands = [];
    for (const { lang, info, code } of fences) {
      const named = /^(?:#|\/\/) (\S+\.\w+)\n/.exec(code);
      if (named) files[named[1]] = code.slice(named[0].length);
      else if (lang === 'tflw-config') config = code;
      else if (lang === 'tflw' && !info.includes('fragment')) tests += `${code}\n`;
      else if (lang === 'sh') commands.push(...[...code.matchAll(/^npx tflw (.*?)\s*(?:#.*)?$/gm)].map((m) => m[1]));
    }
    if (tests === '' && commands.length === 0) return [];
    return [{ id, terminal, commands: commands.length ? commands : ['run'], files: { ...files, 'tflw.config': config, ...(tests === '' ? {} : { 'page.tflw': tests }) } }];
  });
}

const tidy = (text, address) => text.replaceAll(address, '').replace(/ \([\d.]+ms\)/g, '').replace(/ \([\d.]+ ?m?s\)/g, '');

const short = (text) => (text.length > 130 ? `${text.slice(0, 80)} … ${text.slice(-24)}` : text);
/** Why a step failed, without the web addresses to read more at. */
const failed = (text) => text.replace(/ — https?:[^\s)]+/g, '').replace(/ \(https?:[^)]*\)/g, '').split('\n').slice(0, 5).join('\n');
const signatureOf = (s) => Object.entries(s.request?.headers ?? {}).find(([name]) => name.toLowerCase() === 'stripe-signature')?.join(': ');

/** The steps that say more than their line does: what came back, or what a value turned out to be. */
const TELLS = new Set(['let', 'capture', 'give', 'call', 'api', 'wait', 'download', 'fillForm', 'header']);

/** A step as the picture shows it. */
const stepOf = (address) => (s) => ({
  code: s.source.trim().split('\n')[0],
  ok: s.ok,
  ...(s.ok && !TELLS.has(s.kind) ? {} : { says: s.ok ? short(tidy(s.detail.split('\n')[0], address)) : failed(tidy(s.detail, address)) }),
  // A signature is the one thing about a request that its line in the test does not say.
  ...(signatureOf(s) ? { signed: signatureOf(s) } : {}),
});

/** The same tests, each taking a picture of its page as its last step. */
const photographed = (code) =>
  code
    .split(/^(?=test )/m)
    .map((t) => (/^test /.test(t) && /^ {2}open /m.test(t) ? `${t.trimEnd()}\n  screenshot "at the end"\n\n` : t))
    .join('');

const wordsOf = (command) => [...command.matchAll(/"([^"]*)"|\S+/g)].map((m) => m[1] ?? m[0]);

/** Runs one tflw command in `dir`; resolves with what it printed. */
function tflw(dir, command) {
  const args = wordsOf(command);
  if (args[0] === 'run') {
    if (!args.includes('--seed')) args.push('--seed', '42');
    if (!args.includes('--now')) args.push('--now', '2027-03-01T09:00:00Z');
    args.push('--no-timestamps');
  }
  const { GITHUB_ACTIONS, ...env } = process.env;
  return new Promise((done) => {
    let output = '';
    const child = spawn(process.execPath, [CLI, ...args, '--no-color'], { cwd: dir, env: { ...env, STRIPE_WEBHOOK_SECRET: SECRET, ADMIN_EMAIL: 'admin@example.com', ADMIN_PW: 'a-password' } });
    child.stdout.on('data', (c) => (output += c));
    child.stderr.on('data', (c) => (output += c));
    child.on('close', () => done(output));
  });
}

async function runSection({ id, terminal, commands, files }) {
  const server = await startService();
  const address = `http://127.0.0.1:${server.address().port}`;
  const dir = mkdtempSync(join(tmpdir(), 'tflw-page-'));
  try {
    for (let [name, code] of Object.entries(files)) {
      const file = join(dir, name);
      mkdirSync(dirname(file), { recursive: true });
      const base = /^env \w+ default/m.test(code) ? '' : `env local default\n  api "${address}"\n  web "${address}"\n`;
      if (/^ {2}open /m.test(files['page.tflw'] ?? '') && name === 'tflw.config') code = `defaults\n  viewport 960 800\n\n${code}`;
      if (name === 'page.tflw') code = photographed(code);
      writeFileSync(file, name === 'tflw.config' ? base + code.replaceAll('http://localhost:3000', address) : code);
    }
    copyFileSync(new URL('../scripts/fixtures/suite/receipt.png', import.meta.url), join(dir, 'receipt.png'));
    const said = [];
    for (const command of commands) {
      const output = await tflw(dir, command);
      said.push({ command, output: output.replaceAll(address, '').replace(/^kept: .*\n/m, '').replace(/^\n+|\s+$/g, '') });
    }
    if (terminal || !commands[0].startsWith('run')) return { id, said };
    const [{ command, output }] = said;
    let report;
    try {
      report = JSON.parse(readFileSync(join(dir, 'report/results.json'), 'utf8'));
    } catch {
      throw new Error(`${id}: the sample did not run:\n${output}`);
    }
    const step = stepOf(address);
    return {
      id,
      command,
      tests: report.tests.map((t) => ({
        name: t.name,
        ok: t.ok,
        ...(t.skipped ? { skipped: true, why: t.skipReason ?? t.reason } : {}),
        ...(t.flaky ? { flaky: true, before: t.attempts.filter((a) => !a.ok).map((a) => a.steps.filter((s) => s.kind !== 'seed').map(step)) } : {}),
        steps: (t.steps ?? []).filter((s) => s.kind !== 'seed' && s.kind !== 'screenshot').map(step),
        // The page as the test left it: its own last picture, or the one tflw took where it failed.
        ...((shot) => (shot ? { shot: shot.screenshot.base64 } : {}))((t.steps ?? []).findLast((s) => s.screenshot)),
      })),
    };
  } finally {
    server.close();
    server.closeAllConnections();
    // On Windows a browser that has just ended can hold its folder for a moment.
    await rm(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  }
}

/** A page's picture: what tflw said about each section. */
export async function runPage(page) {
  const text = readFileSync(new URL(`${page}.md`, DOCS), 'utf8');
  return { sections: await Promise.all(projectsOf(sectionsOf(text), /^scroll: terminal$/m.test(text)).map(runSection)) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // `node example/pages.mjs guide/variables` prints one page's runs, for whoever is writing it.
  for (const s of (await runPage(process.argv[2])).sections) {
    console.log(`\n## ${s.id}${s.command ? `  (tflw ${s.command})` : ''}`);
    for (const { command, output } of s.said ?? []) console.log(`$ tflw ${command}\n${output}\n`);
    for (const t of s.tests ?? []) {
      console.log(`${t.skipped ? '-' : t.ok ? '✓' : '✗'} ${t.name}${t.flaky ? ' (flaky)' : ''}${t.why ? ` (${t.why})` : ''}`);
      for (const p of [...(t.before ?? []).flat(), ...t.steps]) console.log(`    ${p.ok ? '✓' : '✗'} ${p.code}${p.says ? `   → ${p.says}` : ''}${p.signed ? ` [${p.signed}]` : ''}`);
    }
  }
}
