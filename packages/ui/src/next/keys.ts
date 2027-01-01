// The keys, in one list: what the page listens for is what the list shows.

import { useSyncExternalStore } from 'react';

export const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

export interface Key {
  readonly keys: readonly string[];
  readonly does: string;
  /** One key with nothing held: the kind that can be turned off. */
  readonly single?: true;
}
export const KEYS: readonly { readonly title: string; readonly keys: readonly Key[] }[] = [
  { title: 'Anywhere', keys: [
    { keys: ['Mod', 'Enter'], does: 'Run what is open' },
    { keys: ['f'], does: 'Find a test', single: true },
    { keys: ['n'], does: 'New test', single: true },
    { keys: ['Esc'], does: 'Close, or go back to all tests' },
    { keys: ['?'], does: 'This list', single: true },
  ] },
  { title: 'All tests', keys: [{ keys: ['←', '→'], does: 'Go through the past runs' }] },
  { title: 'One test', keys: [
    { keys: ['/'], does: 'Add a step or check', single: true },
    { keys: ['Enter'], does: 'Edit the chosen step' },
    { keys: ['Alt', '↑', '↓'], does: 'Move the step up or down' },
    { keys: ['t'], does: 'Steps, Flow or Source', single: true },
    { keys: ['Mod', 'S'], does: 'Save' },
    { keys: ['Mod', 'Z'], does: 'Undo' },
  ] },
  { title: 'Typing as text', keys: [
    { keys: ['Ctrl', 'Space'], does: 'What can go here' },
    { keys: ['Tab'], does: 'Move the line in' },
    { keys: ['Esc', 'Tab'], does: 'Leave the text' },
  ] },
];

const STORE = 'tflw.next.keys';
const listeners = new Set<() => void>();
let off = false;
try {
  off = localStorage.getItem(STORE) === 'off';
} catch {
  // A browser that keeps nothing still has the keys.
}
export const singlesOff = (): boolean => off;
export function setSinglesOff(to: boolean): void {
  off = to;
  try {
    if (to) localStorage.setItem(STORE, 'off');
    else localStorage.removeItem(STORE);
  } catch {
    // Then for this visit only.
  }
  for (const fn of listeners) fn();
}
export const useSinglesOff = (): boolean => useSyncExternalStore((fn) => (listeners.add(fn), () => listeners.delete(fn)), singlesOff);

const typingIn = (t: EventTarget | null): boolean => t instanceof Element && t.closest('input, select, textarea, [contenteditable="true"]') !== null;

/** What was pressed, by the list's names, or null when it is the reader's typing or nobody's. */
export function pressed(e: KeyboardEvent): string | null {
  if (document.querySelector('dialog[open], [role="menu"]') !== null) return null;
  if (MAC ? e.metaKey : e.ctrlKey) return e.altKey || e.shiftKey ? null : e.key === 'Enter' ? 'run' : e.key.toLowerCase() === 's' ? 'save' : e.key.toLowerCase() === 'z' && !typingIn(e.target) ? 'undo' : null;
  if (e.metaKey || e.ctrlKey || typingIn(e.target)) return null;
  if (e.altKey) return e.key === 'ArrowUp' ? 'up' : e.key === 'ArrowDown' ? 'down' : null;
  return off || !['f', 'n', '?', '/', 't'].includes(e.key) ? null : e.key;
}
