import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const base=resolve(process.env.DEFCON_RUNTIME||'.');
const {Game}=await import(pathToFileURL(resolve(base,'engine.mjs')));
const {activeNotice}=await import(pathToFileURL(resolve(base,'live-notice.mjs')));
const flight=(mode='flight')=>{const g=new Game({mode,reform:true,manualFlight:true});g.startFlight();return g;};
test('aviso segue o estado real de impacto e some somente ao retomar',()=>{
 const g=flight(); assert(g.noteFlightCollision(g.ship.speed));assert.equal(g.flightAwaiting,'impact');
 const notice=activeNotice(g); assert.equal(notice.id,'impact-flight');assert.match(notice.copy,/Retomar voo/);
 g.time+=30;assert.deepEqual(activeNotice(g),notice);
 assert(g.startFlight());assert.equal(activeNotice(g),null);
});
test('quando a Terra está ameaçada, mostra impacto e descida no mesmo aviso',()=>{
 const g=flight('campaign');g.noteFlightCollision(g.ship.speed);
 g.enemies.push({id:7,earthTransit:true,hp:1,warning:0});
 assert.match(activeNotice(g).title,/INTRUSO EM DESCIDA · RETOME O VOO/);
 g.startFlight();assert.equal(activeNotice(g).id,'descent:7');
 g.state='dead';assert.equal(activeNotice(g),null);
});
test('raio credita somente a carga recebida; plasma e casco não mudam',()=>{
 const g=flight(),p=g.player;
 p.boostCharge=96;const score=g.score,hp=p.hp;
 g.pickups.push({x:p.x,y:p.y,r:8,life:10,type:'boost',value:48});g.stepPickups(1/60);
 const e=g.drain().find(x=>x.type==='pickup');assert.equal(e.applied,4);
 assert.equal(p.boostCharge,100);assert.equal(g.score,score);assert.equal(p.hp,hp);
 assert(g.dash());assert.equal(p.boostCharge,66);
});
