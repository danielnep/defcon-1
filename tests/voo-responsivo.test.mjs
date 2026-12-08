import {test} from 'node:test';
import assert from 'node:assert/strict';
import {flightThrust} from '../dist/navigation.mjs';

const tick=(p,n,brake=false,grip=1,boost=false)=>{for(let i=0;i<n;i++)flightThrust(p,0,230,boost,1/60,grip,brake);return p;};
test('em derrapagem alta, o freio tira velocidade lateral antes de iniciar marcha à ré',()=>{
 const p=tick({x:0,y:0,vx:0,vy:230},27,true);
 assert.ok(p.vx>-10,p.vx);
 assert.ok(p.vy>100&&p.vy<170,p.vy);
 tick(p,80,true);assert.ok(p.vx<-65&&Math.abs(p.vy)<55);
 tick(p,48,true);assert.ok(Math.abs(p.vy)<3);
});
test('sem derrapagem o freio mantém a marcha à ré; impulso mantém o controle de escape',()=>{
 const p=tick({x:0,y:0,vx:230,vy:0},60,true);
 assert.ok(p.vx<-68);assert.equal(p.vy,0);
 const d=tick({x:0,y:0,vx:0,vy:230},3,true,1,true);
 assert.ok(d.vx>200&&d.vy===0);
});

test('cada casco tem resposta angular e retenção de deriva próprias',async()=>{
 const {Game}=await import('../dist/engine.mjs');
 const response=ship=>{
  const g=new Game({mode:'flight',ship,random:()=>.51});g.asteroids=[];g.asteroidTimer=999;
  const previous=g.player.angle;
  for(let i=0;i<14;i++){g.setSteer(1);g.update(1/60);}
  const yaw=Math.atan2(Math.sin(g.player.angle-previous),Math.cos(g.player.angle-previous));
  const v=g.player.vx*Math.cos(g.player.angle)+g.player.vy*Math.sin(g.player.angle);
  return {yaw,grip:g.flight.grip,v};
 };
 const v=response('vanguard'),l=response('lancer'),c=response('cyclone'),b=response('bastion');
 assert.ok(c.yaw>v.yaw*1.12&&v.yaw>l.yaw*1.05&&l.yaw>b.yaw*1.05,{v,l,c,b});
 assert.ok(l.grip<v.grip&&b.grip>v.grip&&c.grip>v.grip,{v,l,c,b});
});
