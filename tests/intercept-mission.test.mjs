import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {interceptStatus} from '../dist/intercept-mission.mjs';
const make=()=>new Game({stage:1,campaignObjectives:true,random:()=>.52});
function step(g,secs){for(let i=0;i<Math.ceil(secs*60)&&g.state==='playing';i++){g.player.invul=1;g.update(1/60);}}
test('apenas o mensageiro encerra Interceptação; abates comuns continuam sendo pontos',()=>{
 const g=make();g.stageKills=90;step(g,3.8);assert.equal(g.state,'playing');assert.match(interceptStatus(g),/mensageiro/);
 const c=g.interceptMission.courier;assert.ok(c?.interceptCourier);const x=c.x,y=c.y;step(g,.2);assert.ok(Math.hypot(c.x-x,c.y-y)>5);
 g.damageEnemy(c,999);step(g,.5);assert.equal(g.state,'playing');assert.match(interceptStatus(g),/bloqueado/);
 step(g,2);assert.equal(g.state,'intermission');assert.ok(g.choosePerk('repair'));assert.equal(g.stage,2);assert.equal(g.interceptMission,null);
});
test('se o mensageiro escapar, a fase termina sem destruir a nave',()=>{
 const g=make();step(g,3);g.interceptMission.sentAt=g.stageTime-28;step(g,.1);
 assert.equal(g.missionFailure,'transmission');assert.equal(g.state,'dead');assert.ok(g.player.hp>0);
});
test('a missão entra ao avançar a Campanha e ao reabrir checkpoint do setor',()=>{
 const g=new Game({campaignObjectives:true,orbitalIntro:true});g.state='intermission';
 g.choosePerk('repair');assert.ok(g.interceptMission);assert.ok(make().interceptMission);
 assert.equal(new Game({mode:'duel',stage:1,campaignObjectives:true}).interceptMission,null);
});
