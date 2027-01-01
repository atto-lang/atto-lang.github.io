// Canonical language contracts are NOT equivalent to the pinned public Wasm ABI.
// This is a source-to-guest release blocker, not a host-JS arithmetic oracle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createCompiler } from '../src/compiler.js';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

test('checked division runs with a proven divisor in both editor APIs', async () => {
  const [source, html, app, profileText, release, canonicalTrap, legacyTrap] = await Promise.all([
    read('examples/preview/checked-arithmetic-division.atto'),
    read('index.html'), read('src/app.js'), read('example-backend-profile.json'),
    read('../.github/scripts/package-playground.mjs'),
    read('examples/preview/trap-result.atto'),
    read('examples/preview/trap.atto')
  ]);
  const profile = JSON.parse(profileText);
  const key = 'checked-arithmetic-division';
  assert.equal(profile.preview.filter(p => p.name === key).length, 1);
  assert.deepEqual(profile.preview.find(p => p.name === key), {name: key, expect: 'exec', return: '42', stdout: ''});
  const registered = JSON.parse(app.match(/const PREVIEW_EXAMPLES = new Set\((\[[^\n]+\])\)/)[1]);
  const executable = JSON.parse(app.match(/const EXECUTABLE_PREVIEWS = new Set\((\[[^\n]+\])\)/)[1]);
  assert.equal(registered.filter(p => p === 'preview/' + key).length, 1);
  assert.ok(executable.includes('preview/' + key));
  assert.equal(html.split('value="preview/' + key + '"').length - 1, 1);
  assert.equal(release.split("'examples/preview/" + key + ".atto'").length - 1, 1);
  assert.match(source, /^\/\/ LANGUAGE PREVIEW — compiles and runs/);
  assert.match(source, /return Integer\.div_trunc\(numerator, 2\);/);
  assert.match(source, /return Integer\.div_trunc\(numerator \+ 1, 2\);/);
  assert.match(source, /val positive: int = half\(5\)/);
  assert.match(source, /val negative: int = half\(-5\)/);
  const compiler = await createCompiler(await readFile(new URL('public/atto_compiler.wasm', root)));
  for (const compile of [s => compiler.compile(s), s => compiler.compileProject([['main.atto', s]])]) {
    // A divisor that is only known at run time is checked at run time.
    for (const [expr, expected] of [['numerator', -2n], ['(numerator + 2)', -1n]]) {
      const general = 'fnc quotient(int numerator, int denominator): int { return Integer.div_trunc(' + expr +
        ', denominator); } pub fnc main(): int { return quotient(-5, 2); }';
      const result = compile(general);
      assert.equal(result.ok, true, JSON.stringify(result.diagnostics));
      assert.equal(new WebAssembly.Instance(new WebAssembly.Module(result.wasm)).exports.main(), expected);
    }
    const guest = compile(source);
    assert.equal(guest.ok, true, JSON.stringify(guest.diagnostics));
    assert.equal(new WebAssembly.Instance(new WebAssembly.Module(guest.wasm)).exports.main(), 42n);
  }
  assert.match(source, /12 \^\^ 10/);
  assert.match(source, /1 <<< 63/);
  assert.match(source, /Xor\(true, false\)/);
  assert.match(source, /\^ checked;/);
  for (const negative of ['`/` keeps the fraction', 'checked fault',
    '0..63', 'NEVER infix XOR', 'not shift']) {
    assert.ok(source.includes(negative), negative);
  }
  assert.match(canonicalTrap, /trap checked_id\(5\)/);
  assert.equal(createHash('sha1').update('blob ' + Buffer.byteLength(legacyTrap) + '\0').update(legacyTrap).digest('hex'),
    '0dba8a3913bbe57c498b851e5934cc29a691d89c', 'pin the updated trap example with imperative do');
  assert.match(legacyTrap, /trap expression.*Option<T>/);
  assert.match(app, /Legacy pinned-compiler demonstration: trap returns Option here/);
});

