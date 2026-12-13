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
import {sweptCircle} from '../src/combate.mjs';
test('rajada cruza o casco mesmo quando nenhum dos extremos cai dentro do alvo',()=>{
 assert(sweptCircle(-2,0,2,0,{x:0,z:.30},.65));
 assert(!sweptCircle(-2,0,2,0,{x:0,z:.80},.65));
 assert(sweptCircle(-2,0,2,0,{x:0,z:1.20},1.49));
});
test('Nêmesis tem descida mais lenta; o jogador tem tempo de interceptar e a defesa não finaliza a nave-mãe',()=>{
 const g=combatState('campaign');
 g.progress.capitalPending=true;g.progress.rank=5;g.nextSpawn=100;
 g.enemy={x:1.5,z:-10.5,type:'nemesis',name:'Nêmesis',phase:'descending',phaseAt:0,depth:0,hp:3,nextAttack:100};
 g.ally={x:1.5,z:-10.5,yaw:0};stepCombat(g,p,{},1/60);
 assert(g.enemy);assert.equal(g.enemy.hp,1);assert.equal(g.kills.defense,0);
 march(g,3.4);assert(g.enemy&&g.protections===3);
 march(g,3);assert.equal(g.protections,2);
});
test('defesa da campanha tem recarga entre alvos; não abate todas as ondas por manter o botão pressionado',()=>{
 const g=combatState('campaign');march(g,6,{defense:true});
 assert.equal(g.kills.defense,1);assert(g.enemy);assert(g.defenseReadyAt>g.age);
 march(g,1,{defense:true});assert.equal(g.kills.defense,1);
});
test('reparo parcial de fim de onda é prêmio, limitado ao máximo e registrado para o HUD',()=>{
 const g=combatState('campaign');
 g.hull=91;g.progress.kills=1;g.enemy={x:0,z:-7,type:'sonda',name:'Sonda',phase:'incoming',phaseAt:0,hp:1,nextAttack:100,flank:1};
 g.ally={x:0,z:-7,yaw:0};stepCombat(g,p,{},1/120);
 assert.equal(g.hull,100);assert.equal(g.reward.hull,9);assert(g.reward.until>g.age);assert(g.events.includes('repair'));
});
import {attacks,pathBias} from '../src/ameaca.mjs';
test('as seis ameaças têm estilos e variações cinéticas próprias, não apenas HP',()=>{
 const ids=['sonda','agulha','manta','ferrao','forja','cerbero'];
 const paths=ids.map(x=>[.1,.4,.8,1.3,2.4].map(t=>Math.round(pathBias(x,t)*100)).join(','));
 assert.equal(new Set(paths).size,6);assert.equal(new Set(ids.map(x=>attacks[x].shape)).size,6);
 assert.equal(attacks.manta.volley.length,3);assert(attacks.forja.speed<attacks.agulha.speed);
});
