import {dockTarget,wingTarget} from './orbital-defense.mjs';
import {avoidance,separate,thrust,aimHull} from './navigation.mjs';
const TAU=Math.PI*2,distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function evolveEnemy(game,e,variant){const policy=game.agentPolicy||{healthScale:1,damageScale:1};e.variant=variant;const challenge=Math.max(game.stage,Math.floor(game.time/55)),tier=e.type==='tank'?3:challenge>=1&&(e.type==='gunner'||e.id%5===0)?2:1;e.tier=tier;e.value=Math.round(e.value*(1+(tier-1)*.45));e.hp=Math.round(e.hp*(1+(tier-1)*.18));e.weapon=variant?.weapon||({scout:'bolt',hunter:'missile',gunner:'fan',tank:'grenade'}[e.type]);e.movement=variant?.movement||'pursuit';e.geometry=variant?.geometry||'rail';e.speed*=variant?.speed||1;e.maxHp=e.hp=Math.round(e.hp*(variant?.hp||1)*policy.healthScale);e.warning=Math.max(.9,variant?.warning||.9);e.fire=1.05+game.random()*.5;e.projectileDamage=Math.min(32,(variant?.damage||14)*policy.damageScale);e.carrier=e.id%(policy.carrierEvery||5)===0;e.lineage=game.maestro?.memoria.current.enemyEvolution[e.type]?.level||0;}
export function moveEnemy(game,e,dt){const p=wingTarget(game,e)??dockTarget(game,e)??(game.decoy?{...game.player,...game.decoy}:game.player),dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;const lead=e.type==='hunter'?.6:.25,ix=dx+p.vx*lead,iy=dy+p.vy*lead,n=Math.hypot(ix,iy)||1;let sx=ix/n,sy=iy/n;const pursuitAngle=Math.atan2(dy,dx);e.aimAngle=pursuitAngle;const movement=e.movement;let keep=d<150?-1:d>310?1:.1;if(movement==='orbit'||e.type==='gunner'){keep=d<210?-1:d>340?1:0;sx=sx*keep+Math.cos(pursuitAngle+Math.PI/2)*.8;sy=sy*keep+Math.sin(pursuitAngle+Math.PI/2)*.8;}else{sx*=keep;sy*=keep;}if(movement==='sine'){sx+=Math.sin(e.age*2.4+e.id)*.6;sy+=Math.cos(e.age*2.4+e.id)*.6;}if(movement==='flank'){const side=e.id%2?1:-1;sx+=Math.cos(pursuitAngle+side*Math.PI/2)*.7;sy+=Math.sin(pursuitAngle+side*Math.PI/2)*.7;}if(e.type==='scout'&&p!==game.orbitalDock){
 const side=e.id%2?1:-1, pass=Math.sin(e.age*2.3+e.id);
 sx+=-dy/d*side*pass*1.5;sy+=dx/d*side*pass*1.5;
 if(d<125){sx-=dx/d;sy-=dy/d;}
 // Cross the pilot's firing line, then break away before the next pass.
 const forwardX=Math.cos(p.angle),forwardY=Math.sin(p.angle);
 const ahead=-dx*forwardX-dy*forwardY,lateral=-dx*forwardY+dy*forwardX;
 if(ahead>30&&ahead<270&&Math.abs(lateral)<38){
   const escape=lateral===0?side:-Math.sign(lateral);
   sx-=forwardY*escape;sy+=forwardX*escape;
 }
 }
 if(e.duelist&&e.age<4){
 const side=e.id%2?1:-1,forwardX=Math.cos(p.angle),forwardY=Math.sin(p.angle);
 sx=dx/d*.45-forwardY*side;sy=dy/d*.45+forwardX*side;
 }
 if(e.type==='hunter'&&d<175&&dx*Math.cos(e.angle)+dy*Math.sin(e.angle)<-.58*d&&-dx*Math.cos(p.angle)-dy*Math.sin(p.angle)>.67*d){
 const evade=e.id%2?1:-1;sx+=(-dx/d-dy/d*evade)*.8;sy+=(-dy/d+dx/d*evade)*.8;
 }
 if(e.courierEscort&&game.interceptMission?.courier&&!game.interceptMission.courier.dead){
  const courier=game.interceptMission.courier,lanes=Math.atan2(p.y-courier.y,p.x-courier.x);
  const axisX=Math.cos(lanes),axisY=Math.sin(lanes),sign=e.courierEscort;
  const ax=p.x-axisX*130-axisY*sign*150,ay=p.y-axisY*130+axisX*sign*150;
  const n=Math.max(120,Math.hypot(ax-e.x,ay-e.y));
  sx=sx*.43+(ax-e.x)/n*.82;sy=sy*.43+(ay-e.y)/n*.82;
 }
 if(e.leaderId!=null){
  const leader=game.enemies.find(other=>other.id===e.leaderId&&!other.dead);
  if(leader){
   const side=e.formationSide,back=e.formationDepth;
   const c=Math.cos(leader.angle),s=Math.sin(leader.angle);
   const dx=leader.x-c*back-s*side-e.x,dy=leader.y-s*back+c*side-e.y;
   const gap=Math.hypot(dx,dy);
   const weight=Math.min(.90,gap/125);
   sx=sx*(1-weight)+dx/Math.max(1,gap)*weight;
   sy=sy*(1-weight)+dy/Math.max(1,gap)*weight;
  }else delete e.leaderId;
 }
 if(e.squad){
  const s=e.squad,forming=game.time<s.started+2.7;
  const phase=(game.time-s.started-2.7+9)%6;
  // A shared battle axis assigns distinct lanes; outer ships cross or sweep instead of piling on the leader.
  const spread=s.pattern==='pincer'?.46:s.pattern==='arc'?.34:.24;
  const bearing=s.heading+s.slot*spread+(forming?0:Math.sign(s.slot)*Math.sin(phase*Math.PI/3)*.20);
  const depth=forming?Math.min(285,Math.max(145,Math.min(game.view.w,game.view.h)*.40)):phase<2.3?155:245;
  const radius=depth+(s.pattern==='wedge'?Math.abs(s.slot)*38:s.slot%2===0?38:0);
  const tx=p.x+Math.cos(bearing)*radius-e.x,ty=p.y+Math.sin(bearing)*radius-e.y,gap=Math.hypot(tx,ty);
  const gain=Math.min(1,gap/105),weight=forming?.88:.62;
  sx=sx*(1-weight)+tx/Math.max(1,gap)*weight*gain;
  sy=sy*(1-weight)+ty/Math.max(1,gap)*weight*gain;
 }
 if(e.reformRank!=null){
  const side=e.id%2?1:-1,tx=-dy/d*side,ty=dx/d*side;
  if(movement==='standoff'){const drift=Math.sin(e.age*1.6);sx=dx/d*(d<330?-1:d>410?1:.15)+tx*drift*.68;sy=dy/d*(d<330?-1:d>410?1:.15)+ty*drift*.68;}
  else if(movement==='crosscut'){const cut=Math.sin(e.age*1.8);sx=dx/d*.31+tx*cut*.94;sy=dy/d*.31+ty*cut*.94;}
  else if(movement==='guard'){sx=dx/d*(d>250?.82:-.24)+tx*.29;sy=dy/d*(d>250?.82:-.24)+ty*.29;}
 }
 const avoid=avoidance(e,game);sx+=avoid.x;sy+=avoid.y;const len=Math.max(1,Math.hypot(sx,sy)),slow=e.slow>0?.55:1,speed=Math.min(220,e.speed*game.rules.speed)*slow;// Light attackers fly an intercept alongside the pilot before breaking away.
 const lightHull=e.type==='scout'||e.type==='hunter';
 const intercept=lightHull && !e.duelist ? .5 : lightHull ? .36 : .16;
 const follow=Math.min(1,245/Math.max(1,Math.hypot(p.vx,p.vy)));
 const vx=sx/len*speed+p.vx*intercept*follow,vy=sy/len*speed+p.vy*intercept*follow;
 const previousSpeed=Math.hypot(e.vx||0,e.vy||0),wanted=Math.hypot(vx,vy);
 const motionDot=((e.vx||0)*vx+(e.vy||0)*vy)/Math.max(1,previousSpeed*wanted);
 const turnThrust=lightHull&&previousSpeed>65&&motionDot<.64;
 thrust(e,vx,vy,e.type==='scout'?(turnThrust?475:875):e.type==='hunter'&&turnThrust?385:540,dt);
 separate(e,game);const light=e.type==='scout'||e.type==='hunter';const course=Math.hypot(e.vx,e.vy)>12?Math.atan2(e.vy,e.vx):pursuitAngle;aimHull(e,light?course:pursuitAngle,light?4.8:2.45,dt);}
