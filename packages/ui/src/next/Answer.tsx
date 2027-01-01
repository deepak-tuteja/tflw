// What a step left to look at: the page it opened, and the answer it got.

import type { ReactNode } from 'react';
import type { StepResult } from '../contract';
import { num, took } from './bits';
import { answerFor, shotFor } from './steps';

const SHOWN = 50;

function Node({ name, value, depth }: { readonly name: string; readonly value: unknown; readonly depth: number }): ReactNode {
  if (value === null || typeof value !== 'object') {
    return (
      <li>
        <b>{name}</b> <span className={typeof value}>{JSON.stringify(value)}</span>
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
        <Tree of={all} depth={depth + 1} />
      </details>
    </li>
  );
}

function Tree({ of, depth }: { readonly of: readonly (readonly [string, unknown])[]; readonly depth: number }): ReactNode {
  return (
    <ul className="tree">
      {of.slice(0, SHOWN).map(([k, v]) => <Node key={k} name={k} value={v} depth={depth} />)}
      {of.length > SHOWN && <li><em>and {num(of.length - SHOWN)} more</em></li>}
    </ul>
  );
}

export function Body({ text }: { readonly text: string | undefined }): ReactNode {
  if (text === undefined || text === '') return <p className="mut">Nothing in it.</p>;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return <pre>{text.length > 4000 ? `${text.slice(0, 4000)}\n…` : text}</pre>;
  }
  if (value === null || typeof value !== 'object') return <pre>{text}</pre>;
  return <Tree of={Array.isArray(value) ? [['body', value]] : Object.entries(value)} depth={0} />;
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
      <div className="back"><Body text={response.bodyText} /></div>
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
      {shot === null && step === null && <p className="mut">{steps.length === 0 ? 'Run this test to see what it gets back.' : browser ? 'A test that fails keeps a picture of the page here.' : 'This test kept no answer.'}</p>}
    </aside>
  );
}
