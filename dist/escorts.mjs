import {avoidance,separate,thrust} from './navigation.mjs';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const ESCORT_NAMES={assault:'Vórtex',interceptor:'Prisma',guardian:'Égide'};
export class Escort{
 constructor(role,level,p){this.role=role;this.level=level;this.x=p.x;this.y=p.y;this.angle=p.angle;this.r=role==='assault'?9:5;this.cooldown=0;this.flash=0;this.trail=[];this.charges=role==='guardian'?level:0;this.recharge=0;this.beams=[];this.maxHp=65+level*15;this.hp=this.maxHp;this.invul=0;this.rebuild=0;this.status=role==='assault'?'ACOMPANHANDO':'ACOPLADO';}
 upgrade(level){if(level<=this.level)return;if(this.role==='guardian')this.charges=Math.min(level,this.charges+level-this.level);this.hp+=15*(level-this.level);this.maxHp=65+level*15;this.level=level;}
 get chargeMax(){return this.level;}
 get rechargeMax(){return 14-this.level*2;}
 update(dt,game){const p=game.player;this.cooldown=Math.max(0,this.cooldown-dt);this.invul=Math.max(0,this.invul-dt);this.flash=Math.max(0,this.flash-dt);this.beams=this.beams.filter(b=>(b.life-=dt)>0);
  if(this.role==='assault'){this.fly(dt,game);return;}
  const side=this.role==='interceptor'?-1:1,fx=Math.cos(p.angle),fy=Math.sin(p.angle);this.x=p.x-fx*5-fy*side*15;this.y=p.y-fy*5+fx*side*15;this.angle=p.angle;this.trail=[];
  if(this.role==='interceptor'&&this.cooldown<=0){const targets=game.hostile.filter(s=>s.life>0&&distance(s,p)<155+this.level*25).sort((a,b)=>distance(a,p)-distance(b,p)).slice(0,this.level+1);if(targets.length){for(const s of targets){s.life=0;this.beams.push({x:s.x,y:s.y,life:.22});}this.flash=.2;this.cooldown=Math.max(.35,.85-this.level*.12);game.emit('escortBlock',{role:this.role,count:targets.length});}}
  if(this.role==='guardian'&&this.charges<this.chargeMax){this.recharge+=dt;while(this.recharge>=this.rechargeMax&&this.charges<this.chargeMax){this.recharge-=this.rechargeMax;this.charges++;game.emit('guardianReady',{charges:this.charges});}if(this.charges===this.chargeMax)this.recharge=0;}
 }
 fly(dt,game){const p=game.player;if(this.hp<=0){this.status='RECONSTRUINDO';this.rebuild-=dt;if(this.rebuild<=0){this.hp=this.maxHp;this.invul=2;this.x=p.x;this.y=p.y;game.emit('escortRestored',{role:this.role});}return;}
  let target=null,best=330+this.level*30;for(const e of [...game.enemies,...(game.boss?[game.boss]:[])]){if(e.dead||e.hp<=0||e.warning>0||distance(e,p)>390)continue;const d=distance(e,this);if(d<best){target=e;best=d;}}
  const leash=distance(this,p),fx=Math.cos(p.angle),fy=Math.sin(p.angle);let tx=p.x-fx*25+fy*46,ty=p.y-fy*25-fx*46;this.status='ACOMPANHANDO';
  if(target&&leash<160&&p.dashTime<=0){const a=Math.atan2(target.y-p.y,target.x-p.x);tx=p.x+Math.cos(a)*95;ty=p.y+Math.sin(a)*95;this.status='ATACANDO';}if(leash>170||p.dashTime>0){target=null;this.status='RETORNANDO';}
  let dx=tx-this.x,dy=ty-this.y,n=Math.hypot(dx,dy)||1,vx=p.vx+dx*4,vy=p.vy+dy*4;const avoid=avoidance(this,game);vx+=avoid.x*155;vy+=avoid.y*155;
  for(const s of game.hostile){if(s.life<=0)continue;const rx=s.x-this.x,ry=s.y-this.y,near=Math.hypot(rx,ry);if(near<75){const a=Math.atan2(s.vy,s.vx),side=Math.cos(a)*ry-Math.sin(a)*rx>0?-1:1;vx+=-Math.sin(a)*side*(1-near/75)*230;vy+=Math.cos(a)*side*(1-near/75)*230;this.status='DESVIANDO';}}
  for(const b of game.bombs)if(b.primed&&distance(this,b)<b.r+25){const a=Math.atan2(this.y-b.y,this.x-b.x);vx+=Math.cos(a)*210;vy+=Math.sin(a)*210;}
  const speed=Math.hypot(vx,vy),max=p.dashTime>0?850:420;if(speed>max){vx*=max/speed;vy*=max/speed;}thrust(this,vx,vy,1350,dt);separate(this,game);this.angle=target?Math.atan2(target.y-this.y,target.x-this.x):p.angle;
  this.trail.unshift({x:this.x,y:this.y});if(this.trail.length>12)this.trail.pop();
  if(target&&this.cooldown<=0){const a=this.angle,velocity=850;for(let i=0;i<this.level;i++){const offset=(i-(this.level-1)/2)*5,x=this.x+Math.cos(a)*13-Math.sin(a)*offset,y=this.y+Math.sin(a)*13+Math.cos(a)*offset;game.bullets.push({x,y,px:x,py:y,vx:Math.cos(a)*velocity,vy:Math.sin(a)*velocity,r:2,life:.6,damage:19+this.level*4,escort:true});}this.cooldown=.72-this.level*.1;this.flash=.12;game.emit('escortShot',{role:this.role,x:this.x,y:this.y});}
  for(const s of game.hostile)if(s.life>0&&distance(this,s)<this.r+s.r){s.life=0;this.hurt(s.damage||14,game);}for(const b of game.bombs)if(b.fuse<=0&&distance(this,b)<b.r)this.hurt(b.damage||28,game);
 }
 hurt(amount,game){if(this.invul>0||this.hp<=0)return false;this.hp=Math.max(0,this.hp-amount);this.invul=.7;this.flash=.25;game.explode(this.x,this.y,7,'#80e8ff');game.emit('escortHurt',{role:this.role,hp:this.hp});if(this.hp<=0){this.rebuild=22;this.trail=[];game.explode(this.x,this.y,24,'#80e8ff',this);game.emit('escortLost',{role:this.role});}return true;}
 protect(game,damage){if(this.role!=='assault'||this.hp<=0||this.invul>0||distance(this,game.player)>65||this.cooldown>.5)return false;this.hurt(damage,game);this.cooldown=2;game.player.invul=Math.max(game.player.invul,.35);game.emit('escortProtect',{role:this.role});return true;}
 absorb(game){if(this.role!=='guardian'||this.charges<=0)return false;this.charges--;this.flash=.35;game.player.guardianFlash=.35;game.player.invul=Math.max(game.player.invul,.7);game.rings.push({x:game.player.x,y:game.player.y,r:0,max:46,life:.35,total:.35,color:'#81ffd8'});game.emit('guardianBlock',{charges:this.charges});return true;}
}
