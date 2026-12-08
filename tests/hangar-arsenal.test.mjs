import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {applyReward} from '../dist/reward-ledger.mjs';
test('special equipment spends the crystal balance once and is equipped exclusively',()=>{
 let s=applyReward(null,{type:'wallet:init',legacy:{cores:45}}).state;
 s=applyReward(s,{type:'wallet:weapon',id:'cable'}).state;
 assert.equal(s.wallet.cores,21);assert.equal(s.arsenal,'cable');
 assert.equal(applyReward(s,{type:'wallet:weapon',id:'cable'}).changed,false);
 s=applyReward(s,{type:'wallet:weapon',id:'laser'}).state;
 assert.equal(s.wallet.cores,3);assert.equal(s.arsenal,'laser');
 assert.equal(applyReward(s,{type:'equip-weapon',id:'cable'}).state.arsenal,'cable');
});
test('manual cable cannot grab a rock behind the cockpit and throws a forward rock into a foe',()=>{
 const g=new Game({arsenal:'cable'}),p=g.player;
 Object.assign(p,{x:0,y:0,vx:0,vy:0,angle:0});
 g.asteroids=[{x:-80,y:0,r:22,rockId:'behind'}];g.enemies=[];
 assert.equal(g.cable.press(g),false);
 const r={x:120,y:0,r:22,rockId:'test-rock'};g.asteroids.push(r);
 assert.equal(g.cable.press(g),true);assert.equal(g.cable.active.phase,'hold');
 for(let i=0;i<8;i++){g.time+=.016;g.cable.step(g,.016);}
 assert.ok(r.x<120);
 const enemy={x:155,y:0,r:12,hp:130,warning:0};g.enemies.push(enemy);
 assert.equal(g.cable.press(g),true);
 for(let i=0;i<15&&g.cable.active;i++){g.time+=.016;g.cable.step(g,.016);}
 assert.equal(enemy.hp,35);assert.ok(g.asteroids.every(x=>x!==r));
 assert.equal(g.cable.press(g),false);
 assert.equal(new Game({arsenal:'laser'}).rockLaser.acquired,true);
});
test('flight configurations create a tradeoff; original has unchanged handling targets',()=>{
 const original=new Game(),fast=new Game({flightConfig:'interceptor'}),heavy=new Game({flightConfig:'bastiao'});
 assert.equal(original.flight.pace,1);
 assert.ok(fast.flight.pace>original.flight.pace&&fast.player.maxShield<original.player.maxShield);
 assert.ok(heavy.flight.pace<original.flight.pace&&heavy.player.maxShield>original.player.maxShield);
});
