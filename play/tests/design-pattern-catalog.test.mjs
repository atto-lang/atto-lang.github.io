import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createCompiler } from '../src/compiler.js';
import { guestImports } from '../src/guest.js';
const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const profile = JSON.parse(await read('example-backend-profile.json'));
const patterns = profile.patterns;

test('all 50 pattern sources have unique explicit menu, loader, release and intent entries', async () => {
  assert.equal(patterns.length, 50);
  const names = patterns.map(p => p.name);
  assert.equal(new Set(names).size, names.length);
  assert.deepEqual((await readdir(new URL('examples/patterns/', root))).sort(), names.map(n => n+'.atto').sort());
  const [html, app, release, showcase] = await Promise.all([read('index.html'), read('src/app.js'), read('../.github/scripts/package-playground.mjs'), read('showcase/index.html')]);
  assert.deepEqual([...html.matchAll(/<option value="patterns\/([a-z-]+)"/g)].map(m => m[1]), names);
  assert.deepEqual(JSON.parse(app.match(/const PATTERN_EXAMPLES = new Set\((\[[^\n]+\])\)/)[1]), names.map(n => 'patterns/'+n));
  for (const p of patterns) {
    assert.equal(p.expect, 'unverified');
    assert.match(p.intended_return, /^-?\d+$/);
    assert.equal(typeof p.intended_stdout, 'string');
    assert.ok(p.intent.length > 20);
    assert.equal(release.split("'examples/patterns/"+p.name+".atto'").length-1, 1);
    assert.ok(!showcase.includes('patterns/'+p.name));
    const src = await read('examples/patterns/'+p.name+'.atto');
    assert.match(src, /^\/\/ DESIGN PATTERN — UNVERIFIED/);
    assert.match(src, /fnc main\(\): int/);
  }
  assert.match(app, /const verifiedExample = EXECUTABLE_PREVIEWS\.has\(linkedExample\)/);
  assert.doesNotMatch(app.match(/const EXECUTABLE_PREVIEWS[^\n]+/)[0], /patterns\//);
});

test('real pinned compiler probes every pattern; admitted guests must match intended output', async t => {
  const receipt = JSON.parse(await read(profile.receipt));
  const binary = await readFile(new URL('public/atto_compiler.wasm', root));
  assert.equal(createHash('sha256').update(binary).digest('hex'), receipt.compiler_sha256);
  const compiler = await createCompiler(binary);
  for (const p of patterns) await t.test(p.name, async sub => {
    const source = await read('examples/patterns/'+p.name+'.atto');
    const result = compiler.compile(source);
    if (!result.ok) {
      assert.equal(Object.hasOwn(result, 'wasm'), false);
      assert.match(result.diagnostics?.[0]?.message ?? '', /^E_[A-Z0-9_]+:/);
      sub.diagnostic('NOT_ADMITTED: '+result.diagnostics[0].message);
      assert.equal(compiler.compile('pub fnc main(): int { return 42; }').ok, true);
      return;
    }
    assert.ok(WebAssembly.validate(result.wasm));
    assert.deepEqual(compiler.compile(source).wasm, result.wasm);
    const module = await WebAssembly.compile(result.wasm);
    const output = {text:'',truncated:false};
    const {imports, bind} = guestImports(module, output);
    const instance = await WebAssembly.instantiate(module, imports);
    bind(instance);
    assert.equal(String(instance.exports.main()), p.intended_return);
    assert.equal(output.text, p.intended_stdout);
    assert.equal(output.truncated, false);
    sub.diagnostic('NODE_GUEST_MATCH: '+p.name+' (not browser or cross-backend qualification)');
  });
});
