// Runs every example the main pages show and writes what tflw answered to `src/tops/data/`, so a
// number, a message or a finding on those pages is one a run produced.
//
//   node example/run.mjs            run them and write the data and the pictures
//   node example/run.mjs --pages    only the pictures beside the guide's pages
//   node example/run.mjs --check    run them and compare with what is written, times aside. The shop
//                                   answers at once then, so a slow computer changes no result
//
// Every example gets a shop of its own on a free port, so they run side by side. Needs the built
// CLI (`npm run build`) and Playwright's Chromium.
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { hostname, tmpdir, userInfo } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { runPage } from './pages.mjs';
import { pictureOf, samplesOf, testsOf } from './scroll.mjs';
import { startMembers } from './members.mjs';
import { startShop } from './shop.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const CLI = join(here, '../../cli/dist/cli.cjs');
const DATA = join(here, '../src/tops/data');
const PICTURES = join(here, '../public/tops');
/** The sizes of crowd the Load page's slider stops at. What it shows in between is worked out. */
const CROWDS = [1, 10, 20, 30, 40, 50, 60, 80, 100];

const checking = process.argv.includes('--check');
const addressOf = (server) => `http://127.0.0.1:${server.address().port}`;
const stop = (server) => (server.close(), server.closeAllConnections());

