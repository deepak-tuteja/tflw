// Every page renders the sidebar it belongs to (M125e, `FU-30`).
//
// The site has two lists, Learn and Reference (`M281`), and a page shows the one it is in. Until then
// it had four rails keyed by address, and `getting-started.md` matched none of them, so the entrance
// to the guide showed everything except the guide (`FU-30`).
//
// Checked against the **built** HTML, not against `src/sidebar.mjs`. The bug was invisible in the
// config — every key there is correct in isolation — and only appears once a path is resolved
// against them (`src/route-data.ts` since `M269`, VitePress before it). A check that read the config
// would be asking the wrong question in the same words.
//
// Deliberately a small allowlist rather than a general rule. "Which rail should this page show" is
// an editorial decision per page, and the only mechanical version of it would re-implement the
// longest-prefix resolution here — which is what shipped the bug.

import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.env.TFLW_DOCS_ROOT ?? fileURLToPath(new URL('../src/content/docs', import.meta.url));
const DIST = process.env.TFLW_DOCS_DIST ?? fileURLToPath(new URL('../dist', import.meta.url));

/** `page` → a group its list must show, and one of the other list that it must not. The `hides` half
 * carries the weight: `shows` alone would pass a site that drew both lists on every page. */
const EXPECTED = [
  { page: 'getting-started.html', shows: 'Start here', hides: 'Error codes' },
  { page: 'guide/first-test.html', shows: 'Start here', hides: 'Error codes' },
  { page: 'ui/index.html', shows: 'Tools', hides: 'Error codes' },
  { page: 'ui/load.html', shows: 'Tools', hides: 'Error codes' },
  { page: 'runbook/troubleshoot.html', shows: 'Your project', hides: 'Error codes' },
  { page: 'playground/index.html', shows: 'Start here', hides: 'Error codes' },
  { page: 'grammar.html', shows: 'Error codes', hides: 'Start here' },
  { page: 'reference/cli.html', shows: 'Error codes', hides: 'Start here' },
  // An address says nothing about the list: the glossary is under `/runbook/` and in Reference.
  { page: 'runbook/glossary.html', shows: 'Error codes', hides: 'Start here' },
];

/** Each pillar overview is reachable from the rail, as the first entry under its group's title.
 *
 * `D654`/`M149c`. An overview page nothing links to is the failure `FU-30` above is about, arrived
 * at from the other direction: there the rail was wrong, here the rail would be silently missing an
 * entry. Three pages are one config key away from being reachable only by the pager.
 *
 * `M269`: VitePress drew a group carrying both `link` and `items` with its title as the anchor. A
 * Starlight group has no link of its own, so `src/lib/navigation.mjs` makes the overview the group's
 * first entry, labelled `Overview` — still the thing the chapters are under, read first. Asserted
 * against the built HTML for the same reason as before: how a group is drawn is the theme's
 * decision, not the config's.
 *
 * The href is matched by suffix, including the closing quote, so the check does not hardcode
 * `base` and `/guide/security"` cannot be satisfied by `/guide/security-scanning"`.
 */
const PILLAR_OVERVIEWS = [
  { page: 'guide/assertions.html', link: '/guide/functional', group: 'API' },
  { page: 'guide/browser-basics.html', link: '/guide/browser', group: 'Browser' },
  { page: 'guide/load-testing.html', link: '/guide/performance', group: 'Load' },
  // Both halves of `D655`'s split, not just the one that kept the URL.
  { page: 'guide/load-results.html', link: '/guide/performance', group: 'Load' },
  { page: 'guide/crawling.html', link: '/guide/security', group: 'Security' },
  { page: 'guide/debugging.html', link: '/guide/reports', group: 'Reports and CI' },
  { page: 'guide/config.html', link: '/runbook/', group: 'Your project' },
];

/**
 * The rendered sidebar alone — Starlight's `<sl-sidebar-pane>` (VitePress's `<aside class="VPSidebar">`
 * until `M269`).
 *
 * Counting `>Guide<` across the whole page is how the bug was first *measured* (`getting-started`
 * had one occurrence, `guide/first-test` two — the difference being the nav's own copy), but it is
 * the wrong thing to *assert*: it only works for a heading the nav also names, and `More` is not in
 * the nav, so a page-wide count reports the correct page as broken. Read the region the claim is
 * actually about.
 */
function sidebarOf(html) {
  const start = html.indexOf('<sl-sidebar-pane');
  if (start === -1) return '';
  const end = html.indexOf('</sl-sidebar-pane>', start);
  return html.slice(start, end === -1 ? undefined : end);
}

