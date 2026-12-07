import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {spawnHostileCarrier,hitHostileCarrier,updateHostileCarrier,carrierVariants} from '../dist/hostile-carrier.mjs';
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
 assert.equal(h.hp,h.maxHp-17);
 assert.ok(g.events.some(e=>e.type==='hiveAlarm'));
 assert.equal(hitHostileCarrier(g,15,'ally'),false);
 hitHostileCarrier(g,11);assert.equal(g.events.filter(e=>e.type==='hiveAlarm').length,1);
});
test('swarm uses separated bays and follow-up lanes, never exceeds six ships',()=>{
 const g=make(),h=spawnHostileCarrier(g);Object.assign(g.player,{x:0,y:-340});g.time=2;
 updateHostileCarrier(g,.016);assert.equal(g.enemies.length,0);
 hitHostileCarrier(g,5);g.time=2.55;updateHostileCarrier(g,.016);
 const first=g.enemies;
 assert.equal(first.length,3);assert.equal(new Set(first.map(e=>e.squad.slot)).size,3);
 assert.ok(Math.abs(first[0].x-first[1].x)>40);
 assert.ok(first.every(e=>e.hiveWing));
 g.time=6;updateHostileCarrier(g,.016);assert.equal(g.enemies.length,6);
 g.time=12;updateHostileCarrier(g,.016);assert.equal(g.enemies.length,6);
 hitHostileCarrier(g,999);assert.equal(h.dead,true);assert.equal(g.enemies.length,6);
 assert.equal(hitHostileCarrier(g,999),false);
});
