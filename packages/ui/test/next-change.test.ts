// Changing a test from the new page, with no browser: every edit answers text that tflw reads, and
// touches only the lines it is about. What it looks like is `cli/test/ui-next-change.test.ts`.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseSource } from '@tflw/lang';
import type { StepResult } from '../src/contract.js';
import { tflwFiles } from '../../../scripts/tflw-corpus.mjs';
import * as edit from '../src/next/edit.js';
import { Drafts } from '../src/next/drafts.ts';
import { changed, formOf, partsOf, pathsIn, sourceOf } from '../src/next/forms.js';
import { mistakesIn, repaired } from '../src/next/mistakes.js';
import { EVERY, offersFor, STARTS } from '../src/next/offers.js';
import { laidOver, writtenCards } from '../src/next/written.js';

const SHOP = `# The shop.

@smoke @orders
test "an order is packed" as shopper retry 2
  api POST /orders body { itemId: 3, qty: 2 }
  expect status equals 201
  capture body.id as orderId

  # Packing takes a while.
  # So it asks again.
  wait until api GET /orders/{orderId}
    expect status equals 200
    expect body.status equals "packed"
  api POST /orders/{orderId}/note body {
    text: "ring twice",
    by: "me"
  }
  expect status equals 200

test "the last one"
  within css "#cart"
    click button "Empty"
    expect text "Nothing here" is visible
  open "/"
`;
const reads = (text: string): string[] => parseSource(text).diagnostics.filter((d) => d.severity === 'error').map((d) => `${d.span.start.line}: ${d.message}`);
const first = (text: string, n = 0): edit.Decl => edit.declsOf(text)[n]!;
const at = (d: edit.Decl, start: string): number => d.body.findIndex((s) => s.source.startsWith(start));
/** The lines one text has and the other has not. */
const lineDiff = (a: string, b: string): string[] => [...a.split('\n').filter((l) => !b.split('\n').includes(l)).map((l) => `-${l}`), ...b.split('\n').filter((l) => !a.split('\n').includes(l)).map((l) => `+${l}`)];

test('a file is read as its tests and their steps, with notes, bodies over several lines and steps under steps', () => {
  const [d, last] = edit.declsOf(SHOP);
  assert.deepEqual([d!.name, d!.from, d!.head, d!.to], ['an order is packed', 3, 4, 18]);
  assert.deepEqual(d!.body.map((s) => [s.line, s.end, s.to, s.parent]), [[5, 5, 5, -1], [6, 6, 6, -1], [7, 7, 7, -1], [11, 11, 13, -1], [12, 12, 12, 3], [13, 13, 13, 3], [14, 17, 17, -1], [18, 18, 18, -1]]);
  assert.equal(d!.body[3]!.note, 'Packing takes a while. So it asks again.');
  assert.equal(d!.body[3]!.from, 9);
  assert.equal(d!.body[6]!.source, 'api POST /orders/{orderId}/note body {\n  text: "ring twice",\n  by: "me"\n}');
  assert.deepEqual(last!.body.map((s) => s.parent), [-1, 0, 0, -1]);
});

test('the line reader agrees with tflw’s own about every test this repository ships', () => {
  const root = join(import.meta.dirname, '..', '..', '..');
  const files = tflwFiles([root]);
  assert.ok(files.length > 20, `only ${files.length} files were found`);
  let compared = 0;
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    const { program, diagnostics } = parseSource(text);
    if (diagnostics.some((d) => d.severity === 'error')) continue;
    const mine = edit.declsOf(text).filter((d) => d.kind === 'test');
    assert.deepEqual(mine.map((d) => d.name), program.tests.map((t) => t.name.value), f);
    program.tests.forEach((t, i) => {
      if (t.workload !== null) return;
      assert.deepEqual(mine[i]!.body.filter((s) => s.parent === -1).map((s) => s.line), t.body.map((s) => s.span.start.line), `${f}: ${t.name.value}`);
      compared += 1;
    });
  }
  assert.ok(compared > 40, `only ${compared} tests were compared`);
});

