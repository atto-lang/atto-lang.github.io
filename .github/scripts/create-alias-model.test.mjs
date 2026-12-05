import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyCreateAlias } from './audit-live-playground.mjs';

function verify(classify) {
  const origin='https://atto-lang.github.io';
  const aliases=['/play/create','/play?create','/play/'];
  const statuses=[200,201,204,301,302,303,307,308,400,404,500,NaN,200.5,'200',undefined];
  const locations=[null,'/play/create/',origin+'/play/create/','/play/?create','/play/?create=',origin+'/play/?create',origin+'/play/?create=','/play/','/play/create/?create','//atto-lang.github.io/play/?create','https://other.example/play/?create',origin+'/play/?create&run=1','/play/?create=0','/play/?create#code='];
  const mimes=['text/html','text/plain','application/javascript','',undefined];
  let checked=0,html=0,redirect=0,rejected=0;
  for(const a of aliases)for(const s of statuses)for(const r of [true,false,undefined])for(const l of locations)for(const m of mimes){
    // Independent exact literal table; the oracle never uses the implementation's target array.
    const allowedProject=l==='/play/create/'||l==='https://atto-lang.github.io/play/create/';
    const allowedCustom=l==='/play/?create'||l==='/play/?create='||l==='https://atto-lang.github.io/play/?create'||l==='https://atto-lang.github.io/play/?create=';
    const known=a==='/play/create'||a==='/play?create';
    let expected='reject';
    if(r!==true&&known){
      if(s===200&&m==='text/html')expected='html';
      else if((s===301||s===302||s===307||s===308)&&((a==='/play/create'&&allowedProject)||(a==='/play?create'&&allowedCustom)))expected='redirect';
    }
    const actual=classify(a,origin,s,r,l,m);
    if(actual!==expected)throw Error(JSON.stringify({a,s,r,l,m,expected,actual}));
    checked++; if(actual==='html')html++;else if(actual==='redirect')redirect++;else rejected++;
  }
  return {checked,html,redirect,rejected};
}

test('finite create alias admission agrees with independent literal-table oracle', () => {
  assert.deepEqual(verify(classifyCreateAlias), {"checked":9450,"html":56,"redirect":240,"rejected":9154});
});
