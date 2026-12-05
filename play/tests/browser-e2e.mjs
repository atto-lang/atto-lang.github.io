/** Chromium end-to-end tests using real browser controls and actual WebAssembly.
 * No Playwright package needed; only Node 22 and a Chromium executable.
 */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFile, readdir, mkdtemp, rm, stat } from 'node:fs/promises';
import { join, resolve, sep, extname } from 'node:path';
import { tmpdir } from 'node:os';

const previewOracle = new Map(JSON.parse(await readFile(new URL('../example-backend-profile.json', import.meta.url), 'utf8'))
  .preview.filter(x => x.expect === 'exec').map(x => [x.name, x]));
const root = process.env.ATTO_STATIC_ROOT ? resolve(process.env.ATTO_STATIC_ROOT) : resolve(new URL('..', import.meta.url).pathname);
const mime = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.wasm':'application/wasm', '.md':'text/plain' };
const requests = [];
const server = createServer(async (req, res) => {
  requests.push({method:req.method, url:req.url});
  try {
    const parsed = new URL(req.url, 'http://localhost');
    if (parsed.pathname === '/release-manifest.json' && process.env.ATTO_STATIC_ROOT) {
      const bytes = await readFile(resolve(root, '../release-manifest.json'));
      res.writeHead(200, {'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end(bytes);
      return;
    }
    let name = decodeURIComponent(parsed.pathname);
    if (name === '/play' || name === '/play/create') name += '/';
    if (!name.startsWith('/play/')) throw new Error('outside playground');
    name = name.slice('/play/'.length) || 'index.html';
    if (name.endsWith('/')) name += 'index.html';
    const file = resolve(root, name);
    if (!file.startsWith(root + sep) || !(await stat(file)).isFile()) throw new Error('non-file');
    res.writeHead(200, {'Content-Type':mime[extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});
    res.end(await readFile(file));
  } catch {res.writeHead(404);res.end('Not found');}
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
// A completed compiler diagnostic is terminal for a published executable
// preview; do not mask it as a transient CDP timeout.
class TerminalCompilerDiagnostic extends Error {}
async function poll(fn, label, attempts=160) {
  let last;
  for (let i=0;i<attempts;i++) {
    try {const result=await fn(); if(result) return result; last=result;}
    catch(e) {
      if (e instanceof TerminalCompilerDiagnostic) throw e;
      last=e.message;
    }
    await sleep(80);
  }
  throw new Error(label+' timed out: '+JSON.stringify(last));
}
async function deadline(promise, ms) {
  let timer;
  try {return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('CDP deadline exceeded')),ms);})]);}
  finally {clearTimeout(timer);}
}
const profile=await mkdtemp(join(tmpdir(),'atto-e2e-profile-'));
const downloads=await mkdtemp(join(tmpdir(),'atto-e2e-download-'));
let chrome, socket, listening=false;
let passed=0;
function ok(label) {passed++;console.log('PASS E2E '+passed+': '+label);}
try {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  listening=true;
  const base='http://127.0.0.1:'+server.address().port+'/play/';
  chrome=spawn(process.env.CHROME_BIN||'chromium',[
    '--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-gpu',
    '--disable-background-networking','--no-first-run','--no-proxy-server',
    '--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'
  ],{stdio:['ignore','ignore','pipe']});
  let chromeErrors='';
  chrome.stderr.on('data',chunk=>{chromeErrors=(chromeErrors+chunk.toString()).slice(-4000);});
  chrome.on('error',error=>{chromeErrors+=error.message;});
  const port=await poll(async()=>{
    if(chrome.exitCode!==null)throw new Error(chromeErrors);
    try {const n=Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);return n>0?n:null;}
    catch{return null;}
  },'Chromium debug port',250);
  const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  const page=pages.find(item=>item.type==='page'&&item.webSocketDebuggerUrl);
  assert.ok(page,'Chromium page target missing');
  socket=new WebSocket(page.webSocketDebuggerUrl);
  await deadline(new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});}),5000);
  let id=0;const pending=new Map();
  socket.addEventListener('message',event=>{
    const message=JSON.parse(event.data);
    if(!pending.has(message.id))return;
    const pair=pending.get(message.id);pending.delete(message.id);
    if(message.error)pair.reject(new Error(message.error.message));else pair.resolve(message.result);
  });
  function cdp(method,params={},sessionId) {
    return deadline(new Promise((resolve,reject)=>{
      const next=++id;pending.set(next,{resolve,reject});
      socket.send(JSON.stringify({id:next,method,params,...(sessionId?{sessionId}:{})}));
    }),6000);
  }
  async function js(expression) {
    const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(r.exceptionDetails)throw new Error(r.exceptionDetails.text);
    return r.result?.value;
  }
  const snapshot="(()=>{const q=x=>document.querySelector(x);return {loaded:!!q('#source'),source:q('#source')?.value,kind:q('#summary')?.dataset.kind,output:q('#output')?.textContent,diagnostics:q('#diagnostics')?.textContent,bytes:q('#bytes')?.textContent,downloadDisabled:q('#download')?.disabled,runDisabled:q('#run')?.disabled,compileDisabled:q('#compile')?.disabled,stopDisabled:q('#stop')?.disabled,hash:location.hash,injected:window.__attoInjected===true};})()";
  const view=()=>js(snapshot);
  async function navigate(url) {
    const result=await cdp('Page.navigate',{url});
    assert.ok(!result.errorText,'Navigation failed: '+result.errorText);
    return poll(async()=>{const s=await view();return s?.loaded&&s.source?.includes('fnc main')?s:null;},'DOM navigation');
  }
  const click=id=>js("document.querySelector("+JSON.stringify('#'+id)+").click()");
  const source=text=>js("(()=>{const e=document.querySelector('#source');e.value="+JSON.stringify(text)+";e.dispatchEvent(new Event('input',{bubbles:true}));})()");
  // examples are fetched .atto files, so wait for the editor to be replaced
  const example=async name=>{
    // A previous selection can leave "Source changed" in Output while the new
    // .atto fetch is pending. Wait for the editor's actual input event instead.
    const selected=await js("(async()=>{const input=document.querySelector('#source');const loaded=new Promise(resolve=>input.addEventListener('input',resolve,{once:true}));const e=document.querySelector('#example');e.value="+JSON.stringify(name)+";if(e.value!=="+JSON.stringify(name)+")throw new Error('Example missing');e.dispatchEvent(new Event('change',{bubbles:true}));await loaded;return e.value;})()");
    assert.equal(selected,name,'example '+name+' did not finish loading');
  };
  async function run(kind,expected) {
    await click('run');
    return poll(async()=>{
      const s=await view();
      return !s?.runDisabled&&s.kind===kind&&(s.output?.includes(expected)||s.diagnostics?.includes(expected))?s:null;
    },'Run '+kind+' '+expected);
  }
  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await cdp('Page.setDownloadBehavior',{behavior:'allow',downloadPath:downloads});
  await navigate(base);
  ok('static site resolves under /play/');
  // The readiness panel works on the staged release as well as the source
  // tree. Neither inspecting valid legacy data nor inspecting corrupted
  // legacy data may initialize the authoritative IndexedDB library.
  const readiness=await js("(async()=>({raw:localStorage.getItem('atto.playground.saved-programs.v1'),exists:(await indexedDB.databases()).some(d=>d.name==='atto.playground.program-library.v1')}))()");
  assert.equal(readiness.exists,false);
  await poll(()=>js("!document.querySelector('#inspect-program-storage').disabled"),'storage readiness control');
  await js("document.querySelector('#inspect-program-storage').click()");
  await poll(()=>js("document.querySelector('#program-storage-status').textContent.startsWith('Migration requires consent.')"),'read-only migration readiness');
  assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.v1')"),readiness.raw);
  assert.equal(await js("(async()=>!(await indexedDB.databases()).some(d=>d.name==='atto.playground.program-library.v1'))()"),true);
  try {
    await js("localStorage.setItem('atto.playground.saved-programs.v1','{malformed')");
    await js("document.querySelector('#inspect-program-storage').click()");
    await poll(()=>js("document.querySelector('#program-storage-status').textContent.includes('malformed')"),'invalid legacy storage readiness');
    assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.v1')"),'{malformed');
    assert.equal(await js("(async()=>!(await indexedDB.databases()).some(d=>d.name==='atto.playground.program-library.v1'))()"),true);
  } finally {
    await js(readiness.raw===null?"localStorage.removeItem('atto.playground.saved-programs.v1')":"localStorage.setItem('atto.playground.saved-programs.v1',"+JSON.stringify(readiness.raw)+")");
  }
  ok('public readiness inspection is read-only and rejects malformed legacy storage without initializing a database');
  // Simulate a marker published by a peer after this tab initialized.
  const fenceResult=await js("(async()=>{const m=await import('/play/src/saved-programs.js'),s=localStorage,before=s.getItem(m.STORAGE_KEY),old=s.getItem(m.STORAGE_AUTHORITY_KEY);let blocked=0;try{s.setItem(m.STORAGE_AUTHORITY_KEY,'migration-pending');for(const action of [()=>m.saveProgram(s,'fence-probe','source',1),()=>m.importPrograms(s,JSON.stringify({format:m.BACKUP_FORMAT,programs:[{name:'fence-probe',source:'source',updatedAt:1}]}))]){try{action()}catch(e){if(/read-only/.test(e.message))blocked++;else throw e;}}return {blocked,unchanged:s.getItem(m.STORAGE_KEY)===before,exportable:typeof m.exportPrograms(s)==='string'};}finally{if(old===null)s.removeItem(m.STORAGE_AUTHORITY_KEY);else s.setItem(m.STORAGE_AUTHORITY_KEY,old);}})()");
  assert.deepEqual(fenceResult,{blocked:2,unchanged:true,exportable:true});
  ok('legacy storage authority fence blocks writes after page initialization and preserves backup access');
  // Run against both the source and staged public site; explicit activation
  // must not change the legacy saved-program library or execute a draft.
  const recoveryLegacy=await js("localStorage.getItem('atto.playground.saved-programs.v1')");
  await poll(async()=>await js("document.querySelector('#enable-recovery') && !document.querySelector('#enable-recovery').disabled"),'recovery controls');
  assert.equal(await js("document.querySelector('#checkpoint-draft').disabled"),true);
  assert.equal(await js("(async()=>typeof indexedDB.databases!=='function'||!(await indexedDB.databases()).some(d=>d.name==='atto.playground.draft-recovery.v1'))()"),true);
  await navigate(base+'?create=1&case=public-recovery');
  await poll(async()=>await js("document.querySelector('#example')?.value==='custom:new'"),'recovery draft');
  await source('pub fnc main(): int { return 17; }\n');
  await click('enable-recovery');
  await poll(async()=>await js("!document.querySelector('#checkpoint-draft').disabled"),'enabled recovery');
  await click('checkpoint-draft');
  await poll(async()=>await js("document.querySelector('#draft-list').options.length===1 && !document.querySelector('#checkpoint-draft').disabled"),'checkpoint commit');
  await navigate(base+'?create=1&case=reopen-recovery');
  await poll(async()=>await js("document.querySelector('#example')?.value==='custom:new'"),'reopen draft');
  assert.equal(await js("document.querySelector('#checkpoint-draft').disabled"),true);
  await click('enable-recovery');
  await poll(async()=>await js("document.querySelector('#draft-list').options.length===1 && !document.querySelector('#checkpoint-draft').disabled"),'reopened checkpoint');
  await js("(()=>{const list=document.querySelector('#draft-list');list.selectedIndex=0;list.dispatchEvent(new Event('change'));const old=window.confirm;window.confirm=()=>true;window.__restoreConfirm=old;document.querySelector('#restore-draft').click()})()");
  await poll(async()=> (await view()).source==='pub fnc main(): int { return 17; }\n','explicit restore');
  assert.equal((await view()).downloadDisabled,true);
  assert.equal(await js("document.querySelector('#draft-list').options.length"),1);
  await poll(async()=>await js("!document.querySelector('#discard-draft').disabled"),'restore completed');
  await click('discard-draft');
  await poll(async()=>await js("document.querySelector('#draft-list').options.length===0"),'discard checkpoint');
  await js("window.confirm=window.__restoreConfirm;delete window.__restoreConfirm");
  assert.equal((await view()).source,'pub fnc main(): int { return 17; }\n');
  assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.v1')"),recoveryLegacy);
  ok('public explicit recovery preserves legacy saves, restores without execution, and discards only the checkpoint');
  // Automatic checkpoints require separate consent and use one rolling slot.
  assert.equal(await js("document.querySelector('#auto-checkpoint').checked"),false);
  await js("(()=>{const c=document.querySelector('#checkpoint-interval');c.value='2';c.dispatchEvent(new Event('change'));document.querySelector('#auto-checkpoint').click()})()");
  await source('pub fnc main(): int { return 18; }\n');
  await poll(async()=>await js("document.querySelector('#draft-list').options.length===1 && !document.querySelector('#checkpoint-draft').disabled"),'automatic checkpoint');
  const autoRead="(async()=>{const {openProgramLibrary}=await import('/play/src/program-library-idb.js');const db=await openProgramLibrary({name:'atto.playground.draft-recovery.v1'});try{return await db.readDrafts()}finally{db.close()}})()";
  const autoFirst=await js(autoRead);
  assert.equal(autoFirst.drafts[0].source,'pub fnc main(): int { return 18; }\n');
  await source('pub fnc main(): int { return 19; }\n');
  await poll(async()=>{const state=await js(autoRead);return state.drafts[0]?.source.includes('return 19;')&&state;},'rolling checkpoint');
  const autoSecond=await js(autoRead);
  assert.equal(autoSecond.drafts.length,1);
  assert.equal(autoSecond.drafts[0].id,autoFirst.drafts[0].id);
  // A peer can change a rolling slot; this page must pause, not overwrite it.
  const peerWrite=await js("(async()=>{const {openProgramLibrary}=await import('/play/src/program-library-idb.js');const db=await openProgramLibrary({name:'atto.playground.draft-recovery.v1'});try{const s=await db.readDrafts();return await db.checkpointDraft({...s.drafts[0],source:'peer edit',updatedAt:s.drafts[0].updatedAt+1},s.revision)}finally{db.close()}})()");
  await source('pub fnc main(): int { return 20; }\n');
  await poll(async()=>await js("!document.querySelector('#auto-checkpoint').checked && document.querySelector('#recovery-status').textContent.includes('paused')"),'peer conflict pauses automatic checkpoints');
  assert.deepEqual(await js(autoRead),peerWrite);
  // Refresh then explicitly enable again; a fresh slot is allocated.
  await click('refresh-drafts');
  await poll(async()=>await js("!document.querySelector('#checkpoint-draft').disabled"),'peer refresh');
  await js("document.querySelector('#auto-checkpoint').click()");
  await poll(async()=>await js("document.querySelector('#draft-list').options.length===2 && !document.querySelector('#checkpoint-draft').disabled"),'new automatic slot');
  await js("document.querySelector('#auto-checkpoint').click()");
  const disabledState=await js(autoRead);
  await source('pub fnc main(): int { return 21; }\n');
  await sleep(2200);
  assert.deepEqual(await js(autoRead),disabledState);
  assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.v1')"),recoveryLegacy);
  await js("(()=>{const l=document.querySelector('#draft-list');l.selectedIndex=0;l.dispatchEvent(new Event('change'));window.__autoOriginalConfirm=window.confirm;window.confirm=()=>true;document.querySelector('#discard-draft').click()})()");
  await poll(async()=>await js("document.querySelector('#draft-list').options.length===1 && !document.querySelector('#checkpoint-draft').disabled"),'automatic slot discard');
  await js("(()=>{const l=document.querySelector('#draft-list');l.selectedIndex=0;l.dispatchEvent(new Event('change'));document.querySelector('#discard-draft').click()})()");
  await poll(async()=>await js("document.querySelector('#draft-list').options.length===0"),'peer slot discard');
  await js("window.confirm=window.__autoOriginalConfirm;delete window.__autoOriginalConfirm");
  ok('automatic checkpoints are opt-in, update one slot, and stop without touching saved programs');
  await navigate(base);
  // Dedicated database and in-memory authority journal, using real Web Locks
  // and IndexedDB. Never touch the user's actual saved-program authority key.
  const cutoverResult=await js(`(async()=>{
    const {inspectStorageCutover,executeStorageCutover,openActiveProgramSession,readProgramLibraryForRecovery}=await import('/play/src/program-library-idb.js');
    const {STORAGE_KEY,STORAGE_AUTHORITY_KEY,STORAGE_WRITE_LOCK,saveProgram}=await import('/play/src/saved-programs.js');
    const name='atto-cutover-test-'+crypto.randomUUID();
    const raw=JSON.stringify([{name:'A',source:'42',updatedAt:1}]);
    const values=new Map([[STORAGE_KEY,raw]]);
    let failPhase=null,writes=0;
    const storage={getItem:k=>values.get(k)??null,setItem(k,v){
      if(k===STORAGE_AUTHORITY_KEY&&JSON.parse(v).phase===failPhase)throw Error('injected marker failure');
      writes++;values.set(k,v);
    }};
    const opts={storage,name};
    const inspect=()=>inspectStorageCutover(opts);
    const run=consent=>executeStorageCutover({...opts,consent});
    const sessions=[];
    const openSession=async()=>{const session=await openActiveProgramSession(opts);sessions.push(session);return session;};
    const check=(condition,label)=>{if(!condition)throw Error(label);};
    const reject=async(p,pattern)=>{try{await p;}catch(error){check(pattern.test(error.message),error.message);return;}throw Error('expected rejection');};
    const absent=async()=>!(await indexedDB.databases()).some(d=>d.name===name);
    try{
      const first=await inspect();
      check(first.plan.kind==='begin'&&await absent(),'read-only initial inspection');
      await reject(openSession(),/session blocked/);
      check(await absent(),'session cannot initialize absent database');
      await reject(executeStorageCutover({...opts,consent:first,locks:null}),/requires Web Locks/);
      check(writes===0&&await absent(),'missing lock leaves storage untouched');
      failPhase='pending';
      await reject(run(first),/injected marker failure/);
      check(writes===0&&await absent(),'failed journal write cannot create database');
      failPhase=null;
      const add=IDBObjectStore.prototype.add;
      let inserted=false;
      try{
        IDBObjectStore.prototype.add=function(...args){
          const req=add.apply(this,args);
          if(this.transaction.mode==='versionchange'){
            const tx=this.transaction;
            req.addEventListener('success',()=>{inserted=true;tx.abort();},{once:true});
          }
          return req;
        };
        await reject(run(first),/abort/i);
      }finally{IDBObjectStore.prototype.add=add;}
      check(inserted&&await absent(),'schema and initial record roll back together');
      const pending=await inspect();
      check(pending.plan.kind==='resume-create'&&writes===1,'pending journal survives interrupted creation');
      await reject(openSession(),/session blocked/);
      await reject(run(first),/inspect and confirm again/);
      try{saveProgram(storage,'stale','no',2);throw Error('expected legacy fence');}
      catch(error){check(/read-only/.test(error.message),'legacy writes fenced while pending');}
      failPhase='active';
      await reject(run(pending),/injected marker failure/);
      const initialized=await inspect();
      check(initialized.plan.kind==='finalize'&&initialized.inspection.revision===0&&writes===1,
        'initial record committed but journal remains pending after failed finalization');
      check(initialized.inspection.cutoverId===pending.plan.journal.id,'same journal identity survives resume');
      failPhase=null;
      values.set(STORAGE_KEY,'[]');
      await reject(run(initialized),/inspect and confirm again/);
      check((await inspect()).plan.kind==='blocked','diverged legacy blocks finalization');
      values.set(STORAGE_KEY,raw);
      const consent=await inspect();
      let release,held=false;
      const lock=navigator.locks.request(STORAGE_WRITE_LOCK,()=>{held=true;return new Promise(r=>{release=r;});});
      while(!held)await new Promise(r=>setTimeout(r,5));
      const queued=run(consent);
      try{check(writes===1,'queued cutover cannot publish authority while lock held');}
      finally{release();await lock;}
      const result=await queued;
      check(result.kind==='active'&&result.revision===0&&result.programCount===1,'explicit finalize succeeds');
      check(values.get(STORAGE_KEY)===raw&&writes===2,'legacy bytes retained and exactly two journal writes');
      const active=await inspect();
      check(active.plan.kind==='open-active','active state independently verified');
      await reject(run(active),/cutover blocked/);
      await reject(openActiveProgramSession({...opts,locks:null}),/requires Web Locks/);
      const one=await openSession(),two=await openSession();
      const a=await one.load('A'),b=await two.load('A');
      check(a.revision===0&&b.program.source==='42','active sessions load migrated data');
      const changed=await one.commit({kind:'replace',name:'A',source:'43',updatedAt:2},a.revision);
      check(changed.revision===1,'first active edit commits once');
      await reject(two.commit({kind:'replace',name:'A',source:'stale',updatedAt:3},b.revision),/revision conflict/i);
      held=false;
      const holding=navigator.locks.request(STORAGE_WRITE_LOCK,()=>{held=true;return new Promise(r=>{release=r;});});
      while(!held)await new Promise(r=>setTimeout(r,5));
      const input={kind:'create',name:'B',source:'captured',updatedAt:4};
      const saving=one.commit(input);
      input.source='changed after submission';
      release();await holding;
      check((await saving).revision===2&&(await two.load('B')).program.source==='captured','queued mutation snapshots input');
      held=false;
      const barrier=navigator.locks.request(STORAGE_WRITE_LOCK,()=>{held=true;return new Promise(r=>{release=r;});});
      while(!held)await new Promise(r=>setTimeout(r,5));
      const waiting=reject(two.commit({kind:'create',name:'C',source:'blocked',updatedAt:5}),/authority changed/);
      const activeMarker=values.get(STORAGE_AUTHORITY_KEY);
      values.set(STORAGE_AUTHORITY_KEY,'unknown-marker');
      release();await barrier;await waiting;
      values.set(STORAGE_AUTHORITY_KEY,activeMarker);
      await reject(two.refresh(),/reopen required/);
      await reject(two.commit({kind:'create',name:'C',source:'blocked',updatedAt:5}),/reopen required/);
      const recovered=await openSession();
      check((await recovered.refresh()).revision===2,'fresh session can reopen after verified repair');
      values.set(STORAGE_KEY,'[]');
      await reject(recovered.commit({kind:'create',name:'C',source:'blocked',updatedAt:5}),/authority changed/);
      values.set(STORAGE_KEY,raw);
      await reject(recovered.refresh(),/reopen required/);
      const final=await readProgramLibraryForRecovery({name});
      check(final.revision===2&&final.programs.length===2,'rejected writes preserve committed records');
      check(values.get(STORAGE_KEY)===raw&&writes===2,'active writes never modify legacy data or authority marker');
      return {writes,programCount:result.programCount,phase:result.journal.phase};
    }finally{
      for(const session of sessions)session.close();
      await new Promise((resolve,reject)=>{const req=indexedDB.deleteDatabase(name);
        req.onsuccess=resolve;req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('cutover cleanup blocked'));});
    }
  })()`);
  assert.deepEqual(cutoverResult,{writes:2,programCount:1,phase:'active'});
  ok('cutover executor: lock admission, atomic schema rollback, pending resume, finalization failure and legacy preservation');
  // Exercise the actual public picker on a fresh disposable Chromium profile.
  const authorityBefore=await js("(async()=>{const m=await import('/play/src/saved-programs.js');return {legacy:localStorage.getItem(m.STORAGE_KEY),marker:localStorage.getItem(m.STORAGE_AUTHORITY_KEY)}})()");
  assert.equal(authorityBefore.marker,null);
  try{
    await js("(async()=>{const m=await import('/play/src/saved-programs.js');localStorage.setItem(m.STORAGE_AUTHORITY_KEY,'malformed-authority');return true})()");
    await navigate(base+'?create=1&case=blocked-authority');
    await poll(()=>js("document.querySelector('#program-storage-status').textContent.includes('writes blocked') && document.querySelector('#example').value==='custom:new'"),'blocked editor authority');
    await source('pub fnc main(): int { return 18; }');
    await js("(()=>{document.querySelector('#program-name').value='Blocked';document.querySelector('#save-custom').click()})()");
    await poll(()=>js("!document.querySelector('#save-custom').disabled && document.querySelector('#status').textContent.includes('Save failed')"),'blocked editor save');
    assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.v1')"),authorityBefore.legacy);
    assert.equal((await view()).source,'pub fnc main(): int { return 18; }');
    await js("document.querySelector('#export-legacy-recovery').click()");
    const legacyExport=await poll(async()=>{try{return JSON.parse(await readFile(join(downloads,'atto-legacy-recovery.json'),'utf8'));}catch{return null;}},'independent legacy recovery export');
    assert.deepEqual(legacyExport,{format:'atto.playground.legacy-recovery.v1',raw:authorityBefore.legacy});
    await js("localStorage.removeItem('atto.playground.saved-programs.authority.v1');localStorage.setItem('atto.playground.saved-programs.v1',JSON.stringify([{name:'Migrated',source:'pub fnc main(): int { return 19; }',updatedAt:1}]))");
    await navigate(base+'?create=1&case=migration-consent');
    await poll(()=>js("document.querySelector('#example').value==='custom:new' && !document.querySelector('#inspect-program-storage').disabled"),'migration controls ready');
    await source('pub fnc main(): int { return 21; }');
    await js("document.querySelector('#inspect-program-storage').click()");
    await poll(()=>js("!document.querySelector('#confirm-program-migration').disabled"),'migration consent available');
    await js("(()=>{const old=window.confirm;try{window.confirm=()=>false;document.querySelector('#confirm-program-migration').click();}finally{window.confirm=old;}})()");
    assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.authority.v1')"),null);
    assert.equal((await view()).source,'pub fnc main(): int { return 21; }');
    const migrationRaw=await js("localStorage.getItem('atto.playground.saved-programs.v1')");
    await js("localStorage.setItem('atto.playground.saved-programs.v1','[]')");
    await js("(()=>{const old=window.confirm;try{window.confirm=()=>true;document.querySelector('#confirm-program-migration').click();}finally{window.confirm=old;}})()");
    await poll(()=>js("document.querySelector('#program-storage-status').textContent.includes('did not complete')"),'stale consent rejected');
    assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.authority.v1')"),null);
    await js("localStorage.setItem('atto.playground.saved-programs.v1',"+JSON.stringify(migrationRaw)+")");
    await js("document.querySelector('#inspect-program-storage').click()");
    await poll(()=>js("!document.querySelector('#confirm-program-migration').disabled"),'fresh migration consent');
    await js("(()=>{const old=window.confirm;try{window.confirm=()=>true;document.querySelector('#confirm-program-migration').click();}finally{window.confirm=old;}})()");
    await poll(()=>js("document.querySelector('#program-storage-status').textContent.includes('Migration verified')"),'public migration verified');
    assert.equal((await view()).source,'pub fnc main(): int { return 21; }');
    assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.v1')"),migrationRaw);
    assert.equal(await js("JSON.parse(localStorage.getItem('atto.playground.saved-programs.authority.v1')).phase"),'active');
    await navigate(base+'?create=1&case=active-authority');
    await poll(()=>js("document.querySelector('#program-storage-status').textContent.includes('active in this page') && Array.from(document.querySelector('#example').options).some(o=>o.value==='saved:Migrated') && document.querySelector('#example').value==='custom:new'"),'active public library');
    await js("(()=>{const s=document.querySelector('#example');s.value='saved:Migrated';s.dispatchEvent(new Event('change'))})()");
    await poll(()=>js("document.querySelector('#source').value.includes('return 19') && document.querySelector('#status').textContent.startsWith('Loaded')"),'load migrated program');
    const originalLegacy=await js("localStorage.getItem('atto.playground.saved-programs.v1')");
    await source('pub fnc main(): int { return 20; }');
    await js("document.querySelector('#save-custom').click()");
    await poll(()=>js("!document.querySelector('#save-custom').disabled && document.querySelector('#status').textContent.startsWith('Saved')"),'transactional public save');
    const savedState=await js("(async()=>{const m=await import('/play/src/program-library-idb.js');const s=await m.readProgramLibraryForRecovery();return {revision:s.revision,source:s.programs[0].source}})()");
    assert.deepEqual(savedState,{revision:1,source:'pub fnc main(): int { return 20; }'});
    await js("document.querySelector('#export-transactional-recovery').click()");
    const recoveryBundle=await poll(async()=>{try{return JSON.parse(await readFile(join(downloads,'atto-transactional-recovery.json'),'utf8'));}catch{return null;}},'transactional recovery bundle download');
    const recovered=await js("(async()=>{const m=await import('/play/src/program-library-idb.js');const b="+JSON.stringify(recoveryBundle)+";return m.verifyBackupManifest(b.manifest,b.parts)})()");
    assert.deepEqual(recovered.map(p=>({name:p.name,source:p.source})),[{name:'Migrated',source:'pub fnc main(): int { return 20; }'}]);
    const setBundle=async bundle=>js("(()=>{const d=new DataTransfer();d.items.add(new File(["+JSON.stringify(JSON.stringify(bundle))+"],'recovery.json',{type:'application/json'}));const f=document.querySelector('#restore-recovery-file');f.files=d.files;f.dispatchEvent(new Event('change'));})()");
    const restorePreview=()=>js("document.querySelector('#preview-recovery-bundle').click()");
    const restoreApply=()=>js("(()=>{const old=window.confirm;try{window.confirm=()=>true;document.querySelector('#apply-recovery-bundle').click();}finally{window.confirm=old;}})()");
    const restoreRevision=()=>js("(async()=>{const m=await import('/play/src/program-library-idb.js');return (await m.readProgramLibraryForRecovery()).revision})()");
    const tampered=structuredClone(recoveryBundle);
    tampered.manifest.parts[0].sha256='0'.repeat(64);
    await setBundle(tampered);await restorePreview();
    await poll(()=>js("document.querySelector('#restore-recovery-status').textContent.includes('verification failed')"),'tampered recovery bundle rejected');
    assert.equal(await restoreRevision(),1);
    await setBundle(recoveryBundle);await restorePreview();
    await poll(()=>js("document.querySelector('#restore-recovery-status').textContent.includes('names conflict')"),'default reject collision policy');
    assert.equal(await js("document.querySelector('#apply-recovery-bundle').disabled"),true);
    await js("(()=>{const p=document.querySelector('#restore-recovery-policy');p.value='replace';p.dispatchEvent(new Event('change'));})()");
    await restorePreview();
    await poll(()=>js("!document.querySelector('#apply-recovery-bundle').disabled"),'explicit recovery preview');
    await source('pub fnc main(): int { return 22; }');
    await js("document.querySelector('#save-custom').click()");
    await poll(async()=>await restoreRevision()===2,'peer revision advances');
    await restoreApply();
    await poll(()=>js("document.querySelector('#restore-recovery-status').textContent.includes('Restore rejected')"),'stale restore consent rejected');
    assert.equal(await restoreRevision(),2);
    await restorePreview();
    await poll(()=>js("!document.querySelector('#apply-recovery-bundle').disabled"),'fresh recovery consent');
    await js("(()=>{const old=window.confirm;try{window.confirm=()=>false;document.querySelector('#apply-recovery-bundle').click();}finally{window.confirm=old;}})()");
    assert.equal(await restoreRevision(),2);
    await restoreApply();
    await poll(()=>js("document.querySelector('#restore-recovery-status').textContent.includes('restored at revision 3')"),'verified restore commits');
    assert.equal(await restoreRevision(),3);
    assert.equal((await view()).source,'pub fnc main(): int { return 22; }');
    const restoredSource=await js("(async()=>{const m=await import('/play/src/program-library-idb.js');return (await m.readProgramLibraryForRecovery()).programs[0].source})()");
    assert.equal(restoredSource,'pub fnc main(): int { return 20; }');
    assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.v1')"),originalLegacy);
    assert.equal((await view()).downloadDisabled,true);
  }finally{
    await js("localStorage.removeItem('atto.playground.saved-programs.authority.v1')");
    await navigate(base+'?case=authority-cleanup');
    await js("(async()=>{await new Promise((resolve,reject)=>{const r=indexedDB.deleteDatabase('atto.playground.program-library.v1');r.onsuccess=resolve;r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('public authority cleanup blocked'))});return true})()");
    await js(authorityBefore.legacy===null?"localStorage.removeItem('atto.playground.saved-programs.v1')":"localStorage.setItem('atto.playground.saved-programs.v1',"+JSON.stringify(authorityBefore.legacy)+")");
    await navigate(base);
  }
  ok('public editor selects verified transactional authority and blocks malformed authority without legacy fallback');
  // Deep adapter fault injection runs in source CI; staged CI also exercises
  // the explicitly enabled public recovery controls above.
  if (process.env.ATTO_STATIC_ROOT) {
    assert.equal(await js("fetch('/play/src/program-library-idb.js').then(r=>r.status)"),200);
    ok('staged public assets include explicitly admitted recovery adapter');
  } else {
    const report = await js(`(async()=>{
      const {openProgramLibrary,readProgramLibraryForRecovery,readDraftsForRecovery,verifyBackupManifest,inspectProgramLibraryActivation,planStorageCutover} = await import('/play/src/program-library-idb.js');
      const name='atto-idb-test-'+crypto.randomUUID();
      const legacy=JSON.stringify([{name:'legacy',source:'42',updatedAt:1}]);
      const check=(condition,label)=>{if(!condition)throw Error(label)};
      const rejects=async(p,pattern)=>{try{await p}catch(e){check(pattern.test(e.message),e.message);return}throw Error('expected rejection')};
      const opened=[];
      const open=async(raw)=>{const db=await openProgramLibrary({name,legacyRaw:raw});opened.push(db);return db};
      try {
        const preflight=raw=>inspectProgramLibraryActivation({name,legacyRaw:raw,readLegacy:()=>raw});
        const missing=await preflight(legacy);
        check(missing.kind==='migration-required'&&missing.legacyProgramCount===1,'fresh migration requires consent');
        check(!(await indexedDB.databases()).some(db=>db.name===name),'preflight does not create database');
        check((await preflight('invalid json')).kind==='invalid-legacy','malformed legacy prevents activation');
        const activate=async(snapshot,raw=legacy,target=name)=>{
          const db=await openProgramLibrary({name:target,legacyRaw:raw,readLegacy:()=>raw,activation:snapshot});
          opened.push(db);return db;
        };
        await rejects(activate(missing,'[]'),/Activation snapshot changed/);
        check(!(await indexedDB.databases()).some(db=>db.name===name),'changed legacy consent creates no database');
        const migrationId=crypto.randomUUID();
        const pendingJournal=JSON.stringify({version:1,phase:'pending',id:migrationId,legacyFingerprint:missing.legacyFingerprint});
        check(planStorageCutover(null,missing).kind==='begin','fresh database requires explicit migration');
        check(planStorageCutover(pendingJournal,missing).kind==='resume-create','interrupted migration before DB creation can resume');
        const a=await activate({...missing,cutoverId:migrationId}),b=await open(legacy);
        await rejects(activate(missing),/Activation snapshot changed/);
        check((await a.read()).revision===0,'fresh consent commits exactly once');
        const ready=await preflight(legacy);
        check(ready.kind==='ready'&&ready.revision===0&&ready.programCount===1,'existing migrated library recognized');
        check(ready.cutoverId===migrationId,'migration identity persisted in real database');
        const finalized=planStorageCutover(pendingJournal,ready);
        check(finalized.kind==='finalize'&&finalized.journal.phase==='active','interrupted migration after DB creation can finalize');
        const activeJournal=JSON.stringify(finalized.journal);
        check(planStorageCutover(activeJournal,ready).kind==='open-active','active authority matches database identity');
        check(planStorageCutover(null,ready).kind==='blocked','unowned database cannot be adopted implicitly');
        check(planStorageCutover(pendingJournal,{...ready,cutoverId:crypto.randomUUID()}).kind==='blocked','different database identity rejected');
        check((await preflight('[]')).kind==='legacy-diverged','divergence requires recovery');
        check((await preflight('invalid json')).kind==='invalid-legacy','invalid legacy leaves existing data recoverable');
        check((await a.read()).revision===0,'preflight never mutates existing data');
        let observed=0;
        await rejects(inspectProgramLibraryActivation({name,legacyRaw:legacy,
          readLegacy:()=>observed++===0?legacy:'[]'}),/inspect again/);
        check((await b.read()).programs[0].name==='legacy','initial migration');
        const create=(name)=>({kind:'create',name,source:'x',updatedAt:2});
        await Promise.all([a.mutate(create('A')),b.mutate(create('B'))]);
        const s=await a.read();
        check(s.revision===2&&s.programs.length===3,'independent writes retained');
        await rejects(activate(ready),/Activation snapshot changed/);
        const current=await preflight(legacy);
        check(current.cutoverId===migrationId,'library writes retain migration identity');
        check(planStorageCutover(pendingJournal,current).kind==='blocked','pending journal cannot finalize mutated database');
        check(planStorageCutover(activeJournal,current).kind==='open-active','active journal recognizes later revisions');
        const authorized=await activate(current);
        check((await authorized.read()).revision===2,'current consent opens existing library without mutation');
        const absentActivation=name+'-activation-absent';
        await rejects(activate(current,legacy,absentActivation),/Activation snapshot changed/);
        check(!(await indexedDB.databases()).some(db=>db.name===absentActivation),'existing consent cannot create missing database');
        const edit={kind:'replace',name:'A',source:'y',updatedAt:3};
        const outcomes=await Promise.allSettled([a.mutate(edit,s.revision),b.mutate({...edit,source:'z'},s.revision)]);
        check(outcomes.filter(x=>x.status==='fulfilled').length===1,'one conflicting edit wins');
        check(outcomes.filter(x=>x.status==='rejected'&&/revision conflict/.test(x.reason.message)).length===1,'conflicting edit rejected');
        const after=await a.read();
        check(after.revision===3,'exactly one revision increment');
        await rejects(b.mutate({kind:'delete',name:'A'},s.revision),/revision conflict/);
        await rejects(a.mutate(create('A')),/revision conflict/);
        await rejects(a.mutate({...create('oversized'),source:'x'.repeat(65537)}),/Invalid program library/);
        await rejects(openProgramLibrary({name,legacyRaw:'[]'}),/Legacy program library changed/);
        check(JSON.stringify(await b.read())===JSON.stringify(after),'rejections preserve state');
        const submitted=create('C');
        const pending=a.mutate(submitted);
        submitted.name='changed';
        await pending;
        check((await b.read()).programs.some(p=>p.name==='C'),'queued mutation snapshots input');
        const saved=await b.read();
        a.close();b.close();
        const c=await open(legacy);
        check(JSON.stringify(await c.read())===JSON.stringify(saved),'reopening preserves state');
        await c.mutate({kind:'delete',name:'A'},saved.revision);
        const final=await c.read();
        check(final.revision===saved.revision+1&&!final.programs.some(p=>p.name==='A'),'valid deletion commits once');
        await rejects(c.mutate({kind:'rename',name:'B',newName:'C',updatedAt:9},final.revision),/revision conflict/);
        await rejects(c.mutate({kind:'rename',name:'B',newName:'renamed',updatedAt:9},saved.revision),/revision conflict/);
        await c.mutate({kind:'rename',name:'B',newName:'renamed',updatedAt:9},final.revision);
        const renamed=await c.read();
        check(renamed.revision===6&&renamed.programs.find(p=>p.name==='renamed').source==='x','atomic rename preserves source');
        const backup=JSON.stringify({format:'atto.playground.programs.v1',programs:[
          {name:'renamed',source:'backup',updatedAt:10},{name:'imported',source:'new',updatedAt:10}]});
        await rejects(c.mutate({kind:'import',backup},renamed.revision),/revision conflict/);
        check(JSON.stringify(await c.read())===JSON.stringify(renamed),'reject import is atomic');
        await c.mutate({kind:'import',backup,onConflict:'keep'},renamed.revision);
        const kept=await c.read();
        check(kept.revision===7&&kept.programs.find(p=>p.name==='renamed').source==='x','keep preserves existing');
        await rejects(c.mutate({kind:'import',backup,onConflict:'replace'},renamed.revision),/revision conflict/);
        await c.mutate({kind:'import',backup,onConflict:'replace'},kept.revision);
        const replaced=await c.read();
        check(replaced.revision===8&&replaced.programs.find(p=>p.name==='renamed').source==='backup','replace updates atomically');
        // Test-only fault injection against a real browser transaction. Abort
        // after the write request succeeds, but before transaction completion.
        const originalPut=IDBObjectStore.prototype.put;
        let writeSucceeded=false;
        try {
          IDBObjectStore.prototype.put=function(...args){
            const request=originalPut.apply(this,args);
            if(this.name==='library'&&this.transaction.mode==='readwrite'){
              const tx=this.transaction;
              request.addEventListener('success',()=>{writeSucceeded=true;tx.abort();},{once:true});
            }
            return request;
          };
          await rejects(c.mutate(create('aborted')),/abort/i);
        } finally { IDBObjectStore.prototype.put=originalPut; }
        check(writeSucceeded,'write request succeeded before transaction abort');
        check(JSON.stringify(await c.read())===JSON.stringify(replaced),'late abort preserves committed record');
        // Synchronous quota error is injected, not an assertion about disk quota.
        try {
          IDBObjectStore.prototype.put=function(...args){
            if(this.name==='library')throw new DOMException('injected quota failure','QuotaExceededError');
            return originalPut.apply(this,args);
          };
          await rejects(c.mutate(create('quota-failed')),/quota failure/);
        } finally { IDBObjectStore.prototype.put=originalPut; }
        check(JSON.stringify(await c.read())===JSON.stringify(replaced),'quota rejection preserves record');
        await c.mutate(create('recovered'));
        const recovered=await c.read();
        check(recovered.revision===9&&recovered.programs.some(p=>p.name==='recovered'),'subsequent commit recovers');
        const selection=['legacy','recovered'];
        const pendingBackup=c.exportBackup(selection);
        selection.push('renamed');
        const portable=JSON.parse(await pendingBackup);
        check(portable.format==='atto.playground.programs.v1','backup format');
        check(portable.programs.map(p=>p.name).sort().join(',')==='legacy,recovered','selection captured before read');
        await rejects(c.exportBackup(['missing']),/Selected saved program not found/);
        check(JSON.stringify(await c.read())===JSON.stringify(recovered),'backup does not mutate revision or data');
        // Explicit recovery is based on the exact snapshot observed by the user.
        const changed=JSON.stringify([{name:'legacy',source:'old-tab-edit',updatedAt:11},
          {name:'from-old-tab',source:'new',updatedAt:11}]);
        let confirmation;
        try {await openProgramLibrary({name,legacyRaw:changed});throw Error('expected divergence');}
        catch(e){check(/explicit recovery required/.test(e.message),'legacy divergence');confirmation=e.recovery;}
        check(confirmation.revision===recovered.revision,'recovery observes current revision');
        const recovery={expectedLegacy:confirmation.expectedLegacy,expectedRevision:confirmation.revision,onConflict:'reject'};
        await rejects(openProgramLibrary({name,legacyRaw:changed,recovery}),/revision conflict/);
        check(JSON.stringify(await c.read())===JSON.stringify(recovered),'recovery rejection preserves database');
        const d=await openProgramLibrary({name,legacyRaw:changed,recovery:{...recovery,onConflict:'keep'}});
        opened.push(d);
        const merged=await d.read();
        check(merged.revision===10&&merged.programs.find(p=>p.name==='legacy').source==='42','explicit keep preserves database value');
        check(merged.programs.some(p=>p.name==='from-old-tab'),'recovery includes new legacy program');
        await rejects(c.mutate(create('stale-handle')),/explicit recovery required/);
        await rejects(openProgramLibrary({name,legacyRaw:changed,recovery:{...recovery,onConflict:'keep'}}),/fingerprint conflict/);
        check(JSON.stringify(await d.read())===JSON.stringify(merged),'stale handle and replay leave data intact');
        // A legacy fingerprint can recur. It must not revive a stale handle.
        let again;
        try {await openProgramLibrary({name,legacyRaw:legacy});throw Error('expected divergence');}
        catch(e){check(/explicit recovery required/.test(e.message),'legacy reversion divergence');again=e.recovery;}
        const e=await openProgramLibrary({name,legacyRaw:legacy,recovery:{
          expectedLegacy:again.expectedLegacy,expectedRevision:again.revision,onConflict:'keep'}});
        opened.push(e);
        const restored=await e.read();
        check(restored.revision===11,'reversion commits once');
        await rejects(c.mutate(create('stale-after-reversion')),/explicit recovery required/);
        await rejects(d.mutate(create('stale-second-handle')),/explicit recovery required/);
        check(JSON.stringify(await e.read())===JSON.stringify(restored),'recurring fingerprint does not revive old handles');
        const all=await e.exportBackupParts();
        check(all.revision===restored.revision,'multipart snapshot revision');
        check(JSON.stringify(all.parts.flatMap(part=>JSON.parse(part).programs))===JSON.stringify(restored.programs),'multipart preserves exact snapshot');
        check(JSON.stringify(await e.read())===JSON.stringify(restored),'multipart export does not mutate');
        const splitBackup=programs=>JSON.stringify({format:'atto.playground.programs.v1',programs});
        const parts=[splitBackup(restored.programs.slice(0,2)),splitBackup(restored.programs.slice(2))];
        await rejects(e.mutate({kind:'importParts',parts,onConflict:'replace'},restored.revision-1),/revision conflict/);
        await rejects(e.mutate({kind:'importParts',parts:[parts[0],parts[0]],onConflict:'replace'},restored.revision),/Invalid program library/);
        await rejects(e.mutate({kind:'importParts',parts,onConflict:'reject'},restored.revision),/revision conflict/);
        check(JSON.stringify(await e.read())===JSON.stringify(restored),'rejected multipart restore preserves snapshot');
        const complete=await e.mutate({kind:'importParts',parts,onConflict:'replace'},restored.revision);
        check(complete.revision===restored.revision+1,'multipart restore commits one revision');
        check(JSON.stringify(complete.programs)===JSON.stringify(restored.programs),'multipart restore preserves order');
        const bundle=await e.exportBackupBundle();
        check(bundle.manifest.revision===complete.revision,'bundle snapshot revision');
        check(bundle.manifest.programCount===complete.programs.length,'bundle program count');
        await rejects(e.mutate({kind:'importBundle',manifest:bundle.manifest,parts:[],onConflict:'replace'},complete.revision),/Invalid program library/);
        await rejects(e.mutate({kind:'importBundle',manifest:bundle.manifest,parts:[bundle.parts[0]+' ',...bundle.parts.slice(1)],onConflict:'replace'},complete.revision),/Backup manifest part mismatch/);
        await rejects(e.mutate({kind:'importBundle',...bundle,onConflict:'replace'},complete.revision-1),/revision conflict/);
        check(JSON.stringify(await e.read())===JSON.stringify(complete),'rejected bundle restores preserve snapshot');
        const bundleRestored=await e.mutate({kind:'importBundle',...bundle,onConflict:'replace'},complete.revision);
        check(bundleRestored.revision===complete.revision+1,'verified bundle commits once');
        check(JSON.stringify(bundleRestored.programs)===JSON.stringify(complete.programs),'verified bundle preserves contents');
        // A malformed legacy snapshot must not prevent read-only recovery.
        await rejects(openProgramLibrary({name,legacyRaw:'invalid json'}),/JSON|Unexpected/i);
        const inspected=await readProgramLibraryForRecovery({name});
        check(inspected.revision===bundleRestored.revision,'recovery revision');
        check(inspected.legacyEpoch===11,'recovery epoch');
        check(JSON.stringify(inspected.programs)===JSON.stringify(bundleRestored.programs),'recovery snapshot exact');
        check(JSON.stringify(await verifyBackupManifest(inspected.manifest,inspected.parts))===JSON.stringify(bundleRestored.programs),'recovery bundle verified');
        check(JSON.stringify(await e.read())===JSON.stringify(bundleRestored),'recovery never mutates');
        // Drafts use a distinct transaction record and revision, so a draft
        // never becomes a saved program or advances its library revision.
        const draftId=crypto.randomUUID(), otherId=crypto.randomUUID();
        const draft={id:draftId,name:'  unfinished  ',source:'// 🚀',updatedAt:1};
        const d0=await e.readDrafts();
        check(d0.revision===0&&d0.drafts.length===0,'initial draft state');
        const savedDraft=await e.checkpointDraft(draft,d0.revision);
        check(savedDraft.revision===1&&savedDraft.drafts[0].name===draft.name,'checkpoint preserves raw name');
        const another=await open(legacy);
        const competing=await Promise.allSettled([
          e.checkpointDraft({...draft,source:'left'},1),
          another.checkpointDraft({id:otherId,name:'',source:'right',updatedAt:2},1)
        ]);
        check(competing.filter(v=>v.status==='fulfilled').length===1,'one checkpoint revision winner');
        check(competing.filter(v=>v.status==='rejected'&&/Draft checkpoint revision conflict/.test(v.reason.message)).length===1,'stale checkpoint rejected');
        const d2=await e.readDrafts();
        check(d2.revision===2,'one checkpoint revision increment');
        await rejects(another.discardDraft(draftId,1),/Draft checkpoint revision conflict/);
        another.close();
        const reopened=await open(legacy);
        check(JSON.stringify(await reopened.readDrafts())===JSON.stringify(d2),'checkpoint survives reopening');
        await rejects(openProgramLibrary({name,legacyRaw:'invalid json'}),/JSON|Unexpected/i);
        check(JSON.stringify(await readDraftsForRecovery({name}))===JSON.stringify(d2),'draft recovery bypasses malformed legacy');
        check(JSON.stringify(await reopened.readDrafts())===JSON.stringify(d2),'read-only draft recovery does not mutate');
        check(JSON.stringify(await reopened.read())===JSON.stringify(bundleRestored),'checkpoint never changes saved programs');
        const originalDraftPut=IDBObjectStore.prototype.put;
        try{
          IDBObjectStore.prototype.put=function(...args){
            const request=originalDraftPut.apply(this,args);
            if(args[1]==='draft-checkpoints')request.addEventListener('success',()=>this.transaction.abort());
            return request;
          };
          await rejects(reopened.checkpointDraft({...draft,source:'aborted'},d2.revision),/abort/i);
        }finally{IDBObjectStore.prototype.put=originalDraftPut;}
        check(JSON.stringify(await reopened.readDrafts())===JSON.stringify(d2),'aborted checkpoint preserves durable state');
        const discarded=await reopened.discardDraft(draftId,d2.revision);
        check(discarded.revision===3&&!discarded.drafts.some(d=>d.id===draftId),'explicit discard advances revision');
        check(JSON.stringify(await reopened.read())===JSON.stringify(bundleRestored),'discard never changes saved programs');
        // Opt-in recovery controls exercise the actual picker against IndexedDB.
        const {installProgramPicker}=await import('/play/src/program-picker.js');
        const element=tag=>document.createElement(tag);
        const selector=element('select'),savedGroup=element('optgroup'),editor=element('textarea');
        selector.append(new Option('Hello','hello'),new Option('New','custom:new'),savedGroup);
        const nameInput=element('input'),saveButton=element('button'),deleteButton=element('button'),status=element('span');
        const list=element('select'),checkpointButton=element('button'),restoreButton=element('button'),
          discardButton=element('button'),refreshButton=element('button'),recoveryStatus=element('span');
        const originalConfirm=window.confirm;
        let pauseRead=null,signalRead=null,invalidations=0,checkpointId=crypto.randomUUID();
        const recoveryLibrary={
          readDrafts:async()=>{
            const captured=await reopened.readDrafts();
            if(pauseRead){const wait=pauseRead;signalRead();await wait;}
            return captured;
          },
          checkpointDraft:(...args)=>reopened.checkpointDraft(...args),
          discardDraft:(...args)=>reopened.discardDraft(...args)
        };
        const waitFor=async(condition)=>{
          const end=performance.now()+3000;
          while(!condition()){
            if(performance.now()>end)throw Error('draft recovery UI timeout: '+recoveryStatus.textContent);
            await new Promise(resolve=>setTimeout(resolve,5));
          }
        };
        const picker=installProgramPicker({selector,editor,nameInput,saveButton,deleteButton,savedGroup,status,
          loadSample:async()=> 'sample',onSelectionStart:()=>{invalidations++;},
          draftRecovery:{library:recoveryLibrary,list,checkpointButton,restoreButton,discardButton,refreshButton,
            recoveryStatus,makeId:()=>checkpointId,now:()=>99}});
        try{
          await picker.initialize('initial shared source');
          await waitFor(()=>!refreshButton.disabled);
          const initialDrafts=await reopened.readDrafts();
          editor.value='checkpoint source';editor.dispatchEvent(new Event('input'));
          nameInput.value='  unfinished name  ';nameInput.dispatchEvent(new Event('input'));
          check(JSON.stringify(await reopened.readDrafts())===JSON.stringify(initialDrafts),'typing never implicitly checkpoints');
          let resume;const started=new Promise(resolve=>{signalRead=resolve;});
          pauseRead=new Promise(resolve=>{resume=resolve;});
          checkpointButton.click();await started;
          editor.value='newer edit';editor.dispatchEvent(new Event('input'));
          nameInput.value='newer name';nameInput.dispatchEvent(new Event('input'));
          resume();pauseRead=null;
          await waitFor(()=>!checkpointButton.disabled);
          const checkpointed=await reopened.readDrafts();
          const stored=checkpointed.drafts.find(d=>d.id===checkpointId);
          check(stored?.source==='checkpoint source'&&stored.name==='  unfinished name  ','checkpoint captures input before awaiting storage');
          check(editor.value==='newer edit'&&nameInput.value==='newer name'&&recoveryStatus.textContent.includes('newer editor changes'),'checkpoint never clobbers newer edits');
          checkpointButton.click();await waitFor(()=>!checkpointButton.disabled);
          check(recoveryStatus.textContent.includes('identifier already exists')&&JSON.stringify(await reopened.readDrafts())===JSON.stringify(checkpointed),'ID collision never overwrites a checkpoint');
          list.value=checkpointId;list.dispatchEvent(new Event('change'));
          window.confirm=()=>false;restoreButton.click();await waitFor(()=>!restoreButton.disabled);
          check(editor.value==='newer edit','cancelled restore preserves editor');
          window.confirm=()=>true;
          const startedRestore=new Promise(resolve=>{signalRead=resolve;});
          pauseRead=new Promise(resolve=>{resume=resolve;});
          restoreButton.click();await startedRestore;
          editor.value='edited during restore';editor.dispatchEvent(new Event('input'));
          resume();pauseRead=null;await waitFor(()=>!restoreButton.disabled);
          check(editor.value==='edited during restore'&&recoveryStatus.textContent.includes('Editor changed'),'late restore cannot overwrite newer typing');
          // A peer commits a new checkpoint while the list retains its old revision.
          const peerId=crypto.randomUUID();
          const peer=await reopened.checkpointDraft({id:peerId,name:'peer',source:'peer source',updatedAt:100},checkpointed.revision);
          restoreButton.click();await waitFor(()=>!restoreButton.disabled);
          check(editor.value==='edited during restore'&&recoveryStatus.textContent.includes('Checkpoint list changed'),'stale restore requires new confirmation');
          restoreButton.click();await waitFor(()=>!restoreButton.disabled);
          check(editor.value===stored.source&&nameInput.value===stored.name&&selector.value==='custom:new'&&!saveButton.hidden&&deleteButton.hidden,'explicit restore is an unsaved custom copy');
          check(invalidations===1&&JSON.stringify(await reopened.readDrafts())===JSON.stringify(peer),'restore invalidates artifacts but retains checkpoint');
          window.confirm=()=>false;discardButton.click();await waitFor(()=>!discardButton.disabled);
          check(JSON.stringify(await reopened.readDrafts())===JSON.stringify(peer),'cancelled discard preserves checkpoint');
          window.confirm=()=>true;discardButton.click();await waitFor(()=>!refreshButton.disabled);
          const afterDiscard=await reopened.readDrafts();
          check(!afterDiscard.drafts.some(d=>d.id===checkpointId)&&editor.value===stored.source,'explicit discard never changes editor');
          check(list.value===''&&restoreButton.disabled&&discardButton.disabled,'removed checkpoint must not select another recovery target');
          check(JSON.stringify(await reopened.read())===JSON.stringify(bundleRestored),'recovery controls never mutate saved library');
        }finally{window.confirm=originalConfirm;picker.close();}
        check(refreshButton.disabled&&checkpointButton.disabled,'closed recovery controls disabled');
        const absent=name+'-absent';
        await rejects(readProgramLibraryForRecovery({name:absent}),/not found/);
        await rejects(readDraftsForRecovery({name:absent}),/not found/);
        check(!(await indexedDB.databases()).some(db=>db.name===absent),'recovery does not create missing database');
        return {revision:bundleRestored.revision,names:bundleRestored.programs.map(p=>p.name).sort()};
      } finally {
        for(const db of opened)db.close();
        await new Promise((resolve,reject)=>{
          const r=indexedDB.deleteDatabase(name);r.onsuccess=resolve;r.onerror=()=>reject(r.error);
          r.onblocked=()=>reject(Error('test database cleanup blocked'));
        });
      }
    })()`);
    assert.deepEqual(report,{revision:13,names:['C','from-old-tab','imported','legacy','recovered','renamed']});
    ok('experimental IndexedDB: concurrency, migration, rename, import, late abort, quota injection and explicit legacy recovery');
  }
  if (!process.env.ATTO_STATIC_ROOT) {
    // Separate tabs in the same browser profile and origin share IndexedDB,
    // but have distinct JS execution environments and database connections.
    const name=await js("'atto-idb-tabs-'+crypto.randomUUID()");
    const literal=JSON.stringify(name);
    const created=await cdp('Target.createTarget',{url:'about:blank'});
    let sessionId;
    const key=JSON.stringify(name+'-legacy');
    const open=`(async()=>{const {openProgramLibrary}=await import('/play/src/program-library-idb.js');window.__idbTab=await openProgramLibrary({name:${literal},readLegacy:()=>localStorage.getItem(${key})});return true})()`;
    const close="(()=>{window.__pickerTest?.picker.close();delete window.__pickerTest;window.__idbSession?.close();delete window.__idbSession;window.__idbTab?.close();delete window.__idbTab;return true})()";
    const peer=async expression=>{
      const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},sessionId);
      if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
      return r.result?.value;
    };
    try {
      sessionId=(await cdp('Target.attachToTarget',{targetId:created.targetId,flatten:true})).sessionId;
      assert.ok(sessionId);
      const navigation=await cdp('Page.navigate',{url:base},sessionId);
      assert.ok(!navigation.errorText,navigation.errorText);
      await poll(()=>peer(`location.origin===${JSON.stringify(new URL(base).origin)}&&document.readyState==='complete'`),'independent storage tab');
      assert.deepEqual(await Promise.all([js(open),peer(open)]),[true,true]);
      const create=name=>`window.__idbTab.mutate({kind:'create',name:${JSON.stringify(name)},source:'x',updatedAt:1}).then(s=>s.revision)`;
      const revisions=await Promise.all([js(create('A')),peer(create('B'))]);
      assert.deepEqual(revisions.sort((a,b)=>a-b),[1,2]);
      const read="window.__idbTab.read()";
      const snapshots=await Promise.all([js(read),peer(read)]);
      assert.deepEqual(snapshots[0],snapshots[1]);
      assert.deepEqual(snapshots[0].programs.map(p=>p.name).sort(),['A','B']);
      const replace=source=>`window.__idbTab.mutate({kind:'replace',name:'A',source:${JSON.stringify(source)},updatedAt:2},2).then(()=>true,e=>{if(!/revision conflict/.test(e.message))throw e;return false})`;
      const outcomes=await Promise.all([js(replace('left')),peer(replace('right'))]);
      assert.equal(outcomes.filter(Boolean).length,1);
      const final=await Promise.all([js(read),peer(read)]);
      assert.deepEqual(final[0],final[1]);
      assert.equal(final[0].revision,3);
      assert.equal(final[0].programs.find(p=>p.name==='A').source,outcomes[0]?'left':'right');
      assert.equal(final[0].programs.find(p=>p.name==='B').source,'x');
      ok('independent Chromium tabs serialize creates and reject stale competing edits');
      // Use an isolated test key, never the actual editor's legacy key.
      await peer(`localStorage.setItem(${key},'[]')`);
      // localStorage propagation across renderer processes is asynchronous.
      // The fence promises rejection after observation, not a transaction
      // spanning localStorage and IndexedDB. Require both tabs to see it.
      await poll(async()=> (await js(`localStorage.getItem(${key})`))==='[]' && (await peer(`localStorage.getItem(${key})`))==='[]','legacy change visible in both tabs');
      const blocked=source=>`window.__idbTab.mutate({kind:'create',name:'blocked',source:${JSON.stringify(source)},updatedAt:3}).then(()=>false,e=>/Live legacy snapshot changed or unreadable/.test(e.message))`;
      assert.deepEqual(await Promise.all([js(blocked('left')),peer(blocked('right'))]),[true,true]);
      await peer(`localStorage.removeItem(${key})`);
      await poll(async()=> (await js(`localStorage.getItem(${key})===null`)) && (await peer(`localStorage.getItem(${key})===null`)),'legacy reversion visible in both tabs');
      assert.deepEqual(await Promise.all([js(blocked('left')),peer(blocked('right'))]),[true,true]);
      assert.deepEqual(await Promise.all([js(read),peer(read)]),[final[0],final[0]]);
      await js(close);
      assert.equal(await js(open),true);
      assert.equal(await js(create('fresh')),4);
      assert.equal((await peer(read)).revision,4);
      ok('observed legacy change fences both tabs until fresh open even after key reversion');
      // Both sessions open fresh after the legacy observation fence.
      await peer(close);
      assert.equal(await peer(open),true);
      const startSession=`(async()=>{const {createEditorLibrarySession}=await import('/play/src/program-library-idb.js');window.__idbObserved=-1;window.__idbSession=createEditorLibrarySession({library:window.__idbTab,channel:new BroadcastChannel(${literal}),onChange:s=>window.__idbObserved=s.revision});window.__idbDraft=await window.__idbSession.load('A');return window.__idbDraft.revision})()`;
      assert.deepEqual(await Promise.all([js(startSession),peer(startSession)]),[4,4]);
      const commitEdit=source=>`window.__idbSession.commit({kind:'replace',name:'A',source:${JSON.stringify(source)},updatedAt:4},window.__idbDraft.revision).then(s=>s.revision,e=>{if(!/revision conflict/.test(e.message))throw e;return -1})`;
      assert.equal(await js(commitEdit('new editor value')),5);
      await poll(()=>peer("window.__idbObserved===5"),'BroadcastChannel revision observation');
      assert.equal(await peer("window.__idbDraft.revision"),4);
      assert.equal(await peer(commitEdit('stale editor value')),-1);
      assert.equal((await js(read)).programs.find(p=>p.name==='A').source,'new editor value');
      ok('editor sessions refresh from advisory cross-tab notifications without overwriting stale drafts');
      // Exercise the actual program-picker controls with the experimental
      // session injected. Detached controls avoid disturbing the live editor.
      const setupPicker=`(async()=>{
        const {installProgramPicker}=await import('/play/src/program-picker.js');
        const make=tag=>document.createElement(tag);
        const selector=make('select'),savedGroup=make('optgroup'),editor=make('textarea');
        selector.append(new Option('Hello','hello'),new Option('New','custom:new'),savedGroup);
        const nameInput=make('input'),saveButton=make('button'),deleteButton=make('button'),status=make('span');
        const session=window.__idbSession;
        const picker=installProgramPicker({selector,savedGroup,editor,nameInput,saveButton,deleteButton,status,
          loadSample:async()=> 'sample',librarySession:session});
        window.__pickerTest={selector,editor,nameInput,saveButton,deleteButton,status,picker};
        await picker.initialize(null,'saved:A');
        return editor.value;
      })()`;
      assert.deepEqual(await Promise.all([js(setupPicker),peer(setupPicker)]),['new editor value','new editor value']);
      const typeSource=source=>`(()=>{const p=window.__pickerTest;p.editor.value=${JSON.stringify(source)};p.editor.dispatchEvent(new Event('input'));return true})()`;
      const save="window.__pickerTest.saveButton.click()";
      await js(typeSource('captured save'));
      await js(`(()=>{window.__pickerTest.saveButton.click();return ${typeSource('newer unsaved typing')};})()`);
      await poll(()=>js("!window.__pickerTest.saveButton.disabled&&window.__pickerTest.status.textContent.startsWith('Saved')"),'picker save completion');
      assert.equal(await js("window.__pickerTest.editor.value"),'newer unsaved typing');
      assert.equal((await js(read)).programs.find(p=>p.name==='A').source,'captured save');
      await poll(()=>peer("window.__idbObserved===6"),'picker peer observation');
      await peer(typeSource('stale picker edit'));
      await peer(save);
      await poll(()=>peer("window.__pickerTest.status.textContent.includes('revision conflict')"),'picker stale save rejection');
      assert.equal(await peer("window.__pickerTest.editor.value"),'stale picker edit');
      assert.equal((await js(read)).revision,6);
      // The peer may explicitly reload the saved selection, but may not
      // silently change the old draft's revision on list refresh.
      assert.equal(await peer("window.__pickerTest.selector.value"),'saved:A');
      ok('actual picker preserves in-flight typing and stale peer drafts');
      const nameFence=await js(`(async()=>{
        const {installProgramPicker}=await import('/play/src/program-picker.js');
        const make=tag=>document.createElement(tag);
        const selector=make('select'),savedGroup=make('optgroup'),editor=make('textarea');
        selector.append(new Option('Hello','hello'),new Option('New','custom:new'),savedGroup);
        const nameInput=make('input'),saveButton=make('button'),deleteButton=make('button'),status=make('span');
        let resolveSample,loading=false,prompts=0;
        const picker=installProgramPicker({selector,savedGroup,editor,nameInput,saveButton,deleteButton,status,
          loadSample:()=>new Promise(resolve=>{resolveSample=resolve;}),
          onLoadingChange:value=>{loading=value;},librarySession:window.__idbSession});
        const confirm=window.confirm;
        try{
          await picker.initialize(null,'custom:new');
          const initial=editor.value;
          nameInput.value='named draft';
          nameInput.dispatchEvent(new Event('input'));
          window.confirm=()=>{prompts++;return false;};
          selector.value='hello';selector.dispatchEvent(new Event('change'));
          if(prompts!==1||selector.value!=='custom:new'||nameInput.value!=='named draft'||editor.value!==initial)
            throw Error('name-only draft lost or no discard confirmation');
          window.confirm=()=>true;
          selector.value='hello';selector.dispatchEvent(new Event('change'));
          if(!loading||typeof resolveSample!=='function')throw Error('expected pending sample');
          nameInput.value='typed during load';nameInput.dispatchEvent(new Event('input'));
          resolveSample('late sample');
          await Promise.resolve();await Promise.resolve();
          if(loading||selector.value!=='custom:new'||nameInput.value!=='typed during load'||editor.value!==initial)
            throw Error('name input did not fence late sample');
          return true;
        }finally{window.confirm=confirm;picker.close();}
      })()`);
      assert.equal(nameFence,true);
      ok('name-only unsaved drafts and name edits during pending loads are preserved');
      // The delete transaction is asynchronous; edits made before its
      // completion must remain in the custom draft, including the name.
      await js("(()=>{const p=window.__pickerTest,confirm=window.confirm;try{window.confirm=()=>true;p.deleteButton.click();p.editor.value='replacement source during delete';p.editor.dispatchEvent(new Event('input'));p.nameInput.value='replacement name during delete';p.nameInput.dispatchEvent(new Event('input'));return true;}finally{window.confirm=confirm;}})()");
      await poll(()=>js("!window.__pickerTest.saveButton.disabled&&window.__pickerTest.status.textContent.startsWith('Saved program deleted')"),'picker delete completion');
      assert.equal(await js("window.__pickerTest.selector.value"),'custom:new');
      assert.equal(await js("window.__pickerTest.editor.value"),'replacement source during delete');
      assert.equal(await js("window.__pickerTest.nameInput.value"),'replacement name during delete');
      assert.equal((await js(read)).revision,7);
      assert.equal((await js(read)).programs.some(p=>p.name==='A'),false);
      assert.equal((await js(read)).programs.some(p=>p.name==='replacement name during delete'),false);
      ok('asynchronous deletion preserves newer source and name as an unsaved custom draft');



    } finally {
      if(sessionId)await peer(close).catch(()=>{});
      await js(close).catch(()=>{});
      await js(`localStorage.removeItem(${key})`).catch(()=>{});
      await cdp('Target.closeTarget',{targetId:created.targetId}).catch(()=>{});
      await js(`new Promise((resolve,reject)=>{const r=indexedDB.deleteDatabase(${literal});r.onsuccess=()=>resolve(true);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('tab test cleanup blocked'))})`);
    }
  }
  const createBefore = await js("localStorage.getItem('atto.playground.saved-programs.v1')");
  for (const suffix of ['create/', 'create', 'create/?create&smoke=1']) {
    const navigation = await cdp('Page.navigate',{url:base+suffix});
    assert.ok(!navigation.errorText, 'Project navigation failed: '+navigation.errorText);
    await poll(async()=>await js("['/play/create','/play/create/'].includes(location.pathname) && document.querySelectorAll('[data-project-file]').length === 5"),'Dedicated project page');
    assert.match(await js("location.pathname"), /^\/play\/create\/?$/);
    assert.equal(await js("document.querySelector('#example')"), null);
    assert.equal(await js("document.querySelector('#compile-project').disabled"), true);
    assert.equal(await js("document.querySelector('meta[http-equiv=refresh]')"), null);
    assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.v1')"), createBefore);
  }
  await poll(()=>js("document.querySelector('#export-project')?.disabled === false"),'Local project export enabled');
  const projectRequests = requests.length;
  await js("document.querySelector('#file-4').value='edited discount'");
  await click('export-project');
  const exportedProjectPath = join(downloads,'demo.atto-project.json');
  const exportedProject = await poll(async()=>JSON.parse(await readFile(exportedProjectPath,'utf8')),'Project JSON export');
  assert.equal(exportedProject.format,'atto.project.v1');
  assert.equal(exportedProject.entry,'main.atto');
  assert.deepEqual(exportedProject.files.map(f=>f.path),['main.atto','math.atto','fee.atto','tax.atto','discount.atto']);
  assert.equal(exportedProject.files[4].source,'edited discount');
  await rm(exportedProjectPath);
  assert.ok(!requests.slice(projectRequests).some(r=>/compiler-worker|runner-worker|atto_compiler[.]wasm/.test(r.url)));
  assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.v1')"),createBefore);
  ok('project export preserves independent edited files without compilation or storage writes');
  for (const url of [base+'?create',base.slice(0,-1)+'?create',base+'?create=1',base+'?create&smoke=1']) {
    await navigate(url);
    await poll(async()=>await js("document.querySelector('#example')?.value === 'custom:new'"),'Create query selects custom draft');
    assert.equal((await view()).source, 'pub fnc main(): int { return 0; }\n');
    assert.equal((await view()).downloadDisabled,true);
    assert.equal(await js("document.querySelectorAll('[data-project-file]').length"),0);
    assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.v1')"),createBefore);
  }
  ok('dedicated project route remains distinct; bare and legacy create query open an unsaved draft');
  // Exercise the shipped localStorage picker, not only the IndexedDB prototype.
  const localDrafts = await js(`(async()=>{
    const {installProgramPicker}=await import('/play/src/program-picker.js');
    const {STORAGE_KEY}=await import('/play/src/saved-programs.js');
    const before=localStorage.getItem(STORAGE_KEY), originalConfirm=window.confirm;
    const make=tag=>document.createElement(tag);
    const selector=make('select'), savedGroup=make('optgroup'), editor=make('textarea');
    selector.append(new Option('Hello','hello'),new Option('New','custom:new'),savedGroup);
    const nameInput=make('input'),saveButton=make('button'),deleteButton=make('button'),status=make('span');
    let resolveSample,prompts=0,loading=false;
    const check=(condition,message)=>{if(!condition)throw Error(message)};
    const switchTo=value=>{selector.value=value;selector.dispatchEvent(new Event('change'));};
    const mutate=async button=>{
      button.click();
      for(let i=0;i<200&&button.disabled;i++)await new Promise(r=>setTimeout(r,10));
      check(!button.disabled,'storage operation completed');
    };
    try {
      localStorage.removeItem(STORAGE_KEY);
      const picker=installProgramPicker({selector,savedGroup,editor,nameInput,saveButton,deleteButton,status,
        loadSample:()=>new Promise(resolve=>{resolveSample=resolve}),
        onLoadingChange:value=>{loading=value}});
      await picker.initialize(null,'custom:new');
      const initial=editor.value;
      nameInput.value='named draft';
      nameInput.dispatchEvent(new Event('input'));
      window.confirm=()=>{prompts++;return false};
      switchTo('hello');
      check(prompts===1&&selector.value==='custom:new'&&nameInput.value==='named draft'&&editor.value===initial,'name-only draft must be preserved');
      window.confirm=()=>true;
      switchTo('hello');
      check(loading&&typeof resolveSample==='function','sample load pending');
      nameInput.value='late name';
      nameInput.dispatchEvent(new Event('input'));
      resolveSample('late sample');
      await Promise.resolve();await Promise.resolve();
      check(!loading&&selector.value==='custom:new'&&editor.value===initial&&nameInput.value==='late name','name edit cancels pending load');
      await mutate(saveButton);
      check(selector.value==='saved:late name','saved selection');
      await mutate(deleteButton);
      check(selector.value==='custom:new'&&editor.value===initial,'deleted source retained');
      window.confirm=()=>{prompts++;return false};
      switchTo('hello');
      check(prompts===2&&selector.value==='custom:new'&&editor.value===initial,'deleted program must remain dirty');
      nameInput.value='second';
      await mutate(saveButton);
      switchTo('custom:new');
      const option=new Option('Missing','saved:missing');
      savedGroup.append(option);
      switchTo('saved:missing');
      check(selector.value==='custom:new'&&editor.value===initial&&status.textContent.includes('not found'),'missing program preserves selection and source');
      // Simulate a peer's committed change while this editor holds an older record.
      switchTo('saved:second');
      const {saveProgram,readPrograms,deleteProgram}=await import('/play/src/saved-programs.js');
      saveProgram(localStorage,'second','peer source',123);
      editor.value='local draft';
      editor.dispatchEvent(new Event('input'));
      const peer=localStorage.getItem(STORAGE_KEY);
      await mutate(saveButton);
      check(localStorage.getItem(STORAGE_KEY)===peer&&editor.value==='local draft'&&status.textContent.includes('changed in another tab'),'stale save must preserve both versions');
      window.confirm=()=>true;
      await mutate(deleteButton);
      check(localStorage.getItem(STORAGE_KEY)===peer&&editor.value==='local draft'&&status.textContent.includes('changed in another tab'),'stale delete must preserve both versions');
      nameInput.value='recovered copy';
      await mutate(saveButton);
      check(readPrograms(localStorage).some(p=>p.name==='second'&&p.source==='peer source')&&readPrograms(localStorage).some(p=>p.name==='recovered copy'&&p.source==='local draft'),'save as preserves both versions');
      deleteProgram(localStorage,'recovered copy');
      await mutate(saveButton);
      check(!readPrograms(localStorage).some(p=>p.name==='recovered copy')&&editor.value==='local draft'&&status.textContent.includes('changed in another tab'),'peer deletion must not silently resurrect a record');
      nameInput.value='second';
      window.confirm=()=>{saveProgram(localStorage,'second','newer peer source',124);return true;};
      await mutate(saveButton);
      check(readPrograms(localStorage).find(p=>p.name==='second').source==='newer peer source'&&editor.value==='local draft','collision confirmation must not overwrite a newer observed record');
      const {STORAGE_WRITE_LOCK,STORAGE_AUTHORITY_KEY}=await import('/play/src/saved-programs.js');
      const wait=async predicate=>{for(let i=0;i<200&&!predicate();i++)await new Promise(r=>setTimeout(r,10));check(predicate(),'lock test timed out');};
      let unlock,entered=false;
      const holding=navigator.locks.request(STORAGE_WRITE_LOCK,()=>{entered=true;return new Promise(r=>{unlock=r;});});
      await wait(()=>entered);
      window.confirm=()=>true;
      nameInput.value='queued save';
      editor.value='captured source';
      saveButton.click();
      check(saveButton.disabled,'queued save blocks duplicate action');
      nameInput.value='newer name';nameInput.dispatchEvent(new Event('input'));
      editor.value='newer source';editor.dispatchEvent(new Event('input'));
      try {
        check(!readPrograms(localStorage).some(p=>p.name==='queued save'),'queued save cannot write before lock acquisition');
      } finally {unlock();await holding;}
      await wait(()=>!saveButton.disabled);
      check(readPrograms(localStorage).find(p=>p.name==='queued save')?.source==='captured source','queued save snapshots requested data');
      check(nameInput.value==='newer name'&&editor.value==='newer source','newer input remains unsaved');
      entered=false;
      const secondHold=navigator.locks.request(STORAGE_WRITE_LOCK,()=>{entered=true;return new Promise(r=>{unlock=r;});});
      await wait(()=>entered);
      const oldMarker=localStorage.getItem(STORAGE_AUTHORITY_KEY),beforeFence=localStorage.getItem(STORAGE_KEY);
      try {
        saveButton.click();
        localStorage.setItem(STORAGE_AUTHORITY_KEY,'migration-pending');
        unlock();await secondHold;
        await wait(()=>!saveButton.disabled);
        check(status.textContent.includes('read-only')&&localStorage.getItem(STORAGE_KEY)===beforeFence,'late marker fences queued mutation');
        check(nameInput.value==='newer name'&&editor.value==='newer source','fenced mutation preserves draft');
      } finally {
        unlock();
        if(oldMarker===null)localStorage.removeItem(STORAGE_AUTHORITY_KEY);else localStorage.setItem(STORAGE_AUTHORITY_KEY,oldMarker);
      }
      picker.close();
      return true;
    } finally {
      window.confirm=originalConfirm;
      if(before===null)localStorage.removeItem(STORAGE_KEY);else localStorage.setItem(STORAGE_KEY,before);
    }
  })()`);
  assert.equal(localDrafts,true);
  assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.v1')"),createBefore);
  ok('shipped picker preserves named drafts, late edits, deleted source and missing-selection state');
  // A name alone is user input: cancelling a program switch must retain it.
  const namedDraft = await js("(()=>{const n=document.querySelector('#program-name'),s=document.querySelector('#example');n.value='Not yet saved';const original=window.confirm;let calls=0;try{window.confirm=()=>{calls++;return false};s.value='hello';s.dispatchEvent(new Event('change',{bubbles:true}));return {calls,selected:s.value,name:n.value}}finally{window.confirm=original}})()");
  assert.deepEqual(namedDraft,{calls:1,selected:'custom:new',name:'Not yet saved'});
  assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.v1')"),createBefore);
  await click('share');
  await poll(async()=>await js("location.hash.startsWith('#code=') && location.search === ''"),'share URL drops entry query');
  assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.v1')"),createBefore);
  ok('name-only edits survive a cancelled selection and sharing drops entry flags without saving');
  // Invalid source links must not fall through to smoke or showcase execution.
  const badShares = ['%', 'Zh', '_w', Buffer.alloc(4097,97).toString('base64url')];
  for (const [i, bad] of badShares.entries()) {
    const query = i % 2 ? '?example=preview%2Flambdas&run=1' : '?smoke=1';
    await navigate(base+query+'&case=bad'+i+'#code='+bad);
    await poll(async()=>await js("document.querySelector('#status')?.textContent === 'Invalid share link'"),'invalid share rejected');
    const state=await view();
    assert.equal(state.downloadDisabled,true);
    assert.equal(state.bytes,'—');
    assert.equal(state.runDisabled,false);
    assert.match(state.output,/Nothing was executed/);
    assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.v1')"),createBefore);
  }
  // Preserve empty sources, exact byte boundaries, and an initial UTF-8 BOM.
  const emptyNav=await cdp('Page.navigate',{url:base+'?smoke=1&case=empty#code='});
  assert.ok(!emptyNav.errorText);
  // The initial HTML also has an empty textarea and Ready status. Wait for
  // the initialized custom controls, not merely the parser-created DOM.
  await poll(async()=>await js("location.hash === '#code=' && document.querySelector('#status')?.textContent === 'Ready' && document.querySelector('#source')?.value === '' && document.querySelector('#example')?.value === 'custom:new' && document.querySelector('#save-custom')?.hidden === false"),'initialized empty shared draft');
  assert.equal((await view()).downloadDisabled,true);
  assert.equal(await js("document.querySelector('#example').value"),'custom:new');
  assert.equal(await js("document.querySelector('#program-name').hidden"),false);
  const prefix='\uFEFFpub fnc main(): int { return 0; }\n// ';
  const full=prefix+'a'.repeat(4096-Buffer.byteLength(prefix));
  await navigate(base+'?smoke=1&case=boundary#code='+Buffer.from(full).toString('base64url'));
  await poll(async()=> (await view()).source===full,'byte-boundary BOM share');
  assert.equal((await view()).downloadDisabled,true);
  assert.equal(await js("document.querySelector('#example').value"),'custom:new');
  assert.equal(await js("document.querySelector('#save-custom').hidden"),false);
  const sharedEdit = await js(`(()=>{
    const s=document.querySelector('#example'), e=document.querySelector('#source');
    const n=document.querySelector('#program-name'), original=window.confirm;
    let calls=0;
    try {
      n.value='Shared draft name';n.dispatchEvent(new Event('input',{bubbles:true}));
      window.confirm=()=>{calls++;return false};
      s.value='hello';s.dispatchEvent(new Event('change',{bubbles:true}));
      return {calls,selected:s.value,name:n.value,source:e.value};
    } finally {window.confirm=original}
  })()`);
  assert.deepEqual(sharedEdit,{calls:1,selected:'custom:new',name:'Shared draft name',source:full});
  assert.equal(await js("localStorage.getItem('atto.playground.saved-programs.v1')"),createBefore);
  ok('shared sources open as saveable drafts and preserve name edits without implicit saves');
  await navigate(base);
  // Showcase assets must ship, and deep links must execute real guests.
  const gallery = await js("(async()=>{const r=await fetch('/play/showcase/');return r.ok?await r.text():''})()");
  assert.ok(gallery.includes('data-example="preview/lambdas"'));
  await navigate(base+'?example=preview%2Flambdas&run=1');
  const showcaseRun = await poll(async()=>{
    const v=await view();
    return !v?.runDisabled && v.kind==='success' && v.output?.includes('main() → 126')?v:null;
  },'Showcase compiles and executes');
  assert.equal(showcaseRun.output.split(String.fromCharCode(10)).slice(0,3).join(','),'42,42,42');
  assert.equal(await js("document.querySelector('#example').value"),'preview/lambdas');
  ok('showcase deep link compiles real bounded lambda source and runs guest Wasm');
  await navigate(base+'?example=preview%2Fnot-listed&run=1');
  assert.equal(await js("document.querySelector('#example').value"),'hello');
  assert.ok(!(await view()).output.includes('main() →'));
  ok('unknown deep links cannot autorun arbitrary source');
  // A known but parser-only actor example must not be promoted to an
  // autorunnable guest merely because its source is included in /play.
  // Query parameter run=1 is permitted ONLY for the exact exec oracle.
  await navigate(base+'?example=preview%2Fborrow-actor-named-receivers&run=1');
  const blockedActorLink = await view();
  assert.equal(await js("document.querySelector('#example').value"), 'hello',
    'syntax-only actor preview must never be accepted as executable deep link');
  assert.ok(!blockedActorLink.output.includes('main() →'),
    'syntax-only actor preview unexpectedly autoran a guest');
  assert.equal(blockedActorLink.downloadDisabled, true,
    'syntax-only actor deep link inherited a downloadable executable');
  assert.equal(blockedActorLink.bytes, '—',
    'syntax-only actor deep link inherited compiled guest bytes');
  ok('named actor receiver preview cannot autorun or inherit a guest through deep links');
  // A shared #code hash takes precedence over a showcase query, but may not
  // inherit its autorun permission (nor the internal smoke mode).
  const sharedSource = "pub fnc main(): int { return 7; }";
  const encodedShare = Buffer.from(sharedSource).toString('base64url');
  await navigate(base+'?example=preview%2Flambdas&run=1#code='+encodedShare);
  await poll(async()=>{const v=await view();return v?.source===sharedSource?v:null;},'Shared source load');
  assert.ok(!(await view()).output.includes('main() →'));
  await navigate(base+'?smoke=1#code='+encodedShare);
  await poll(async()=>{const v=await view();return v?.source===sharedSource?v:null;},'Shared source load with smoke query');
  assert.ok(!(await view()).output.includes('main() →'));
  ok('share hashes cannot be silently autorun by showcase or smoke links');
  const beforeResize = await view();
  assert.equal(await js("document.querySelector('#splitter').getAttribute('aria-valuenow')"), '53');
  assert.equal(await js("document.querySelector('#splitter').getAttribute('role')"), 'separator');
  await js("(()=>{const s=document.querySelector('#splitter');s.focus();s.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));})()");
  assert.equal(await js("document.querySelector('#splitter').getAttribute('aria-valuenow')"), '58');
  await js("document.querySelector('#splitter').dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true,cancelable:true}))");
  assert.equal(await js("document.querySelector('#splitter').getAttribute('aria-valuenow')"), '75');
  await js("document.querySelector('#splitter').dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true,cancelable:true}))");
  assert.equal(await js("document.querySelector('#splitter').getAttribute('aria-valuenow')"), '25');
  await js("document.querySelector('#splitter').dispatchEvent(new KeyboardEvent('keydown',{key:'0',bubbles:true,cancelable:true}))");
  assert.equal(await js("document.querySelector('#splitter').getAttribute('aria-valuenow')"), '53');
  assert.equal((await view()).source, beforeResize.source, 'resizing must not mutate program text');
  assert.equal((await view()).kind, beforeResize.kind, 'resizing must not run code');
  ok('keyboard-accessible splitter resizes, clamps, resets and preserves source');

  const unformatted='fnc main() -> int {\nreturn 42;\n}\n';
  await source(unformatted);
  await click('check-format');
  await poll(async()=> (await js("document.querySelector('#status').textContent"))?.includes('Formatting differs'), 'format check (no mutation)');
  assert.equal((await view()).source,unformatted);
  await click('format');
  const formatted=await poll(async()=>{const s=await view();return s.source?.includes('\n  return 42;\n')?s:null;},'real formatter in browser worker');
  assert.equal(formatted.source.includes('\n  return 42;\n'),true);
  assert.equal(await js("document.querySelector('#syntax-layer').textContent"),formatted.source);
  await click('format');
  await poll(async()=> (await js("document.querySelector('#status').textContent"))?.includes('Already canonically formatted'),'format idempotence');
  assert.equal((await view()).source,formatted.source);
  await click('compile');
  const compiledOnly = await poll(async()=>{
    const v=await view();return !v.compileDisabled&&v.kind==='success'&&
      /\d+ bytes/.test(v.bytes)&&v.output.includes('Click Execute')?v:null;
  },'Compile-only produced real Wasm without executing');
  assert.equal(compiledOnly.downloadDisabled,false,'compile-only enables a real guest download');
  assert.equal(compiledOnly.output.includes('main() →'),false,'compile must not execute main');
  ok('Compile creates genuine guest Wasm without running it');
  await run('success','main() → 42');
  ok('canonical Rust formatter executes in browser worker; check is nonmutating, format idempotent and compiler still works');
  const malformed='fnc identity(int x) -> int do return x; end\n';
  await source(malformed);
  await click('format');
  await poll(async()=> (await js("document.querySelector('#status').textContent"))?.includes('Formatter rejected source'),'formatter failure');
  assert.equal((await view()).source,malformed);
  ok('formatter rejects invalid syntax without overwriting edited source');
  // This sequence began with a shared custom draft and then edited it.
  // Navigate explicitly to a fresh workbench instead of triggering a discard modal.
  await navigate(base);
  await example('hello');

  // Regression: switching from a scrolled example must display the Rx bridge
  // at line 1, with the gutter and syntax-color overlay at the same offset.
  await example('preview/rx-interop');
  const rxOriginal = (await view()).source;
  assert.ok(rxOriginal.startsWith('// SYNTAX PREVIEW'), 'Rx sample must include its opening comments');
  assert.match(rxOriginal, /Task<Option<int>>/);
  assert.match(rxOriginal, /return match \(await first\) over/);
  await js("(()=>{const e=document.querySelector('#source');e.style.height='150px';e.style.minHeight='150px';e.style.maxHeight='150px';e.setSelectionRange(e.value.length,e.value.length);e.scrollTop=e.scrollHeight;e.scrollLeft=e.scrollWidth;})()");
  assert.ok(await js("document.querySelector('#source').scrollTop") > 0, 'Rx sample must be scrollable');
  await example('preview/rx-observable');
  await example('preview/rx-interop');
  const rxLayout = await js(`(()=>{
    const source=document.querySelector('#source');
    const layer=document.querySelector('#syntax-layer');
    const gutter=document.querySelector('#line-gutter');
    const a=getComputedStyle(source),b=getComputedStyle(layer);
    return {text:source.value,overlay:layer.textContent,scrollTop:source.scrollTop,
      scrollLeft:source.scrollLeft,gutterScroll:gutter.scrollTop,
      layerScrollTop:layer.scrollTop,layerScrollLeft:layer.scrollLeft,
      caret:source.selectionStart,wrap:source.wrap,
      font:a.font,layerFont:b.font,padding:a.padding,layerPadding:b.padding,
      commentStyle:getComputedStyle(layer.querySelector('.tok-comment')).fontStyle,
      keywordWeight:getComputedStyle(layer.querySelector('.tok-keyword')).fontWeight,
      textWeight:a.fontWeight};
  })()`);
  assert.equal(rxLayout.text,rxOriginal,'loading example preserves canonical .atto source');
  assert.equal(rxLayout.overlay,rxOriginal,'syntax mirror preserves comments, generics and all line breaks');
  assert.equal(rxLayout.scrollTop,0,'viewport resets to first source line');
  assert.equal(rxLayout.scrollLeft,0,'horizontal scroll resets on selection');
  assert.equal(rxLayout.gutterScroll,0,'line numbers reset');
  assert.equal(rxLayout.layerScrollTop,0,'syntax layer returns to line 1');
  assert.equal(rxLayout.layerScrollLeft,0,'syntax layer horizontal position resets');
  assert.equal(rxLayout.caret,0,'caret starts at line 1');
  assert.equal(rxLayout.wrap,'off','textarea wrapping matches syntax mirror');
  assert.equal(rxLayout.font,rxLayout.layerFont,'font metrics match between editor and overlay');
  assert.equal(rxLayout.padding,rxLayout.layerPadding,'editor and overlay padding match');
  assert.equal(rxLayout.commentStyle,'normal','italic comments must not offset mirrored glyphs');
  assert.equal(rxLayout.keywordWeight,rxLayout.textWeight,'bold keywords must not offset mirrored glyphs');
  await js("(()=>{const e=document.querySelector('#source');e.style.removeProperty('height');e.style.removeProperty('min-height');e.style.removeProperty('max-height');})()");
  ok('Rx bridge example loads at line 1 with matching scroll and syntax-highlight geometry');

  // Pattern examples: manually select real source; never inherit autorun.
  await navigate(base+'?example=patterns%2Fobserver&run=1');
  assert.equal(await js("document.querySelector('#example').value"), 'hello');
  assert.ok(!(await view()).output.includes('main() →'));
  for (const [id,marker] of [['observer','define interface Observer'],['command','define class AddCommand'],['visitor','define interface Visitor']]) {
    await example('patterns/'+id);
    assert.equal(await js("document.querySelector('#example-support').dataset.support"), 'preview');
    assert.ok((await view()).source.includes(marker), id);
  }
  await example('patterns/command');
  await run('success','main() → 42');
  ok('manual design-pattern selection executes real Wasm and deep links cannot autorun');

  // Exercise every dropdown preview, including caller-side trap and Result/Option.
  // The menu is the source of truth, so adding a preview cannot silently skip
  // the browser-level real-compiler attempt and diagnostic regression check.
  const groupValues = label => js("Array.from(document.querySelectorAll('#example optgroup'), group => ({label: group.label, values: Array.from(group.querySelectorAll('option'), option => option.value)})).find(group => group.label === " + JSON.stringify(label) + ")?.values");
  const runnablePreviews = await groupValues('Language showcase — executable in browser');
  assert.ok(Array.isArray(runnablePreviews), 'executable showcase optgroup must exist');
  assert.ok((await groupValues('Examples')).every(name => !name.startsWith('preview/')),
    'starter Examples must not masquerade as the language showcase');
  assert.equal(await groupValues('Language previews — run in the browser'), undefined,
    'compiler-verified examples must not be relegated to a preview group');
  const previewOptions = await groupValues('Language previews — syntax only (compiler diagnostics)');
  assert.deepEqual([...runnablePreviews].sort(), [...previewOracle.keys()].map(n => 'preview/' + n).sort(),
    'runnable preview group must match the exec oracle');
  assert.ok(Array.isArray(previewOptions) && previewOptions.length >= 17, 'syntax-only preview optgroup missing');
  assert.equal(await js("document.querySelector('#example option[value=\"preview/supervisor-mailbox\"]')?.textContent.includes('define supervisor')"), true, 'define supervisor must be discoverable by name');
  assert.ok(runnablePreviews.includes('preview/trap'), 'trap preview missing');
  assert.ok(runnablePreviews.includes('preview/result-option'), 'Result/Option preview missing');
  assert.ok(runnablePreviews.includes('preview/result-option-end'), 'end-delimited Result/Option preview missing');
  const runnableCompilerFailures = [];
  for (const name of runnablePreviews) {
    try {
    const expected = previewOracle.get(name.slice('preview/'.length));
    await example(name);
    const current = await view();
    assert.match(current.source, /^\/\/ LANGUAGE PREVIEW — compiles and runs in this browser playground\./, name);
    assert.equal(current.runDisabled, false, name + ': Execute must be enabled');
    assert.equal(current.downloadDisabled, true, name + ': no stale guest download');
    assert.equal(await js("document.querySelector('#example-support').dataset.support"), 'runnable', name);
    assert.equal(await js("document.querySelector('#format').disabled && document.querySelector('#check-format').disabled"), true);
    await click('compile');
    const compiled = await poll(async () => {
      const v = await view();
      if (!v.compileDisabled && v.kind === 'error') {
        throw new TerminalCompilerDiagnostic(name + ': pinned compiler rejected executable preview: '
          + (v.diagnostics || v.output || 'no compiler diagnostic'));
      }
      return !v.compileDisabled && v.kind === 'success' && /\d+ bytes/.test(v.bytes) && v.output.includes('Click Execute') ? v : null;
    }, name + ': Compile success');
    assert.equal(compiled.downloadDisabled, false, name + ': compiled guest is downloadable');
    assert.equal(compiled.output.includes('main() →'), false, name + ': compile must not execute main');
    await click('run');
    const executed = await poll(async () => {
      const v = await view();
      if (!v.runDisabled && v.kind === 'error') {
        throw new TerminalCompilerDiagnostic(name + ': pinned guest execution failed: '
          + (v.diagnostics || v.output || 'no runtime diagnostic'));
      }
      return !v.runDisabled && v.kind === 'success' && v.output.includes('main() → ') ? v : null;
    }, name + ': Execute success');
    assert.ok(executed.output.startsWith(expected.stdout + 'main() → ' + expected.return + '\n'),
      name + ': exact stdout and return in the tenant Worker; got ' + JSON.stringify(executed.output));
    if (name === 'preview/result-option-end') {
      assert.match(current.source, /^fnc validate_port\(int port\) -> Result<int, string>\n/m);
      assert.match(current.source, /^fnc optional_port\(bool present\) -> Option<int> ::\n/m);
      assert.equal(await js("document.querySelector('#example').selectedOptions[0].textContent"), 'Result / Option — end functions');
    }
    if (name === 'preview/trap') {
      assert.match(current.source, /Option<Result<int, String>> success = trap checked_id\(5\)/);
      assert.match(current.source, /Option<Result<int, String>> invalid = trap checked_id\(-1\)/);
      assert.doesNotMatch(current.source, /\btrap\s+fnc\b|\btrap\s+["']/);
      assert.equal(await js("document.querySelector('#example').selectedOptions[0].textContent"), 'trap — legacy Option behavior (pinned compiler only)');
      await js("document.querySelector('#source').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,bubbles:true,cancelable:true}))");
      assert.ok(await poll(async()=>{const v=await view();return !v.runDisabled&&v.kind==='success'&&v.output.includes('main() → 7')?v:null;},'keyboard trap execution'));
    }
    if (name === 'preview/defer-recover') {
      assert.equal(await js("document.querySelector('#example').selectedOptions[0].textContent"),
        'defer / recover — raise and escaped throw', 'public picker must advertise exception-flow preview');
      assert.match(current.source, /raise new Error\("escalated failure"\)/);
      assert.match(current.source, /recover \(\|string context\| -> \|err, c\| ->/);
      assert.match(current.source, /defer \|\| ->/);
      const keywords = await js("Array.from(document.querySelectorAll('#syntax-layer .tok-keyword'), el => el.textContent)");
      for (const keyword of ['defer','recover','raise','throw','try','catch','finally']) {
        assert.ok(keywords.includes(keyword), 'missing highlighted exception keyword: '+keyword);
      }
      await js("document.querySelector('#source').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,bubbles:true,cancelable:true}))");
      assert.ok(await poll(async()=>{const v=await view();return !v.runDisabled&&v.kind==='success'&&v.output.includes('main() → 63')?v:null;},'keyboard defer/recover execution'));
    }
    } catch (error) {
      // A published executable preview rejected by the pinned compiler is
      // a real regression, not permission to relabel it syntax-only or skip
      // the remaining examples. Continue only for this known, terminal
      // compiler outcome; all unexpected browser/CDP/assertion faults remain
      // immediate failures so infrastructure bugs never appear as passes.
      if (!(error instanceof TerminalCompilerDiagnostic)) throw error;
      runnableCompilerFailures.push(error.message);
      console.error('FAIL E2E executable preview: ' + error.message);
    }
  }
  // Collect the executable-preview failure before the syntax-only and
  // security/browser checks, but do not throw until those checks also run.
  // A single stale compiler artifact must not suppress unrelated evidence.
  for (const name of previewOptions) {
    await example(name);
    const current = await view();
    assert.match(current.source, /^\/\/ (?:PREVIEW ONLY:|SYNTAX PREVIEW)/, name);
    assert.equal(current.runDisabled, false, name + ': Execute must be enabled');
    assert.equal(current.compileDisabled, false, name + ': Compile must be enabled');
    assert.equal(current.downloadDisabled, true, name + ': no stale guest download');
    assert.equal(current.bytes, '—', name + ': no compiled artifact');
    assert.equal(await js("document.querySelector('#example-support').dataset.support"), 'preview');
    assert.equal(await js("document.querySelector('#format').disabled && document.querySelector('#check-format').disabled"), true);
    // The currently pinned compiler rejects these previews. The UI must
    // actually invoke it for *every* example and show real diagnostics.
    await click('compile');
    const compileAttempt = await poll(async () => {
      const result = await view();
      return !result.compileDisabled && result.kind === 'error'
        && /E_[A-Z_]+/.test(result.diagnostics ?? '') ? result : null;
    }, name + ': Compile diagnostic');
    assert.equal(compileAttempt.downloadDisabled, true, name + ': rejected compile has no artifact');
    await click('run');
    const executeAttempt = await poll(async () => {
      const result = await view();
      return !result.runDisabled && result.kind === 'error'
        && /E_[A-Z_]+/.test(result.diagnostics ?? '') ? result : null;
    }, name + ': Execute diagnostic');
    assert.equal(executeAttempt.bytes, '—', name + ': rejection must not claim generated Wasm');
    if (name.startsWith('preview/immutable-')) {
      const types = await js("Array.from(document.querySelectorAll('#syntax-layer .tok-type'), el => el.textContent)");
      const required = name === 'preview/immutable-list' ? ['List']
        : name === 'preview/immutable-map-set' ? ['Map', 'Set'] : ['Vector'];
      for (const type of required) {
        assert.ok(types.includes(type), name + ': collection type is not highlighted: ' + type);
      }
      const rendered = await js("document.querySelector('#syntax-layer').textContent");
      assert.equal(rendered, current.source, name + ': token overlay must preserve exact source');
      assert.equal(compileAttempt.bytes, '—', name + ': no compiled bytes after rejected Compile');
      assert.equal(executeAttempt.downloadDisabled, true, name + ': no executable download after rejected Execute');
      assert.ok(!executeAttempt.output.includes('main() →'),
        name + ': unsupported immutable collections cannot show fabricated guest output');
    }
    if (name === 'preview/collection-literal-shapes') {
      assert.match(current.source, /let Map<string, string> g = \{/);
      assert.match(current.source, /let Record m = \(name="foo", bar=5, star=true\);/);
      assert.match(current.source, /let Entry<string, string> e = "x" => "y";/);
      assert.match(current.source, /Map\.of_entries<string, int>\(/);
      const collectionTypes = await js("Array.from(document.querySelectorAll('#syntax-layer .tok-type'), el => el.textContent)");
      for (const type of ['Map', 'Record', 'Pair', 'Entry', 'List', 'Array']) {
        assert.ok(collectionTypes.includes(type), 'missing real-browser collection type styling: ' + type);
      }
      const arrows = await js("Array.from(document.querySelectorAll('#syntax-layer .tok-operator'), el => el.textContent).filter(text => text === '=>').length");
      assert.equal(arrows, 7, 'Map and Entry arrow operators must render as single lossless tokens');
      assert.equal(executeAttempt.downloadDisabled, true, 'unimplemented collection guest must never download');
      assert.ok(!executeAttempt.output.includes('main() →'),
        'unsupported collection preview must not present executed output');
    }
    if (name === 'preview/actor-receiver-methods') {
      assert.match(current.source, /^use namespace actor_receiver_demo;$/m);
      assert.match(current.source, /^declare actor Foo1;$/m);
      assert.match(current.source, /^declare actor Foo2;$/m);
      assert.match(current.source, /mtd \(mut self: Foo1\) increment/);
      assert.match(current.source, /mtd \(mut self: Foo2\) remember/);
      const declaredKeywords = await js("Array.from(document.querySelectorAll('#syntax-layer .tok-keyword'), el => el.textContent).filter(t => t === 'declare').length");
      const receiverKeywords = await js("Array.from(document.querySelectorAll('#syntax-layer .tok-keyword'), el => el.textContent).filter(t => t === 'mtd').length");
      assert.equal(declaredKeywords, 2, 'both actor declarations must be highlighted');
      assert.equal(receiverKeywords, 4, 'all four out-of-line receiver methods must be highlighted');
      await js("document.querySelector('#source').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,bubbles:true,cancelable:true}))");
      assert.ok(await poll(async()=>{
        const state=await view();return !state.runDisabled&&state.kind==='error'&&/E_[A-Z_]+/.test(state.diagnostics??'')?state:null;
      },'keyboard receiver compiler diagnostic'));
      assert.equal((await view()).downloadDisabled, true);
    }
    if (name === 'preview/actor-pipeline') {
      assert.equal(await js("document.querySelector('#example').selectedOptions[0].textContent"), 'Actor pipelines (| / pipe keyword)');
      assert.match(current.source, /val pipelineResultOne = spawn Parse\(\) \| spawn Validate\(\) \| spawn Sink\(\);/);
      assert.match(current.source, /val pipelineResultTwo = spawn Parse\(\) pipe spawn Validate\(\) pipe spawn Sink\(\);/);
      assert.match(current.source, /pipelineResultOne\.send\(41\);/);
      assert.match(current.source, /pipelineResultTwo\.send\(42\);/);
      const keywordCount = await js("Array.from(document.querySelectorAll('#syntax-layer .tok-keyword')).filter(el => el.textContent === 'pipe').length");
      assert.equal(keywordCount, 2, 'pipe keyword must be highlighted twice in source');
      await js("document.querySelector('#source').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,bubbles:true,cancelable:true}))");
      assert.ok(await poll(async()=>{const s=await view();return !s.runDisabled&&s.kind==='error'&&/E_[A-Z_]+/.test(s.diagnostics??'')?s:null;},'keyboard pipe compiler diagnostic'));
      assert.equal((await view()).downloadDisabled, true);
    }
  }
  // Test shortcut handling against a second preview, not only trap.
  await js("document.querySelector('#source').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,bubbles:true,cancelable:true}))");
  assert.ok(await poll(async()=>{const s=await view();return !s.runDisabled&&s.kind==='error'&&/E_[A-Z_]+/.test(s.diagnostics??'')?s:null;},'final preview shortcut diagnostic'));
  assert.equal((await view()).downloadDisabled, true);
  // A Custom + copy of the runnable trap preview compiles and runs the same way.
  await example('preview/trap');
  const trapPreviewSource = (await view()).source;
  await js("(()=>{const e=document.querySelector('#example');e.value='custom:new';e.dispatchEvent(new Event('change',{bubbles:true}));})()");
  assert.equal((await view()).source, trapPreviewSource, 'Custom + must preserve the trap example source');
  assert.equal((await view()).runDisabled, false, 'Custom + permits attempting compilation');
  await click('run');
  const customTrap = await poll(async () => {
    const current = await view();
    return current?.kind === 'success' && !current.runDisabled ? current : null;
  }, 'Custom + trap copy executes');
  assert.ok(customTrap.output.startsWith(previewOracle.get('trap').stdout + 'main() → 7\n'));

  // An intentional Custom + copy of a syntax-only preview (async-iterators;
  // suspends graduated to execution with atto.task.v1) must not emit guest
  // Wasm from the pinned browser compiler.
  await example('preview/async-iterators');
  const recoveryPreviewSource = (await view()).source;
  await js("(()=>{const e=document.querySelector('#example');e.value='custom:new';e.dispatchEvent(new Event('change',{bubbles:true}));})()");
  assert.equal((await view()).source, recoveryPreviewSource, 'Custom + preserves recovery source');
  assert.equal((await view()).runDisabled, false, 'Custom + can request compiler validation');
  await click('run');
  const rejectedRecovery = await poll(async () => {
    const current = await view();
    return current?.kind === 'error' && !current.runDisabled ? current : null;
  }, 'unsupported async iterator source must be rejected by the pinned compiler');
  assert.equal(rejectedRecovery.bytes, '—', 'unsupported recovery must produce no guest byte count');
  assert.equal(rejectedRecovery.downloadDisabled, true, 'unsupported recovery must not be downloadable');
  assert.match(rejectedRecovery.diagnostics, /E_[A-Z_]+/, 'recovery rejection needs a typed diagnostic');

  await example('conditions');
  assert.equal((await view()).runDisabled, false);
  await run('success', 'main() → 11');
  ok('syntax-only previews fail closed with diagnostics, keyboard run is guarded, and Conditions still runs in real Wasm');

  // Custom program library and syntax mirror, both on the real static origin.
  const customSource='fnc main() -> int { return 20 + 22; }';
  await js("(()=>{const e=document.querySelector('#example');e.value='custom:new';e.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await source(customSource);
  await js("(()=>{document.querySelector('#program-name').value='Demo 42';document.querySelector('#save-custom').click()})()");
  await poll(()=>js("!document.querySelector('#save-custom').disabled && document.querySelector('#example').value==='saved:Demo 42'"),'coordinated public save');
  const saved=await js("(()=>{const x=JSON.parse(localStorage.getItem('atto.playground.saved-programs.v1'));return {name:x?.[0]?.name,source:x?.[0]?.source,selected:document.querySelector('#example').value}})()");
  assert.deepEqual(saved,{name:'Demo 42',source:customSource,selected:'saved:Demo 42'});
  assert.equal(await js("document.querySelector('#syntax-layer .tok-keyword')?.textContent"),'fnc');
  assert.equal(await js("document.querySelector('#syntax-layer').textContent"),customSource);
  ok('custom + saves a named program in browser localStorage with syntax coloring');
  await click('export-custom');
  const exportedJson = await poll(async () => {
    const files = (await readdir(downloads)).filter(n => n === 'atto-programs-backup.json');
    if (!files.length) return null;
    try { return JSON.parse(await readFile(join(downloads,files[0]),'utf8')); }
    catch { return null; }
  },'downloaded JSON program backup');
  assert.equal(exportedJson.format,'atto.playground.programs.v1');
  assert.equal(exportedJson.programs[0].source,customSource);
  ok('Export JSON downloads an actual local-only program backup');
  const importBody = JSON.stringify({format:'atto.playground.programs.v1',
    programs:[{name:'Imported 7',source:'fnc main() -> int { return 7; }',updatedAt:5}]});
  await js("(()=>{const f=new File(["+JSON.stringify(importBody)+"],'programs.json',{type:'application/json'});const d=new DataTransfer();d.items.add(f);const e=document.querySelector('#import-file');e.files=d.files;e.dispatchEvent(new Event('change',{bubbles:true}));})()");
  const imported = await poll(async()=>js("JSON.parse(localStorage.getItem('atto.playground.saved-programs.v1')).some(p=>p.name==='Imported 7'&&p.source.includes('return 7'))"),'imported JSON program');
  assert.equal(imported,true);
  assert.equal(await js('Array.from(document.querySelectorAll("#example option")).some(o=>o.value==="saved:Imported 7")'),true);
  ok('Import JSON validates and adds a named program to localStorage');
  await example('primes');
  await js("(()=>{const e=document.querySelector('#example');e.value='saved:Demo 42';e.dispatchEvent(new Event('change',{bubbles:true}));})()");
  assert.equal((await view()).source,customSource);
  await run('success','main() → 42');
  ok('saved program reloads from the custom dropdown and compiles in real Wasm');
  await cdp('Page.navigate',{url:'about:blank'});
  await navigate(base);
  await js("(()=>{const e=document.querySelector('#example');e.value='saved:Demo 42';e.dispatchEvent(new Event('change',{bubbles:true}));})()");
  assert.equal((await view()).source,customSource);
  await example('hello');
  await source('// <img src=x onerror="window.__attoInjected=true">\nfnc main() -> int { return 42; }');
  assert.equal(await js("document.querySelector('#syntax-layer img')!==null"),false);
  assert.equal(await js("document.querySelector('#syntax-layer').textContent"),
    '// <img src=x onerror="window.__attoInjected=true">\nfnc main() -> int { return 42; }');
  assert.equal((await view()).injected,false);
  ok('programs persist after navigation, and highlighted source is never executable HTML');

  // Verify the actual rendered Chromium colors rather than only tokenizer kinds.
  const highlightSource = [
    'define class Packet as',
    '  pub let int id = 42;',
    'end',
    'block { task {} }',
    '^ Packet() = Packet() eq Packet() neq Packet();',
    'borrow! value; take! value; share! value; copy! value; copy!! value;',
    '// borrow! eq class Fake',
    '"copy!! block task Packet"',
  ].join('\n');
  await source(highlightSource);
  assert.equal(await js("document.querySelector('#syntax-layer').textContent"), highlightSource,
    'syntax overlay must preserve exactly the edited source');
  const painted = await js("(()=>Array.from(document.querySelectorAll('#syntax-layer span'),e=>({text:e.textContent,kind:e.className,color:getComputedStyle(e).color})))()");
  const expectPaint = (word, kind, rgb) => {
    const matching = painted.filter(token => token.text === word && token.kind === 'tok-' + kind);
    assert.ok(matching.length > 0, 'missing ' + word + ' as ' + kind);
    assert.ok(matching.every(token => token.color === rgb), 'unexpected color for ' + word);
  };
  for (const word of ['^', '=', 'eq', 'neq']) expectPaint(word, 'operator-accent', 'rgb(255, 120, 138)');
  for (const word of ['borrow', 'take', 'share', 'copy']) expectPaint(word, 'keyword', 'rgb(185, 162, 255)');
  const bangs = painted.filter(token => token.text === '!' && token.kind === 'tok-ownership-bang');
  assert.equal(bangs.length, 6, 'copy!! must contribute two separately highlighted bangs');
  assert.ok(bangs.every(token => token.color === 'rgb(255, 120, 138)'));
  for (const word of ['block', 'task']) expectPaint(word, 'concurrency', 'rgb(101, 222, 185)');
  expectPaint('Packet', 'user-type', 'rgb(233, 185, 255)');
  expectPaint('int', 'type', 'rgb(114, 216, 223)');
  assert.equal(painted.some(token => token.text.includes('class Fake') && token.kind !== 'tok-comment'), false);
  assert.equal(painted.some(token => token.text.includes('copy!! block task Packet') && token.kind !== 'tok-string'), false);
  ok('source overlay renders exact red operators and bangs, purple ownership words, mint blocks, and distinct type colors');
  await example('hello');
  let s=await run('success','main() → 42');
  assert.match(s.output,/^Hello from WebAssembly!\n42\nmain\(\) → 42/);
  assert.match(s.bytes,/^\d+ bytes$/);
  assert.equal(s.downloadDisabled,false);
  ok('real Run control compiles Atto into Wasm and executes 42');
  assert.equal(await js("document.querySelector('#tab-console').getAttribute('aria-selected')"), 'true');
  await click('tab-wasm');
  const preview=await js("document.querySelector('#wasm-preview').textContent");
  assert.match(preview,/WebAssembly binary\nSize: \d+ bytes\nHeader and first \d+ bytes:\n00 61 73 6d/);
  assert.equal(await js("document.querySelector('#panel-console').hidden"),true);
  await click('tab-console');
  ok('accessible tabs expose a bounded Wasm hex preview without replacing the console');
  await click('download');
  const wasm=await poll(async()=>{
    const files=(await readdir(downloads)).filter(n=>n.endsWith('.wasm'));
    if(!files.length)return null;
    const bytes=await readFile(join(downloads,files[0]));
    return WebAssembly.validate(bytes)?bytes:null;
  },'downloaded binary');
  const printed=[];
  const atto={print_i64:v=>printed.push(String(v)),print_bool:v=>printed.push(String(!!v)),print_str:()=>printed.push('str'),print_newline:()=>{}};
  assert.equal((await WebAssembly.instantiate(wasm,{atto})).instance.exports.main(),42n);
  assert.deepEqual(printed,['str','42']);
  ok('downloaded real guest Wasm validates and executes');
  // Revoke an existing guest synchronously, before a preview sample is fetched.
  const staleGate = await js("(()=>{const e=document.querySelector('#example');e.value='preview/result-option-end';e.dispatchEvent(new Event('change',{bubbles:true}));return {disabled:document.querySelector('#download').disabled,bytes:document.querySelector('#bytes').textContent};})()");
  assert.deepEqual(staleGate, {disabled:true,bytes:'—'});
  await example('hello');
  await run('success','main() → 42');
  ok('preview selection revokes downloadable Wasm without falsely signaling input');
  await source('fnc main() -> int { return 17 + 8; }');
  s=await view();
  assert.equal(s.bytes,'—');
  assert.equal(s.downloadDisabled,true);
  await run('success','main() → 25');
  ok('editing invalidates old download and changes guest result');
  await example('primes');
  s=await run('success','main() → 10');
  assert.match(s.output,/^2\n3\n5\n7\n11\n13\n17\n19\n23\n29\nmain\(\) → 10/);
  ok('loops example executes with stdout');
  await example('error');
  s=await run('error','E_IMMUTABLE');
  assert.equal(s.bytes,'—');assert.equal(s.downloadDisabled,true);
  ok('immutable reassignment rejected without output artifact');
  assert.equal(await js("document.querySelector('#tab-diagnostics').getAttribute('aria-selected')"),'true');
  assert.equal(await js("document.querySelector('#diagnostics button')?.tagName"),'BUTTON');
  await js("document.querySelector('#diagnostics button').click()");
  assert.equal(await js("document.activeElement?.id"),'source');
  ok('compiler errors switch to Diagnostics and jump to the native editor');
  await source('fnc main() -> int { return 2 + ; }');
  s=await run('error','E_SYNTAX');
  assert.equal(s.downloadDisabled,true);
  ok('syntax error rejected in UI');
  await source('define class N as\n  pub int v: 1\nend\nfnc main() -> int {\n  let t = 0;\n  for (let i = 0; i < 1000000; i++) {\n    val n = new N();\n    t = t + n.v;\n  }\n  return t;\n}');
  s=await run('error','E_PANIC: object heap exhausted');
  assert.match(s.bytes,/^\d+ bytes$/);
  ok('runtime panic distinguished from compile error');
  await example('classes');
  s=await run('success','main() → 42');
  assert.match(s.output,/^Account\{id=7, balance=100\}\n125\nmain\(\) → 42/);
  ok('define class: constructor, fields, methods, static fnc and new execute as Wasm');
  await example('enums');
  s=await run('success','main() → 7');
  assert.match(s.output,/^green after 7 changes\nmain\(\) → 7/);
  ok('define enum values compare and flow through functions');
  await example('actors');
  s=await run('success','main() → 0');
  assert.match(s.output,/^main sent 5 messages\n1\n3\n6\n10\n15\nmain\(\) → 0/);
  assert.match(s.output,/1 actor in one tenant worker/);
  ok('define actor: mail is delivered FIFO to actor state inside its tenant worker');
  const counter='define actor Counter as\n  let int total = 0;\n  receive(ActorMail<int> mail): void {\n    self.total = self.total + mail.value;\n    stdio.println(mail.sequence * 1000 + self.total);\n    return;\n  }\nend\n';
  await source(counter+'pub fnc main(): int {\n  val a = spawn Counter();\n  val b = spawn Counter();\n  a.send(1);\n  b.send(10);\n  a.send(2);\n  b.send(20);\n  return 3;\n}');
  s=await run('success','main() → 3');
  {
    const lines=s.output.split('\nmain()')[0].split('\n').sort();
    assert.deepEqual(lines,['1','10','1003','1030'].sort(),'each actor owns its state and sequence');
  }
  assert.match(s.output,/2 actors in one tenant worker/);
  ok('two actors share a tenant worker but have independent state');
  // Cross several scheduler yield quanta on the actual Chromium tenant Worker.
  await source(counter+`pub fnc main(): int {
    val a = spawn Counter();
    val b = spawn Counter();
    for (let i = 0; i < 96; i++) { a.send(1); b.send(10); }
    return 42;
  }`);
  s=await run('success','main() → 42');
  assert.deepEqual(s.output.split('\nmain()')[0].split('\n'),
    Array.from({length:96},(_,i)=>[String(i*1000+i+1),String(i*1000+10*(i+1))]).flat(),
    'real worker preserves exact round-robin order, sequences and actor-owned state across yields');
  assert.match(s.output,/2 actors in one tenant worker/);
  ok('Chromium compiled actors preserve 192 mailbox turns across scheduler yields');
  await source('define actor W as\n  receive(ActorMail<int> mail): void {\n    stdio.println(mail.value);\n    stdio.println(mail.value * 9223372036854775807);\n    return;\n  }\nend\npub fnc main(): int {\n  val w = spawn W();\n  w.send(7);\n  w.send(8);\n  return 0;\n}');
  s=await run('error','E_PANIC: integer overflow in actor W#0');
  assert.match(s.output,/^7\nE_PANIC: integer overflow in actor W#0/);
  ok('a panicking actor reports its name and keeps earlier output');
  await source('define actor Spin as\n  receive(ActorMail<int> mail): void {\n    loop { }\n  }\nend\npub fnc main(): int {\n  val s = spawn Spin();\n  s.send(1);\n  return 0;\n}');
  s=await run('error','deadline');
  await example('actors');
  s=await run('success','main() → 0');
  assert.match(s.output,/^main sent 5 messages\n1\n3\n6\n10\n15\nmain\(\) → 0/);
  ok('a non-terminating actor is stopped by the run deadline and the next run recovers');
  await source('define actor W as\n  receive(int value): int {\n    return value + 2;\n  }\nend\npub fnc main(): int { return 0; }');
  s=await run('error','E_TYPE');
  assert.match(s.diagnostics,/ActorMail<T>/);
  ok('non-canonical receive(int): int is rejected like the Java reference');
  await example('overflow');
  s=await run('error','E_PANIC: integer overflow');
  assert.match(s.output,/4611686018427387904\nE_PANIC: integer overflow/);
  ok('checked int overflow panics and keeps earlier output');
  await source('fnc main() -> int { loop { } }');
  s=await run('error','deadline');
  ok('infinite loop is stopped by the worker deadline');
  await source('fnc main() -> int { return 42; }'+' '.repeat(70000));
  s=await run('error','E_SOURCE_LIMIT');
  assert.equal(s.downloadDisabled,true);
  ok('oversized source fails closed');
  await source('fnc main() -> int { return 6 * 7; }');
  await run('success','main() → 42');
  ok('recovery from syntax and runtime errors');
  await source('fnc main() -> int {\n  return 41;\n}');
  await js("(()=>{const e=document.querySelector('#source');e.focus();e.setSelectionRange(e.value.indexOf('return'),e.value.indexOf('return'));e.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true}));})()");
  assert.match((await view()).source,/\n    return 41;/);
  await js("document.querySelector('#source').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,bubbles:true,cancelable:true}))");
  s=await poll(async()=>{const x=await view();return x?.kind==='success'&&x.output?.includes('main() → 41')&&!x.runDisabled?x:null;},'keyboard shortcut Run');
  ok('Tab indents and Ctrl+Enter invokes the real compiler and runtime');
  const shared='// 🚀 文字\nfnc main() -> int { return 29 + 13; }';
  await source(shared);
  await click('share');
  const hash=await poll(async()=>{const x=(await view()).hash;return x.startsWith('#code=')?x:null;},'share link');
  await cdp('Page.navigate',{url:'about:blank'});
  await navigate(base+hash);
  assert.equal((await view()).source,shared);
  await run('success','main() → 42');
  ok('share URL preserves Unicode source across full reload');
  await source('fnc main() -> int { return 41; }');
  await js("(()=>{document.querySelector('#run').click();document.querySelector('#stop').click();})()");
  s=await view();
  assert.match(s.output,/cancelled/i);
  assert.equal(s.stopDisabled,true);
  await run('success','main() → 41');
  await sleep(3300);
  s=await view();
  assert.equal(s.kind,'success');
  assert.match(s.output,/main\(\) → 41/);
  ok('Stop cancels request and stale completion cannot clobber new run');
  await source('<img src=x onerror="window.__attoInjected=true">');
  s=await run('error','E_TOPLEVEL');
  assert.equal(s.injected,false);
  ok('HTML injection input rejected and not executed');
  assert.ok(requests.some(r=>r.url.includes('/play/public/atto_compiler.wasm')));
  assert.equal(requests.some(r=>r.url.includes('/play/src/actor-worker.js')),false,'actors must not launch nested Web Workers');
  assert.ok(requests.every(r=>r.method==='GET'),'Unexpected server-side submission of code');
  ok('compiler Wasm served as static GET, no source POST');
  // A dated snapshot must NOT silently certify the newer published compiler.
  await cdp('Page.navigate',{url:base+'architecture/'});
  await poll(async()=>await js("document.querySelectorAll('.arch-node').length")===5,'architecture route loads');
  assert.match(await js("document.querySelector('#route-label').textContent"),/RUST/);
  await js("document.querySelector('[data-route=js]').click()");
  assert.match(await js("document.querySelector('#route-label').textContent"),/JS TRANSPILED/);
  await js("document.querySelector('[data-host=node]').click()");
  assert.match(await js("document.querySelector('#route-label').textContent"),/NODE/);
  ok('architecture board route, backends and hosts');
  await js("document.querySelector('#run-probes').click()");
  await poll(async()=>String(await js("document.querySelector('#probe-summary').textContent")).includes('host checks positive'),'source-free browser Worker Wasm canary');
  ok('architecture board Worker/Wasm source-free canary');
  await js("document.querySelector('#verify-assets').click()");
  await poll(async()=>String(await js("document.querySelector('#asset-result').textContent")).includes('board snapshot is stale'),'historical compiler digest fails closed');
  assert.equal(await js("document.querySelector('#asset-result').className"),'validation-result bad');
  ok('architecture refuses to certify stale compiler snapshot');
  if(process.env.ATTO_STATIC_ROOT){
    await js("document.querySelector('#verify-site-assets').click()");
    await poll(async()=>String(await js("document.querySelector('#site-asset-result').textContent")).includes('6/6 deployed site asset digests'),'staged architecture readback');
    ok('staged manifest matches six allowlisted architecture assets');
  }
  // Exercise the actual browser module Worker with a valid v3-tagged core
  // Wasm payload. A v2-only host must refuse v3 before guest instantiation.
  const abiBoundary = await js(`(async()=>{
    const name=[...new TextEncoder().encode('atto.actor.abi')];
    const payload=[name.length,...name,3,0];
    const wasm=new Uint8Array([0,97,115,109,1,0,0,0,0,payload.length,...payload]);
    if(!WebAssembly.validate(wasm)) throw new Error('invalid ABI fixture');
    const worker=new Worker('/play/src/runner-worker.js',{type:'module'});
    try {
      return await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(new Error('guest ABI worker timeout')),3000);
        worker.onmessage=event=>{clearTimeout(timer);resolve(event.data);};
        worker.onerror=event=>{clearTimeout(timer);reject(new Error(event.message||'worker error'));};
        worker.postMessage({wasm});
      });
    } finally {worker.terminate();}
  })()`);
  assert.equal(abiBoundary.ok,false);
  assert.match(abiBoundary.message,/^E_GUEST_ABI_UNSUPPORTED:/);
  ok('Chromium tenant Worker rejects draft v3 guest before instantiation');
  // A single-use disposable Worker must not execute two guests merely
  // because compilation / instantiation yields to the event loop. Test
  // the *real browser module worker* with independent valid Wasm requests.
  const duplicateGuest = await js(`(async()=>{
    const wasm=new Uint8Array([
      0,97,115,109,1,0,0,0,
      1,5,1,0x60,0,1,0x7e,
      3,2,1,0,
      7,8,1,4,109,97,105,110,0,0,
      10,6,1,4,0,0x42,42,0x0b
    ]);
    if(!WebAssembly.validate(wasm)) throw new Error('invalid scalar fixture');
    const worker=new Worker('/play/src/runner-worker.js',{type:'module'});
    try {
      return await new Promise((resolve,reject)=>{
        const responses=[];
        const timer=setTimeout(()=>reject(new Error('duplicate worker reply timeout')),3000);
        worker.onmessage=e=>{
          responses.push(e.data);
          if(responses.length===2){clearTimeout(timer);resolve(responses);}
        };
        worker.onerror=e=>{clearTimeout(timer);reject(new Error(e.message||'worker error'))};
        worker.postMessage({wasm});
        worker.postMessage({wasm});
      });
    } finally {worker.terminate();}
  })()`);
  assert.equal(duplicateGuest.filter(x=>x.ok).length,1);
  const reused=duplicateGuest.filter(x=>/^E_TENANT_REUSE:/.test(x.message||''));
  assert.equal(reused.length,1);
  assert.equal(reused[0].actors,0);
  assert.equal(reused[0].stdout,'');
  assert.equal(duplicateGuest.find(x=>x.ok)?.value,'42');
  ok('Chromium disposable tenant Worker rejects overlapping second guest without leakage');
  // The fixture is test-only: read it from the checked-out source tree, not
  // the staged public site. Pass its bytes through the existing CDP harness.
  const timerFixture = await readFile(new URL('../fixtures/task-guests/timers-sleep.wasm', import.meta.url));
  assert.ok(WebAssembly.validate(timerFixture), 'invalid checked-in timer guest fixture');
  const wasmTimers = await js(`(async()=>{
    const {CONTROL_STOP_MESSAGE}=await import('/play/src/ores-carrier-channel.js');
    const wasm=new Uint8Array(${JSON.stringify(Array.from(timerFixture))});
    async function run(stop) {
      const worker=new Worker('/play/src/runner-worker.js',{type:'module'});
      try {
        return await new Promise((resolve,reject)=>{
          const timer=setTimeout(()=>reject(new Error('timer guest worker timeout')),3000);
          worker.onmessage=e=>{clearTimeout(timer);resolve(e.data);};
          worker.onerror=e=>{clearTimeout(timer);reject(new Error(e.message||'worker error'));};
          worker.postMessage({wasm});
          if(stop) worker.postMessage(CONTROL_STOP_MESSAGE);
        });
      } finally {worker.terminate();}
    }
    return {finished:await run(false), stopped:await run(true)};
  })()`);
  assert.equal(wasmTimers.finished.ok,true,wasmTimers.finished.message);
  assert.equal(wasmTimers.finished.scheduler,'event-loop');
  assert.equal(wasmTimers.finished.value,'42');
  assert.equal(wasmTimers.stopped.ok,false);
  assert.match(wasmTimers.stopped.message,/^E_STOPPED:/);
  assert.equal(wasmTimers.stopped.stdout,'');
  ok('Chromium event-loop tenant resumes a compiled timer guest and honors supervisor STOP');
  // Homepage showcase deep links must compile real Atto, then run guest Wasm.
  await navigate(base + '?example=preview/lambdas&run=1');
  // Navigation may resolve while the previous document is still visible.
  await poll(async () => await js("document.querySelector('#example')?.value") === 'preview/lambdas',
    'deep-linked sample becomes selected');
  let deepLink = await poll(async () => {
    const x = await view();
    return x?.kind === 'success' && x.output?.includes('main() → 126') && !x.runDisabled ? x : null;
  }, 'showcase direct lambda guest execution');
  assert.match(deepLink.output, /^42\n42\n42\nmain\(\) → 126/);
  ok('showcase deep link compiles and executes pinned Atto guest with exact result');
  await navigate(base + '?example=preview/collection-literal-shapes&run=1');
  await poll(async () => {
    const state = await view();
    const selected = await js("document.querySelector('#example')?.value");
    return selected === 'hello' && state?.kind === 'neutral'
      && !state.output?.includes('main() →') && state.bytes === '—' ? state : null;
  }, 'collection preview query cannot autorun');
  ok('collection preview deep link fails closed without guest Wasm or executable output');

  // Harden the whole immutable collection group against query-controlled
  // capability escalation: source previews are selectable by hand but a
  // ?example=...&run=1 URL must NEVER compile/execute them automatically.
  for (const slug of [
    'immutable-vector-const', 'immutable-vector-updates',
    'immutable-vector-rebinding', 'immutable-list',
    'immutable-map-set', 'immutable-collection-pipelines'
  ]) {
    await navigate(base + '?example=preview%2F' + slug + '&run=1');
    await poll(async () => {
      const state = await view();
      const selected = await js("document.querySelector('#example')?.value");
      return selected === 'hello' && state?.kind === 'neutral'
        && state.bytes === '—' && state.downloadDisabled
        && !state.output?.includes('main() →') ? state : null;
    }, 'immutable preview ' + slug + ' must never autorun');
  }
  ok('all six immutable collection previews cannot be elevated to executable deep links');

  await navigate(base + '?example=preview/actor-pipeline&run=1');
  await poll(async () => {
    const x = await view();
    const selected = await js("document.querySelector('#example')?.value");
    return selected === 'hello' && x?.kind === 'neutral' && x.source?.includes('fnc main') ? x : null;
  }, 'unsupported preview never autoruns');
  ok('syntax-only preview deep link fails closed to default without autorun');
  await navigate(base + '?example=preview/lambdas&run=1' + hash);
  await poll(async () => (await view()).source === shared, 'shared source overrides showcase deep link');
  assert.equal((await view()).kind, 'neutral');
  ok('shared source hash cannot be autorun by showcase query');
  await navigate(base + '?smoke=1' + hash);
  await poll(async () => (await view()).source === shared, 'shared source overrides test-only smoke request');
  assert.equal((await view()).kind, 'neutral');
  ok('test-only smoke flag cannot autorun a shared source hash');
  assert.deepEqual(runnableCompilerFailures, [],
    'all executable previews must compile and execute; compiler failures:\n'
      + runnableCompilerFailures.join('\n'));
  ok('all ' + runnablePreviews.length + ' runnable previews compile and execute in Chromium with exact output');
  await navigate(base + '?smoke=error' + hash);
  await poll(async () => {
    const state = await view();
    return state?.source === shared && state.kind === 'neutral'
      && state.bytes === '—' && state.downloadDisabled ? state : null;
  }, 'error smoke flag cannot replace or compile a shared source hash');
  ok('test-only error smoke cannot override or autorun a shared source');
  await navigate(base + '?example=preview/borrow-actor-named-receivers&smoke=error&run=1');
  await poll(async () => {
    const state = await view();
    const selected = await js("document.querySelector('#example')?.value");
    return selected === 'hello' && state?.kind === 'neutral'
      && state.bytes === '—' && state.downloadDisabled ? state : null;
  }, 'error smoke cannot override non-executable actor preview query');
  ok('test-only error smoke cannot promote a syntax-only actor deep link');
  // Fault injection is restricted to this test page. Actually terminate the
  // native Worker, then simulate an unavailable retirement confirmation.
  // This exercises the production DOM path without leaving a guest running.
  const retirement = await js(`(async () => {
    const original = Worker.prototype.terminate;
    let calls = 0;
    Worker.prototype.terminate = function() {
      calls++;
      original.call(this);
      throw new Error('synthetic retirement confirmation failure');
    };
    try {
      document.querySelector('#run').click();
      document.querySelector('#stop').click();
      await Promise.resolve();
      return {calls, status:document.querySelector('#status').textContent};
    } finally { Worker.prototype.terminate = original; }
  })()`);
  assert.equal(retirement.calls, 1);
  assert.match(retirement.status, /termination unconfirmed/i);
  let fenced = await view();
  assert.equal(fenced.kind, 'error');
  assert.equal(fenced.runDisabled, true);
  assert.equal(fenced.compileDisabled, true);
  assert.equal(fenced.stopDisabled, true);
  assert.equal(fenced.downloadDisabled, true);
  assert.equal(fenced.bytes, '—');
  assert.match(fenced.output, /reload/i);
  await source('pub fnc main(): int { return 42; }');
  await js("document.querySelector('#source').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,bubbles:true,cancelable:true}))");
  await example('fib');
  fenced = await view();
  assert.equal(fenced.runDisabled, true);
  assert.equal(fenced.compileDisabled, true);
  assert.equal(fenced.downloadDisabled, true);
  assert.equal(await js("document.querySelector('#format').disabled && document.querySelector('#check-format').disabled"), true);
  assert.match(await js("document.querySelector('#example-support').textContent"), /retirement unconfirmed/i);
  ok('unconfirmed worker retirement fences UI across edits, shortcuts and sample changes');
  await navigate(base + '?create=1');
  await poll(async()=>await js("document.querySelector('#example')?.value === 'custom:new' && !document.querySelector('#run')?.disabled"), 'reload resets page-local retirement fence');
  await source('pub fnc main(): int { return 42; }');
  await run('success','main() → 42');
  ok('new page resumes actual compiled guest execution after retirement fault');
  console.log('PASS: '+passed+' real-browser E2E scenarios');
} finally {
  try {socket?.close();}catch{}
  if(chrome&&chrome.exitCode===null){
    const closed=new Promise(resolve=>chrome.once('close',resolve));
    chrome.kill('SIGKILL');
    await deadline(closed,3000).catch(()=>{});
  }
  if(listening) await new Promise(resolve=>server.close(resolve));
  await Promise.all([
    rm(profile,{recursive:true,force:true,maxRetries:10,retryDelay:100}),
    rm(downloads,{recursive:true,force:true,maxRetries:10,retryDelay:100})
  ]);
}
