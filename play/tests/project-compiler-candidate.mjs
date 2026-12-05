// Explicit candidate gate, never a fallback to pinned or JS compilation.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createCompiler} from '../src/compiler.js';
const path=process.env.ATTO_RUST_WASM_COMPILER;
assert.ok(path,'candidate compiler path required');
const compiler=await createCompiler(await readFile(path));
assert.equal(compiler.supportsProjectV1,true);
const files=[['main.atto','use namespace demo; import * as math from "./math.atto"; import * as fee from "./fee.atto"; import * as tax from "./tax.atto"; import * as discount from "./discount.atto"; pub fnc main(): int {return math.double(20)+fee.amount()+tax.amount()-discount.amount();}'],['math.atto','use namespace math; fnc twice(int x): int {return x+x;} pub fnc double(int x): int {return twice(x);}'],['fee.atto','use namespace fee; pub fnc amount(): int {return 3;}'],['tax.atto','use namespace tax; pub fnc amount(): int {return 1;}'],['discount.atto','use namespace discount; pub fnc amount(): int {return 2;}']];
const result=compiler.compileProject(files);
assert.equal(result.ok,true,JSON.stringify(result.diagnostics));
const {instance}=await WebAssembly.instantiate(result.wasm,{});
assert.equal(instance.exports.main(),42n);
const failed=compiler.compileProject(files.slice(0,4));
assert.equal(failed.ok,false);
assert.equal('wasm' in failed,false);
assert.deepEqual(compiler.compileProject(files).wasm,result.wasm);
console.log('PASS: five project files via browser host transport -> real Rust compiler -> executed guest');
