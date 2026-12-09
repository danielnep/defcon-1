import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {Renderer} from '../dist/render.mjs';
test('shield film is invisible at rest and on replenishment; it rotates only toward real impact',()=>{
 const calls=[],c=new Proxy({}, {get(t,k){return k==='createLinearGradient'?()=>({addColorStop(){}}):(...args)=>calls.push([k,...args]);},set(){return true;}});
 const p={shield:100,maxShield:110,shieldFlash:0,angle:-Math.PI/2,shieldHitAngle:0};
 Renderer.prototype.shieldFilm.call({c},p,'player');assert.equal(calls.length,0);
 p.shieldFlash=.32;p.shieldHitAngle=null;Renderer.prototype.shieldFilm.call({c},p,'player');assert.equal(calls.length,0);
 p.shieldHitAngle=0;Renderer.prototype.shieldFilm.call({c},p,'player');
 assert.deepEqual(calls.find(x=>x[0]==='rotate'),['rotate',Math.PI/2]);assert.ok(calls.some(x=>x[0]==='fill'));assert.ok(!calls.some(x=>x[0]==='stroke'||x[0]==='arc'));
});
test('shield damage stays on shield; hull damage emits warm fragments at the struck surface',()=>{
 const g=new Game({mode:'endless',random:()=>.5});g.escorts=[];g.player.invul=0;g.player.x=0;g.player.y=0;g.particles=[];g.drain();
 const hp=g.player.hp;g.hurt(12,'bullet',{x:-120,y:0});
 assert.equal(g.player.hp,hp);assert.equal(g.player.shieldHitAngle,Math.PI);assert.equal(g.particles.length,0);
 g.player.shield=0;g.player.invul=0;g.hurt(12,'bullet',{x:120,y:0});
 assert.equal(g.player.hp,hp-20);assert.equal(g.particles.length,12);
 assert.ok(g.particles.every(p=>p.x===g.player.r&&p.y===0&&p.color==='#ff956c'));
});

test('persistent hull damage follows structural HP, not shield, and disappears on repair or death',async()=>{
 const {hullDamageLevel,drawHullAvaria}=await import('../dist/craft.mjs');
 const p={hp:100,maxHp:100,shield:0};
 assert.equal(hullDamageLevel(p),0);
 p.hp=75;assert.equal(hullDamageLevel(p),.25);
 p.hp=20;assert.equal(hullDamageLevel(p),.8);
 const calls=[],c=new Proxy({}, {get(t,k){return (...args)=>calls.push([k,...args]);},set(){return true;}});
 drawHullAvaria(c,14,'player',p,'arco');
 assert.ok(calls.some(x=>x[0]==='clip'));
 assert.ok(calls.some(x=>x[0]==='stroke'));
 assert.ok(!calls.some(x=>x[0]==='arc'));
 p.hp=100;calls.length=0;drawHullAvaria(c,14,'player',p,'arco');assert.equal(calls.length,0);
 p.hp=0;drawHullAvaria(c,14,'player',p,'arco');assert.equal(calls.length,0);
});
