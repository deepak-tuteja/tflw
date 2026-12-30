// Bundles tflw's real engine and the example shop for the browser: `public/engine/engine.js`.
//
// Generated, never committed. The page loads it when somebody presses Run, not before.
import { build } from 'esbuild';
import { readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const repo = join(root, '../..');
const shims = join(root, 'engine/node-shims.mjs');
const shopFiles = Object.fromEntries(['shelf.css', 'order.js', 'order.html'].map((f) => [f, readFileSync(join(repo, 'examples/storefront', f), 'utf8')]));

export async function buildEngine(outfile = join(root, 'public/engine/engine.js')) {
  const { metafile } = await build({
    metafile: true,
    entryPoints: [join(root, 'engine/entry.mjs')],
    outfile,
    bundle: true,
    minify: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    define: { __SHOP_FILES__: JSON.stringify(shopFiles) },
    // `Buffer`, `process` and the runtime's own `fetch` are globals in Node.
    inject: [join(root, 'engine/globals.mjs')],
    logLevel: 'error',
    plugins: [
      {
        name: 'node-shims',
        setup(b) {
          b.onResolve({ filter: /^(node:.*|undici|playwright|pixelmatch|pngjs|axe-core.*)$/ }, () => ({ path: shims }));
        },
      },
    ],
  });
  return { metafile, outfile, bytes: statSync(outfile).size, gzip: gzipSync(readFileSync(outfile)).length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { bytes, gzip } = await buildEngine();
  console.log(`engine.js: ${Math.round(bytes / 1024)} KB, ${Math.round(gzip / 1024)} KB compressed`);
}
