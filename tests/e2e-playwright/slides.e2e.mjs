/** The three slide decks under a real keyboard, and links to one slide.
 * The checks in .github/scripts drive these scripts through a fake DOM. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { ENGINES, launch, startSite } from './harness.mjs';

const DECKS = [
  { path: '/deck/', slides: '.slide[data-slide]', count: 11, hash: n => '#/' + n },
  { path: '/slideshow/', slides: 'main section', count: 20, hash: n => '#slide-' + n },
  { path: '/slideshow-2/', slides: 'main section', count: 23, hash: n => '#slide-' + n }
];
let site;
before(async () => { site = await startSite(); });
after(async () => { await site?.close(); });

/** Wait until exactly this slide is on screen. /deck/ switches on hashchange, which is asynchronous. */
async function expectSlide(page, deck, wanted, why = '') {
  const shown = () => page.locator(deck.slides).evaluateAll(nodes => nodes
    .map((node, index) => node.checkVisibility() ? index + 1 : 0).filter(Boolean));
  let last;
  for (const until = Date.now() + 5_000; Date.now() < until; await page.waitForTimeout(25)) {
    last = await shown();
    if (last.length === 1 && last[0] === wanted) return;
  }
  assert.fail(deck.path + ' should show slide ' + wanted + ', shows ' + JSON.stringify(last) + ' ' + why);
}

for (const engine of ENGINES) for (const deck of DECKS) {
  test(engine + ' ' + deck.path + ': arrow keys reach every slide in order and stop at the ends', async t => {
    const browser = await launch(engine);
    t.after(() => browser.close());
    const page = await browser.newPage();
    await page.goto(site.base + deck.path);
    assert.equal(await page.locator(deck.slides).count(), deck.count);
    for (let slide = 1; slide <= deck.count; slide++) {
      await expectSlide(page, deck, slide);
      await page.keyboard.press('ArrowRight');
    }
    await expectSlide(page, deck, deck.count, 'no wrap past the last slide');
    await page.keyboard.press('ArrowLeft');
    await expectSlide(page, deck, deck.count - 1);
    await page.keyboard.press('Home');
    await expectSlide(page, deck, 1);
    await page.keyboard.press('ArrowLeft');
    await expectSlide(page, deck, 1, 'no wrap before the first slide');
    await page.keyboard.press('End');
    await expectSlide(page, deck, deck.count);
  });

  test(engine + ' ' + deck.path + ': a link to one slide opens it, and reload keeps it', async t => {
    const browser = await launch(engine);
    t.after(() => browser.close());
    const page = await browser.newPage();
    await page.goto(site.base + deck.path + deck.hash(5));
    await expectSlide(page, deck, 5);
    await page.keyboard.press('ArrowRight');
    await page.reload();
    await expectSlide(page, deck, 6);
    for (const [wrong, slide] of [['#nonsense', 1], [deck.hash(0), 1], [deck.hash(99), deck.count]]) {
      await page.goto('about:blank');
      await page.goto(site.base + deck.path + wrong);
      await expectSlide(page, deck, slide, 'for ' + wrong);
    }
  });
}
