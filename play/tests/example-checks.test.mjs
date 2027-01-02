import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { cases } from '../scripts/check-cases.mjs';
import { checkExample } from '../src/example-checks.js';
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

test('published examples use set for rebinding and do for imperative return branches', async () => {
  const dir = new URL('../examples/', import.meta.url);
  for (const name of await readdir(dir, {recursive:true})) {
    if (!name.endsWith('.atto')) continue;
    const source = await readFile(new URL(name, dir), 'utf8');
    const code = source.replace(/"(?:\\.|[^"\\])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ');
    assert.doesNotMatch(code, /\bset\s+[A-Za-z_]\w*\s*=(?![=>])/, name);
    assert.doesNotMatch(code, /^\s*[A-Za-z_]\w*\s*=(?![=>])/m, name);
    assert.doesNotMatch(code, /\bthen\s+(?:return|set)\b/, name);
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
