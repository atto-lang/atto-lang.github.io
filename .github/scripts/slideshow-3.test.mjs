import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { Script } from 'node:vm';
import { PUBLICATION_ASSETS, MAX_ASSET_BYTES } from './package-playground.mjs';

const read = name => readFileSync(new URL('../../slideshow-3/' + name, import.meta.url), 'utf8');
const html = read('index.html');
const css = read('slideshow.css');
const js = read('slideshow.js');

test('slideshow-3 is an exact allowlisted asset set', () => {
  const assets = PUBLICATION_ASSETS.filter(x => x.startsWith('slideshow-3/'));
  assert.deepEqual(assets, ['slideshow-3/index.html', 'slideshow-3/slideshow.css', 'slideshow-3/slideshow.js']);
  for (const name of assets) {
    const size = statSync(new URL('../../' + name, import.meta.url)).size;
    assert.ok(size > 0 && size <= MAX_ASSET_BYTES, name + ' size ' + size);
  }
});

test('slides are numbered, labelled and match the footer', () => {
  const ids = [...html.matchAll(/<section id="slide-([0-9]+)"/g)].map(m => Number(m[1]));
  assert.ok(ids.length > 1);
  assert.deepEqual(ids, ids.map((_, i) => i + 1));
  for (const i of ids) {
    assert.ok(html.includes('aria-labelledby="title-' + i + '"'));
    assert.ok(html.includes('<h1 id="title-' + i + '" tabindex="-1">'));
    assert.ok(html.includes('ATTO / ' + String(i).padStart(2, '0') + ' '));
  }
  assert.ok(html.includes('>1 / ' + ids.length + '</output>'));
  assert.ok(html.includes('max="' + ids.length + '"'));
});

test('the agenda topics are present', () => {
  for (const phrase of ['Happy New Year', 'Gemini account', 'actors can only help', 'borrow checking easier and faster', 'super state machines', 'projected, not measured',
    'https://www.linkedin.com/company/atto-foundation/', 'gha-indie-worker', 'bretelle-co', 'cloudflared',
    'Spectre', 'href="/quiz/"', 'More things to work on']) assert.ok(html.includes(phrase), phrase);
});

test('every compile time bar adds up to 100% and matches the table', () => {
  const bars = [...html.matchAll(/<div class="bar" role="img" aria-label="([^"]+)">(.*?)<\/div>/g)];
  assert.equal(bars.length, 6);
  const rows = [...html.matchAll(/<tr><th scope="row">[^<]+<\/th>((?:<td>(?:[0-9]+%|–)<\/td>){6})<\/tr>/g)].map(m => [...m[1].matchAll(/<td>(?:([0-9]+)%|–)</g)].map(x => x[1] && Number(x[1])));
  assert.equal(rows.length, 8);
  bars.forEach(([, label, body], i) => {
    const spoken = [...label.matchAll(/ ([0-9]+)%/g)].map(m => Number(m[1]));
    assert.deepEqual(spoken, rows.map(r => r[i]).filter(x => x !== undefined));
    assert.equal(spoken.reduce((a, b) => a + b), 100);
    const drawn = [...body.matchAll(/class="t-[a-z]+ w([0-9]+)/g)].map(m => Number(m[1]));
    assert.deepEqual(drawn, spoken.filter(Boolean));
    for (const width of drawn) assert.ok(css.includes('.bar .w' + width + ' { flex-grow: ' + width + '; }'));
  });
});

test('the public page does not expose machine details or email addresses', () => {
  assert.doesNotMatch(html, /127\.0\.0\.1|localhost|\/Users\/|tunnel: |trycloudflare/i);
  assert.doesNotMatch(html, /[\w.+-]+@[\w-]+\.\w/);
});

test('the page keeps the release security boundary', () => {
  assert.match(html, /default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'/);
  assert.equal([...html.matchAll(/<script\b/gi)].length, 1);
  assert.doesNotMatch(html, /\sstyle=|<[^>]+\bon[a-z]+\s*=|<iframe\b|<object\b|<embed\b|javascript\s*:/i);
  assert.doesNotMatch(css, /@import\b|url\s*\(/i);
  assert.doesNotMatch(js, /\beval\s*\(|\bFunction\s*\(|\bfetch\s*\(|XMLHttpRequest|WebSocket|innerHTML\s*=|document\.write|\bimport\s*\(/);
  assert.ok(Buffer.byteLength(js) <= 16384);
  assert.doesNotThrow(() => new Script(js, { filename: 'slideshow-3/slideshow.js' }));
});
