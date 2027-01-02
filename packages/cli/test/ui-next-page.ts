// What the tests of the page being built (`tflw ui --next`) share: building it, serving a project,
// reads that wait for the thing they read, and what makes a screen unreadable.

import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Browser, Page } from 'playwright';
import type { RunReport } from '@tflw/runtime';
import { UiServer } from '../src/ui-server.js';
import { coverageBuildArgs } from './ui-coverage.js';
import { settle, untilEqual } from './settle.js';

const here = dirname(fileURLToPath(import.meta.url));
const uiRoot = join(here, '..', '..', 'ui');
const cliEntry = join(here, '..', 'src', 'cli.ts');
const tsxLoader = import.meta.resolve('tsx');
const TOKEN = 'next-page-test-token-0123456789ab';

export async function buildPage(outDir: string): Promise<void> {
  const manifest = createRequire(uiRoot).resolve('vite/package.json');
  const vite = join(dirname(manifest), (JSON.parse(await readFile(manifest, 'utf8')) as { bin: { vite: string } }).bin.vite);
  await new Promise<void>((done, fail) => execFile(process.execPath, [vite, 'build', '--outDir', outDir, '--logLevel', 'warn', ...coverageBuildArgs()], { cwd: uiRoot }, (e, out, err) => (e === null ? done() : fail(new Error(`${out}${err}`)))));
}

export async function serve(dir: string, staticDir: string): Promise<{ server: UiServer; url: string }> {
  const server = new UiServer({ token: TOKEN, root: dir, cliEntry, execArgv: ['--import', tsxLoader], staticDir, page: 'next.html' });
  return { server, url: `http://127.0.0.1:${await server.listen(0)}/?token=${TOKEN}` };
}

/** `tflw run` in a folder, whatever it ends on. */
export const execRun = (dir: string, ...args: string[]): Promise<void> =>
  new Promise((done) => execFile(process.execPath, ['--import', tsxLoader, cliEntry, 'run', '--no-color', ...args], { cwd: dir, maxBuffer: 1 << 26 }, () => done()));

export async function newestOf(dir: string): Promise<RunReport> {
  const runs = (await readdir(join(dir, 'report', 'runs'))).sort();
  return JSON.parse(await readFile(join(dir, 'report', 'runs', runs.at(-1)!, 'results.json'), 'utf8')) as RunReport;
}

/** A page that remembers what its own rules refused and what broke in it. */
export async function newPageIn(browser: Browser, options?: Parameters<Browser['newPage']>[0]): Promise<Page> {
  const p = await browser.newPage(options);
  p.setDefaultTimeout(20_000);
  await p.addInitScript({ content: "window.__refused = []; document.addEventListener('securitypolicyviolation', (e) => window.__refused.push(e.violatedDirective)); addEventListener('error', (e) => window.__refused.push(String(e.message)));" });
  return p;
}
export const refused = (p: Page): Promise<readonly string[]> => p.locator('html').evaluate((el) => (el.ownerDocument.defaultView as unknown as { __refused: string[] }).__refused);

export async function settlesOn<T>(p: Page, what: string, got: () => Promise<T>, want: T): Promise<void> {
  const s = await settle(got, untilEqual(want), { attempts: 100, delayMs: 50, page: p });
  assert.deepEqual(s.value, want, what);
}
export const textOn = (p: Page, selector: string): Promise<string> => p.locator(selector).first().innerText();
/** Waits until the text there matches, and shows what it was when it never does. */
export async function saysOn(p: Page, selector: string, want: RegExp): Promise<void> {
  const s = await settle(() => textOn(p, selector), { what: `text matching ${want}`, reached: (v) => want.test(v), rule: 'equal' }, { attempts: 100, delayMs: 50, page: p });
  assert.match(s.value, want);
}

/** What is wrong with the screen as it is: text too faint or small, a target too small, a page wider
 *  than its window, a design record's number, a button with no name. Run in the page, as text: this
 *  package's tests have no DOM in their types. */
const FAULTS = `(() => {
  const rgb = (c) => { const m = c.match(/[\\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; };
  const over = (f, g) => [0, 1, 2].map((i) => f[i] * f[3] + g[i] * (1 - f[3]));
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const behind = (e) => {
    const layers = [];
    for (let n = e; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      const g = /linear/.test(s.backgroundImage) ? s.backgroundImage.match(/rgba?\\([^)]*\\)/g) : null;
      if (g) { layers.push(g.map(rgb)); if (g.every((x) => rgb(x)[3] === 1)) break; }
      const c = rgb(s.backgroundColor);
      if (c[3] > 0) { layers.push([c]); if (c[3] === 1) break; }
    }
    let out = [[255, 255, 255]];
    for (const layer of layers.reverse()) out = out.flatMap((o) => layer.map((l) => over(l, o)));
    return out;
  };
  const faults = new Set();
  let words = 0;
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const t = walk.currentNode.data.trim();
    const e = walk.currentNode.parentElement;
    if (t === '' || !e.checkVisibility() || e.closest('script, .sr, .skip, svg')) continue;
    // The page's own words: what a test is called or holds is its author's.
    if (!e.closest('[data-test], .r, .test h1, .src, .cm-editor, .words, .tree, [data-failed], h3, pre, .tag')) words += t.split(/\\s+/).length;
    const s = getComputedStyle(e);
    const px = parseFloat(s.fontSize);
    if (px < 11) faults.add('small text: ' + t);
    if (e.closest('.b:disabled')) continue;
    const need = px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5;
    for (const g of behind(e)) {
      const a = lum(over(rgb(s.color), g));
      const b = lum(g);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < need) faults.add('faint: ' + t.slice(0, 40) + ' ' + ratio.toFixed(2));
    }
  }
  for (const e of document.querySelectorAll('button, input, summary')) {
    const r = e.getBoundingClientRect();
    if (r.width > 0 && (r.height < 23.5 || r.width < 23.5)) faults.add('small target: ' + e.textContent.slice(0, 30) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
    if (e.tagName === 'BUTTON' && !(e.getAttribute('aria-label') || e.textContent.trim())) faults.add('a button with no name');
  }
  for (const q of ['html', '.top', 'main', 'nav', 'aside']) {
    const e = document.querySelector(q);
    if (!e || e.scrollWidth <= e.clientWidth) continue;
    const edge = e.getBoundingClientRect().left + e.clientLeft + e.clientWidth - e.scrollLeft;
    const out = [...e.querySelectorAll('*')].filter((x) => x.getBoundingClientRect().right > edge + 0.5).at(-1);
    faults.add('wider than its window: ' + q + ' at ' + innerWidth + ', by ' + (out ? out.tagName + '.' + out.className + ' ' + out.textContent.slice(0, 30) : '?'));
  }
  if (document.documentElement.scrollHeight > innerHeight + 1) faults.add('the page scrolls as a whole, by ' + (document.documentElement.scrollHeight - innerHeight));
  for (const n of document.body.innerText.match(/\\b[MD]\\d{3,4}\\b/g) ?? []) faults.add('a design record: ' + n);
  for (const a of document.getAnimations()) faults.add('something moves: ' + (a.animationName ?? a.transitionProperty) + ' on ' + a.effect.target.className);
  return { faults: [...faults], words };
})()`;
export const faultsOf = (p: Page): Promise<{ faults: string[]; words: number }> => p.evaluate(FAULTS);
