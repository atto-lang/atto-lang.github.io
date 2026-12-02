import test from 'node:test';
import assert from 'node:assert/strict';
import {captureOperation,planMutation} from '../src/program-library-idb.js';
const names=['A','B','C'], values=['','🚀'];
const entry=(name,source,updatedAt=1)=>({name,source,updatedAt});
const backup=programs=>JSON.stringify({format:'atto.playground.programs.v1',programs});
function* states(prefix=[],limit=3) {
  yield prefix;
  if(prefix.length===limit)return;
  for(const name of names) if(!prefix.some(p=>p.name===name))
    for(const source of values) yield* states([...prefix,entry(name,source)],limit);
}
function oracle(programs,op,expected) {
  const map=new Map(programs.map(p=>[p.name,p]));
  if(op.kind!=='create'&&expected!==5)return null;
  if(op.kind==='import') {
    const incoming=JSON.parse(op.backup).programs;
    if(op.onConflict==='reject'&&incoming.some(p=>map.has(p.name)))return null;
    const merged=new Map();
    for(const p of incoming)if(op.onConflict!=='keep'||!map.has(p.name))merged.set(p.name,p);
    for(const [name,p] of map)if(!merged.has(name))merged.set(name,p);
    return [...merged.values()];
  }
  const present=map.has(op.name);
  if(op.kind==='create'?present:!present)return null;
  const old=map.get(op.name);
  if(op.kind==='rename'&&map.has(op.newName))return null;
  map.delete(op.name);
  if(op.kind==='delete')return [...map.values()];
  const p=op.kind==='rename'?entry(op.newName,old.source,op.updatedAt):entry(op.name,op.source,op.updatedAt);
  return [p,...map.values()];
}
test('bounded mutation planning refines ordered-map reference model',()=>{
  const operations=[];
  for(const name of names){
    for(const source of values)for(const kind of ['create','replace'])operations.push({kind,name,source,updatedAt:2});
    operations.push({kind:'delete',name});
    for(const newName of names)if(newName!==name)operations.push({kind:'rename',name,newName,updatedAt:2});
  }
  for(const incoming of states([],2))for(const onConflict of ['reject','keep','replace'])
    operations.push({kind:'import',backup:backup(incoming),onConflict});
  let count=0,accepted=0,rejected=0,initial=0;
  for(const programs of states()){
    initial++;
    const record=Object.freeze({revision:5,raw:JSON.stringify(programs),legacy:'a'.repeat(64)});
    const before=JSON.stringify(record);
    for(const op of operations)for(const rev of [4,5]){
      const captured=captureOperation(op),expected=oracle(programs,op,rev);
      if(expected===null){assert.throws(()=>planMutation(record,captured,rev),/revision conflict/);rejected++;}
      else{
        const result=planMutation(record,captured,rev);
        assert.deepEqual(JSON.parse(result.raw),expected);
        assert.equal(result.revision,6);
        assert.equal(result.legacy,record.legacy);
        assert.equal(new Set(expected.map(p=>p.name)).size,expected.length);
        accepted++;
      }
      assert.equal(JSON.stringify(record),before);
      count++;
    }
  }
  assert.equal(initial,79);
  assert.equal(count,18012);
  assert.equal(accepted+rejected,count);
  console.log(JSON.stringify({initial,count,accepted,rejected}));
});
