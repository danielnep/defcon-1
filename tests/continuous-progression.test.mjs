import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {damageRock,rockMaxHp} from '../dist/asteroid-impact.mjs';
test('setor avança sem pausa, escolha, bônus arbitrário ou duplicação',()=>{
 const g=new Game({random:()=>.99});g.player.invul=999;g.setSteer(1);g.player.vx=70;g.player.vy=-190;
 const reward=g.sector.reward,before=g.time;g.stageKills=g.sector.goal;g.update(1/60);
 assert.equal(g.state,'playing');assert.equal(g.stage,1);assert.equal(g.cores,reward);assert.equal(g.perks.fire,0);
 assert.ok(Math.hypot(g.player.vx,g.player.vy)>0);
 const events=g.drain();assert.equal(events.filter(e=>e.type==='sectorReward').length,1);assert.equal(events.some(e=>e.type==='intermission'),false);
 g.update(1/60);assert.ok(g.time>before);assert.equal(g.cores,reward);
});
test('tecnologia, minério e plasma possuem origens e efeitos distintos',()=>{
 const g=new Game({random:()=>.99});g.spawnTimer=999;g.rewards.nextSalvageAt=999;g.player.invul=999;
 const e=g.spawnEnemy('scout',200,0);e.warning=0;g.damageEnemy(e,999);
 assert.equal(g.pickups.filter(p=>p.type==='tech').length,1);assert.equal(g.progression.xp,4);assert.equal(g.cores,0);
 const tech=g.pickups.find(p=>p.type==='tech');Object.assign(tech,{x:g.player.x,y:g.player.y});g.update(1/60);
 assert.equal(g.progression.xp,5);assert.equal(g.cores,0);
 const rock={rockId:'test-ore',x:200,y:200,r:22,oreRoll:.10};g.asteroids=[rock];
 assert.equal(damageRock(g,rock,rockMaxHp(rock),{owner:'player',source:'laser'}),true);
 assert.equal(damageRock(g,rock,100,{owner:'player',source:'laser'}),false);
 const ore=g.pickups.find(p=>p.type==='ore');assert.ok(ore);Object.assign(ore,{x:g.player.x,y:g.player.y});g.asteroids=[];g.update(1/60);
 assert.equal(g.cores,1);assert.equal(g.progression.xp,5);
 g.rewards.salvage(g);assert.ok(g.pickups.some(p=>p.type==='core'));
});
test('nenhuma recompensa de setor após derrota ou em modos não campanha',()=>{
 for(const mode of ['flight','duel','endless'])assert.equal(new Game({mode}).completeSector(),false);
 const g=new Game();g.state='dead';assert.equal(g.completeSector(),false);
});
