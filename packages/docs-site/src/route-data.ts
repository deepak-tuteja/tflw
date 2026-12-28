// The sidebar a page shows: Learn's list or Reference's (`src/lib/navigation.mjs`).
//
// Starlight builds one sidebar from both; this keeps the one the page belongs to and recomputes
// previous/next from it, so the links at the foot of a page follow the list beside it.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { EARLIER } from './lib/changelog.mjs';
import { sectionFor } from './lib/navigation.mjs';

type Entry = { type: 'link' | 'group'; label: string; isCurrent?: boolean; entries?: Entry[] };

const links = (entries: Entry[]): Entry[] => entries.flatMap((e) => (e.type === 'group' ? links(e.entries ?? []) : [e]));

export const onRequest = defineRouteMiddleware(({ locals, site }) => {
  const route = locals.starlightRoute;
  const index = /(^|\/)index\.mdx?$/.test(route.entry.filePath ?? '');
  const path = `/${route.id}${index && route.id !== '' ? '/' : ''}`;
  const key = sectionFor(path) === 'Reference' ? 'Reference' : 'Learn';
  const section = (route.sidebar as Entry[]).find((g) => g.type === 'group' && g.label === key);
  route.sidebar = (section?.entries ?? []) as typeof route.sidebar;
  const flat = links(section?.entries ?? []);
  const at = flat.findIndex((e) => e.isCurrent);
  route.pagination = {
    prev: (at > 0 ? flat[at - 1] : undefined) as typeof route.pagination.prev,
    next: (at >= 0 && at < flat.length - 1 ? flat[at + 1] : undefined) as typeof route.pagination.next,
  };
  route.head = withAddress(route.head, path, site);
  if (route.toc !== undefined) route.toc = { ...route.toc, items: path === '/changelog' ? openOnly(route.toc.items) : route.toc.items };
});

type TocItem = { slug: string; text: string; depth: number; children: TocItem[] };

/**
 * The rail lists what the page shows open (`M270`, `D-M270-6`). On the Changelog the entries after
 * the newest few sit in a fold (`src/lib/changelog.mjs`): they keep their headings and ids, so a link
 * still lands, but listing all 90 on the rail is what made it useless. So the newest release's list
 * stops at its *Earlier changes* heading, and a release after it lists no entries. A newest release
 * short enough to need no fold has no such heading (`M277`); the older ones are folded all the same.
 */
export function openOnly<T extends TocItem>(items: T[]): T[] {
  const at = items.findIndex((i) => i.children.length > 0);
  return items.map((item, i) => {
    if (i < at) return item;
    const fold = item.children.findIndex((c) => c.slug === EARLIER);
    if (i === at) return fold === -1 ? item : { ...item, children: item.children.slice(0, fold + 1) };
    return { ...item, children: [] };
  });
}

/**
 * The page's own address, in the canonical link and `og:url`. Starlight formats the canonical for
 * `build.format: 'file'` and `'directory'` but not `'preserve'`, which this site needs (`D1441`). It
 * builds it from the output file's path and then appends a slash, so every page claimed an address
 * like `…/guide/config.html/` that GitHub Pages does not serve. This writes the address the sitemap
 * lists and a reader types instead: `…/guide/config`, `…/ui/`, `…/`.
 */
export function withAddress<T extends { tag: string; attrs?: Record<string, string | boolean | undefined> }>(head: T[], path: string, site: URL | undefined): T[] {
  if (site === undefined) return head;
  const href = new URL(`${import.meta.env.BASE_URL.replace(/\/$/, '')}${path}`, site).href;
  return head.map((e) => {
    if (e.tag === 'link' && e.attrs?.rel === 'canonical') return { ...e, attrs: { ...e.attrs, href } };
    if (e.tag === 'meta' && e.attrs?.property === 'og:url') return { ...e, attrs: { ...e.attrs, content: href } };
    return e;
  });
}
