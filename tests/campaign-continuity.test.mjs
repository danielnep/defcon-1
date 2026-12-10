import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {updateDock} from '../dist/orbital-defense.mjs';
import {spawnHostileCarrier,updateHostileCarrier} from '../dist/hostile-carrier.mjs';
import {updateIntercept} from '../dist/intercept-mission.mjs';
const make=(stage=0)=>new Game({stage,campaignObjectives:true,orbitalIntro:true,extendedCampaign:true,random:()=>.51});
test('Contatos e objetivos não recriam o cargueiro nem a matriz sobrevivente',()=>{
 const g=make(),d=g.orbitalDock,h=spawnHostileCarrier(g);
 d.hp=93;d.launches=1;d.x+=43;d.y+=25;
 const xy=[d.x,d.y],hostileXY=[h.x,h.y];
 h.retreatAt=0;h.retreatFromY=h.y;
 g.state='intermission';assert.equal(g.choosePerk('none'),true);
 assert.equal(g.stage,1);assert.equal(g.orbitalDock,d);
 assert.equal(g.hostileCarrier,h);assert.deepEqual([d.x,d.y],xy);
 assert.deepEqual([h.x,h.y],hostileXY);assert.equal(d.hp,93);assert.equal(d.launches,1);
 assert.equal(d.stage,1);assert.equal(h.retreatAt,null);
 g.time+=1/60;updateHostileCarrier(g,1/60);
 assert.ok(Math.hypot(h.x-hostileXY[0],h.y-hostileXY[1])<10);
});
test('Mensageiro não teletransporta a matriz que já existe',()=>{
 const g=make(1);assert.equal(g.campaignScreen,null);const h=spawnHostileCarrier(g),before=[h.x,h.y,h.baseX,h.baseY];
 g.stageTime=g.time=3;updateIntercept(g);
 assert.equal(g.interceptMission.destination,h);
 assert.deepEqual([h.x,h.y,h.baseX,h.baseY],before);
});
test('Deriva avariada é contínua e cessa gradualmente com casco recuperado',()=>{
 const g=make(),d=g.orbitalDock,origin=[d.x,d.y];
 for(let i=0;i<180;i++){
  const x=d.x,y=d.y;g.time+=1/60;updateDock(g,1/60);
  assert.ok(Math.hypot(d.x-x,d.y-y)<2);
 }
 assert.ok(Math.hypot(d.x-origin[0],d.y-origin[1])>5);
 d.hp=d.maxHp;
 for(let i=0;i<240;i++){g.time+=1/60;updateDock(g,1/60);}
 assert.ok(Math.hypot(d.vx,d.vy)<1);
});
test('Matriz inicia distante e reage por movimento contínuo à aproximação',()=>{
 const g=make(),h=spawnHostileCarrier(g),d=g.orbitalDock;
 assert.ok(Math.hypot(h.x-d.x,h.y-d.y)>2200);
 Object.assign(g.player,{x:h.x+350,y:h.y});
 const start=[h.x,h.y];
 for(let i=0;i<120;i++){
  const x=h.x,y=h.y;g.time+=1/60;updateHostileCarrier(g,1/60);
  assert.ok(Math.hypot(h.x-x,h.y-y)<5);
 }
 assert.ok(h.x<start[0]-30);
});
