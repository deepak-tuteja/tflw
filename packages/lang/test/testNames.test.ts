import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isRunOf, writtenNameOf } from '../src/testNames.js';

test('a table row is a run of the name it was written with', () => {
  assert.ok(isRunOf('invite a {role}', 'invite a admin'));
  assert.ok(isRunOf('invite a {role}', 'invite a {role} — rows'));
  assert.ok(isRunOf('{a} and {b}', 'one and two'));
  assert.ok(isRunOf('two tabs ({side})', 'two tabs (left)'), 'the brackets are text, not a pattern');
  assert.ok(!isRunOf('invite a {role}', 'invited a admin'));
  assert.ok(!isRunOf('invite a guest', 'invite a guests'));
  assert.ok(!isRunOf('costs 1.50', 'costs 1x50'), 'a dot is a dot');
});

test('a name two tests could claim goes to the one written out, then to the longer', () => {
  const names = ['invite a {role}', 'invite a guest', 'invite a {role} twice'];
  assert.equal(writtenNameOf(names, 'invite a guest'), 'invite a guest');
  assert.equal(writtenNameOf(names, 'invite a admin'), 'invite a {role}');
  assert.equal(writtenNameOf(names, 'invite a admin twice'), 'invite a {role} twice');
  assert.equal(writtenNameOf(names, 'gone'), null);
});
