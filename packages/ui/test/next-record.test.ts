// Reading what a browser window says, with no browser: the lines it writes, the things pressed in it,
// why it would not open, and where the recorded steps are while the text around them changes.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseConfigSource, parseSource } from '@tflw/lang';
import { declsOf, insert, tableOf, type Decl } from '../src/next/edit.js';
import { byPlace, cannotOpen, carry, Lines, missingIn, needing, pageAt, placeIn, placeOf, recordedIn, secretIn, secretsOf, swapPlace, without, withSecret, type Marks } from '../src/next/recorded.js';

const TEXT = `test "a"
  open "/"
  click text "one"
  click text "two"
  expect text "three" is visible
`;
const decl = (text: string, i = 0): Decl => declsOf(text)[i]!;
const marked = (m: Marks): string[] => m.lines.map((l) => m.text.split('\n')[l - 1]!.trim());

test('the marks stay with their steps when something is added, changed or taken out around them', () => {
  const m: Marks = { text: TEXT, lines: [3, 4], under: 4 };
  const both = ['click text "one"', 'click text "two"'];
  assert.deepEqual(marked(carry(m, TEXT)), both);
  assert.deepEqual(marked(carry(m, `# A note.\n\n${TEXT}`)), both);
  assert.deepEqual(marked(carry(m, `${TEXT}\ntest "b"\n  open "/"\n`)), both);
  assert.deepEqual(marked(carry(m, TEXT.replace('"one"', '"ONE"'))), ['click text "ONE"', 'click text "two"']);
  const less = carry(m, TEXT.replace('  click text "two"\n', ''));
  assert.deepEqual(marked(less), ['click text "one"']);
  assert.equal(placeOf(less, decl(less.text)), 1, 'the next one goes where the last one was');
  assert.deepEqual(carry(m, TEXT.replace(/ {2}click.*\n/g, '')).lines, []);
});

test('the top of a test is a place too', () => {
  const m: Marks = { text: TEXT, lines: [], under: 0 };
  assert.equal(placeOf(m, decl(TEXT)), -1);
  assert.equal(insert(TEXT, decl(TEXT), -1, 'click text "zero"').line, 2);
});

test('taking recorded steps out leaves the check below them, which was not recorded', () => {
  const m: Marks = { text: TEXT, lines: [3, 4], under: 4 };
  assert.equal(without(TEXT, recordedIn(m, decl(TEXT))), 'test "a"\n  open "/"\n  expect text "three" is visible\n');
});

test('lines become steps: one each, or several when one holds the others', () => {
  const steps: string[] = [];
  const missed: string[] = [];
  const lines = new Lines((s) => steps.push(s), (s) => missed.push(s));
  for (const l of ['open "/"', 'within list "Bags"', '  click text "Decaf"', 'switch to new tab', '  within list "Bags"', '    click text "Help"', 'not a step', 'close tab', 'clock button']) lines.take(l);
  lines.end();
  assert.deepEqual(steps, ['open "/"', 'within list "Bags"\n  click text "Decaf"', 'switch to new tab\n  within list "Bags"\n    click text "Help"', 'close tab']);
  assert.deepEqual(missed, ['not a step', 'clock button']);
});

