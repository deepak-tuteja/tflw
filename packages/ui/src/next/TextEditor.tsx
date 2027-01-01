// The test as text, typed in place: the file's own colours and words, and what is wrong with a line
// said under that line.

import { useEffect, useRef, type ReactNode } from 'react';
import { EditorState, RangeSetBuilder, StateEffect, StateField, type Range } from '@codemirror/state';
import { Decoration, EditorView, ViewPlugin, WidgetType, keymap, lineNumbers, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { indentUnit } from '@codemirror/language';
import { autocompletion } from '@codemirror/autocomplete';
import { completeAt } from '../complete';
import { highlightLines } from '../highlight';
import type { Mistake } from './mistakes';

const colour = (doc: string): DecorationSet => {
  const out = new RangeSetBuilder<Decoration>();
  let at = 0;
  for (const line of highlightLines(doc, 'test')) {
    for (const p of line) {
      if (p.role !== null && p.text.length > 0) out.add(at, at + p.text.length, Decoration.mark({ class: `c-${p.role}` }));
      at += p.text.length;
    }
    at += 1;
  }
  return out.finish();
};

/** tflw's message as elements: what it puts in backticks is code. */
function messageOf(m: Mistake, fix: (m: Mistake) => void): HTMLElement {
  const box = document.createElement('span');
  box.className = 'er';
  box.dataset['mistake'] = String(m.line);
  const words = (text: string, to: HTMLElement): void => text.split(/`([^`]+)`/).forEach((part, i) => {
    if (i % 2 === 0) return to.append(part);
    const code = document.createElement('code');
    code.textContent = part;
    to.append(code);
  });
  const p = document.createElement('span');
  words(`${m.message}.`, p);
  box.append(p);
  if (m.fix !== null) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'b';
    words(`Change it to \`${m.fix}\``, b);
    b.onclick = () => fix(m);
    box.append(b);
  } else if (m.hint !== null) {
    const h = document.createElement('span');
    h.className = 'hint';
    words(m.hint, h);
    box.append(h);
  }
  return box;
}

/** Inside its line, and only drawn as a block under it. Set beside the line instead, CodeMirror takes
 *  the line's end for part of it, and a letter typed there joins the line with the next one. */
class Message extends WidgetType {
  constructor(
    readonly mistake: Mistake,
    readonly fix: (m: Mistake) => void,
  ) {
    super();
  }
  override eq(other: Message): boolean {
    return JSON.stringify(other.mistake) === JSON.stringify(this.mistake);
  }
  override toDOM(): HTMLElement {
    const at = document.createElement('span');
    at.className = 'cm-er';
    at.append(messageOf(this.mistake, this.fix));
    return at;
  }
  override ignoreEvent(): boolean {
    return true;
  }
}

interface Said {
  readonly mistakes: readonly Mistake[];
  readonly bad: number | null;
  readonly fix: (m: Mistake) => void;
}
const tell = StateEffect.define<Said>();
const said = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(set, tr) {
    let next = set.map(tr.changes);
    for (const e of tr.effects) {
      if (!e.is(tell)) continue;
      const { doc } = tr.state;
      const out: Range<Decoration>[] = [];
      if (e.value.bad !== null && e.value.bad >= 1 && e.value.bad <= doc.lines) out.push(Decoration.line({ class: 'cm-bad' }).range(doc.line(e.value.bad).from));
      for (const m of e.value.mistakes) {
        if (m.line < 1 || m.line > doc.lines) continue;
        const l = doc.line(m.line);
        const to = Math.min(l.from + m.end - 1, l.to);
        const from = Math.max(l.from, Math.min(l.from + m.start - 1, to - 1));
        if (to > from) out.push(Decoration.mark({ class: 'cm-wrong' }).range(from, to));
        out.push(Decoration.widget({ widget: new Message(m, e.value.fix), side: 1 }).range(l.to));
      }
      next = Decoration.set(out, true);
    }
    return next;
  },
  provide: (f) => EditorView.decorations.from(f),
});

export interface TextEditorProps {
  readonly value: string;
  /** The number of its first line in the file, and what is around it there. */
  readonly first: number;
  readonly around: { readonly before: string; readonly after: string };
  /** Lines as the editor counts them, from 1. */
  readonly mistakes: readonly Mistake[];
  readonly bad: number | null;
  readonly label: string;
  readonly sessions: readonly string[];
  readonly change: (text: string) => void;
  readonly fix: (m: Mistake) => void;
  /** A line to go to; a new object goes there again. */
  readonly goTo: { readonly line: number } | null;
}

export function TextEditor(props: TextEditorProps): ReactNode {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const now = useRef(props);
  now.current = props;
  const { first, label, value, mistakes, bad, goTo } = props;

  useEffect(() => {
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: now.current.value,
        extensions: [
          lineNumbers({ formatNumber: (n) => String(n + first - 1) }),
          history(),
          EditorView.lineWrapping,
          autocompletion({
            override: [(cx) => {
              const { before, after } = now.current.around;
              const at = completeAt(before + cx.state.doc.toString() + after, before.length + cx.pos, 'test', now.current.sessions, cx.explicit);
              // tflw's list, and its order. What it explains at length the list has no room for.
              return at === null ? null : { from: at.from - before.length, options: at.options.map(({ detail: _detail, ...o }) => o), filter: false };
            }],
          }),
          keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
          indentUnit.of('  '),
          EditorView.contentAttributes.of({ 'aria-label': label, 'data-text-editor': '', spellcheck: 'false', tabindex: '0' }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged && !u.transactions.some((t) => t.isUserEvent('given'))) now.current.change(u.state.doc.toString());
          }),
          said,
          ViewPlugin.fromClass(class {
            decorations: DecorationSet;
            constructor(w: EditorView) {
              this.decorations = colour(w.state.doc.toString());
            }
            update(u: ViewUpdate): void {
              if (u.docChanged) this.decorations = colour(u.state.doc.toString());
            }
          }, { decorations: (x) => x.decorations }),
        ],
      }),
    });
    view.current = v;
    return () => {
      v.destroy();
      view.current = null;
    };
  }, [first, label]);

  // Changed from outside, by Undo or a button: only the part that differs, so the place is kept.
  useEffect(() => {
    const v = view.current!;
    const had = v.state.doc.toString();
    if (had === value) return;
    let from = 0;
    while (from < had.length && from < value.length && had[from] === value[from]) from += 1;
    let end = 0;
    while (end < had.length - from && end < value.length - from && had[had.length - 1 - end] === value[value.length - 1 - end]) end += 1;
    v.dispatch({ changes: { from, to: had.length - end, insert: value.slice(from, value.length - end) }, userEvent: 'given' });
  }, [value]);

  useEffect(() => {
    view.current!.dispatch({ effects: tell.of({ mistakes, bad, fix: (m) => now.current.fix(m) }) });
  }, [mistakes, bad, first, label]);

  useEffect(() => {
    const v = view.current!;
    if (goTo === null) return;
    const line = v.state.doc.line(Math.min(Math.max(1, goTo.line), v.state.doc.lines));
    v.dispatch({ selection: { anchor: line.to }, effects: EditorView.scrollIntoView(line.from, { y: 'center' }) });
    v.focus();
  }, [goTo]);

  // Escape is the way out of the text by keyboard, and not out of the test.
  return <div ref={host} className="text" onKeyDown={(e) => e.key === 'Escape' && e.stopPropagation()} />;
}
