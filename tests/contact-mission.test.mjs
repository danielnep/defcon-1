import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {contactStatus} from '../dist/contact-mission.mjs';
function make(){return new Game({orbitalIntro:true,random:()=>.51});}
function step(g,n){for(let i=0;i<n*60;i++){g.player.x=75;g.player.y=20;g.player.invul=1;g.update(1/60);}}
test('CONTATO não avança por abates; lança duas alas e só encerra depois da retirada',()=>{
 const g=make();
 g.stageKills=99;step(g,3);assert.equal(g.state,'playing');assert.equal(g.contactMission.sent,0);
 step(g,2);assert.equal(g.contactMission.sent,1);assert.equal(g.orbitalDock.launches,1);
 assert.ok(g.contactMission.raiders.every(e=>e.orbitalRaider));assert.match(contactStatus(g),/Intercepte/);
 for(const e of g.contactMission.raiders){e.dead=true;e.hp=0;}
 step(g,9);assert.equal(g.contactMission.sent,2);assert.equal(g.orbitalDock.launches,2);
 for(const e of g.contactMission.raiders){e.dead=true;e.hp=0;}
 step(g,.1);assert.match(contactStatus(g),/recuando/);
 assert.equal(g.state,'playing');step(g,3);assert.equal(g.state,'intermission');
 assert.equal(g.drain().filter(e=>e.type==='intermission').length,1);
 g.choosePerk('repair');assert.equal(g.stage,1);assert.equal(g.contactMission,null);
});
test('perder o cargueiro encerra a missão sem abater o jogador nem gastar reserva',()=>{
 const g=new Game({orbitalIntro:true,reserveEnabled:true,random:()=>.22});
 g.orbitalDock.hp=0;step(g,.1);assert.equal(g.missionFailure,'dock');assert.equal(g.state,'dead');
 assert.equal(g.player.reserveUsed,false);assert.ok(g.player.hp>0);
 assert.equal(g.drain().filter(e=>e.type==='contactLost').length,1);
});
test('só a abertura nova da campanha tem o objetivo especial',()=>{
 for(const options of [{mode:'flight'},{mode:'duel'},{mode:'endless'},{stage:1}]){
  assert.equal(new Game({orbitalIntro:true,...options}).contactMission,null);
 }
});
test('cargueiro começa avariado e a Central só revela o Mensageiro depois do resgate',()=>{
 const g=new Game({orbitalIntro:true,campaignObjectives:true,random:()=>.51});
 assert.ok(g.orbitalDock.hp<g.orbitalDock.maxHp);
 assert.equal(g.drain().filter(e=>e.type==='contactDistress').length,1);
 step(g,7);for(const e of g.contactMission.raiders){e.dead=true;e.hp=0;}
 step(g,7);assert.equal(g.drain().some(e=>e.type==='courierBrief'),false);
 for(const e of g.contactMission.raiders){e.dead=true;e.hp=0;}
 step(g,.1);assert.equal(g.drain().some(e=>e.type==='courierBrief'),false);
 step(g,3);assert.equal(g.drain().filter(e=>e.type==='courierBrief').length,1);
 g.choosePerk('repair');step(g,1);assert.equal(g.interceptMission.courier,null);
 step(g,2);assert.equal(g.drain().filter(e=>e.type==='interceptLaunch').length,1);
});
test('cada caça tem função visível, sem travar o Ajustador da Ala',()=>{
 const g=new Game({orbitalIntro:true,campaignObjectives:true,random:()=>.51});
 step(g,14);
 assert.deepEqual(g.orbitalDock.wings.map(w=>w.mission),['Defesa','Cobertura']);
 const h=new Game({stage:1,orbitalIntro:true,campaignObjectives:true,random:()=>.51});
 step(h,17);
 assert.ok(h.orbitalDock.wings.some(w=>w.mission==='Interceptação'));
});
test('reforços médios só partem quando a primeira ala cai; ambas as alas vêm da matriz',()=>{
 const g=make();step(g,8);
 const m=g.contactMission,h=g.hostileCarrier;
 assert.equal(m.sent,1);assert.equal(m.raiders.length,2);
 assert.ok(m.raiders.every(e=>e.type==='scout'&&e.orbitalEntry&&Math.hypot(e.orbitalEntry.x0-h.x,e.orbitalEntry.y0-h.y)<310));
 step(g,6);assert.equal(m.sent,1);
 for(const e of m.raiders){e.dead=true;e.hp=0;}
 step(g,2);assert.equal(m.sent,2);
 assert.ok(m.raiders.some(e=>e.openingTier==='medium'&&(e.type==='hunter'||e.type==='gunner')));
 assert.equal(g.drain().filter(e=>e.type==='contactSectorSecured').length,1);
});
test('alerta abre em vermelho e trepida sem forçar movimento reduzido',async()=>{
 const {openingAlarmFrame}=await import('../dist/contact-mission.mjs');
 const g=make();g.stageTime=.43;
 const a=openingAlarmFrame(g),b=openingAlarmFrame(g,true);
 assert.ok(a.opacity>.15&&Math.abs(a.dx)+Math.abs(a.dy)>.5);
 assert.ok(b.opacity>.15&&b.dx===0&&b.dy===0&&b.roll===0);
 g.stageTime=8;assert.equal(openingAlarmFrame(g),null);
 assert.equal(openingAlarmFrame(new Game({mode:'flight'})),null);
});
