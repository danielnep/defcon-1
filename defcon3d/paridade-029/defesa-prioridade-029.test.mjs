import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const {createOrbitalDock,updateDock}=await import(pathToFileURL(resolve(process.env.DEFCON_RUNTIME,'orbital-defense.mjs')));
function fixture(attack=0){
 const d=createOrbitalDock('campaign',0);d.wingAttack=attack;
 const w={slot:0,x:0,y:0,vx:0,vy:0,angle:0,launchAt:0,fire:0,r:10,hit:0};d.wings=[w];
 const decoy={id:1,x:0,y:40,r:10,warning:0,hp:100};
 const raider={id:2,x:180,y:0,r:10,warning:0,hp:100,dockRaider:true};
 const g={mode:'campaign',time:4,stageTime:1,enemyPolicy:{},player:{x:0,y:55,vx:0,vy:0,angle:0,speed:200},orbitalDock:d,enemies:[decoy,raider],bullets:[]};
 return {g,d,raider,decoy,w};
}
test('comando de defesa prioriza quem está em posição de atirar na Base',()=>{
 const {g,w}=fixture();updateDock(g,1/60);
 assert.equal(w.assignment,'guard');assert(g.bullets[0].vx>650,'precisa disparar para o atacante da Base, não para o alvo mais perto');
});
test('a escolta ofensiva não começa a priorizar o atacante da Base',()=>{
 const {g,w}=fixture(100);updateDock(g,1/60);
 assert.equal(w.assignment,'strike');assert(g.bullets[0].vy>650);
});
test('um intruso rumo à Terra continua tendo precedência sobre um atirador da Base',()=>{
 const {g,decoy}=fixture();g.earthPassage={};decoy.earthDive=true;updateDock(g,1/60);
 assert(g.bullets[0].vy>650);
});
test('não caça atacante fora do alcance existente de interceptação',()=>{
 const {g,raider}=fixture();raider.x=620;updateDock(g,1/60);
 assert(g.bullets[0].vy>650);
});