let failures = 0;
for (const { page, shows, hides } of EXPECTED) {
  let html;
  try {
    html = await readFile(join(DIST, page), 'utf8');
  } catch {
    console.error(`✗ ${page} — not found in ${DIST}. Run \`npm run build -w @tflw/docs-site\` first.`);
    failures++;
    continue;
  }
  const sidebar = sidebarOf(html);
  if (!sidebar) {
    console.error(`✗ ${page} — renders no sidebar at all`);
    failures++;
    continue;
  }
  const shown = sidebar.includes(`>${shows}<`);
  const hidden = sidebar.includes(`>${hides}<`);
  if (shown && !hidden) {
    console.log(`✓ ${page} — ${shows} rail`);
  } else {
    console.error(`✗ ${page} — expected the ${shows} rail, not ${hides} (${shows}: ${shown}, ${hides}: ${hidden})`);
    failures++;
  }
}

for (const { page, link, group } of PILLAR_OVERVIEWS) {
  let html;
  try {
    html = await readFile(join(DIST, page), 'utf8');
  } catch {
    console.error(`✗ ${page} — not found in ${DIST}. Run \`npm run build -w @tflw/docs-site\` first.`);
    failures++;
    continue;
  }
  const sidebar = sidebarOf(html);
  const title = sidebar.indexOf(`>${group}<`);
  const first = title === -1 ? null : /href="([^"]*)"[^>]*>\s*<span[^>]*>([^<]*)</.exec(sidebar.slice(title));
  if (!sidebar.includes(`${link}"`)) {
    console.error(`✗ ${page} — the rail has no link to the ${group} overview (${link})`);
    failures++;
  } else if (first === null || !first[1].endsWith(link) || first[2] !== 'Overview') {
    // The link exists but not as the group's first entry — an overview demoted to an ordinary item
    // among the chapters it introduces, which is the other way `D654` can be lost without breaking
    // a link.
    console.error(`✗ ${page} — ${link} is in the rail, but not as the "${group}" group's Overview`);
    failures++;
  } else {
    console.log(`✓ ${page} — ${group} → ${link}`);
  }
}

// Every page the site has is in one of the two lists. A section assembled one page per milestone is
// exactly where a page lands on disk and never in the list, reachable only from a search result. Read
// off the directory, so a new page is asked about the day it is written.
{
  const pages = (await readdir(ROOT, { recursive: true })).filter((f) => /\.mdx?$/.test(f)).map((f) => `/${f.split('\\').join('/').replace(/\.mdx?$/, '')}`.replace(/\/index$/, '/'));
  const lists = (await Promise.all(['getting-started.html', 'grammar.html'].map((f) => readFile(join(DIST, f), 'utf8').then(sidebarOf, () => '')))).join('');
  // The home page, the playground and the 404 page are reached from the menu, the mark and nowhere.
  const missing = pages.filter((p) => !['/', '/playground/', '/404'].includes(p) && !lists.includes(`${p}"`));
  if (pages.length === 0 || missing.length > 0) {
    console.error(`✗ ${missing.length > 0 ? `in neither list: ${missing.join(', ')}` : 'no pages found'}`);
    failures++;
  } else {
    console.log(`✓ all ${pages.length} pages are in Learn or in Reference`);
  }
}

// `M260` (`D1418`): the walkthrough's chapters are in the rail **in chapter order**. Both halves are
// read from somewhere other than `walkthrough.mjs`, which the rail is drawn from and which would
// agree with itself: the pages from the directory, and each one's number from its own `# N. Title`.
// A chapter left out of the order, or listed out of it, reddens here before a reader meets a
// "chapter 4" that sends them on to chapter 6.
{
  const dir = join(ROOT, 'runbook', 'start');
  const chapters = [];
  for (const f of (await readdir(dir)).filter((x) => x.endsWith('.md'))) {
    const number = /^# (\d+)\. /m.exec(await readFile(join(dir, f), 'utf8'))?.[1];
    if (number === undefined) {
      console.error(`✗ runbook/start/${f} — its title is not "# N. …", so its place in the walkthrough is unstated`);
      failures++;
      continue;
    }
    chapters.push({ page: f.replace(/\.md$/, ''), number: Number(number) });
  }
  let rail = '';
  try {
    rail = sidebarOf(await readFile(join(DIST, 'runbook/start/install.html'), 'utf8'));
  } catch {
    // no page to read the rail from — the missing list below says so
  }
  const at = (page) => [rail.indexOf(`/runbook/start/${page}.html"`), rail.indexOf(`/runbook/start/${page}"`)].filter((i) => i !== -1)[0] ?? -1;
  const placed = chapters.map((c) => ({ ...c, at: at(c.page) }));
  const missing = placed.filter((c) => c.at === -1).map((c) => c.page);
  const railOrder = placed.filter((c) => c.at !== -1).sort((a, b) => a.at - b.at);
  const outOfOrder = railOrder.filter((c, i) => i > 0 && c.number <= railOrder[i - 1].number).map((c) => `${c.number} after ${railOrder[railOrder.indexOf(c) - 1].number}`);
  // `M261`: chapter 7 landed, so the skip `M260` allowed is over — the numbers run 1 to N.
  const numbers = chapters.map((c) => c.number).sort((a, b) => a - b);
  const gap = numbers.findIndex((n, i) => n !== i + 1);
  if (chapters.length > 0 && gap !== -1 && missing.length === 0 && outOfOrder.length === 0) {
    console.error(`✗ runbook/start/ — the chapters are numbered ${numbers.join(', ')}: chapter ${gap + 1} is missing`);
    failures++;
  } else if (chapters.length === 0 || missing.length > 0 || outOfOrder.length > 0) {
    console.error(`✗ runbook/start/ — ${chapters.length === 0 ? 'no chapters found' : missing.length > 0 ? `not in the rail: ${missing.join(', ')}` : `out of chapter order in the rail: ${outOfOrder.join(', ')}`}`);
    failures++;
  } else {
    console.log(`✓ runbook/start/ — all ${chapters.length} chapters are in the rail, in chapter order (${railOrder.map((c) => c.number).join(', ')})`);
  }
}

