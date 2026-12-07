import test from 'node:test';
import assert from 'node:assert/strict';
import {endlessWave,ENEMY_CLASSES} from '../dist/endless-composer.mjs';
import {Game} from '../dist/engine.mjs';
test('endless grammar varies formations deterministically without unbounded enemy complexity',()=>{
 const patterns=new Set();
 for(let wave=0;wave<10000;wave++){
  const options={stage:3,wave,count:5,skill:.3};
  const a=endlessWave(options);assert.deepEqual(a,endlessWave(options));assert.equal(a.length,5);
  assert.ok(a.every(x=>ENEMY_CLASSES[x]));assert.ok(a.filter(x=>ENEMY_CLASSES[x].cost>=3).length<=1);
  patterns.add(a.join(','));
 }
 assert.ok(patterns.size>=6);
});
test('early and pressured waves limit enemy cost; Voo Livre remains peaceful',()=>{
 for(let stage=0;stage<=3;stage++)for(let wave=0;wave<100;wave++){
  assert.ok(endlessWave({stage,wave,count:3,pressure:.9}).every(k=>ENEMY_CLASSES[k].cost<=Math.max(1,stage)));
 }
 const g=new Game({mode:'flight'});for(let i=0;i<1200;i++)g.update(1/60);
 assert.equal(g.enemies.length,0);
});
