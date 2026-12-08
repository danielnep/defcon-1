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
test('só atracar ao cargueiro móvel encerra a Interceptação como derrota',()=>{
 const g=make();step(g,3);const m=g.interceptMission,h=m.destination;
 assert.ok(h&&h===g.hostileCarrier);assert.ok(Math.hypot(h.x-g.orbitalDock.x,h.y-g.orbitalDock.y)>1150);
 const x=h.x,y=h.y;m.sentAt=g.stageTime-60;step(g,.25);
 assert.equal(g.state,'playing');assert.ok(Math.hypot(x-h.x,y-h.y)>1);
 Object.assign(m.courier,{x:h.x,y:h.y,warning:0});step(g,.1);
 assert.equal(g.missionFailure,'transmission');assert.equal(g.state,'dead');assert.ok(g.player.hp>0);
});
test('a rota aproxima do cargueiro e termina quando o mensageiro chega, sem teleporte',()=>{
 const g=make();step(g,3.7);const m=g.interceptMission;const initial=Math.hypot(m.courier.x-m.destination.x,m.courier.y-m.destination.y);
 step(g,2);assert.ok(Math.hypot(m.courier.x-m.destination.x,m.courier.y-m.destination.y)<initial-130);
 step(g,45);assert.equal(g.missionFailure,'transmission');assert.ok(g.player.hp>0);
});
test('a missão entra ao avançar a Campanha e ao reabrir checkpoint do setor',()=>{
 const g=new Game({campaignObjectives:true,orbitalIntro:true});g.state='intermission';
 g.choosePerk('repair');assert.ok(g.interceptMission);assert.ok(make().interceptMission);
 assert.equal(new Game({mode:'duel',stage:1,campaignObjectives:true}).interceptMission,null);
});
test('Mensageiro dispara em fuga e as duas escoltas entram por lados opostos',()=>{
 const g=make();step(g,3.8);const m=g.interceptMission,c=m.courier;
 const es=m.escorts;assert.deepEqual(es.map(e=>e.courierEscort),[-1,1]);
 assert.ok(es.every(e=>!e.dockRaider));
 Object.assign(g.player,{x:c.x-240,y:c.y,angle:0});c.counterFire=.3;
 step(g,.38);assert.ok(g.hostile.some(b=>b.courierShot));
 assert.ok(Math.hypot(c.vx,c.vy)>80);
});
