import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as art from '../dist/flight-visual-v9.mjs';
import {projectHullPoint} from '../dist/reform-fleet-art.mjs';
test('o casco V9 inclina em sentidos opostos e retorna ao neutro',()=>{
 const bank=art.v9PlayerBank;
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
 assert.match(render,/pilot:true,kind:game\.ship\?\.kind,shape:this\.hullShape,roll:v9PlayerBank\(p\.turnRate\),tilt:0/);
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
