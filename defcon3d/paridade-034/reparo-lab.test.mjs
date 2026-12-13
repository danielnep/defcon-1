import test from 'node:test';import assert from 'node:assert/strict';import {tryInterwaveRepair} from './reparo-lab.mjs';
const f=(hp=100)=>({time:1,orbitalDock:{hp,maxHp:160,hit:0},escalation:{wave:2,pendingOrder:false,nextAt:3,mother:false},enemies:[]});
test('repara no máximo um impacto, uma vez por onda e só depois de limpar',()=>{
 const g=f(),done=new Set();g.enemies=[{hp:30}];assert.equal(tryInterwaveRepair(g,done),0);
 g.enemies=[];assert.equal(tryInterwaveRepair(g,done),7);assert.equal(g.orbitalDock.hp,107);
 assert.equal(tryInterwaveRepair(g,done),0);g.escalation.wave++;assert.equal(tryInterwaveRepair(g,done),7);
});
test('não ressuscita a Base, não altera maxHp e não repara enquanto a Nêmesis está ativa',()=>{
 const d=new Set();assert.equal(tryInterwaveRepair(f(0),d),0);
 const g=f(158);g.escalation.mother=true;assert.equal(tryInterwaveRepair(g,d),0);g.escalation.mother=false;
 assert.equal(tryInterwaveRepair(g,d),2);assert.equal(g.orbitalDock.maxHp,160);
});
test('um golpe ainda em andamento impede recuperação',()=>{
 const g=f();g.orbitalDock.hit=.1;assert.equal(tryInterwaveRepair(g,new Set()),0);
});
