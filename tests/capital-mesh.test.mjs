import test from 'node:test';
import assert from 'node:assert/strict';
import {capitalFaces,capitalPose} from '../dist/capital-mesh.mjs';
test('capital meshes expose raised tops, hull panels, side faces and a deep hangar',()=>{
 const mesh=capitalFaces('cargo',-.8,.65);
 assert.ok(mesh.filter(f=>f.face==='side').length>20);
 assert.ok(mesh.some(f=>f.face==='top'&&f.material==='bay'));
 assert.ok(mesh.some(f=>f.face==='top'&&f.material==='bridge'));
 assert.ok(mesh.every((f,i)=>i===0||mesh[i-1].depth>=f.depth));
 assert.equal(capitalFaces('cargo',-.801,.651),mesh);
});
test('approach changes the visible facets without forcing motion on a reduced-motion client',()=>{
 assert.notDeepEqual(capitalPose(0,0,3),capitalPose(0,1,3));
 assert.deepEqual(capitalPose(0,0,3,true),capitalPose(0,1,8,true));
 assert.notDeepEqual(capitalFaces('vespa',0,.75),capitalFaces('manta',0,.75));
 assert.notDeepEqual(capitalFaces('cargo',0,.45),capitalFaces('cargo',.75,.75));
});
test('the Earth platform has a continuous deck and lateral island that do not spill into hostile designs',async()=>{
 const {cargoShape}=await import('../dist/capital-mesh.mjs');
 const lane=cargoShape.filter(p=>p.id==='lane'),island=cargoShape.filter(p=>p.id==='island');
 assert.ok(lane.length>=4);assert.ok(island.length>=1);
 assert.ok(island.every(p=>p.poly.every(([,y])=>y>0)));
 assert.ok(cargoShape.some(p=>p.id==='deck'&&Math.max(...p.poly.map(x=>x[0]))-Math.min(...p.poly.map(x=>x[0]))>170));
 assert.ok(capitalFaces('cargo',-.8,.65).some(f=>f.material==='lane'));
 for(const kind of ['vespa','manta','forja'])assert.ok(capitalFaces(kind,-.8,.65).every(f=>!['deck','lane','island'].includes(f.material)));
});
