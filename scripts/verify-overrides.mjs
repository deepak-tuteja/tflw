#!/usr/bin/env node
// `M271` (`D1457`) — every npm `overrides` entry is written down, build-only, and still needed.
//
// The rule is that an advisory is fixed by moving to a version without it. An override instead hands a
// package a version its author never asked for, so it is allowed only where no fixed release exists and
// the parent is a build tool — and it has to leave when the parent catches up, which nobody remembers
// by themselves. This gate remembers. For each `overrides.<parent>.<package>` in `package.json`:
//   1. `scripts/overrides.json` carries a written reason, and names nothing that is not overridden;
//   2. every locked copy of the parent and the package is a development dependency; and
//   3. the version locked for the parent is outside the range the parent itself asks for. Once it is
//      inside, npm would choose it anyway and the override is clutter: remove it.
// It reads the lockfile and nothing else, so only a change to the lockfile can turn it red.
//
// Usage:  node scripts/verify-overrides.mjs
//         node scripts/verify-overrides.mjs --self-test

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

/** Whether `version` is in `range`, for the exact, `^` and `~` forms. Any other form throws: a range
 * this cannot read must not be reported as outside. */
export function inRange(version, range) {
  const v = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  const r = /^([\^~]?)(\d+)\.(\d+)\.(\d+)$/.exec(range);
  if (!v || !r) throw new Error(`cannot compare ${version} with the range ${range}`);
  const [a, b, c] = v.slice(1).map(Number);
  const [x, y, z] = r.slice(2).map(Number);
  const atLeast = a !== x ? a > x : b !== y ? b > y : c >= z;
  if (r[1] === '') return a === x && b === y && c === z;
  if (r[1] === '~') return atLeast && a === x && b === y;
  return atLeast && a === x && (x > 0 || (b === y && (y > 0 || c === z)));
}

/** The lock entry a package at `from` resolves `name` to, walking up as Node does. */
function resolveFrom(packages, from, name) {
  for (let at = from; ;) {
    const key = `${at ? `${at}/` : ''}node_modules/${name}`;
    if (packages[key]) return packages[key];
    if (!at) return null;
    const up = at.lastIndexOf('/node_modules/');
    at = up < 0 ? '' : at.slice(0, up);
  }
}

/** Every problem, as a sentence; an empty list is a pass. */
export function judge(overrides, packages, entries) {
  const problems = [];
  const pairs = [];
  for (const [parent, value] of Object.entries(overrides ?? {})) {
    if (typeof value !== 'object') { problems.push(`the override of ${parent} is global — name the parent that needs it`); continue; }
    for (const name of Object.keys(value)) pairs.push([parent, name]);
  }
  for (const e of entries) if (!pairs.some(([p, n]) => p === e.parent && n === e.package)) problems.push(`scripts/overrides.json explains ${e.parent} > ${e.package}, which package.json does not override — remove it`);
  for (const [parent, name] of pairs) {
    const id = `${parent} > ${name}`;
    const reason = entries.find((e) => e.parent === parent && e.package === name)?.reason;
    if (typeof reason !== 'string' || reason.trim().length < 20) problems.push(`${id} has no written reason in scripts/overrides.json`);
    const parents = Object.entries(packages).filter(([k]) => k.endsWith(`node_modules/${parent}`));
    if (parents.length === 0) { problems.push(`${id}: ${parent} is not in the lockfile — remove the override`); continue; }
    let needed = false;
    for (const [key, meta] of parents) {
      const range = meta.dependencies?.[name];
      if (!range) continue;
      const child = resolveFrom(packages, key, name);
      if (!child) { problems.push(`${id}: the lockfile has no ${name} for ${key}`); needed = true; continue; }
      if (!meta.dev || !child.dev) problems.push(`${id} is not development-only — an override may not reach code tflw ships`);
      try { if (!inRange(child.version, range)) needed = true; } catch (e) { problems.push(`${id}: ${e.message}`); needed = true; }
    }
    if (!needed) problems.push(`${id} is no longer needed — ${parent} accepts the locked version by itself; remove the override and its reason`);
  }
  return { problems, count: pairs.length };
}

function selfTest() {
  const lock = (over = {}) => ({ 'node_modules/tool': { version: '1.0.0', dev: true, dependencies: { dep: '^6.0.0' } }, 'node_modules/dep': { version: '7.0.0', dev: true }, ...over });
  const why = [{ parent: 'tool', package: 'dep', reason: 'tool 1.0.0 asks for a dep with an advisory' }];
  const o = { tool: { dep: '^7.0.0' } };
  const fails = (text, ...args) => { const { problems } = judge(...args); return problems.length === 1 && problems[0].includes(text); };
  const throws = (fn) => { try { fn(); return false; } catch { return true; } };
  const cases = [
    ['a needed, explained, development-only override passes', () => judge(o, lock(), why).problems.length === 0],
    ['no overrides at all passes', () => judge(undefined, lock(), []).problems.length === 0],
    ['an override with no reason fails', () => fails('no written reason', o, lock(), [])],
    ['a reason for an override that is gone fails', () => fails('does not override', {}, lock(), why)],
    ['a parent that now accepts the version fails', () => fails('no longer needed', o, lock({ 'node_modules/tool': { version: '1.1.0', dev: true, dependencies: { dep: '^7.0.0' } } }), why)],
    ['a parent that dropped the package fails', () => fails('no longer needed', o, lock({ 'node_modules/tool': { version: '2.0.0', dev: true } }), why)],
    ['a parent that left the lockfile fails', () => fails('not in the lockfile', o, { 'node_modules/dep': { version: '7.0.0', dev: true } }, why)],
    ['an override that reaches a shipped package fails', () => fails('not development-only', o, lock({ 'node_modules/dep': { version: '7.0.0' } }), why)],
    ['a global override fails', () => fails('is global', { dep: '^7.0.0' }, lock(), [])],
    ['a nested copy is the one compared', () => fails('no longer needed', o, lock({ 'node_modules/tool/node_modules/dep': { version: '6.1.0', dev: true } }), why)],
    ['the ranges: ^, ~, exact and ^0', () => inRange('7.2.0', '^7.1.0') && !inRange('8.0.0', '^7.1.0') && !inRange('7.0.9', '^7.1.0') && inRange('7.1.4', '~7.1.0') && !inRange('7.2.0', '~7.1.0') && !inRange('7.1.1', '7.1.0') && !inRange('0.3.0', '^0.2.0')],
    ['a range it cannot read throws rather than reads as outside', () => throws(() => inRange('7.0.0', '>=6 <8'))],
  ];
  let bad = 0;
  for (const [name, fn] of cases) {
    const ok = fn();
    console.log(`  ${ok ? '✓' : '✗'} ${name}`);
    if (!ok) bad++;
  }
  console.log(bad === 0 ? `\n✓ ${cases.length} controls pass.` : `\n✗ ${bad} of ${cases.length} controls failed.`);
  return bad === 0 ? 0 : 1;
}

function run() {
  const read = (f) => JSON.parse(readFileSync(join(ROOT, f), 'utf8'));
  const { problems, count } = judge(read('package.json').overrides, read('package-lock.json').packages, read('scripts/overrides.json').entries);
  if (problems.length) {
    console.error(`✗ ${problems.length} override problem${problems.length === 1 ? '' : 's'}:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    return 1;
  }
  console.log(`✓ ${count} override${count === 1 ? '' : 's'}, each explained, development-only and still needed.`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(process.argv.includes('--self-test') ? selfTest() : run());
