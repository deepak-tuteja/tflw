// What a step left to look at: the page it opened, and the answer it got.

import { createContext, useContext, type ReactNode } from 'react';
import type { StepResult } from '../contract';
import { Menu, num, took, type Item } from './bits';
import { answerFor, shotFor } from './steps';

const SHOWN = 50;

/** What can be done with a value of the answer, by the path a check names it with. */
export const ValueActs = createContext<((path: string, value: unknown) => readonly Item[]) | null>(null);
/** A name a path can hold; for any other the value is only shown. */
const step = (path: string | null, name: string, inList: boolean): string | null => (path === null ? null : inList ? `${path}[${name}]` : /^[A-Za-z_]\w*$/.test(name) ? `${path}.${name}` : null);

function Node({ name, value, depth, path }: { readonly name: string; readonly value: unknown; readonly depth: number; readonly path: string | null }): ReactNode {
  const acts = useContext(ValueActs);
  if (value === null || typeof value !== 'object') {
    return (
      <li>
        <b>{name}</b> {acts === null || path === null ? <span className={typeof value}>{JSON.stringify(value)}</span> : <Menu label={`${name}, ${JSON.stringify(value)}`} className={`val ${typeof value}`} sign={JSON.stringify(value)} groups={[{ items: acts(path, value) }]} />}
      </li>
    );
  }
  const all = Object.entries(value);
  const size = Array.isArray(value) ? `${num(all.length)} ${all.length === 1 ? 'item' : 'items'}` : all.length === 0 ? 'empty' : '';
  return (
    <li>
      <details open={depth < 2 && all.length <= SHOWN}>
        <summary>
          <b>{name}</b> <em>{size}</em>
        </summary>
        <Tree of={all} depth={depth + 1} path={path} list={Array.isArray(value)} />
      </details>
    </li>
  );
}

function Tree({ of, depth, path, list = false }: { readonly of: readonly (readonly [string, unknown])[]; readonly depth: number; readonly path: string | null; readonly list?: boolean }): ReactNode {
  return (
    <ul className="tree">
      {of.slice(0, SHOWN).map(([k, v]) => <Node key={k} name={k} value={v} depth={depth} path={path === '' ? 'body' : step(path, k, list)} />)}
      {of.length > SHOWN && <li><em>and {num(of.length - SHOWN)} more</em></li>}
    </ul>
  );
}

/** `body` when it is the answer, whose values can be checked; what was sent can only be read. */
export function Body({ text, body = false }: { readonly text: string | undefined; readonly body?: boolean }): ReactNode {
  if (text === undefined || text === '') return <p className="mut">Nothing in it.</p>;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return <pre>{text.length > 4000 ? `${text.slice(0, 4000)}\n…` : text}</pre>;
  }
  if (value === null || typeof value !== 'object') return <pre>{text}</pre>;
  return <Tree of={Array.isArray(value) ? [['body', value]] : Object.entries(value)} depth={0} path={!body ? null : Array.isArray(value) ? '' : 'body'} />;
}

const pathOf = (url: string): string => url.replace(/^https?:\/\/[^/]+/, '') || '/';

export function Exchange({ step }: { readonly step: StepResult }): ReactNode {
  const { request, response } = step;
  if (response === undefined) return null;
  return (
    <div data-answer>
      <p className="ans">
        <span className={`code ${response.status < 400 ? 'ok' : 'bad'}`}>{response.status}</span> {response.statusText}
        <small>{took(response.durationMs)}</small>
      </p>
      {request !== undefined && <p className="url">{request.method} {pathOf(request.url)}</p>}
      {request?.body !== undefined && request.body !== '' && (
        <>
          <h3>Sent</h3>
          <Body text={request.body} />
        </>
      )}
      {request?.body !== undefined && request.body !== '' && <h3>Came back</h3>}
      <div className="back"><Body text={response.bodyText} body /></div>
    </div>
  );
}

export function Aside({ steps, at, browser }: { readonly steps: readonly StepResult[]; readonly at: number; readonly browser: boolean }): ReactNode {
  const shot = shotFor(steps, at);
  const step = answerFor(steps, at);
  const title = shot === null && !(browser && step === null) ? 'Answer' : 'Page';
  return (
    <aside aria-label={title}>
      <h2>{title}</h2>
      {shot !== null && <img className="shot" src={`data:image/png;base64,${shot}`} alt="The page this test opened" />}
      {step !== null && <Exchange step={step} />}
      {shot === null && step === null && <p className="mut">{steps.length === 0 ? 'What comes back is shown here after a run.' : browser ? 'A test that fails keeps a picture of the page here.' : 'This test kept no answer.'}</p>}
    </aside>
  );
}
