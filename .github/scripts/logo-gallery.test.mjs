import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PUBLICATION_ASSETS, validateLogoGallery} from './package-playground.mjs';
test('logo gallery: every candidate and source image is explicitly packaged',()=>{
 const html=readFileSync(new URL('../../logos/index.html',import.meta.url),'utf8');
 const ids=[...html.matchAll(/<figure id="(s\d{2}-\d{2})"/g)].map(m=>m[1]);
 assert.equal(ids.length,84);assert.equal(new Set(ids).size,84);
 const refs=[...html.matchAll(/(?:href|src)="\.\/images\/([a-z0-9-]+\.webp)"/g)].map(m=>'logos/images/'+m[1]);
 const unique=[...new Set(refs)].sort();
 assert.equal(unique.length,105);
 assert.deepEqual(PUBLICATION_ASSETS.filter(p=>p.startsWith('logos/images/')).sort(),unique);
 for(const p of unique){const u=new URL('../../'+p,import.meta.url);const b=readFileSync(u);assert.ok(statSync(u).size<1024*1024);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.readUInt32LE(4)+8,b.length);}
 assert.match(html,/github\.com\/atto-lang\/atto-lang\.github\.io\/issues\/304/);
 assert.doesNotMatch(html,/<script\b|<iframe\b|\bonclick\s*=/i);
});

test('latest two source images and single candidates retain exact uploaded bytes',()=>{
 for(const [id,sha] of [['s20','ba833463a6a851364a174ebfab95294828d7841fa8e9be437cffd32d6879469d'],['s21','4942377e3de62a64701083e50fe81d559c966c9979ec7efcd9df6ec431a9e455']]){
  for(const suffix of ['source','01']) assert.equal(createHash('sha256').update(readFileSync(new URL('../../logos/images/'+id+'-'+suffix+'.webp',import.meta.url))).digest('hex'),sha);
 }
});

test('all reviewed images are pinned; mutation, truncation, omission and path substitution fail closed',()=>{
 const entries=PUBLICATION_ASSETS.filter(p=>p.startsWith('logos/images/')).map(name=>({name,bytes:readFileSync(new URL('../../'+name,import.meta.url))}));
 assert.doesNotThrow(()=>validateLogoGallery(entries));
 assert.doesNotThrow(()=>validateLogoGallery([...entries].reverse()));
 assert.throws(()=>validateLogoGallery(entries.slice(1)),/inventory mismatch/);
 assert.throws(()=>validateLogoGallery([...entries,entries[0]]),/inventory mismatch/);
 const altered=Buffer.from(entries[0].bytes);altered[altered.length-1]^=1;
 assert.throws(()=>validateLogoGallery([{...entries[0],bytes:altered},...entries.slice(1)]),/digest mismatch/);
 assert.throws(()=>validateLogoGallery([{...entries[0],bytes:entries[0].bytes.subarray(0,-1)},...entries.slice(1)]),/Invalid gallery WebP/);
 assert.throws(()=>validateLogoGallery([{...entries[0],name:'logos/images/other.webp'},...entries.slice(1)]),/inventory mismatch/);
});
