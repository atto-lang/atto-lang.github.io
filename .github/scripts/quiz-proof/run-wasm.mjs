// Trusted local attoc output only. Each instance gets its own state runtime,
// as in atto-source.rs/tests/conformance.mjs. The tenant host owns mail.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

export async function execute(root,wasm){
  const repo=pathToFileURL(root+'/atto-source.wasm/src/');
  const {runTenantGuest}=await import(new URL('browser-tenant-runtime.mjs',repo));
  const {actor_names}=await import(new URL('wasm-profile.mjs',repo));
  const {createStateRuntime}=await import(new URL('browser-scalar-state-runtime.mjs',repo));
  const module=new WebAssembly.Module(wasm);
  const states=[];
  try{
    const result=await runTenantGuest({
      actorNames:actor_names(module),
      instantiate(atto){
        const state=createStateRuntime();
        states.push(state);
        return new WebAssembly.Instance(module,{atto:{...atto,...state.imports}});
      }
    });
    assert.ok(result.ok&&!result.truncated,result.message);
    assert.equal(states.length,1+result.actors);
    for(const state of states)state.complete();
    return result;
  }catch(e){
    for(const state of states)state.abort();
    throw e;
  }
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const [root,kind]=process.argv.slice(2);
  const result=await execute(root,readFileSync('guest.wasm'));
  if(kind==='return'){
    assert.equal(result.stdout,'');
    console.log(String(result.value));
  }else{
    assert.equal(String(result.value),'0');
    process.stdout.write(result.stdout);
  }
}
