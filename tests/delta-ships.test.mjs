import test from 'node:test';
import assert from 'node:assert/strict';
import {DELTA_CLASSES,deltaOutline,aftNozzle} from '../dist/craft.mjs';
test('all eleven small craft have distinct silhouettes and aft ports; Vanguarda follows F02-20',()=>{
 const names=Object.keys(DELTA_CLASSES);assert.equal(names.length,11);
 assert.equal(new Set(names.map(k=>JSON.stringify(deltaOutline(k)))).size,names.length);
 for(const kind of names)for(const variant of ['arco','delta']){
  const shape=deltaOutline(kind,variant),nose=shape[0];
  if(kind!=='player')assert.ok(nose[0]>.9&&nose[1]===0);else assert.ok(nose[0]<=.87&&nose[1]!==0);
  if(kind!=='player'){assert.ok(shape.some(([x,y])=>x<-.6&&y>.5));assert.ok(shape.some(([x,y])=>x<-.6&&y<-.5));}
  else{assert.ok(shape.some(([x,y])=>x<-.3&&y>.5));assert.ok(shape.some(([x,y])=>x<-.3&&y<-.5));}
  assert.ok(aftNozzle(kind,1,1)[0]<0);
 }
});
test('craft surface treatment differentiates combat roles, preserves silhouettes and stays bounded',async()=>{
 const {craftFinish}=await import('../dist/craft.mjs');
 assert.equal(typeof craftFinish,'function');
 const profiles=['player','lancer','cyclone','bastion','scout','hunter','gunner','tank'].map(craftFinish);
 assert.equal(new Set(profiles.map(p=>p.signature)).size,profiles.length);
 assert.ok(profiles.slice(0,4).every(p=>!p.hostile));assert.ok(profiles.slice(4).every(p=>p.hostile));
 assert.ok(profiles.every(p=>p.marks>=1&&p.marks<=3));
 assert.deepEqual(craftFinish('invalid'),craftFinish('player'));
});
