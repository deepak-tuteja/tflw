// Sharing steps somebody picked (`M282`): what comes out checks, and what cannot be done is said.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkUnknownVariables, format, parseSource, planShare, type SharePlan, type ShareRequest } from '../src/index.js';
import { checkElements } from '../src/checker.js';
import type { SuiteEntry } from '../src/reuse.js';

const entry = (path: string, source: string): SuiteEntry => {
  const { program, diagnostics } = parseSource(source);
  assert.deepEqual(diagnostics, [], `${path} must parse`);
  return { path, source, program };
};
const ask = (entries: readonly SuiteEntry[], over: Partial<ShareRequest> = {}): SharePlan => {
  const at = entries.find((e) => e.path === 'tests/a.tflw')!.program.tests[0]!.name.span.start.line;
  const plan = planShare(entries, { path: 'tests/a.tflw', line: at, test: 'one', from: 0, to: 3, name: 'make a basket', file: 'shared/baskets.tflw', ...over });
  for (const [path, text] of plan.files) {
    const p = parseSource(text);
    assert.deepEqual(p.diagnostics, [], `${path} must parse:\n${text}`);
    assert.deepEqual(checkUnknownVariables(p.program), [], text);
    const f = format(text);
    assert.equal(f.ok && f.formatted, text, `${path} is formatted`);
  }
  return plan;
};

const T = (name: string, who: string, rest = ''): string => `test "${name}"\n  api POST /baskets body { name: "${who}", lines: 1 }\n  # the shop says so\n  expect status equals 201\n  capture body.id as id\n${rest}`;
const TWO = [entry('tests/a.tflw', `# about baskets\n\n${T('one', 'Sam', '  api GET /baskets/{id}\n  expect status equals 200\n')}`), entry('tests/b.tflw', T('two', 'Ada'))];

test('picked steps become shared steps, and every test that does the same uses them', () => {
  const plan = ask(TWO);
  assert.equal(plan.cannot, null);
  assert.deepEqual(plan.refusals, []);
  assert.deepEqual(plan.others.map((o) => [o.path, o.test, o.on]), [['tests/b.tflw', 'two', true]]);
  assert.deepEqual(plan.values, [
    { at: 0, name: 'name', on: true, written: ['"Sam"', '"Ada"'] },
    { at: 1, name: 'lines', on: false, written: ['1'] },
  ]);
  assert.equal(plan.files.get('shared/baskets.tflw'), 'action make a basket(name)\n  api POST /baskets body { name: {name}, lines: 1 }\n  # the shop says so\n  expect status equals 201\n  capture body.id as id\n  give id\n');
  assert.equal(plan.files.get('tests/a.tflw'), '# about baskets\n\nimport "../shared/baskets.tflw"\n\ntest "one"\n  let id = make a basket("Sam")\n  api GET /baskets/{id}\n  expect status equals 200\n');
  assert.equal(plan.files.get('tests/b.tflw'), 'import "../shared/baskets.tflw"\n\ntest "two"\n  make a basket("Ada")\n');
});

test('the reader decides who takes part, what changes and what it is called', () => {
  const alone = ask(TWO, { others: [], values: [{ at: 0, name: 'name', on: false }, { at: 1, name: 'howMany', on: true }] });
  assert.deepEqual([...alone.files.keys()].sort(), ['shared/baskets.tflw', 'tests/a.tflw']);
  assert.match(alone.source, /^action make a basket\(howMany\)\n  api POST \/baskets body \{ name: "Sam", lines: \{howMany\} \}/);
  const must = ask(TWO, { values: [{ at: 0, name: 'name', on: false }] });
  assert.match(must.refusals.join(), /name is not the same in every test/);
  assert.equal(must.files.size, 0);
  assert.match(ask(TWO, { values: [{ at: 0, name: 'x', on: true }, { at: 1, name: 'x', on: true }] }).refusals.join(), /Two values have the same name/);
  assert.match(ask(TWO, { values: [{ at: 0, name: 'id', on: true }] }).refusals.join(), /Two values have the same name/);
  assert.match(ask(TWO, { values: [{ at: 0, name: 'a b', on: true }] }).refusals.join(), /cannot name a value/);
  assert.match(ask(TWO, { name: '' }).refusals.join(), /Say what these steps do/);
  assert.match(ask(TWO, { name: 'open it' }).refusals.join(), /cannot be a name here/);
  assert.match(ask(TWO, { file: '../x.tflw' }).refusals.join(), /inside this project/);
});

test('a value the test made earlier is given to the shared steps', () => {
  const src = 'test "one"\n  let shop = "x"\n  api GET /shops/{shop}\n  expect status equals 200\n  api GET /shops/{shop}/items\n  expect status equals 200\n';
  const plan = ask([entry('tests/a.tflw', src)], { from: 1, to: 5, name: 'look around' });
  assert.match(plan.source, /^action look around\(shop\)\n  api GET \/shops\/\{shop\}/);
  assert.match(plan.files.get('tests/a.tflw')!, /  let shop = "x"\n  look around\(shop\)\n$/);
});

