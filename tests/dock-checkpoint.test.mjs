import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {damageDock,updateDock} from '../dist/orbital-defense.mjs';
import {dockLaunchPoint} from '../dist/capital-mesh.mjs';
const make=(opts={})=>new Game({orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,reserveEnabled:true,random:()=>.51,...opts});
test('one remaining reserve launches from the current moving carrier, not the fatal position',()=>{
 const g=make(),d=g.orbitalDock,p=g.player;
 Object.assign(d,{x:900,y:-410,vx:13,vy:-7});Object.assign(p,{x:2300,y:750,hp:0,shield:0,dashTime:.25,vx:500,vy:500,trail:[{x:1,y:2}]});
 const hp=d.hp,repair=d.repair;g.resolvePlayerDefeat('bullet');
 assert.equal(g.state,'playing');assert.equal(p.reserveUsed,true);
 assert.deepEqual({x:p.x,y:p.y},dockLaunchPoint(d));assert.ok(p.hp>0&&p.invul>0);
 assert.equal(p.dashTime,0);assert.equal(p.trail.length,0);assert.equal(d.hp,hp);assert.equal(d.repair,repair);
 p.hp=0;g.resolvePlayerDefeat('bullet');assert.equal(g.state,'dead');
});
test('no reserve or no viable dock prevents a campaign respawn',()=>{
 for(const opts of [{reserveEnabled:false},{reserveUsed:true}]){
  const g=make(opts);g.player.hp=0;g.resolvePlayerDefeat('bullet');assert.equal(g.state,'dead');
 }
 const g=make();g.orbitalDock.hp=0;g.player.hp=0;g.resolvePlayerDefeat('bullet');assert.equal(g.state,'dead');
});
test('checkpoint round trip preserves the carrier position, damage, shield, repair regions and crawling robots',()=>{
 const g=make(),d=g.orbitalDock;Object.assign(d,{x:1234,y:-432,vx:3,vy:9});
 damageDock(g,30,{x:d.x+d.r,y:d.y});
 for(let i=0;i<300;i++){g.time+=1/60;updateDock(g,1/60);}
 const snapshot=JSON.parse(JSON.stringify(g.dockCheckpoint())),resumed=make({stage:0});
 assert.equal(resumed.restoreDockCheckpoint(snapshot),true);
 assert.deepEqual(resumed.dockCheckpoint(),snapshot);
 assert.deepEqual({x:resumed.player.x,y:resumed.player.y},dockLaunchPoint(resumed.orbitalDock));
 const old=resumed.dockCheckpoint();assert.equal(resumed.restoreDockCheckpoint({...snapshot,x:NaN}),false);assert.deepEqual(resumed.dockCheckpoint(),old);
});
test('saved hostile capital preserves identity variant and world position, without creating another hull',async()=>{
 const {spawnHostileCarrier,hitHostileCarrier}=await import('../dist/hostile-carrier.mjs');
 const g=make(),h=spawnHostileCarrier(g);h.x=819;h.y=-3350;hitHostileCarrier(g,28);
 const save=JSON.parse(JSON.stringify(g.dockCheckpoint())),r=make({stage:1});
 assert.equal(r.restoreDockCheckpoint(save),true);
 assert.deepEqual(r.dockCheckpoint().hostile,save.hostile);
 assert.equal(spawnHostileCarrier(r),null);
});
