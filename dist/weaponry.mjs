import {avoidance,separate} from './navigation.mjs';
const TAU=Math.PI*2,distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function evolveEnemy(game,e,variant){const policy=game.agentPolicy||{healthScale:1,damageScale:1};e.variant=variant;const challenge=Math.max(game.stage,Math.floor(game.time/55)),tier=e.type==='tank'?3:challenge>=1&&(e.type==='gunner'||e.id%5===0)?2:1;e.tier=tier;e.value=Math.round(e.value*(1+(tier-1)*.45));e.hp=Math.round(e.hp*(1+(tier-1)*.18));e.weapon=variant?.weapon||({scout:'bolt',hunter:'missile',gunner:'fan',tank:'grenade'}[e.type]);e.movement=variant?.movement||'pursuit';e.geometry=variant?.geometry||'rail';e.speed*=variant?.speed||1;e.maxHp=e.hp=Math.round(e.hp*(variant?.hp||1)*policy.healthScale);e.warning=Math.max(.9,variant?.warning||.9);e.fire=1.05+game.random()*.5;e.projectileDamage=Math.min(32,(variant?.damage||14)*policy.damageScale);e.carrier=e.id%(policy.carrierEvery||5)===0;e.lineage=game.maestro?.memoria.current.enemyEvolution[e.type]?.level||0;}
export function moveEnemy(game,e,dt){const p=game.player,dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;const lead=e.type==='hunter'?.6:.25,ix=dx+p.vx*lead,iy=dy+p.vy*lead,n=Math.hypot(ix,iy)||1;let sx=ix/n,sy=iy/n;e.angle=Math.atan2(dy,dx);const movement=e.movement;let keep=d<150?-1:d>310?1:.1;if(movement==='orbit'||e.type==='gunner'){keep=d<210?-1:d>340?1:0;sx=sx*keep+Math.cos(e.angle+Math.PI/2)*.8;sy=sy*keep+Math.sin(e.angle+Math.PI/2)*.8;}else{sx*=keep;sy*=keep;}if(movement==='sine'){sx+=Math.sin(e.age*2.4+e.id)*.6;sy+=Math.cos(e.age*2.4+e.id)*.6;}if(movement==='flank'){const side=e.id%2?1:-1;sx+=Math.cos(e.angle+side*Math.PI/2)*.7;sy+=Math.sin(e.angle+side*Math.PI/2)*.7;}const avoid=avoidance(e,game);sx+=avoid.x;sy+=avoid.y;const len=Math.max(1,Math.hypot(sx,sy)),slow=e.slow>0?.55:1,speed=Math.min(220,e.speed*game.rules.speed)*slow;e.vx=sx/len*speed;e.vy=sy/len*speed;e.x+=e.vx*dt;e.y+=e.vy*dt;separate(e,game);}
export function attackEnemy(game,e){const p=game.player,d=distance(p,e);if(e.fire>0||d>600||d<85)return;const v=e.variant;
 const baseSpeed=Math.max(310,Math.min(420,(v?.shotSpeed||165)*1.95));
 const speed=baseSpeed*(1+.18*game.director.intensity);
 const volley=e.weapon==='fan'?3:v?.burst===2?2:1;
 if(e.weapon!=='grenade' && game.hostile.length+volley>4+Math.floor(12*game.director.intensity)){
   e.fire=.25+game.random()*.25;
   return;
 }
 const lead=Math.min(.55,d/(speed*game.rules.speed)*.45),a=Math.atan2(p.y+p.vy*lead-e.y,p.x+p.vx*lead-e.x),damage=e.projectileDamage;
 if(e.weapon==='grenade'){if(game.bombs.length<20){const ga=a+(e.id%2?.2:-.2);game.bombs.push({x:e.x+Math.cos(ga)*22,y:e.y+Math.sin(ga)*22,vx:Math.cos(ga)*75,vy:Math.sin(ga)*75,r:92,bodyR:9,fuse:8,total:8,primed:false,damage});game.emit('bomb');}}
 else if(e.weapon==='missile'){game.fireHostile(e.x,e.y,a,speed*.92,4,'missile',damage);game.emit('missile');}
 else if(e.weapon==='fan'){for(let k=-1;k<=1;k++)game.fireHostile(e.x,e.y,a+k*.26,speed,3,'bullet',damage);game.emit('enemyShot');}
 else{game.fireHostile(e.x,e.y,a,speed,3,'bullet',damage);if(v?.burst===2)game.fireHostile(e.x,e.y,a+.18,speed*.9,3,'bullet',damage);game.emit('enemyShot');}
 e.fire=Math.max(1.8,(v?.cooldown||3)*game.director.fireScale);}
export function primeGrenade(game,bomb){if(bomb.primed)return false;bomb.primed=true;bomb.total=bomb.fuse=.85;bomb.vx*=.3;bomb.vy*=.3;game.emit('grenadePrimed',{x:bomb.x,y:bomb.y});return true;}
export function detonateGrenade(game,bomb){game.rings.push({x:bomb.x,y:bomb.y,r:0,max:bomb.r,life:.5,total:.5,color:'#ff9858'});game.explode(bomb.x,bomb.y,40,'#ff9858');for(const e of game.enemies)if(!e.dead&&distance(e,bomb)<bomb.r+e.r)game.damageEnemy(e,65);if(distance(game.player,bomb)<bomb.r+game.player.r)game.hurt(bomb.damage||28,'grenade');for(let i=0;i<8;i++)game.fireHostile(bomb.x,bomb.y,i*TAU/8,130,2,'bullet',12);game.emit('bombBurst');}