test('what is pressed while picking, and what the command says beside it', () => {
  assert.deepEqual(placeIn('button "Sign in"'), { kind: 'button', name: 'Sign in' });
  assert.deepEqual(placeIn('text "a \\"b\\""'), { kind: 'text', name: 'a \\"b\\"' });
  for (const other of ['opening http://localhost/ — press Ctrl+C to stop.', 'ready — click any element', 'button "a" "b"', '']) assert.equal(placeIn(other), null);
  const quoted = swapPlace('fill css "input[name=\\"q\\"]" with "button \\"x\\""', { kind: 'field', name: 'Search $& "now"'.replace(/"/g, '\\"') });
  assert.equal(quoted, 'fill field "Search $& \\"now\\"" with "button \\"x\\""');
  assert.deepEqual(parseSource(`test "x"\n  ${quoted}\n`).diagnostics, []);
});

test('a step goes by its place when nothing on the page was given a name for it', () => {
  for (const css of ['html > body > div:nth-of-type(2)', 'input[name=\\"q\\"]', '.card']) assert.equal(byPlace({ kind: 'css', name: css }), true, css);
  for (const css of ['#buy', '[data-testid=\\"buy\\"]', '[data-test=\\"buy\\"]']) assert.equal(byPlace({ kind: 'css', name: css }), false, css);
  assert.equal(byPlace({ kind: 'button', name: 'Buy' }), false);
});

test('a secret is known by its name, and a new name goes where tflw reads it', () => {
  assert.equal(secretIn('fill field "Password" with env(SHOP_PW)'), 'SHOP_PW');
  assert.equal(secretIn('fill field "Password" with "env(SHOP_PW)"'), null);
  assert.equal(withSecret('fill field "Password" with env(A)', 'B'), 'fill field "Password" with env(B)');
  for (const config of [
    'env local default\n  web "http://localhost:3000"\n',
    '# Ours.\nenv local default\n  web "http://localhost:3000"\n',
    'require env A, B   # both of them\n\nenv local default\n  web "http://localhost:3000"\n',
    'env local default\n  web "http://localhost:3000"\n  require env ONLY_HERE\n',
  ]) {
    const to = needing(config, ['NEW', 'NEW_TOO']);
    assert.deepEqual(parseConfigSource(to).diagnostics, [], to);
    assert.deepEqual([...secretsOf(to)].sort(), [...secretsOf(config), 'NEW', 'NEW_TOO'].sort(), to);
    assert.equal(needing(to, ['NEW']), to, 'once');
  }
});

test('a window opens at the page its step is on', () => {
  const text = `with each
  | id |
  | 7  |
test "b"
  click text "before"
  open "/bags/{id}"
  click text "one"
  open "/cart"
  click text "two"
`;
  const d = decl(text);
  const t = tableOf(text, d);
  assert.deepEqual([0, 2, 4, 5].map((i) => pageAt(d, i, t, 0)), [{ path: '/bags/7', above: false }, { path: '/bags/7', above: true }, { path: '/cart', above: true }, { path: '/cart', above: true }]);
  assert.deepEqual(pageAt(decl('test "c"\n  click text "x"\n'), 1, null, 0), { path: '/', above: false });
});

test('why a window would not open, in the command’s own words', () => {
  assert.deepEqual(cannotOpen("recording http://x/\nerror: browserType.launch: Executable doesn't exist at /x/chrome\n╔═══╗"), { why: 'browser' });
  assert.deepEqual(cannotOpen('error: page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:9/'), { why: 'down' });
  assert.deepEqual(cannotOpen("error: `playwright` isn't installed in this project"), { why: 'playwright' });
  assert.deepEqual(cannotOpen('the recording could not be started — check that this env declares a `web` base'), { why: 'address' });
  assert.deepEqual(cannotOpen('recording http://x/\nerror: something else\nat line 2'), { why: 'other', said: 'something else' });
  assert.equal(cannotOpen('recording http://x/ — press Ctrl+C to stop.\n'), null);
});

test('a thing that is not on the page, and the nearest that one thing only is called', () => {
  const near = (...l: string[]): string => `no element found for \`button "Pay"\` within 5000ms\n  nearest matches on the page:\n${l.map((x) => `    - ${x}`).join('\n')}`;
  assert.deepEqual(missingIn(near('button "Save" — 2 elements render this same locator, so pasting it as-is is ambiguous; add `within <container>`', 'button "Pay now"')), { kind: 'button', name: 'Pay', closest: { kind: 'button', name: 'Pay now' } });
  assert.deepEqual(missingIn('no element found for `css "#x"`'), { kind: 'css', name: '#x', closest: null });
  assert.equal(missingIn('expected 1, got 2'), null);
  assert.equal(missingIn(undefined), null);
});
