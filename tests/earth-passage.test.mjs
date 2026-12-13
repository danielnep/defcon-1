import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {earthPassageGate,crossedThroat,advancePassageRaider,enterEarthPassage,advanceEarthTransit,selectPassageRaid,passageDepth} from '../dist/earth-passage.mjs';
import {readReformCampaign,storeReformCampaign,restoreReformCampaign} from '../dist/reform-save.mjs';
const game=()=>new Game({reform:true,mode:'campaign'});
function diver(g,gate){
 const e=g.spawnEnemy('scout',gate.x+2,gate.y);e.warning=0;e.earthDive=true;
 assert(enterEarthPassage(g,e,gate,gate.x-80,gate.y));
 return e;
}
test('a passagem detecta cruzamento rápido sem capturar trajeto fora dela',()=>{
 const p={x:0,y:0,r:23};assert(crossedThroat(p,-100,4,100,4));assert(!crossedThroat(p,-100,25,100,25));
});
test('redemoinho não mata; jogador ou ala ainda podem interceptar antes da Terra',()=>{
 const g=game(),gate=earthPassageGate(g),e=diver(g,gate);
 assert(!e.dead);assert.equal(g.kills,0);assert.equal(g.earthPassage.breaches,0);
 g.time+=2;advanceEarthTransit(g,e);assert(!e.dead);
 g.damageEnemy(e,e.hp);assert(e.dead);assert.equal(g.earthPassage.intercepted,1);
 g.time+=4;assert(!advanceEarthTransit(g,e));assert.equal(g.earthPassage.breaches,0);
 assert.equal(earthPassageGate(new Game({mode:'campaign'})),null);
});
test('três ataques sem interceptação encerram a missão mesmo com casco vivo, sem dar abates',()=>{
 const g=game(),gate=earthPassageGate(g);g.score=47;
 for(let i=1;i<=3;i++){const e=diver(g,gate);g.time+=4;advanceEarthTransit(g,e);assert(e.dead);assert(!advanceEarthTransit(g,e));assert.equal(g.earthPassage.breaches,i);}
 assert.equal(g.state,'dead');assert.equal(g.missionFailure,'earth');assert.equal(g.player.hp,g.player.maxHp);assert.equal(g.kills,0);assert.equal(g.score,47);
});
test('aproximação permite descida paralela e preserva proteção no save da reforma',()=>{
 const g=game(),gate=earthPassageGate(g),a=g.spawnEnemy('scout',gate.x-180,gate.y+40),b=g.spawnEnemy('scout',gate.x-235,gate.y+40);
 a.warning=b.warning=0;g.time=18;assert.equal(selectPassageRaid(g,gate),a);assert(!b.earthDive);
 advancePassageRaider(a,gate,1/60);assert(!a.dead);
 assert(passageDepth(gate,gate)>passageDepth({x:gate.x+60,y:gate.y},gate));
 g.earthPassage.breaches=2;
 let raw;const storage={setItem:(_,v)=>raw=v,getItem:()=>raw};
 assert(storeReformCampaign(storage,g));const next=game();assert(restoreReformCampaign(next,readReformCampaign(storage)));
 assert.equal(next.earthPassage.breaches,2);
});

test('invasor já em descida não some por estar fora do campo de visão do piloto',()=>{
 const g=game(),gate=earthPassageGate(g),e=diver(g,gate);
 g.player.x=gate.x-2700;g.player.y=gate.y+300;
 g.update(1/60);
 assert(g.enemies.includes(e));
 for(let n=0;n<225&&g.earthPassage.breaches===0;n++)g.update(1/60);
 assert.equal(g.earthPassage.breaches,1);
});

test('resultado distingue quem interceptou a nave em descida',()=>{
 const g=game(),gate=earthPassageGate(g);
 const a=diver(g,gate),b=diver(g,gate);
 g.damageEnemy(a,a.hp,false,0,'wing');g.damageEnemy(b,b.hp);
 assert.equal(g.earthPassage.wingInterceptions,1);
 assert.equal(g.earthPassage.pilotInterceptions,1);
 assert.equal(g.earthPassage.breaches,0);
});
