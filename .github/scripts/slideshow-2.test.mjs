import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { Script } from 'node:vm';
import { PUBLICATION_ASSETS, MAX_ASSET_BYTES } from './package-playground.mjs';

const read = name => readFileSync(new URL('../../slideshow-2/' + name, import.meta.url), 'utf8');
const html = read('index.html');
const css = read('slideshow.css');
const js = read('slideshow.js');

test('slideshow-2 is an exact allowlisted asset set', () => {
  assert.deepEqual(PUBLICATION_ASSETS.filter(x => x.startsWith('slideshow-2/')), [
    'slideshow-2/index.html', 'slideshow-2/slideshow.css', 'slideshow-2/slideshow.js'
  ]);
  for (const name of PUBLICATION_ASSETS.filter(x => x.startsWith('slideshow-2/'))) {
    const size = statSync(new URL('../../' + name, import.meta.url)).size;
    assert.ok(size > 0 && size <= MAX_ASSET_BYTES, name + ' size ' + size);
  }
});

test('seventeen uniquely numbered, labelled slides with matching footer', () => {
  const ids = [...html.matchAll(/<section id="slide-([0-9]+)"/g)].map(m => Number(m[1]));
  assert.deepEqual(ids, Array.from({ length: 17 }, (_, i) => i + 1));
  for (const i of ids) {
    assert.match(html, new RegExp('aria-labelledby="title-' + i + '"'));
    assert.match(html, new RegExp('<h1 id="title-' + i + '" tabindex="-1">'));
    assert.match(html, new RegExp('ATTO / ' + String(i).padStart(2, '0')));
  }
  assert.match(html, /<output id="count" aria-live="polite">1 \/ 17<\/output>/);
  assert.match(html, /max="17"/);
});

test('slide 2 explains why Deno Deploy could not succeed, honestly', () => {
  const deno = html.slice(html.indexOf('id="slide-2"'), html.indexOf('id="slide-3"'));
  assert.match(deno, /Deno Deploy/);
  assert.match(deno, /April 2027/);
  assert.match(deno, /deno\.com\/blog\/cloudflare/);
  assert.match(deno, /design target/);
  assert.match(deno, /TenantVMs/);
  assert.match(deno, /Hot deploy/);
});

test('slide 4 assigns every developer to two compilers, first names only', () => {
  const assign = html.slice(html.indexOf('id="slide-4"'), html.indexOf('id="slide-5"'));
  const devs = ['Abishek', 'Anas A.', 'Anton FS', 'Kirtika G.', 'Ganesh B.', 'Marcell W.', 'Muzzamil H.', 'Qasim H.'];
  for (const dev of devs) assert.match(assign, new RegExp(dev.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  for (const repo of ['rs', 'llvm', 'cranelift', 'java', 'net', 'js', 'rust', 'forge'])
    assert.match(assign, new RegExp('github\\.com/atto-lang/atto-source\\.' + repo + '"'));
  assert.equal([...assign.matchAll(/<tr><th scope="row">/g)].length, 8);
  // No personal email addresses and no full names on the public page.
  assert.doesNotMatch(html, /@gmail\.com/i);
  for (const full of ['Abhishek', 'Anas Achouri', 'Force Security', 'G Kirtika', 'Ganesh Kumar B', 'Marcell Winkler', 'Muzzamil Hissan', 'Qasim Hassan'])
    assert.doesNotMatch(html, new RegExp(full));
  // Slide 7 repeats the lead -> support cycle.
  const eight = html.slice(html.indexOf('id="slide-7"'), html.indexOf('id="slide-8"'));
  assert.match(eight, /Abishek → Qasim H\./);
  assert.match(eight, /Qasim H\. → Muzzamil H\./);
});

test('part 2 covers evidence, ownership, hot deploy, TenantVMs, agents, CI and rotation', () => {
  for (const phrase of ['Evidence, not vibes', 'Ownership in practice', 'The smallest hot-deploy demo',
    'TenantVMs, honestly', 'Agents &amp; models, routed', "CI that doesn't run out",
    'Weekly demo. Monthly rotation.'])
    assert.match(html, new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(html, /NOT EXECUTED/);
  assert.match(html, /worker\.send\(42\)/);
  assert.match(html, /val conn = take! socket;/);
  assert.match(html, /atto-compilers-parity-testing/);
});

test('CSP and local-only JS and CSS retain the release boundary', () => {
  assert.match(html, /default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'/);
  assert.equal([...html.matchAll(/<script\b/gi)].length, 1);
  assert.match(html, /<script src="\.\/slideshow\.js" defer><\/script>/);
  assert.doesNotMatch(html, /\sstyle=|<[^>]+\bon[a-z]+\s*=|<iframe\b|<object\b|<embed\b|javascript\s*:/i);
  assert.doesNotMatch(css, /@import\b|url\s*\(/i);
  assert.doesNotMatch(js, /\beval\s*\(|\bFunction\s*\(|\bfetch\s*\(|XMLHttpRequest|WebSocket|innerHTML\s*=|document\.write|\bimport\s*\(/);
  assert.ok(Buffer.byteLength(js) <= 16384);
  assert.doesNotThrow(() => new Script(js, { filename: 'slideshow-2/slideshow.js' }));
  assert.match(css, /@media print/);
  assert.match(css, /prefers-reduced-motion/);
});
