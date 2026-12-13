import {thrust,separate,aimHull} from './navigation.mjs';
const CORE_BEAM_DODGE_WINDOW=.4;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function turretMount(b,side){
 const c=Math.cos(b.angle),s=Math.sin(b.angle);
 return {x:b.x+8*c-side*27*s,y:b.y+8*s+side*27*c};
}
function turretShot(game,b,side,angle,speed,r,kind,damage){
 const mount=turretMount(b,side);
 const beam=game.beams.find(ray=>ray.side===side && ray.life>0);
 const heading=beam?.angle??Math.atan2(game.player.y-mount.y,game.player.x-mount.x);
 game.fireHostile(mount.x+10*Math.cos(heading),mount.y+10*Math.sin(heading),heading+angle,speed,r,kind,damage);
}
export function createBoss(game,final=true){
 const p=game.player,variant=game.maestro?.variant('gunner'),position=game.entryPoint(p.angle,180),maxHp=(final?(game.extendedCampaign?5300:4000):1550)*game.rules.boss*(game.agentPolicy?.healthScale||1)*(variant?.hp||1);
 return {variant,fireScale:clamp((variant?.cooldown||3)/3,.8,1.2),projectileDamage:clamp((variant?.damage||18)*(game.agentPolicy?.damageScale||1),14,24),id:'boss',name:final&&game.extendedCampaign?'NÊMESIS · NAVE-MÃE INVASORA':final?'NÊMESIS · COMANDO':'NÊMESIS · NAVE DE ASSALTO',final,tier:3,x:position.x,y:position.y,r:final&&game.extendedCampaign?58:39,hp:maxHp,maxHp,phase:1,t:0,fire:1.6,missile:3.1,laser:4.5,summon:10,warning:2.5,angle:Math.atan2(p.y-position.y,p.x-position.x),turretAngle:p.angle+Math.PI,hit:0,trail:[],vx:0,vy:0};
}
export function updateBoss(game,b,dt){
 const p=game.player;b.t+=dt;b.hit=Math.max(0,b.hit-dt);b.warning-=dt;if(b.warning>0)return;
 // The hull flies its own intercept arc; its independent turrets track the pilot.
 const dx=p.x-b.x,dy=p.y-b.y,d=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx);
 const course=Math.sin(b.t*.42)>0?1:-1;
 const sweep=(b.variant?.movement==='flank'?134:104)+24*Math.sin(b.t*.77);
 const approach=clamp((d-260)*1.28,-145,215),match=d>420?.79:.48;
 const vx=p.vx*match+dx/d*approach-Math.sin(a)*sweep*course,vy=p.vy*match+dy/d*approach+Math.cos(a)*sweep*course;
 thrust(b,vx,vy,310,dt);separate(b,game);if(b.hp<=0)return;
 aimHull(b,Math.atan2(vy,vx),.82,dt);
 if(!b.trail.length||distance(b,b.trail[0])>9){b.trail.unshift({x:b.x,y:b.y});if(b.trail.length>24)b.trail.pop();}
 b.turretAngle=a;const pace=game.director.phase==='recovery'?.35:1;b.fire-=dt*pace;b.missile-=dt*pace;b.laser-=dt*pace;b.summon-=dt;
 if(d>760)return;
 if(b.fire<=0){const spread=b.variant?.weapon==='fan'&&b.phase>=2?2:1;for(let i=-spread;i<=spread;i++)turretShot(game,b,i<0?-1:1,i*.22,170,4,'bullet',b.projectileDamage);b.fire=(b.phase===3?1.7:2.25)*b.fireScale;game.emit('enemyShot');}
 if(b.missile<=0){for(const side of [-1,1])turretShot(game,b,side,side*.16,155,5,'missile',Math.max(22,b.projectileDamage));if(b.variant?.weapon==='grenade'&&b.phase>=2&&game.bombs.length<20){game.bombs.push({x:b.x,y:b.y,vx:Math.cos(a+.3)*75,vy:Math.sin(a+.3)*75,r:92,bodyR:9,fuse:8,total:8,primed:false,damage:26});}b.missile=b.phase>=2?4.2:5.6;game.emit('missile');}
 if(b.laser<=0&&game.beams.length<6){
   const sides=b.phase===3?[-1,1]:[b.t<8?-1:Math.sin(b.t)>0?1:-1];
   for(const side of sides){const {x,y}=turretMount(b,side);const aim=Math.atan2(p.y-y,p.x-x);game.beams.push({x,y,side,angle:aim,warning:1.05,active:.36,length:850,width:7,hit:false,life:1.41,lockWindow:b.final&&(game.coreMission?.phase==='battle'||game.escalation?.mother) ? CORE_BEAM_DODGE_WINDOW : undefined});}
   b.laser=b.phase===3?4.7:6.4;game.emit('laserCharge');
 }
 if(b.final&&b.summon<=0){const room=5-game.enemies.filter(e=>!e.dead).length;
  const count=Math.min(room,b.phase);
  for(let i=0;i<count;i++){
   const entry=game.entryPoint(a+Math.PI+(i-(count-1)/2)*.34,-55);
   game.spawnEnemy('hunter',entry.x,entry.y);
  }
  if(count>0)game.emit('enemyReinforcements',{count});b.summon=11;}
}
export function updateBeams(game,dt){
 const p=game.player;
 let justLocked=false;
 for(const beam of game.beams){beam.life-=dt;beam.warning-=dt;
   if(beam.side!=null){
    if(!game.boss||game.boss.hp<=0){beam.life=0;continue;}
    const mount=turretMount(game.boss,beam.side);
    const target=Math.atan2(p.y-mount.y,p.x-mount.x);
    const delta=Math.atan2(Math.sin(target-beam.angle),Math.cos(target-beam.angle));
    const step=dt*(beam.warning>0?1.55:.87);
    if(!beam.locked&&beam.lockWindow&&beam.warning<=beam.lockWindow){beam.locked=true;justLocked=true;}
    if(!beam.locked)beam.angle+=clamp(delta,-step,step);
    beam.x=mount.x+Math.cos(beam.angle)*10;
    beam.y=mount.y+Math.sin(beam.angle)*10;
   }
   if(beam.warning>0||beam.life<=0||beam.hit)continue;
   const dx=p.x-beam.x,dy=p.y-beam.y,along=dx*Math.cos(beam.angle)+dy*Math.sin(beam.angle),across=Math.abs(dx*Math.sin(beam.angle)-dy*Math.cos(beam.angle));
   if(along>0&&along<beam.length&&across<p.r+beam.width){beam.hit=true;game.hurt(beam.damage??30,'laser',beam);}
 }
 if(justLocked)game.emit('laserLock');
 game.beams=game.beams.filter(b=>b.life>0).slice(-6);
}
