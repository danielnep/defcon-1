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
