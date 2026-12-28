// The pages whose picture follows the scroll (`src/components/scroll/`, `M283`), in a real browser:
// the picture shows what the section being read checks, it fits a low screen, and a phone, which has
// no room for it, gets the whole page all the same.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test, { after, before } from 'node:test';
import { chromium } from 'playwright';
import { stagedSetup } from '../../../scripts/test-staging.mjs';
import { foldMore, MORE } from '../src/lib/markdown.mjs';
import { titleFrom } from '../src/lib/title.mjs';
import { serveDist } from './serve-dist.mjs';

const PICTURES = JSON.parse(readFileSync(new URL('../src/tops/data/scroll.json', import.meta.url), 'utf8'));

let site;
let browser;
const staging = stagedSetup(async () => {
  site = await serveDist();
  browser = await chromium.launch();
});
before(staging.begin);
after(async () => {
  await staging.settled();
  await browser?.close();
  site?.server.close();
});

/** Reads down `path`: at each of its sections, `look(page, section, height)`. */
async function readDown(path, sections, look) {
  for (const height of [900, 640]) {
    const page = await browser.newPage({ viewport: { width: 1440, height }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(site.base + path);
    for (const section of sections) {
      await page.evaluate((id) => scrollTo(0, document.getElementById(id).getBoundingClientRect().top + scrollY - innerHeight * 0.3), section.id);
      await look(page, section, height);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
}

for (const [path, { body, sections }] of Object.entries(PICTURES)) {
  if (body) test(`${path}: the parts of the answer light up with the section being read, on a tall screen and on a low one`, () =>
    readDown(path, sections, async (page, { id, checks }, height) => {
      const wrong = checks.filter((c) => !c.ok);
      await page.waitForFunction(([says, passed]) => {
        const text = document.querySelector('.verdict').textContent;
        return says.every((s) => text.includes(s)) && text.includes('✓') === passed;
      }, [wrong.map((c) => c.says), checks.length > wrong.length]);
      const seen = await page.evaluate(() => {
        const sheet = document.querySelector('.answer .json').getBoundingClientRect();
        const lit = [...document.querySelectorAll('.answer .json .lit')].slice(0, 1).map((e) => e.getBoundingClientRect());
        return {
          lit: document.querySelectorAll('.answer .lit').length,
          bad: document.querySelectorAll('.answer .bad').length,
          first: lit.every((r) => r.top >= sheet.top - 1 && r.bottom <= sheet.bottom + 1),
          message: document.querySelector('.verdict').getBoundingClientRect().bottom <= innerHeight,
        };
      });
      assert.ok(seen.lit > 0, `${id}: something is lit`);
      assert.ok(seen.first, `${height}px, ${id}: the lit part is in view`);
      assert.ok(seen.message, `${height}px, ${id}: what tflw said is in view`);
      // A field that is not in the answer has no line to turn red.
      assert.equal(seen.bad > 0, wrong.some((c) => c.at.some((at) => at in body)), `${id}: a failed check is red`);
    }));
  else test(`${path}: the run beside the section being read is its own, and what it says is in view`, () =>
    readDown(path, sections, async (page, { id }, height) => {
      await page.waitForFunction((id) => document.querySelector('.run.now').dataset.section === id, id);
      const seen = await page.evaluate(() => {
        const run = document.querySelector('.run.now');
        const bottom = Math.min(innerHeight, run.getBoundingClientRect().bottom);
        const red = run.querySelector('li.no span, pre .no');
        return { shown: document.querySelectorAll('.run.now').length, text: run.textContent.length, red: red === null || red.getBoundingClientRect().top < bottom, pictures: [...run.querySelectorAll('img')].every((i) => i.getBoundingClientRect().height > 100) };
      });
      assert.equal(seen.shown, 1);
      assert.ok(seen.text > 20 && seen.pictures, `${id}: there is something to see`);
      assert.ok(seen.red, `${height}px, ${id}: the reason for a failure is in view`);
    }));

  test(`${path}: on a phone the page has its text, its folds and no picture`, async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(site.base + path);
    assert.equal(await page.locator('.scroll-picture').isVisible(), false);
    const fold = page.locator('details.more').first();
    assert.equal(await fold.evaluate((d) => d.open), false);
    await fold.locator('summary').click();
    assert.equal(await fold.evaluate((d) => d.open), true);
    await page.close();
  });
}

test('a link to a special case opens its fold', async () => {
  const page = await browser.newPage();
  await page.goto(`${site.base}guide/assertions#connection-failure-assertions`);
  await page.waitForFunction(() => document.getElementById('connection-failure-assertions').closest('details').open);
  await page.close();
});

test('only what is under *When you need more* is folded, one fold to a heading', () => {
  const h = (depth, value) => ({ type: 'heading', depth, children: [{ type: 'text', value }] });
  const p = { type: 'paragraph', children: [] };
  const out = foldMore([h(2, 'First'), h(3, 'Not folded'), p, h(2, MORE), h(3, 'A'), p, p, h(3, 'B'), p, h(2, 'After'), p]);
  assert.deepEqual(out.map((n) => n.data?.hName ?? n.type), ['heading', 'heading', 'paragraph', 'heading', 'details', 'details', 'heading', 'paragraph']);
  assert.equal(out[4].children.length, 3, 'its heading and both paragraphs');
});

test('a retitled page keeps the id of its old title', () => {
  assert.deepEqual(titleFrom('Check the `answer` {#assertions-in-depth}'), { title: 'Check the answer', titleSource: 'Check the `answer`', titleId: 'assertions-in-depth' });
  assert.deepEqual(titleFrom('Plain'), { title: 'Plain', titleSource: 'Plain' });
});
