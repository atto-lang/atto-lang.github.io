import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createCompiler } from '../src/compiler.js';

test('bounded pointer showcase aliases execute and handle printing produces no guest', async () => {
  const source = await readFile(new URL('../examples/preview/pointers.atto', import.meta.url), 'utf8');
  const compiler = await createCompiler(await readFile(new URL('../public/atto_compiler.wasm', import.meta.url)));
  const canonical = compiler.compile(source);
  assert.equal(canonical.ok, true, JSON.stringify(canonical.diagnostics));
  const bang = source.replace('rt ref value', 'ref! value')
    .replace('rt deref ptr', 'deref! ptr').replace('rt unref ptr', 'unref! ptr');
  const mixed = bang.replace('unref! ptr;', 'rt unref ptr;');
  assert.notEqual(bang, source);
  assert.notEqual(mixed, bang);
  for (const variant of [source, bang, mixed]) {
    const result = compiler.compile(variant);
    assert.equal(result.ok, true, JSON.stringify(result.diagnostics));
    assert.ok(WebAssembly.validate(result.wasm));
    assert.deepEqual(result.wasm, canonical.wasm);
    const guest = await WebAssembly.compile(result.wasm);
    assert.deepEqual(WebAssembly.Module.imports(guest), []);
    const instance = await WebAssembly.instantiate(guest, {});
    assert.equal(instance.exports.main(), 42n);
  }

  const reported = [
    '// LANGUAGE PREVIEW — compiles and runs in this browser playground.',
    '// Runs on the pinned Rust/Wasm compiler; Java/LLVM parity is not claimed.',
    '// Typed pointers; no * or & pointer syntax.',
    'pub fnc main(): int {',
    '  let value: int = 42;',
    '  val Pointer<int> ptr = ref! value;',
    '  stdio.println(ptr);',
    '  val answer = deref! ptr;',
    '  rt unref ptr;',
    '  return answer;',
    '}'
  ].join('\n');
  const rejected = compiler.compile(reported);
  assert.equal(rejected.ok, false);
  assert.equal(Object.hasOwn(rejected, 'wasm'), false);
  assert.match(rejected.diagnostics?.[0]?.message ?? '', /^E_POINTER_PROFILE:/);
  assert.equal(rejected.diagnostics[0].line, 7);
  assert.equal(rejected.diagnostics[0].column, 3);
  const recovered = compiler.compile(mixed);
  assert.equal(recovered.ok, true, JSON.stringify(recovered.diagnostics));
  assert.deepEqual(recovered.wasm, canonical.wasm);
});
