import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const root=process.env.DEFCON_RUNTIME;
const at=name=>import(pathToFileURL(resolve(root,name)));
const {stationThreat,wingSplitLabel}=await at('station-threat.mjs');
const {activeNotice}=await at('live-notice.mjs');
const g=()=>({mode:'campaign',state:'playing',player:{x:0,y:0},orbitalDock:{x:0,y:0,hp:160,maxHp:160,combat:true,wings:[]},enemies:[],escalation:{wave:0,nextAt:null}});
const e=(id,x,extra={})=>({id,x,y:0,hp:20,warning:0,dockRaider:true,reformRank:0,reformName:'Sonda',...extra});
test('seleciona o atacante mais próximo em alcance, não todo inimigo rosa',()=>{
 const w=g();w.enemies=[e(1,450),e(2,180,{dockRaider:false}),e(3,270),e(4,140)];assert.equal(stationThreat(w)?.id,4);
 assert.equal(w.orbitalDock.hp,160);
});
test('descida, mira na ala, fora do alcance e aviso de ruptura não imitam atirador da Base',()=>{
 const w=g();w.orbitalDock.wings=[{slot:1,hp:60,dead:false}];w.enemies=[e(1,160,{raidTarget:'wing',raidWingSlot:1}),e(2,250,{earthTransit:true}),e(3,330,{warning:.8}),e(4,78,{dead:true}),e(5,444)];
 assert.equal(stationThreat(w),null);assert.match(activeNotice(w).id,/descent/);
});
test('fora da Campanha ou com a Base destruída não há ordem falsa de defesa',()=>{
 const w=g();w.enemies=[e(1,310)];w.orbitalDock.hp=0;assert.equal(stationThreat(w),null);
 w.orbitalDock.hp=160;w.mode='flight';assert.equal(stationThreat(w),null);
});
test('mostra a ordem defesa/ataque de forma não ambígua',()=>{
 assert.equal(wingSplitLabel(0),'D 100 / A 0');assert.equal(wingSplitLabel(100),'D 0 / A 100');
});
