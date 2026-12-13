import test from 'node:test';
import assert from 'node:assert/strict';
import {variants,webglHullParts} from './hangar-blueprint.mjs';
const area=r=>Math.abs(r.reduce((sum,[x,y],i)=>{const [a,b]=r[(i+1)%r.length];return sum+x*b-y*a},0))/2;
test('dez geometrias espaciais distintas, proporcionais e com fuselagem, duas asas e cabines',()=>{
 const meshes=variants.map(x=>webglHullParts(x.id));
 assert.equal(meshes.length,10);
 assert.equal(new Set(meshes.map(m=>JSON.stringify([m.body,m.wingL,m.wingR,m.canopy]))).size,10);
 for(const m of meshes){
    assert(m.physicalClassUnchanged);assert(m.width/m.length>.96&&m.width/m.length<1.04);
    assert([m.body,m.wingL,m.wingR,m.canopy].every(p=>p.length>=6&&area(p)>.06));
    assert.deepEqual(m.wingL,m.wingR.map(([x,y])=>[x,-y]));
 }
 assert.equal(webglHullParts('não cadastrado'),null);
});
