import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {orbitAt,starBrightness} from '../dist/menu-v9.mjs';
test('orbit closes around Earth without crossing its limb',()=>{
 const a=orbitAt(0,100),b=orbitAt(55,100);
 assert.ok(Math.hypot(a.dx-b.dx,a.dy-b.dy)<1e-7);
 for(let t=0;t<55;t+=.12) assert.ok(Math.hypot(orbitAt(t,100).dx,orbitAt(t,100).dy)>130);
});
test('starlight remains bounded and phases differ',()=>{
 for(let t=0;t<30;t+=.25)assert.ok(starBrightness(t,1,7)>=.149 && starBrightness(t,1,7)<=.911);
 assert.notEqual(starBrightness(1,.7,6),starBrightness(1,3,11));
});
test('new presentation does not replace menu handlers or ship controls',async()=>{
 const h=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
 for(const key of ['start','settings','campaign-mode','endless-mode','duel-mode','hangar','v9-orbital-art'])
  assert.equal(h.split('id="'+key+'"').length,2);
 assert.match(h,/id="flight-mode" class="mode" hidden/);
});
test('pilot profile and configuration are visible without opening a disclosure',async()=>{
 const h=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
 assert.match(h,/<section class="command-prep" aria-label="Perfil, dificuldade e reserva">[\s\S]*?id="pilot-profile"/);
 assert.doesNotMatch(h,/<(?:details[^>]*command-prep|summary>Perfil, dificuldade e reserva)/);
});
test('opening is revealed only after decoding, engine ready and a valid canvas frame',async()=>{
 const {openingCanReveal}=await import('../dist/menu-v9.mjs');
 assert.equal(openingCanReveal({decoded:true,engine:true,painted:true,failed:false}),true);
 for(const key of ['decoded','engine','painted'])assert.equal(openingCanReveal({decoded:true,engine:true,painted:true,failed:false,[key]:false}),false);
 assert.equal(openingCanReveal({decoded:true,engine:true,painted:true,failed:true}),false);
 const doc=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
 assert.match(doc,/class="v9-preparing"/);assert.match(doc,/id="v9-load-retry"/);assert.match(doc,/id="menu"[^>]*inert aria-busy="true"/);
});