export function attackEnemy(game,e){const p=game.decoy?{...game.player,...game.decoy}:game.player,d=distance(p,e);const v=e.variant;
 const wing=wingTarget(game,e);
 if(wing){
  const gap=distance(e,wing),lead=Math.min(game.difficulty==='ace'?.65:game.difficulty==='cadet'?.25:.5,gap/310*.55);
  const a=Math.atan2(wing.y+(wing.vy||0)*lead-e.y,wing.x+(wing.vx||0)*lead-e.x);e.aimAngle=a;
  if(gap<440&&gap>60&&e.fire<=0&&game.hostile.length<20){
   game.fireHostile(e.x+Math.cos(a)*e.r,e.y+Math.sin(a)*e.r,a,310,3,'bullet',7).forWing=wing.slot;e.fire=2.05;game.emit('enemyShot');
  }
  return;
 }
 const station=dockTarget(game,e);
 if(station){
  const gap=distance(e,station),a=Math.atan2(station.y-e.y,station.x-e.x);e.aimAngle=a;
  if(gap<440&&gap>77&&e.fire<=0&&game.hostile.length<20){
   const x=e.x+Math.cos(a)*e.r,y=e.y+Math.sin(a)*e.r;
   game.fireHostile(x,y,a,295,3,'bullet',7).forDock=true;e.fire=2.05;game.emit('enemyShot');
  }
  return;
 }
 const baseSpeed=Math.max(292,Math.min(398,(v?.shotSpeed||165)*1.85));
 const speed=baseSpeed*(1+.18*game.director.intensity);
 const lead=Math.min(.48,d/(speed*game.rules.speed)*.36),a=Math.atan2(p.y+p.vy*lead-e.y,p.x+p.vx*lead-e.x),damage=e.type==='scout'?Math.min(3,e.projectileDamage):e.projectileDamage;
 e.aimAngle=a;
 // The attacker must have room on the playfield for its pre-shot muzzle light.
 const dx=e.x-game.player.x,dy=e.y-game.player.y;
 if(!e.courierEscort&&(Math.abs(dx)>game.view.w*.46 || dy < -game.view.h*.44 || dy>game.view.h*.36)){
  e.fire=Math.max(e.fire,.65);return;
 }
 if(e.fire>0||d>600||d<85||e.squad&&game.time<e.squad.fireAt)return;
 const volley=e.weapon==='fan'?3:v?.burst===2?2:1;
 if(e.weapon!=='grenade' && game.hostile.length+volley>4+Math.floor(12*game.director.intensity)){
   e.fire=.25+game.random()*.25;
   return;
 }
 const muzzleX=e.x+Math.cos(a)*e.r,muzzleY=e.y+Math.sin(a)*e.r;
 if(e.weapon==='beam'){
  if(game.beams.length<4){game.beams.push({x:muzzleX,y:muzzleY,angle:a,warning:1.16,active:.34,length:560,width:6,hit:false,life:1.50,damage});game.emit('laserCharge');}
 }
 else if(e.weapon==='grenade'){if(game.bombs.length<20){const ga=a+(e.id%2?.2:-.2);game.bombs.push({x:e.x+Math.cos(ga)*22,y:e.y+Math.sin(ga)*22,vx:Math.cos(ga)*75,vy:Math.sin(ga)*75,r:92,bodyR:9,fuse:8,total:8,primed:false,damage});game.emit('bomb');}}
 else if(e.weapon==='missile'){game.fireHostile(muzzleX,muzzleY,a,speed*.92,4,'missile',damage);game.emit('missile');}
 else if(e.weapon==='fan'){for(let k=-1;k<=1;k++)game.fireHostile(muzzleX,muzzleY,a+k*.26,speed,3,'bullet',damage);game.emit('enemyShot');}
 else{game.fireHostile(muzzleX,muzzleY,a,speed,3,'bullet',damage);if(v?.burst===2)game.fireHostile(muzzleX,muzzleY,a+.18,speed*.9,3,'bullet',damage);game.emit('enemyShot');}
 e.fire=Math.max(1.8,(v?.cooldown||3)*game.director.fireScale);}
export function primeGrenade(game,bomb){if(bomb.primed)return false;bomb.primed=true;bomb.total=bomb.fuse=Math.min(.85,bomb.fuse);bomb.vx??=0;bomb.vy??=0;game.emit('grenadePrimed',{x:bomb.x,y:bomb.y});return true;}
export function detonateGrenade(game,bomb){game.rings.push({x:bomb.x,y:bomb.y,r:0,max:bomb.r,life:.5,total:.5,color:'#ff9858'});game.explode(bomb.x,bomb.y,40,'#ff9858');for(const e of game.enemies)if(!e.dead&&distance(e,bomb)<bomb.r+e.r)game.damageEnemy(e,65);if(distance(game.player,bomb)<bomb.r+game.player.r)game.hurt(bomb.damage||28,'grenade',bomb);for(let i=0;i<8;i++)game.fireHostile(bomb.x,bomb.y,i*TAU/8,130,2,'bullet',Math.min(12,bomb.damage||12));game.emit('bombBurst');}
