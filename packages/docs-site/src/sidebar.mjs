// The site's navigation, as data. `astro.config.mjs` turns it into Starlight's sidebar,
// `src/components/HeaderNav.astro` draws the menu at the top, and `packages/cli/scripts/gen-docs.mjs`
// imports it to order `tflw docs` the way the site does, so all three read one list.
//
// Three places: **Learn**, one list in the order a reader needs it; **Reference**, for looking
// something up; and the **Playground**. Until `M281` the menu had eight entries and four separate
// sidebars, with a *Start here* in two of them and installing explained in three.
//
// **An address never follows the menu.** Pages keep the address they were published at
// (`scripts/verify-url-parity.mjs`), so `/runbook/project` sits under *Your project* and nothing that
// links to it breaks. No label carries a number either, except the walkthrough's, whose chapters are
// run in order (`src/lib/walkthrough.mjs`): order is the order of these arrays.
import { COMING_FROM, WALKTHROUGH } from './lib/walkthrough.mjs';

/** A group's `link` is its main page, drawn as the group's first entry. */
export const LEARN = [
  {
    text: 'Start here',
    items: [{ text: 'Getting started', link: '/getting-started' }, ...WALKTHROUGH, { text: 'The language in one page', link: '/guide/first-test' }],
  },
  {
    text: 'API',
    link: '/guide/functional',
    items: [
      { text: 'Check the answer', link: '/guide/assertions' },
      { text: 'Variables and made-up data', link: '/guide/variables' },
      { text: 'Same test, many inputs', link: '/guide/data-and-hooks' },
      { text: 'Wait and try again', link: '/guide/retry-and-polling' },
      { text: 'Reuse steps', link: '/guide/actions' },
      { text: 'What to write instead of if', link: '/guide/patterns' },
      { text: 'Signed requests', link: '/guide/signed-requests' },
    ],
  },
  {
    text: 'Browser',
    link: '/guide/browser',
    items: [
      { text: 'Use a page like a person', link: '/guide/browser-basics' },
      { text: 'Tabs, files, dialogs and more', link: '/guide/browser-advanced' },
    ],
  },
  {
    text: 'Load',
    link: '/guide/performance',
    items: [
      { text: 'Send a crowd', link: '/guide/load-testing' },
      { text: 'Set limits and read results', link: '/guide/load-results' },
    ],
  },
  {
    text: 'Security',
    link: '/guide/security',
    items: [
      { text: 'Unsafe answers', link: '/guide/security-scanning' },
      { text: 'Who may see what', link: '/guide/authorization-testing' },
      { text: 'Bad input', link: '/guide/input-handling' },
      { text: 'Find pages by following links', link: '/guide/crawling' },
      { text: 'What to do with findings', link: '/guide/findings-and-baselines' },
    ],
  },
  {
    text: 'Reports and CI',
    link: '/guide/reports',
    items: [
      { text: 'Run tests and find the fault', link: '/guide/debugging' },
      { text: 'Run a whole suite', link: '/runbook/running' },
      { text: 'Reports and CI in detail', link: '/guide/ci-and-reporting' },
    ],
  },
  {
    text: 'Your project',
    link: '/runbook/',
    items: [
      { text: 'Set up a project', link: '/runbook/project' },
      { text: 'Settings and environments', link: '/guide/config' },
      { text: 'Sign in and stay signed in', link: '/guide/sessions' },
      { text: 'Install and upgrade', link: '/runbook/install' },
      { text: 'Releases', link: '/runbook/releases' },
      { text: 'Troubleshooting', link: '/runbook/troubleshoot' },
    ],
  },
  {
    text: 'Tools',
    items: [
      {
        text: 'tflw ui',
        link: '/ui/',
        items: [
          { text: 'Write tests on the page', link: '/runbook/page' },
          { text: 'How the page is laid out', link: '/ui/spine' },
          { text: 'The four kinds of test', link: '/ui/kinds' },
          { text: 'API tests', link: '/ui/api' },
          { text: 'Browser tests', link: '/ui/browser' },
          { text: 'Load tests', link: '/ui/load' },
          { text: 'Security scans', link: '/ui/scans' },
          { text: 'Read a run', link: '/ui/a-run' },
          { text: 'What it will not do', link: '/ui/limits' },
        ],
      },
      { text: 'VS Code: every feature', link: '/editor' },
      { text: 'VS Code: a working day', link: '/runbook/editor' },
      { text: 'Working with Claude', link: '/runbook/with-claude' },
    ],
  },
  {
    text: 'Coming from another tool',
    items: [{ text: 'Is tflw right for you?', link: '/runbook/right-for-you' }, ...COMING_FROM.map((p) => ({ ...p, text: p.text.replace('Coming from ', '') }))],
  },
];

export const REFERENCE = [
  {
    text: 'Reference',
    open: true,
    items: [
      { text: 'Commands', link: '/reference/cli' },
      { text: 'Matchers', link: '/reference/matchers' },
      { text: 'Generators', link: '/reference/generators' },
      { text: 'Error codes', link: '/reference/diagnostics' },
      { text: 'Grammar', link: '/grammar' },
      { text: 'Glossary', link: '/runbook/glossary' },
      { text: 'Changelog', link: '/changelog' },
    ],
  },
];

export const PLAYGROUND = '/playground/';

/** The menu at the top. `section` is the list a page belongs to (`src/lib/navigation.mjs`). */
export const NAV = [
  { text: 'Learn', link: '/getting-started', section: 'Learn' },
  { text: 'Reference', link: '/reference/cli', section: 'Reference' },
  { text: 'Playground', link: PLAYGROUND, section: 'Playground' },
];
