// One test: what it did, as steps, as a picture or as its text, and what came back beside it. Every
// one of the three can be changed in place; nothing is written to the file before Save.

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ProgramCheckOptions } from '@tflw/lang';
import { plan, getConfig, getFile, installBrowsers, putConfig, putFile } from '../api';
import type { KeptRun, ReportEntry, StepResult } from '../contract';
import { chosen, KIND_NAME, type Choice, type Test } from './model';
import { isStill, type Running } from './running';
import { Menu, num, plural, RowValues, Source, took, type Item } from './bits';
import { reasonOf, Repair, Why } from './failure';
import { cardsOf, restOf, textOf } from './steps';
import { Steps } from './StepList';
import { Flow } from './Flow';
import { Aside, ValueActs } from './Answer';
import { LiveLoad, LoadResult } from './LoadView';
import { useDrafts, type Drafts } from './drafts';
import * as edit from './edit';
import { formOf as readForm, sourceOf, type Form } from './forms';
import { AroundCard, Shares, TakesAndGives, type Shares as SharesOf } from './SharedParts';
import { calledIn, declShared, isAround, offersOf, ranIn, seenAs, WHEN, withImport, type Thing } from './shared';
import { mistakesIn, repaired, tidied, type Mistake } from './mistakes';
import { offersFor, RECORD } from './offers';
import { byPlace, carry, Lines, missingIn, needing, pageAt, placeIn, placeOf, placeOfStep, recordedIn, secretIn, secretsOf, swapPlace, without, withSecret, type Cannot, type Marks, type Place } from './recorded';
import { CannotOpen, PlaceNote, Recorded, Recording, SecretNote } from './RecordCard';
import type { FileAsk } from './Files';
import { askOf, PickBar, pressedAt, ShareDialog, type Ask, type Picked, type Shown } from './Share';
import { useWindow } from './useWindow';
import type { Attempt } from './useProject';
import { writtenCards } from './written';
import { EditSteps, MistakeCard, StepForm } from './EditSteps';
import { TableCard } from './TableCard';
import { TextEditor } from './TextEditor';
import { AddList } from './AddList';
import { NoteDialog, SecretDialog, SettingsDialog, TableDialog } from './Dialog';
import { pressed } from './keys';
import type { View } from './where';

const VIEWS: readonly (readonly [View, string])[] = [['steps', 'Steps'], ['flow', 'Flow'], ['source', 'Source']];
const NO_MISTAKES: readonly Mistake[] = [];
/** A line half typed is always a mistake, so it is told once the typing stops. */
const PAUSE_MS = 250;

function useSettled<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    if (ms === 0) return setSettled(value);
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return ms === 0 ? value : settled;
}

/** What is being typed in the boxes of one step. `fresh` was added a moment ago and goes if it is cancelled. */
interface Editing {
  readonly st: number;
  readonly form: Form;
  readonly fresh: boolean;
}

/** The text being typed is part of a file: where it starts there, and how many lines follow it. */
interface Slice {
  readonly from: number;
  readonly after: number;
}

export interface TestPageProps {
  readonly test: Test;
  readonly tests: readonly Test[];
  readonly run: Running | null;
  /** The run of the past this is, or null for now. */
  readonly old: KeptRun | null;
  /** The file has the same text it had when this result was made, as far as the kept runs can tell. */
  readonly same: boolean;
  /** What it did run by run, above the tools; and how its speed went, below its numbers. */
  readonly strip: ReactNode;
  readonly trend: ReactNode;
  /** Changes whenever the project is read again. */
  readonly stamp: unknown;
  readonly view: View;
  readonly toView: (v: View) => void;
  readonly start: (c: Choice) => void;
  readonly drafts: Drafts;
  readonly check: (file: string) => ProgramCheckOptions;
  readonly sessions: readonly string[];
  readonly save: (files: readonly string[], over?: boolean) => void;
  readonly open: (key: string) => void;
  readonly say: (text: string, bad?: boolean) => void;
  /** Once nothing is waiting to be saved; the reader is asked when something is. */
  readonly settle: (then: () => void) => void;
  /** Does it to the files at once, and says so with a way back. */
  readonly arrange: (ask: Ask | FileAsk, said: string) => void;
  /** Asks where this test should go. */
  readonly moveTest: (name: string) => void;
  /** What the page is of when it is not a test. */
  readonly thing: Thing | null;
  readonly things: readonly Thing[];
  readonly openThing: (t: Thing) => void;
  /** Something is asked or done about the open shared steps. */
  readonly askThing: (what: 'move' | 'takes' | 'delete', t: Thing) => void;
  readonly renameThing: (t: Thing, to: string) => void;
  /** The steps of a test that begin as picked; whoever it is takes them out. */
  readonly shareNext: { current: (Picked & { readonly key: string }) | null };
  /** The line of a test that was looked for; whoever it is takes it out. */
  readonly lineNext: { current: { readonly key: string; readonly line: number } | null };
  /** The files that hold shared steps. */
  readonly shared: readonly string[];
  /** Where the project's pages are, or null. */
  readonly web: string | null;
  readonly env: string;
  /** The test a window is to open for; whoever it is takes it out. */
  readonly recordNext: { current: string | null };
  readonly attempt: (file: string, only: string) => Promise<Attempt>;
  /** The name of the copy that is run when something is tried, and whether git leaves it alone. */
  readonly scratch: string;
  readonly ignored: boolean;
}

/** The recorded steps nobody has saved yet. */
interface Rec extends Marks {
  /** Everything recorded so far is one change: the first of them begins it. */
  readonly begun: boolean;
  readonly cannot: Cannot | null;
  /** The steps by place somebody decided to leave, by their text. */
  readonly left: readonly string[];
  /** What was done and could not be written down. */
  readonly missed: readonly string[];
}

