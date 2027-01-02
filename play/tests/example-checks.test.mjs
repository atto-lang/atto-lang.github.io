import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { exampleProjects } from '../create/project-examples.js';
import { cases } from '../scripts/check-cases.mjs';
import { checkExample, matchesResult } from '../src/example-checks.js';
import { ASSETS } from '../../.github/scripts/package-playground.mjs';

test('the browser checker lists exactly the execution oracles with no duplicate or missing assets', async () => {
  const rows = JSON.parse(await readFile(new URL('../src/check-cases.json', import.meta.url)));
  assert.deepEqual(rows, await cases(), 'Regenerate with node scripts/check-cases.mjs');
  assert.equal(new Set(rows.map(([name]) => name)).size, rows.length);
  for (const [name, value, stdout] of rows) {
    assert.ok(ASSETS.includes('examples/' + name + '.atto'), name);
    assert.match(value, /^-?\d+$/);
    assert.equal(typeof stdout, 'string');
  }
});

test('the checker rejects a diagnostic, wrong output, truncated output and runtime failure', async () => {
  for (const result of [{ok:false, message:'trap'}, {ok:true, value:'8', stdout:''},
    {ok:true, value:'9', stdout:'bad'}, {ok:true, value:'9', stdout:'', truncated:true}]) {
    const task = {request: async (_, input) => input.files ? {ok:true, wasm:[]} : result};
    assert.notEqual(await checkExample(task, 'source', ['example','9',''], true), 'Pass');
  }
  let calls = 0;
  const task = {request: async () => { calls++; return {ok:false, diagnostics:[{message:'syntax error'}]}; }};
  assert.equal(await checkExample(task, 'source', ['example','9',''], false), 'syntax error');
  assert.equal(calls, 1);
});

test('Play and Create use explicit updates and imperative do', async () => {
  function check(name, source) {
    const code = source.replace(/"(?:\\.|[^"\\])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ');
    assert.doesNotMatch(code, /\bset\s+[A-Za-z_]\w*\s*=(?![=>])/, name);
    assert.doesNotMatch(code, /(?:^|[;{}]|\b(?:do|else)\b)\s*[A-Za-z_]\w*\s*=(?![=>])/m, name);
    assert.doesNotMatch(code, /\bthen\s+(?:return|set|break|continue|throw)\b/, name);
    // A constructor initializes its own fields. Keep other assignments visible.
    const updates = code.replace(/\bconstructor\s*\([^)]*\)\s*\{[^{}]*\}/g,
      body => body.replace(/\bself\.\w+\s*=(?![=>])/g, ' '));
    assert.doesNotMatch(updates, /(?:\b\w+|\])\.\w+\s*=(?![=>])|\]\s*=(?![=>])/, name);
    assert.doesNotMatch(updates, /\+\+|--|[-+*/]=/, name);
  }
  const dir = new URL('../examples/', import.meta.url);
  for (const name of await readdir(dir, {recursive:true})) {
    if (name.endsWith('.atto')) check(name, await readFile(new URL(name, dir), 'utf8'));
  }
  for (const {id, files} of exampleProjects) {
    for (const [name, source] of files) check(id + '/' + name, source);
  }
});

test('filter results by topic, library, failing editor and diagnostic kind', () => {
  const row = {title: 'labs/read Loan • read range', layers: ['core','alloc'], results: ['pass', 'compiler']};
  const show = options => matchesResult(row, {query: '', ...options});
  assert.ok(show({query: ' LOAN ', layer:'alloc', result:'create', diagnostic:'compiler'}));
  assert.ok(show({result:'failed'}));
  for (const options of [{layer:'none'}, {layer:'std'}, {query:'missing'}, {result:'play'}, {result:'pass'}, {diagnostic:'runtime'}])
    assert.equal(show(options), false);
  row.results = ['pending','pending'];
  assert.ok(show({result:'pending'}));
  assert.equal(show({result:'failed'}), false);
  row.results = ['pass','pass'];
  row.layers = [];
  assert.ok(show({result:'pass', layer:'none'}));
});

test('runnable companions only link diagnostic previews to real lab entries', async () => {
  const root = new URL('../', import.meta.url);
  const app = await readFile(new URL('src/app.js', root), 'utf8');
  const profile = JSON.parse(await readFile(new URL('example-backend-profile.json', root)));
  const diagnostic = new Set(profile.preview.filter(p => p.expect !== 'exec').map(p => 'preview/' + p.name));
  const runnable = new Set((await cases()).map(([id]) => id));
  const pairs = [...app.matchAll(/\['(preview\/[\w-]+)', '(labs\/[\w-]+)'\]/g)];
  assert.equal(pairs.length, 27);
  assert.equal(new Set(pairs.map(p => p[1])).size, pairs.length);
  for (const [, preview, lab] of pairs) {
    assert.ok(diagnostic.has(preview), preview);
    assert.ok(runnable.has(lab), lab);
  }
});

test('runnable Result and Option examples mark new payload bindings explicitly', async () => {
  for (const [name] of await cases()) {
    const source = await readFile(new URL('../examples/' + name + '.atto', import.meta.url), 'utf8');
    const code = source.replace(/"(?:\\.|[^"\\])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ');
    assert.doesNotMatch(code, /\bon\s+(?:Ok|Err|Some)\s*\.?\s*\(\s*[a-zA-Z]\w*\s*\)/,
      name + ' needs .(-> name) for a new binding');
  }
});
