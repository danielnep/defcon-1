import test from 'node:test';
import assert from 'node:assert/strict';
import {PropulsionFX} from '../dist/propulsion-fx.mjs';
import {aftWake} from '../dist/craft.mjs';
import {Game} from '../dist/engine.mjs';
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6);
test('both emitted jets are born inside their nozzles and drift independently',()=>{
 const fx=new PropulsionFX(),p={x:100,y:200,vx:150,vy:0,angle:0,turnRate:0};
 fx.emit(p,'player',14,1,'player');
 assert.equal(fx.particles.length,2);
 for(const [i,side] of [-1,1].entries()){
  const a=aftWake(p,'player',14,side),f=fx.particles[i];
  near(f.x,a.x+14*.045);near(f.y,a.y);assert.ok(f.vx<p.vx);
 }
 const first=fx.particles[0],x=first.x,y=first.y;
 const g={player:p,time:0,state:'playing',enemies:[],escorts:[],braking:true};
 fx.run=g;fx.lastTime=0;p.angle=Math.PI/2;p.x=300;g.time=.05;fx.step(g);
 near(first.x,x+first.vx*.05);near(first.y,y+first.vy*.05);
 assert.equal(fx.particles.length,2);
});
test('exhaust remains bounded and never changes the game simulation or random stream',()=>{
 const g=new Game({mode:'flight'}),fx=new PropulsionFX();
 fx.step(g);
 for(let i=0;i<300;i++){g.update(1/60);const original=[g.player.x,g.player.y,g.player.vx,g.player.vy,g.particles.length];fx.step(g);assert.deepEqual([g.player.x,g.player.y,g.player.vx,g.player.vy,g.particles.length],original);}
 assert.ok(fx.particles.length>0&&fx.particles.length<=192);
 const before=fx.particles.length;g.state='paused';fx.step(g);assert.equal(fx.particles.length,before);
});
test('destruction retains original particle population and cosmetic flash is identified separately',()=>{
 const g=new Game();g.particles=[];g.rings=[];
 g.explode(0,0,20,'#fff',{vx:40,vy:5});
 assert.equal(g.particles.length,20);
 g.explode(0,0,90,'#fff');
 assert.equal(g.particles.length,110);assert.equal(g.rings[0].kind,'destruction');
});