export function TestPage({ old, same, strip, trend, test, tests, run, stamp, view, toView, start, drafts: store, check, sessions, save: saveFiles, open, say, web, env, recordNext, attempt, scratch, ignored, settle, arrange, moveTest, shared, thing, things, openThing, askThing, renameThing, shareNext, lineNext }: TestPageProps): ReactNode {
  const { file } = test;
  const [picked, setPicked] = useState<number | null>(null);
  const [chose, setChose] = useState<number | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [whole, setWhole] = useState(false);
  const [found, setFound] = useState<number | null>(null);
  const [goTo, setGoTo] = useState<{ readonly line: number } | null>(null);
  const [asks, setAsks] = useState<{ readonly kind: 'settings' | 'table' } | { readonly kind: 'add'; readonly after: number } | { readonly kind: 'note' | 'secret'; readonly st: number } | null>(null);
  const [naming, setNaming] = useState<string | null>(null);

  const { drafts, disk } = useDrafts(store);
  useEffect(() => void store.read(file), [store, file, stamp]);
  const draft = drafts.get(file);
  const was = draft?.was ?? disk.get(file)?.text ?? null;
  const text = draft?.text ?? was;
  const now = useMemo(() => (text === null ? [] : edit.declsOf(text)), [text]);
  const then = useMemo(() => (was === null ? [] : edit.declsOf(was)), [was]);
  const setUp = /\u0000(before|after) file$/.test(test.key);
  const mineIn = useCallback((all: readonly edit.Decl[]): edit.Decl | null => (thing !== null ? declShared(all, then, thing.id) : edit.declNamed(all, then, test.written.name)), [then, thing, test]);
  const decl = useMemo(() => (setUp ? null : mineIn(now)), [now, mineIn, setUp]);
  const typedIn = useRef<edit.Decl | null>(null);
  if (decl !== null) typedIn.current = decl;
  const before = thing !== null ? (edit.othersOf(then).get(thing.id) ?? null) : (then.find((d) => d.name === test.written.name) ?? null);

  const going = run?.going.get(test.key) ?? null;
  const live = test.state === 'run';
  const [tried, setTried] = useState<{ readonly text: string; readonly entry: ReportEntry } | null>(null);
  const [trying, setTrying] = useState(false);
  const entry = old === null && tried !== null && tried.text === text ? tried.entry : test.entry;
  const load = test.kind === 'load' || entry?.kind === 'workload';
  /** Changed here and now: not while it runs, and not in a run of the past. */
  const can = old === null && (run === null || trying) && text !== null && decl !== null;
  const cardsCan = can && (decl.kind === 'test' || thing !== null) && !load;
  const dirty = draft !== undefined;
  const changedHere = dirty && (decl === null || before === null || text!.split('\n').slice(decl.from - 1, decl.to).join('\n') !== was!.split('\n').slice(before.from - 1, before.to).join('\n'));

  const steps = useMemo<readonly StepResult[]>(() => (live ? (going?.steps ?? []) : entry !== null && 'steps' in entry ? entry.steps : []), [live, going, entry]);
  const skipped = entry !== null && 'skipped' in entry ? entry.skipped : undefined;
  const written = useMemo(() => {
    if (!cardsCan) return null;
    const failed = steps.some((s) => !s.ok);
    const had = new Set(before?.body.map((s) => s.source));
    // A line no result belongs to is new, unless it was there and a failure came before it.
    const reached = <L extends { readonly step: StepResult | null; readonly source: string; readonly fresh: boolean }>(l: L): L => (l.step === null && failed && had.has(l.source) ? { ...l, fresh: false } : l);
    return writtenCards(text, decl, steps, file).map((c) => ({ ...c, acts: c.acts.map(reached), checks: c.checks.map(reached) }));
  }, [cardsCan, text, decl, steps, file, before]);
  const plainCards = useMemo(() => cardsOf(steps, file, text === null || !same ? [] : thing === null ? restOf(text, test.written, steps, file) : (decl?.body ?? []).filter((s) => s.line > Math.max(0, ...steps.filter((x) => x.file === undefined).map((x) => x.line)))), [steps, file, test, text, same, thing, decl]);
  const cards = written ?? plainCards;
  const resultOf = useCallback((st: number): number => written?.flatMap((c) => [...c.acts, ...c.checks]).find((l) => l.st === st)?.at ?? -1, [written]);

  const bad = steps.findIndex((s) => !s.ok);
  const firstSel = written?.flatMap((c) => [...c.acts, ...c.checks]).find((l) => l.st !== -1 && (bad === -1 || l.at === bad))?.st ?? 0;
  const sel = Math.min(chose ?? firstSel, Math.max(0, (decl?.body.length ?? 1) - 1));
  /** The result nearest before a statement: what it is looked at beside. */
  const near = (st: number): number => {
    for (let i = st; i >= 0; i--) if (resultOf(i) !== -1) return resultOf(i);
    return -1;
  };
  const at = live ? steps.length - 1 : cardsCan && chose !== null ? near(sel) : picked !== null && picked < steps.length ? picked : bad !== -1 ? bad : 0;
  /** The answer a line is about: the last request before it, if that one is still as it ran. */
  const answerOf = (st: number): StepResult | null => {
    for (let i = st; i >= 0; i--) {
      const r = resultOf(i);
      if (r !== -1 && steps[r]!.response !== undefined) return steps[r]!;
      if (/^(wait until )?api /.test(decl!.body[i]!.source) && i !== st) return null;
    }
    return null;
  };

  // ---- its table ----
  const table = useMemo(() => (decl === null || text === null ? null : edit.tableOf(text, decl)), [decl, text]);
  const names = useMemo(() => (decl === null || text === null ? [] : edit.namesOf(text, decl)), [decl, text]);
  const mine = chosen(tests, { kind: 'test', written: test.written });
  const wasNames = useMemo(() => (before === null || was === null ? [] : edit.namesOf(was, before)), [before, was]);
  const row = Math.min(Math.max(0, names.includes(test.name) ? names.indexOf(test.name) : wasNames.indexOf(test.name)), Math.max(0, (table?.rows.length ?? 1) - 1));
  const rowTest = (i: number): Test | undefined => mine.find((t) => t.name === names[i]);
  const values = useMemo(() => (table === null ? null : new Map(table.columns.map((c, k) => [c, edit.fromCell(table.rows[row]?.[k] ?? '')]))), [table, row]);

  // ---- changing it ----
  const change = useCallback((to: string, how?: 'new' | 'typing' | 'same') => store.change(file, to, how), [store, file]);
  const declIn = (t: string): edit.Decl | null => mineIn(edit.declsOf(t));
  /** What a line calls, seen from this file as `t` has it. */
  const called = (source: string, t = text ?? ''): Thing | null => {
    const name = calledIn(source);
    return name === null ? null : seenAs(things, file, t, name);
  };
  const formOf = (source: string): Form => readForm(source, called(source, store.text(file) ?? ''));
  const offers = useMemo(() => (text === null ? [] : offersOf(things, file, text, thing)), [things, file, text, thing]);
  const shares: SharesOf = {
    called: (source) => called(source),
    holding: (at, line) => {
      const t = ranIn(things, at ?? entry?.file ?? file, line);
      return t === null || t.key === thing?.key ? null : t;
    },
    open: openThing,
  };
  const go = (to: { readonly text: string; readonly line: number }, how?: 'same'): number => {
    change(to.text, how);
    const st = declIn(to.text)?.body.findIndex((s) => s.line === to.line) ?? -1;
    if (st !== -1) setChose(st);
    return st;
  };
  /** What is in the boxes goes into the text: when Done is pressed, and when something else is. */
  const commit = (): void => {
    if (editing === null || decl === null || text === null) return;
    const s = decl.body[editing.st];
    setEditing(null);
    const source = sourceOf(editing.form);
    if (s !== undefined && source.trim() !== '' && source !== s.source) change(edit.replace(text, s, source), editing.fresh ? 'same' : 'new');
  };
  const cancel = (): void => {
    const fresh = editing?.fresh === true;
    setEditing(null);
    if (fresh) store.undo(file);
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-st][aria-current]')?.focus({ preventScroll: true }));
  };
  const openStep = (st: number): void => {
    commit();
    if (win.now !== null) void win.stop();
    setChose(st);
    const s = declIn(store.text(file) ?? '')?.body[st];
    if (s !== undefined) setEditing({ st, form: formOf(s.source), fresh: false });
  };
  const addAt = (after: number, source: string, openIt: boolean): void => {
    if (decl === null || text === null) return;
    const name = calledIn(source);
    const from = name === null ? undefined : offers.find((o) => o.name === name)?.thing;
    const t = from === undefined ? text : withImport(things, file, text, from);
    const st = go(edit.insert(t, declIn(t)!, after, source));
    if (!openIt || st === -1) return;
    setEditing({ st, form: formOf(source.split('\n')[0]!), fresh: true });
    if (view !== 'steps') toView('steps');
  };
  // ---- a browser window: recording in it, and picking from it ----
  const win = useWindow();
  const [rec, setRecState] = useState<Rec | null>(null);
  const recNow = useRef<Rec | null>(null);
  const setRec = (to: Rec | null): void => {
    recNow.current = to;
    setRecState(to);
  };
  useEffect(() => {
    if (recNow.current !== null && text !== null && recNow.current.text !== text) setRec({ ...recNow.current, ...carry(recNow.current, text) });
  }, [text]);
  const marks = rec === null || text === null ? null : carry(rec, text);
  const recorded = useMemo(() => (marks === null || decl === null ? [] : recordedIn(marks, decl)), [marks?.lines.join(), text, decl]);
  const recording = win.now?.kind === 'record' ? win.now : null;
  const [secrets, setSecrets] = useState<readonly string[]>([]);
  useEffect(() => void getConfig().then((c) => setSecrets(secretsOf(c.text)), () => undefined), [stamp]);

  /** One recorded step into the text as it is at this moment, which may not be what is on the screen. */
  const write = useRef<(source: string) => void>(() => undefined);
  write.current = (source) => {
    const r = recNow.current;
    const t = store.text(file);
    const d = t === null ? null : declIn(t);
    if (r === null || t === null || d === null) return;
    const at = carry(r, t);
    const after = placeOf(at, d);
    const to = edit.insert(t, d, after, source);
    const by = to.text.split('\n').length - t.split('\n').length;
    setRec({ ...r, text: to.text, lines: [...at.lines.map((l) => (l >= to.line ? l + by : l)), to.line], under: to.line, begun: true });
    store.change(file, to.text, r.begun && at.lines.length > 0 ? 'same' : 'new');
    setEditing((e) => (e !== null && e.st > after ? { ...e, st: e.st + (declIn(to.text)?.body.length ?? 0) - d.body.length } : e));
  };
  const record = (after: number): void => {
    commit();
    const t = store.text(file);
    const d = t === null ? null : declIn(t);
    if (t === null || d === null) return;
    const s = d.body[after];
    const page = pageAt(d, after + 1, edit.tableOf(t, d), row);
    const begin: Rec = { text: t, lines: [], under: s === undefined ? 0 : s.line, begun: false, cannot: null, left: [], missed: [] };
    if (view !== 'steps') toView('steps');
    setTried(null);
    if (web === null) return setRec({ ...begin, cannot: { why: 'address' } });
    setRec(begin);
    // The window begins by opening its page, which the test does already.
    let first = true;
    const missed = (said: string): void => {
      if (recNow.current !== null) setRec({ ...recNow.current, missed: [...recNow.current.missed, said] });
    };
    const lines = new Lines((source) => {
      const again = first && page.above && source.startsWith('open ');
      first = false;
      if (!again) write.current(source);
    }, missed);
    win.open('record', page.path, {
      line: (l) => lines.take(l),
      missed,
      end: (cannot) => {
        lines.end();
        const r = recNow.current;
        if (r !== null) setRec(cannot !== null ? { ...r, cannot } : r.lines.length === 0 ? null : r);
      },
    });
    requestAnimationFrame(() => document.querySelector('[data-recording]')?.scrollIntoView({ block: 'nearest' }));
  };
  // It is over once nothing it wrote is waiting to be saved.
  useEffect(() => {
    if (rec !== null && recording === null && rec.cannot === null && (recorded.length === 0 || draft === undefined)) setRec(null);
  }, [rec, recording, recorded, draft]);
  // A new test that was asked for with a window.
  useEffect(() => {
    if (recordNext.current !== test.key || !can || win.now !== null) return;
    recordNext.current = null;
    record(decl.body.length - 1);
  });
  const takeOut = (only?: number): void => {
    const gone = recorded.filter((r) => only === undefined || r.st === only);
    const d = store.state().drafts.get(file);
    // Nothing else was changed since: it goes back to what it was, and no change is left.
    const back = d?.back.at(-1);
    const all = without(text!, gone);
    if (only === undefined && back === all) store.undo(file);
    else change(all);
    if (only === undefined) setRec(null);
  };
  /** The names of secrets its recorded steps use, and the project does not know yet. */
  const unknownNow = (): readonly string[] => {
    const t = store.text(file);
    const d = t === null ? null : declIn(t);
    if (recNow.current === null || d === null) return [];
    const mine = recordedIn(carry(recNow.current, t!), d);
    return [...new Set(d.body.filter((s) => mine.some((r) => s.line >= r.from && s.line <= r.to)).flatMap((s) => secretIn(s.source) ?? []))].filter((n) => !secrets.includes(n));
  };
  /** Their names go to the settings first, or what is saved could not run. */
  const first = async (): Promise<boolean> => {
    const unknown = unknownNow();
    if (unknown.length === 0) return true;
    const config = await getConfig().catch(() => null);
    const put = config === null ? null : await putConfig(needing(config.text, unknown), config.etag);
    if (put?.ok === true) {
      setSecrets([...secrets, ...unknown]);
      say(`${unknown.join(' and ')} is in tflw.config now. Put its value in your .env file.`);
      return true;
    }
    say(`tflw.config could not be changed${put === null ? '' : `: ${put.error}`}`, true);
    return false;
  };
  const save = (files: readonly string[], over?: boolean): void => void (async () => {
    await win.stop();
    if (await first()) saveFiles(files, over);
  })();
  const tryIt = async (): Promise<void> => {
    await win.stop();
    const t = store.text(file);
    const d = t === null ? null : declIn(t);
    if (t === null || d === null) return;
    setTrying(true);
    setTried(null);
    const copy = `${file.slice(0, file.lastIndexOf('/') + 1)}${scratch}`;
    const there = await getFile(copy).catch(() => null);
    const put = await putFile(copy, t, there?.etag ?? null, true).catch((e: unknown) => ({ ok: false as const, error: String(e) }));
    const r: Attempt = put.ok ? await attempt(copy, d.name) : { problem: put.error };
    setTrying(false);
    if ('problem' in r) return say(`It could not be tried: ${r.problem}`, true);
    const names = edit.namesOf(t, d);
    const mineOf = r.entries.find((e) => !e.ok) ?? r.entries.find((e) => e.name === names[row]) ?? r.entries[0]!;
    setTried({ text: t, entry: mineOf });
  };
  const verdict = tried === null || tried.text !== text ? null : `${tried.entry.ok ? 'It passed.' : 'It failed.'} Your file was not changed.${ignored ? '' : ` A copy ran, called ${scratch}: add that name to .gitignore.`}`;

  const [got, setGot] = useState<readonly Place[]>([]);
  const [used, setUsed] = useState<Place | null>(null);
  const intoForm = (p: Place): void => {
    setUsed(p);
    setEditing((e) => (e === null ? e : { ...e, form: 'place' in e.form.of ? { ...e.form, of: { ...e.form.of, place: p.kind, name: p.name } } : formOf(swapPlace(sourceOf(e.form), p)) }));
  };
  const pickFor = (st: number): void => {
    const page = pageAt(decl!, st, table, row);
    setGot([]);
    setUsed(null);
    win.open('pick', page.path, {
      line: (l) => {
        const p = placeIn(l);
        if (p === null) return;
        setGot((was) => [p, ...was.filter((x) => x.kind !== p.kind || x.name !== p.name)].slice(0, 3));
        intoForm(p);
      },
      end: (cannot) => cannot !== null && say(cannot.why === 'browser' ? 'The browser tflw uses is not on this computer yet. Run npx tflw install-browsers.' : cannot.why === 'down' ? `Nothing answered at ${web ?? ''}${page.path}. Start your site, then try again.` : cannot.why === 'other' ? cannot.said : 'This project does not say where its pages are. Add a web line to tflw.config.', true),
    });
  };
  const repick = (st: number): void => {
    openStep(st);
    if (web === null) say('This project does not say where its pages are. Add a web line to tflw.config.', true);
    else pickFor(st);
  };
  // The form it was for is closed, and so is the window.
  useEffect(() => {
    if (editing === null && win.now?.kind === 'pick') void win.stop();
    if (editing === null) setGot([]);
  }, [editing === null, win]);
  const noteFor = (st: number): ReactNode => {
    const s = decl!.body[st]!;
    if (!recorded.some((r) => s.line >= r.from && s.line <= r.to)) return null;
    const name = secretIn(s.source);
    const place = placeOfStep(s.source);
    return (
      <>
        {name !== null && <SecretNote name={name} declared={secrets.includes(name)} names={secrets} use={(n) => change(edit.replace(text!, s, withSecret(s.source, n)))} other={() => setAsks({ kind: 'secret', st })} />}
        {place !== null && byPlace(place) && !rec!.left.includes(s.source) && recording === null && <PlaceNote repick={() => repick(st)} leave={() => setRec({ ...rec!, left: [...rec!.left, s.source] })} />}
      </>
    );
  };
  // ---- sharing steps ----
  const [sharing, setSharing] = useState<{ readonly picked: Picked; readonly shown: Shown; readonly asked: boolean } | null>(null);
  const shareAsk = useRef(0);
  const shareFrom = (picked: Picked): void => {
    const mine = ++shareAsk.current;
    plan<Shown>(askOf(picked, shared[0] ?? 'shared/steps.tflw')).then((shown) => {
      if (shareAsk.current === mine) setSharing({ picked: { ...picked, from: shown.from, to: shown.to }, shown, asked: false });
    }, (e: unknown) => say(e instanceof Error ? e.message : String(e), true));
  };
  /** A statement's place among the steps of the test itself: one written under another goes with it. */
  const topOf = (d: edit.Decl, st: number): number => d.body.slice(0, st + 1).filter((s) => s.parent === -1).length - 1;
  const share = (st: number): void => {
    commit();
    settle(() => {
      const t = store.text(file);
      const d = t === null ? null : declIn(t);
      if (d === null) return;
      if (view !== 'steps') toView('steps');
      shareFrom({ path: file, test: d.name, line: d.head, from: topOf(d, st) });
    });
  };
  useEffect(() => {
    const next = shareNext.current;
    if (next?.key !== test.key || !can) return;
    shareNext.current = null;
    shareFrom(next);
  });
  useEffect(() => {
    const next = lineNext.current;
    if (next?.key !== test.key || !cardsCan || view !== 'steps') return;
    lineNext.current = null;
    const st = decl.body.filter((s) => s.line <= next.line).length - 1;
    if (st === -1) return;
    setChose(st);
    setFound(st);
  });
  useEffect(() => {
    if (found !== null) document.querySelector(`#main [data-st="${found}"]`)?.scrollIntoView({ block: 'center' });
  }, [found]);
  const stopSharing = (): void => {
    shareAsk.current += 1;
    setSharing(null);
  };
  // What was picked is counted in the text it was picked in.
  useEffect(() => setSharing(null), [text, run === null, view]);

  const copy = (): void => {
    commit();
    const t = store.text(file)!;
    const d = declIn(t);
    if (d === null) return;
    const to = edit.copyOf(t, d);
    change(to.text);
    const made = edit.declsOf(to.text).find((x) => x.name === to.name)!;
    open(`${file}\u0000${edit.namesOf(to.text, made)[0]!}`);
    say('A copy, not saved yet. Press its name to change it.');
  };
  const askAdd = (after: number): void => {
    commit();
    setAsks({ kind: 'add', after });
  };

  // ---- what tflw says about it ----
  const typing = view === 'source' || load;
  const settled = useSettled(text, typing ? PAUSE_MS : 0);
  const mistakes = useMemo(() => (old !== null || settled === null ? NO_MISTAKES : mistakesIn(settled, check(file))), [old, settled, check, file]);
  const here = mistakes.filter((m) => decl !== null && m.line >= decl.from && m.line <= decl.to);
  const fix = (m: Mistake): void => change(repaired(text!, m));
  const formMistake = useMemo(() => {
    if (editing === null || decl === null || text === null) return null;
    const s = decl.body[editing.st];
    if (s === undefined) return null;
    // With the lines under it, without which some lines are only half of what they say.
    const under = text.split('\n').slice(s.end, s.to).map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('#'));
    const source = sourceOf(editing.form).split('\n');
    return mistakesIn([thing === null ? 'test "x"' : 'action x()', ...source.map((l) => `  ${l}`), ...under.map((l) => `    ${l}`), ''].join('\n')).find((m) => m.unreadable && m.line <= source.length + 1) ?? null;
  }, [editing, decl, text]);
  const fixForm = (m: Mistake): void => {
    if (editing === null) return;
    const fixed = repaired(`test "x"\n${sourceOf(editing.form).split('\n').map((l) => `  ${l}`).join('\n')}`, m).split('\n').slice(1).map((l) => l.slice(2)).join('\n');
    setEditing({ ...editing, form: editing.form.shape === 'line' ? { ...editing.form, of: { line: fixed } } : formOf(fixed) });
  };

  const runIt = (): void => void (async () => {
    commit();
    await win.stop();
    if (await first()) start(thing !== null ? { kind: 'tests', tests: thing.usedBy, what: isAround(thing) ? `the tests in ${file}` : `what uses “${thing.name}”` } : { kind: 'test', written: test.written });
  })();

  // What is half typed when the reader goes somewhere else is kept, as a change like any other.
  const leave = useRef(commit);
  leave.current = commit;
  useEffect(() => () => leave.current(), []);
  useEffect(() => setEditing(null), [run === null]);
  useEffect(() => {
    if (run !== null) setTried(null);
  }, [run?.id]);
  const act = useRef<(key: string, e: KeyboardEvent) => boolean>(() => false);
  act.current = (key, e) => {
    if (key === 'escape') {
      if (sharing !== null) {
        stopSharing();
        return true;
      }
      if (win.now === null) return false;
      if (win.now.checking) win.check(false);
      else void win.stop();
    } else if (key === 'run') runIt();
    else if (key === 'save') {
      commit();
      save([file]);
    } else if (!can) return false;
    else if (sharing !== null) return false;
    else if (key === 'undo') {
      if (editing !== null) setEditing(null);
      store.undo(file);
    } else if (key === '/') askAdd(decl.body.length === 0 ? -1 : edit.afterGroup(decl.body, sel));
    else if (key === 't' && !load) toView(VIEWS[(VIEWS.findIndex(([v]) => v === view) + 1) % VIEWS.length]![0]);
    else if ((key === 'up' || key === 'down') && cardsCan && view === 'steps' && editing === null) {
      const on = (e.target as Element).closest?.('[data-st]')?.getAttribute('data-st');
      moveStep(on === null || on === undefined ? sel : Number(on), key === 'up' ? -1 : 1);
    } else return false;
    return true;
  };
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      const name = e.key === 'Escape' && document.querySelector('dialog[open], [role="menu"]') === null ? 'escape' : pressed(e);
      if (name === null || !act.current(name, e)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    // Before the text editor, which has a use of its own for two of them.
    addEventListener('keydown', key, true);
    return () => removeEventListener('keydown', key, true);
  }, []);

  const focusStep = (st: number): void => void requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-st="${st}"]`)?.focus());
  function moveStep(st: number, way: -1 | 1): void {
    const to = edit.neighbour(decl!.body, st, way);
    if (to === null) return;
    focusStep(go(edit.move(text!, decl!, st, to)));
  }
  const dropStep = (st: number, on: number): void => {
    const { body } = decl!;
    if (edit.isCheck(body[st]!.source)) return void go(edit.moveAfter(text!, decl!, st, on));
    let to = on;
    while (to !== -1 && body[to]!.parent !== body[st]!.parent) to = body[to]!.parent;
    if (to === -1) return;
    while (edit.isCheck(body[to]!.source) && edit.neighbour(body, to, -1) !== null) to = edit.neighbour(body, to, -1)!;
    if (edit.isCheck(body[to]!.source)) to -= 1;
    if (to >= 0 && to !== st) go(edit.move(text!, decl!, st, to));
  };

  // ---- a value of the answer ----
  const onValue = (path: string, value: unknown): readonly Item[] => {
    const owner = decl!.body.findIndex((_s, st) => resultOf(st) !== -1 && steps[resultOf(st)] === answerStep);
    const after = edit.afterGroup(decl!.body, owner === -1 ? sel : owner);
    const shown = JSON.stringify(value);
    const word = /(\w+)\]?$/.exec(path)![1]!;
    const plain = value === null || typeof value !== 'string' || !/[{}\n]/.test(value);
    return [
      ...(plain ? [{ label: `Check it is ${shown.length > 30 ? `${shown.slice(0, 30)}…` : shown}`, pick: () => addAt(after, `expect ${path} equals ${value === null ? 'null' : typeof value === 'string' ? edit.quote(value) : shown}`, false) }] : []),
      { label: 'Check it another way…', pick: () => addAt(after, `expect ${path} is not empty`, true) },
      { label: 'Keep it for later…', pick: () => addAt(after, `capture ${path} as ${/^(id|\d+)$/.test(word) ? 'savedId' : word}`, true) },
    ];
  };
  const answerStep = ((): StepResult | null => {
    for (let i = Math.min(at, steps.length - 1); i >= 0; i--) if (steps[i]!.response !== undefined) return steps[i]!;
    return steps.find((s) => s.response !== undefined) ?? null;
  })();

  // ---- drawing ----
  const rows = mine.length;
  const reason = reasonOf(entry);
  const asked = run?.planned?.has(test.key) === true;
  // A failure with no step of its own to stand under: a set-up, a session, a name.
  const loose = entry !== null && !entry.ok && !live && (load || bad === -1);
  const attempts = entry !== null && 'attempts' in entry && entry.ok ? (entry.attempts?.length ?? 1) : 1;
  const wide = !load && view === 'flow';
  const runs = table === null ? rows : table.rows.length;

  const failing = reason?.step === null || reason === null ? -1 : (written?.flatMap((c) => [...c.acts, ...c.checks]).find((l) => l.step === reason.step)?.st ?? -1);
  const repair = ((): ReactNode => {
    if (!can) return null;
    const got = reason?.gap?.got;
    const line = failing === -1 ? undefined : decl.body[failing]!.source;
    const plain = got !== undefined && /^(-?\d+(\.\d+)?|true|false|null|"(?:\\.|[^"\\])*")$/.test(got);
    const column = /^expect .* equals \{(\w+)\}$/.exec(line ?? '')?.[1];
    const k = column === undefined || table === null ? -1 : table.columns.indexOf(column);
    const lost = missingIn(reason?.step?.detail);
    const again = tried !== null && entry === tried.entry ? () => void tryIt() : runIt;
    if (lost !== null && failing !== -1) {
      return (
        <div className="does">
          {lost.closest !== null && placeOfStep(line!) !== null && <button type="button" className="b p" data-closest onClick={() => {
            change(edit.replace(text, decl.body[failing]!, swapPlace(line!, lost.closest!)));
            if (again === runIt) runIt();
          }}>Change it to “{edit.unquote(`"${lost.closest.name}"`)}”</button>}
          <button type="button" className="b" data-repick onClick={() => repick(failing)}>Pick it on the page</button>
          <button type="button" className="b" onClick={again}>Run again</button>
        </div>
      );
    }
    return (
      <div className="does">
        {plain && k !== -1 && <button type="button" className="b p" data-take-answer onClick={() => {
          change(edit.setTable(text, decl, { ...table!, rows: table!.rows.map((r, i) => (i === row ? r.map((v, j) => (j === k ? got : v)) : r)) }));
          runIt();
        }}>Change this row to {edit.fromCell(got)}</button>}
        {plain && k === -1 && / equals \S.*$/.test(line ?? '') && column === undefined && <button type="button" className="b p" data-take-answer onClick={() => {
          change(edit.replace(text, decl.body[failing]!, line!.replace(/ equals .*$/, () => ` equals ${got}`)));
          runIt();
        }}>Change the check to {edit.fromCell(got)}</button>}
        <button type="button" className="b" onClick={again}>Run again</button>
      </div>
    );
  })();

  const range = text === null ? null : decl !== null ? decl : textOf(text, test.written.line);
  const reading = text !== null && range !== null && <Source text={text} from={range.from} to={range.to} bad={same ? (reason?.line ?? null) : null} />;
  const showMistake = (m: Mistake): void => {
    commit();
    if (decl === null || m.line < decl.from || m.line > decl.to) setWhole(true);
    if (!load && (view !== 'steps' || !here.includes(m))) toView('source');
    setGoTo({ line: m.line });
    requestAnimationFrame(() => document.querySelector(`[data-mistake="${m.line}"]`)?.scrollIntoView({ block: 'center' }));
  };
  // A name line that is half typed is no test for a moment. The text stays open, or the rest of what is typed is lost.
  const shownAs = decl ?? typedIn.current;
  const source = old !== null || (run !== null && !trying) || text === null || shownAs === null ? reading : (
    <TextPart
      key={`${draft?.etag ?? disk.get(file)?.etag ?? ''}${whole}`}
      text={text}
      decl={shownAs}
      whole={whole}
      setWhole={setWhole}
      part={thing === null ? 'This test' : 'These steps'}
      change={change}
      mistakes={mistakes}
      badLine={failing === -1 ? null : (decl?.body[failing]?.line ?? null)}
      fix={fix}
      sessions={sessions}
      goTo={goTo}
      tidy={() => {
        const t = tidied(text);
        if (t === null) say('Fix the mistake first, then it can be tidied.');
        else if (t === text) say('It is tidy already.');
        else {
          change(t);
          say('Spaces and lines are in order.');
        }
      }}
    />
  );
  const title = thing !== null ? test.name : (decl?.name ?? test.name);
  const around = thing === null && decl?.kind === 'test' && view === 'steps' && old === null && sharing === null && !load ? things.filter(isAround).filter((t) => t.file === file) : [];
  const takes = /\(([^)]*)\)/.exec(decl?.name ?? '')?.[1]!.split(',').map((t) => t.trim()).filter((t) => t !== '') ?? [];
  const gives = decl?.body.find((s) => s.source.startsWith('give '))?.source.slice(5) ?? null;
  const users = thing?.usedBy.length ?? 0;
  const pick = (i: number): void => {
    setChose(written?.flatMap((c) => [...c.acts, ...c.checks]).find((l) => l.at === i && l.st !== -1)?.st ?? null);
    setPicked(i);
  };
  const shown = { cards, entry, live, at, pick };
  const named = can && (decl.kind === 'test' || thing?.kind === 'action');
  const many = thing !== null ? (dirty ? 'Save and run the tests' : isAround(thing) ? 'Run these tests' : users === 1 ? 'Run the test that uses it' : users === 0 ? 'Run the tests that use it' : `Run the ${num(users)} tests that use it`) : runs > 1 ? `${dirty ? 'Save and run' : 'Run'} all ${num(runs)} rows` : dirty ? 'Save and run' : 'Run this test';
  return (
    <Shares.Provider value={shares}>
    <RowValues.Provider value={can ? values : null}>
      <Repair.Provider value={repair}>
        <main className={`test k-${test.kind}${wide ? ' wide' : ''}`} id="main" data-test-page={thing === null ? test.name : undefined} data-shared-page={thing?.id} data-state={test.state}>
          <p className="meta">
            <b className="kind">{thing === null ? KIND_NAME[test.kind] : isAround(thing) ? WHEN[thing.kind].runs : 'Shared steps'}</b>
            <span>{file}, line {decl?.from ?? test.written.line}</span>
            {entry !== null && entry.kind !== 'workload' && !isStill(test.state) && <span>{took(entry.durationMs)}</span>}
            {(can && thing === null ? edit.headOf(text, decl).tags : test.written.tags).map((t) => <span key={t} className="tag">{t.startsWith('@') ? t : `@${t}`}</span>)}
            {can && thing !== null && <Menu label="More for these steps" className="mo" sign="⋯" groups={[{ items: thing.kind !== 'action' ? [] : [
              { label: 'Rename…', pick: () => { commit(); setNaming(title); } },
              { label: 'Move to another file…', pick: () => { commit(); askThing('move', thing); } },
            ] }, { items: [{ label: 'Delete…', bad: true, pick: () => { commit(); askThing('delete', thing); } }] }]} />}
            {can && decl.kind === 'test' && <Menu label="More for this test" className="mo" sign="⋯" groups={[{ items: [
              { label: 'Name, tags and sign-in…', pick: () => { commit(); setAsks({ kind: 'settings' }); } },
              ...(table === null && !load ? [{ label: 'Run it with several values…', pick: () => { commit(); setAsks({ kind: 'table' }); } }] : []),
              { label: 'Make a copy', pick: copy },
              { label: 'Move to another file…', pick: () => { commit(); moveTest(decl.name); } },
            ] }, { items: [{ label: 'Delete this test', bad: true, pick: () => { commit(); settle(() => arrange({ op: 'deleteTest', path: file, test: declIn(store.text(file)!)?.name ?? decl.name }, 'Deleted the test.')); } }] }]} />}
          </p>
          {naming !== null && can ? (
            <h1><input className="name" autoFocus aria-label={thing === null ? 'The test’s name' : 'What these steps are called'} value={naming} onChange={(e) => setNaming(e.target.value)}
              onBlur={() => { setNaming(null); if (thing !== null) { if (naming.trim() !== '' && naming.trim() !== thing.name) renameThing(thing, naming.trim()); } else if (naming.trim() !== '' && naming.trim() !== decl.name) change(edit.setHead(text, decl, { name: naming.trim() })); }}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); else if (e.key === 'Escape') { e.stopPropagation(); setNaming(null); } }} /></h1>
          ) : (
            <h1 className={named ? 'can' : undefined} title={named ? 'Press to rename' : undefined} onClick={() => named && setNaming(title)}>
              {values !== null && can ? title.split(/(\{\w+\})/).map((s, i) => (i % 2 === 1 && values.has(s.slice(1, -1)) ? <mark key={i}>{values.get(s.slice(1, -1))}</mark> : s)) : decl !== null && can ? title : test.name}
            </h1>
          )}
          {thing !== null && (isAround(thing) ? <p className="mut what">{WHEN[thing.kind].what}</p> : <TakesAndGives thing={thing} takes={takes} gives={gives} change={can ? () => { commit(); askThing('takes', thing); } : null} open={(f, n) => open(tests.find((t) => t.file === f && t.written.name === n)?.key ?? `${f}\u0000${n}`)} />)}
          {run === null && strip}
          <div className="tools">
            {old === null && <button type="button" className="b" data-run-one disabled={run !== null || (dirty && mistakes.length > 0) || (thing !== null && users === 0)} title={dirty && mistakes.length > 0 ? 'There is a mistake to fix first' : undefined} onClick={runIt}>
              {live ? 'Running…' : asked ? (test.state === 'wait' ? 'Waiting its turn' : 'Done') : many}
            </button>}
            {runs > 1 && old === null && !can && <small>Written once, with a table. Its {plural(runs, 'row')} run together.</small>}
            {attempts > 1 && <small>Passed on try {attempts}.</small>}
            <span className="sp" />
            {!load && (
              <div className="seg" role="group" aria-label="Show as">
                {VIEWS.map(([v, name]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => { commit(); toView(v); }}>{name}</button>)}
              </div>
            )}
          </div>
          {test.state === 'none' && run === null && tried === null && <p className="note">{thing === null ? <>This test has not run yet.{load ? '' : ' This is what it will do.'}</> : / file$/.test(thing.kind) ? 'What these steps did is shown here only when one of them failed.' : users === 0 ? 'No test uses these steps yet.' : 'No test has run these steps yet. This is what they will do.'}</p>}
          {around.filter((t) => t.kind.startsWith('before')).map((t) => <AroundCard key={t.key} thing={t} open={() => openThing(t)} />)}
          {skipped !== undefined && !live && <p className="note">Skipped: {skipped}</p>}
          {can && here.filter((m) => m.line <= decl.head).map((m) => view !== 'source' && !load && <MistakeAbove key={m.line} m={m} fix={fix} />)}
          {table !== null && can && view !== 'source' && !load && (
            <TableCard
              table={table}
              rows={table.rows.map((_r, i) => rowTest(i)?.state ?? null)}
              row={row}
              fixed={false}
              unused={table.columns.filter((c) => !edit.usesColumn(text, decl, c))}
              show={(i) => {
                const t = rowTest(i);
                if (t === undefined) say('This row has not run yet. Run the test to see what it does.');
                else open(t.key);
              }}
              set={(t) => change(edit.setTable(text, decl, t))}
              rename={(k, name) => change(edit.renameColumn(text, decl, table, k, name))}
              plain={() => change(edit.untable(text, decl, table, row))}
            />
          )}
          {load ? (
            <>
              {live && going !== null ? <LiveLoad going={going} stopping={run!.stopping} /> : entry?.kind === 'workload' ? <LoadResult entry={entry} /> : null}
              {loose && <Why entry={entry} />}
              {run === null && trend}
            </>
          ) : (
            <>
              {loose && <Why entry={entry} />}
              {view === 'flow' ? (
                <Flow {...shown} browser={test.kind === 'browser'} edit={can ? (line) => { const st = decl.body.findIndex((s) => s.line === line); if (st !== -1) { openStep(st); toView('steps'); } } : undefined} />
              ) : view === 'source' ? (
                <>{!same && <p className="note">This is the file as it is now. It has changed since that run.</p>}{source}{bad !== -1 && entry !== null && !changedHere && <Why entry={entry} />}</>
              ) : written !== null ? (
                <EditSteps
                  cards={written}
                  body={decl!.body}
                  entry={entry}
                  sel={sel}
                  found={found}
                  editing={editing?.st ?? null}
                  form={editing !== null && <StepForm key={`${editing.st}${editing.form.shape}`} form={editing.form} set={(form) => setEditing({ ...editing, form })} answer={answerOf(editing.st)} mistake={formMistake} fix={fixForm} done={() => { commit(); focusStep(editing.st); }} cancel={cancel} picking={web === null || placeOfStep(sourceOf(editing.form)) === null ? null : {
                    at: win.now?.kind === 'pick' ? win.now.path : null, got, used, start: () => pickFor(editing.st), stop: () => void win.stop(), use: intoForm,
                  }} />}
                  recorded={new Set(recorded.map((r) => r.st))}
                  takeOut={takeOut}
                  noteFor={noteFor}
                  share={thing === null ? share : null}
                  sharing={sharing === null ? null : {
                    has: (st) => topOf(decl!, st) >= sharing.picked.from && topOf(decl!, st) < sharing.picked.to!,
                    press: (st) => shareFrom({ ...sharing.picked, ...pressedAt(topOf(decl!, st), { from: sharing.picked.from, to: sharing.picked.to! }) }),
                  }}
                  record={test.kind === 'browser' && rec === null && thing === null ? () => record(decl!.body.length - 1) : null}
                  card={marks === null ? null : { under: placeOf(marks, decl!), node: recording !== null ? <Recording now={recording} count={recorded.length} missed={rec!.missed} check={win.check} stop={() => void win.stop()} />
                    : rec!.cannot !== null ? <CannotOpen cannot={rec!.cannot} at={`${web ?? ''}${pageAt(decl!, placeOf(marks, decl!) + 1, table, row).path}`} env={env} close={() => setRec(null)} again={() => record(placeOf(marks, decl!))}
                      download={async () => { const r = await installBrowsers().catch((e: unknown) => ({ ok: false, said: String(e) })); return r.ok ? null : r.said || 'It could not be downloaded.'; }} />
                    : recorded.length === 0 ? null
                    : <Recorded count={recorded.length} missed={rec!.missed} checks={recorded.some((r) => decl!.body.some((s) => s.line >= r.from && s.line <= r.to && edit.isCheck(s.source)))} trying={trying} tried={verdict} broken={mistakes.length > 0} tryIt={() => void tryIt()}
                      addCheck={() => addAt(recorded.at(-1)!.st, 'expect text "" is visible', true)} takeOut={() => takeOut()} save={() => save([file])} run={runIt} /> }}
                  mistakes={mistakes}
                  fix={fix}
                  open={openStep}
                  pick={pick}
                  add={askAdd}
                  addCheck={(st) => addAt(edit.afterGroup(decl!.body, st), test.kind === 'browser' && !/^(wait until )?api /.test(decl!.body[st]!.source) ? 'expect text "" is visible' : 'expect status equals 200', true)}
                  copy={(st) => go(edit.duplicate(text!, decl!, st))}
                  note={(st) => setAsks({ kind: 'note', st })}
                  move={moveStep}
                  drop={dropStep}
                  remove={(st) => { setChose(Math.max(0, st - 1)); change(edit.remove(text!, decl!, st)); }}
                />
              ) : (
                <Steps {...shown} />
              )}
              {around.filter((t) => t.kind.startsWith('after')).map((t) => <AroundCard key={t.key} thing={t} open={() => openThing(t)} />)}
            </>
          )}
        </main>
        {load ? (
          <aside aria-label="Source">
            <h2>Source</h2>
            {source}
          </aside>
        ) : (
          !wide && (
            <ValueActs.Provider value={cardsCan ? onValue : null}>
              <Aside steps={steps} at={at} browser={test.kind === 'browser'} />
            </ValueActs.Provider>
          )
        )}
        {draft !== undefined && old === null && run === null && editing === null && rec === null && (
          <div className={`save${mistakes.length > 0 || draft.moved ? ' wrong' : ''}${wide ? ' wide' : ''}`} role="group" aria-label="Changes not saved" data-save-bar>
            {draft.moved ? (
              <>
                <span><b className="bad">This file was changed somewhere else</b> since you began.</span>
                <button type="button" className="b s" onClick={() => store.drop(file)}>Take that version</button>
                <button type="button" className="b s" onClick={() => save([file], true)}>Keep mine</button>
              </>
            ) : (
              <>
                <span>{mistakes.length > 0 ? <><b className="bad">Line {mistakes[0]!.line} has a mistake</b>{mistakes.length > 1 && `, and ${num(mistakes.length - 1)} more`}</> : `${plural(draft.back.length, 'change')}, not saved yet`}</span>
                <button type="button" className="b q s" onClick={() => store.undo(file)}>Undo</button>
                <button type="button" className="b q s" onClick={() => store.drop(file)}>Discard</button>
                <button type="button" className="b s" onClick={() => save([file])}>{mistakes.length > 0 ? 'Save anyway' : 'Save'}</button>
                {mistakes.length > 0 ? <button type="button" className="b p s" onClick={() => showMistake(mistakes[0]!)}>Show it</button> : <button type="button" className="b p s" onClick={runIt}>Save and run</button>}
              </>
            )}
          </div>
        )}
        {sharing !== null && !sharing.asked && <PickBar shown={sharing.shown} cancel={stopSharing} next={() => setSharing({ ...sharing, asked: true })} />}
        {sharing?.asked === true && <ShareDialog picked={sharing.picked} first={sharing.shown} files={shared} close={stopSharing} done={(ask, n) => arrange(ask, `Shared. ${plural(n, 'test')} now ${n === 1 ? 'uses' : 'use'} “${ask.name}”.`)} />}
        {can && asks?.kind === 'settings' && <SettingsDialog head={edit.headOf(text, decl)} sessions={sessions} load={load} close={() => setAsks(null)} done={(h) => change(edit.setHead(text, decl, h))} />}
        {can && asks?.kind === 'table' && <TableDialog literals={edit.literalsOf(decl)} line={(l) => `line ${decl.body[l.at]!.line}: ${decl.body[l.at]!.source.split('\n')[0]!}`} close={() => setAsks(null)} done={(picks) => { change(edit.makeTable(text, decl, picks)); if (view === 'source') toView('steps'); }} />}
        {can && asks?.kind === 'note' && decl.body[asks.st] !== undefined && <NoteDialog note={decl.body[asks.st]!.note} close={() => setAsks(null)} done={(n) => change(edit.setNote(text, decl.body[asks.st]!, n))} />}
        {can && asks?.kind === 'secret' && decl.body[asks.st] !== undefined && <SecretDialog close={() => setAsks(null)} done={(n) => change(edit.replace(text, decl.body[asks.st]!, withSecret(decl.body[asks.st]!.source, n)))} />}
        {can && asks?.kind === 'add' && <AddList groups={[...offersFor(test.kind, decl.body).filter((g) => thing === null || g.offers[0]?.source !== RECORD), ...(offers.length === 0 || load ? [] : [{ title: 'Steps you share', offers }])]} close={() => setAsks(null)} add={(s, isWhole) => s === RECORD ? record(asks.after) : addAt(asks.after, s, !isWhole && !load)} />}
      </Repair.Provider>
    </RowValues.Provider>
    </Shares.Provider>
  );
}

const MistakeAbove = ({ m, fix }: { readonly m: Mistake; readonly fix: (m: Mistake) => void }): ReactNode => <div className="above"><MistakeCard m={m} fix={fix} /></div>;

/** The editor over one test's lines, or over all of them. */
function TextPart({ part, text, decl, whole, setWhole, change, mistakes, badLine, fix, sessions, goTo, tidy }: {
  readonly part: string;
  readonly text: string;
  readonly decl: edit.Decl;
  readonly whole: boolean;
  readonly setWhole: (w: boolean) => void;
  readonly change: (text: string, how: 'typing') => void;
  readonly mistakes: readonly Mistake[];
  readonly badLine: number | null;
  readonly fix: (m: Mistake) => void;
  readonly sessions: readonly string[];
  readonly goTo: { readonly line: number } | null;
  readonly tidy: () => void;
}): ReactNode {
  const lines = text.split('\n');
  // Fixed when the editor opens: where a test ends moves while its last line is typed.
  const [slice] = useState<Slice>(() => (whole ? { from: 1, after: text.endsWith('\n') ? 1 : 0 } : { from: decl.from, after: lines.length - decl.to }));
  const top = lines.slice(0, slice.from - 1);
  const end = slice.after === 0 ? [] : lines.slice(-slice.after);
  const mine = lines.slice(slice.from - 1, lines.length - slice.after);
  const around = { before: top.map((l) => `${l}\n`).join(''), after: end.map((l) => `\n${l}`).join('') };
  const off = slice.from - 1;
  const inHere = useMemo(() => mistakes.filter((m) => m.line > off && m.line <= off + mine.length).map((m) => ({ ...m, line: m.line - off })), [mistakes, off, mine.length]);
  const to = useMemo(() => (goTo === null ? null : { line: goTo.line - off }), [goTo, off]);
  return (
    <>
      <div className="tbar">
        <div className="seg" role="group" aria-label="How much of the file">
          <button type="button" aria-pressed={!whole} onClick={() => setWhole(false)}>{part}</button>
          <button type="button" aria-pressed={whole} onClick={() => setWhole(true)}>Whole file</button>
        </div>
        <span className="sp" />
        <button type="button" className="b q s" onClick={tidy}>Tidy up</button>
      </div>
      <TextEditor
        value={mine.join('\n')}
        first={slice.from}
        around={around}
        mistakes={inHere}
        bad={badLine === null ? null : badLine - off}
        label={whole ? 'The whole file as text' : `${part} as text`}
        sessions={sessions}
        goTo={to}
        change={(x) => change([...top, ...x.split('\n'), ...end].join('\n'), 'typing')}
        fix={(m) => fix({ ...m, line: m.line + off })}
      />
    </>
  );
}
