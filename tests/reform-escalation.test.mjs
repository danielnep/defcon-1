import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {HOSTILE_RANKS,ESCALATION_SECONDS} from '../dist/reform-escalation.mjs';
test('seis cascos têm armas, movimentos e limiares próprios',()=>{
 assert.equal(HOSTILE_RANKS.length,6);
 for(const key of ['weapon','motion','quota'])assert.equal(new Set(HOSTILE_RANKS.map(x=>x[key])).size,6);
 assert.ok(HOSTILE_RANKS.every((x,i)=>i===0||x.hp>HOSTILE_RANKS[i-1].hp));
});
test('campanha avisa uma vez após abates do nível atual e só depois envia a nave-mãe',()=>{
 const g=new Game({mode:'campaign',random:()=>.28,reform:true});g.drain();
 for(let tier=0;tier<6;tier++){
   const old=g.spawnEnemy('scout',250,-340);
   assert.equal(old.reformRank,tier);
   for(let i=1;i<HOSTILE_RANKS[tier].quota;i++){
    const enemy=g.spawnEnemy('scout',250,-340);g.killEnemy(enemy);
   }
   assert.equal(g.escalation.nextAt,null);
   g.killEnemy(old);const pending=g.drain().filter(e=>e.type==='reformAdvance');assert.equal(pending.length,1);
   assert.equal(pending[0].mother,tier===5);assert.equal(g.escalation.rank,tier);
   assert.equal(g.advanceReform(),false);assert.equal(g.boss,null);
   const late=g.spawnEnemy('scout',250,-340);g.killEnemy(late);
   assert.equal(g.drain().filter(e=>e.type==='reformAdvance').length,0);
   g.time+=ESCALATION_SECONDS+.001;assert.equal(g.advanceReform(),true);
 }
 assert.ok(g.boss?.final);
});
test('progresso fora da campanha não muda um casco que já está na tela',()=>{
 const g=new Game({mode:'endless',reform:true,random:()=>.4});const old=g.spawnEnemy('scout',250,-350);
 g.kills=60;const next=g.spawnEnemy('scout',250,-350);
 assert.equal(old.reformRank,0);assert.equal(next.reformRank,5);assert.ok(next.hp>old.hp);
 assert.equal(new Game({mode:'campaign'}).spawnEnemy('scout',20,-300).reformRank,undefined);
});

test('Duelo de reforma mantém um rival por vez e avança até o sexto',()=>{
 const g=new Game({mode:'duel',reform:true,random:()=>.28});g.time=2;g.update(.01);
 for(let rank=0;rank<6;rank++){
  const rival=g.duelRival;assert.equal(rival.reformRank,rank);assert.equal(g.enemies.filter(e=>!e.dead).length,1);
  g.killEnemy(rival);
  if(rank===5){assert.equal(g.state,'victory');break;}
  assert.equal(g.state,'playing');assert.ok(g.duelRankAt>g.time);
  g.time=g.duelRankAt;g.update(.01);
 }
});

import {attackEnemy} from '../dist/weaponry.mjs';
import {hullMesh} from '../dist/reform-fleet-art.mjs';
test('seis inimigos têm silhueta distinta e executam o ataque correspondente',()=>{
 const traces=[];
 for(let rank=0;rank<6;rank++){
  const g=new Game({mode:'endless',reform:true,random:()=>.5});g.kills=[0,6,14,24,36,50][rank];
  const e=g.spawnEnemy('scout',g.player.x+115,g.player.y);e.warning=0;e.fire=0;
  attackEnemy(g,e);
  const key=[g.hostile.length,g.hostile[0]?.kind??'-',g.bombs.length,g.beams.length].join(':');
  traces.push(key);
 }
 assert.equal(new Set(traces).size,6,traces.join(','));
 assert.equal(new Set(HOSTILE_RANKS.map((_,i)=>JSON.stringify(hullMesh(i).outline))).size,6);
});

import {battleReadout} from '../dist/battle-readout.mjs';
test('HUD da reforma mostra o nível e a cota reais, sem reaproveitar a fase da campanha clássica',()=>{
 const g=new Game({mode:'campaign',reform:true,random:()=>.41});
 assert.equal(battleReadout(g).phase,'SONDA');
 assert.equal(battleReadout(g).wave,'0 / 6');
 g.escalation.rank=1;g.escalation.kills=3;
 assert.equal(battleReadout(g).phase,'AGULHA');
 assert.equal(battleReadout(g).wave,'3 / 8');
 g.escalation.mother=true;g.boss={dead:false,hp:75,maxHp:100};
 assert.equal(battleReadout(g).phase,'NAVE-MÃE');
 assert.equal(battleReadout(g).wave,'NÊMESIS');
 assert.equal(battleReadout(g).capital,75);
});

test('a campanha não lança o chefe antigo por tempo nem deixa aliado finalizar a nave-mãe',()=>{
 const g=new Game({mode:'campaign',reform:true,random:()=>.41});
 g.time=200;g.nextBossAt=1;g.update(1/60);
 assert.equal(g.boss,null);
 const enemy=g.spawnEnemy('scout',0,-300);
 g.killEnemy(enemy);g.killEnemy(enemy);
 assert.deepEqual(g.reformKills,[1,0,0,0,0,0]);
 g.escalation.mother=true;g.spawnBoss();g.boss.warning=0;
 g.damageBoss(g.boss.hp,0,'ally');
 assert.ok(g.boss.hp>0);
 assert.equal(g.state,'playing');
 g.damageBoss(g.boss.hp);
 assert.equal(g.state,'victory');
});

test('o diretor de encontros não sobrescreve arma ou movimento dos reforços da reforma',()=>{
 for(const [i,r] of HOSTILE_RANKS.entries()){
  const g=new Game({mode:'campaign',reform:true,random:()=>.41});
  g.escalation.rank=i;g.encounters.update(g,0);
  const e=g.enemies.find(n=>!n.dead);
  assert.equal(e.reformRank,i);
  assert.equal(e.weapon,r.weapon,r.name+' arma');
  assert.equal(e.movement,r.motion,r.name+' movimento');
 }
});
