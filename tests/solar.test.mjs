import test from 'node:test';
import assert from 'node:assert/strict';
import {DESTINATIONS,solarBackdrop} from '../dist/solar.mjs';
test('Earth anchors the starting region; other planets are discovered one at a time',()=>{
 assert.deepEqual(solarBackdrop(0,0),{earth:true,opacity:1});
 assert.ok(solarBackdrop(900,0).opacity<1);
 assert.equal(solarBackdrop(9000,9000),null);
 for(const p of DESTINATIONS){
  const result=solarBackdrop(Math.cos(p.angle)*p.distance,Math.sin(p.angle)*p.distance);
  assert.equal(result.planet.name,p.name);
  assert.equal(result.opacity,1);
 }
 assert.equal(new Set(DESTINATIONS.map(p=>p.name)).size,7);
});
import {ORBITS,orbitalPosition} from '../dist/solar.mjs';
test('orbital paths close in one period and have different nearest and farthest distances',()=>{
 const [period,e]=ORBITS.Marte;
 const near=orbitalPosition('Marte',0),far=orbitalPosition('Marte',period/10),full=orbitalPosition('Marte',period/5);
 assert.ok(Math.abs(near.x-(1-e))<1e-9);
 assert.ok(Math.abs(far.x+(1+e))<1e-9);
 assert.ok(Math.hypot(full.x-near.x,full.y-near.y)<1e-9);
 assert.notDeepEqual(orbitalPosition('Marte',8),orbitalPosition('Saturno',8));
});
