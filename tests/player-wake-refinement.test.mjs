import test from 'node:test';
import assert from 'node:assert/strict';
import {PlayerWake} from '../dist/player-wake.mjs';
import {aftWake} from '../dist/craft.mjs';
const makePlot=()=>{
 const paths=[];
 return {paths,save(){},restore(){},beginPath(){this.path=[];},moveTo(x,y){this.path.push({op:'M',x,y});},lineTo(x,y){this.path.push({op:'L',x,y});},quadraticCurveTo(a,b,x,y){this.path.push({op:'Q',x,y});},stroke(){paths.push({parts:this.path.slice(),alpha:this.globalAlpha,width:this.lineWidth});}};
};
const makeWake=()=>{
 const wake=new PlayerWake(),game={state:'playing',time:0,player:{x:0,y:0,vx:320,vy:40,angle:0},ship:{kind:'player'}};
 for(let i=0;i<18;i++){game.time=i/60;game.player.x=i*5;game.player.y=i*i*.09;game.player.angle=i*.023;wake.capture(game);}
 return {wake,game};
};
test('refined wake attaches to both motors, curves continuously and never uses a harsh solid core',()=>{
 const {wake,game}=makeWake(),c=makePlot();wake.draw(c,game,(x,y)=>({x,y}),.4);
 assert.ok(c.paths.length>0&&c.paths.length<=24);
 assert.ok(c.paths.every(s=>s.parts.filter(p=>p.op==='M').length===1));
 assert.ok(c.paths.some(s=>s.parts.some(p=>p.op==='Q')));
 assert.ok(Math.max(...c.paths.map(s=>s.alpha))<=.68);
 for(const side of [-1,1]){
  const nozzle=aftWake(game.player,'player',14,side);
  assert.ok(c.paths.some(s=>s.parts.some(p=>Math.hypot(p.x-nozzle.x,p.y-nozzle.y)<.001)));
 }
});
test('wake fades on release, never connects separate burns, and respects off',()=>{
 const {wake,game}=makeWake(),c=makePlot();game.time+=1/60;game.braking=true;wake.capture(game);
 wake.draw(c,game,(x,y)=>({x,y}),0);assert.equal(c.paths.length,0);
 game.time+=1/60;game.braking=false;game.player.x+=300;wake.capture(game);
 wake.draw(c,game,(x,y)=>({x,y}),.4);
 assert.ok(c.paths.every(s=>Math.max(...s.parts.map(p=>p.x))-Math.min(...s.parts.map(p=>p.x))<100));
});

test('nearby brake and restart remain separate without relying on teleport detection',()=>{
 const wake=new PlayerWake(),plot=makePlot();
 const game={state:'playing',time:0,ship:{kind:'player'},player:{x:0,y:0,vx:240,vy:0,angle:0,turnRate:0}};
 for(let i=0;i<=9;i++){
  game.time=i/60;game.player.x=i*4;game.braking=i===4||i===5;
  wake.capture(game);
 }
 const lanes=wake.trail.lanes;
 assert.deepEqual(lanes.map(l=>[...new Set(l.map(p=>p.generation))]),[[2,1],[2,1]]);
 wake.draw(plot,game,(x,y)=>({x,y}),.4);
 const oldEnd=lanes[0].filter(p=>p.generation===1)[0].x;
 const newStart=lanes[0].filter(p=>p.generation===2).at(-1).x;
 assert.ok(newStart-oldEnd<100);
 assert.ok(plot.paths.every(({parts})=>parts.every(p=>p.x<=oldEnd)||parts.every(p=>p.x>=newStart)));
 for(const side of [-1,1]){
  const nozzle=aftWake(game.player,'player',14,side);
  assert.ok(plot.paths.some(({parts:[first]})=>Math.hypot(first.x-nozzle.x,first.y-nozzle.y)<.001));
 }
});
