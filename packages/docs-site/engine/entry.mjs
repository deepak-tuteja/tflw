// The real engine and the real example shop, in one page. Nothing leaves the tab: the only `fetch`
// the engine can reach is the one below, and it answers for the shop's address alone.
import { servers } from './node-shims.mjs';
import { lensesOfTest, parseConfigSource, parseSource } from '@tflw/lang';
import { resolveConfig, runProgram, selectEnv } from '@tflw/runtime';
import { startStorefront } from '../../../examples/storefront/server.mjs';

export const SHOP = 'http://127.0.0.1:4720';
const CONFIG = `defaults
  timeout api 5s
  authorized target "${SHOP}" reason "the example shop, inside this page"

env local default
  api "${SHOP}"
`;

/** One request, handed to the shop's own handler the way Node would. */
function answer(server, url, init) {
  return new Promise((done, failed) => {
    const abort = () => failed(new DOMException('aborted', 'AbortError'));
    init.signal?.addEventListener('abort', abort, { once: true });
    const headers = new Headers();
    let status = 200;
    const headersIn = Object.fromEntries(Object.entries(init.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]));
    const req = {
      method: init.method ?? 'GET',
      url: url.pathname + url.search,
      headers: { host: url.host, ...headersIn },
      setEncoding() {},
      on(event, then) {
        if (event === 'data' && init.body !== undefined) queueMicrotask(() => then(String(init.body)));
        if (event === 'end') queueMicrotask(() => queueMicrotask(then));
        return req;
      },
    };
    const set = (name, value) => {
      headers.delete(name);
      for (const v of [value].flat()) headers.append(name, String(v));
    };
    const res = {
      setHeader: set,
      writeHead(code, more = {}) {
        status = code;
        for (const [k, v] of Object.entries(more)) set(k, v);
        return res;
      },
      end(body = '') {
        const bytes = typeof body === 'string' ? new TextEncoder().encode(body) : body;
        done({ status, statusText: REASON[status] ?? '', headers, arrayBuffer: async () => bytes.slice().buffer });
      },
    };
    server.handler(req, res);
  });
}
const REASON = { 200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No Content', 303: 'See Other', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 409: 'Conflict', 422: 'Unprocessable Entity' };

/** The `fetch` the engine is built against (`build-engine.mjs` rewrites the name). */
export async function shopFetch(input, init = {}) {
  const url = new URL(String(input));
  const server = servers.find((s) => url.hostname === '127.0.0.1' && s.port === Number(url.port));
  if (!server) throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNREFUSED' } });
  return answer(server, url, init);
}

/**
 * Checks `source` and, if it is clean, runs it against a fresh shop. A page cannot start a second
 * browser, and a load test in it would time the page rather than the shop, so a file with either
 * is not run: `needs` says which.
 * @returns {{ diagnostics: object[], needs?: 'browser' | 'load', report?: object }}
 */
export async function run(source, { emit, abortSignal } = {}) {
  const { program, diagnostics } = parseSource(source);
  if (diagnostics.some((d) => d.severity !== 'warning')) return { diagnostics };
  const needs = ['browser', 'load'].find((lens) => program.tests.some((t) => lensesOfTest(t).includes(lens)));
  if (needs) return { diagnostics, needs };
  const { config } = parseConfigSource(CONFIG);
  const shop = await startStorefront();
  try {
    const { report } = await runProgram(program, resolveConfig(config, selectEnv(config, {}), {}), { source, baseDir: '/', configDir: '/', configLines: CONFIG.split('\n'), environ: {}, filePath: 'shop.tflw', emit, abortSignal });
    return { diagnostics, report };
  } finally {
    shop.close();
  }
}
