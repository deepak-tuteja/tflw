// The prompt people paste into an assistant is printed on three pages, and `llms.txt` is the page it
// sends the assistant to. Nothing else reads either: a prompt that drifted, or a topic or page that
// was renamed, would mislead an assistant in somebody else's project and never fail here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(`../../../${p}`, import.meta.url));
const read = (p) => readFileSync(at(p), 'utf8');
const LLMS = read('packages/docs-site/public/llms.txt');
const SITE = 'https://deepak-tuteja.github.io/tflw/';
const prompt = (p) => /^```text\n(Set up tflw in this project[\s\S]*?)\n```$/m.exec(read(p))?.[1];
const tflw = (...args) => spawnSync(process.execPath, [at('packages/cli/dist/cli.cjs'), ...args], { encoding: 'utf8' });

test('the prompt is the same wherever it is printed, and names the page for assistants', () => {
  const page = prompt('packages/docs-site/src/content/docs/runbook/with-claude.md');
  assert.ok(page, 'the prompt is on its page');
  assert.ok(page.includes(`${SITE}llms.txt`));
  for (const p of ['README.md', 'packages/docs-site/src/content/docs/getting-started.md']) assert.equal(prompt(p), page, p);
});

test('every docs topic llms.txt names is one the tool prints', () => {
  const topics = [...LLMS.matchAll(/npx tflw docs ([a-z-]+)/g)].map((m) => m[1]);
  assert.ok(topics.length >= 9, `found ${topics.length} topics`);
  for (const t of topics) assert.equal(tflw('docs', t).status, 0, `tflw docs ${t}`);
});

test('every command llms.txt names is one the tool has', () => {
  const commands = new Set([...LLMS.matchAll(/npx tflw ([a-z][a-z-]*)/g)].map((m) => m[1]));
  const help = tflw('--help').stdout;
  assert.ok(commands.size >= 5, [...commands].join(' '));
  for (const c of commands) assert.match(help, new RegExp(`^  tflw ${c} `, 'm'), c);
});

test('every page llms.txt links to is in the site', () => {
  const pages = [...LLMS.matchAll(/\]\(https:\/\/deepak-tuteja\.github\.io\/tflw\/([^)]*)\)/g)].map((m) => m[1]);
  assert.ok(pages.length >= 4, `found ${pages.length} pages`);
  for (const p of pages) assert.ok(existsSync(at(`packages/docs-site/src/content/docs/${p}.md`)), p);
});
