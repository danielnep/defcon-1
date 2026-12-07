import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {updateDock,damageDock} from '../dist/orbital-defense.mjs';
import {attackEnemy} from '../dist/weaponry.mjs';
const make=(mode='campaign')=>{const g=new Game({mode,random:()=>.45});g.asteroids=[];g.asteroidTimer=999;g.spawnTimer=999;return g;};
test('all modes have a launch dock, with combat reserved for the shared battle modes',()=>{
 const g=make(),d=g.orbitalDock;assert.ok(d&&d.y>g.player.y);const y=g.player.y;g.update(1/60);assert.ok(g.player.y<y);
 for(const mode of ['duel','flight','endless'])assert.equal(make(mode).orbitalDock.combat,mode==='endless');
 assert.equal(new Game({stage:1}).orbitalDock.stage,1);
});
test('assigned raiders fire at the dock and a real travelling shot lowers its hull',()=>{
 const g=make(),d=g.orbitalDock;
 g.stageTime=3;const e=g.spawnEnemy('scout',d.x+160,d.y);Object.assign(e,{warning:0,fire:0,speed:0});
 updateDock(g,1/60);assert.equal(e.dockRaider,true);attackEnemy(g,e);
 assert.equal(g.hostile[0].forDock,true);
 const hp=g.player.hp;
 for(let i=0;i<45;i++)g.update(1/60);
 assert.equal(d.hp,d.maxHp-7);assert.equal(g.player.hp,hp);
 assert.ok(g.events.some(e=>e.type==='dockHit'));
});
test('operational dock launches two distinct defenders and a disabled dock launches none',()=>{
 const g=make(),d=g.orbitalDock;
 g.stageTime=g.time=5;updateDock(g,1/60);assert.equal(d.wings.length,1);
 const a=g.spawnEnemy('gunner',30,-42);a.warning=0;
 for(let i=0;i<110;i++){g.time+=1/60;updateDock(g,1/60);}
 assert.ok(g.bullets.some(b=>b.escort&&b.color==='#81ffd8'));
 g.stageTime=g.time=16;updateDock(g,1/60);assert.equal(d.wings.length,2);
 g.stageTime=g.time=50;updateDock(g,1/60);assert.equal(d.wings.length,2);
 const lost=make();damageDock(lost,999,lost.orbitalDock);lost.stageTime=25;updateDock(lost,1/60);
 assert.equal(lost.orbitalDock.wings.length,0);assert.ok(lost.events.some(e=>e.type==='dockOffline'));
});
