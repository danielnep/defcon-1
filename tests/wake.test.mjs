import test from 'node:test';
import assert from 'node:assert/strict';
import {aftWake} from '../dist/craft.mjs';
import {Game} from '../dist/engine.mjs';
import {Renderer} from '../dist/render.mjs';
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,`${x} != ${y}`);
test('player wake starts at each actual aft port and retains older headings through a drift',()=>{
 const p={x:100,y:200,angle:Math.PI/2,turnRate:0,overloadTime:0,trail:[{x:80,y:180,angle:0,turnRate:0}]};
 const paths=[];
 const r={effects:true,wakePaths:[[],[]],trail:points=>paths.push(points)};
 Renderer.prototype.playerWake.call(r,p,'player',14);
 assert.equal(paths.length,2);
 near(paths[0][0].x,105.376);near(paths[1][0].x,94.624);near(paths[0][0].y,190.48);near(paths[1][0].y,190.48);
 near(paths[0][1].x,70.48);near(paths[1][1].x,70.48);
 near(paths[0][1].y,174.624);near(paths[1][1].y,185.376);
 for(const kind of ['player','lancer','cyclone','bastion'])assert.notDeepEqual(aftWake(p,kind,14,-1),aftWake(p,kind,14,1));
});
test('Voo Livre stays a no-enemy scene while combat still spawns opponents',()=>{
 const flight=new Game({mode:'flight'}),duel=new Game({mode:'duel'}),campaign=new Game({mode:'campaign'});
 const contacts=new Set();
 for(let i=0;i<500;i++) for(const game of [flight,duel,campaign]){game.update(.02);if(game.enemies.length)contacts.add(game.mode);}
 assert.equal(flight.enemies.length,0);assert.equal(flight.boss,null);
 assert.deepEqual(contacts,new Set(['campaign','duel']));
 for(const game of [flight,duel,campaign])assert.ok(game.player.trail.every(p=>Number.isFinite(p.angle)&&Number.isFinite(p.turnRate)));
});
test('player exhaust wake uses fewer historical samples without moving the nozzles',()=>{
 const p={x:100,y:200,angle:0,turnRate:0,overloadTime:0,trail:Array.from({length:35},(_,i)=>({x:99-i,y:200,angle:0,turnRate:0}))};
 for(const [quality,expected] of [[1,19],[.65,10]]){
  const paths=[];const r={effects:true,budget:{quality},wakePaths:[[],[]],trail:points=>paths.push(points)};
  Renderer.prototype.playerWake.call(r,p,'player',14);
  assert.equal(paths.length,2);assert.ok(paths.every(x=>x.length===expected));
  near(paths[0][0].x,90.48);near(paths[1][0].x,90.48);
  near(paths[0][0].y,194.624);near(paths[1][0].y,205.376);
 }
});
