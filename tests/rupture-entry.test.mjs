import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {RUPTURE_ALERT_GAP,tunnelRings} from '../dist/rupture-entry.mjs';
test('chegada avisa antes do combate, uma vez por formação',()=>{
 for(const mode of ['campaign','endless','duel','flight']){
  const g=new Game({mode,random:()=>.4});g.drain();
  const e=g.spawnEnemy('scout',200,-300);g.spawnEnemy('scout',220,-300);
  assert.ok(e.warning>0);assert.equal(g.drain().filter(e=>e.type==='ruptureEntry').length,1);
  g.time=RUPTURE_ALERT_GAP+.01;g.spawnEnemy('scout',280,-300);
  assert.equal(g.drain().filter(e=>e.type==='ruptureEntry').length,1);
 }
});
test('projeção diferencia profundidades; efeitos reduzidos mantêm contorno',()=>{
 const rings=tunnelRings(.54,35,.41,true);assert.equal(rings.length,3);assert.equal(tunnelRings(.54,35,.41,false).length,1);
 const span=ring=>Math.max(...ring.points.map(p=>p.x))-Math.min(...ring.points.map(p=>p.x));
 assert.ok(span(rings[0])<span(rings[2]));
 for(const r of rings){assert.ok(r.alpha>0&&r.alpha<=1);assert.ok(r.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));}
});
