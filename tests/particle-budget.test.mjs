import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
test('cosmetic bursts preserve randomness, source momentum and shockwave timing',()=>{
 let draws=0;const g=new Game({random:()=>{draws++;return .5;}});
 g.particles=[];g.rings=[];draws=0;
 g.explode(10,20,20,'#fff',{vx:200,vy:0});
 assert.equal(draws,80);assert.equal(g.particles.length,10);
 assert.ok(g.particles.every(p=>p.life<=.60&&Math.hypot(p.vx-200,p.vy)<=160));
 assert.equal(g.rings.length,0);
 g.explode(0,0,90,'#fff');
 assert.equal(g.particles.length,34);assert.equal(g.rings[0].max,150);
 assert.equal(g.rings[0].life,.38);
});
test('simultaneous explosions have a bounded cosmetic population',()=>{
 const g=new Game();g.particles=[];
 for(let i=0;i<100;i++)g.explode(0,0,34,'#fff',{vx:0,vy:0});
 assert.equal(g.particles.length,128);
});
