import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {finishTransmission} from '../dist/core-mission.mjs';
test('final campaign transmission cannot claim victory before the player destroys the mother ship',()=>{
 const g=new Game({stage:4,orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:()=>.51});
 assert.equal(g.coreMission.phase,'battle');
 g.coreMission.phase='transmitting';
 assert.equal(finishTransmission(g),false);
 assert.equal(g.state,'playing');
 g.coreMission.phase='battle';g.campaignScreen.ready=true;g.spawnBoss();g.boss.warning=0;
 assert.match(g.boss.name,/NAVE-MÃE/);
 assert.ok(g.boss.r>=50);
 const original=g.boss.hp;
 g.damageBoss(original*5,0,'ally');
 assert.ok(g.boss.hp>0&&g.boss.hp<original);
 assert.equal(g.finalMotherShipDestroyed,false);
 // Allies cannot "heal" the target back to their 12% finishing threshold.
 g.damageBoss(original*.07,0,'pilot');const low=g.boss.hp;
 g.damageBoss(10,0,'ally');assert.equal(g.boss.hp,low);
 g.damageBoss(original,0,'pilot');
 assert.equal(g.finalMotherShipDestroyed,true);
 assert.equal(g.coreMission.phase,'escape');
 assert.equal(g.boss,null);
 g.player.x+=900;
 g.player.pulseCd=0;
 assert.equal(g.pulse(),true);
 g.update(1/60);
 assert.equal(g.state,'victory');
});
test('legacy boss damage and ending remain unchanged',()=>{
 const g=new Game({stage:4,campaignObjectives:true,random:()=>.51});
 g.boss.warning=0;g.damageBoss(g.boss.hp);
 assert.equal(g.coreMission.phase,'escape');
});