test('changing, adding, removing and copying a step touch only its lines', () => {
  const d = first(SHOP);
  const swapped = edit.replace(SHOP, d.body[1]!, 'expect status equals 202');
  assert.deepEqual(lineDiff(SHOP, swapped), ['-  expect status equals 201', '+  expect status equals 202']);
  const added = edit.insert(SHOP, d, 2, 'wait until api GET /x\n  expect status equals 200');
  assert.equal(added.line, 8);
  assert.deepEqual(added.text.split('\n').slice(6, 10), ['  capture body.id as orderId', '  wait until api GET /x', '    expect status equals 200', '']);
  const shorter = edit.remove(SHOP, d, at(d, 'wait until'));
  assert.equal(shorter, SHOP.replace(/ {2}# Packing[\s\S]*?"packed"\n/, '').replace('orderId\n\n  api', 'orderId\n\n  api'));
  const whole = edit.remove(SHOP, d, 0);
  assert.ok(!whole.includes('itemId') && !whole.includes('201') && !whole.includes('capture'), 'a step takes its checks with it');
  assert.ok(edit.duplicate(SHOP, d, 1).text.includes('equals 201\n  expect status equals 201\n  capture'));
  for (const t of [swapped, added.text, shorter, edit.duplicate(SHOP, d, 6).text]) assert.deepEqual(reads(t), []);
});

test('the first step, and a step inside another, can be added to and taken away', () => {
  assert.equal(edit.insert('test "x"\n', first('test "x"\n'), -1, 'open "/"').text, 'test "x"\n  open "/"\n');
  const cart = first(SHOP, 1);
  const { text, line } = edit.insert(SHOP, cart, 1, 'click button "Yes"');
  assert.equal(text.split('\n')[line - 1], '    click button "Yes"');
  assert.deepEqual(reads(edit.remove(SHOP, cart, 2)), []);
  assert.match(reads(edit.remove(SHOP, cart, 1))[0]!, /has no steps/, 'an empty block is a mistake the page shows, and not one it hides');
});

test('a step moves with its checks and its note, a check only among its step’s, and blank lines stay', () => {
  const d = first(SHOP);
  const wait = at(d, 'wait until');
  assert.equal(edit.neighbour(d.body, 0, -1), null);
  assert.equal(edit.neighbour(d.body, 1, -1), null, 'a check does not leave its step');
  assert.equal(edit.neighbour(d.body, 2, -1), 1);
  assert.equal(edit.neighbour(d.body, wait, -1), 0);
  const up = edit.move(SHOP, d, wait, 0);
  assert.equal(up.text.split('\n')[up.line - 1], '  wait until api GET /orders/{orderId}');
  const now = first(up.text);
  assert.deepEqual(now.body.map((s) => s.source.split(' ')[0]), ['wait', 'expect', 'expect', 'api', 'expect', 'capture', 'api', 'expect']);
  assert.equal(now.body[0]!.note, 'Packing takes a while. So it asks again.');
  assert.equal(edit.move(up.text, now, 0, 3).text, SHOP, 'and back again is the same file');
  const down = edit.move(SHOP, d, 0, wait);
  assert.equal(down.text, up.text, 'down past the next is the next one up');
  assert.deepEqual(reads(up.text), []);
});

test('a note, a name, tags, a sign-in and a retry are written and read back', () => {
  const d = first(SHOP);
  assert.deepEqual(edit.headOf(SHOP, d), { name: 'an order is packed', tags: ['@smoke', '@orders'], sessions: ['shopper'], retry: 2 });
  const same = edit.setHead(SHOP, d, edit.headOf(SHOP, d));
  assert.equal(same, SHOP);
  const to = { name: 'she said "hi"', tags: ['@a'], sessions: ['one', 'two'], retry: 0 };
  const text = edit.setHead(SHOP, d, to);
  assert.deepEqual(edit.headOf(text, first(text)), to);
  assert.deepEqual(reads(text), []);
  const bare = edit.setHead(text, first(text), { tags: [], sessions: [], retry: 3 });
  assert.equal(bare.split('\n')[2], 'test "she said \\"hi\\"" retry 3');
  assert.equal(edit.setNote(SHOP, d.body[3]!, 'One line.').split('\n')[8], '  # One line.');
  assert.ok(!edit.setNote(SHOP, d.body[3]!, '').includes('Packing'));
});

const PRICES = `@catalogue
with each
  | id | name              | price |
  | 1  | "Filter | coffee" | 1400  |
  | 2  | "Decaf"           | 900   |
test "{name} costs {price}"
  api GET /items/{id}
  expect body.name equals {name}
  expect body.price equals {price}
`;

test('a table is read, changed and written in line, and a value’s name is changed where it is used', () => {
  const d = first(PRICES);
  const t = edit.tableOf(PRICES, d)!;
  assert.deepEqual([t.columns, t.rows[0]], [['id', 'name', 'price'], ['1', '"Filter | coffee"', '1400']]);
  assert.equal(edit.setTable(PRICES, d, t), PRICES);
  const more = edit.setTable(PRICES, d, { ...t, rows: [...t.rows, ['3', edit.toCell('Espresso blend, 1 kg'), edit.toCell('20')]], together: true });
  assert.deepEqual(reads(more), []);
  assert.match(more, /with each concurrently\n/);
  const named = edit.renameColumn(PRICES, d, t, 2, 'pence');
  assert.match(named, /test "\{name\} costs \{pence\}"[\s\S]*equals \{pence\}/);
  assert.deepEqual(reads(named), []);
  assert.deepEqual(mistakesIn(named), []);
  assert.equal(edit.usesColumn(PRICES, d, 'id'), true);
  assert.equal(edit.filled('test "{name} costs {price}"', t, 1), 'test "Decaf costs 900"');
  const back = edit.untable(PRICES, d, t, 1);
  assert.equal(back, '@catalogue\ntest "Decaf costs 900"\n  api GET /items/2\n  expect body.name equals "Decaf"\n  expect body.price equals 900\n');
  assert.deepEqual(reads(back), []);
});

test('what is typed in a cell comes back as it was typed', () => {
  for (const [typed, cell] of [['900', '900'], ['Decaf', '"Decaf"'], ['true', 'true'], ['"900"', '"900"'], ['say "hi"', '"say \\"hi\\""'], ['a | b', '"a | b"'], ['', '""']] as const) {
    assert.equal(edit.toCell(typed), cell);
    assert.equal(edit.fromCell(cell), typed);
  }
});

test('a plain test becomes one with a table', () => {
  const text = 'test "an item has a price"\n  api GET /items/3 \n  expect status equals 200\n  expect body.name contains "Dec"\n  expect body.price equals 900\n';
  const d = first(text);
  const found = edit.literalsOf(d);
  assert.deepEqual(found.map((l) => [l.name, l.value]), [['id', '3'], ['name', '"Dec"'], ['price', '900']]);
  const made = edit.makeTable(text, d, [found[0]!, found[2]!]);
  assert.deepEqual(reads(made), []);
  assert.deepEqual(mistakesIn(made), []);
  assert.match(made, /^with each\n  \| id \| price \|\n  \| 3  \| 900   \|\n  \| 3  \| 900   \|\ntest "an item has a price \(\{id\}\)"\n  api GET \/items\/\{id\} /);
});

test('every step the add list offers, and every new test, is one tflw reads', () => {
  for (const g of EVERY) for (const o of g.offers) assert.deepEqual(reads(`test "x"\n${o.source.split('\n').map((l) => `  ${l}`).join('\n')}\n`).filter((m) => !/workload|threshold/.test(m)), [], o.source);
  for (const [kind, s] of Object.entries(STARTS)) {
    const text = edit.append(SHOP, `new ${kind}`, s.body(s.first));
    assert.deepEqual(reads(text), [], kind);
    assert.deepEqual(mistakesIn(text, {}).filter((m) => m.line > SHOP.split('\n').length), [], kind);
  }
  assert.equal(edit.append('', 'first', ['open "/"']), 'test "first"\n  open "/"\n');
  assert.ok(offersFor('load', []).some((g) => g.title === 'How many people'));
  assert.ok(!offersFor('load', [{ source: 'hold 2 users for 1s' }]).some((g) => g.title === 'How many people'), 'a load test says it once');
});

test('a line gets boxes only when they write the very same line', () => {
  const boxed = ['api GET /items', 'api shop POST /orders body { itemId: 3, "odd name": "x, y" }', 'wait until api GET /orders/{id}', 'expect status equals 200', 'expect status not equals 500', 'expect body.items[0].name equals "Decaf"', 'expect body equals {whole}', 'expect header "content-type" contains "json"', 'expect duration is less than 300ms', 'expect body.items has count at least 2', 'expect body.name is not empty', 'capture body.id as orderId', 'open "/cart"', 'click button "Add"', 'fill field "Name" with "Sam"', 'fill field "Code" with "123"', 'select "Blue" from field "Colour"', 'expect text "Saved" is visible', 'wait until button "Pay" is enabled', 'expect list "Cart" has count 2', 'threshold p95 duration is less than 250ms', 'hold 10 rps for 5s'];
  for (const source of boxed) {
    const f = formOf(source);
    assert.notEqual(f.shape, 'line', source);
    assert.equal(sourceOf(f), source);
    assert.ok(partsOf(f).length > 0);
  }
  for (const source of ['api POST /x body { a: { b: 1 } }', 'api POST /x body {\n  a: 1\n}', 'within css "#x"', 'expect response has no serious security violations', 'let x = random uuid', 'drag text "a" to text "b"']) assert.deepEqual([formOf(source).shape, sourceOf(formOf(source))], ['line', source]);
});

test('what a reader types in a box is written the way tflw reads it', () => {
  const into = (source: string, ...to: readonly (readonly [string, string])[]): string => sourceOf(to.reduce((f, [k, v]) => changed(f, k, v), formOf(source)));
  const wrote = [
    [into('expect status equals 200', ['subject', 'body'], ['name', 'name'], ['value', 'Decaf']), 'expect body.name equals "Decaf"'],
    [into('expect status equals 200', ['subject', 'duration']), 'expect duration is less than 500ms'],
    [into('expect status equals 200', ['subject', 'header'], ['matcher', 'contains'], ['value', 'json']), 'expect header "content-type" contains "json"'],
    [into('expect body.id equals 1', ['matcher', 'is not empty']), 'expect body.id is not empty'],
    [into('expect body.id equals 1', ['value', '{orderId}']), 'expect body.id equals {orderId}'],
    [into('click button "Add"', ['act', 'fill'], ['place', 'field'], ['value', '42']), 'fill field "Add" with "42"'],
    [into('click button "Add"', ['name', 'say "yes"']), 'click button "say \\"yes\\""'],
    [into('capture body.id as id', ['as', 'my id']), 'capture body.id as my_id'],
    [into('api GET /', ['path', '/a b']), 'api GET /a%20b'],
  ] as const;
  for (const [got, want] of wrote) {
    assert.equal(got, want);
    assert.deepEqual(reads(`test "x"\n  ${got}\n`), [], got);
  }
  assert.equal(sourceOf({ ...formOf('api POST /x'), pairs: [['name', 'Sam'], ['', 'lost'], ['n', '3']] }), 'api POST /x body { name: "Sam", n: 3 }');
  assert.deepEqual(pathsIn('{"id":5,"items":[{"n":"a"}]}'), [{ path: 'id', value: 5 }, { path: 'items[0].n', value: 'a' }]);
});

test('a mistake is told in tflw’s words, once for each test, with the word it would write', () => {
  const text = 'test "a"\n  api GET /\n  expect status equal 200\n    expect body.x equals 1\n\ntest "b"\n  lgo "x"\n';
  const found = mistakesIn(text);
  assert.deepEqual(found.map((m) => [m.line, m.message, m.fix, m.unreadable]), [[3, 'Unknown matcher `equal`', 'equals', true], [7, 'Unknown step `lgo`', 'log', true]]);
  assert.equal(repaired(text, found[0]!).split('\n')[2], '  expect status equals 200');
  const asks = mistakesIn('test "a"\n  api GET /{nope}\n  expect status equals 200\n');
  assert.deepEqual(asks.map((m) => [m.line, m.unreadable]), [[2, false]]);
});

const ran = (source: string, line: number, over: Partial<StepResult> = {}): StepResult => ({ kind: 'api', source, line, ok: true, durationMs: 1, ...over }) as StepResult;

test('a changed test keeps what its untouched lines did, moved or not', () => {
  const steps = [ran('api POST /orders', 2), ran('expect status equals 201', 3), ran('api GET /x', 4), ran('expect status equals 200', 5)].map((step, at) => ({ step, at }));
  const body = first('test "a"\n  api GET /x\n  expect status equals 200\n  api POST /orders\n  expect status equals 202\n  log "new"\n').body;
  assert.deepEqual(laidOver(body, steps).map((o) => [o.at, o.fresh]), [[2, false], [3, false], [0, false], [-1, true], [-1, true]]);
});

test('the cards of a written test: its own lines can be changed, and what ran around them is shown', () => {
  const text = 'before each\n  api POST /reset\n\ntest "a" as shopper\n  # why\n  signUp("x")\n  expect status equals 200\n  wait until api GET /x\n    expect status equals 200\n  within css "#a"\n    click button "b"\n  log "end"\n';
  const d = edit.declsOf(text).find((x) => x.name === 'a')!;
  const steps = [ran('api POST /login', 9, { file: 'tflw.config' }), ran('api POST /reset', 2), ran('api POST /users', 3, { file: 'shared.tflw' }), ran('signUp("x")', 6), ran('expect status equals 200', 7), ran('wait until api GET /x', 8), ran('click button "b"', 11), ran('within css "#a"', 10)];
  const cards = writtenCards(text, d, steps, 'a.tflw');
  assert.deepEqual(cards.map((c) => [c.acts.map((l) => `${l.source.split(' ')[0]} ${l.st} ${l.at}`).join(), c.checks.length, c.subs.length, c.inside.length, c.under]), [
    ['', 0, 0, 1, false], ['signUp("x") 0 3', 1, 0, 1, false], ['wait 2 5', 0, 1, 0, false], ['within 4 7', 0, 0, 0, false], ['click 5 6', 0, 0, 0, true], ['log 6 -1', 0, 0, 0, false],
  ]);
  assert.equal(cards[1]!.acts[0]!.note, 'why');
  // What runs before every test has a page of its own; here it is drawn when it failed.
  const broken = writtenCards(text, d, [steps[0]!, { ...steps[1]!, ok: false }], 'a.tflw');
  assert.ok(broken.some((c) => c.acts.some((l) => l.source === 'api POST /reset')));
  assert.equal(cards.at(-1)!.acts[0]!.fresh, true);
});

test('a shared step of the same file is shown inside its call, which is found although its secrets are hidden', () => {
  const text = 'action signIn(email)\n  api POST /login\n  expect status equals 200\n\ntest "a"\n  let ok = signIn("sam@example.com")\n  expect status equals 200\n';
  const steps = [ran('api POST /login', 2), ran('expect status equals 200', 3), ran('let ok = signIn("•••(SHOP_EMAIL)")', 6), ran('expect status equals 200', 7)];
  const cards = writtenCards(text, edit.declsOf(text).find((d) => d.name === 'a')!, steps, 'a.tflw');
  assert.deepEqual(cards.map((c) => [c.acts.map((l) => [l.at, l.fresh]), c.checks.map((l) => l.at), c.inside.length]), [[[[2, false]], [3], 2]]);
});

test('changes dropped while they are being written stay dropped, when the file turns out to have changed', async () => {
  const real = globalThis.fetch;
  const view = (text: string): Response => new Response(JSON.stringify({ path: 'a.tflw', text, etag: text }));
  let answer: (r: Response) => void = () => undefined;
  let now = 'one';
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => (init?.method === 'PUT' ? new Promise<Response>((done) => (answer = done)) : view(now))) as typeof fetch;
  try {
    const d = new Drafts();
    await d.read('a.tflw');
    d.change('a.tflw', 'mine');
    const saving = d.save(['a.tflw']);
    now = 'theirs';
    d.drop('a.tflw');
    answer(new Response(JSON.stringify({ error: 'the file changed on disk since it was read' }), { status: 409 }));
    assert.equal((await saving).ok, false);
    assert.equal(d.state().drafts.size, 0);
    assert.equal(d.text('a.tflw'), 'theirs');
  } finally {
    globalThis.fetch = real;
  }
});
