import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
const game=(options={})=>new Game({stage:2,campaignObjectives:true,random:()=>.52,...options});
function step(g,s){for(let i=0;i<Math.ceil(s*60)&&g.state==='playing';i++){g.player.invul=1;g.update(1/60);}}
function visit(g,m){Object.assign(g.player,{x:m.x,y:m.y,vx:0,vy:0});step(g,1/60);}
test('Cerco libera a rota só ao atravessar os dois sinais em ordem',()=>{
 const g=game();g.stageKills=100;step(g,.9);
 const {gates}=g.siegeMission;assert.equal(g.siegeMission.crossed,0);
 visit(g,gates[1]);assert.equal(g.siegeMission.crossed,0);
 visit(g,gates[0]);assert.equal(g.siegeMission.crossed,1);assert.equal(g.state,'playing');
 visit(g,gates[0]);assert.equal(g.siegeMission.crossed,1);
 visit(g,gates[1]);assert.equal(g.siegeMission.crossed,2);
 step(g,2);assert.equal(g.state,'intermission');assert.equal(g.cores,24);
 assert.ok(g.choosePerk('repair'));assert.equal(g.stage,3);assert.equal(g.siegeMission,null);
});
test('cada sinal tem uma patrulha distinta sem acumular spawns em pausa',()=>{
 const g=game();step(g,1.2);assert.equal(g.enemies.filter(e=>e.siegePatrol===1).length,3);
 g.state='paused';g.update(12);assert.equal(g.siegeMission.crossed,0);
 g.state='playing';visit(g,g.siegeMission.gates[0]);step(g,.15);
 assert.equal(g.enemies.filter(e=>e.siegePatrol===2).length,4);
});
test('Cerco só entra na campanha e não perde os sinais ao reabrir checkpoint',()=>{
 const g=game({stage:1});g.state='intermission';
 assert.ok(g.choosePerk('repair'));step(g,1);assert.equal(g.siegeMission.gates.length,2);
 assert.ok(game().siegeMission);
 assert.equal(game({mode:'endless'}).siegeMission,null);
 assert.equal(game({campaignObjectives:false}).siegeMission,null);
});
