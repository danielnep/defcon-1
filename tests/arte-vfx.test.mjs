import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {salvoLight} from '../dist/craft.mjs';
import {destructionFrame,ShipDestruction} from '../dist/player-implosion.mjs';
import {combatCameraTarget,fleetScreenPoint} from '../dist/orbital-view.mjs';
test('brilho lateral só durante disparo, com bocais distintos e no casco',()=>{
 assert.equal(salvoLight('player',0,3),null);
 const twin=salvoLight('player',.07,2), next=salvoLight('player',.02,2), rail=salvoLight('lancer',.07,1);
 assert.equal(twin.ports.length,2); assert.ok(twin.alpha>next.alpha);
 assert.equal(rail.ports.length,1);assert.ok(twin.ports.every(([x,y])=>x<=17&&Math.abs(y)<10));
 const render=readFileSync(new URL('../dist/render.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(render,/lineTo\(13,side\*9\)/);
});
test('caça fragmenta de imediato; capital contrai antes de se romper',()=>{
 const fx=new ShipDestruction(),base={x:0,y:0};
 fx.accept({type:'kill',enemyType:'scout',...base});
 fx.accept({type:'hiveDown',...base,blast:{r:115}});
 assert.equal(fx.items.length,2);
 const [light,heavy]=fx.items;
 assert.equal(destructionFrame(light,.05).phase,'release');
 assert.equal(destructionFrame(heavy,.05).phase,'collapse');
 assert.equal(destructionFrame(heavy,.45).phase,'release');
 assert.ok(destructionFrame(heavy,.45).energy>0);
 assert.equal(destructionFrame(heavy,2),null);
 assert.ok(heavy.radius>light.radius);
});
test('câmera abre para um grupo ou capital próxima, sem tirar o jogador do quadro',()=>{
 const p={x:0,y:0},base={x:0,y:0,zoom:1},size=[390,844];
 const pack=[{x:330,y:-120,r:10},{x:270,y:140,r:10}];
 const danger=combatCameraTarget(p,base,pack,null,...size,true);
 assert.ok(danger.zoom<.97&&danger.zoom>=.57);assert.equal(danger.x,p.x);assert.equal(danger.y,p.y);
 assert.equal(combatCameraTarget(p,base,[{x:1400,y:0}],null,...size,true),base);
 assert.equal(combatCameraTarget(p,base,pack,null,...size,false),base);
 const big=combatCameraTarget(p,base,[],{x:295,y:-60,radius:115},...size,true);
 assert.ok(big.zoom<.99);
 const q=fleetScreenPoint(195-big.x,844*.5-big.y,...size,big.zoom);
 assert.ok(q.x>=70&&q.x<=320&&q.y>200&&q.y<740,q);
});
test('destruir nave gera um efeito e não duplica derrota ou pontos',async()=>{
 const {Game}=await import('../dist/engine.mjs');
 const {spawnHostileCarrier,hitHostileCarrier}=await import('../dist/hostile-carrier.mjs');
 const g=new Game({mode:'endless',random:()=>.51});
 const e=g.spawnEnemy('scout',120,0);e.warning=0;
 g.damageEnemy(e,10000);g.damageEnemy(e,10000);
 const killed=g.drain().filter(x=>x.type==='kill');assert.equal(killed.length,1);assert.equal(killed[0].blast.r,e.r);
 const f=spawnHostileCarrier(g);hitHostileCarrier(g,100000);hitHostileCarrier(g,100000);
 const down=g.drain().filter(x=>x.type==='hiveDown');assert.equal(down.length,1);assert.equal(down[0].blast.r,f.r);
});