/** Runs one example against `server` in a copy of its folder; resolves with `results.json`. */
async function run(name, server, edit = (source) => source) {
  const dir = mkdtempSync(join(tmpdir(), 'tflw-example-'));
  try {
    cpSync(join(here, name), dir, { recursive: true, filter: (f) => !f.endsWith('report') });
    const file = join(dir, `${name}.tflw`);
    writeFileSync(file, edit(readFileSync(file, 'utf8')));
    // A check asks what tflw says, and not how fast this computer is with nine crowds on it.
    const config = join(dir, 'tflw.config');
    if (checking) writeFileSync(config, readFileSync(config, 'utf8').replace('api 5s', 'api 60s').replace('browser 3s', 'browser 15s'));
    let output = '';
    await new Promise((done) => {
      const child = spawn(process.execPath, [CLI, 'run', '--no-color'], { cwd: dir, env: { ...process.env, SHOP_URL: addressOf(server) } });
      child.stdout.on('data', (c) => (output += c));
      child.stderr.on('data', (c) => (output += c));
      child.on('close', done);
    });
    try {
      return Object.defineProperty(JSON.parse(readFileSync(join(dir, 'report/results.json'), 'utf8')), 'printed', { value: output });
    } catch {
      throw new Error(`the ${name} example wrote no results:\n${output}`);
    }
  } finally {
    stop(server);
    // On Windows a browser that has just ended can hold its folder for a moment.
    await rm(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  }
}

const must = (ok, what) => {
  if (!ok) throw new Error(what);
};
// A check run says whether the pages are still true, not how fast this computer is right now.
const patient = (source) => (checking ? source.replace(/(duration is less than) \w+/, '$1 60s') : source);
const pathOf = (url) => url?.replace(/^https?:\/\/[^/]+/, '');
const requestMs = (step) => Number(/\(([\d.]+)ms\)/.exec(step.detail)?.[1]);
const round = (n) => Math.round(n * 100) / 100;

/** The four tests of `shop.tflw`: a pass of each kind, and the one real failure. */
async function shop() {
  const source = readFileSync(join(here, 'shop/shop.tflw'), 'utf8').split('\n');
  const report = await run('shop', await startShop(0, { doorOpen: true, busy: !checking }));
  must(report.passed === 3 && report.failed === 1 && report.findings.length === 1, 'shop.tflw should pass three tests and find the open cookie');
  const [finding] = report.findings;
  return {
    passed: report.passed,
    failed: report.failed,
    total: report.total,
    env: report.env,
    ms: report.durationMs,
    tests: report.tests.map((t) => {
      let end = t.line;
      while (source[end]?.trim()) end++;
      return {
        name: t.name,
        line: t.line,
        ok: t.ok,
        source: source.slice(t.line - 1, end),
        steps: (t.steps ?? []).map((s) => ({
          kind: s.kind,
          line: s.line,
          ok: s.ok,
          ms: round(requestMs(s) || s.durationMs),
          ...(s.kind === 'api' ? { method: s.request.method, path: pathOf(s.request.url), status: s.response.status } : {}),
          ...(s.kind === 'api' && t.kind === 'functional' ? { body: JSON.parse(s.response.bodyText) } : {}),
        })),
        ...(t.surface ? { surface: { discovered: t.surface.discovered, sent: t.surface.sent, withheld: t.surface.withheld } } : {}),
        ...(t.metrics
          ? {
              load: {
                requests: t.metrics.iterations,
                failed: t.metrics.failures,
                users: t.workload.target,
                p50: t.metrics.durations.p50,
                p95: t.metrics.durations.p95,
                limit: t.thresholds[0].target,
                histogram: t.metrics.histogram.map((b) => [b.value, b.count]),
              },
            }
          : {}),
      };
    }),
    finding: { rule: finding.rule, severity: finding.severity, says: finding.description, detail: finding.detail, endpoint: finding.endpoint, line: finding.line },
  };
}

/** Every check and step the API and Browser pages offer, run once; then the same page rearranged. */
async function parts() {
  const [plain, moved] = await Promise.all([run('parts', await startShop(0), patient), run('parts', await startShop(0, { shuffled: true }), patient)]);
  must(plain.failed === 0, `parts.tflw should pass: ${JSON.stringify(plain.tests.flatMap((t) => t.steps.filter((s) => !s.ok).map((s) => s.detail)))}`);
  must(moved.failed === 0, 'parts.tflw should still pass when the order form is rearranged');
}

/** The pages whose picture follows the scroll: every one with a `scroll:` in its frontmatter. */
const DOCS = join(here, '../src/content/docs');
const SCROLL = readdirSync(DOCS, { recursive: true })
  .map((f) => f.replaceAll('\\', '/'))
  .filter((f) => f.endsWith('.md'))
  .sort()
  .map((f) => [f.replace('.md', ''), /^---\n[\s\S]*?^scroll: (\w+)$[\s\S]*?^---$/m.exec(readFileSync(join(DOCS, f), 'utf8'))?.[1]])
  .filter(([, kind]) => kind);
async function scroll() {
  const pictures = SCROLL.map(async ([page, kind]) => {
    if (kind !== 'answer') return [page, await runPage(page)];
    const samples = samplesOf(page);
    const report = await run('sums', await startShop(0), () => patient(testsOf(samples)));
    return [page, pictureOf(samples, report)];
  });
  const pages = Object.fromEntries(await Promise.all(pictures));
  // The pictures of web pages become files, named by where they stand.
  const shots = {};
  for (const [page, { sections }] of Object.entries(pages)) {
    for (const [i, s] of sections.entries()) {
      for (const [j, t] of (s.tests ?? []).entries()) {
        if (!t.shot) continue;
        const name = `${page.replace('/', '-')}-${i + 1}${j ? `-${j + 1}` : ''}.webp`;
        shots[name] = await sharp(Buffer.from(t.shot, 'base64')).webp({ quality: 70 }).toBuffer();
        t.shot = name;
      }
    }
  }
  return [pages, shots];
}

const SHOTS = join(here, '../public/shots');
function writeShots(shots) {
  rmSync(SHOTS, { recursive: true, force: true });
  mkdirSync(SHOTS, { recursive: true });
  for (const [name, bytes] of Object.entries(shots)) writeFileSync(join(SHOTS, name), bytes);
}

/** What tflw says when the basket's sum is wrong. */
async function sums() {
  const report = await run('sums', await startShop(0, { wrongSum: true }));
  const said = report.tests.map((t) => /expected (body\.\w+) to equal (\d+), but got (\d+)/.exec(JSON.stringify(t)));
  must(said.every(Boolean), 'sums.tflw should fail both tests with a sentence about the sum');
  return Object.fromEntries(said.map((m) => [m[1], { expected: Number(m[2]), got: Number(m[3]) }]));
}

/** The first two tests of `shop.tflw` against a shop that sums wrongly and has renamed a button, and
 * the answer whose cookie the crawl objects to: what the home page shows under *When a test fails*. */
async function failures() {
  const report = await run('shop', await startShop(0, { wrongSum: true, renamed: true }), (s) => s.split('\n').slice(0, 11).join('\n') + '\n');
  const [api, browser] = report.tests.map((t) => t.steps.at(-1));
  const [, expected, got] = /to equal (\d+), but got (\d+)/.exec(api.detail) ?? [];
  const [, nearest] = /nearest matches on the page:\s+- `([^`]+)`/.exec(browser.detail) ?? [];
  must(expected && nearest, 'the wrong sum and the renamed button should each fail with a sentence that says so');
  const server = await startShop(0, { doorOpen: true });
  const cookie = (await fetch(addressOf(server))).headers.get('set-cookie');
  stop(server);
  return {
    api: { line: api.line, expected: Number(expected), got: Number(got), body: JSON.parse(report.tests[0].steps[0].response.bodyText) },
    browser: { line: browser.line, looked: /`([^`]+)`/.exec(browser.detail)[1], nearest },
    cookie,
  };
}

