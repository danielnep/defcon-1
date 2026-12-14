import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {orbitAt,starBrightness} from '../dist/menu-v9.mjs';
test('Lua e nave cruzam a projeção do globo pela frente e por trás',()=>{
 for(const [name,period] of [['ship',55],['moon',83]]){
  const a=orbitAt(0,100,name),b=orbitAt(period,100,name);
  assert.ok(Math.hypot(a.dx-b.dx,a.dy-b.dy)<1e-7);
  const positions=Array.from({length:1000},(_,i)=>orbitAt(i*period/1000,100,name));
  for(const front of [true,false]){
   assert.ok(positions.some(p=>(p.depth>=0)===front&&Math.hypot(p.dx,p.dy)<98));
   assert.ok(positions.some(p=>(p.depth>=0)===front&&Math.hypot(p.dx,p.dy)>102));
  }
 }
 assert.ok(Math.max(...Array.from({length:83},(_,t)=>orbitAt(t,100,'moon').scale))>Math.max(...Array.from({length:55},(_,t)=>orbitAt(t,100).scale)));
});
test('mesmo atlas fecha o ciclo e terminador não depende do tempo',async()=>{
 const {longitudeAt,surfaceLight,EARTH_PERIOD}=await import('../dist/menu-v9.mjs');
 for(const lon of [-2.1,-.1,.44,2.71]){
  assert.ok(Math.abs(longitudeAt(lon,0)-longitudeAt(lon,2*EARTH_PERIOD))<1e-10);
  assert.ok(Math.abs(longitudeAt(lon,0)-longitudeAt(lon,EARTH_PERIOD/2))>.49);
 }
 assert.ok(surfaceLight(.75,.1,.65)>surfaceLight(-.75,.1,.65)*4);
 const m=await readFile(new URL('../dist/menu-v9.mjs',import.meta.url),'utf8');
 assert.match(m,/atlas,luna,clouds,approvedOpening,approvedHangar/);
 assert.match(m,/surface=pixels\(atlas,1536,768\);cloud=pixels/);
 assert.doesNotMatch(m,/painted\*mix|rotate\(t\*\.32\)/);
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
