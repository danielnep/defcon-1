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