/** The same test held at each size of crowd. */
async function crowd() {
  return Promise.all(
    CROWDS.map(async (users) => {
      const report = await run('crowd', await startShop(0, { busy: !checking }), (s) => s.replace('hold 1 users for 6s', `hold ${users} users for ${checking ? 1 : 6}s`));
      const { metrics } = report.tests[0];
      const when = metrics.timeline.filter((t) => t.failures > 0).map((t) => `${t.failures} in second ${t.offsetSeconds}`);
      must(metrics.failures === 0, `the crowd of ${users} had ${metrics.failures} of ${metrics.iterations} requests fail (${when.join(', ')}). tflw printed:\n${report.printed}`);
      return { users, crowdPassed: report.tests[0].ok, requests: metrics.iterations, p95: metrics.durations.p95, histogram: metrics.histogram.map((b) => [b.value, b.count]) };
    }),
  );
}

/** The crawl of the members' area, and the links it followed, walked again for the map. */
async function crawl() {
  const report = await run('crawl', await startMembers(0));
  const { surface } = report.tests[0];
  const server = await startMembers(0);
  const pages = [{ path: '/', from: -1 }];
  const seen = new Set(['/']);
  for (let i = 0; i < pages.length; i++) {
    const res = await fetch(addressOf(server) + pages[i].path, { headers: { authorization: 'Bearer noor-key' } });
    for (const [, href] of (await res.text()).matchAll(/href="([^"]+)"/g)) {
      if (!seen.has(href)) pages.push({ path: href, from: i });
      seen.add(href);
    }
  }
  stop(server);
  must(pages.length === surface.walked, `tflw walked ${surface.walked} pages and the map has ${pages.length}`);
  must(report.findings.length === 3, `the crawl should find the three open doors, and found ${report.findings.length}`);
  const findings = report.findings.map((f) => ({ rule: f.rule, severity: f.severity, says: f.description, path: /GET (\/\S+)/.exec(`${f.detail} ${f.endpoint}`)[1], line: f.line }));
  return { walked: surface.walked, pages: pages.map((p) => [p.path, p.from]), findings: findings.sort((a, b) => a.path.localeCompare(b.path)) };
}

const DARK =
  ':root{color-scheme:dark}html,body{background:#17171b!important;color:#f2f0ec!important}.note{color:#bdb9b2!important}a{color:#f2a93b!important}' +
  'input:not([type=checkbox]),select{background:#0e0e11!important;color:#f2f0ec!important;border:1px solid #6a6872!important;border-radius:4px}' +
  'button{background:#2c2b33!important;color:#f2f0ec!important;border:1px solid #6a6872!important;border-radius:4px}input[type=checkbox]{accent-color:#f2a93b}';

/** The order form's pictures, in the site's dark, and where each part of it stands. */
async function form() {
  const server = await startShop(0);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ bypassCSP: true, colorScheme: 'dark', viewport: { width: 620, height: 600 }, deviceScaleFactor: 2 });
    page.setDefaultTimeout(3000);
    await page.goto(`${addressOf(server)}/order`);
    await page.addStyleTag({ content: DARK });
    const top = Math.round((await page.getByText('Where it goes').boundingBox()).y - 14);
    const size = { width: 400, height: 520 };
    const pictures = {};
    const picture = async (name) => {
      await page.evaluate(() => (scrollTo(0, 0), document.activeElement?.blur()));
      const png = await page.screenshot({ fullPage: true, clip: { x: 0, y: top, ...size } });
      pictures[`form-${name}.webp`] = await sharp(png).webp({ quality: 60 }).toBuffer();
    };
    const field = (name) => page.getByLabel(name);
    // These two say something else once the form is filled in. A part has to hold the longer of the two.
    const widthOf = (id) => page.evaluate((id) => { const r = document.createRange(); r.selectNodeContents(document.getElementById(id)); return r.getBoundingClientRect().width; }, id);
    const before = { to: await widthOf('to'), 'grind-note': await widthOf('grind-note') };
    await picture('empty');
    await field('Name').fill('Sam Okonjo');
    await picture('name');
    await field('Grind').selectOption('Espresso');
    await picture('grind');
    await field('Email').fill('sam@example.com');
    await field('Address').fill('14 Bridge Street');
    await field('Town').fill('Bristol');
    await field('Postcode').fill('BS1 4ST');
    await field('Gift wrap this order').check();
    await field('Send me offers').uncheck();
    await page.locator('#save').click();
    await page.locator('#toast').waitFor();
    await picture('saved');
    const boxes = await page.evaluate((top) => {
      const words = (e) => {
        const range = document.createRange();
        range.selectNodeContents(e);
        return range.getBoundingClientRect();
      };
      const out = {};
      const put = (name, ...rects) => {
        const x = Math.min(...rects.map((r) => r.x));
        const y = Math.min(...rects.map((r) => r.y));
        const right = Math.min(x + 340, Math.max(...rects.map((r) => r.right)));
        out[name] = [x, y + scrollY - top, right - x, Math.max(...rects.map((r) => r.bottom)) - y].map((n) => Math.round(n * 10) / 10);
      };
      for (const label of document.querySelectorAll('#delivery label')) {
        const control = label.querySelector('input, select');
        put(label.firstChild.textContent.trim() || label.textContent.trim(), words(label), control.getBoundingClientRect());
      }
      put('save', document.querySelector('#save').getBoundingClientRect());
      for (const id of ['toast', 'to', 'grind-note']) put(id, words(document.getElementById(id)));
      return out;
    }, top);
    // The same form in the shop that renamed its button, as the failed test left it.
    const other = await startShop(0, { renamed: true });
    await page.goto(`${addressOf(other)}/order`);
    await page.addStyleTag({ content: DARK });
    await field('Name').fill('Sam Okonjo');
    await field('Grind').selectOption('Espresso');
    await page.evaluate(() => (scrollTo(0, 0), document.activeElement?.blur()));
    const button = await page.locator('#save').boundingBox();
    const png = await page.screenshot({ fullPage: true, clip: { x: 0, y: button.y + button.height + 16 - 210, width: 400, height: 210 } });
    pictures['form-renamed.webp'] = await sharp(png).webp({ quality: 60 }).toBuffer();
    stop(other);
    for (const [id, width] of Object.entries(before)) boxes[id][2] = Math.max(boxes[id][2], Math.round(width * 10) / 10);
    return { size, boxes, pictures };
  } finally {
    await browser.close();
    stop(server);
  }
}

