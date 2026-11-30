import test from 'node:test';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createCompiler } from '../src/compiler.js';
import { guestImports } from '../src/guest.js';
const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const catalog = JSON.parse(await read('pattern-catalog.json'));
const entries = catalog.groups.flatMap(g => g.patterns);
test('all 23 GoF and extended teaching examples are selectable and explicitly packaged', async () => {
  assert.equal(catalog.status, 'unverified');
  assert.equal(catalog.groups.slice(0,3).flatMap(g=>g.patterns).filter(e=>!['command-interface','observer-subject','visitor-multi-element'].includes(e.id)).length, 23);
  assert.equal(entries.length, 68);
  assert.equal(catalog.baseline.must_execute.length, 36);
  assert.equal(new Set(catalog.baseline.must_execute).size, 36);
  assert.ok(catalog.baseline.must_execute.every(id => entries.some(e=>e.id===id)));
  const ids = entries.map(e=>e.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual((await readdir(new URL('examples/patterns/', root))).sort(), ids.map(id=>id+'.atto').sort());
  const [html, app, release] = await Promise.all([read('index.html'), read('src/app.js'), read('../.github/scripts/package-playground.mjs')]);
  const declared = app.match(/const PATTERN_EXAMPLES = new Set\((\[[^\n]+\])\)/);
  assert.ok(declared);
  assert.deepEqual(JSON.parse(declared[1]), ids.map(id=>'patterns/'+id));
  assert.deepEqual([...html.matchAll(/<option value="patterns\/([a-z0-9-]+)"/g)].map(m=>m[1]),ids);
  const executable = JSON.parse(app.match(/const EXECUTABLE_PREVIEWS = new Set\((\[[^\n]+\])\)/)[1]);
  for (const entry of entries) {
    assert.match(entry.id, /^[a-z0-9-]+$/);
    assert.ok(!executable.includes('patterns/'+entry.id));
    const path = 'examples/patterns/'+entry.id+'.atto';
    assert.equal(release.split("'"+path+"'").length-1,1);
    const source = await read(path);
    assert.match(source, /^\/\/ DESIGN PATTERN — unverified teaching example/);
    assert.match(source, /pub fnc main\(\): int/);
    assert.ok(source.includes(entry.description));
  }
  assert.match(app, /const verifiedExample = EXECUTABLE_PREVIEWS\.has\(linkedExample\)/);
});
test('try every pattern with the real pinned compiler; check accepted guests and report rejections', async t => {
  const binary = await readFile(new URL('public/atto_compiler.wasm', root));
  const receipt = JSON.parse(await read('public/atto_compiler.receipt.json'));
  assert.equal(createHash('sha256').update(binary).digest('hex'), receipt.compiler_sha256);
  assert.equal(receipt.compiler_sha256, catalog.baseline.compiler_sha256, 'requalify the baseline when changing compiler');
  const compiler = await createCompiler(binary);
  for (const entry of entries) {
    await t.test(entry.id, async sub => {
      const source = await read('examples/patterns/'+entry.id+'.atto');
      const result = compiler.compile(source);
      if (!result.ok) {
        assert.ok(!catalog.baseline.must_execute.includes(entry.id), 'previously executed guest regressed: '+entry.id);
        assert.equal(Object.hasOwn(result,'wasm'),false);
        assert.match(result.diagnostics?.[0]?.message ?? '', /^E_[A-Z0-9_]+:/);
        assert.ok(result.diagnostics[0].line >= 1 && result.diagnostics[0].column >= 1);
        assert.ok(compiler.compile('pub fnc main(): int { return 42; }').ok, 'compiler must recover after rejection');
        sub.diagnostic('NOT_QUALIFIED: '+result.diagnostics[0].message);
        return;
      }
      assert.ok(WebAssembly.validate(result.wasm));
      assert.deepEqual(compiler.compile(source).wasm,result.wasm,'deterministic guest bytes');
      const module = await WebAssembly.compile(result.wasm);
      const output = {text:'',truncated:false};
      const {imports,bind} = guestImports(module,output);
      const instance = await WebAssembly.instantiate(module,imports);
      bind(instance);
      assert.equal(String(instance.exports.main()),String(entry.expected));
      assert.equal(output.text,entry.stdout);
      assert.equal(output.truncated,false);
      sub.diagnostic('EXECUTED_GUEST: '+entry.expected);
    });
  }
});
