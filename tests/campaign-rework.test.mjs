import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {RockFragments,rockFragmentOpacity} from '../dist/rock-fragments.mjs';
import {updateContactSorties} from '../dist/contact-mission.mjs';
import {stepSiege,siegeGate} from '../dist/siege-mission.mjs';
const make=stage=>new Game({stage,campaignObjectives:true,orbitalIntro:true,extendedCampaign:true,random:()=>.51});
test('pedras quebram em pedaços opacos que só desvanecem depois de espalhar',()=>{
 const f=new RockFragments(); f.accept({type:'rock:break',rockId:8,x:0,y:0,r:39});
 const chip=f.items[0]; assert.equal(rockFragmentOpacity(chip),1);
 f.step(.21);assert.equal(rockFragmentOpacity(chip),1);assert.ok(Math.hypot(chip.x,chip.y)>24);
 f.step(chip.total-chip.age-.045);assert.ok(rockFragmentOpacity(chip)<.35);
 f.step(.06);assert.ok(!f.items.includes(chip));
});
test('Contato ganha mais uma ala real e Cerco tem três bloqueios com combate obrigatório',()=>{
 let g=make(0);for(const t of [5,9,11,16,19]){g.time=g.stageTime=t;updateContactSorties(g);for(const e of g.contactMission.raiders)e.dead=true;}
 assert.equal(g.contactMission.sent,1); assert.ok(g.contactMission.raiders.length>=3);
 g=make(2);g.stageTime=1;assert.equal(g.siegeMission.gates.length,3);
 stepSiege(g);let gate=g.siegeMission.gates[0];Object.assign(g.player,{x:gate.x,y:gate.y});
 assert.equal(siegeGate(g),null);stepSiege(g);assert.equal(g.siegeMission.crossed,0);
 for(const e of g.enemies)e.dead=true;
 assert.equal(siegeGate(g),gate);stepSiege(g);assert.equal(g.siegeMission.crossed,1);
});
test('Mensageiro parte sem guarda intermediária; Ruptura e Núcleo têm escolta própria',()=>{
 const opening=make(1);assert.equal(opening.campaignScreen,null);
 for(const stage of [3,4]){
  const g=make(stage);g.update(1/30);assert.ok(g.campaignScreen&&!g.campaignScreen.ready);
  assert.equal(g.boss,null);assert.equal(g.interceptMission?.courier??null,null);
  for(let i=0;i<125;i++)g.update(1/60);
  assert.ok(g.enemies.filter(e=>e.screenGuard).length>=3);
  for(const e of g.enemies)e.dead=true;
  g.update(1/60);assert.ok(g.campaignScreen.ready);
  if(stage===4)assert.ok(g.boss);
 }
 assert.equal(new Game({mode:'endless',extendedCampaign:true}).campaignScreen,null);
});
test('pérola de recarga realmente reduz o intervalo do Pulso e equipamentos',()=>{
 const g=make(3);Object.assign(g.player,{pulseCd:23});g.cable.ready=90;g.rockLaser.player.ready=90;
 g.rewards.drop(g,g.player.x,g.player.y,'coolant',1);g.update(1/60);
 assert.ok(g.player.pulseCd>=14&&g.player.pulseCd<16);
 assert.equal(g.cable.ready,g.time);assert.equal(g.rockLaser.player.ready,g.time);
 assert.equal(g.drain().filter(e=>e.type==='pickup'&&e.pickupType==='coolant').length,1);
});
test('Cerco só conclui depois do terceiro bloqueio e entrega três recompensas distintas',()=>{
 const g=make(2);g.stageTime=1;
 for(const [i,gate] of g.siegeMission.gates.entries()){
  stepSiege(g);assert.equal(g.siegeMission.guards.length,3+i);
  for(const e of g.siegeMission.guards)e.dead=true;
  Object.assign(g.player,{x:gate.x,y:gate.y});assert.equal(stepSiege(g),false);
 }
 assert.deepEqual(g.pickups.map(e=>e.type),['guard','capacitor','core']);
 assert.equal(stepSiege(g),false);g.time+=1.5;assert.equal(stepSiege(g),true);
});