// `M261` (`G3`): every page of the `/ui/` section is linked from the walkthrough's page chapter or
// from its reference companion, `runbook/page.md`. The section has 7,000 words and pictures of every
// surface; before `M259` the runbook reached it only through the glossary. Read off the directory,
// so a new `/ui/` page is asked about the day it is written.
{
  const sources = ['runbook/start/page.md', 'runbook/page.md'];
  const text = (await Promise.all(sources.map((f) => readFile(join(ROOT, f), 'utf8').catch(() => '')))).join('\n');
  const pages = (await readdir(join(ROOT, 'ui'))).filter((f) => f.endsWith('.md')).map((f) => (f === 'index.md' ? '' : f.replace(/\.md$/, '')));
  const unlinked = pages.filter((p) => !new RegExp(`\\]\\(/ui/${p}(?:[)#])`).test(text)).map((p) => `/ui/${p}`);
  if (pages.length === 0 || unlinked.length > 0) {
    console.error(`✗ /ui/ — ${unlinked.length > 0 ? `linked from neither ${sources.join(' nor ')}: ${unlinked.join(', ')}` : 'no pages found'}`);
    failures++;
  } else {
    console.log(`✓ /ui/ — all ${pages.length} pages are linked from the page chapter or its reference`);
  }
}

// `M262`: the glossary defines the walkthrough's words, and only those. Every `## Term` in
// `runbook/glossary.md` is linked (`/runbook/glossary#term`) from some chapter of `runbook/start/`,
// at the place the reader first meets it, and every such link names a term the glossary has. A
// whole-word match would not do: `window` is in the walkthrough, as a browser window, and the entry
// it would have kept was about load windows.
{
  const slug = (h) => h.toLowerCase().replace(/[`]/g, '').replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');
  const glossary = await readFile(join(ROOT, 'runbook', 'glossary.md'), 'utf8').catch(() => '');
  const terms = [...glossary.matchAll(/^## (.+)$/gm)].map((m) => slug(m[1]));
  const chapters = (await readdir(join(ROOT, 'runbook', 'start'))).filter((f) => f.endsWith('.md'));
  const linked = new Set();
  for (const f of chapters) {
    const text = await readFile(join(ROOT, 'runbook', 'start', f), 'utf8');
    for (const m of text.matchAll(/\]\(\/runbook\/glossary#([a-z0-9-]+)\)/g)) linked.add(m[1]);
  }
  const orphans = terms.filter((t) => !linked.has(t));
  const dangling = [...linked].filter((t) => !terms.includes(t));
  if (terms.length === 0 || orphans.length > 0 || dangling.length > 0) {
    const why = terms.length === 0 ? 'no `## ` terms found'
      : orphans.length > 0 ? `linked from no chapter of runbook/start/: ${orphans.map((t) => `#${t}`).join(', ')}`
      : `a chapter links a term the glossary does not have: ${dangling.map((t) => `#${t}`).join(', ')}`;
    console.error(`✗ runbook/glossary.md — ${why}`);
    failures++;
  } else {
    console.log(`✓ runbook/glossary.md — all ${terms.length} terms are linked from the walkthrough where it first uses them`);
  }
}

if (failures > 0) {
  console.error(`\n${failures} sidebar assertion(s) failed.`);
  process.exit(1);
}
console.log(
  `\n${EXPECTED.length}/${EXPECTED.length} pages render the sidebar they belong to; ` +
    `${PILLAR_OVERVIEWS.length}/${PILLAR_OVERVIEWS.length} pillar overviews are reachable from it.`,
);
