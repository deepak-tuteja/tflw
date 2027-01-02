// What tests share, and taking it apart again (`M282`): the steps back into the tests, and an action that
// takes or gives something else. Whatever comes out is read, checked and compared as text.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkUnknownVariables, findTwins, format, parseSource, planPutBack, planShare, planTakes, sharedThings, type SuiteEntry, type UnsharePlan } from '../src/index.js';

const entry = (path: string, source: string): SuiteEntry => {
  const { program, diagnostics } = parseSource(source);
  assert.deepEqual(diagnostics, [], `${path} must parse`);
  return { path, source, program };
};
const all = (files: Readonly<Record<string, string>>): SuiteEntry[] => Object.entries(files).map(([p, s]) => entry(p, s));
const sound = (plan: UnsharePlan): UnsharePlan => {
  for (const [path, text] of plan.files) {
    const p = parseSource(text);
    assert.deepEqual(p.diagnostics, [], `${path} must parse:\n${text}`);
    assert.deepEqual(checkUnknownVariables(p.program), [], text);
    const f = format(text);
    assert.equal(f.ok && f.formatted, text, `${path} is formatted`);
  }
  return plan;
};

test('everything shared is listed with who uses it, also through other steps', () => {
  const things = sharedThings(all({
    'shared/a.tflw': 'element cart = css "#cart"\n\naction sign in(email)\n  api POST /login body { email: {email} }\n  capture body.id as id\n  give id\n\naction order()\n  let who = sign in("x")\n  log "{who}"\n',
    'tests/b.tflw': 'import "../shared/a.tflw"\n\nbefore file\n  let shop = "x"\n\nafter\n  order()\n\ntest "one"\n  log "1"\n\ntest "two"\n  expect cart is visible\n',
    'tests/c.tflw': 'action sign in(email)\n  log "mine"\n\ntest "three"\n  sign in("x")\n',
  }));
  assert.deepEqual(things.map((t) => [t.file, t.kind, t.name, t.line, t.to, t.usedBy.map((u) => u.test)]), [
    ['shared/a.tflw', 'element', 'cart', 1, 1, ['two']],
    ['shared/a.tflw', 'action', 'sign in', 3, 6, ['one', 'two']],
    ['shared/a.tflw', 'action', 'order', 8, 10, ['one', 'two']],
    ['tests/b.tflw', 'before file', 'before file', 3, 4, ['one', 'two']],
    ['tests/b.tflw', 'after', 'after', 6, 7, ['one', 'two']],
    ['tests/c.tflw', 'action', 'sign in', 1, 2, ['three']],
  ]);
  const signIn = things[1]!;
  assert.deepEqual([signIn.takes, signIn.gives, signIn.lines.length, signIn.at], [['email'], 'id', 3, [4, 5, 6]]);
  assert.deepEqual([things[0]!.lines, things[3]!.makes], [['css "#cart"'], ['shop']]);
});

const SHARED = 'action make a basket(name, lines)\n  # one line is enough\n  api POST /baskets/{name} body { name: {name}, lines: {lines}, note: "for {name}" }\n  expect status equals 201\n  capture body.id as id\n  give id\n';

test('the steps go back where they were called, with the values of each call', () => {
  const plan = sound(planPutBack(all({
    'shared/b.tflw': SHARED,
    'tests/a.tflw': 'import "../shared/b.tflw"\n\ntest "one"\n  let basket = make a basket("Sam", 1)\n  log "{basket}"\n\ntest "two"\n  let who = "Ada"\n  make a basket({who}, 2)\n',
  }), 'shared/b.tflw', 'make a basket'));
  assert.deepEqual(plan.refusals, []);
  assert.deepEqual(plan.removes, ['shared/b.tflw']);
  assert.deepEqual(plan.places.map((p) => p.name), ['one', 'two']);
  assert.equal(plan.files.get('tests/a.tflw'), [
    'test "one"', '  # one line is enough', '  api POST /baskets/Sam body { name: "Sam", lines: 1, note: "for Sam" }', '  expect status equals 201', '  capture body.id as basket', '  log "{basket}"', '',
    'test "two"', '  let who = "Ada"', '  # one line is enough', '  api POST /baskets/{who} body { name: {who}, lines: 2, note: "for {who}" }', '  expect status equals 201', '  capture body.id as id', ''].join('\n'));
});

test('sharing steps and putting them back is the test it was', () => {
  const src = 'test "one"\n  api POST /baskets body { name: "Sam", lines: 1 }\n  # the shop says so\n  expect status equals 201\n  capture body.id as id\n  api GET /baskets/{id}\n    header "x" is "y"\n\n  # and then\n  expect status equals 200\n';
  const before = all({ 'tests/a.tflw': src, 'tests/b.tflw': 'test "two"\n  api POST /baskets body { name: "Ada", lines: 1 }\n  # the shop says so\n  expect status equals 201\n  capture body.id as id\n' });
  const shared = planShare(before, { path: 'tests/a.tflw', test: 'one', line: 1, from: 0, to: 3, name: 'make a basket', file: 'shared/b.tflw' });
  const back = sound(planPutBack(all(Object.fromEntries(shared.files)), 'shared/b.tflw', 'make a basket'));
  assert.deepEqual(back.refusals, []);
  assert.deepEqual([...back.files].sort(), before.map((e) => [e.path, e.source]));
});

