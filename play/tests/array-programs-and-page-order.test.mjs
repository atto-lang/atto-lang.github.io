import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createCompiler } from '../src/compiler.js';
import { describePanic, guestImports } from '../src/guest.js';

const read = path => readFile(new URL('../' + path, import.meta.url));
const compiler = await createCompiler(await read('public/atto_compiler.wasm'));

async function run(source) {
  const result = compiler.compile(source);
  assert.equal(result.ok, true, JSON.stringify(result.diagnostics));
  const module = await WebAssembly.compile(result.wasm);
  const out = { text: '', truncated: false };
  const { imports, bind } = guestImports(module, out);
  const instance = await WebAssembly.instantiate(module, imports);
  bind(instance);
  try { instance.exports.main(); } catch (error) { return { module, text: out.text, error: describePanic(instance, error) }; }
  return { module, text: out.text };
}
const program = (index, body) => `fnc selector(): int { return ${index}; }
pub fnc main(): void {
  val Array<int> slots = [11, 22, 33];
  val int index = selector();
  ${body}
  return;
}`;

test('an array program with the compiler test entry runs', async () => {
  const write = 'slots[index] = 42; stdio.println(slots[0]); stdio.println(slots[index]); stdio.println(slots[2]);';
  const { module, text, error } = await run(program(1, write));
  assert.ok(WebAssembly.Module.exports(module).some(e => e.name === '__atto_sequence_run'), 'the program no longer covers the test entry');
  assert.equal(error, undefined);
  assert.equal(text, '11\n42\n33\n');
});

test('a bad index stops an array program with a clear message', async () => {
  for (const index of ['3', '-1', '4294967296']) {
    const { text, error } = await run(program(index, 'stdio.println(slots[index]);'));
    assert.equal(error, 'E_PANIC: array index out of range', index);
    assert.equal(text, '');
  }
});

test('an export that the page does not know is still refused', async () => {
  // (module (func (export "main") (result i64) i64.const 0) (func (export "extra")))
  const bytes = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 8, 2, 96, 0, 1, 126, 96, 0, 0, 3, 3, 2, 0, 1,
    7, 16, 2, 4, 109, 97, 105, 110, 0, 0, 5, 101, 120, 116, 114, 97, 0, 1, 10, 9, 2, 4, 0, 66, 0, 11, 2, 0, 11]);
  const module = await WebAssembly.compile(bytes);
  assert.throws(() => guestImports(module, { text: '', truncated: false }), /Guest export contract mismatch/);
});

test('an error that nothing catches is named', async () => {
  const { error } = await run('pub fnc main(): int { throw! new Error("no"); }');
  assert.equal(error, 'E_UNCAUGHT: an error was thrown and nothing caught it');
});

test('Run comes before the code, and programs that run come before previews', async () => {
  const html = String(await read('index.html'));
  const at = text => { const i = html.indexOf(text); assert.ok(i >= 0, text); return i; };
  assert.ok(at('id="run"') < at('id="source"'));
  assert.ok(at('id="source"') < at('id="enable-recovery"'));
  const picker = html.split('<select id="example">')[1].split('</select>')[0];
  const labels = [...picker.matchAll(/<optgroup label="([^"]+)"/g)].map(match => match[1]);
  const preview = labels.findIndex(label => label.includes('syntax only'));
  assert.ok(labels.slice(0, preview).some(label => label.startsWith('Design patterns')));
  assert.ok(labels.slice(preview).every(label => /syntax only|Saved/.test(label)), labels.join(', '));
});

test('the showcase link gives the number of programs in the showcase', async () => {
  const html = String(await read('index.html')), showcase = String(await read('showcase/index.html'));
  const programs = showcase.split('<article').length - 1;
  const shown = html.match(/(\d+) tested browser programs/);
  assert.equal(Number(shown?.[1]), programs);
  const home = String(await read('../index.html'));
  const stated = [...home.matchAll(/(\d+) runnable browser program/g)].map(m => Number(m[1]));
  assert.ok(stated.length > 0);
  assert.deepEqual(stated, stated.map(() => programs));
});
