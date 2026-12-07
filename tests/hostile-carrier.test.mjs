import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {spawnHostileCarrier,hitHostileCarrier,updateHostileCarrier,carrierVariants,reliefDelay} from '../dist/hostile-carrier.mjs';
const make=(random=()=>.2,mode='campaign')=>{const g=new Game({mode,random});g.asteroids=[];g.asteroidTimer=999;g.spawnTimer=999;return g;};
test('three distinct hostile hull variants, present in all battle modes, but never in Voo Livre',()=>{
 for(const [n,random] of [[0,.12],[1,.5],[2,.9]]){
  const g=make(()=>random);const h=spawnHostileCarrier(g);
  assert.equal(h.variant,carrierVariants[n]);assert.equal(h.hp,h.variant.hp);assert.ok(h.r>40);
  assert.equal(spawnHostileCarrier(g),null);
 }
 assert.equal(spawnHostileCarrier(make(()=>.4,'flight')),null);
 for(const mode of ['duel','endless'])assert.ok(spawnHostileCarrier(make(()=>.4,mode)));
});
test('an actual pilot projectile damages the large ship and activates only one alarm',()=>{
 const g=make(),h=spawnHostileCarrier(g);g.time=1;g.stageTime=1.1;
 Object.assign(g.player,{x:h.x,y:h.y+180,angle:-Math.PI/2,vx:0,vy:0});g.fireTimer=999;
 updateHostileCarrier(g,0);
 g.bullets.push({x:h.x,y:h.y+90,vx:0,vy:-6000,r:3,life:1,damage:17});
 g.update(1/60);
 assert.equal(h.hp,h.maxHp-7);
 assert.ok(g.events.some(e=>e.type==='hiveAlarm'));
 assert.equal(hitHostileCarrier(g,15,'ally'),false);
 hitHostileCarrier(g,11);assert.equal(g.events.filter(e=>e.type==='hiveAlarm').length,1);
});
test('armored hull resists bursts and pulses, then keeps launching separate groups',()=>{
 const g=make(),h=spawnHostileCarrier(g);Object.assign(g.player,{x:h.x,y:h.y+480});g.time=2;
 updateHostileCarrier(g,.016);assert.equal(g.enemies.length,0);
 hitHostileCarrier(g,130,'pulse');assert.equal(h.hp,h.maxHp-34);
 for(let i=0;i<80;i++)hitHostileCarrier(g,17);
 assert.ok(h.hp>h.maxHp*.62);
 g.time=2.62;updateHostileCarrier(g,.016);
 const first=g.enemies;
 assert.equal(first.length,4);assert.equal(new Set(first.map(e=>e.squad.slot)).size,4);
 assert.ok(Math.hypot(first[0].x-first[1].x,first[0].y-first[1].y)>40);
 assert.ok(first.every(e=>e.hiveWing));
 g.time=7.3;updateHostileCarrier(g,.016);assert.equal(g.enemies.length,8);
 g.time=12;updateHostileCarrier(g,.016);assert.equal(g.enemies.length,11);
 for(let i=0;i<4;i++)g.enemies[i].dead=true;
 g.time=17;updateHostileCarrier(g,.016);assert.equal(h.cycles,4);
 hitHostileCarrier(g,99999);assert.equal(h.dead,true);
 assert.equal(hitHostileCarrier(g,999),false);
});
test('a second ship arrives once at long distance and can deploy independently',()=>{
 const g=make(),h=spawnHostileCarrier(g);Object.assign(g.player,{x:h.x,y:h.y+330});
 g.time=3;hitHostileCarrier(g,25);g.time=3+reliefDelay-.02;updateHostileCarrier(g,0);
 assert.equal(g.supportCarrier,undefined);
 g.time+=.05;updateHostileCarrier(g,0);const relief=g.supportCarrier;
 assert.ok(relief&&relief.variant!==h.variant);
 assert.ok(Math.hypot(relief.x-h.x,relief.y-h.y)>1400);
 assert.equal(g.events.filter(e=>e.type==='hiveRelief').length,1);
 assert.equal(g.enemies.filter(e=>!e.dead).length,4);
 Object.assign(g.player,{x:relief.x,y:relief.y-400});
 g.time+=3;updateHostileCarrier(g,.016);assert.equal(relief.wingCount,4);
 assert.ok(g.enemies.some(e=>e.squad?.id.startsWith('hive-relief')));
 const hp=relief.hp;hitHostileCarrier(g,70,'pilot',relief);
 assert.ok(relief.hp<hp&&h.hp===h.maxHp-11);
});