test('names that would clash get another, and a value that is made is made once', () => {
  const plan = sound(planPutBack(all({
    'tests/a.tflw': `${SHARED}\naction other()\n  log "stays"\n\ntest "one"\n  let id = 7\n  let b = make a basket(random uuid, 1)\n  make a basket("a b", {id})\n  log "{id} {b}"\n  other()\n`,
  }), 'tests/a.tflw', 'make a basket'));
  assert.deepEqual(plan.refusals, []);
  const text = plan.files.get('tests/a.tflw')!;
  assert.match(text, /let name = random uuid\n  # one line is enough\n  api POST \/baskets\/\{name\} body \{ name: \{name\}, lines: 1, note: "for \{name\}" \}/);
  assert.match(text, /capture body\.id as b\n/);
  // `a b` cannot stand in an address as it is, and `id` is the test's own.
  assert.match(text, /let name2 = "a b"\n[^]*baskets\/\{name2\} body \{ name: "a b", lines: \{id\}, note: "for a b" \}[^]*capture body\.id as id2\n  log "\{id\} \{b\}"/);
  assert.match(text, /^action other\(\)/);
});

test('what cannot be put back without changing a test is said', () => {
  const on = (body: string, shared = SHARED): string => planPutBack(all({ 'shared/b.tflw': shared, 'tests/a.tflw': `import "../shared/b.tflw"\n\ntest "one"\n${body}` }), 'shared/b.tflw', 'make a basket').refusals.join(' ');
  assert.match(on('  api GET /\n  make a basket("a", 1)\n  expect status equals 200\n'), /line 6 checks an answer that came before these steps/);
  assert.match(on('  within css "x"\n    make a basket("a", 1)\n  expect status equals 200\n'), /line 6 checks an answer/);
  assert.match(on('  log "x"\n', SHARED.replace('action make', 'action fake')), /nothing called `make a basket`/);
  assert.match(on('  make a basket("a", 1)\n', SHARED.replace('  # one line is enough\n', '  sign it()\n')), /`sign it`, which is code of your own/);
});

test('an action takes something else, and every call follows', () => {
  const files = { 'shared/b.tflw': SHARED, 'tests/a.tflw': 'import "../shared/b.tflw"\n\ntest "one"\n  let id = make a basket("Sam", 1)\n  log "{id}"\n' };
  const ask = (takes: Parameters<typeof planTakes>[3], gives: string | null = 'id', over: Partial<typeof files> = {}): UnsharePlan => sound(planTakes(all({ ...files, ...over }), 'shared/b.tflw', 'make a basket', takes, gives));
  const same = [{ was: 'name', name: 'name' }, { was: 'lines', name: 'lines' }];
  assert.equal(ask(same).files.size, 0);
  const plan = ask([{ was: 'lines', name: 'lines' }, { was: null, name: 'shop', value: '"here"' }, { was: 'name', name: 'who' }]);
  assert.deepEqual(plan.refusals, []);
  assert.match(plan.files.get('shared/b.tflw')!, /^action make a basket\(lines, shop, who\)\n  # one line is enough\n  api POST \/baskets\/\{who\} body \{ name: \{who\}, lines: \{lines\}, note: "for \{who\}" \}/);
  assert.match(plan.files.get('tests/a.tflw')!, /let id = make a basket\(1, "here", "Sam"\)/);
  assert.match(ask([same[0]!]).refusals.join(), /Line 3 still uses `lines`/);
  assert.match(ask([...same, { was: null, name: 'x' }]).refusals.join(), /Say what the places that use it send as `x`/);
  assert.match(ask([...same, { was: null, name: 'id', value: '1' }]).refusals.join(), /Two values are called `id`/);
  assert.match(ask(same, null).refusals.join(), /still used, on line 4 of tests\/a\.tflw/);
  const quiet = { 'tests/a.tflw': files['tests/a.tflw'].replace('let id = make', 'make').replace('  log "{id}"\n', '') };
  assert.match(ask(same, null, quiet).files.get('shared/b.tflw')!, /capture body\.id as id\n$/);
  assert.match(ask(same, '{name}').files.get('shared/b.tflw')!, /  give \{name\}\n$/);
  assert.match(ask(same, 'nobody').refusals.join(), /without breaking it/);
});

test('the steps most tests repeat are found, and none where nothing repeats', () => {
  const same = '  api GET /a\n  expect status equals 200\n  capture body.id as id\n';
  const twins = findTwins(all({ 'a.tflw': `test "one"\n  log "x"\n${same}\ntest "two"\n${same}`, 'b.tflw': `test "three"\n${same}` }));
  assert.deepEqual(twins, { path: 'a.tflw', test: 'one', line: 1, from: 1, to: 4, tests: 3 });
  assert.equal(findTwins(all({ 'a.tflw': `test "one"\n${same}` })), null);
});
