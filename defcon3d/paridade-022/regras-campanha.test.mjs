import assert from 'node:assert/strict';
import {Game} from './engine.mjs';
import {DEFENSE_WAVES,createEscalation,countRankKill,advanceRank} from './reform-escalation.mjs';
const e=createEscalation();
for(let i=0;i<DEFENSE_WAVES.length;i++){
 const w=DEFENSE_WAVES[i];assert.equal(e.rank,w.rank);
 for(let j=1;j<w.quota;j++)assert.equal(countRankKill(e,w.rank,1),null);
 const a=countRankKill(e,w.rank,1);assert.equal(a.mother,i===DEFENSE_WAVES.length-1);
 assert.equal(advanceRank(e,5.19),false);assert.equal(advanceRank(e,5.3),true);
}
assert.equal(e.mother,true);
const g=new Game({reform:true,mode:'campaign'});
assert(g.escalation);
g.escalation=e;g.spawnBoss();g.boss.warning=0;
const hp=g.boss.hp;assert(g.boss.guard>0);g.damageBoss(g.boss.guard+10);assert.equal(g.boss.guard,0);assert.equal(g.boss.hp,hp);
g.damageBoss(10);assert.equal(g.boss.hp,hp-10);
const orbit=new Game({reform:true,mode:'campaign'});orbit.orbitalDock={x:50,y:130,hp:10};orbit.player.x=6000;orbit.player.y=5000;const spawn=orbit.hostileEntry(0,.5);assert.equal(spawn.arrival,'orbit');assert.equal(Math.round(Math.hypot(spawn.x-50,spawn.y-130)),505);
const b=new Game({reform:true,mode:'campaign'});
b.escalation.wave=7;b.escalation.rank=5;b.escalation.nextAt=0;b.orbitalDock={hp:0};assert.equal(b.advanceReform(),false);assert.equal(b.boss,null);
const f=new Game({reform:true,mode:'flight'});f.flightAwaiting=null;
assert(f.dash());assert.equal(f.player.boostCharge,66);
f.player.boostCharge=3;f.player.dashCd=0;assert.equal(f.dash(),false);
f.pickups.push({x:f.player.x,y:f.player.y,r:8,life:10,type:'boost',value:48});f.stepPickups(1/60);
assert.equal(f.player.boostCharge,51);assert(f.dash());console.log('PASS ondas, aviso, perda da base, escudo e impulso');

