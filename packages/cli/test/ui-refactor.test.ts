// `M218` `C`/`D`/`E` — what a move or a delete would do, asked without a filesystem.
//
// The module takes the project as a map and returns writes and unlinks, so every case below is the
// interesting one rather than the one a fixture happened to allow: a move that must rewrite four
// importers, a move whose own relative imports change meaning because its directory did, a delete
// of something two files depend on, and the failure that `D1151` exists for — one member of the
// edit set that would not parse, which must leave the whole plan with nothing to write.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseSource } from '@tflw/lang';
import { arrange, sharedIn, type Arrange } from '../src/ui-arrange.js';
import { importersOf, planAddSteps, planDelete, planDeleteShared, planMove, planMoveShared, planMoveTest, resolveSpecifier } from '../src/ui-refactor.js';

const shared = 'test "signs in"\n  api GET /session\n  expect status equals 200\n';
const importer = (spec: string) => `import "${spec}"\n\ntest "checks out"\n  api GET /orders\n  expect status equals 200\n`;

/** A project whose `tests/checkout.tflw` and `tests/basket.tflw` both import `shared/login.tflw`. */
const project = () => new Map<string, string>([
  ['shared/login.tflw', shared],
  ['tests/checkout.tflw', importer('../shared/login.tflw')],
  ['tests/basket.tflw', importer('../shared/login.tflw')],
  ['tests/lonely.tflw', 'test "alone"\n  api GET /x\n  expect status equals 200\n'],
]);

test('`M218` `C1`: the reverse index finds every importer and nothing else', () => {
  const files = project();
  assert.deepEqual(importersOf(files, 'shared/login.tflw'), ['tests/basket.tflw', 'tests/checkout.tflw']);
  assert.deepEqual(importersOf(files, 'tests/lonely.tflw'), []);
  // A file does not import itself, however its own path is spelled.
  assert.deepEqual(importersOf(files, 'tests/checkout.tflw'), []);
});

test('`M218` `C1`: a specifier that escapes the project resolves to null, and is not an importer', () => {
  assert.equal(resolveSpecifier('tests/a.tflw', './b.tflw'), 'tests/b.tflw');
  assert.equal(resolveSpecifier('tests/a.tflw', '../shared/b.tflw'), 'shared/b.tflw');
  assert.equal(resolveSpecifier('tests/a.tflw', '../../outside.tflw'), null);
});

test('`M218` `E2`: a rename rewrites every importer, and every importer still resolves', () => {
  const files = project();
  const plan = planMove(files, 'shared/login.tflw', 'shared/signin.tflw');
  assert.deepEqual(plan.refusals, []);
  assert.deepEqual(plan.removes, ['shared/login.tflw']);
  assert.deepEqual(plan.edits.map((e) => e.path), ['shared/signin.tflw', 'tests/basket.tflw', 'tests/checkout.tflw']);

  // The property, not the string: apply the plan and ask the index again.
  const after = new Map(files);
  for (const r of plan.removes) after.delete(r);
  for (const e of plan.edits) after.set(e.path, e.text);
  assert.deepEqual(importersOf(after, 'shared/signin.tflw'), ['tests/basket.tflw', 'tests/checkout.tflw']);
  assert.deepEqual(importersOf(after, 'shared/login.tflw'), []);
});

test('`M218` `E3`: a moved file’s OWN relative imports are re-pointed for its new directory', () => {
  // `tests/checkout.tflw` imports `../shared/login.tflw`. Moved to the root, that same file is
  // `./shared/login.tflw` — the half of the rewrite that fires on 4 of the sibling’s 275 files.
  const files = project();
  const plan = planMove(files, 'tests/checkout.tflw', 'checkout.tflw');
  assert.deepEqual(plan.refusals, []);
  const moved = plan.edits.find((e) => e.path === 'checkout.tflw');
  assert.ok(moved, 'the moved file is in the edit set');
  assert.match(moved.text, /import "\.\/shared\/login\.tflw"/);

  const after = new Map(files);
  after.delete('tests/checkout.tflw');
  for (const e of plan.edits) after.set(e.path, e.text);
  assert.deepEqual(importersOf(after, 'shared/login.tflw'), ['checkout.tflw', 'tests/basket.tflw']);
});

