import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {projectHullPoint,v9PlayerBank} from '../dist/reform-fleet-art.mjs';
test('o casco V9 inclina em sentidos opostos e retorna ao neutro',()=>{
 const bank=v9PlayerBank;
 assert.equal(bank(0),0);
 assert.equal(bank(.1),0);
 assert.equal(bank(-.1),0);
 assert.equal(bank(NaN),0);
 assert.ok(bank(2.8)>.3);
 assert.equal(bank(2.8),-bank(-2.8));
 assert.ok(bank(50)<=.55);
 const top=[.5,.43,.18];
 assert.notDeepEqual(projectHullPoint(top,0,bank(2.8)),projectHullPoint(top,0,bank(-2.8)));
});
test('o render usa o roll da nave sem aplicar tilt à câmera',()=>{
 const render=fs.readFileSync(new URL('../dist/render.mjs',import.meta.url),'utf8');
 assert.match(render,/pilot:true,kind:game\.ship\?\.kind,shape:'v9',roll:v9PlayerBank\(p\.turnRate\),tilt:0/);
});
test('retomar mostra casco salvo e casco equipado, sem trocar dados de uma campanha',()=>{
 const app=fs.readFileSync(new URL('../dist/app.mjs',import.meta.url),'utf8');
 assert.match(app,/savedName=hullName\(resumeId\),newName=hullName\(equippedId\)/);
 assert.match(app,/Retomar usa <strong>\$\{savedName\}<\/strong>.*nave equipada: <strong>\$\{newName\}/);
 assert.match(app,/\.onclick=\(\)=>startGame\(null,resume\);.*\.onclick=\(\)=>\{clearReformCampaign/);
});
test('na simulação V9, projétil de contato consome escudo antes do casco e chega à derrota',async()=>{
 const {Game}=await import('../dist/engine.mjs');
 for (const mode of ['campaign','endless','duel']){
  const game=new Game({mode,reform:true,reserveEnabled:false,random:()=>.5});
  game.startFlight();
  const p=game.player, startShield=p.shield, startHull=p.hp;
  const shot=(damage)=>{
   p.invul=0; game.asteroids=[]; game.fireHostile(p.x,p.y,0,0,3,'bullet',damage);game.update(1/60);
  };
  shot(18);assert.ok(p.shield<startShield,mode);assert.equal(p.hp,startHull,mode);
  shot(p.shield+15);assert.equal(p.shield,0,mode);assert.ok(p.hp<startHull,mode);
  shot(p.hp+2);assert.equal(p.hp,0,mode);assert.equal(game.state,'dead',mode);
 }
});
test('Vanguarda V9 tem uma só proa central e dois bocais de popa; não usa contorno de arco antigo',async()=>{
 const {pilotHullMesh}=await import('../dist/reform-fleet-art.mjs');
 const mesh=pilotHullMesh('v9');
 assert.notDeepEqual(mesh.outline,pilotHullMesh('arco').outline);
 assert.deepEqual(mesh.outline.filter(([x])=>x===Math.max(...mesh.outline.map(([x])=>x))),[[1.3,0]]);
 assert.deepEqual(mesh.outline.filter(([x])=>x===Math.min(...mesh.outline.map(([x])=>x))).map(([,y])=>y).sort((a,b)=>a-b),[-.54,-.26,.26,.54]);
});
test('impacto pesado V9 crível em cruzeiro reduz escudo sem destruir a pedra de primeira',async()=>{
 const {Game}=await import('../dist/engine.mjs'); const {playerRockContacts,rockState}=await import('../dist/asteroid-impact.mjs');
 const g=new Game({reform:true,mode:'endless',reserveEnabled:false});
 g.startFlight(); for(let i=0;i<130;i++)g.update(1/60); const p=g.player,rock={x:0,y:0,r:40},before=p.shield;
 g.asteroids=[rock];
 Object.assign(p,{x:-49,y:0,vx:5,vy:0});
 playerRockContacts(g);assert.equal(p.shield,before);
 Object.assign(p,{x:-49,y:0,vx:g.ship.speed,vy:0});
 playerRockContacts(g);
 assert.ok(p.shield<before);assert.ok(rockState(g,rock).hp>0);
});

test('cada casco V9 tem malha, acabamento e abertura de motor próprios da frota',async()=>{
 const {v9PilotHull,pilotHullMesh}=await import('../dist/reform-fleet-art.mjs');
 const kinds=['player','lancer','cyclone','bastion','premium'];
 const models=kinds.map(v9PilotHull);
 assert.equal(new Set(models.map(x=>JSON.stringify(x.mesh.outline))).size,5);
 assert.equal(new Set(models.map(x=>JSON.stringify(x.finish))).size,5);
 assert.equal(models[0].mesh,pilotHullMesh('v9'));
 assert.equal(models[4].finish.at(-1),'#56d8ed');
 assert.ok(models[4].mesh.outline[0][0]>models[0].mesh.outline[0][0]);
 for(const {mesh,motor} of models){assert.ok(motor>0&&mesh.deck.length===mesh.base.length);}
});
