import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {battleReadout} from '../dist/battle-readout.mjs';
import {grantSuperReward} from '../dist/super-reward.mjs';
const make=(stage=0)=>new Game({stage,orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:()=>.51});
test('HUD counts only actual living wings and enemies, never fabricated waves',()=>{
 const g=make(),r=battleReadout(g);
 assert.equal(r.phase,'RESGATE');assert.equal(r.wave,'0 / 1');assert.equal(r.hostiles,0);
 g.enemies=[{hp:9,dead:false},{hp:9,dead:true},{hp:0,dead:false}];
 assert.equal(battleReadout(g).hostiles,1);
 g.orbitalDock.wings=[{hp:40,dead:false},{hp:0,dead:true},{hp:50,dead:false}];
 g.orbitalDock.wingAttack=50;
 const a=battleReadout(g);assert.equal(a.guard+a.strike,2);
 assert.equal(battleReadout(new Game({mode:'flight'})),null);
});
test('HUD tracks battle escalation, capital hull, prizes and actual countdown',()=>{
 const g=make(1);g.interceptMission.command={phase:'heavy',waves:4};
 let r=battleReadout(g);assert.equal(r.phase,'ONDAS HOSTIS');assert.equal(r.wave,'4 / 5');
 g.interceptMission.command.phase='capital';
 r=battleReadout(g);assert.equal(r.phase,'ASSALTO FINAL');
 grantSuperReward(g,'manta');r=battleReadout(g);assert.equal(r.reward.name,'CAMPO RESTAURADOR');
 assert.equal(r.reward.remaining,50);
 g.superReward.remaining=23.2;assert.equal(battleReadout(g).reward.remaining,24);
});

test('final mother ship integrity remains in the mobile tactical readout',()=>{
 const g=new Game({stage:4,campaignObjectives:true,extendedCampaign:true,random:()=>.51});
 g.campaignScreen.ready=true;g.spawnBoss();
 g.boss.hp=g.boss.maxHp*.34;
 const r=battleReadout(g);
 assert.equal(r.phase,'NAVE-MÃE');assert.equal(r.wave,'NÊMESIS');
 assert.equal(r.capital,34);
});
