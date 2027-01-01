import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {PUBLICATION_ASSETS} from './package-playground.mjs';

const run=promisify(execFile);
const root=new URL('../../',import.meta.url);
const types={html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',svg:'image/svg+xml'};

// Runs before slideshow.js, so the highlighter can be checked against the source text.
const before=`window.codeBefore=[...document.querySelectorAll('code')].map(el=>el.textContent);`;

// Runs in the real page under its real CSP, once every image has loaded.
const driver=`
window.addEventListener('load',()=>{
try {
 const $=id=>document.getElementById(id);
 const check=(v,m)=>{if(!v)throw Error(m)};
 const sections=[...document.querySelectorAll('main section')], count=sections.length;
 const query=new URLSearchParams(location.search);
 const at=(n,why)=>{
  const shown=sections.filter(s=>s.getClientRects().length);
  check(shown.length===1&&shown[0]===sections[n-1],why+': only slide '+n+' is visible, saw '+shown.map(s=>s.id));
  check($('count').textContent===n+' / '+count,why+': count');
  check($('progress').value===n&&$('progress').max===count,why+': progress');
  check(location.hash==='#slide-'+n,why+': address');
  check($('prev').disabled===(n===1)&&$('next').disabled===(n===count),why+': button state');
 };
 const press=(key,target=document.body,options={})=>{
  const event=new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...options});
  target.dispatchEvent(event);
  return event.defaultPrevented;
 };
 // The browser fires hashchange later; send it now so each step can be checked in turn.
 const open=hash=>{history.replaceState(null,'',hash);window.dispatchEvent(new Event('hashchange'));};

 check(innerWidth===Number(query.get('width')),'viewport is '+innerWidth+'px wide');
 check(count>1,'slides exist');
 at(Number(query.get('start')),'first load');

 open('#slide-1');at(1,'link to slide 1');
 const titles=new Set();
 for(let n=1;n<=count;n++){
  at(n,'next button');
  const title=sections[n-1].querySelector('h1');
  check(title.textContent.trim(),'slide '+n+' has a title');
  titles.add(title.textContent);
  if(n>1)check(document.activeElement===title,'slide '+n+' title takes focus');
  check(document.documentElement.scrollWidth<=innerWidth,'slide '+n+' scrolls sideways: '+document.documentElement.scrollWidth+' > '+innerWidth);
  check(scrollY===0,'slide '+n+' starts at the top');
  scrollTo(0,document.documentElement.scrollHeight);
  if(n<count)$('next').click();
 }
 check(titles.size===count,'every slide title is different');
 for(let n=count;n>1;n--){$('prev').click();at(n-1,'previous button');}

 for(const [key,n] of [['ArrowRight',2],['PageDown',3],[' ',4],['ArrowLeft',3],['PageUp',2],['End',count],['ArrowRight',count],['Home',1],['ArrowLeft',1]]){
  check(press(key),'key is handled: '+key);at(n,'key '+key);
 }
 for(const modifier of ['altKey','ctrlKey','metaKey','shiftKey']){
  check(!press('ArrowRight',document.body,{[modifier]:true}),modifier+' shortcut is left to the browser');at(1,modifier);
 }
 check(!press(' ',$('next')),'space on a button only presses the button');at(1,'space on a button');
 check(!press('x'),'other keys do nothing');at(1,'other key');

 open('#slide-3');at(3,'link to slide 3');
 open('#slide-'+(count+50));at(count,'link past the end');
 open('#slide-0');at(1,'link before the start');
 open('#unknown');at(1,'unknown link');

 const code=[...document.querySelectorAll('code')];
 check(code.length===codeBefore.length&&code.every((el,i)=>el.textContent===codeBefore[i]),'highlighting keeps the code text');
 const blocks=[...document.querySelectorAll('pre.code[data-lang] > code')];
 check(blocks.length&&blocks.every(el=>el.querySelector('span')),'every code block is highlighted');
 const send=blocks.find(el=>el.textContent.includes('worker.send(take! m)'));
 check(send,'ownership example');
 check([...send.querySelectorAll('.tk-kw')].some(el=>el.textContent==='take!'),'take! is a keyword');
 const colors=new Set(['.tk-kw','.tk-com:not(.tk-err)','.tk-err'].map(s=>getComputedStyle(send.querySelector(s)).color));
 check(colors.size===3,'keywords, comments and errors have different colors');

 const broken=[...document.images].filter(img=>!img.complete||!img.naturalWidth).map(img=>img.getAttribute('src'));
 check(document.images.length>=5&&!broken.length,'images load: '+broken);
 document.body.dataset.slideshowTest='PASS';
}catch(e){document.body.dataset.slideshowTest='FAIL';document.body.append(document.createTextNode(e.stack));}
});
`;

// Serves only files the release publishes, so an unlisted dependency is a 404 here too.
async function serve(t){
 const files=new Map([['/slideshow/before.js',[before,types.js]],['/slideshow/driver.js',[driver,types.js]]]);
 const missing=[];
 const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html');
  try{
   if(!files.has(path)){
    if(!PUBLICATION_ASSETS.includes(path.slice(1)))throw Error('not published');
    files.set(path,[await readFile(new URL(path.slice(1),root)),types[path.split('.').at(-1)]]);
   }
   let [body,type]=files.get(path);
   if(path==='/slideshow/index.html'){
    const entry='<script src="./slideshow.js" defer></script>';
    body=body.toString().replace(entry,'<script src="./before.js" defer></script>'+entry+'<script src="./driver.js" defer></script>');
   }
   res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(body);
  }catch{
   if(path!=='/favicon.ico')missing.push(path);
   res.writeHead(404);res.end();
  }
 });
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
 t.after(()=>new Promise(ok=>server.close(ok)));
 return {origin:'http://127.0.0.1:'+server.address().port,missing};
}

// 500px is the narrowest window desktop Chrome opens, and is inside the phone layout.
for(const [width,start] of [[500,1],[1100,11]])test('Chromium navigates every slide at '+width+'px, opening on slide '+start,async t=>{
 const {origin,missing}=await serve(t);
 const profile=await mkdtemp(join(tmpdir(),'atto-slideshow-'));
 try{
  const url=origin+'/slideshow/?width='+width+'&start='+start+(start>1?'#slide-'+start:'');
  const {stdout}=await run(process.env.CHROME_BIN||'google-chrome',['--headless','--window-size='+width+',900','--hide-scrollbars','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--user-data-dir='+profile,'--dump-dom',url],{timeout:30000,maxBuffer:4*1024*1024});
  assert.match(stdout,/data-slideshow-test="PASS"/,stdout.slice(-1500));
  assert.deepEqual(missing,[],'every file the page loads is published');
 }finally{await rm(profile,{recursive:true,force:true})}
});
