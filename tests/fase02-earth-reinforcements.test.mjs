import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {updateDock,orderOrbitalWing,wingAllocation} from '../dist/orbital-defense.mjs';
const make=()=>new Game({stage:1,orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:()=>.51});
test('Earth launches up to four finite physical wings while pilot is on the offensive',()=>{
 const g=make(),d=g.orbitalDock;
 Object.assign(g.player,{x:3200,y:-2100,vx:0,vy:0});
 for(let i=0;i<60*42;i++){g.time+=1/60;g.stageTime+=1/60;updateDock(g,1/60);}
 assert.equal(d.launches,4);
 assert.deepEqual(d.wings.map(w=>w.slot),[0,1,2,3]);
 assert.ok(d.wings.every(w=>w.hp>0&&!w.dead));
 const distinct=new Set(d.wings.map(w=>Math.round(w.x/10)+':'+Math.round(w.y/10)));
 assert.equal(distinct.size,4,'reinforcements spread in different lanes');
 assert.equal(orderOrbitalWing(g,'split',75),true);
 updateDock(g,1/60);
 assert.deepEqual(wingAllocation(d.wings.length,d.wingAttack,d.wingRecall),{guard:1,strike:3});
 assert.equal(d.wings.filter(w=>w.assignment==='strike').length,3);
 assert.equal(d.wings.filter(w=>w.assignment==='guard').length,1);
 assert.equal(orderOrbitalWing(g,'recall'),true);updateDock(g,1/60);
 assert.ok(d.wings.every(w=>w.assignment==='recall'));
});
test('all four physical wings roundtrip through validated checkpoint without duplicating ships',()=>{
 const g=make();g.player.x=5000;g.player.y=-100;
 for(let i=0;i<60*42;i++){g.time+=1/60;g.stageTime+=1/60;updateDock(g,1/60);}
 const snap=g.dockCheckpoint();assert.equal(snap.launches,4);
 const receiver=make();receiver.time=g.time;
 assert.equal(receiver.restoreDockCheckpoint(snap),true);
 assert.equal(receiver.orbitalDock.wings.length,4);
 assert.deepEqual(receiver.orbitalDock.wings.map(w=>w.slot),[0,1,2,3]);
 const invalid=structuredClone(snap);invalid.launches=5;invalid.wings.push({...invalid.wings[3],slot:4});
 assert.equal(receiver.restoreDockCheckpoint(invalid),false);
});
