// A step as a sentence with boxes in it. Pure.
//
// A line gets boxes only when writing them back gives the very same line; every other line, and there
// are always some, is edited as the text it is.

import { toCell, fromCell } from './edit';

export type Shape = 'line' | 'request' | 'check' | 'page check' | 'keep' | 'open' | 'act' | 'limit' | 'people' | 'call';
export interface Form {
  readonly shape: Shape;
  readonly of: Readonly<Record<string, string>>;
  /** What a request sends, name by name. */
  readonly pairs: readonly (readonly [string, string])[];
}

export const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
export const PLACES = ['button', 'text', 'field', 'list', 'css', 'xpath'];
export const SUBJECTS = ['status', 'body', 'header', 'duration', 'body text'];
export const MATCHERS = ['equals', 'not equals', 'contains', 'not contains', 'matches', 'is greater than', 'is less than', 'has count', 'has count at least', 'has count at most', 'is not empty', 'is empty'];
export const PAGE_MATCHERS = ['is visible', 'is hidden', 'is enabled', 'is disabled', 'is checked', 'is not checked', 'has value', 'contains', 'equals', 'has count'];
export const ACTS = ['click', 'double click', 'right click', 'hover', 'scroll to', 'tick', 'untick', 'fill', 'select'];
export const LIMITS = ['p50 duration', 'p90 duration', 'p95 duration', 'p99 duration', 'error rate'];
/** A check that compares with nothing has no box for a value. */
export const alone = (matcher: string): boolean => /^is (visible|hidden|enabled|disabled|checked|not checked|empty|not empty)$/.test(matcher);

const STRING = '"((?:\\\\.|[^"\\\\])*)"';
const PATH = 'body(?:[.[][\\w.\\[\\]-]*)?';
const oneOf = (words: readonly string[]): string => [...words].sort((a, b) => b.length - a.length).join('|');
const RE = {
  request: new RegExp(`^(wait until )?api (?:(\\w+) )?(${oneOf(METHODS)}) (\\S+)(?: body \\{ (.*) \\})?$`),
  check: new RegExp(`^expect (status|duration|body text|${PATH}|header ${STRING}) (${oneOf(MATCHERS)})(?: (.+))?$`),
  page: new RegExp(`^(expect|wait until) (${oneOf(PLACES)}) ${STRING} (${oneOf(PAGE_MATCHERS)})(?: (.+))?$`),
  keep: new RegExp(`^capture (${PATH}) as (\\w+)$`),
  open: new RegExp(`^open ${STRING}$`),
  act: new RegExp(`^(${oneOf(ACTS)}) (?:(${STRING}|\\{\\w+\\}) from )?(${oneOf(PLACES)}) ${STRING}(?: with (.+))?$`),
  limit: new RegExp(`^threshold (${oneOf(LIMITS)}) is less than (\\S+)$`),
  people: /^(ramp to|hold) (\d+) (users|rps) (?:over|for) (\S+)$/,
};

