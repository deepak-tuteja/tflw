// The guide pages whose picture shows a run: each section's own samples are run by tflw, in a project
// put together from the page, against `service.mjs`.
//
// What a section can hold, all of it read from the page's fences:
//   ```tflw                         tests. One that opens with `# shared/x.tflw` is that file
//   ```tflw-config                  is `tflw.config`, for this section and the ones after it
//   ```ts, ```js, ```csv, ```json   a file, named by its first line's comment
//   ```sh                           with a `npx tflw …` line: that command runs in place of `tflw run`
//
// A `fragment` is not run, and a section with nothing to run has no picture of its own: the one before
// it stays. The seed and the clock are fixed, so a made-up value is the same at every recording.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
export function projectsOf(sections) {
  const files = {};
  let config = '';
  return sections.flatMap(({ id, fences }) => {
    let tests = '';
    let command = null;
    for (const { lang, info, code } of fences) {
      const named = /^(?:#|\/\/) (\S+\.\w+)\n/.exec(code);
      if (named) files[named[1]] = code.slice(named[0].length);
      else if (lang === 'tflw-config') config = code;
      else if (lang === 'tflw' && !info.includes('fragment')) tests += `${code}\n`;
      else if (lang === 'sh') command ??= /^npx tflw (.*?)\s*(?:#.*)?$/m.exec(code)?.[1] ?? null;
    }
    if (tests === '' && command === null) return [];
    return [{ id, command: command ?? 'run', files: { ...files, 'tflw.config': config, ...(tests === '' ? {} : { 'page.tflw': tests }) } }];
  });
}

const tidy = (text, address) => text.replaceAll(address, '').replace(/ \([\d.]+ms\)/g, '').replace(/ \([\d.]+ ?m?s\)/g, '');

const short = (text) => (text.length > 130 ? `${text.slice(0, 80)} … ${text.slice(-24)}` : text);
const signatureOf = (s) => Object.entries(s.request?.headers ?? {}).find(([name]) => name.toLowerCase() === 'stripe-signature')?.join(': ');

/** A step as the picture shows it. What a passed check says is what the line says, so it says nothing. */
const stepOf = (address) => (s) => ({
  code: s.source.trim().split('\n')[0],
  ok: s.ok,
  ...(s.ok && s.kind === 'expect' ? {} : { says: short(tidy(s.detail.split('\n')[0], address)) }),
  // A signature is the one thing about a request that its line in the test does not say.
  ...(signatureOf(s) ? { signed: signatureOf(s) } : {}),
});

async function runSection({ id, command, files }) {
  const server = await startService();
  const address = `http://127.0.0.1:${server.address().port}`;
  const dir = mkdtempSync(join(tmpdir(), 'tflw-page-'));
  try {
    for (const [name, code] of Object.entries(files)) {
      const file = join(dir, name);
      mkdirSync(dirname(file), { recursive: true });
      const base = /^env \w+ default/m.test(code) ? '' : `env local default\n  api "${address}"\n`;
      writeFileSync(file, name === 'tflw.config' ? base + code.replaceAll('http://localhost:3000', address) : code);
    }
    let output = '';
    const args = command.split(/\s+/);
    if (args[0] === 'run') args.push('--seed', '42', '--now', '2027-03-01T09:00:00Z');
    await new Promise((done) => {
      const env = { ...process.env, STRIPE_WEBHOOK_SECRET: SECRET, ADMIN_EMAIL: 'admin@example.com', ADMIN_PW: 'a-password' };
      const child = spawn(process.execPath, [CLI, ...args, '--no-color'], { cwd: dir, env });
      child.stdout.on('data', (c) => (output += c));
      child.stderr.on('data', (c) => (output += c));
      child.on('exit', done);
    });
    if (args[0] !== 'run') return { id, command, output: tidy(output, address).trimEnd() };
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
        steps: (t.steps ?? []).filter((s) => s.kind !== 'seed').map(step),
      })),
    };
  } finally {
    server.close();
    server.closeAllConnections();
    rmSync(dir, { recursive: true, force: true });
  }
}

/** A page's picture: what tflw said about each section. */
export const runPage = async (page) => ({ sections: await Promise.all(projectsOf(sectionsOf(readFileSync(new URL(`${page}.md`, DOCS), 'utf8'))).map(runSection)) });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // `node example/pages.mjs guide/variables` prints one page's runs, for whoever is writing it.
  for (const s of (await runPage(process.argv[2])).sections) {
    console.log(`\n## ${s.id}  (tflw ${s.command})`);
    if (s.output !== undefined) console.log(s.output);
    for (const t of s.tests ?? []) {
      console.log(`${t.skipped ? '-' : t.ok ? '✓' : '✗'} ${t.name}${t.flaky ? ' (flaky)' : ''}${t.why ? ` (${t.why})` : ''}`);
      for (const p of [...(t.before ?? []).flat(), ...t.steps]) console.log(`    ${p.ok ? '✓' : '✗'} ${p.code}${p.says ? `   → ${p.says}` : ''}${p.signed ? ` [${p.signed}]` : ''}`);
    }
  }
}
