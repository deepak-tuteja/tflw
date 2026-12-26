// The mapping tables on the *coming from* pages (`M277c`), held to the language.
//
// `verify-docs.mjs` checks fences, and these pages' real claims are in table cells: "this Postman
// line becomes that tflw line". A cell is a sample a reader will copy, so every code span in a tflw
// column is classified here and the ones that are tflw go through the shipped CLI's `check`. A span
// this file cannot classify is a failure, not a skip, so a new row cannot arrive unchecked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMING_FROM } from '../src/lib/walkthrough.mjs';

const DOCS = fileURLToPath(new URL('../src/content/docs', import.meta.url));
const CLI = fileURLToPath(new URL('../../cli/dist/cli.cjs', import.meta.url));

/** Every code span in the last column of a page's tables, with its line. */
export function tableSpans(text) {
  return text.split('\n').flatMap((line, i) => {
    if (!line.startsWith('|') || /^\|[-|]+\|$/.test(line)) return [];
    // A `|` inside a cell is written `\|`.
    const cells = line.slice(1, -1).split(/(?<!\\)\|/).map((c) => c.trim().replaceAll('\\|', '|'));
    return [...cells.at(-1).matchAll(/`([^`]+)`/g)].map((m) => ({ line: i + 1, code: m[1] }));
  });
}

/** Spans that name a thing rather than show a line of it: a word of the language, a command, a tag. */
const NAMES = /^(?:before(?: file)?|after(?: file)?|action|header|stub|as|let|contains|env|init|open|check|within|mask|skip|import|parallel|users|rps|viewport|p95 duration|spike (?:users|rps)|wait until api|report\/[\w.]*|tflw\.config|\.env|@\w+|\{id\}|id|\/orders\/\{id\}|--[\w-]+(?: (?:[!\w]+|\d+\/\d+))?|npx tflw (?:run(?: --\w+ \w+)?|ui|(?:record|pick) \/\w+))$/;

const STEP = /^(?:click|double click|fill|select|tick|untick|press|hover|scroll to|drag|drop file|accept dialog|open|stub|pause)(?: |$)/;
const LOCATOR = /^(?:button|field|text|list|css|xpath) "/;

/** One span as a whole `.tflw` file or config, or `null` for a name. */
export function asProgram(code) {
  const about = (l) => `test "t"\n  api GET /x\n  ${l}\n`;
  const value = (v) => `test "t"\n  let v = ${v}\n  api POST /x body { v: {v} }\n  expect status equals 200\n`;
  const page = (l) => `test "t"\n  open "/"\n  ${l}\n  expect text "x" is visible\n`;
  const load = (workload, extra) => `test "t"\n  ${workload}\n  threshold error rate is less than 1%\n${extra}  api POST /orders body { v: 1 }\n  expect status equals 200\n`;
  const c = code.replaceAll('{ … }', '{ id: 1 }').replaceAll('"…"', '"abc"');
  if (NAMES.test(code)) return null;
  if (/^(?:expect|check) (?:text|button|field|list|css|page) /.test(c) || /^(?:wait until (?:request|status)|within|switch to|download as|element) ?/.test(c)) {
    if (/^(?:within|switch to|download as) ?/.test(c)) return { test: `test "t"\n  open "/"\n  ${c}\n    click text "x"\n  expect text "x" is visible\n` };
    if (/^element /.test(c)) return { test: `${c}\n\n${page(`click ${c.split(' ')[1]}`)}` };
    return { test: page(c) };
  }
  if (/^is (?:enabled|disabled|checked)$/.test(c)) return { test: page(`expect button "x" ${c}`) };
  if (LOCATOR.test(c)) return { test: page(`click ${c}`) };
  if (/^wait until api /.test(c)) return { test: `test "t"\n  ${c}\n    expect status equals 200\n` };
  if (/^(?:hold|ramp|run) /.test(c)) return { test: /^hold \d+ for/.test(c) ? load(`spike users\n    ${c}`, '') : load(c, '') };
  if (/^to \d/.test(c)) return { test: load(`spike users\n    ${c}`, '') };
  if (/^threshold /.test(c)) return { test: /^threshold error rate/.test(c) ? load('hold 2 rps for 1s', '').replace('threshold error rate is less than 1%', c) : load('hold 2 rps for 1s', `  ${c}\n`) };
  if (/^pause /.test(c)) return { test: load('hold 2 rps for 1s', `  ${c}\n`) };
  if (STEP.test(c)) return { test: page(c) };
  if (/^retry \d+$/.test(c)) return { test: about('expect status equals 200').replace('"t"', `"t" ${c}`) };
  if (/^(?:expect|check) /.test(c)) return { test: about(c) };
  if (/^(?:is|matches|has) /.test(c)) return { test: about(`expect body.v ${c}`) };
  if (/^capture /.test(c)) return { test: about(`expect status equals 200\n  ${c}`) };
  if (/^let /.test(c)) return { test: `test "t"\n  ${c}\n  api GET /x\n    header "X" is "{cred}"\n  expect status equals 200\n` };
  if (/^header /.test(c)) return { test: `test "t"\n  let cred = "x"\n  api GET /x\n    ${c}\n  expect status equals 200\n` };
  if (/^api "/.test(c)) return { config: `env local default\n  ${c.replace('https://…', 'https://shop.example')}\n` };
  if (/^api /.test(c)) return { test: `test "t"\n  ${c}\n  expect status equals 200\n` };
  if (/^with each /.test(c)) return { test: `${c}\ntest "t {sku}"\n  api GET /x/{sku}\n  expect status equals 200\n` };
  if (/^(?:random|unique|now|format|env\()/.test(c)) return { test: value(c) };
  throw new Error(`a tflw column shows \`${code}\`, and this test does not know what it is`);
}

function check({ test: source, config }) {
  const dir = mkdtempSync(join(tmpdir(), 'tflw-coming-from-'));
  try {
    mkdirSync(join(dir, 'data'));
    writeFileSync(join(dir, 'data', 'orders.csv'), 'sku,qty\nMUG-1,2\n');
    writeFileSync(join(dir, 'a.pdf'), '%PDF-1.4\n');
    writeFileSync(join(dir, 'tflw.config'), `require env API_KEY\n${config ?? 'env local default\n  api "http://127.0.0.1:4720"\n  web "http://127.0.0.1:4720"\n'}`);
    writeFileSync(join(dir, 't.tflw'), source ?? 'test "t"\n  api GET /x\n  expect status equals 200\n');
    const r = spawnSync(process.execPath, [CLI, 'check', '--no-color'], { cwd: dir, encoding: 'utf8' });
    return { ok: r.status === 0, output: r.stdout + r.stderr };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

for (const page of COMING_FROM) {
  test(`${page.text}: every tflw snippet in its tables checks`, () => {
    const spans = tableSpans(readFileSync(join(DOCS, `${page.link}.md`), 'utf8'));
    const programs = spans.map((s) => ({ ...s, program: asProgram(s.code) })).filter((s) => s.program);
    assert.ok(programs.length >= 25, `only ${programs.length} snippets found — the tables are not being read`);
    const bad = programs.map((p) => ({ ...p, ...check(p.program) })).filter((p) => !p.ok);
    assert.deepEqual(bad.map((b) => `${page.link}:${b.line} \`${b.code}\`\n${b.output}`), []);
  });
}

test('control: a snippet the language refuses is caught, and an unknown one is not skipped', () => {
  const [span] = tableSpans('| Old | tflw |\n|---|---|\n| `x` | `expect status is at least 200` |');
  assert.equal(span.code, 'expect status is at least 200');
  assert.equal(check(asProgram(span.code)).ok, false);
  assert.throws(() => asProgram('assert body ok'), /does not know what it is/);
});
