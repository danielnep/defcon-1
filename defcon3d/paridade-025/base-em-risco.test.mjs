import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const {activeNotice}=await import(pathToFileURL(resolve(process.env.DEFCON_RUNTIME,'live-notice.mjs')));
const camp=(hp=160)=>({mode:'campaign',state:'playing',time:0,enemies:[],orbitalDock:{hp,maxHp:160}});
test('avisa fortemente quando Base tem meia integridade e só limpa após recuperar',()=>{
 const g=camp(81);assert.equal(activeNotice(g),null);
 g.orbitalDock.hp=80;
 const a=activeNotice(g);assert.equal(a?.id,'dock-critical');assert.match(a.title,/BASE ORBITAL/);assert.match(a.copy,/Defenda/);
 g.time+=20;assert.deepEqual(activeNotice(g),a);
 g.orbitalDock.hp=81;assert.equal(activeNotice(g),null);
});
test('o aviso de Base não sobrepõe a retomada nem a descida para a Terra',()=>{
 const g=camp(80);
 g.flightAwaiting='impact';assert.equal(activeNotice(g).id,'impact-flight');
 g.enemies.push({id:7,earthTransit:true,hp:1,warning:0});
 assert.equal(activeNotice(g).id,'impact-descent:7');
 g.flightAwaiting=null;assert.equal(activeNotice(g).id,'descent:7');
 g.enemies=[];assert.equal(activeNotice(g)?.id,'dock-critical');
 g.state='dead';assert.equal(activeNotice(g),null);
});
test('não altera mensagens de outros modos nem afirma que Base destruída pode ser salva',()=>{
 const g=camp(40);g.mode='flight';assert.equal(activeNotice(g),null);
 g.mode='campaign';g.orbitalDock.hp=0;assert.equal(activeNotice(g),null);
});
test('Base em risco não esconde anúncio ou presença da Nêmesis',async()=>{
 const {DEFENSE_WAVES}=await import(pathToFileURL(resolve(process.env.DEFCON_RUNTIME,'reform-escalation.mjs')));
 const g=camp(80);
 g.escalation={nextAt:1,wave:DEFENSE_WAVES.length-1};
 assert.match(activeNotice(g).title,/NAVE-MÃE EM APROXIMAÇÃO/);
 g.escalation={mother:true};g.boss={hp:100};
 assert.equal(activeNotice(g).id,'boss:base');assert.match(activeNotice(g).copy,/Base em risco/);
 g.boss.hp=0;assert.equal(activeNotice(g).id,'dock-critical');
});
test('simultaneidade mantém aviso de escalada e orientação da Base',()=>{
 const g=camp(80);g.escalation={wave:2,nextAt:4};
 const both=activeNotice(g);assert.equal(both.id,'next:2:base');assert.match(both.title,/REFORÇOS/);assert.match(both.copy,/Base em risco/);
 g.orbitalDock.hp=81;assert.equal(activeNotice(g).id,'next:2');
});
