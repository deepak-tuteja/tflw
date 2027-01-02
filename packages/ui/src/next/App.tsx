// The new page (`tflw ui --next`): the wall, one test, what the security checks found, the run going
// on and the runs kept.

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { arrange, getResults, plan, undo } from '../api';
import type { RunReport } from '../contract';
import { Side } from './Side';
import { TestPage } from './TestPage';
import { RunButton, Wall } from './Wall';
import { Looking, RunRow, Strip, Trend } from './Runs';
import { Accept, Found, Security, type Accepting } from './Security';
import { num, plural } from './bits';
import type { ProgramCheckOptions } from '@tflw/lang';
import { countsOf, keyOf, type Choice, type Test } from './model';
import { Drafts, useDrafts } from './drafts';
import { append, declNamed, declsOf, namesOf } from './edit';
import { KeysDialog, NewTestDialog, SaveFirstDialog, type NewTest } from './Dialog';
import { baseOf, DeleteFileDialog, MoveFileDialog, MoveTestDialog, sentence, type FileAsk, type Seen } from './Files';
import { mistakesIn } from './mistakes';
import { pressed } from './keys';
import { withNew } from './written';
import { changesOf, Past, testsIn, whenSaid } from './past';
import { uncheckedIn, weaknessesOf, type Weakness } from './weakness';
import { setAccepted } from './accept';
import { progressOf } from './running';
import { useLook } from './look';
import { useProject } from './useProject';
import { AroundDialog, MoveSharedDialog, PagePartDialog, StillUsedDialog, TakesDialog } from './SharedParts';
import { asTest, declShared, idIn, isAround, NOTHING_SHARED, sharedKey, thingsOf, type Thing } from './shared';
import type { Picked } from './Share';
import { useWhere, type View, type Where } from './where';

const baseName = (path: string): string => path.split(/[\\/]/).filter((s) => s !== '').at(-1) ?? path;
type Asking = 'keys' | 'new' | { readonly then: () => void } | { readonly newIn: string } | { readonly moveFile: string } | { readonly deleteFile: string } | { readonly moveTest: string; readonly path: string } | { readonly shared: 'move' | 'takes' | 'part'; readonly key: string } | { readonly used: Thing; readonly seen: Seen } | { readonly aroundIn: string };
const NO_REPORTS: ReadonlyMap<string, RunReport> = new Map();
const NONE: readonly Weakness[] = [];

/** One kept run, read when it is opened. `gone` when it has been forgotten since. */
function useReport(id: string | null, have: ReadonlyMap<string, RunReport>): { readonly report: RunReport | null; readonly gone: boolean } {
  const [got, setGot] = useState<{ readonly id: string; readonly report: RunReport | null } | null>(null);
  const known = id === null ? undefined : have.get(id);
  useEffect(() => {
    if (id === null || known !== undefined) return;
    let left = false;
    getResults(id).then((report) => !left && setGot({ id, report })).catch(() => !left && setGot({ id, report: null }));
    return () => {
      left = true;
    };
  }, [id, known]);
  if (known !== undefined) return { report: known, gone: false };
  return got !== null && got.id === id ? { report: got.report, gone: got.report === null } : { report: null, gone: false };
}

