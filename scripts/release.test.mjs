// `M274` `C` — what decides a release and what it prints. The workflow around these runs only on
// GitHub, so the decisions are here where a test reaches them.
import assert from 'node:assert/strict';
import test from 'node:test';
import { judgeCi, releaseNotes, sums, withMacos } from './release.mjs';

const job = (name, conclusion, over = {}) => ({ name, status: conclusion === null ? 'queued' : 'completed', conclusion, steps: conclusion === null ? [] : [{}], ...over });
const LINUX = job('build + typecheck + test (Node 22)', 'success');
const MAC = 'build + typecheck + test (macOS, Node 22)';

test('`D1477`: a red, skipped or unfinished job refuses the release, and so does no run at all', () => {
  assert.deepEqual(judgeCi([LINUX, job(MAC, 'success')]), { problems: [], macos: 'passed' });
  for (const bad of ['failure', 'cancelled', 'skipped', null]) {
    const { problems } = judgeCi([LINUX, job('the .vsix, packaged', bad)]);
    assert.equal(problems.length, 1, `${bad} must refuse`);
    assert.match(problems[0], /the \.vsix, packaged/);
  }
  assert.match(judgeCi([]).problems[0], /no run for this commit/);
  assert.equal(judgeCi([job(MAC, 'success')]).problems.length, 1, 'macOS alone is not CI');
});

test('`D1477`: macOS never blocks, and the three ways it can end are told apart', () => {
  const mac = (...a) => judgeCi([LINUX, job(MAC, ...a)]);
  for (const r of [mac('failure'), mac(null), mac('cancelled', { steps: [] })]) assert.deepEqual(r.problems, []);
  assert.equal(mac('failure').macos, 'failed');
  assert.equal(mac(null).macos, 'never ran', 'waiting for a runner');
  assert.equal(mac('cancelled', { steps: [] }).macos, 'never ran', 'cancelled before a step began');
  assert.equal(mac('cancelled').macos, 'failed', 'cancelled part way is a run that did not finish');
  assert.equal(mac(null, { status: 'in_progress' }).macos, 'still running');
});

test('the notes carry the changelog\'s summary and an exact install line, and only the macOS line changes later', () => {
  const notes = releaseNotes({ version: '0.5.0', summary: 'What is new.' });
  assert.match(notes, /^What is new\./);
  assert.ok(notes.includes('npm install -D https://github.com/deepak-tuteja/tflw/releases/download/v0.5.0/tflw-0.5.0.tgz'));
  const later = withMacos(notes, 'passed');
  assert.deepEqual(later.split('\n').filter((l, i) => l !== notes.split('\n')[i]), ['- macOS: passed']);
  assert.equal(withMacos('the owner rewrote this', 'passed'), undefined);
});

test('SHA256SUMS is what `sha256sum -c` reads', () => {
  assert.equal(sums({ b: 'x', a: '' }), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  a\n2d711642b726b04401627ca9fbac32f5c8530fb1903cc4db02258717921a4881  b\n');
});