test('`M218` `E1`: one unwritable member and the whole plan writes nothing (`D1151`)', () => {
  const files = project();
  // A file that does not parse cannot be rewritten, and it is an importer — so the plan must abort
  // rather than move the subject and leave this one naming a file that is gone.
  files.set('tests/broken.tflw', 'import "../shared/login.tflw"\n\ntest "unterminated\n');
  const plan = planMove(files, 'shared/login.tflw', 'shared/signin.tflw');
  assert.ok(plan.refusals.length > 0, 'it refuses');
  assert.deepEqual(plan.edits, [], 'and offers no write at all');
  assert.deepEqual(plan.removes, [], 'and no unlink');
});

test('`M218` `E`: a move refuses a target that exists, a non-`.tflw`, and a no-op', () => {
  const files = project();
  const onto = planMove(files, 'tests/lonely.tflw', 'tests/basket.tflw');
  assert.ok(onto.refusals.some((r) => r.includes('already exists')), onto.refusals.join(' | '));
  const ext = planMove(files, 'tests/lonely.tflw', 'tests/lonely.txt');
  assert.ok(ext.refusals.some((r) => r.includes('`.tflw`')), ext.refusals.join(' | '));
  const same = planMove(files, 'tests/lonely.tflw', 'tests/lonely.tflw');
  assert.ok(same.refusals.length > 0);
  const out = planMove(files, 'tests/lonely.tflw', '../escape.tflw');
  assert.ok(out.refusals.length > 0, 'a path leaving the project is refused');
});

test('`M218` `D1`: delete refuses an imported file and names the importers (`D1153`)', () => {
  const files = project();
  const plan = planDelete(files, 'shared/login.tflw');
  assert.deepEqual(plan.removes, [], 'nothing to unlink');
  assert.equal(plan.importers.length, 2);
  assert.ok(plan.refusals.some((r) => r.includes('tests/checkout.tflw') && r.includes('tests/basket.tflw')), plan.refusals.join(' | '));
});

test('`M218` `D1`: delete of a file nobody imports is allowed, and names one unlink', () => {
  const plan = planDelete(project(), 'tests/lonely.tflw');
  assert.deepEqual(plan.refusals, []);
  assert.deepEqual(plan.removes, ['tests/lonely.tflw']);
  assert.deepEqual(plan.edits, [], 'a delete never writes');
});

test('`M218` `C1`: a `use` of a `.ts` helper counts as an importer, so the refusal can see it', () => {
  const files = new Map<string, string>([
    ['tests/a.tflw', 'use "./sign.ts"\n\ntest "t"\n  api GET /x\n  expect status equals 200\n'],
    ['tests/sign.ts', 'export const x = 1;\n'],
  ]);
  assert.deepEqual(importersOf(files, 'tests/sign.ts'), ['tests/a.tflw']);
});

test('`M218` `E1`: a file that does not parse cannot be renamed — the validation pass is what says so', () => {
  // **This case exists because a mutation survived.** `D1151`'s validate-everything-first pass was
  // removed from `planMove` and all nine gates above stayed green: every one of them reaches its
  // refusal through a *rewrite* that fails, never through the validation that follows it. So the
  // round's safety property was asserted by nothing, which is `M168`'s rule — a check that passes
  // because it was handed nothing is not a check.
  //
  // The subject here is the file being moved and it does not parse, so `fileRefs` finds no
  // declarations, no rewrite is attempted, and the edit set is built from the source verbatim.
  // `validate` is the only thing between that and a `422` discovered mid-apply with the old file
  // already unlinked.
  //
  // And refusing is the right answer rather than a conservative one: a file that does not parse has
  // no readable `import` list, so there is no way to know what moving it breaks.
  const files = new Map<string, string>([
    ['tests/broken.tflw', 'test "unterminated\n  api GET /x\n'],
    ['tests/fine.tflw', 'test "fine"\n  api GET /x\n  expect status equals 200\n'],
  ]);
  const plan = planMove(files, 'tests/broken.tflw', 'tests/renamed.tflw');
  assert.ok(plan.refusals.some((r) => r.includes('would not parse')), plan.refusals.join(' | '));
  assert.deepEqual(plan.edits, [], 'nothing to write');
  assert.deepEqual(plan.removes, [], 'and nothing to unlink');
});

