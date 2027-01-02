// Run with node scripts/verify-examples.mjs > report.json. This is a Node
// execution of the browser compiler and guest runtime, separate from Chromium.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createCompiler } from '../src/compiler.js';
import { COMPILER_SHA256, COMPILER_BYTES } from '../src/compiler-pin.js';
import { executeProgram } from '../tests/program-harness.mjs';
import { cases } from './check-cases.mjs';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const bytes = await readFile(new URL('public/atto_compiler.wasm', root));
const digest = createHash('sha256').update(bytes).digest('hex');
assert.equal(bytes.length, COMPILER_BYTES);
assert.equal(digest, COMPILER_SHA256);
const checks = JSON.parse(await read('src/check-cases.json'));
assert.deepEqual(checks, await cases(), 'Regenerate the published check list');
assert.ok(checks.length && checks.length === new Set(checks.map(([id]) => id)).size);
const compiler = await createCompiler(bytes);
const results = [];
for (const [name, value, stdout] of checks) {
  const source = await read('examples/' + name + '.atto');
  for (const mode of ['file', 'project']) {
    const result = { name, mode, passed: false };
    const start = performance.now();
    try {
      const built = mode === 'file' ? compiler.compile(source) : compiler.compileProject([['main.atto', source]], 0);
      const compiled = performance.now();
      result.compileMs = Math.round(compiled - start);
      assert.ok(built.ok, JSON.stringify(built.diagnostics));
      assert.ok(WebAssembly.validate(built.wasm));
      const output = await executeProgram(built.wasm);
      result.executeMs = Math.round(performance.now() - compiled);
      assert.deepEqual(output, { return: value, stdout });
      result.passed = true;
    } catch (error) {
      result.error = error.message;
      process.exitCode = 1;
    }
    results.push(result);
  }
}
const passed = results.filter(result => result.passed).length;
console.log(JSON.stringify({ host: 'node', compilerSha256: digest, passed, total: results.length, results }, null, 2));
