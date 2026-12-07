import test from 'node:test';
import assert from 'node:assert/strict';
import {wingAllocation,createOrbitalDock,updateDock,orderOrbitalWing} from '../dist/orbital-defense.mjs';
const fixture=(mode='campaign')=>{
 const dock=createOrbitalDock(mode,0);
 const game={mode,state:'playing',orbitalDock:dock,stageTime:17,time:17,player:{x:120,y:-250,angle:0,speed:210},enemies:[],bullets:[],emit(){}};
 updateDock(game,.016);game.time=18;updateDock(game,.016);game.time=20;
 return {game,dock};
};
test('allocation is deterministic and keeps the exact number of fighters',()=>{
 assert.deepEqual([0,50,100].map(p=>wingAllocation(2,p)),[{guard:2,strike:0},{guard:1,strike:1},{guard:0,strike:2}]);
 assert.deepEqual(wingAllocation(1,50),{guard:1,strike:0});
 assert.deepEqual(wingAllocation(2,100,true),{guard:2,strike:0});
 assert.deepEqual(wingAllocation(0,50),{guard:0,strike:0});
});
test('range reallocates existing fighters; recall physically regroups and does not heal',()=>{
 const {game,dock}=fixture();
 const original=dock.wings.slice(),hp=dock.hp,launches=dock.launches;
 assert.ok(orderOrbitalWing(game,'split',100));updateDock(game,.05);
 assert.ok(dock.wings.every(w=>w.assignment==='strike'));
 const previous=original.map(w=>[w.x,w.y]);
 const distance=()=>dock.wings.reduce((n,w)=>n+Math.hypot(w.x-(dock.x+(w.slot?74:-74)),w.y-(dock.y-54)),0);
 const before=distance();
 assert.ok(orderOrbitalWing(game,'recall'));
 for(let n=0;n<60;n++){game.time+=.02;updateDock(game,.02);}
 assert.ok(dock.wings.every(w=>w.assignment==='recall'));
 assert.ok(distance()<before);
 assert.equal(dock.hp,hp);
 assert.equal(dock.launches,launches);
 assert.equal(dock.wings[0],original[0]);
 assert.equal(dock.wings[1],original[1]);
 assert.notDeepEqual(dock.wings.map(w=>[w.x,w.y]),previous);
 assert.ok(orderOrbitalWing(game,'split',50));updateDock(game,.05);
 assert.equal(dock.wingRecall,false);
 assert.deepEqual(dock.wings.map(w=>w.assignment),['guard','strike']);
});
test('flight, duel, infinite, pause and offline bay reject squad commands',()=>{
 for(const mode of ['flight','duel','endless'])assert.equal(orderOrbitalWing(fixture(mode).game,'recall'),false);
 const {game,dock}=fixture();game.state='paused';assert.equal(orderOrbitalWing(game,'recall'),false);
 game.state='playing';dock.hp=0;assert.equal(orderOrbitalWing(game,'split',100),false);
});
