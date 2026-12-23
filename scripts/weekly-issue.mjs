#!/usr/bin/env node
// `M271` (`D1461`) — a red weekly dependency check becomes a GitHub issue, and a green one closes it.
//
// The weekly workflow failed on four Mondays running in November and December 2026, and nobody saw it:
// a scheduled run's red shows only in the Actions tab. GitHub then switched the schedule off for
// inactivity. An issue is the one signal that arrives by itself and stays until it is dealt with.
//
// One issue, found by its title among the issues this workflow opened, and rewritten in place each
// week — never one per Monday. A title a person typed is not touched: only the bot's own counts.
//
// Usage:  node scripts/weekly-issue.mjs <success|failure>   (in the workflow; needs GH_TOKEN,
//                                                            GITHUB_REPOSITORY and GITHUB_RUN_ID)
//         node scripts/weekly-issue.mjs --self-test

import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const TITLE = 'The weekly dependency check is failing';
const BOT = 'app/github-actions';

/** What to do, from this run's outcome and the open issues `gh` returned for the workflow's own bot.
 * The bot is read off `is_bot`, not its login: `gh` was seen returning that as a bare `app/`. Anything but the two
 * outcomes throws: a cancelled or misspelt status must not close an issue. */
export function decide(outcome, openIssues) {
  if (outcome !== 'success' && outcome !== 'failure') throw new Error(`unknown outcome ${JSON.stringify(outcome)}`);
  const mine = openIssues.filter((i) => i.title === TITLE && i.author?.is_bot === true).map((i) => i.number).sort((a, b) => a - b);
  if (outcome === 'failure') return mine.length ? { action: 'edit', numbers: [mine[0]] } : { action: 'create', numbers: [] };
  return mine.length ? { action: 'close', numbers: mine } : { action: 'none', numbers: [] };
}

export function body(runUrl, date) {
  return [
    'A locked package has a security advisory or has been deprecated by its author, or the check itself could not finish.',
    '',
    `Last failing run: ${runUrl} (${date})`,
    '',
    'The failing step names the package. This issue is rewritten by each failing run and closed by the next green one.',
  ].join('\n');
}

function main(outcome) {
  const repo = process.env.GITHUB_REPOSITORY;
  const run = process.env.GITHUB_RUN_ID;
  if (!repo || !run) throw new Error('GITHUB_REPOSITORY and GITHUB_RUN_ID must be set — this runs in the workflow');
  const gh = (...args) => execFileSync('gh', [...args, '--repo', repo], { encoding: 'utf8' });
  const url = `https://github.com/${repo}/actions/runs/${run}`;
  const open = JSON.parse(gh('issue', 'list', '--state', 'open', '--author', BOT, '--limit', '100', '--json', 'number,title,author'));
  const { action, numbers } = decide(outcome, open);
  const text = body(url, new Date().toISOString().slice(0, 10));
  if (action === 'create') gh('issue', 'create', '--title', TITLE, '--body', text);
  if (action === 'edit') gh('issue', 'edit', String(numbers[0]), '--body', text);
  if (action === 'close') for (const n of numbers) gh('issue', 'close', String(n), '--comment', `Green again: ${url}`);
  console.log(`✓ ${outcome}: ${action}${numbers.length ? ` #${numbers.join(', #')}` : ''}`);
}

function selfTest() {
  const bot = { is_bot: true, login: 'app/' };
  const issue = (number, over = {}) => ({ number, title: TITLE, author: bot, ...over });
  const is = (got, action, numbers) => got.action === action && JSON.stringify(got.numbers) === JSON.stringify(numbers);
  const throws = (fn) => { try { fn(); return false; } catch { return true; } };
  const cases = [
    ['a first failure opens an issue', () => is(decide('failure', []), 'create', [])],
    ['a second failure rewrites the same issue', () => is(decide('failure', [issue(7)]), 'edit', [7])],
    ['a green run closes it', () => is(decide('success', [issue(7)]), 'close', [7])],
    ['a green run with nothing open does nothing', () => is(decide('success', []), 'none', [])],
    ['a person\'s issue under the same title is not touched', () => is(decide('success', [issue(7, { author: { is_bot: false, login: 'someone' } })]), 'none', [])],
    ['another issue the bot opened is not touched', () => is(decide('success', [issue(7, { title: 'Something else' })]), 'none', [])],
    ['a cancelled run neither opens nor closes', () => throws(() => decide('cancelled', [issue(7)]))],
    ['the body links the run', () => body('https://example.test/runs/1', '2026-12-21').includes('https://example.test/runs/1')],
  ];
  let bad = 0;
  for (const [name, fn] of cases) {
    const ok = fn();
    console.log(`  ${ok ? '✓' : '✗'} ${name}`);
    if (!ok) bad++;
  }
  console.log(bad === 0 ? `\n✓ ${cases.length} controls pass.` : `\n✗ ${bad} of ${cases.length} controls failed.`);
  return bad === 0 ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--self-test')) process.exit(selfTest());
  main(process.argv[2]);
}
