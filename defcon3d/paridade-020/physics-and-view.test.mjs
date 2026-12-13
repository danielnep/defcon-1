import test from 'node:test';import assert from 'node:assert/strict';
import {followFlightView,wrapViewAngle,fromScene,toScene} from './flight-view.mjs';
const stage=process.env.QA_BUILD||'/tmp/defcon3d-020-final';
const {Game}=await import(stage+'/engine.mjs');const {playerRockContacts,rockState}=await import(stage+'/asteroid-impact.mjs');
test('câmera atravessa +-π sem giro longo, altura afetada só pelo modelo',()=>{
 let f=followFlightView(null,{angle:3.12,turnRate:0},1/60);
 const a=f.yaw;f=followFlightView(f,{angle:-3.12,turnRate:-3},1/60);assert(Math.abs(wrapViewAngle(a-f.yaw))<.08);
 const xy={x:172,y:90},m=fromScene(xy,800,360,.75,f.yaw),back=toScene(m.x,m.y,800,360,.75,f.yaw);assert(Math.hypot(back.x-xy.x,back.y-xy.y)<1e-8);
 for(let i=0;i<40;i++)f=followFlightView(f,{angle:-3.12,turnRate:-5},1/60);assert(f.bank>.27);
 for(let i=0;i<40;i++)f=followFlightView(f,{angle:-3.12,turnRate:5},1/60);assert(f.bank<-.27);
 for(let i=0;i<40;i++)f=followFlightView(f,{angle:-3.12,turnRate:0},1/60);assert(Math.abs(f.bank)<.001);
});
test('batida real em pedra preserva a pedra, tira casco uma vez e rebate',()=>{
 const g=new Game({mode:'flight',orbitalIntro:false,manualFlight:false,random:()=>.45});
 const rock={x:25,y:0,r:21,collidable:true,hp:95};g.asteroids=[rock];
 Object.assign(g.player,{x:0,y:0,vx:210,vy:0,invul:0});
 const hp=g.player.hp, shield=g.player.shield,before=rockState(g,rock);
 playerRockContacts(g);assert(g.player.hp<hp&&g.player.hp>=hp-6);assert.equal(g.player.shield,shield);assert(g.player.vx<0);
 assert.deepEqual(rockState(g,rock),before);assert(g.asteroids.includes(rock));
 const hitHp=g.player.hp;Object.assign(g.player,{x:0,y:0,vx:210,vy:0});playerRockContacts(g);assert.equal(g.player.hp,hitHp);
});
test('projétil real da simulação chega na pedra, apaga e não tira vida da rocha',()=>{
 const g=new Game({mode:'duel',orbitalIntro:false,manualFlight:false,random:()=>.45});
 g.time=1;g.rockLaser.nextPickup=9999;g.asteroids=[{x:0,y:-69,r:14,collidable:true,hp:90,shower:true,vx:0,vy:0,life:20}];g.enemies=[];
 const r=g.asteroids[0],before=rockState(g,r);Object.assign(g.player,{x:0,y:0,vx:0,vy:0,invul:0});
 g.bullets=[{id:99,x:0,y:-44,vx:0,vy:-900,life:1,r:3,damage:500,travel:0,hitIds:[],pierces:0}];g.update(1/30);
 assert.deepEqual(rockState(g,r),before);assert(g.asteroids.includes(r));assert(!g.bullets.some(b=>b.id===99&&b.life>0));
 assert(g.events.some(e=>e.type==='rock:shotBlocked'));
});

const {stationPose}=await import(stage+'/orbital-station-3d.mjs');
const {damageDock}=await import(stage+'/orbital-defense.mjs');
test('nenhuma volta ao redor da base vira a própria base; há só uma inclinação mínima e opcional',()=>{
 const d={x:0,y:0},a=stationPose({x:100,y:0},d,1),b=stationPose({x:-100,y:0},d,9);
 assert.equal(a.yaw,b.yaw);assert(Math.abs(a.elevation-b.elevation)<.019);
 assert.deepEqual(stationPose({x:500,y:30},d,1,true),stationPose({x:-700,y:300},d,100,true));
});
test('último impacto destrói a base e encerra a partida mesmo fora da primeira missão',()=>{
 const g=new Game({mode:'campaign',orbitalIntro:false,manualFlight:false,random:()=>.42});
 g.orbitalDock={x:20,y:4,hp:3,maxHp:40,field:0};g.interceptMission=null;
 damageDock(g,3,{x:20,y:4});assert.equal(g.orbitalDock.hp,0);assert.equal(g.state,'dead');assert.equal(g.missionFailure,'dock');
 assert.equal(g.events.filter(e=>e.type==='contactLost').length,1);damageDock(g,3,{x:20,y:4});
 assert.equal(g.events.filter(e=>e.type==='contactLost').length,1);
});
