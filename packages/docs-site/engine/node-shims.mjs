// What tflw's engine asks of Node, answered in a browser tab.
//
// The engine that runs here is the published one, not a copy: `build-engine.mjs` bundles
// `@tflw/runtime` as it is and points its `node:` imports at this file. Only what an API test or a
// crawl reaches is implemented. The rest throws a sentence saying so, because an answer that looks
// right and is not would be worse than none.

const notHere = (what) => () => {
  throw new Error(`${what} is not available in the browser: run this test with tflw on your machine`);
};

const enc = new TextEncoder();
const dec = new TextDecoder();
const hexOf = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const base64Of = (bytes) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''));

/** The part of `Buffer` the engine uses: bytes that know how to become text. */
export class Buffer extends Uint8Array {
  static from(value, encoding = 'utf8') {
    if (typeof value !== 'string') return new Buffer(value);
    if (encoding === 'hex') return new Buffer((value.match(/../g) ?? []).map((h) => parseInt(h, 16)));
    if (encoding === 'base64' || encoding === 'base64url') {
      const text = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
      return new Buffer(Array.from(text, (c) => c.charCodeAt(0)));
    }
    return new Buffer(enc.encode(value));
  }
  static alloc(size) {
    return new Buffer(size);
  }
  static concat(parts) {
    const out = new Buffer(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) {
      out.set(p, at);
      at += p.length;
    }
    return out;
  }
  static isBuffer(value) {
    return value instanceof Buffer;
  }
  static byteLength(text) {
    return enc.encode(text).length;
  }
  toString(encoding = 'utf8') {
    if (encoding === 'hex') return hexOf(this);
    if (encoding === 'base64') return base64Of(this);
    if (encoding === 'base64url') return base64Of(this).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return dec.decode(this);
  }
}

export const process = {
  env: {},
  argv: [],
  platform: 'browser',
  execArgv: [],
  versions: {},
  cwd: () => '/',
  cpuUsage: () => ({ user: 0, system: 0 }),
  listeners: () => [],
  removeAllListeners() {},
  on() {},
  off() {},
  stderr: { write() {} },
};

// ── node:path (POSIX only: every path in here is made up) ──────────────────────────────────────
const normal = (path) => {
  const out = [];
  for (const part of path.split('/')) {
    if (part === '..') out.pop();
    else if (part && part !== '.') out.push(part);
  }
  return (path.startsWith('/') ? '/' : '') + out.join('/');
};
export const join = (...parts) => normal(parts.filter(Boolean).join('/')) || '.';
export const resolve = (...parts) => {
  let path = '';
  for (const p of parts) path = p.startsWith('/') ? p : `${path}/${p}`;
  return normal(path.startsWith('/') ? path : `/${path}`);
};
export const dirname = (path) => path.replace(/\/[^/]*$/, '') || (path.startsWith('/') ? '/' : '.');
export const basename = (path, ext = '') => {
  const name = path.split('/').pop();
  return ext && name.endsWith(ext) ? name.slice(0, -ext.length) : name;
};
export const extname = (path) => /[^.]\.[^.]*$/.exec(basename(path))?.[0].slice(1) ?? '';
export const isAbsolute = (path) => path.startsWith('/');
export const relative = (from, to) => (to.startsWith(`${from}/`) ? to.slice(from.length + 1) : to);
export const sep = '/';
export const posix = { join, resolve, dirname, basename, extname, isAbsolute, relative, sep, normalize: normal };

// ── node:fs — the shop's own pages, which `build-engine.mjs` puts in `globalThis.__shopFiles` ───
export const readFileSync = (path) => {
  const text = __SHOP_FILES__[basename(String(path))];
  if (text === undefined) throw Object.assign(new Error(`no such file: ${path}`), { code: 'ENOENT' });
  return text;
};
export const readFile = async (path) => readFileSync(path);
export const stat = async (path) => ({ isFile: () => Boolean(readFileSync(path)) });
export const existsSync = (path) => basename(String(path)) in __SHOP_FILES__;
export const realpathSync = (path) => path;
export const writeFile = notHere('writing a file');
export const mkdir = notHere('writing a file');
export const unlink = notHere('writing a file');

