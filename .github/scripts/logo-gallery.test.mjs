import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {PUBLICATION_ASSETS} from './package-playground.mjs';
test('logo gallery: every candidate and source image is explicitly packaged',()=>{
 const html=readFileSync(new URL('../../logos/index.html',import.meta.url),'utf8');
 const ids=[...html.matchAll(/<figure id="(s\d{2}-\d{2})"/g)].map(m=>m[1]);
 assert.equal(ids.length,82);assert.equal(new Set(ids).size,82);
 const refs=[...html.matchAll(/(?:href|src)="\.\/images\/([a-z0-9-]+\.webp)"/g)].map(m=>'logos/images/'+m[1]);
 const unique=[...new Set(refs)].sort();
 assert.equal(unique.length,101);
 assert.deepEqual(PUBLICATION_ASSETS.filter(p=>p.startsWith('logos/images/')).sort(),unique);
 for(const p of unique){const u=new URL('../../'+p,import.meta.url);const b=readFileSync(u);assert.ok(statSync(u).size<1024*1024);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.readUInt32LE(4)+8,b.length);}
 assert.match(html,/github\.com\/atto-lang\/atto-lang\.github\.io\/issues\/304/);
 assert.doesNotMatch(html,/<script\b|<iframe\b|\bonclick\s*=/i);
});
