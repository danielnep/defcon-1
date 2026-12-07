import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
const step=(g,t)=>{for(let i=0;i<Math.ceil(t*60);i++)g.update(1/60);};
const make=(mode,reserveEnabled=false)=>{const g=new Game({mode,reserveEnabled,random:()=>.99});g.spawnTimer=999;g.escorts=[];g.asteroids=[];g.enemies=[];return g;};
const shot=(g,damage=14)=>{const p=g.player;g.fireHostile(p.x,p.y,p.angle,1,5,'bullet',damage);g.update(1/60);};
for(const mode of ['campaign','endless','duel']){
 test(mode+' normal: real projectile, shield, invul expiration and fatal result',()=>{
  const g=make(mode),p=g.player;assert.equal(g.reserveEnabled,false);const shield=p.shield,hp=p.hp;
  shot(g);assert.equal(p.shield,shield);
  step(g,2.1);assert.equal(p.invul,0);shot(g);assert.ok(p.shield<shield);assert.equal(p.hp,hp);
  const reduced=p.shield;shot(g);assert.equal(p.shield,reduced);
  step(g,.22);assert.equal(p.invul,0);p.shield=0;p.hp=30;shot(g);assert.ok(p.hp<30&&p.hp>0);
  step(g,.75);assert.equal(p.invul,0);shot(g);assert.equal(p.hp,0);assert.equal(g.state,'dead');assert.equal(p.reserveUsed,false);assert.ok(g.drain().some(e=>e.type==='dead'));
 });
 test(mode+' assist: one rescue then death by real projectile',()=>{
  const g=make(mode,true),p=g.player;step(g,2.1);p.shield=0;p.hp=1;shot(g);
  assert.equal(g.state,'playing');assert.equal(p.hp,8);assert.equal(p.reserveUsed,true);assert.equal(g.drain().filter(e=>e.type==='reserve').length,1);
  g.pickups=[];step(g,2.1);assert.equal(p.invul,0);p.shield=0;shot(g);assert.equal(p.hp,0);assert.equal(g.state,'dead');assert.equal(g.drain().filter(e=>e.type==='reserve').length,0);
 });
}
test('free flight remains exploration',()=>{const g=make('flight');step(g,10);assert.equal(g.enemies.length,0);assert.equal(g.hostile.length,0);assert.equal(g.state,'playing');});
