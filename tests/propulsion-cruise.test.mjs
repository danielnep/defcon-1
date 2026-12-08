import test from 'node:test';
import assert from 'node:assert/strict';
import {PlayerWake,wakeDistanceLimit} from '../dist/player-wake.mjs';
import {PropulsionFX} from '../dist/propulsion-fx.mjs';
test('cruise wake stays short even with residual dash speed',()=>{
 const wake=new PlayerWake(),g={state:'playing',time:0,player:{x:0,y:0,vx:800,vy:0,angle:0,dashTime:0},ship:{kind:'player'}};
 for(let i=0;i<20;i++){g.time=i/60;g.player.x=i*800/60;wake.capture(g)}
 const xs=[];const c={save(){},restore(){},beginPath(){},moveTo(x){xs.push(x)},quadraticCurveTo(a,b,x){xs.push(a,x)},stroke(){}};
 wake.draw(c,g,(x,y)=>({x,y}),.4);
 assert.ok(xs.length);assert.ok(Math.max(...xs)-Math.min(...xs)<=32.01);assert.equal(wakeDistanceLimit(.4,true),56);
});
test('normal exhaust has shorter lifetime and dimmer output than boost',()=>{
 const fx=new PropulsionFX(),g={time:0,state:'playing',player:{x:0,y:0,vx:200,vy:0,angle:0,dashTime:0},enemies:[],escorts:[]};
 fx.step(g);g.time=.05;fx.step(g);assert.equal(fx.particles.length,2);const normal=fx.particles[0];
 g.player.dashTime=.2;g.time=.10;fx.step(g);const boost=fx.particles.at(-1);
 assert.ok(normal.total<boost.total&&normal.intensity<boost.intensity&&normal.r<boost.r);
});
