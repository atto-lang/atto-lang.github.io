import {readFileSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {join} from 'node:path';

const dir=process.argv[2];
const digest=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const [compiler,...cases]=readFileSync(new URL('browser.txt',import.meta.url),'utf8').trim().split('\n');
assert.equal(compiler,'browser compiler '+digest('play/public/atto_compiler.wasm'));
assert.equal(cases.length,18);
const dirs=readdirSync(dir,{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>d.name);
assert.deepEqual(dirs.sort(),cases.map(row=>row.split(' ')[0]).sort());
for(const row of cases){
  const [name,sha]=row.split(' ');
  assert.equal(digest(join(dir,name,'input.atto')),sha,name);
}
