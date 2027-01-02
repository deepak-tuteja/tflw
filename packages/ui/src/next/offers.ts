// What can be added to a test, by kind, and what a new test starts as. Pure: a test holds every line
// here against the grammar.

import type { Lens } from '../contract';

export interface Offer {
  readonly name: string;
  readonly what: string;
  readonly source: string;
}
export interface Group {
  readonly title: string;
  readonly offers: readonly Offer[];
}
const o = (name: string, what: string, source: string): Offer => ({ name, what, source });

const REQUESTS: Group = { title: 'Requests', offers: [
  o('request', 'Send something to your service', 'api GET /'),
  o('wait until', 'Ask again and again until the answer is right', 'wait until api GET /\n  expect status equals 200'),
] };
const ANSWER: Group = { title: 'Checks on the last answer', offers: [
  o('check the status', 'The code that came back', 'expect status equals 200'),
  o('check a value', 'Something inside the answer', 'expect body.id equals 1'),
  o('check a header', 'Such as its type', 'expect header "content-type" contains "json"'),
  o('check the time', 'How long it took', 'expect duration is less than 500ms'),
] };
const VALUES: Group = { title: 'Values', offers: [
  o('capture', 'Keep a value for a later step', 'capture body.id as id'),
  o('let', 'Name a value yourself', 'let name = "value"'),
  o('log', 'Write a line in the report', 'log "message"'),
] };
const PAGE: readonly Group[] = [
  { title: 'On the page', offers: [
    o('open', 'Go to a page', 'open "/"'),
    o('click', 'A button, a link, any words', 'click button ""'),
    o('fill', 'Type into a field', 'fill field "" with ""'),
    o('select', 'Choose from a dropdown', 'select "" from field ""'),
    o('tick', 'A checkbox', 'tick field ""'),
    o('press', 'A key, such as Enter', 'press "Enter"'),
    o('hover', 'Point at something', 'hover text ""'),
    o('drag', 'One thing onto another', 'drag text "" to text ""'),
    o('scroll to', 'Bring something into view', 'scroll to text ""'),
  ] },
  { title: 'Checks on the page', offers: [
    o('check the page', 'Words, a button or a field', 'expect text "" is visible'),
    o('wait until', 'Look again until it is there', 'wait until text "" is visible'),
    o('screenshot', 'Keep a picture in the report', 'screenshot "name"'),
  ] },
  { title: 'Less often', offers: [
    o('drop file', 'From disk onto the page', 'drop file "file.csv" onto text ""'),
    o('stub', 'Answer a request yourself', 'stub GET "/api" respond status 200'),
    o('accept dialog', 'Say yes to a pop-up', 'accept dialog'),
    o('close tab', 'Go back to the one before', 'close tab'),
    o('pause', 'Wait a fixed time', 'pause 1s'),
  ] },
];
/** Not a line: the window that writes them. */
export const RECORD = '\u0000record';
const DOING: Group = { title: 'In a browser window', offers: [o('record', 'Do it yourself, and it is written down', RECORD)] };
const PEOPLE: Group = { title: 'How many people', offers: [
  o('ramp up', 'Grow to this many', 'ramp to 10 users over 10s'),
  o('hold', 'Keep this many', 'hold 10 users for 10s'),
] };
const LIMITS: Group = { title: 'Limits', offers: [
  o('limit the time', 'How slow is too slow', 'threshold p95 duration is less than 250ms'),
  o('limit the errors', 'How many may fail', 'threshold error rate is less than 1%'),
] };
const SAFE: Group = { title: 'Weaknesses', offers: [
  o('check for problems', 'Serious security findings in the last answer', 'expect response has no serious security violations'),
] };

/** What the list offers a test of this kind. A load test says how many people once. */
export function offersFor(kind: Lens, body: readonly { readonly source: string }[]): readonly Group[] {
  if (kind === 'load') return [...(body.some((s) => /^(ramp to|hold)\b/.test(s.source)) ? [] : [PEOPLE]), LIMITS, REQUESTS, ANSWER, VALUES];
  if (kind === 'browser') return [DOING, ...PAGE, REQUESTS, ANSWER, VALUES];
  return [...(kind === 'scan' ? [SAFE] : []), REQUESTS, ANSWER, VALUES, { title: 'In a browser', offers: [...PAGE[0]!.offers, ...PAGE[1]!.offers] }];
}

export const EVERY: readonly Group[] = [REQUESTS, ANSWER, VALUES, ...PAGE, PEOPLE, LIMITS, SAFE];

export interface Start {
  readonly what: string;
  readonly ask: string;
  readonly first: string;
  readonly body: (answer: string) => readonly string[];
}
const request = (typed: string): string => `api ${/^(GET|POST|PUT|PATCH|DELETE) /.test(typed.trim()) ? typed.trim() : `GET ${typed.trim() || '/'}`}`;
/** The four kinds of new test: what it is for, the one thing to ask, and what it is made of. */
export const STARTS: Readonly<Record<Lens, Start>> = {
  api: { what: 'Requests to your service', ask: 'First request', first: 'GET /', body: (a) => [request(a), 'expect status equals 200'] },
  browser: { what: 'Clicks on a real page', ask: 'Page to open', first: '/', body: (a) => [`open "${a.trim().replace(/"/g, '') || '/'}"`] },
  load: { what: 'Many people at once', ask: 'Request each person sends', first: 'GET /', body: (a) => ['ramp to 10 users over 10s', 'threshold error rate is less than 1%', request(a), 'expect status equals 200'] },
  scan: { what: 'Looks for weaknesses', ask: 'Request to look at', first: 'GET /', body: (a) => [request(a), 'expect status equals 200', 'expect response has no serious security violations'] },
};
