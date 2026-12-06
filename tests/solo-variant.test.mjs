import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleSpec,bendProjectile} from '../dist/solo-variant.mjs';
import {Game} from '../dist/engine.mjs';
test('Vetor and Âncora offer opposing tradeoffs; invalid input uses Padrão',()=>{
 assert.ok(moduleSpec('vector').grip<1&&moduleSpec('vector').inherit>.27&&moduleSpec('vector').cooldown>1);
 assert.ok(moduleSpec('anchor').grip>1&&moduleSpec('anchor').pace<1);
 assert.equal(moduleSpec('invalid'),moduleSpec('standard'));
});
test('gravity folds the trajectory only inside the marked field',()=>{
 const f={x:0,y:10,r:100,force:1000},a={x:0,y:0,vx:500,vy:0},b={x:0,y:120,vx:500,vy:0};
 bendProjectile(a,f,1/60); bendProjectile(b,f,1/60);
 assert.ok(a.vy>10); assert.equal(a.vx,500); assert.equal(b.vy,0);
 assert.ok(!new Game().gravityField); assert.ok(new Game({anomaly:true}).gravityField);
});
