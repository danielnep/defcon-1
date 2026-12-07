import test from 'node:test';
import assert from 'node:assert/strict';
import {DELTA_CLASSES,deltaOutline,aftNozzle} from '../dist/craft.mjs';
test('all eleven small craft have a distinct swept triangular silhouette and aft ports',()=>{
 const names=Object.keys(DELTA_CLASSES);assert.equal(names.length,11);
 assert.equal(new Set(names.map(k=>JSON.stringify(deltaOutline(k)))).size,names.length);
 for(const kind of names)for(const variant of ['arco','delta']){
  const shape=deltaOutline(kind,variant),nose=shape[0];
  assert.ok(nose[0]>.9&&nose[1]===0);
  assert.ok(shape.some(([x,y])=>x<-.6&&y>.5));
  assert.ok(shape.some(([x,y])=>x<-.6&&y<-.5));
  assert.ok(aftNozzle(kind,1,1)[0]<0);
 }
});