// ── node:url ───────────────────────────────────────────────────────────────────────────────────
export const fileURLToPath = () => '/shop/server.mjs';
export const pathToFileURL = (path) => new URL(`file://${path}`);

// ── node:crypto — SHA-256, which names a security finding ──────────────────────────────────────
const K = [];
const H0 = [];
for (let n = 2; K.length < 64; n++) {
  let prime = true;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) prime = false;
  if (!prime) continue;
  const frac = (x) => ((x - Math.floor(x)) * 2 ** 32) | 0;
  if (H0.length < 8) H0.push(frac(Math.sqrt(n)));
  K.push(frac(Math.cbrt(n)));
}
const rotr = (x, n) => (x >>> n) | (x << (32 - n));
export function sha256(bytes) {
  const size = ((bytes.length + 8) >> 6) * 64 + 64;
  const data = new Uint8Array(size);
  data.set(bytes);
  data[bytes.length] = 0x80;
  const view = new DataView(data.buffer);
  view.setUint32(size - 8, Math.floor(bytes.length / 2 ** 29));
  view.setUint32(size - 4, bytes.length * 8);
  const h = [...H0];
  const w = new Int32Array(64);
  for (let at = 0; at < size; at += 64) {
    for (let i = 0; i < 64; i++) {
      if (i < 16) w[i] = view.getInt32(at + i * 4);
      else {
        const a = w[i - 15];
        const b = w[i - 2];
        w[i] = w[i - 16] + (rotr(a, 7) ^ rotr(a, 18) ^ (a >>> 3)) + w[i - 7] + (rotr(b, 17) ^ rotr(b, 19) ^ (b >>> 10));
      }
    }
    let [a, b, c, d, e, f, g, x] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (x + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      [x, g, f, e, d, c, b, a] = [g, f, e, (d + t1) | 0, c, b, a, (t1 + t2) | 0];
    }
    [a, b, c, d, e, f, g, x].forEach((v, i) => (h[i] = (h[i] + v) | 0));
  }
  const out = new Buffer(32);
  h.forEach((v, i) => new DataView(out.buffer).setInt32(i * 4, v));
  return out;
}
export const createHash = (algorithm) => {
  if (algorithm !== 'sha256') notHere(algorithm)();
  const parts = [];
  return {
    update(value) {
      parts.push(typeof value === 'string' ? Buffer.from(value) : value);
      return this;
    },
    digest: (encoding) => (encoding ? sha256(Buffer.concat(parts)).toString(encoding) : sha256(Buffer.concat(parts))),
  };
};
export const createHmac = notHere('request signing');
export const randomBytes = (n) => new Buffer(crypto.getRandomValues(new Uint8Array(n)));
export const randomUUID = () => crypto.randomUUID();

// ── node:http — the shop calls `createServer`; its handler is kept and `fetch` calls it ────────
export const servers = [];
export const createServer = (handler) => {
  const server = {
    handler,
    once() {},
    on() {},
    close() {
      servers.splice(servers.indexOf(server), 1);
    },
    listen(port, _host, ready) {
      server.port = port;
      servers.push(server);
      ready?.();
    },
  };
  return server;
};

// ── the rest: named so the bundle links, refused if a test reaches it ──────────────────────────
export const request = notHere('this kind of request');
export const connect = notHere('a TLS check');
export const fork = notHere('a client certificate');
export const inflateSync = notHere('reading a PDF');
export const isIP = (host) => (/^\d+(\.\d+){3}$/.test(host) ? 4 : host.includes(':') ? 6 : 0);
export const tmpdir = () => '/tmp';
export const PNG = { sync: { read: notHere('comparing pictures'), write: notHere('comparing pictures') } };
export const Agent = class {};
export default new Proxy({}, { get: (_t, name) => notHere(String(name)) });