test('`M218` `E1`: a file `format` would still change is refused rather than written', () => {
  // The second thing only `validate` sees. `writeProjectFile` refuses text `format` would rewrite
  // (`D1049`), so an edit set carrying unformatted bytes is a `422` waiting to happen — and for a
  // **pure rename** the moved file's text is the source verbatim, never passed through a splice
  // that would have normalised it. The plan says so before anything moves.
  const files = new Map<string, string>([
    // Valid tflw, and not what `format` writes: four-space indentation, which lexes fine and is
    // re-emitted at two. (A blank line inside the body was the first guess and `format` keeps it —
    // measured rather than assumed, because a fixture that is accidentally already formatted makes
    // this gate vacuous in the one direction it is about.)
    ['tests/loose.tflw', 'test "loose"\n    api GET /x\n    expect status equals 200\n'],
  ]);
  const plan = planMove(files, 'tests/loose.tflw', 'tests/tight.tflw');
  assert.ok(plan.refusals.some((r) => r.includes('formatted')), plan.refusals.join(' | '));
  assert.deepEqual(plan.removes, []);
});

// ── `M282`: data a file reads, and one test on its own ──────────────────────────────────────────

const applyTo = (files: Map<string, string>, plan: { edits: readonly { path: string; text: string }[]; removes: readonly string[] }): Map<string, string> => {
  const after = new Map(files);
  for (const r of plan.removes) after.delete(r);
  for (const e of plan.edits) after.set(e.path, e.text);
  return after;
};

test('a moved file still finds the data beside its old place', () => {
  const files = new Map([['tests/a.tflw', 'with each from "./rows.csv"\ntest "t {who}"\n  api POST /a body from "./data/{who}.json"\n  expect status equals 200\n']]);
  const [edit] = planMove(files, 'tests/a.tflw', 'tests/deep/b.tflw').edits;
  assert.match(edit!.text, /with each from "\.\.\/rows\.csv"/);
  assert.match(edit!.text, /body from "\.\.\/data\/\{who\}\.json"/);
  // A new name in the same directory leaves every path as it was written.
  assert.equal(planMove(files, 'tests/a.tflw', 'tests/b.tflw').edits[0]!.text, files.get('tests/a.tflw'));
  const starts = new Map([['tests/a.tflw', 'test "t"\n  let f = "x"\n  api POST /a body from "{f}/b.json"\n  expect status equals 200\n']]);
  assert.match(planMove(starts, 'tests/a.tflw', 'b.tflw').refusals.join(), /starts with a value/);
});

const ORDERS = 'action place order(n)\n  api POST /orders body { n: {n} }\n  expect status equals 201\n';
const GIFTS = `import "../shared/orders.tflw"

# what a gift is
@gifts
test "one gift"
  # the cheap one
  place order(1)
  api POST /wrap body from "./wrap.json"
  expect status equals 200

test "two gifts"
  place order(2)
`;
const gifts = () => new Map([['shared/orders.tflw', ORDERS], ['tests/gifts.tflw', GIFTS]]);

