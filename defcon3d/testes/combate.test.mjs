import test from 'node:test';
import assert from 'node:assert/strict';
import {combatState,stepCombat} from '../src/combate.mjs';
const p={x:0,z:-5.5,vx:0,vz:0,yaw:0};
const march=(g,t,f={})=>{for(let i=0;i<Math.ceil(t*120);i++)stepCombat(g,p,f,1/120);};
test('ruptura e corredor são eventos distintos; a Sonda entra viva e alcança a Terra se ninguém interceptar',()=>{
 const g=combatState();march(g,2.1);assert(g.enemy);assert.equal(g.notice.kind,'rupture');
 march(g,3);assert.equal(g.enemy.phase,'descending');assert.equal(g.enemy.hp,3);assert.equal(g.protections,3);
 march(g,3.6);assert.equal(g.protections,2);assert.equal(g.points,0);assert.equal(g.outcome,null);assert.equal(g.notice.kind,'impactEarth');
 march(g,30);assert.equal(g.outcome,'breached');assert.equal(g.protections,0);assert.equal(g.serial,3);
});
test('disparar por input de jogo ganha o crédito da interceptação do piloto',()=>{
 const g=combatState();march(g,5,{fire:true});assert.equal(g.outcome,'protected');assert.equal(g.kills.pilot,1);assert.equal(g.kills.defense,0);assert.equal(g.protections,3);
});
test('a ala pode interceptar uma Sonda já em descida e recebe o crédito separado',()=>{
 const g=combatState();march(g,5.1);assert.equal(g.enemy.phase,'descending');
 march(g,3.2,{defense:true});assert.equal(g.outcome,'protected');assert.equal(g.kills.defense,1);assert.equal(g.kills.pilot,0);assert.equal(g.protections,3);
});
test('pausa congela a ameaça e o tempo da decisão',()=>{const g=combatState();march(g,2.8);const b=structuredClone(g);g.paused=true;march(g,7);assert.deepEqual({...g,paused:false},b);});
