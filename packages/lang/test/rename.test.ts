// `tflw refactor rename` (`M282`): every use and nothing else, and a refusal wherever the new name
// would not work.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectSymbols, parseSource, planRename } from '../src/index.js';
import type { SuiteEntry } from '../src/reuse.js';

const entry = (path: string, source: string): SuiteEntry => {
  const { program, diagnostics } = parseSource(source);
  assert.deepEqual(diagnostics, [], `${path} must parse`);
  return { path, source, program };
};

const ORDERS = entry('shared/orders.tflw', `# place order is the one everybody needs
action place order(itemId)
  api POST /orders body { itemId: {itemId} }
  capture body.id as id
  give id

action place two()
  place order(1)
  place order(2)
`);
const GIFTS = entry('tests/gifts.tflw', `import "../shared/orders.tflw"

after
  place order(9)

# place order, said in a comment
test "place order works"
  let id = place order(3)
  log "place order {id}"

with each from "rows.csv"
test "{name} can order"
  place order(4)
`);
const OTHER = entry('tests/other.tflw', `action place order(x)
  log "{x}"

test "its own"
  place order(5)
`);
const PAGE = entry('tests/page.tflw', `element savedLine = css "#saved"

test "line"
  open "/"
  expect savedLine is visible
  within savedLine
    click button "Remove"
`);
const ALL = [ORDERS, GIFTS, OTHER, PAGE];

test('a shared step gets its new name where it is declared and wherever it is called, and no other text changes', () => {
  const r = planRename(ALL, 'place order', 'make an order', 'shared/orders.tflw');
  assert.ok(r.ok, JSON.stringify(r));
  const { plan } = r;
  assert.equal(plan.kind, 'action');
  assert.deepEqual([...plan.files.keys()].sort(), ['shared/orders.tflw', 'tests/gifts.tflw']);
  assert.equal(plan.files.get('shared/orders.tflw'), ORDERS.source.replace('action place order', 'action make an order').replace('  place order(1)', '  make an order(1)').replace('  place order(2)', '  make an order(2)'));
  assert.equal(plan.files.get('tests/gifts.tflw'), GIFTS.source.replace('place order(9)', 'make an order(9)').replace('place order(3)', 'make an order(3)').replace('place order(4)', 'make an order(4)'));
  assert.deepEqual(plan.uses, [
    { path: 'shared/orders.tflw', line: 8 }, { path: 'shared/orders.tflw', line: 9 },
    { path: 'tests/gifts.tflw', line: 4 }, { path: 'tests/gifts.tflw', line: 8 }, { path: 'tests/gifts.tflw', line: 13 },
  ]);
});

test('two files that declare the same name are two names', () => {
  assert.deepEqual(planRename(ALL, 'place order', 'x order'), { ok: false, reason: 'several', declaredIn: ['shared/orders.tflw', 'tests/other.tflw'] });
  const r = planRename(ALL, 'place order', 'x order', 'tests/other.tflw');
  assert.ok(r.ok);
  assert.deepEqual([...r.plan.files.keys()], ['tests/other.tflw']);
});

test('a name for a page part is renamed wherever a locator can stand', () => {
  const r = planRename(ALL, 'savedLine', 'keptLine');
  assert.ok(r.ok);
  assert.equal(r.plan.kind, 'element');
  assert.equal(r.plan.files.get('tests/page.tflw'), PAGE.source.replaceAll('savedLine', 'keptLine'));
});

test('a new name that cannot be written or called is refused', () => {
  for (const to of ['', ' x', 'order 2', 'open order', 'a  b', 'place-order', 'x(', '"x"', 'a\nb']) {
    assert.deepEqual(planRename(ALL, 'place two', to), { ok: false, reason: 'not-a-name' }, JSON.stringify(to));
  }
  assert.deepEqual(planRename(ALL, 'savedLine', 'saved line'), { ok: false, reason: 'not-a-name' });
  assert.deepEqual(planRename(ALL, 'place two', 'place two'), { ok: false, reason: 'same' });
});

test('a new name that is taken is refused, also when only a file that uses it has the other one', () => {
  assert.deepEqual(planRename(ALL, 'place two', 'place order'), { ok: false, reason: 'taken', file: 'shared/orders.tflw' });
  const user = entry('tests/user.tflw', `import "../shared/orders.tflw"\n\naction buy()\n  log "x"\n\ntest "t"\n  place two()\n  buy()\n`);
  assert.deepEqual(planRename([ORDERS, user], 'place two', 'buy'), { ok: false, reason: 'taken', file: 'tests/user.tflw' });
  // CONTROL: a file that has nothing to do with it does not stand in the way.
  const stranger = entry('tests/stranger.tflw', `action buy()\n  log "x"\n`);
  assert.ok(planRename([ORDERS, stranger], 'place two', 'buy').ok);
});

test('an unknown name lists the ones there are', () => {
  assert.deepEqual(planRename(ALL, 'plcae order', 'x'), { ok: false, reason: 'unknown', near: ['place order', 'place two', 'savedLine'] });
});

test('the editor sees a call in a test whose table is a file, so its rename does not miss it', () => {
  const calls = collectSymbols(GIFTS.program, GIFTS.source).refs.filter((r) => r.kind === 'action' && r.name === 'place order');
  assert.ok(calls.some((r) => r.span.start.line === 13 && GIFTS.source.slice(r.span.start.offset, r.span.end.offset) === 'place order'));
});