test('a test moves with its comments, tags, imports and data, and the rest of the file stays', () => {
  const files = gifts();
  const plan = planMoveTest(files, 'tests/gifts.tflw', 0, 'one gift', 'tests/extra/wrap.tflw');
  assert.deepEqual(plan.refusals, []);
  const after = applyTo(files, plan);
  assert.equal(after.get('tests/extra/wrap.tflw'), `import "../../shared/orders.tflw"

# what a gift is
@gifts
test "one gift"
  # the cheap one
  place order(1)
  api POST /wrap body from "../wrap.json"
  expect status equals 200
`);
  assert.equal(after.get('tests/gifts.tflw'), 'import "../shared/orders.tflw"\n\ntest "two gifts"\n  place order(2)\n');
  // The last one out takes the file with it.
  const last = planMoveTest(after, 'tests/gifts.tflw', 0, 'two gifts', 'tests/extra/wrap.tflw');
  assert.deepEqual(last.removes, ['tests/gifts.tflw']);
  assert.match(last.edits[0]!.text, /equals 200\n\ntest "two gifts"\n  place order\(2\)\n$/);
  assert.equal(last.edits[0]!.text.match(/^import /gm)!.length, 1);
});

test('a test that goes to a file with no imports yet brings them under that file\'s own comment', () => {
  const files = gifts().set('tests/b.tflw', '# about b\n\ntest "b"\n  log "b"\n');
  const plan = planMoveTest(files, 'tests/gifts.tflw', 1, 'two gifts', 'tests/b.tflw');
  assert.deepEqual(plan.refusals, []);
  assert.equal(plan.edits[0]!.text, '# about b\n\nimport "../shared/orders.tflw"\n\ntest "b"\n  log "b"\n\ntest "two gifts"\n  place order(2)\n');
});

test('a test stays when a set-up step makes what it reads, and moves with a note when it does not', () => {
  const file = (reads: string) => new Map([['a.tflw', `before file\n  let shop = "x"\n\ntest "t"\n  log "${reads}"\n\ntest "u"\n  log "u"\n`]]);
  const stays = planMoveTest(file('{shop}'), 'a.tflw', 1, 't', 'b.tflw');
  assert.match(stays.refusals.join(), /it reads `shop`, which the steps around the tests in a\.tflw make/);
  assert.deepEqual([stays.edits, stays.removes], [[], []]);
  const goes = planMoveTest(file('hello'), 'a.tflw', 1, 't', 'b.tflw');
  assert.deepEqual(goes.refusals, []);
  assert.deepEqual(goes.notes, ['the steps around the tests in a.tflw do not run for it any more']);
});

test('a test does not move to where its names mean something else, or where it has changed meanwhile', () => {
  const files = gifts().set('tests/own.tflw', 'action place order(n)\n  log "{n}"\n\ntest "x"\n  place order(3)\n');
  assert.match(planMoveTest(files, 'tests/gifts.tflw', 0, 'one gift', 'tests/own.tflw').refusals.join(), /`place order` means something else in tests\/own\.tflw/);
  assert.match(planMoveTest(files, 'tests/gifts.tflw', 1, 'one gift', 'tests/b.tflw').refusals.join(), /has changed/);
  assert.match(planMoveTest(files, 'tests/gifts.tflw', 0, 'one gift', 'tests/gifts.tflw').refusals.join(), /already is/);
  // Shared steps the test's own file keeps come from that file, which then stays.
  const own = planMoveTest(files, 'tests/own.tflw', 0, 'x', 'tests/b.tflw');
  assert.deepEqual(own.refusals, []);
  assert.match(own.edits[0]!.text, /^import "\.\/own\.tflw"/);
  assert.deepEqual(own.removes, []);
});

/** Two shared files and three that use them. */
const steps = (over: Readonly<Record<string, string>> = {}): Map<string, string> => new Map(Object.entries({
  'shared/login.tflw': 'action sign in(who)\n  api POST /login body from "./login.json"\n  log "{who}"\n\naction sign out()\n  api POST /logout\n',
  'shared/parts.tflw': 'element cart = css "#cart"\n',
  'tests/a.tflw': 'import "../shared/login.tflw"\n\ntest "a"\n  sign in("x")\n',
  'tests/b.tflw': 'import "../shared/login.tflw"\nimport "../shared/parts.tflw"\n\ntest "b"\n  sign in("x")\n  sign out()\n  expect cart is visible\n',
  ...over,
}));
const applied = (files: ReadonlyMap<string, string>, plan: { readonly edits: readonly { readonly path: string; readonly text: string }[]; readonly removes: readonly string[] }): Map<string, string> => {
  const after = new Map([...files, ...plan.edits.map((e) => [e.path, e.text] as const)]);
  for (const r of plan.removes) after.delete(r);
  return after;
};

