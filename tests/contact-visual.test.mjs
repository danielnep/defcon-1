import test from 'node:test';
import assert from 'node:assert/strict';
import {ContactBursts,projectileContact,contactStyles} from '../dist/impact-visual.mjs';
import {Game} from '../dist/engine.mjs';
test('fast hits register on the surface rather than the center or end of the ray',()=>{
 assert.deepEqual(projectileContact({x:10,y:3,r:4},{px:0,py:3,x:24,y:3,r:1}),{x:6,y:3,nx:-1,ny:0});
 const hit=projectileContact({x:10,y:3,r:4},{px:0,py:5,x:24,y:5,r:1});
 assert.ok(hit.x<10&&hit.y>3);
 assert.ok(Math.abs(Math.hypot(hit.x-10,hit.y-3)-4)<1e-9);
});
test('confirmed hit distinguishes shield, hull and invulnerable contact without changing damage',()=>{
 const g=new Game();const p=g.player;g.drain();
 p.invul=0;const oldShield=p.shield;g.hurt(6,'laser',{x:p.x-30,y:p.y});
 assert.equal(g.drain().filter(e=>e.type==='visualContact')[0].material,'shield');
 assert.equal(oldShield-p.shield,6);
 p.shield=0;p.invul=9;g.hurt(6,'laser');assert.equal(g.drain().some(e=>e.type==='visualContact'),false);
 p.invul=0;g.hurt(6,'laser');assert.equal(g.drain().filter(e=>e.type==='visualContact')[0].material,'hull');
});
test('spectacle budget is bounded by burst count and can stay readable with motion reduced',()=>{
 const game={time:10},fx=new ContactBursts();
 for(let i=0;i<130;i++)fx.accept(game,{x:i,y:15,nx:1,ny:0,material:'mineral'});
 assert.equal(fx.items.length,22);
 assert.equal(fx.items[0].rays.length,contactStyles.mineral.count);
 let lines=0;
 const ctx={save(){},restore(){},translate(){},rotate(){},beginPath(){},moveTo(){},lineTo(){lines++},ellipse(){},stroke(){},arc(){},fill(){}};
 const renderer={c:ctx,visible:()=>true,pos:(x,y)=>({x,y}),budget:{quality:1}};
 fx.draw(renderer,game,true);assert.ok(lines>0 && lines<22*contactStyles.mineral.count);
 game.time++;fx.draw(renderer,game,false);assert.equal(fx.items.length,0);
});
