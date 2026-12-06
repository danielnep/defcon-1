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
