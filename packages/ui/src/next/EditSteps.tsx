// The steps of a test that can be changed: each is a sentence until it is pressed, and then the same
// sentence with boxes in it.

import { useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { ReportEntry, StepResult } from '../contract';
import { Coloured, Menu, num, took, type Item } from './bits';
import { groupOf, isCheck, neighbour, type Statement } from './edit';
import { explains, Why } from './failure';
import { changed, partsOf, pathsIn, sourceOf, type Form } from './forms';
import type { Mistake } from './mistakes';
import { Inside, kept, Words } from './StepList';
import type { Place } from './recorded';
import { Shares } from './SharedParts';
import type { WrittenCard, WrittenLine } from './written';

export const Ticked = ({ text }: { readonly text: string }): ReactNode => text.split(/`([^`]+)`/).map((s, i) => (i % 2 === 1 ? <code key={i}>{s}</code> : s));

/** What tflw says about a line, and the button when it knows the right word. */
export function MistakeCard({ m, fix }: { readonly m: Mistake; readonly fix: (m: Mistake) => void }): ReactNode {
  return (
    <div className="er" data-mistake={m.line}>
      <span><Ticked text={`${m.message}.`} /></span>
      {m.fix !== null ? <button type="button" className="b" onClick={() => fix(m)}>Change it to <code>{m.fix}</code></button> : m.hint !== null && <span className="hint"><Ticked text={m.hint} /></span>}
    </div>
  );
}

export interface StepFormProps {
  readonly form: Form;
  readonly set: (f: Form) => void;
  /** The answer the line is about, whose values it can offer. */
  readonly answer: StepResult | null;
  readonly mistake: Mistake | null;
  readonly fix: (m: Mistake) => void;
  readonly done: () => void;
  readonly cancel: () => void;
  /** Picking the thing in a browser window instead of writing its name; null when this step has none. */
  readonly picking: Picking | null;
}
export interface Picking {
  /** The page the window is open at, or null while there is none. */
  readonly at: string | null;
  /** What was pressed, the newest first. */
  readonly got: readonly Place[];
  /** The one that is in the boxes. */
  readonly used: Place | null;
  readonly start: () => void;
  readonly stop: () => void;
  readonly use: (p: Place) => void;
}

export function StepForm({ form, set, answer, mistake, fix, done, cancel, picking }: StepFormProps): ReactNode {
  const box = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const all = box.current!.querySelectorAll<HTMLInputElement>('.boxes input');
    const to = all[form.shape === 'call' ? 0 : all.length - 1] ?? box.current!.querySelector('select');
    to?.focus();
    if (to instanceof HTMLInputElement) to.select();
    box.current!.scrollIntoView({ block: 'nearest' });
  }, []);
  const values = form.shape === 'check' || form.shape === 'keep' ? pathsIn(answer?.response?.bodyText) : [];
  const subject = form.of['subject'];
  const last = form.shape !== 'check' ? undefined : subject === 'status' ? answer?.response?.status : subject === 'body' ? values.find((v) => v.path === form.of['name'])?.value : undefined;
  const offer = last === undefined || form.of['value'] === undefined ? null : typeof last === 'string' ? last : JSON.stringify(last);
  const pair = (i: number, k: 0 | 1, v: string): void => set({ ...form, pairs: form.pairs.map((p, j) => (j === i ? (k === 0 ? [v, p[1]] : [p[0], v]) : p)) });
  return (
    <form
      ref={box}
      className="ed"
      data-step-form
      aria-label="Edit this step"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        if (mistake === null) done();
      }}
      // The second press of a double click lands on the open form, and would take the cursor out of it.
      onMouseDown={(e) => (e.target as Element).closest('input, select, button, label, summary') === null && e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        cancel();
      }}
    >
      <div className="boxes">
        {partsOf(form).map((p, i) =>
          p.kind === 'word' ? (
            <b key={i}>{p.text}</b>
          ) : p.kind === 'pick' ? (
            <select key={p.name} aria-label={p.label} value={form.of[p.name]} onChange={(e) => set(changed(form, p.name, e.target.value))}>
              {[...new Set([...p.from, form.of[p.name] ?? ''])].map((v) => <option key={v}>{v}</option>)}
            </select>
          ) : p.said === true ? (
            <label key={p.name} className="said"><small>{p.label}</small><input value={form.of[p.name] ?? ''} placeholder={p.name === 'as' ? 'nothing' : undefined} autoComplete="off" spellCheck={false} onChange={(e) => set(changed(form, p.name, e.target.value))} /></label>
          ) : (
            <input key={p.name} className={p.short === true ? 'short' : undefined} aria-label={p.label} placeholder={p.label} value={form.of[p.name] ?? ''} list={p.name === 'name' && values.length > 0 ? 'answer-values' : undefined} autoComplete="off" spellCheck={false} onChange={(e) => set(changed(form, p.name, e.target.value))} />
          ),
        )}
        {values.length > 0 && <datalist id="answer-values">{values.map((v) => <option key={v.path} value={v.path} />)}</datalist>}
        {form.pairs.map(([k, v], i) => (
          <div key={i} className="pair">
            <input aria-label="name" placeholder="name" value={k} autoComplete="off" spellCheck={false} onChange={(e) => pair(i, 0, e.target.value)} />
            <input aria-label={`value of ${k || 'the new field'}`} placeholder="value" value={v} autoComplete="off" spellCheck={false} onChange={(e) => pair(i, 1, e.target.value)} />
            <button type="button" className="b q" aria-label={`Take out ${k || 'this field'}`} onClick={() => set({ ...form, pairs: form.pairs.filter((_p, j) => j !== i) })}>✕</button>
          </div>
        ))}
      </div>
      {form.shape !== 'line' && <p className="writes">Writes: <code><Coloured text={sourceOf(form)} /></code></p>}
      {mistake !== null && <MistakeCard m={mistake} fix={fix} />}
      {picking !== null && (picking.at !== null || picking.got.length > 0) && (
        <div className="ft">
          {picking.at !== null && <span className="pk" role="status"><i className="ro" />{picking.got.length === 0 ? <>Press it in the browser window, open at <code>{picking.at}</code></> : 'Press it in the browser window'}</span>}
          {picking.got.map((p) => <button key={`${p.kind} ${p.name}`} type="button" className="chip" data-got aria-pressed={p === picking.used} onClick={() => picking.use(p)}>{p.kind} "{p.name}"</button>)}
          {picking.at !== null ? <button type="button" className="chip q" data-stop-picking onClick={picking.stop}>Stop picking</button> : <button type="button" className="chip q" data-pick onClick={picking.start}>Pick again</button>}
        </div>
      )}
      <div className="ft">
        {form.shape === 'request' && <button type="button" className="chip" onClick={() => set({ ...form, pairs: [...form.pairs, ['', '']] })}>{form.pairs.length === 0 ? 'Send a body' : 'Add a field'}</button>}
        {offer !== null && offer !== form.of['value'] && <button type="button" className="chip" data-last onClick={() => set(changed(form, 'value', offer))}>Last answer: {offer}</button>}
        {picking !== null && picking.at === null && picking.got.length === 0 && <button type="button" className="chip" data-pick onClick={picking.start}>Pick it on the page</button>}
        <span className="sp" />
        <button type="button" className="b q s" onClick={cancel}>Cancel</button>
        <button type="submit" className="b p s" disabled={mistake !== null}>Done</button>
      </div>
    </form>
  );
}

export interface EditStepsProps {
  readonly cards: readonly WrittenCard[];
  readonly body: readonly Statement[];
  readonly entry: ReportEntry | null;
  /** The chosen statement. */
  readonly sel: number;
  readonly editing: number | null;
  readonly form: ReactNode;
  readonly mistakes: readonly Mistake[];
  readonly fix: (m: Mistake) => void;
  readonly open: (st: number) => void;
  readonly pick: (at: number) => void;
  readonly add: (after: number) => void;
  readonly addCheck: (st: number) => void;
  readonly copy: (st: number) => void;
  readonly note: (st: number) => void;
  readonly move: (st: number, way: -1 | 1) => void;
  readonly drop: (st: number, on: number) => void;
  readonly remove: (st: number) => void;
  /** Recorded and not saved yet. */
  readonly recorded: ReadonlySet<number>;
  readonly takeOut: (st: number) => void;
  /** What a recorded step needs said about it. */
  readonly noteFor: (st: number) => ReactNode;
  /** The card of the recording, below the step with this statement; -1 is the top. */
  readonly card: { readonly under: number; readonly node: ReactNode } | null;
  /** Opens a window to record in, at the end of the test. */
  readonly record: (() => void) | null;
  /** The one that was looked for. */
  readonly found: number | null;
  /** Begins picking the steps to share, with this one; null where they are shared already. */
  readonly share: ((st: number) => void) | null;
  /** While they are picked: which ones are, and what a press on one does. */
  readonly sharing: { readonly has: (st: number) => boolean; readonly press: (st: number) => void } | null;
}

export function EditSteps(p: EditStepsProps): ReactNode {
  const { cards, body, entry, sel, editing, mistakes, sharing } = p;
  const shares = useContext(Shares);
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const more = (st: number): readonly { readonly items: readonly Item[] }[] => {
    const check = isCheck(body[st]!.source);
    const called = shares?.called(body[st]!.source) ?? null;
    const { checks } = groupOf(body, st);
    return [
      { items: [
        { label: 'Edit', pick: () => p.open(st) },
        ...(called === null ? [] : [{ label: `Open “${called.name}”`, pick: () => shares!.open(called) }]),
        ...(check ? [] : [{ label: 'Add a check', pick: () => p.addCheck(st) }]),
        { label: 'Duplicate', pick: () => p.copy(st) },
        { label: body[st]!.note === '' ? 'Add a note' : 'Edit the note', pick: () => p.note(st) },
        ...(p.share === null ? [] : [{ label: 'Share these steps…', pick: () => p.share!(st) }]),
      ] },
      { items: [
        ...(neighbour(body, st, -1) === null ? [] : [{ label: 'Move up', pick: () => p.move(st, -1) }]),
        ...(neighbour(body, st, 1) === null ? [] : [{ label: 'Move down', pick: () => p.move(st, 1) }]),
      ] },
      { items: [{ label: checks > 0 ? `Delete with its ${num(checks)} ${checks === 1 ? 'check' : 'checks'}` : 'Delete', bad: true, pick: () => p.remove(st) }] },
    ];
  };
  const row = (l: WrittenLine, how: 'hd' | 'ck' | 'sub', look: string): ReactNode => {
    if (l.st !== -1 && l.st === editing) return <div key={`f${l.st}`}>{p.form}</div>;
    const s = l.step;
    const said = look === 'ok' ? 'passed' : look === 'bad' ? 'failed' : look === 'new' || steps === 0 ? 'not run yet' : 'not reached';
    const wrong = mistakes.filter((m) => m.line >= l.line && m.line <= (body[l.st]?.end ?? l.line));
    return (
      <div key={l.st === -1 ? `r${l.at}` : l.st}>
        {l.note !== '' && <p className="memo">{l.note}</p>}
        <div
          className={`rw ${look}${over === l.st && dragged !== null && dragged !== l.st ? ' over' : ''}${wrong.length > 0 ? ' wrong' : ''}${p.recorded.has(l.st) ? ' rec' : ''}${sharing?.has(l.st) === true ? ' pk' : ''}${p.found === l.st && sel === l.st ? ' found' : ''}`}
          draggable={l.st !== -1 && editing === null && sharing === null}
          onDragStart={(e) => {
            setDragged(l.st);
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', l.source);
          }}
          onDragOver={(e) => {
            if (dragged === null || l.st === -1) return;
            e.preventDefault();
            setOver(l.st);
          }}
          onDrop={(e) => {
            e.preventDefault();
            if (dragged !== null && l.st !== -1 && dragged !== l.st) p.drop(dragged, l.st);
            setDragged(null);
            setOver(null);
          }}
          onDragEnd={() => {
            setDragged(null);
            setOver(null);
          }}
        >
          {l.st !== -1 && sharing === null && <span className="gp" aria-hidden="true">⠿</span>}
          <button type="button" className={`${how} ${look}`} data-line={l.line} data-st={l.st === -1 ? undefined : l.st} aria-current={l.st !== -1 && l.st === sel ? 'step' : undefined} aria-pressed={sharing === null || l.st === -1 ? undefined : sharing.has(l.st)} onClick={() => (l.st === -1 ? p.pick(l.at) : sharing !== null ? sharing.press(l.st) : p.open(l.st))}>
            {how === 'ck' && <u aria-hidden="true">{look === 'ok' ? (l.source.startsWith('capture') ? '↳' : '✓') : look === 'bad' ? '✗' : look === 'new' ? '●' : '·'}</u>}
            <span className="sr">{said}: </span>
            <Words source={l.source} />
            <small>{how === 'hd' ? (s === null ? (steps === 0 ? '' : said) : `${s.response === undefined ? '' : `${s.response.status} · `}${took(s.response?.durationMs ?? s.durationMs)}`) : s === null || how === 'sub' ? '' : kept(s)}</small>
          </button>
          {p.recorded.has(l.st) && <button type="button" className="rx" data-take={l.st} aria-label={`Take out line ${l.line}`} title="Take it out" onClick={() => p.takeOut(l.st)}>✕</button>}
          {l.st !== -1 && sharing === null && !p.recorded.has(l.st) && <Menu label={`More for line ${l.line}`} className="mo" sign="⋯" groups={more(l.st)} />}
        </div>
        {l.st !== -1 && / body \{./.test(l.source) && how === 'hd' && <p className="sent">sends {l.source.slice(l.source.indexOf('{'))}</p>}
        {l.st !== -1 && p.noteFor(l.st)}
        {wrong.map((m) => <MistakeCard key={m.line} m={m} fix={p.fix} />)}
      </div>
    );
  };
  const steps = entry !== null && 'steps' in entry ? entry.steps.length : 0;
  const lookOf = (l: WrittenLine): string => (l.step === null ? (l.fresh && steps > 0 ? 'new' : 'wait') : l.step.ok ? 'ok' : 'bad');
  const holder = p.card === null ? -1 : cards.reduce((last, c, i) => ([...c.acts, ...c.checks, ...c.subs].some((l) => l.st !== -1 && l.st <= p.card!.under) ? i : last), -1);
  const card = p.card !== null && <li key="card" data-card-at>{p.card.node}</li>;
  return (
    <ol className="steps" data-steps>
      {holder === -1 && card}
      {cards.map((c, i) => {
        const lines = [...c.acts, ...c.checks];
        const looks = lines.map(lookOf);
        const look = looks.includes('bad') || (lines.length === 0 && c.inside.some((s) => !s.ok)) ? 'bad' : (looks[0] ?? 'ok');
        const lastOwn = Math.max(...[...lines, ...c.subs].map((l) => l.st));
        const own = lines.some((l) => l.st !== -1);
        return [
          <li key={i} className={`st ${look}${[...lines, ...c.subs].some((l) => l.st !== -1 && l.st === sel) ? ' sel' : ''}${c.under ? ' under' : ''}`} data-card={look}>
            <i className={`dot ${look}`} />
            <div className="card">
              {c.acts.map((l) => row(l, 'hd', lookOf(l)))}
              {c.subs.filter((s) => c.acts.some((a) => a.st !== -1 && s.line <= body[a.st]!.to)).map((l) => row(l, 'sub', lookOf(c.acts[0]!)))}
              {c.checks.map((l) => [row(l, 'ck', lookOf(l)), ...c.subs.filter((s) => s.line > l.line && s.line <= (body[l.st]?.to ?? 0)).map((s) => row(s, 'sub', lookOf(l)))])}
              <Inside steps={c.inside} call={c.acts.at(-1)?.source} />
            </div>
            {entry !== null && editing === null && explains(entry, [...lines.map((l) => l.step), ...c.inside]) && <Why entry={entry} />}
            {own && editing === null && sharing === null && <button type="button" className="ins" data-add-after={lastOwn} aria-label={`Add after line ${body[lastOwn]!.to}`} title="Add here" onClick={() => p.add(lastOwn)}><b>+</b></button>}
          </li>,
          i === holder && card,
        ];
      })}
      {sharing === null && <li className="two">
        <button type="button" className="addb" data-add onClick={() => p.add(body.length - 1)}>+ Add a step or check <kbd>/</kbd></button>
        {p.record !== null && <button type="button" className="addb" data-record onClick={p.record}><span><i className="ro" />Record in a browser</span></button>}
      </li>}
    </ol>
  );
}
