// `src/sidebar.mjs`'s navigation, given to Starlight.
//
// Starlight has one sidebar and this site has two lists, Learn and Reference. So each list is one
// top-level group, and `src/route-data.ts` replaces the sidebar with the entries of the list the page
// belongs to.
//
// A group here can carry a `link` of its own: its main page, the thing the chapters are under. A
// Starlight group cannot, so that page becomes the group's first entry, labelled `Overview`.
import { LEARN, PLAYGROUND, REFERENCE } from '../sidebar.mjs';

function toEntry(e) {
  if (!e.items) return { label: e.text, link: e.link };
  // Folded unless it holds the page being read: Starlight opens that group itself.
  return { label: e.text, collapsed: !e.open, items: [...(e.link ? [{ label: 'Overview', link: e.link }] : []), ...e.items.map(toEntry)] };
}

const LISTS = { Learn: LEARN, Reference: REFERENCE };

/** Starlight's `sidebar` config: one group per list, labelled with the list's name. */
export function starlightSidebar() {
  return Object.entries(LISTS).map(([label, groups]) => ({ label, items: groups.map(toEntry) }));
}

/** Every page address in a list, in reading order. */
export const linksIn = (entries) => entries.flatMap((e) => [...(e.link ? [e.link] : []), ...linksIn(e.items ?? [])]);

const reference = new Set(linksIn(REFERENCE));

/** The menu entry a page belongs to. The playground shows Learn's list beside it. */
export function sectionFor(path) {
  if (path === PLAYGROUND) return 'Playground';
  return reference.has(path) ? 'Reference' : 'Learn';
}

/** The group a main page opens, with the chapters under it. */
export const chaptersOf = (path) => LEARN.find((g) => g.link === path)?.items ?? [];

/** A page's address as `src/sidebar.mjs` writes it, from its Starlight id. */
export const pathOf = (id) => (id === 'index' || id === '' ? '/' : `/${id}`);