/** Its parts at the commas that are not inside anything. */
function pairsOf(inside: string): readonly (readonly [string, string])[] | null {
  const out: [string, string][] = [];
  let part = '';
  let quoted = false;
  const end = (): boolean => {
    const cut = /^\s*("(?:\\.|[^"\\])*"|[\w-]+): (.*?)\s*$/s.exec(part);
    part = '';
    if (cut === null || /^[{[]/.test(cut[2]!) && !/^\{\w+\}$/.test(cut[2]!)) return false;
    out.push([cut[1]!, fromCell(cut[2]!)]);
    return true;
  };
  for (let i = 0; i < inside.length; i++) {
    const c = inside[i]!;
    if (c === '\\' && quoted) part += c + (inside[++i] ?? '');
    else if (c === ',' && !quoted) {
      if (!end()) return null;
    } else {
      if (c === '"') quoted = !quoted;
      part += c;
    }
  }
  return end() ? out : null;
}

/** The shared steps a line calls: what they take, by name, and whether they give something back. */
export interface Callee {
  readonly name: string;
  readonly takes: readonly string[];
  readonly gives: string | null;
}
/** The values between the brackets of a call, each as it is written. */
function valuesOf(inside: string): readonly string[] {
  const out: string[] = [];
  let part = '';
  let depth = 0;
  for (const [piece] of inside.matchAll(/"(?:\\.|[^"\\])*"|[^"]/gs)) {
    if (piece === ',' && depth === 0) {
      out.push(part.trim());
      part = '';
      continue;
    }
    depth += /^[[{(]$/.test(piece) ? 1 : /^[\]})]$/.test(piece) ? -1 : 0;
    part += piece;
  }
  return part.trim() === '' && out.length === 0 ? [] : [...out, part.trim()];
}
function callOf(source: string, to: Callee): Form | null {
  const m = /^(?:let (\w+) = )?([^"(]+)\((.*)\)$/s.exec(source);
  if (m === null || m[2] !== to.name) return null;
  const values = valuesOf(m[3]!);
  if (values.length !== to.takes.length) return null;
  return { shape: 'call', of: { call: to.name, gives: to.gives === null ? '' : 'yes', as: m[1] ?? '', ...Object.fromEntries(to.takes.flatMap((t, i) => [[`p${i}`, t], [`v${i}`, fromCell(values[i]!)]])) }, pairs: [] };
}
const takenBy = (of: Form['of']): readonly number[] => Object.keys(of).filter((k) => /^p\d+$/.test(k)).map((k) => Number(k.slice(1)));

const LINE = (source: string): Form => ({ shape: 'line', of: { line: source }, pairs: [] });
const shown = (v: string | undefined): string => (v === undefined ? '' : fromCell(v));

function read(source: string): Form {
  let m: RegExpExecArray | null;
  const form = (shape: Shape, of: Record<string, string>, pairs: readonly (readonly [string, string])[] = []): Form => ({ shape, of, pairs });
  if ((m = RE.request.exec(source)) !== null) {
    const pairs = m[5] === undefined ? [] : pairsOf(m[5]);
    return pairs === null ? LINE(source) : form('request', { wait: m[1] ?? '', service: m[2] ?? '', method: m[3]!, path: m[4]! }, pairs);
  }
  if ((m = RE.check.exec(source)) !== null) {
    const what = m[1]!;
    const subject = what === 'body text' ? what : what.startsWith('body') ? 'body' : what.startsWith('header') ? 'header' : what;
    return form('check', { subject, name: subject === 'body' ? what.replace(/^body\.?/, '') : (m[2] ?? ''), matcher: m[3]!, value: shown(m[4]) });
  }
  if ((m = RE.page.exec(source)) !== null) return form('page check', { verb: m[1]!, place: m[2]!, name: m[3]!, matcher: m[4]!, value: shown(m[5]) });
  if ((m = RE.keep.exec(source)) !== null) return form('keep', { name: m[1]!.replace(/^body\.?/, ''), as: m[2]! });
  if ((m = RE.open.exec(source)) !== null) return form('open', { path: m[1]! });
  if ((m = RE.act.exec(source)) !== null) return form('act', { act: m[1]!, place: m[4]!, name: m[5]!, value: m[1] === 'select' ? shown(m[2]) : shown(m[6]) });
  if ((m = RE.limit.exec(source)) !== null) return form('limit', { what: m[1]!, value: m[2]! });
  if ((m = RE.people.exec(source)) !== null) return form('people', { how: m[1]!, count: m[2]!, unit: m[3]!, time: m[4]! });
  return LINE(source);
}

/** The text a reader types, as tflw writes it: a value in braces and a number stay, words get quotes. */
const literal = (typed: string): string => (/^(\{.*\}|\[.*\]|".*|[a-z]\w*\(.*\))$/s.test(typed.trim()) ? typed.trim() : toCell(typed));
const asText = (typed: string): string => (/^(\{\w+\}|".*)$/s.test(typed.trim()) ? typed.trim() : toCell(`"${typed.trim().replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`));
const inQuotes = (typed: string): string => typed.replace(/(?<!\\)"/g, '\\"');
const bodyPath = (name: string): string => (name === '' ? 'body' : name.startsWith('[') ? `body${name}` : `body.${name}`);

export function sourceOf({ shape, of, pairs }: Form): string {
  const g = (k: string): string => of[k]?.trim() ?? '';
  switch (shape) {
    case 'line':
      return of['line'] ?? '';
    case 'request': {
      const sent = pairs.filter(([k]) => k.trim() !== '').map(([k, v]) => `${/^("|[A-Za-z_]\w*$)/.test(k.trim()) ? k.trim() : toCell(k)}: ${literal(v)}`);
      return `${of['wait'] ?? ''}api ${g('service') === '' ? '' : `${g('service')} `}${g('method')} ${g('path').replace(/\s+/g, '%20') || '/'}${sent.length === 0 ? '' : ` body { ${sent.join(', ')} }`}`;
    }
    case 'check': {
      const what = g('subject') === 'body' ? bodyPath(g('name')) : g('subject') === 'header' ? `header "${inQuotes(g('name'))}"` : g('subject');
      const value = g('subject') === 'duration' || /count/.test(g('matcher')) ? g('value') : literal(g('value'));
      return `expect ${what} ${g('matcher')}${alone(g('matcher')) ? '' : ` ${value}`}`;
    }
    case 'page check':
      return `${g('verb')} ${g('place')} "${inQuotes(g('name'))}" ${g('matcher')}${alone(g('matcher')) ? '' : ` ${g('matcher') === 'has count' ? g('value') : asText(g('value'))}`}`;
    case 'keep':
      return `capture ${bodyPath(g('name'))} as ${g('as').replace(/\W+/g, '_') || 'value'}`;
    case 'open':
      return `open "${inQuotes(g('path'))}"`;
    case 'act': {
      const where = `${g('place')} "${inQuotes(g('name'))}"`;
      return g('act') === 'fill' ? `fill ${where} with ${asText(g('value'))}` : g('act') === 'select' ? `select ${asText(g('value'))} from ${where}` : `${g('act')} ${where}`;
    }
    case 'limit':
      return `threshold ${g('what')} is less than ${g('value')}`;
    case 'call':
      return `${g('as') === '' ? '' : `let ${g('as').replace(/\W+/g, '_')} = `}${g('call')}(${takenBy(of).map((i) => literal(g(`v${i}`))).join(', ')})`;
    case 'people':
      return `${g('how')} ${g('count')} ${g('unit')} ${g('how') === 'hold' ? 'for' : 'over'} ${g('time')}`;
  }
}

/** `to` is what the line calls, when it calls shared steps. */
export function formOf(source: string, to: Callee | null = null): Form {
  const form = (to === null ? null : callOf(source, to)) ?? read(source);
  return sourceOf(form) === source ? form : LINE(source);
}

export type Part =
  | { readonly kind: 'word'; readonly text: string }
  | { readonly kind: 'pick'; readonly name: string; readonly label: string; readonly from: readonly string[] }
  | { readonly kind: 'text'; readonly name: string; readonly label: string; readonly short?: boolean; readonly said?: boolean };
const word = (text: string): Part => ({ kind: 'word', text });
const pick = (name: string, label: string, from: readonly string[]): Part => ({ kind: 'pick', name, label, from });
const text = (name: string, label: string, short = false): Part => ({ kind: 'text', name, label, short });

/** The words and boxes of a form, in the order they are read. */
export function partsOf({ shape, of }: Form): readonly Part[] {
  const value = alone(of['matcher'] ?? '') ? [] : [text('value', 'value', true)];
  switch (shape) {
    case 'line':
      return [text('line', 'the line, as tflw writes it')];
    case 'request':
      return [...(of['wait'] === '' ? [] : [word('wait until')]), pick('method', 'method', METHODS), text('path', 'address')];
    case 'check':
      return [word('expect'), pick('subject', 'what to check', SUBJECTS), ...(of['subject'] === 'body' ? [text('name', 'which value')] : of['subject'] === 'header' ? [text('name', 'which header')] : []), pick('matcher', 'how', MATCHERS), ...value];
    case 'page check':
      return [pick('verb', 'now, or wait for it', ['expect', 'wait until']), pick('place', 'kind of thing', PLACES), text('name', 'its words on the page'), pick('matcher', 'how', PAGE_MATCHERS), ...value];
    case 'keep':
      return [word('capture'), text('name', 'which value'), word('as'), text('as', 'a name for it', true)];
    case 'open':
      return [word('open'), text('path', 'page')];
    case 'act':
      return [pick('act', 'what to do', ACTS), ...(of['act'] === 'select' ? [text('value', 'which option', true), word('from')] : []), pick('place', 'kind of thing', PLACES), text('name', 'its words on the page'), ...(of['act'] === 'fill' ? [word('with'), text('value', 'value', true)] : [])];
    case 'limit':
      return [word('limit'), pick('what', 'what to limit', LIMITS), word('is less than'), text('value', 'the limit', true)];
    // Its boxes say what they are above them: a row of bare values could be anything.
    case 'call':
      return [word(of['call']!), ...takenBy(of).map((i): Part => ({ kind: 'text', name: `v${i}`, label: of[`p${i}`]!, said: true })), ...(of['gives'] === '' ? [] : [{ kind: 'text', name: 'as', label: 'Keep what it gives as', said: true } as const])];
    case 'people':
      return [pick('how', 'grow or keep', ['ramp to', 'hold']), text('count', 'how many', true), pick('unit', 'people or requests a second', ['users', 'rps']), word(of['how'] === 'hold' ? 'for' : 'over'), text('time', 'how long', true)];
  }
}

/** The same form after one box changed; a check that now needs a name or a value gets one to start from. */
export function changed(form: Form, name: string, value: string): Form {
  const of: Record<string, string> = { ...form.of, [name]: value };
  if (name === 'subject') {
    of['name'] = value === 'header' ? 'content-type' : '';
    if (value === 'duration') Object.assign(of, { matcher: 'is less than', value: '500ms' });
    else if (form.of['subject'] === 'duration') Object.assign(of, { matcher: 'equals', value: '' });
  }
  return { ...form, of };
}

/** Every value inside an answer, as the path a check names it by. */
export function pathsIn(body: string | undefined): readonly { readonly path: string; readonly value: unknown }[] {
  const out: { path: string; value: unknown }[] = [];
  const walk = (v: unknown, path: string, depth: number): void => {
    if (out.length >= 60 || depth > 4) return;
    if (v !== null && typeof v === 'object') for (const [k, c] of Object.entries(v).slice(0, 20)) walk(c, Array.isArray(v) ? `${path}[${k}]` : path === '' ? k : `${path}.${k}`, depth + 1);
    else if (path !== '') out.push({ path, value: v });
  };
  try {
    walk(JSON.parse(body ?? ''), '', 0);
  } catch {
    return [];
  }
  return out;
}
