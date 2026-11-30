import test from 'node:test';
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
  assert.equal(catalog.groups.slice(0,3).flatMap(g=>g.patterns).length, 23);
  assert.equal(entries.length, 64);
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
  const compiler = await createCompiler(await readFile(new URL('public/atto_compiler.wasm', root)));
  for (const entry of entries) {
    await t.test(entry.id, async sub => {
      const source = await read('examples/patterns/'+entry.id+'.atto');
      const result = compiler.compile(source);
      if (!result.ok) {
        assert.equal(Object.hasOwn(result,'wasm'),false);
        assert.match(result.diagnostics?.[0]?.message ?? '', /^E_[A-Z0-9_]+:/);
        sub.diagnostic('NOT_QUALIFIED: '+result.diagnostics[0].message);
        return;
      }
      assert.ok(WebAssembly.validate(result.wasm));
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
