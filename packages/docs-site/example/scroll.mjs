// The picture beside a guide page: every sample of the page, run by tflw against the example shop, so
// what the picture says about a line is what tflw said about it.
//
// The samples are read from the page itself. The first complete test on the page is the request they
// all look at; each `##` section after it, up to *When you need more*, is run as a test of its own
// with that request in front.
import { readFileSync } from 'node:fs';

const DOCS = new URL('../src/content/docs/', import.meta.url);
const slug = (heading) => /\{#([\w-]+)\}\s*$/.exec(heading)?.[1] ?? heading.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** A page's request, and its sections: `[{ id, lines }]`. */
export function samplesOf(page) {
  const text = readFileSync(new URL(`${page}.md`, DOCS), 'utf8').split('\n## When you need more')[0];
  const fence = /```tflw[^\n]*\n([\s\S]*?)```/;
  const [open, ...sections] = text.split('\n## ');
  const request = fence.exec(open)[1].split('\n')[1];
  return { request, sections: sections.map((s) => ({ id: slug(s.split('\n')[0]), lines: fence.exec(s)[1].trimEnd().split('\n') })) };
}

/** The whole file of tests, one a section. */
export const testsOf = ({ request, sections }) => sections.map(({ id, lines }) => `test "${id}"\n${request}\n${lines.map((l) => `  ${l}`).join('\n')}\n`).join('\n');

/** The parts of the answer a line looks at: `status`, `duration`, or the path of a field. */
export function looksAt(line) {
  const subset = /body matches subset \{(.*)\}/.exec(line);
  if (subset) return [...subset[1].matchAll(/(\w+):/g)].map((m) => m[1]);
  const [, subject] = /^(?:expect|check) (?:any |all )?(\S+)/.exec(line.trim());
  return [subject.replace(/^body\./, '')];
}

/** What a page's picture needs: the request, the answer, and what each section's lines came to. */
export function pictureOf({ request, sections }, report) {
  const [first] = report.tests;
  const { response, request: sent } = first.steps[0];
  return {
    request: request.trim(),
    method: sent.method,
    status: `${response.status} ${response.statusText}`,
    ms: Math.round(response.durationMs),
    body: JSON.parse(response.bodyText),
    sections: sections.map(({ id, lines }, i) => {
      const steps = report.tests[i].steps.slice(1);
      return { id, checks: steps.map((s, j) => ({ ok: s.ok, at: looksAt(lines[j]), ...(s.ok ? {} : { says: s.detail })})) };
    }),
  };
}
