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
 assert.equal(first.length,4);assert.equal(new Set(first.filter(e=>!e.orbitalRaider).map(e=>e.squad.slot)).size,3);assert.ok(first.some(e=>e.orbitalRaider));
 assert.ok(Math.hypot(first[0].x-first[1].x,first[0].y-first[1].y)>40);
 assert.ok(first.every(e=>e.hiveWing));
 g.time=7.3;updateHostileCarrier(g,.016);assert.equal(g.enemies.length,8);
 g.time=12;updateHostileCarrier(g,.016);assert.equal(g.enemies.length,11);
 for(let i=0;i<4;i++)g.enemies[i].dead=true;
 g.time=17;updateHostileCarrier(g,.016);assert.equal(h.cycles,4);
 hitHostileCarrier(g,99999);assert.equal(h.dead,true);
 assert.equal(hitHostileCarrier(g,999),false);
});
test('exactly one hostile capital at standoff distance, with sorties directed at the pilot and dock',()=>{
 const g=make(),h=spawnHostileCarrier(g);Object.assign(g.player,{x:h.x,y:h.y+330});g.time=3;
 hitHostileCarrier(g,25);g.time=4;updateHostileCarrier(g,0);
 assert.ok(Math.hypot(h.x-g.orbitalDock.x,h.y-g.orbitalDock.y)>=1149);
 const raider=g.enemies.find(e=>e.orbitalRaider),hunter=g.enemies.find(e=>e.hiveWing&&!e.orbitalRaider);
 assert.ok(raider&&hunter&&raider.orbitalEntry&&hunter.orbitalEntry);
 assert.ok(raider.warning>1.2&&hunter.warning>1.2);
 g.time=80;updateHostileCarrier(g,.016);
 assert.equal(g.hostileCarrier,h);assert.equal(g.supportCarrier,undefined);
 assert.equal(g.events.filter(e=>e.type==='hiveRelief').length,0);
});
test('Vespeiro reward event records actual pilot damage without changing existing points or granting a reward',()=>{
 const g=make(),h=spawnHostileCarrier(g);
 const before=g.score;
 hitHostileCarrier(g,19,'pilot');
 hitHostileCarrier(g,999999,'pulse');
 const e=g.events.find(x=>x.type==='hiveDown');
 assert.equal(g.score-before,950);
 assert.equal(e.reward.effectiveDamage,h.maxHp);
 assert.equal(e.reward.mode,'campaign');
 assert.equal(e.reward.playerAlive,true);
 assert.equal(e.reward.destroyed,true);
 assert.equal(hitHostileCarrier(g,999),false);
 assert.equal(g.events.filter(x=>x.type==='hiveDown').length,1);
 const duel=make(()=>.4,'duel'),other=spawnHostileCarrier(duel);
 hitHostileCarrier(duel,999999,'pilot',other);
 assert.equal(duel.events.find(x=>x.type==='hiveDown').reward.effectiveDamage,0);
});
