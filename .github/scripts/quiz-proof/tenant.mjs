import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const [root, corpus, cli]=process.argv.slice(2);
const repo=pathToFileURL(root+'/atto-source.wasm/src/');
const {createCompiler,verifyCompilerBytes}=await import(new URL('canonical-browser-compiler.mjs',repo));
const {runTenantGuest}=await import(new URL('browser-tenant-runtime.mjs',repo));
const {actor_names}=await import(new URL('wasm-profile.mjs',repo));
const bytes=readFileSync('play/public/atto_compiler.wasm');
const receipt=JSON.parse(readFileSync('play/public/atto_compiler.receipt.json'));
await verifyCompilerBytes(bytes,receipt.compiler_sha256,receipt.compiler_bytes);
const compiler=await createCompiler(bytes);
const rows=readFileSync(new URL('browser.txt',import.meta.url),'utf8').trim().split('\n').slice(1);
assert.equal(rows.length,18);
for(const row of rows){
  const [name,hash,...value]=row.split(' ');
  const input=corpus+'/'+name+'/input.atto';
  const source=readFileSync(input,'utf8');
  assert.equal(createHash('sha256').update(source).digest('hex'),hash);
  try{
    let wasm;
    if(cli){
      const {execFileSync}=await import('node:child_process');
      const out=corpus+'/'+name+'/standalone.wasm';
      execFileSync(cli,['--single-source',input,'-o',out],{stdio:'pipe',timeout:30000});
      wasm=readFileSync(out);
    }else{
      const guest=compiler.compile(source);
      assert.ok(guest.ok,JSON.stringify(guest.diagnostics));
      wasm=guest.wasm;
    }
    const module=new WebAssembly.Module(wasm);
    const result=cli?await (await import('./run-wasm.mjs')).execute(root,wasm):
      await runTenantGuest({actorNames:actor_names(module),instantiate:atto=>new WebAssembly.Instance(module,{atto})});
    assert.ok(result.ok&&!result.truncated,result.message);
    const actual=name.startsWith('bill-')?String(result.value):result.stdout.trimEnd();
    assert.equal(actual,JSON.parse(value.join(' ')));
    console.log(name,'PASS',JSON.stringify(actual));
  }catch(e){
    console.log(name,'FAIL',String(e.stderr||e.message).split('\n')[0].replace(input,'input.atto'));
    process.exitCode=1;
  }
}
