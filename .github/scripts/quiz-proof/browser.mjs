// Run from a directory with Playwright installed against a local quiz preview.
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [root,report,origin]=process.argv.slice(2);
const rows=readFileSync(report,'utf8').split('\n').map(s=>s.split('\t')).filter(row=>row[1]==='rs');
assert.equal(rows.length,18);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
  const page=await browser.newPage();
  await page.goto(new URL('/quiz/',origin).href);
  const bytes=await (await page.request.get(new URL('/play/public/atto_compiler.wasm',origin).href)).body();
  const hash=createHash('sha256').update(bytes).digest('hex');
  assert.equal(hash,JSON.parse(readFileSync('play/public/atto_compiler.receipt.json')).compiler_sha256);
  console.log('browser compiler',hash);
  for(const [name,,,,expected] of rows){
    assert.match(name,/^(?:bill-[0-3]|lab-[0-9]|repair-[0-2]|receipt)$/);
    const source=readFileSync(root+'/'+name+'/input.atto','utf8');
    const r=await page.evaluate(source=>new Promise(resolve=>{
      runProgram(source,document.createElement('pre'),(text,ok,truncated,value)=>resolve({text,ok,truncated,value}));
    }),source);
    assert.ok(r.ok&&!r.truncated,JSON.stringify(r));
    const actual=name.startsWith('bill-')?r.value:r.text;
    assert.equal(actual,JSON.parse(expected),name);
    console.log(name,createHash('sha256').update(source).digest('hex'),JSON.stringify(actual));
  }
}finally{await browser.close();}
