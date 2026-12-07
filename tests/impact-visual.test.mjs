import test from 'node:test';
import assert from 'node:assert/strict';
import {rayExit,noteImpact,impactFrame} from '../dist/impact-visual.mjs';
import {Game} from '../dist/engine.mjs';
import {updateBeams,turretMount} from '../dist/boss.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test('ray exits all viewports, corners, diagonals and shifted camera',()=>{
 for(const [w,h] of [[1920,1080],[360,740],[740,360],[2560,1440]]){
  for(const [x,y] of [[w/2,h/2],[0,0],[w,h],[w/2+11,h/2-4],[1,h-1]]){
   for(let i=0;i<64;i++){
    const a=i*Math.PI/32,dx=Math.cos(a),dy=Math.sin(a),p=rayExit(x,y,dx,dy,w,h);
    assert.ok(p);assert.ok(p.x>=-1e-7&&p.x<=w+1e-7&&p.y>=-1e-7&&p.y<=h+1e-7);
    assert.ok(Math.min(Math.abs(p.x),Math.abs(p.y),Math.abs(p.x-w),Math.abs(p.y-h))<1e-7);
    near((p.x-x)*dy-(p.y-y)*dx,0);
   }
  }
  assert.deepEqual(rayExit(-20,h/2,1,0,w,h),{x:w,y:h/2});
  assert.equal(rayExit(-20,h/2,-1,0,w,h),null);
  assert.equal(rayExit(-20,h/2,0,1,w,h),null);
 }
});
test('loss only; shield cooldown, hull priority, reduced and expiration',()=>{
 let p=noteImpact(null,'shield',0,0);assert.equal(p,null);
 p=noteImpact(p,'shield',0,8);
 assert.equal(noteImpact(p,'shield',.18,9),p);
 assert.equal(impactFrame(p,.21),null);
 const h=noteImpact(p,'hull',.1,2);assert.equal(h.kind,'hull');
 assert.equal(noteImpact(h,'shield',.29,1),h);
 assert.equal(impactFrame(h,.12,true).x,0);assert.equal(impactFrame(h,.12,true).y,0);
 assert.ok(Math.abs(impactFrame(h,.1).x)>Math.abs(impactFrame(p,0).x));
 assert.equal(impactFrame(h,.37),null);
});
test('real game shield, invulnerability, zero loss, hull and repeated hits',()=>{
 const g=new Game({random:()=>.99});g.escorts=[];g.player.invul=0;
 const s=g.player.shield,h=g.player.hp;g.hurt(5);assert.ok(g.player.shield<s);assert.equal(g.player.hp,h);assert.equal(g.damageImpact.kind,'shield');
 const p=g.damageImpact;g.hurt(5);assert.equal(g.damageImpact,p);
 g.time=.18;g.player.invul=0;g.hurt(5);assert.equal(g.damageImpact,p);
 g.time=.33;g.player.invul=0;g.hurt(0);assert.equal(g.damageImpact,p);
 g.player.shield=0;g.player.invul=0;g.hurt(5);assert.ok(g.player.hp<h);assert.equal(g.damageImpact.kind,'hull');
});
test('beam range unchanged and moving turret muzzle',()=>{
 const g=new Game({random:()=>.99});g.escorts=[];g.player.invul=0;g.player.x=900;g.player.y=0;
 g.beams=[{x:0,y:0,angle:0,warning:0,life:1,length:850,width:7,hit:false}];
 updateBeams(g,.01);assert.equal(g.beams[0].hit,false);assert.equal(g.damageImpact,undefined);
 g.player.x=840;updateBeams(g,.01);assert.equal(g.beams[0].hit,true);assert.equal(g.damageImpact.kind,'shield');
 g.boss={x:23,y:87,angle:1,hp:100};g.beams=[{side:1,angle:0,warning:1,life:2,length:850,width:7}];
 updateBeams(g,.01);const b=g.beams[0],m=turretMount(g.boss,1);near(b.x,m.x+10*Math.cos(b.angle));near(b.y,m.y+10*Math.sin(b.angle));assert.equal(b.length,850);
});
