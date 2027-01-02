// What has been changed and not saved yet: one text for each file, with the way back. A store and not
// a piece of some screen's state, so leaving a test does not lose what was typed in it.

import { useSyncExternalStore } from 'react';
import { getFile, putFile, type FileView } from '../api';
import { tidied } from './mistakes';

export interface Draft {
  readonly file: string;
  /** What the changes were made to. A file that does not exist yet has no `etag`. */
  readonly was: string;
  readonly etag: string | null;
  readonly text: string;
  /** The texts to go back to, the newest last. */
  readonly back: readonly string[];
  /** The last change was typing, and the next letter belongs to it. */
  readonly typing: boolean;
  /** The file is not what it was when the changes began. */
  readonly moved: boolean;
}

export type Saved = { readonly ok: true; readonly files: readonly string[] } | { readonly ok: false; readonly file: string; readonly moved: boolean; readonly error: string };

export class Drafts {
  #drafts: ReadonlyMap<string, Draft> = new Map();
  readonly #disk = new Map<string, FileView>();
  readonly #listeners = new Set<() => void>();
  /** A new object after every change, which is how React sees there was one. */
  #state = { drafts: this.#drafts, disk: this.#disk };

  readonly listen = (fn: () => void): (() => void) => {
    this.#listeners.add(fn);
    return () => this.#listeners.delete(fn);
  };
  readonly state = (): { readonly drafts: ReadonlyMap<string, Draft>; readonly disk: ReadonlyMap<string, FileView> } => this.#state;

  #set(file: string, to: Draft | null): void {
    const next = new Map(this.#drafts);
    if (to === null) next.delete(file);
    else next.set(file, to);
    this.#drafts = next;
    this.#tell();
  }
  #tell(): void {
    this.#state = { drafts: this.#drafts, disk: this.#disk };
    for (const fn of this.#listeners) fn();
  }

  /** The file as it will be: with the changes, when there are any. */
  text(file: string): string | null {
    return this.#drafts.get(file)?.text ?? this.#disk.get(file)?.text ?? null;
  }

  async read(file: string): Promise<void> {
    const view = await getFile(file).catch(() => null);
    if (view === null) return;
    const had = this.#disk.get(file);
    this.#disk.set(file, view);
    const draft = this.#drafts.get(file);
    if (draft !== undefined && draft.etag !== view.etag && !draft.moved) this.#set(file, { ...draft, moved: true });
    else if (had?.etag !== view.etag) this.#tell();
  }

  /** Every file it knows, again: something was done to them that was not a change made here. */
  async again(): Promise<void> {
    await Promise.all([...this.#disk.keys()].map(async (file) => {
      const view = await getFile(file).catch(() => null);
      if (view === null) this.#disk.delete(file);
      else this.#disk.set(file, view);
    }));
    this.#tell();
  }

  /** `typing` is one change for as long as it goes on; `same` belongs to the change before it. */
  change(file: string, text: string, how: 'new' | 'typing' | 'same' = 'new'): void {
    const draft = this.#drafts.get(file);
    const disk = this.#disk.get(file);
    const now = draft ?? { file, was: disk?.text ?? '', etag: disk?.etag ?? null, text: disk?.text ?? '', back: [], typing: false, moved: false };
    if (now.text === text) return;
    const back = draft !== undefined && (how === 'same' || (how === 'typing' && now.typing)) ? now.back : [...now.back, now.text];
    if (text === now.was && now.etag !== null) this.#set(file, null);
    else this.#set(file, { ...now, text, back, typing: how === 'typing' });
  }

  undo(file: string): void {
    const draft = this.#drafts.get(file);
    const text = draft?.back.at(-1);
    if (draft === undefined || text === undefined) return;
    const back = draft.back.slice(0, -1);
    this.#set(file, back.length === 0 ? null : { ...draft, text, back, typing: false });
  }

  drop(file: string): void {
    this.#set(file, null);
  }

  /** Writes them in order and stops at the first that cannot be. A file that was tidy stays tidy; one
   *  that was not is left the way its author wrote it. */
  async save(files: readonly string[], over = false): Promise<Saved> {
    const done: string[] = [];
    for (const file of files) {
      const draft = this.#drafts.get(file);
      if (draft === undefined) continue;
      const tidy = draft.was === '' || tidied(draft.was) === draft.was ? tidied(draft.text) : null;
      const text = tidy ?? draft.text;
      const r = await putFile(file, text, over ? (this.#disk.get(file)?.etag ?? null) : draft.etag, tidy === null).catch((e: unknown) => ({ ok: false as const, status: 0, error: e instanceof Error ? e.message : String(e) }));
      if (!r.ok) {
        const moved = r.status === 409 || r.status === 404;
        if (moved) {
          await this.read(file);
          // The changes may have been dropped while it was being written, and then nothing is left to mark.
          const left = this.#drafts.get(file);
          if (left !== undefined) this.#set(file, { ...left, moved: true });
        }
        return { ok: false, file, moved, error: r.error };
      }
      this.#disk.set(file, { path: file, text, etag: r.etag });
      // What was typed while it was being written is still a change, to the file as it is now.
      const now = this.#drafts.get(file);
      this.#set(file, now === undefined || now.text === draft.text ? null : { ...now, was: text, etag: r.etag, back: [text], moved: false });
      done.push(file);
    }
    return { ok: true, files: done };
  }
}

export const useDrafts = (d: Drafts): ReturnType<Drafts['state']> => useSyncExternalStore(d.listen, d.state);
