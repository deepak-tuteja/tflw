// What a run said, as the terminal says it: a line for each test, and under a failed one the line of
// the file it broke on. Used by the playground and by the home page's *Try it*.
const ENGINE = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/engine/engine.js`;

/** tflw's own engine and the example shop, loaded the first time somebody presses Run. */
export const loadEngine = () => import(/* @vite-ignore */ ENGINE);

const ELSEWHERE = {
  browser: 'This test opens a page in a browser, and a web page cannot start another browser. tflw has checked it. To run it, install tflw on your computer.',
  load: 'A load test run in here would measure this web page, not the shop. tflw has checked it. To run it, install tflw on your computer.',
};

const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text ?? '' });
const time = (ms) => (ms < 1 ? 'under 1 ms' : `${Math.round(ms)} ms`);

/** The lines of a test worth showing: everything it did up to where it stopped, and why. */
function steps(test) {
  const list = el('ol', 'run-steps');
  for (const step of test.steps ?? []) {
    if (step.kind === 'seed') continue;
    const item = el('li', step.ok ? 'ok' : 'no');
    item.append(el('code', '', step.source.trim()));
    // A request says what came back; a failed check says what it expected and what it got.
    if (!step.ok || step.kind === 'api' || step.kind === 'wait') item.append(el('span', 'run-says', step.detail.replace(/https?:\/\/127\.0\.0\.1:\d+/g, '')));
    if (!step.ok) item.append(el('span', 'run-at', `line ${step.line}`));
    list.append(item);
  }
  return list;
}

/** Fills `box` with the outcome of a run. `result` is what `engine/entry.mjs`'s `run` answered. */
export function showRun(box, { needs, report }) {
  box.replaceChildren();
  if (needs) return box.append(el('p', 'run-elsewhere', ELSEWHERE[needs]));
  if (report.total === 0) return box.append(el('p', 'run-elsewhere', 'There is no test in this file yet.'));
  for (const test of report.tests) {
    const block = el('details', `run-test ${test.ok ? 'ok' : 'no'}`);
    block.open = !test.ok || report.tests.length < 3;
    const line = el('summary', '');
    line.append(el('span', 'run-mark', test.ok ? '✓' : '✗'), el('b', '', test.name), el('span', 'run-time', time(test.durationMs)));
    block.append(line, steps(test));
    box.append(block);
  }
  const { ok, passed, total, durationMs } = report;
  box.append(el('p', `run-verdict ${ok ? 'ok' : 'no'}`, `${ok ? 'PASS' : 'FAIL'}  ${passed} of ${total} passed in ${time(durationMs)}`));
}

export const failedToLoad = (box) => box.replaceChildren(el('p', 'run-elsewhere', 'tflw could not be loaded into this page. Check your connection and press Run again.'));
