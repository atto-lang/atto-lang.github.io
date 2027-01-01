// trap! on the pinned compiler, checked against atto-spec chapter 07.
// The two examples themselves run in pinned-preview-admission.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCompiler } from '../src/compiler.js';
import { guestImports } from '../src/guest.js';

const compiler = await createCompiler(readFileSync(new URL('../public/atto_compiler.wasm', import.meta.url)));

function run(source) {
  const built = compiler.compile(source);
  assert.equal(built.ok, true, JSON.stringify(built.diagnostics) + '\n' + source);
  const module = new WebAssembly.Module(built.wasm);
  const out = { text: '', truncated: false };
  const host = guestImports(module, out);
  const instance = new WebAssembly.Instance(module, host.imports);
  host.bind(instance);
  const value = instance.exports.main();
  return { stdout: out.text, value };
}

const DECLARATIONS = `
fnc number(bool ok): int { if ok do return 7; fi throw! new Error("no number"); }
fnc checked(bool ok): Result<int, Error> { if ok do return Ok(8); fi return Err(new Error("refused")); }
fnc lookup(bool ok): Option<int> { if ok do return Some(9); fi return None; }
fnc show(Result<int, Error> outcome): void {
  match outcome over
    on Ok(value) -> { stdio.println(value); }
    on Err(problem) -> { stdio.println(problem.message); }
  end
  return;
}
`;

for (const trap of ['trap!', 'trap']) {
  test(trap + ' gives one Result for a value, a Result, an Option and a thrown Error', () => {
    const calls = ['number', 'checked', 'lookup'].flatMap(name => [name + '(true)', name + '(false)']);
    const { stdout } = run(DECLARATIONS +
      'pub fnc main(): int {\n' + calls.map(call => '  show(' + trap + ' ' + call + ');\n').join('') + '  return 0;\n}');
    assert.equal(stdout, '7\nno number\n8\nrefused\n9\nvalue is None\n');
  });

  test(trap + ' never gives an Option', () => {
    const built = compiler.compile(DECLARATIONS +
      'pub fnc main(): int { val Option<int> r = ' + trap + ' number(true); return 0; }');
    assert.equal(built.ok, false);
    assert.match(JSON.stringify(built.diagnostics), /E_TYPE/);
  });

  test(trap + ' does not catch raise', () => {
    const { stdout, value } = run(`
fnc escalate(): int raises(Error) { raise! new Error("raised"); }
fnc trapped(): int raises(Error) {
  val Result<int, Error> r = ${trap} escalate();
  stdio.println("caught");
  return 1;
}
pub fnc main(): int {
  recover |err, cursor| -> { stdio.println(err.message); return 2; };
  return trapped();
}`);
    assert.equal(stdout, 'raised\n');
    assert.equal(value, 2n);
  });
}

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('published guest ABI receipt and trap release documentation agree on v2', () => {
  const receipt = JSON.parse(read('public/atto_compiler.receipt.json'));
  const docs = read('docs/COMPILER_CONTRACT.md');
  const runner = read('src/runner-worker.js');
  const abi = read('src/actor-abi-version.js');

  assert.equal(receipt.guest_abi, 'atto.browser.guest.v2',
    'guest ABI upgrades require independent host review');
  assert.match(docs, /The candidate compiler receipt identifies guest ABI `atto\.browser\.guest\.v2`/);
  assert.match(docs, /GitHub PR, successful staging or merged source commit is not proof of deployment/i,
    'documented candidate must not be portrayed as approved for public deployment');
  assert.ok(docs.includes('atto.browser.guest.v2'));
  assert.doesNotMatch(docs, /currently shipped v1 runner|receipt pinned here explicitly identifies guest ABI/);
  assert.match(runner, /requireGuestAbiV2\(module\)/,
    'host must enforce the advertised guest ABI on executed modules');
  assert.match(abi, /if \(version !== ACTOR_ABI_V2\)/,
    'unknown future ABI upgrades must fail closed');
  assert.match(docs, /Require a reviewed compiler\+runner release, approved digest/,
    'a candidate is not a public release authorization');
});
