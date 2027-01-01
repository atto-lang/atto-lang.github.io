/** The four slide decks under a real keyboard, and links to one slide.
 * The checks in .github/scripts drive these scripts through a fake DOM. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { ENGINES, launch, startSite } from './harness.mjs';

// No slide totals here: decks gain and lose slides, so each test counts what the
// page contains and holds the page's own counter to that.
const DECKS = [
  { path: '/deck/', slides: '.slide[data-slide]', counter: '.slide-count', previous: '#previous', next: '#next', hash: n => '#/' + n },
  { path: '/slideshow/', slides: 'main section', counter: '#count', previous: '#prev', next: '#next', hash: n => '#slide-' + n },
  { path: '/slideshow-2/', slides: 'main section', counter: '#count', previous: '#prev', next: '#next', hash: n => '#slide-' + n },
  { path: '/slideshow-3/', slides: 'main section', counter: '#count', previous: '#prev', next: '#next', hash: n => '#slide-' + n }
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

/** Open a deck and count its slides. */
async function open(t, engine, deck, hash = '', viewport = { width: 1280, height: 800 }) {
  const browser = await launch(engine);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport });
  await page.goto(site.base + deck.path + hash);
  const total = await page.locator(deck.slides).count();
  assert.ok(total > 1, deck.path + ' has slides');
  return { page, total };
}

for (const engine of ENGINES) for (const deck of DECKS) {
  test(engine + ' ' + deck.path + ': Next and Previous reach every slide, and the counter agrees', async t => {
    const { page, total } = await open(t, engine, deck);
    const check = async slide => {
      await expectSlide(page, deck, slide);
      const counter = (await page.locator(deck.counter).textContent()).match(/\d+/g).map(Number);
      assert.deepEqual(counter, [slide, total], deck.path + ' counter');
      const text = await page.locator(deck.slides).nth(slide - 1).innerText();
      assert.notEqual(text.trim(), '', deck.path + ' slide ' + slide + ' is blank');
    };
    assert.ok(await page.locator(deck.previous).isDisabled(), 'nothing before the first slide');
    for (let slide = 1; slide < total; slide++) { await check(slide); await page.click(deck.next); }
    await check(total);
    assert.ok(await page.locator(deck.next).isDisabled(), 'nothing after the last slide');
    for (let slide = total; slide > 1; slide--) { await page.click(deck.previous); await expectSlide(page, deck, slide - 1); }
  });

  test(engine + ' ' + deck.path + ': arrow keys, Home and End move without wrapping', async t => {
    const { page, total } = await open(t, engine, deck);
    for (const [key, slide] of [['ArrowLeft', 1], ['ArrowRight', 2], ['End', total], ['ArrowRight', total],
      ['ArrowLeft', total - 1], ['Home', 1]]) {
      await page.keyboard.press(key);
      await expectSlide(page, deck, slide, 'after ' + key);
    }
  });

  test(engine + ' ' + deck.path + ': a link to one slide opens it, and reload keeps it', async t => {
    const { page, total } = await open(t, engine, deck, deck.hash(2));
    await expectSlide(page, deck, 2);
    await page.keyboard.press('End');
    await expectSlide(page, deck, total);
    await page.reload();
    await expectSlide(page, deck, total, 'after reload');
    for (const [wrong, slide] of [['#nonsense', 1], [deck.hash(0), 1], [deck.hash(99), total]]) {
      await page.goto('about:blank');
      await page.goto(site.base + deck.path + wrong);
      await expectSlide(page, deck, slide, 'for ' + wrong);
    }
  });
}

for (const engine of ENGINES) {
  test(engine + ' /slideshow-3/: Space opens a quiz answer and stays on the slide', async t => {
    const deck = DECKS.find(d => d.path === '/slideshow-3/');
    const { page } = await open(t, engine, deck);
    const answers = page.locator('main details');
    assert.ok(await answers.count() > 0);
    const slide = await answers.first().evaluate(node =>
      [...document.querySelectorAll('main section')].indexOf(node.closest('section')) + 1);
    for (let i = 1; i < slide; i++) await page.click(deck.next);
    await expectSlide(page, deck, slide);
    await answers.first().locator('summary').focus();
    await page.keyboard.press('Space');
    assert.ok(await answers.first().evaluate(node => node.open), 'answer opens');
    await expectSlide(page, deck, slide, 'after Space');
  });
}

for (const deck of DECKS) for (const [name, viewport] of [
  ['a laptop', { width: 1280, height: 800 }], ['a phone', { width: 375, height: 800 }]]) {
  test(deck.path + ': no slide is wider than ' + name, async t => {
    const { page, total } = await open(t, ENGINES[0], deck, '', viewport);
    const wide = [];
    for (let slide = 1; slide <= total; slide++) {
      await expectSlide(page, deck, slide);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 0) wide.push('slide ' + slide + ' by ' + over + 'px');
      await page.keyboard.press('ArrowRight');
    }
    assert.deepEqual(wide, []);
  });
}