test('pinned Rust/Wasm compiler must reject obsolete semantics and execute the canonical subset', async t => {
  const [bytes, receiptText] = await Promise.all([
    readFile(new URL('public/atto_compiler.wasm', root)),
    read('public/atto_compiler.receipt.json')
  ]);
  const receipt = JSON.parse(receiptText);
  assert.equal(bytes.length, receipt.compiler_bytes, 'binary size is receipt-pinned');
  assert.equal(createHash('sha256').update(bytes).digest('hex'), receipt.compiler_sha256,
    'binary digest is receipt-pinned');
  const compiler = await createCompiler(bytes);

  // Run every independent guest admission check, even when an older binary
  // violates one contract. A single early caret failure must not hide a
  // second, potentially dangerous masked-shift or integer-division bug.
  const forbidden = [
    // int / int gives a fraction, so it is not an int. Whole-number division
    // is Integer.div_trunc.
    ['a quotient with a fraction is not an int',
      'pub fnc main(): int { return 7 / 2; }'],
    ['single infix caret is not integer XOR',
      'pub fnc main(): int { return 12 ^ 10; }'],
    ['shift count 64 must not silently become count 0',
      'pub fnc main(): int { return 1 <<< 64; }'],
    ['negative shift count must not silently become count 63',
      'pub fnc main(): int { return 1 >>> -1; }']
  ];
  for (const [name, source] of forbidden) {
    await t.test('no Wasm artifact: ' + name, () => {
      const result = compiler.compile(source);
      assert.equal(result.ok, false,
        name + ': compiler accepted forbidden source; do not publish obsolete guest behavior');
      assert.equal(Object.hasOwn(result, 'wasm'), false,
        name + ': compiler must not produce an artifact on semantic rejection');
      assert.match(result.diagnostics?.[0]?.message ?? '', /^E_[A-Z0-9_]+:/,
        name + ': require compiler-owned diagnostic');
    });
  }

  const canonical = [
    ['signed literal quotient truncates toward zero', 'pub fnc main(): int { return Integer.div_trunc(7, 2); }', 3n],
    ['negative dividend truncates toward zero', 'pub fnc main(): int { return Integer.div_trunc(-7, 2); }', -3n],
    ['negative divisor truncates toward zero', 'pub fnc main(): int { return Integer.div_trunc(7, -2); }', -3n],
    ['two negative operands yield a positive quotient', 'pub fnc main(): int { return Integer.div_trunc(-7, -2); }', 3n],
    ['signed minimum divided by one', 'pub fnc main(): int { return Integer.div_trunc(-9223372036854775808, 1); }', -9223372036854775808n],
    ['integer quotient stays exact beyond binary64 precision', 'pub fnc main(): int { return Integer.div_trunc(9007199254740993, 1); }', 9007199254740993n],
    ['the slash operator keeps the fraction',
      'pub fnc main(): int { val half = 7 / 2; if half eq 3.5 do return 1; fi return 0; }', 1n],
    ['boolean double caret is exclusive or',
      'pub fnc main(): int { if true ^^ false do return 1; fi return 0; }', 1n],
    ['prefix ^ returns from the callable',
      'pub fnc main(): int { ^ 42; }', 42n],
    ['integer ^^ is bitwise XOR',
      'pub fnc main(): int { return 12 ^^ 10; }', 6n],
    ['signed i64 shift at distance 63',
      'pub fnc main(): int { return 1 <<< 63; }', -9223372036854775808n]
  ];
  for (const [name, source, expected] of canonical) {
    await t.test('compiled Wasm guest: ' + name, () => {
      const result = compiler.compile(source);
      assert.equal(result.ok, true,
        name + ': feature unsupported in pinned compiler ' + JSON.stringify(result.diagnostics));
      assert.equal(WebAssembly.validate(result.wasm), true);
      const module = new WebAssembly.Module(result.wasm);
      assert.deepEqual(WebAssembly.Module.imports(module), [],
        name + ': pure scalar guest cannot acquire host capabilities');
      const instance = new WebAssembly.Instance(module, { atto: {} });
      assert.equal(instance.exports.main(), expected, name + ': actual guest return');
      assert.equal(instance.exports.panic_code?.value ?? 0, 0,
        name + ': guest must not panic on valid source');
    });
  }

  for (const [name, call, code, error] of [
    ['a literal zero divisor', 'Integer.div_trunc(7, 0)', 2, 'DivisionByZeroError'],
    ['a computed zero divisor', 'divide(7, 0)', 2, 'DivisionByZeroError'],
    ['the smallest int divided by -1', 'divide(-9223372036854775808, -1)', 1, 'ArithmeticOverflowError']
  ]) {
    await t.test(name + ' is an ordinary error that guest code can catch', () => {
      const divide = 'fnc divide(int x, int y): int { return Integer.div_trunc(x, y); } ';
      const caught = compiler.compile(divide + 'pub fnc main(): int { try { return ' + call +
        '; } catch (Error err) { if err is type ' + error + ' { return 42; } fi return 1; } }');
      assert.equal(caught.ok, true, JSON.stringify(caught.diagnostics));
      assert.equal(new WebAssembly.Instance(new WebAssembly.Module(caught.wasm), { atto: {} }).exports.main(), 42n);
      const uncaught = compiler.compile(divide + 'pub fnc main(): int { return ' + call + '; }');
      assert.equal(uncaught.ok, true, JSON.stringify(uncaught.diagnostics));
      const instance = new WebAssembly.Instance(new WebAssembly.Module(uncaught.wasm), { atto: {} });
      assert.throws(() => instance.exports.main(), WebAssembly.RuntimeError);
      assert.equal(instance.exports.panic_code.value, code);
    });
  }

  await t.test('computed invalid shift never executes modulo-64', () => {
    const result = compiler.compile(
      'pub fnc main(): int { let distance: int = 64; return 1 <<< distance; }');
    if (!result.ok) {
      assert.equal(Object.hasOwn(result, 'wasm'), false);
      assert.match(result.diagnostics?.[0]?.message ?? '', /^E_[A-Z0-9_]+:/);
      return; // Safe fail-closed while support is under review.
    }
    assert.equal(WebAssembly.validate(result.wasm), true);
    const module = new WebAssembly.Module(result.wasm);
    assert.deepEqual(WebAssembly.Module.imports(module), [],
      'no guest I/O required for checked shifts');
    const instance = new WebAssembly.Instance(module, { atto: {} });
    assert.throws(() => instance.exports.main(), WebAssembly.RuntimeError,
      'computed 64 must trap instead of silently becoming count zero');
    assert.equal(instance.exports.panic_code?.value, 8,
      'shift-distance fault is a language panic, not a masked result');
  });

  await t.test('compiler survives source diagnostics and still emits a healthy guest', () => {
    const healthy = compiler.compile('pub fnc main(): int { return 42; }');
    assert.equal(healthy.ok, true, 'semantic errors cannot poison compiler instance');
    assert.ok(WebAssembly.validate(healthy.wasm));
    const module = new WebAssembly.Module(healthy.wasm);
    assert.deepEqual(WebAssembly.Module.imports(module), []);
    assert.equal(new WebAssembly.Instance(module).exports.main(), 42n);
  });
});
