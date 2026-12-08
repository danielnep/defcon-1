import test from 'node:test';
import assert from 'node:assert/strict';
import * as art from '../dist/capital-mesh.mjs';
test('Earth dispenser has eight corners and two exits aligned to fighter launch and the Earth channel',()=>{
 assert.equal(art.earthDispenserOutline.length,8);
 assert.deepEqual(art.earthDispenserExits,[[-31,-79],[31,-79]]);
});
test('hostile carriers keep their heading without artificial perspective wobble',()=>{
 assert.deepEqual(art.hostileCapitalPose(.65),{angle:.65,tilt:0});
});