/** What must not differ between two runs: everything except how long things took, a signature, which has
 * the second it was made in it, and the `\` that Windows has in a path where the pages show `/`. */
const TIMES = new Set(['ms', 'p50', 'p95', 'crowdPassed', 'requests', 'histogram', 'boxes']);
const facts = (value) =>
  typeof value === 'string' ? value.replace(/\d+(\.\d+)? ?ms/g, 'some ms').replace(/t=\d+,v1=\w+/, 'a signature').replace(/(?<=\w)\\(?=\w)/g, '/') :
  Array.isArray(value) ? value.map(facts) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).filter(([k]) => !TIMES.has(k)).map(([k, v]) => [k, facts(v)])) : value;

/** Every place where two recordings differ, as `where: was …, is …`. */
const differences = (was, is, at = '') =>
  was && is && typeof was === 'object' && typeof is === 'object'
    ? [...new Set([...Object.keys(was), ...Object.keys(is)])].flatMap((k) => differences(was[k], is[k], `${at}/${k}`))
    : Object.is(was, is) ? [] : [`${at}: was ${JSON.stringify(was)}, is ${JSON.stringify(is)}`];

if (process.argv.includes('--pages')) {
  const [pages, shots] = await scroll();
  writeFileSync(join(DATA, 'scroll.json'), `${JSON.stringify(pages)}\n`);
  writeShots(shots);
  process.exit();
}

const [ran, wrong, broken, crowds, map, [beside, shots], { pictures, ...page }] = await Promise.all([shop(), sums(), failures(), crowd(), crawl(), scroll(), form(), parts()]);
const files = { 'shop.json': { ...ran, wrong }, 'failures.json': broken, 'crowd.json': crowds, 'crawl.json': map, 'scroll.json': beside, 'form.json': page };

// The report these come from names the person and the computer that ran it. None of it may get here.
const text = JSON.stringify(files);
for (const name of [userInfo().username, hostname(), hostname().split('.')[0]]) must(!text.toLowerCase().includes(name.toLowerCase()), 'the name of this computer or its user is in the examples\' data');

if (checking) {
  const stale = Object.entries(files).flatMap(([name, value]) => differences(facts(JSON.parse(readFileSync(join(DATA, name), 'utf8'))), facts(value)).map((d) => `${name}${d}`));
  must(stale.length === 0, `src/tops/data/ no longer says what tflw answers. Run: node example/run.mjs\n${stale.join('\n')}`);
  console.log('the main pages show what tflw answers today');
} else {
  mkdirSync(DATA, { recursive: true });
  mkdirSync(PICTURES, { recursive: true });
  writeShots(shots);
  for (const [name, value] of Object.entries(files)) writeFileSync(join(DATA, name), `${JSON.stringify(value)}\n`);
  for (const [name, bytes] of Object.entries(pictures)) writeFileSync(join(PICTURES, name), bytes);
  console.log(crowds.map((c) => `${c.users} users: p95 ${c.p95} ms`).join('\n'));
}
