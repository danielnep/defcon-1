import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {hitHostileCarrier} from '../dist/hostile-carrier.mjs';
const make=()=>new Game({stage:3,campaignObjectives:true,random:()=>.48});
function step(g,seconds){for(let i=0;i<seconds*60&&g.state==='playing';i++){g.player.invul=1;g.update(1/60);}}
test('Ruptura só libera o Núcleo com a queda do Vespeiro; abates comuns não bastam',()=>{
 const g=make();g.stageKills=90;step(g,2.4);
 assert.equal(g.state,'playing');assert.ok(g.ruptureMission);
 const hive=g.hostileCarrier;assert.ok(hive?.hp>1500);assert.equal(g.boss,null);
 hitHostileCarrier(g,10000);step(g,.7);assert.equal(g.state,'playing');
 g.pause();const before=g.time;g.update(.04);assert.equal(g.time,before);g.resume();
 const initialCores=g.cores;g.drain();step(g,2.2);assert.equal(g.state,'playing');const events=g.drain();assert.equal(events.filter(e=>e.type==='sectorReward').length,1);assert.equal(events.find(e=>e.type==='sectorReward').reward,30);assert.equal(g.cores,initialCores+30+events.filter(e=>e.type==='pickup'&&['core','ore'].includes(e.pickupType)).reduce((sum,e)=>sum+e.value,0));
 assert.equal(g.stage,4);assert.ok(g.boss?.final);assert.ok(g.coreMission);assert.equal(g.ruptureMission,null);
});
test('atacar o Vespeiro aciona a primeira ala e abre a baia',()=>{
 const g=make();step(g,2.4);const hive=g.hostileCarrier;assert.ok(hive);
 const hp=hive.hp;hitHostileCarrier(g,100);
 assert.ok(hive.hp<hp&&hive.hp>0);assert.ok(g.drain().some(e=>e.type==='hiveAlarm'));
 for(let i=0;i<55;i++){Object.assign(g.player,{x:hive.x,y:hive.y+450,invul:1});g.update(1/60);}
 assert.ok(hive.bayUntil>g.time);assert.ok(g.enemies.some(e=>e.hiveWing));
 assert.ok(g.drain().some(e=>e.type==='ruptureBay'));
});
test('Ruptura entra por checkpoint e ao sair de Cerco, sem alterar outros modos',()=>{
 assert.ok(make().ruptureMission);
 const g=new Game({stage:2,campaignObjectives:true});g.state='intermission';
 assert.ok(g.choosePerk('repair'));assert.ok(g.ruptureMission);
 for(const mode of ['endless','duel','flight'])assert.equal(new Game({mode,stage:3,campaignObjectives:true}).ruptureMission,null);
});