test('shared steps go to another file, and every file that uses them imports it', () => {
  const files = steps();
  const plan = planMoveShared(files, 'shared/login.tflw', 'sign in', 'shared/deep/people.tflw');
  assert.deepEqual(plan.refusals, []);
  assert.deepEqual([plan.importers, plan.removes], [['tests/a.tflw', 'tests/b.tflw'], []]);
  const after = applied(files, plan);
  assert.equal(after.get('shared/deep/people.tflw'), 'action sign in(who)\n  api POST /login body from "../login.json"\n  log "{who}"\n');
  assert.equal(after.get('shared/login.tflw'), 'action sign out()\n  api POST /logout\n');
  // The first needs the old file for nothing else, and the second still does.
  assert.equal(after.get('tests/a.tflw'), 'import "../shared/deep/people.tflw"\n\ntest "a"\n  sign in("x")\n');
  assert.deepEqual(parseSource(after.get('tests/b.tflw')!).program.imports.map((i) => i.path.value).sort(), ['../shared/deep/people.tflw', '../shared/login.tflw', '../shared/parts.tflw']);
  assert.deepEqual(sharedIn(after).things.map((t) => `${t.name} ${t.usedBy.length}`).sort(), ['cart 1', 'sign in 2', 'sign out 1']);
});

test('the last name to leave a file takes the file with it', () => {
  const files = steps();
  const plan = planMoveShared(files, 'shared/parts.tflw', 'cart', 'shared/login.tflw');
  assert.deepEqual(plan.refusals, []);
  assert.deepEqual(plan.removes, ['shared/parts.tflw']);
  const after = applied(files, plan);
  assert.match(after.get('shared/login.tflw')!, /^element cart = css "#cart"$/m);
  assert.deepEqual(parseSource(after.get('tests/b.tflw')!).program.imports.map((i) => i.path.value), ['../shared/login.tflw']);
});

test('shared steps stay where moving them would change what something means', () => {
  const no = (files: ReadonlyMap<string, string>, from: string, name: string, to: string): string => {
    const plan = planMoveShared(files, from, name, to);
    assert.deepEqual([plan.edits, plan.removes], [[], []]);
    return plan.refusals.join('; ');
  };
  const files = steps({ 'shared/more.tflw': 'action sign in(who)\n  log "{who}"\n', 'shared/uses.tflw': 'action all()\n  part()\n  helper()\n\naction part()\n  log "x"\n' });
  assert.match(no(files, 'shared/login.tflw', 'sign in', 'shared/more.tflw'), /already something called `sign in`/);
  assert.match(no(files, 'shared/login.tflw', 'sign in', 'shared/login.tflw'), /where it already is/);
  assert.match(no(files, 'shared/login.tflw', 'sign in', '../x.tflw'), /not a path inside/);
  assert.match(no(files, 'shared/login.tflw', 'nobody', 'x.tflw'), /nothing called `nobody`/);
  assert.match(no(files, 'shared/uses.tflw', 'all', 'x.tflw'), /`part`, which is in shared\/uses.tflw too.*`helper`, which is code of your own/);
});

