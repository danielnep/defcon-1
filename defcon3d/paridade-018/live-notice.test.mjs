import test from 'node:test';
import assert from 'node:assert/strict';
import {activeNotice} from './live-notice.mjs';
const game=(patch={})=>({state:'playing',flightAwaiting:null,enemies:[],time:10,...patch});
test('alerta acompanha o estado: aproximação, descida e fim; não expira enquanto a condição vale',()=>{
 const e={id:7,hp:30,warning:0,earthDive:true};
 assert.match(activeNotice(game({enemies:[e]})).title,/A CAMINHO/);
 e.earthTransit={};
 assert.equal(activeNotice(game({enemies:[e],time:800})).id,'descent:7');
 e.dead=true;assert.equal(activeNotice(game({enemies:[e]})),null);
});
test('reforço permanece até transição; Nêmesis só enquanto viva; não interrompe pausa',()=>{
 assert.equal(activeNotice(game({escalation:{rank:2,mother:false,nextAt:11}})).id,'next:2');
 assert.equal(activeNotice(game({escalation:{rank:3,mother:false,nextAt:null}})),null);
 assert.equal(activeNotice(game({escalation:{rank:5,mother:true},boss:{hp:3}})).id,'boss');
 assert.equal(activeNotice(game({escalation:{rank:5,mother:true},boss:{hp:0}})),null);
 assert.equal(activeNotice(game({state:'paused',escalation:{nextAt:11}})),null);
});
test('ruptura usa aviso do inimigo ainda em entrada, não o relógio do navegador',()=>{
 const g=game({enemies:[{id:1,hp:10,warning:.7,reformRank:0}]});
 assert.equal(activeNotice(g).id,'rift:1');g.enemies[0].warning=0;assert.equal(activeNotice(g).id,'contact:1');g.enemies[0].dead=true;assert.equal(activeNotice(g),null);
});