test('steps that cannot be shared say why', () => {
  const src = (body: string): SuiteEntry[] => [entry('tests/a.tflw', `test "one"\n${body}`)];
  const calls = '  api GET /a\n  expect status equals 200\n  api GET /b\n  expect status equals 200\n';
  assert.match(ask(src(calls), { from: 1, to: 3 }).cannot!, /Line 3 checks an answer that came before/);
  assert.match(ask(src(calls), { from: 0, to: 1 }).cannot!, /Line 3 checks the answer these steps got/);
  assert.match(ask(src('  api GET /a\n  capture body.a as a\n  capture body.b as b\n  log "{a} {b}"\n')).cannot!, /Later steps use `a` and `b`/);
  assert.match(ask([entry('tests/a.tflw', 'with each concurrently\n  | n |\n  | 1 |\n  | 2 |\ntest "one"\n  log "{n}"\n  together\n  api GET /a\n')]).cannot!, /Line 7 only works in the test itself/);
  assert.match(ask(src('  open "/"\n  download as file\n    click button "y"\n  expect file exists\n'.replace('  expect file exists\n', '')), { to: 2 }).source, /download as file/);
  assert.match(ask(src('  let a = 1\n  log "{a}"\n'), { to: 1 }).cannot!, /only name values/);
  assert.match(ask(src(calls), { test: 'another' }).cannot!, /has changed/);
});

test('waits, blocks and log lines come along as they are written', () => {
  const body = '  open "/"\n  within css "#x"\n    # the small one\n    click button "y"\n  wait until css "#done" is visible\n  log "done {n}"\n  # not one of them\n  log "after"\n';
  const plan = ask([entry('tests/a.tflw', `test "one"\n  let n = 1\n${body}`), entry('tests/b.tflw', `test "two"\n  let n = 2\n${body}`)], { from: 1, to: 5, name: 'finish' });
  assert.deepEqual(plan.refusals, []);
  assert.equal(plan.others.length, 1);
  assert.equal(plan.files.get('shared/baskets.tflw'), 'action finish(n)\n  open "/"\n  within css "#x"\n    # the small one\n    click button "y"\n  wait until css "#done" is visible\n  log "done {n}"\n');
  assert.match(plan.files.get('tests/b.tflw')!, /  let n = 2\n  finish\(n\)\n  # not one of them\n  log "after"\n$/);
  // The last one picked is a block, and the comment after it is the next step's.
  const upTo = ask([entry('tests/a.tflw', `test "one"\n  let n = 1\n${body.replace('  wait', '\n  # slow\n  wait')}`)], { from: 1, to: 3, name: 'finish' });
  assert.match(upTo.source, /click button "y"\n$/);
  assert.match(upTo.files.get('tests/a.tflw')!, /  finish\(\)\n\n  # slow\n  wait until/);
});

test('shared steps go into a file that has some, bring what they use, and never take a name there is', () => {
  const shared = entry('shared/baskets.tflw', '# what baskets need\n\naction say hello()\n  log "hello"\n');
  const parts = entry('shared/parts.tflw', 'element total = css "#total"\n');
  const a = entry('tests/a.tflw', 'import "../shared/parts.tflw"\n\ntest "one"\n  open "/"\n  expect total is visible\n  click button "Pay"\n  log "done"\n');
  const plan = ask([shared, parts, a], { name: 'pay' });
  assert.deepEqual(plan.refusals, []);
  assert.equal(plan.files.get('shared/baskets.tflw'), '# what baskets need\n\nimport "./parts.tflw"\n\naction say hello()\n  log "hello"\n\naction pay()\n  open "/"\n  expect total is visible\n  click button "Pay"\n');
  assert.match(plan.files.get('tests/a.tflw')!, /^import "\.\.\/shared\/parts\.tflw"\nimport "\.\.\/shared\/baskets\.tflw"\n/);
  const home = parseSource(plan.files.get('shared/baskets.tflw')!).program;
  assert.deepEqual(checkElements(home, { importedElements: [{ name: 'total', from: './parts.tflw' }] } as never), []);
  assert.match(ask([shared, parts, a], { name: 'say hello' }).refusals.join(), /already something called `say hello` in shared\/baskets\.tflw/);

  const own = entry('tests/a.tflw', 'action mine()\n  log "x"\n\ntest "one"\n  mine()\n  log "y"\n  log "z"\n');
  assert.match(ask([own]).cannot!, /They use `mine`, which only tests\/a\.tflw has/);
  assert.match(ask([own], { file: 'tests/a.tflw' }).files.get('tests/a.tflw')!, /test "one"\n  make a basket\(\)\n\naction make a basket\(\)\n  mine\(\)/);
});

test('one pressed step begins with the steps another test has too, or with its own checks', () => {
  const range = (step: number, entries = TWO): readonly [number, number] => { const p = ask(entries, { from: step, to: undefined }); return [p.from, p.to]; };
  assert.deepEqual(range(1), [0, 3]);
  assert.deepEqual(range(4), [3, 5]);
  assert.deepEqual(range(3), [3, 5]);
});

test('a file kept in its own way is not tidied on the way', () => {
  const a = entry('tests/a.tflw', 'test   "one"\n    log "x"\n    log "y"\n');
  assert.match(planShare([a], { path: 'tests/a.tflw', line: 1, test: 'one', from: 0, to: 1, name: 'say x', file: 'shared/s.tflw' }).files.get('tests/a.tflw')!, /^import "\.\.\/shared\/s\.tflw"\ntest {3}"one"\n {4}say x\(\)\n {4}log "y"\n$/);
});

test('with no other test to compare with, a few values that are sent change, and many wait for the reader', () => {
  const on = (body: string): readonly string[] => ask([entry('tests/a.tflw', `test "one"\n  api POST /b body { ${body} }\n    header "X-Id" is "7"\n`)], { to: 1 }).values.filter((v) => v.on).map((v) => v.name);
  assert.deepEqual(on('itemId: 1, qty: 2'), ['itemId', 'qty']);
  assert.deepEqual(on('a: 1, b: 2, c: 3, d: 4, e: 5'), []);
});