test('what is still needed is not deleted, and what is not goes with its file and imports', () => {
  const files = steps({ 'shared/old.tflw': 'action old()\n  log "x"\n', 'tests/c.tflw': 'import "../shared/old.tflw"\n\nbefore file\n  let shop = "x"\n\nafter\n  log "bye"\n\ntest "c"\n  log "{shop}"\n' });
  assert.match(planDeleteShared(files, 'shared/login.tflw', 'sign in', 1).refusals.join(), /still in use, in tests\/a.tflw, tests\/b.tflw/);
  assert.match(planDeleteShared(files, 'tests/c.tflw', 'before file', 3).refusals.join(), /`shop` is made by these steps and read by “c”/);
  assert.match(planDeleteShared(files, 'shared/old.tflw', 'old', 2).refusals.join(), /has changed/);
  const after = planDeleteShared(files, 'tests/c.tflw', 'after', 6);
  assert.deepEqual([after.refusals, /after/.test(after.edits[0]!.text)], [[], false]);
  const old = planDeleteShared(files, 'shared/old.tflw', 'old', 1);
  assert.deepEqual([old.refusals, old.removes, old.edits.map((e) => e.path)], [[], ['shared/old.tflw'], ['tests/c.tflw']]);
  assert.doesNotMatch(old.edits[0]!.text, /import/);
});

test('steps around the tests begin above the first test, or after the ones there are', () => {
  const files = new Map([['a.tflw', '# the file\n\n# the test\n@x\ntest "a"\n  log "1"\n']]);
  const first = planAddSteps(files, 'a.tflw', 'before file');
  assert.deepEqual(first.refusals, []);
  assert.equal(first.edits[0]!.text, '# the file\n\nbefore file\n  log "before the first test"\n\n# the test\n@x\ntest "a"\n  log "1"\n');
  const second = planAddSteps(applied(files, first), 'a.tflw', 'after');
  assert.match(second.edits[0]!.text, /before the first test"\n\nafter\n  log "after each test"\n\n# the test/);
  assert.match(planAddSteps(new Map([['a.tflw', 'test "a"\n  nonsense here\n']]), 'a.tflw', 'before').refusals.join(), /a mistake/);
});

test('the page asks for a new name, other values or the steps back, and hears why not', () => {
  const files = steps();
  const ask = (a: Arrange, on: ReadonlyMap<string, string> = files) => arrange(on, a);
  const r = ask({ op: 'rename', path: 'shared/login.tflw', name: 'sign in', to: 'come in' });
  assert.deepEqual([r.refusals, [...r.files.keys()].sort()], [[], ['shared/login.tflw', 'tests/a.tflw', 'tests/b.tflw']]);
  assert.match(ask({ op: 'rename', path: 'shared/login.tflw', name: 'sign in', to: 'sign out' }).refusals.join(), /already something called `sign out`/);
  assert.match(ask({ op: 'rename', path: 'shared/login.tflw', name: 'sign in', to: '9' }).refusals.join(), /cannot be a name/);
  const back = ask({ op: 'putBack', path: 'shared/login.tflw', name: 'sign in' });
  assert.deepEqual(back.refusals, []);
  assert.equal(back.files.get('tests/a.tflw'), 'test "a"\n  api POST /login body from "../shared/login.json"\n  log "x"\n');
  assert.match(ask({ op: 'takes', path: 'shared/login.tflw', name: 'sign in', takes: [], gives: null }).refusals.join(), /still uses `who`/);
  const part = ask({ op: 'place', path: 'shared/parts.tflw', name: 'cart', to: 'basket', place: 'button "Basket"' });
  assert.deepEqual([part.refusals, part.files.get('shared/parts.tflw')], [[], 'element basket = button "Basket"\n']);
  assert.match(part.files.get('tests/b.tflw')!, /expect basket is visible/);
  assert.match(ask({ op: 'place', path: 'shared/parts.tflw', name: 'cart', to: 'cart', place: 'somewhere' }).refusals.join(), /does not say where something is/);
  // A file with a mistake in it that names these steps would be left behind.
  assert.match(ask({ op: 'putBack', path: 'shared/login.tflw', name: 'sign in' }, steps({ 'tests/bad.tflw': 'test "bad"\n  sign in(\n' })).refusals.join(), /a mistake in tests\/bad.tflw/);
});
