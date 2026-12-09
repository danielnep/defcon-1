import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {spawnHostileCarrier} from '../dist/hostile-carrier.mjs';
import {updateDock} from '../dist/orbital-defense.mjs';
import {capitalDockScale,dockLaunchPoint,earthDispenserExits,capitalDamageSites} from '../dist/capital-mesh.mjs';
const make=()=>new Game({orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:()=>.51});
test('opening capitals grow in simulation and not just in the renderer',()=>{
 const g=make(),d=g.orbitalDock,h=spawnHostileCarrier(g);
 assert.ok(d.r>=144);assert.ok(h.r>=h.variant.r*1.25);
 assert.equal(g.player.y,dockLaunchPoint(d).y);assert.equal(g.player.x,d.x);
 g.time=g.stageTime=4;updateDock(g,0);
 assert.equal(d.wings[0].launchX,dockLaunchPoint(d,0).x);
 assert.equal(d.wings[0].launchY,dockLaunchPoint(d,0).y);
 assert.equal(capitalDockScale(d),d.r/96);
 assert.equal(earthDispenserExits.length,2);
});
test('damage regions recover individually with hull integrity, not with the mission label',()=>{
 const severe=capitalDamageSites(.35),opening=capitalDamageSites(126/160),repaired=capitalDamageSites(1);
 assert.ok(severe.length>opening.length&&opening.length>=2);assert.equal(repaired.length,0);
 assert.ok(opening.every(s=>Number.isFinite(s.x)&&Number.isFinite(s.y)));
});
test('legacy modes retain their existing physical scale',()=>{
 for(const mode of ['duel','endless','flight']){
  const g=new Game({mode,random:()=>.51});assert.equal(g.orbitalDock.r,96);
  const h=spawnHostileCarrier(g);if(h)assert.equal(h.r,h.variant.r);
 }
});
