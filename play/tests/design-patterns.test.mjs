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
    assert.match(source, /(?:pub )?fnc main\(\)(?::|\s*->)\s*int/);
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
        assert.ok(!catalog.baseline.must_execute.includes(entry.id) && !catalog.baseline.additional.must_execute.some(c=>c.id===entry.id) && !catalog.baseline.closure.must_execute.some(c=>c.id===entry.id) && !catalog.baseline.layout.must_execute.some(c=>c.id===entry.id), 'previously executed guest regressed: '+entry.id);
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

// Exact candidate corpus for native/backend comparison: deliberately no pass claim.
test('pattern parity ledger binds all exact source blobs and rejects unsupported backend claims', async () => {
  const ledger = catalog.parity_candidates;
  assert.equal(ledger.schema, 'atto.play.pattern-parity-candidates.v1');
  const sha = /^[a-f0-9]{40}$/;
  assert.match(ledger.source_head, sha);
  assert.match(ledger.source_tree, sha);
  assert.deepEqual(ledger.backends.map(b=>b.id).sort(), ['atto','cranelift','forge','hdl','java','js','llvm','net','realtime','rs','wasm']);
  for (const backend of ledger.backends) {
    assert.equal(backend.repository, 'atto-lang/atto-source.'+backend.id);
    assert.match(backend.candidate_commit, sha);
    assert.match(backend.candidate_tree, sha);
    assert.equal(backend.status, 'NOT_VERIFIED_FOR_PATTERNS');
  }
  assert.deepEqual(ledger.cases.map(c=>c.id), entries.map(e=>e.id));
  for (const c of ledger.cases) {
    assert.equal(c.path, 'play/examples/patterns/'+c.id+'.atto');
    const bytes = await readFile(new URL('../'+c.path, root));
    const actual = createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex');
    assert.equal(actual, c.blob, c.id+': refresh candidate pin on source change');
  }
});

test('additional historical receipt is an eight-case regression floor, not current-head proof', async () => {
  const a = catalog.baseline.additional;
  assert.equal(a.source_commit,'eb6b89d1d8637126e7c5ea6322c900087d64f9a2');
  assert.equal(a.source_tree,'c0b29a1678f4d87199df0672a4c847d81e70d367');
  assert.equal(a.workflow_run,46537588661);
  assert.deepEqual(a.must_execute.map(c=>c.id),["prototype","flyweight","iterator","functor","applicative","monad","separate-code-data","schema-as-data"]);
  assert.equal(new Set([...catalog.baseline.must_execute,...a.must_execute.map(c=>c.id)]).size,44);
  for (const c of a.must_execute) {
    const bytes=await readFile(new URL('examples/patterns/'+c.id+'.atto',root));
    assert.equal(createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex'),c.blob,c.id);
  }
});

test('closure receipt preserves the 45-case regression floor', async () => {
  const c=catalog.baseline.closure;
  assert.equal(c.source_commit,'353b3da152929bf5108697337ee6e8105a5b7242');
  assert.equal(c.source_tree,'7c4798d2c6605df69f1bb387f048c35ae3261f0d');
  assert.equal(c.workflow_run,46539216806);
  assert.deepEqual(c.must_execute,[{id:'closure',blob:'856e8423705e11788fda26011fa02aaf96bde301'}]);
  assert.equal(new Set([...catalog.baseline.must_execute,...catalog.baseline.additional.must_execute.map(x=>x.id),...c.must_execute.map(x=>x.id)]).size,45);
  const bytes=await readFile(new URL('examples/patterns/closure.atto',root));
  assert.equal(createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex'),c.must_execute[0].blob);
});

test('layout and partial application receipt preserves 49-case regression floor', async () => {
  const a=catalog.baseline.layout;
  assert.equal(a.source_commit,'46c902817b1ec0d8f51a26977f63c76fa22901d2');
  assert.equal(a.source_tree,'680c4811f5b0f5e615bd932f55788ce2908e1316');
  assert.equal(a.workflow_run,46541771819);
  assert.deepEqual(a.must_execute,[{"id":"currying","blob":"0b2f0d8986078f04597a66bc81c4258cf0bf340a"},{"id":"array-of-structs","blob":"148dfbda13884320dfb963a666e65863bfe0974e"},{"id":"struct-of-arrays","blob":"7ca19a0c42eaca4fec5643e16697939efc0f66ed"},{"id":"array-of-struct-of-arrays","blob":"fba5fd698c8b380b1fef82a1407fc81373941adb"}]);
  assert.equal(new Set([...catalog.baseline.must_execute,...catalog.baseline.additional.must_execute.map(x=>x.id),...catalog.baseline.closure.must_execute.map(x=>x.id),...a.must_execute.map(x=>x.id)]).size,49);
  for(const c of a.must_execute){const bytes=await readFile(new URL('examples/patterns/'+c.id+'.atto',root));assert.equal(createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex'),c.blob,c.id);}
});
