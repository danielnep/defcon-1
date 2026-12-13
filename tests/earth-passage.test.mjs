import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {earthPassageGate,crossedThroat,advancePassageRaider,interceptPassage,selectPassageRaid,passageDepth} from '../dist/earth-passage.mjs';
test('a garganta detecta cruzamento rápido, mas não uma passagem paralela fora dela',()=>{
 const p={x:0,y:0,r:23};
 assert(crossedThroat(p,-100,4,100,4));
 assert(!crossedThroat(p,-100,25,100,25));
});
test('redemoinho defende a Terra imediatamente, sem prêmio do piloto nem dano colateral',()=>{
 const g=new Game({reform:true,mode:'campaign'}),gate=earthPassageGate(g);
 const e=g.spawnEnemy('scout',gate.x+80,gate.y);e.warning=0;
 assert(interceptPassage(g,e,gate,gate.x-80,gate.y));
 assert(e.dead);assert.equal(g.kills,1);assert.equal(g.escalation.kills,1);assert.equal(g.score,0);assert.equal(g.cores,0);assert.equal(g.player.hp,g.player.maxHp);
 assert(!interceptPassage(g,e,gate,gate.x-80,gate.y));assert.equal(g.earthPassage.intercepted,1);
 assert.equal(earthPassageGate(new Game({mode:'campaign'})),null);
});
test('um invasor por vez pode mergulhar; só explode quando entra na garganta',()=>{
 const g=new Game({reform:true,mode:'campaign'}),gate=earthPassageGate(g);
 const a=g.spawnEnemy('scout',gate.x-180,gate.y+40),b=g.spawnEnemy('scout',gate.x-235,gate.y+40);
 a.warning=b.warning=0;g.time=18;assert.equal(selectPassageRaid(g,gate),a);assert(!b.earthDive);assert(!a.dead);
 assert(!selectPassageRaid(g,gate));
 for(let i=0;i<220&&!a.dead;i++){const x=a.x,y=a.y;advancePassageRaider(a,gate,1/60);interceptPassage(g,a,gate,x,y);}
 assert(a.dead);assert(!b.dead);
});

test('a aproximação representa descida contínua, sem trocar o mapa nem teleportar a nave',()=>{
 const p={x:0,y:0,r:23,approach:85};
 const near={x:0,y:10},far={x:0,y:60};
 assert.equal(passageDepth({x:90,y:0},p),0);
 assert(passageDepth(near,p)>passageDepth(far,p));
 assert.deepEqual(near,{x:0,y:10});
});