export function App(): ReactNode {
  const { read, unconfigured, problem, tests: saved, run, ended, start, attempt, stop, refresh } = useProject();
  const [store] = useState(() => new Drafts());
  const { drafts } = useDrafts(store);
  const [saving, setSaving] = useState(false);
  const held = useRef(saved);
  // From the moment a file is written until the project is read again, a new test is in neither.
  const now = useMemo(() => (saving ? held.current : withNew(saved, drafts)), [saving, saved, drafts]);
  held.current = now;
  const [asking, setAsking] = useState<Asking | null>(null);
  const [find, setFind] = useState(0);
  const [toast, setToast] = useState<{ readonly text: string; readonly bad: boolean; readonly undo?: string } | null>(null);
  const say = useCallback((text: string, bad = false) => setToast({ text, bad }), []);
  /** What the open test may be called next, the likeliest first: its name or its row was changed. */
  const follow = useRef<readonly string[]>([]);
  const [look, turn] = useLook();
  const [where, go] = useWhere();
  const [view, setView] = useState<View>('steps');
  const [marked, mark] = useState<readonly string[] | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const spoken = useRef('');
  const picked = useRef(false);
  /** The new test a window opens for as soon as it is there. */
  const recordNext = useRef<string | null>(null);
  /** What the next test opens with: steps picked to be shared, or the line that was looked for. */
  const shareNext = useRef<(Picked & { readonly key: string }) | null>(null);
  const lineNext = useRef<{ readonly key: string; readonly line: number } | null>(null);

  const past = useMemo(() => (read === null ? null : new Past(read.history)), [read]);
  const asked = where.at === 'security' || where.at === 'shared' ? null : (where.run ?? null);
  const { report, gone } = useReport(asked, read?.reports ?? NO_REPORTS);
  const place = asked === null || past === null ? -1 : past.placeOf(asked);
  const old = place === -1 || report === null ? null : past!.kept[place]!;
  const at = old === null ? null : place;
  const tests = useMemo(() => (old === null || report === null || read === null ? now : testsIn(read.project, old.id, report)), [old, report, read, now]);
  const weaknesses = useMemo(() => (read === null ? NONE : weaknessesOf(tests, old === null || report === null ? read.reports : new Map([[old.id, report]]))), [read, tests, old, report]);
  const fix = useMemo(() => weaknesses.filter((w) => !w.accepted), [weaknesses]);
  const unchecked = useMemo(() => {
    for (const id of read?.history.runs ?? []) {
      const r = read!.reports.get(id);
      if (r?.scanCoverage !== undefined) return uncheckedIn(r);
    }
    return null;
  }, [read]);
  const acceptedOf = useCallback((t: Test) => weaknesses.some((w) => w.accepted && w.seen.includes(t.key)), [weaknesses]);
  const block = past === null ? undefined : (at ?? past.whole.at(-1));
  const changes = useMemo(() => (past === null || block === undefined || run !== null ? null : changesOf(past, block, tests, acceptedOf)), [past, block, run, tests, acceptedOf]);

  const things = useMemo(() => thingsOf((read?.shared ?? NOTHING_SHARED).things), [read]);
  const thingsNow = useRef(things);
  thingsNow.current = things;
  const thing = where.at !== 'shared' ? null : (things.find((t) => t.key === sharedKey(where.file, where.name) && t.kind !== 'element') ?? null);
  const ofShared = useMemo(() => (thing === null ? null : asTest(thing, tests, read?.history.runs ?? [])), [thing, tests, read]);
  const test = where.at === 'test' ? (tests.find((t) => t.key === keyOf(where.file, where.name)) ?? null) : ofShared;
  const onOne = where.at === 'test' || where.at === 'shared';
  const open = useCallback((t: Test) => go({ at: 'test', file: t.file, name: t.name, view, ...(asked === null ? {} : { run: asked }) }), [go, view, asked]);
  const openKey = useCallback((key: string) => {
    const cut = key.indexOf('\u0000');
    go({ at: 'test', file: key.slice(0, cut), name: key.slice(cut + 1), view, ...(asked === null ? {} : { run: asked }) });
  }, [go, view, asked]);
  const toWall = useCallback(() => go({ at: 'wall', ...(asked === null ? {} : { run: asked }) }), [go, asked]);
  const toSecurity = useCallback(() => go({ at: 'security' }), [go]);
  const toView = useCallback((v: View) => {
    setView(v);
    if (where.at === 'test' || where.at === 'shared') go({ ...where, view: v });
  }, [go, where]);
  /** The same screen, in another run; `null` is now. */
  const pick = useCallback((to: number | null) => {
    picked.current = true;
    const id = to === null ? undefined : past?.kept[to]?.id;
    const here: Where = where.at === 'security' || where.at === 'shared' ? { at: 'wall' } : where;
    const { run: _was, ...rest } = here as Exclude<Where, { at: 'security' | 'shared' }>;
    go({ ...rest, ...(id === undefined ? {} : { run: id }) } as Where);
  }, [go, past, where]);
  /** What tflw's checker is told about this project. */
  const check = useCallback((file: string): ProgramCheckOptions => {
    if (read === null) return {};
    const a = read.project.authorization;
    const elsewhere = new Map(a.sessions.flatMap((s) => (s.outOfScope === null ? [] : [[s.name, s.outOfScope] as const])));
    return {
      envAuthorizedTargets: a,
      helpers: { dirs: read.project.helpers, file },
      knownSessions: a.sessions.filter((s) => s.outOfScope === null).map((s) => s.name),
      ...(a.envName === null ? {} : { activeEnv: a.envName, outOfScopeSessions: { envName: a.envName, declaredElsewhere: elsewhere } }),
    };
  }, [read]);
  /** What the open test will be called once its file is written. */
  const renamed = useCallback((file: string): void => {
    follow.current = [];
    const d = store.state().drafts.get(file);
    if (d === undefined || where.at !== 'test' || where.file !== file) return;
    const then = declsOf(d.was);
    const at = then.findIndex((x) => x.kind !== 'other' && namesOf(d.was, x).includes(where.name));
    const was = then[at] ?? then.find((x) => x.name === where.name);
    const to = was === undefined ? null : declNamed(declsOf(d.text), then, was.name);
    if (to === null || to === undefined || was === undefined) return;
    const names = namesOf(d.text, to);
    if (names.includes(where.name)) return;
    follow.current = [names[Math.min(Math.max(0, namesOf(d.was, was).indexOf(where.name)), names.length - 1)]!, to.name, names[0]!].map((n) => keyOf(file, n));
  }, [store, where]);
  const save = useCallback(async (files: readonly string[], over = false): Promise<boolean> => {
    const mine = files.filter((f) => store.state().drafts.has(f));
    if (mine.length === 0) return true;
    if (where.at === 'test') renamed(where.file);
    if (where.at === 'shared') {
      const d = store.state().drafts.get(where.file);
      const to = d === undefined ? null : declShared(declsOf(d.text), declsOf(d.was), where.name);
      const id = to === null ? null : idIn(declsOf(d!.text), to);
      if (id !== null && id !== where.name) goNext.current = { ...where, name: id };
    }
    setSaving(true);
    const r = await store.save(mine, over);
    if (r.ok) await refresh();
    setSaving(false);
    if (!r.ok) {
      say(r.moved ? `${r.file} was changed somewhere else, so nothing was written.` : `${r.file} could not be saved: ${r.error}`, true);
      return false;
    }
    say(r.files.length === 1 ? `Saved to ${r.files[0]!}` : `Saved ${r.files.length} files`);
    return true;
  }, [store, where, renamed, refresh, say]);
  /** Where to go when the open shared steps are not there under their name any more. */
  const goNext = useRef<Where | null>(null);
  const goBack = useRef<Where | null>(null);
  useEffect(() => {
    if (where.at !== 'shared' || thing !== null || goNext.current === null) return;
    const to = goNext.current;
    goNext.current = null;
    go(to, true);
  }, [where, thing, go]);
  const settle = useCallback((then: () => void) => {
    if (store.state().drafts.size === 0) then();
    else setAsking({ then });
  }, [store]);
  /** After something was done to the files: everything that was read from them, again. */
  const reread = useCallback(async () => {
    await store.again();
    await refresh();
  }, [store, refresh]);
  /** `next` is what the open test is called once it is done. */
  const back = useRef<readonly string[]>([]);
  const doArrange = useCallback(async (ask: { readonly op: string }, text: string, next: readonly string[] = [], to: Where | null = null): Promise<boolean> => {
    follow.current = next;
    goNext.current = null;
    goBack.current = where;
    back.current = where.at === 'test' ? [keyOf(where.file, where.name)] : [];
    setSaving(true);
    const r = await arrange(ask).catch((e: unknown) => ({ error: String(e) }));
    if (!('error' in r)) await reread();
    else follow.current = [];
    setSaving(false);
    setToast('error' in r ? { text: sentence(r.error).replace(/`/g, ''), bad: true } : { text, bad: false, undo: r.undo });
    if (!('error' in r) && to !== null) go(to, where.at === 'shared');
    return !('error' in r);
  }, [reread, where, go]);
  const takeBack = useCallback(async (id: string) => {
    follow.current = back.current;
    goNext.current = goBack.current;
    setSaving(true);
    const no = await undo(id).catch((e: unknown) => ({ error: String(e) }));
    if (no === null) await reread();
    setSaving(false);
    say(no === null ? 'Back as it was.' : `It could not be taken back: ${no.error}.`, no !== null);
    document.getElementById('main')?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }, [reread, say]);
  const arrangeFile = useCallback((ask: FileAsk, text: string) => {
    const open = where.at === 'test' ? where : null;
    const gone = open !== null && open.file === ask.path && (ask.op === 'deleteFile' || (ask.op === 'deleteTest' && tests.some((t) => t.key === keyOf(open.file, open.name) && t.written.name === ask.test)));
    void doArrange(ask, text, open !== null && 'to' in ask && open.file === ask.path ? [keyOf(ask.to, open.name)] : []);
    if (gone) go({ at: 'wall' });
  }, [where, tests, doArrange, go]);
  const movedText = (to: string, seen: Seen): string => [`Moved to ${to}.`, ...seen.notes.map(sentence), ...(seen.removes.length > 0 ? [`${seen.removes[0]!} was empty, so it is gone.`] : [])].join(' ').replace(/`/g, '');
  const dropTest = useCallback((key: string, to: string) => settle(() => void (async () => {
    const t = tests.find((x) => x.key === key);
    if (t === undefined) return;
    const ask = { op: 'moveTest', path: t.file, test: t.written.name, to } as const;
    const seen = await plan<Seen>(ask).catch((e: unknown) => ({ refusals: [String(e)] }) as unknown as Seen);
    if (seen.refusals.length > 0) say(`This test has to stay where it is. ${seen.refusals.map(sentence).join(' ').replace(/`/g, '')}`, true);
    else arrangeFile(ask, movedText(to, seen));
  })()), [settle, tests, say, arrangeFile]);
  const openThing = useCallback((t: Thing) => {
    if (t.kind === 'element') setAsking({ shared: 'part', key: t.key });
    else go({ at: 'shared', file: t.file, name: t.id, view });
  }, [go, view]);
  const inTests = (n: number): string => (n === 0 ? '' : ` and in ${plural(n, 'test')}`);
  const removeThing = (key: string): void => settle(() => void (async () => {
    const t = thingsNow.current.find((x) => x.key === key);
    if (t === undefined) return;
    const ask = { op: 'deleteShared', path: t.file, name: t.name, line: t.line } as const;
    const seen = await plan<Seen>(ask).catch((e: unknown) => ({ refusals: [String(e)] }) as unknown as Seen);
    if (seen.refusals.length > 0) return setAsking({ used: t, seen });
    await doArrange(ask, isAround(t) ? 'Deleted the steps.' : `Deleted “${t.name}”.`, [], where.at === 'shared' ? { at: 'wall' } : null);
  })());
  const askThing = (what: 'move' | 'takes' | 'delete', t: Thing): void => (what === 'delete' ? removeThing(t.key) : settle(() => setAsking({ shared: what, key: t.key })));
  const renameThing = (t: Thing, to: string): void => settle(() => void doArrange({ op: 'rename', path: t.file, name: t.name, to } as FileAsk, `Renamed here${inTests(t.usedBy.length)}.`, [], { at: 'shared', file: t.file, name: to, view }));
  const addAround = async (file: string, when: string): Promise<void> => {
    const n = things.filter((t) => t.file === file && t.kind === when).length + 1;
    await doArrange({ op: 'addSteps', path: file, when } as FileAsk, 'Added, with a first step to change.', [], { at: 'shared', file, name: n === 1 ? when : `${when} ${n}`, view: 'steps' });
  };
  const openAt = (key: string, line: number): void => {
    lineNext.current = { key, line };
    setView('steps');
    const cut = key.indexOf('\u0000');
    go({ at: 'test', file: key.slice(0, cut), name: key.slice(cut + 1), view: 'steps', ...(asked === null ? {} : { run: asked }) });
  };
  // The way back is there until something else is changed.
  useEffect(() => {
    if (drafts.size > 0) setToast((t) => (t?.undo === undefined ? t : null));
  }, [drafts]);
  /** One test keeps the reader on it; anything more is watched from the wall, as it is now. What runs
   *  is what is written, so the changes to it are saved first. */
  const begin = useCallback((c: Choice) => {
    const all = [...store.state().drafts.keys()];
    const files = c.kind === 'test' ? all.filter((f) => f === c.written.file) : c.kind === 'file' ? all.filter((f) => f === c.file) : all;
    for (const f of files) {
      const m = mistakesIn(store.text(f) ?? '', check(f))[0];
      if (m !== undefined) return say(`tflw cannot run this: line ${m.line} of ${f} has a mistake.`, true);
    }
    const draft = c.kind === 'test' ? store.state().drafts.get(c.written.file) : undefined;
    const name = draft === undefined || c.kind !== 'test' ? null : (declNamed(declsOf(draft.text), declsOf(draft.was), c.written.name)?.name ?? null);
    const choice: Choice = c.kind === 'test' && name !== null ? { kind: 'test', written: { ...c.written, name } } : c;
    void (async () => {
      if (!(await save(files))) return;
      start(choice);
      if (c.kind !== 'test') go({ at: 'wall' });
      else if (asked !== null) pick(null);
    })();
  }, [start, go, asked, pick, store, check, save, say]);
  const create = useCallback(async (t: NewTest) => {
    if (read?.project.files.some((f) => f.path === t.file) === true && store.text(t.file) === null) await store.read(t.file);
    store.change(t.file, append(store.text(t.file) ?? '', t.name, t.body));
    if (t.record) recordNext.current = keyOf(t.file, t.name);
    setView('steps');
    go({ at: 'test', file: t.file, name: t.name, view: 'steps' });
  }, [read, store, go]);
  // The open test went away under its name and is there under another.
  useEffect(() => {
    if (where.at !== 'test' || old !== null || run !== null || tests.some((t) => t.key === keyOf(where.file, where.name))) return;
    const key = follow.current.find((k) => tests.some((t) => t.key === k));
    if (key === undefined) return;
    follow.current = [];
    go({ ...where, file: key.slice(0, key.indexOf('\u0000')), name: key.slice(key.indexOf('\u0000') + 1) }, true);
  }, [where, tests, old, run, go]);
  useEffect(() => {
    if (toast === null || toast.undo !== undefined) return;
    const timer = setTimeout(() => setToast(null), toast.bad ? 7000 : 3600);
    return () => clearTimeout(timer);
  }, [toast]);
  // Closing the page would lose them without a word.
  useEffect(() => {
    if (drafts.size === 0) return;
    const warn = (e: BeforeUnloadEvent): void => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [drafts.size]);

  const env = read === null ? undefined : (read.project.envs.find((e) => e.isDefault) ?? read.project.envs[0]);
  const accepting = useMemo<Accepting>(() => ({
    can: run === null && old === null && env !== undefined,
    set: async (w, on, startList) => {
      const r = await setAccepted(w, env?.name ?? '', on, startList);
      if (!r.ok) return r;
      const mine = now.filter((t) => w.seen.includes(t.key)).map((t) => t.written);
      const written = [...new Map(mine.map((x) => [keyOf(x.file, x.name), x])).values()];
      setSaid(`${on ? `Accepted, and written to ${r.path}` : `Taken out of ${r.path}`}. ${plural(written.length, 'test')} that found it ${written.length === 1 ? 'runs' : 'run'} again${on ? '' : ', and will fail until it is fixed'}.`);
      if (written.length > 0) start(written.length === 1 ? { kind: 'test', written: written[0]! } : { kind: 'files', files: [...new Set(written.map((x) => x.file))] });
      return r;
    },
  }), [run, old, env, now, start]);

  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (document.querySelector('dialog[open]') !== null) return;
      if (e.key === 'Escape' && where.at !== 'wall') toWall();
      const name = pressed(e);
      const does = name === '?' ? () => setAsking('keys')
        : name === 'n' && run === null && old === null ? () => setAsking('new')
        : name === 'f' ? () => { if (!onOne && tests[0] !== undefined) open(tests.find((t) => t.state === 'bad') ?? tests[0]); setFind((n) => n + 1); }
        : name === 'run' && run === null && old === null && !onOne ? () => begin({ kind: 'all' })
        : name === 'save' ? () => void save([...drafts.keys()]) : null;
      if (does !== null) {
        e.preventDefault();
        return does();
      }
      if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.metaKey || e.ctrlKey || e.altKey || where.at !== 'wall' || run !== null || past === null) return;
      if (e.target instanceof Element && e.target.closest('input, [role="menu"]') !== null) return;
      const i = past.whole.indexOf(at ?? past.whole.at(-1) ?? -1);
      const to = past.whole[i + (e.key === 'ArrowLeft' ? -1 : 1)];
      if (i !== -1 && to !== undefined) pick(to === past.whole.at(-1) ? null : to);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [where, toWall, past, at, pick, run, old, tests, open, begin, save, drafts]);
  const here = where.at === 'test' || where.at === 'shared' ? `${where.at} ${where.file}/${where.name}` : where.at;
  useEffect(() => {
    document.getElementById('main')?.scrollTo(0, 0);
    if (where.at !== 'security') setSaid(null);
  }, [here]);
  useEffect(() => mark(null), [asked, run === null, read]);
  // The screen is drawn anew for another run, so whoever came by keyboard is put back on the run they chose.
  useEffect(() => {
    if (!picked.current || (asked !== null && old === null)) return;
    picked.current = false;
    if (document.activeElement === document.body) document.querySelector<HTMLElement>('[data-run][aria-current], [data-history] [aria-current]')?.focus({ preventScroll: true });
  });
  const name = read === null ? '' : baseName(read.project.root);
  const title = where.at === 'security' ? `Security · ${name}` : test === null ? name : test.name;
  useEffect(() => {
    document.title = title === '' ? 'tflw' : `${title} · tflw`;
  }, [title]);

  const c = useMemo(() => countsOf(tests), [tests]);
  const unsaved = useMemo(() => new Set(drafts.keys()), [drafts]);
  const badNow = useMemo(() => countsOf(now).bad, [now]);
  const progress = run === null ? null : progressOf(run);
  // Said once when it starts and once when it ends, not at every test.
  if (run !== null) spoken.current = run.stopping ? 'Stopping' : 'Running';
  else if (ended !== null) spoken.current = ended.problem !== null ? 'The run could not start' : `${ended.stopped ? 'Stopped' : 'Finished'}: ${ended.done - ended.failed} passed, ${ended.failed} failed`;

  if (read === null || past === null) {
    return (
      <div className="alone">
        {unconfigured !== null ? (
          <>
            <h1>There is no tflw project here yet.</h1>
            <p className="mut">Run <b>npx tflw init</b> in this folder, then load this page again.</p>
          </>
        ) : problem !== null ? (
          <>
            <h1>The project could not be read.</h1>
            <pre className="problem">{problem}</pre>
          </>
        ) : (
          <p className="mut">Reading the project…</p>
        )}
      </div>
    );
  }
  const newest = read.history.runs[0];
  const askedOf = typeof asking === 'object' && asking !== null && 'shared' in asking ? (things.find((t) => t.key === asking.key) ?? null) : null;
  const lost = asked !== null && (gone || place === -1);
  const waiting = asked !== null && !lost && old === null;
  const checks = unchecked !== null || weaknesses.length > 0;
  const sinceOf = (t: Test): string | null => {
    const times = past.timesOf(t.key).filter((x) => x.verdict !== 'skip' && (at === null || x.place >= at));
    const end = times.findIndex((x) => x.verdict !== 'fail');
    const streak = end === -1 ? times.length : end;
    return streak < 2 ? null : whenSaid(past.kept[times[streak - 1]!.place]!.startedAt).replace(/^on /, '');
  };
  const seenSince = (w: Weakness): string | null => {
    const h = w.fingerprint === null ? null : past.weakness(w.fingerprint);
    if (h === null) return null;
    if (w.accepted) return `Accepted since ${h.accepted === null ? 'just now' : whenSaid(past.kept[h.accepted]!.startedAt).replace(/^on /, '')}. Your tests pass, and it stays on this list until you fix it.`;
    return `First seen ${whenSaid(past.kept[h.first]!.startedAt)}.`;
  };
  const same = old === null || (test?.entry?.sourceHash !== undefined && now.find((t) => t.key === test.key)?.entry?.sourceHash === test.entry.sourceHash);
  const sessions = read.project.authorization.sessions.filter((s) => s.outOfScope === null).map((s) => s.name);
  const files = read.project.files.filter((f) => f.tests.length > 0 || f.crawls.length > 0).map((f) => f.path);
  // The ones with nothing else in them come first: a test's own file is rarely the place.
  const shared = read.project.files.filter((f) => f.actions.length > 0).sort((a, b) => a.tests.length - b.tests.length).map((f) => f.path);
  const banner = old !== null && <Looking run={old} back={() => pick(null)} />;
  return (
    <Accept.Provider value={accepting}>
      <div className={`app${onOne ? ' one' : ''}${old === null ? '' : ' past'}`} data-running={run !== null || undefined}>
        <a className="skip" href="#main" onClick={(e) => {
          e.preventDefault();
          document.querySelector<HTMLElement>('#main button')?.focus();
        }}>Skip to the tests</a>
        <header className="top">
          <button type="button" className="logo" onClick={() => go({ at: 'wall' })} aria-label="tflw, all tests">tfl<i>w</i></button>
          <span className="mut project">{name}</span>
          {env !== undefined && <span className="mut env"><i className="dot ok" />{env.name}</span>}
          <span className="sp" />
          <span className="sum" data-sum>
            <span className="ok">{num(c.ok)} passed</span>
            {c.bad > 0 && <span className="bad">{num(c.bad)} failed</span>}
          </span>
          {checks && old === null && (
            <button type="button" className="b q" data-to-security aria-current={where.at === 'security' ? 'page' : undefined} aria-label={`Security, ${fix.length === 0 ? 'nothing' : num(fix.length)} to fix`} onClick={toSecurity}>
              Security{fix.length > 0 && <b className="count">{num(fix.length)}</b>}
            </button>
          )}
          <button type="button" className="b q" data-keys onClick={() => setAsking('keys')} aria-label="Shortcuts" title="Shortcuts">?</button>
          <button type="button" className="b q" data-look onClick={turn} aria-label={look === 'dark' ? 'Switch to light' : 'Switch to dark'} title={look === 'dark' ? 'Light' : 'Dark'}>◐</button>
          {old === null && <button type="button" className="b" data-new disabled={run !== null} onClick={() => setAsking('new')}>New test</button>}
          <RunButton tests={now} run={run} start={begin} stop={stop} />
          {progress !== null && <i className="progress" style={{ '--part': run?.planned == null || progress.total === 0 ? 0 : progress.done / progress.total } as React.CSSProperties} />}
        </header>
        <p className="sr" role="status">{spoken.current}</p>
        {lost || waiting ? (
          <main id="main" className="wall">
            {waiting ? <p className="mut">Reading that run…</p> : (
              <>
                <h1>That run is not kept any more.</h1>
                <p className="note">tflw keeps the newest runs and deletes the oldest. <button type="button" className="lk" onClick={() => pick(null)}>Back to now</button></p>
              </>
            )}
          </main>
        ) : where.at === 'security' ? (
          <Security weaknesses={weaknesses} unchecked={unchecked} tests={tests} sinceOf={seenSince} said={said} open={open} toWall={toWall} />
        ) : where.at === 'wall' ? (
          <Wall
            old={old}
            row={<>{banner}<RunRow past={past} at={at} badNow={badNow} changes={changes} marked={marked} mark={mark} pick={pick} /></>}
            marked={marked}
            weaknesses={fix}
            sinceOf={sinceOf}
            toSecurity={toSecurity}
            tests={tests}
            files={read.project.files}
            run={run}
            ended={old === null ? ended : null}
            lastMs={old !== null ? old.durationMs : newest === undefined ? null : (past.kept[0]?.durationMs ?? null)}
            start={begin}
            open={open}
            things={things}
            openThing={openThing}
          />
        ) : (
          <>
            <Side tests={tests} current={thing?.key ?? test?.key ?? null} busy={run !== null || old !== null} open={openKey} toWall={toWall} start={begin} unsaved={unsaved} find={find}
              newIn={(file) => setAsking({ newIn: file })}
              moveFile={(file) => settle(() => setAsking({ moveFile: file }))}
              deleteFile={(file) => settle(() => setAsking({ deleteFile: file }))}
              moveTest={dropTest}
              things={things}
              twins={read.shared.twins}
              openThing={openThing}
              openAt={openAt}
              shareTwins={(w) => settle(() => {
                const t = now.find((x) => x.file === w.path && x.written.name === w.test);
                if (t === undefined) return;
                shareNext.current = { key: t.key, path: w.path, test: w.test, line: w.line, from: w.from, to: w.to };
                setView('steps');
                go({ at: 'test', file: t.file, name: t.name, view: 'steps' });
              })}
              around={(file) => settle(() => setAsking({ aroundIn: file }))}
            />
            {test === null ? (
              <main id="main" className="test">
                {banner}
                <h1>{where.at === 'shared' ? 'These steps are not in the project any more.' : old === null ? 'This test is not in the project any more.' : 'That run did not run this test.'}</h1>
                <p className="mut">{old === null ? 'They were renamed, moved or deleted. The list on the left has everything there is.' : 'The list on the left has the tests it ran.'}</p>
              </main>
            ) : (
              <Found.Provider value={fix.filter((w) => w.seen.includes(test.key))}>
                <TestPage
                  key={`${test.key}${asked ?? ''}`}
                  old={old}
                  same={same}
                  strip={thing !== null ? null : <>{banner}<Strip past={past} test={test} at={at} accepted={acceptedOf(test)} pick={pick} /></>}
                  trend={thing !== null ? null : <Trend past={past} test={test} at={at} pick={pick} />}
                  test={test}
                  tests={tests}
                  run={run}
                  stamp={read}
                  thing={thing}
                  things={things}
                  openThing={openThing}
                  askThing={askThing}
                  renameThing={renameThing}
                  shareNext={shareNext}
                  lineNext={lineNext}
                  view={where.view}
                  toView={toView}
                  start={begin}
                  drafts={store}
                  check={check}
                  sessions={sessions}
                  save={(files, over) => void save(files, over)}
                  open={openKey}
                  say={say}
                  settle={settle}
                  arrange={(ask, text) => (ask.op === 'share' ? void doArrange(ask, text) : arrangeFile(ask, text))}
                  moveTest={(name) => settle(() => setAsking({ moveTest: name, path: test.file }))}
                  shared={shared}
                  web={read.project.webBaseUrl}
                  env={env?.name ?? ''}
                  recordNext={recordNext}
                  attempt={attempt}
                  scratch={read.project.playScratch}
                  ignored={read.project.playIgnored}
                />
              </Found.Provider>
            )}
          </>
        )}
        {!onOne && drafts.size > 0 && run === null && (
          <div className="save all" role="group" aria-label="Changes not saved" data-save-bar>
            <span>Changes not saved yet in {[...drafts.keys()].slice(0, 2).join(' and ')}{drafts.size > 2 && ` and ${num(drafts.size - 2)} more`}</span>
            <button type="button" className="b q s" onClick={() => { for (const f of drafts.keys()) store.drop(f); }}>Discard</button>
            <button type="button" className="b p s" onClick={() => void save([...drafts.keys()])}>Save</button>
          </div>
        )}
        {toast !== null && <div className={`toast${toast.bad ? ' bad' : ''}`} data-toast>
          {toast.text}
          {toast.undo !== undefined && <><button type="button" onClick={() => void takeBack(toast.undo!)}>Undo</button><button type="button" aria-label="Close this message" onClick={() => setToast(null)}>✕</button></>}
        </div>}
        <p className="sr" role="alert">{toast?.text}</p>
        {typeof asking === 'object' && asking !== null && 'moveFile' in asking && <MoveFileDialog path={asking.moveFile} folders={[...new Set(read.project.files.map((f) => f.path.split('/').slice(0, -1).join('/')))]} close={() => setAsking(null)} done={(to, n) => arrangeFile({ op: 'moveFile', path: asking.moveFile, to }, `Moved to ${to}${n === 0 ? '' : `, and ${plural(n, 'line')} changed with it`}.`)} />}
        {typeof asking === 'object' && asking !== null && 'deleteFile' in asking && <DeleteFileDialog path={asking.deleteFile} tests={new Set(now.filter((t) => t.file === asking.deleteFile).map((t) => t.written.name)).size} close={() => setAsking(null)} done={() => arrangeFile({ op: 'deleteFile', path: asking.deleteFile }, `Deleted ${baseOf(asking.deleteFile)}.`)} />}
        {typeof asking === 'object' && asking !== null && 'moveTest' in asking && <MoveTestDialog path={asking.path} test={asking.moveTest} files={files} close={() => setAsking(null)} done={(to, seen) => arrangeFile({ op: 'moveTest', path: asking.path, test: asking.moveTest, to }, movedText(to, seen))} />}
        {typeof asking === 'object' && asking !== null && 'then' in asking && <SaveFirstDialog files={[...drafts.keys()]} close={() => setAsking(null)} done={() => void save([...store.state().drafts.keys()]).then((ok) => ok && asking.then())} />}
        {typeof asking === 'object' && asking !== null && 'aroundIn' in asking && <AroundDialog has={things.filter((t) => t.file === asking.aroundIn).filter(isAround).map((t) => t.kind)} close={() => setAsking(null)} done={(when) => void addAround(asking.aroundIn, when)} />}
        {typeof asking === 'object' && asking !== null && 'used' in asking && <StillUsedDialog thing={asking.used} seen={asking.seen} close={() => setAsking(null)} putBack={() => void doArrange({ op: 'putBack', path: asking.used.file, name: asking.used.name } as FileAsk, `The steps are back in ${plural(asking.used.usedBy.length, 'test')}.`, [], where.at === 'shared' ? { at: 'wall' } : null)} />}
        {askedOf !== null && asking !== null && typeof asking === 'object' && 'shared' in asking && (
          asking.shared === 'move' ? <MoveSharedDialog thing={askedOf} files={read.project.files.map((f) => f.path)} close={() => setAsking(null)} done={(to, seen) => void doArrange({ op: 'moveShared', path: askedOf.file, name: askedOf.name, to } as FileAsk, [`Moved to ${to}${seen.lines.length === 0 ? '' : `, and ${plural(seen.lines.length, 'import line')} changed with it`}.`, ...(seen.removes.length > 0 ? [`${seen.removes[0]!} was empty, so it is gone.`] : [])].join(' '), [], where.at === 'shared' ? { at: 'shared', file: to, name: askedOf.id, view } : null)} />
          : asking.shared === 'takes' ? <TakesDialog thing={askedOf} close={() => setAsking(null)} done={(ask) => void doArrange(ask, `Changed here${inTests(askedOf.usedBy.length)}.`)} />
          : <PagePartDialog thing={askedOf} close={() => setAsking(null)} done={(ask) => settle(() => void doArrange(ask, ask.to === askedOf.name ? 'Saved.' : `Renamed here${inTests(askedOf.usedBy.length)}.`))} remove={() => removeThing(askedOf.key)} />
        )}
        {asking === 'keys' && <KeysDialog close={() => setAsking(null)} />}
        {(asking === 'new' || (typeof asking === 'object' && asking !== null && 'newIn' in asking)) && (
          <NewTestDialog
            files={files}
            file={typeof asking === 'object' ? asking.newIn : where.at === 'test' ? where.file : (files[0] ?? 'tests/first.tflw')}
            web={read.project.webBaseUrl !== null}
            refuse={(name, file) => (tests.some((t) => t.file === file && (t.name === name || t.written.name === name)) ? 'This file has a test with that name already.' : /^\/|(^|\/)\.\.(\/|$)/.test(file) ? 'Keep the file inside this project.' : null)}
            close={() => setAsking(null)}
            done={(t) => void create(t)}
          />
        )}
      </div>
    </Accept.Provider>
  );
}
