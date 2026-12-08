import {rockState,isBrokenRock,enemyRockContacts} from './asteroid-impact.mjs';
import {hash,seeded} from './agents/shared/index.mjs';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function avoidance(ship,game,{includePlayer=true}={}){let x=0,y=0;const obstacles=[...game.asteroids,...game.enemies.filter(e=>!e.dead),...game.escorts.filter(e=>e.role==='assault'&&e.hp>0)];if(includePlayer)obstacles.push(game.player);if(game.boss)obstacles.push(game.boss);for(const o of obstacles){if(o===ship)continue;const dx=ship.x-o.x,dy=ship.y-o.y,d=Math.hypot(dx,dy),safe=(ship.r||9)+(o.r||12)+34;if(d<safe){const force=(1-d/safe)*3.4,a=d>.01?Math.atan2(dy,dx):((ship.id||1)*2.4);x+=Math.cos(a)*force;y+=Math.sin(a)*force;}}return {x,y};}

export function flightThrust(body,heading,speed,dashing,dt,grip=1,braking=false){
 const cx=Math.cos(heading),sy=Math.sin(heading),vx=body.vx||0,vy=body.vy||0;
 const forward=vx*cx+vy*sy, lateral=-vx*sy+vy*cx;
 const limit=(x,max)=>Math.max(-max,Math.min(max,x));
 const brakingActive=braking&&!dashing;
 // Rear drive should not add a new velocity while the ship is still sliding broadside.
 const slip=Math.abs(lateral)/Math.max(1,speed);
 const reverseAmount=Math.max(0,Math.min(1,(.62-slip)/.30));
 const brakeTrim=Math.max(0,Math.min(1,(slip-.41)/.39));
 const target=brakingActive?-speed*.32*reverseAmount:speed;
 // Thrust turns with the hull; momentum does not. Progressive lateral trim catches the slide
 // only after the new heading has enough drive, or when the remaining correction is small.
 const aligned=Math.max(0,Math.min(1,(forward/Math.max(1,speed)-.18)/.63));
 const nearLine=Math.max(0,1-Math.abs(lateral)/92);
 const forwardForce=dashing?8500:brakingActive?320:forward<0?365:forward<speed*.78?385:590;
 const steeringLoad=Math.min(.43,Math.abs(body.turnRate||0)*.084);
 const trimForce=dashing?8500:brakingActive?69+128*brakeTrim:(108+120*aligned+123*nearLine)*grip*(1-steeringLoad);
 const drive=forward+limit(target-forward,forwardForce*dt);
 const drift=lateral-limit(lateral,trimForce*dt);
 const correction=Math.max(0,(forward-target)/120,-forward/145,Math.abs(lateral)/395);
 body.retroLevel=brakingActive?Math.max(.18,Math.min(1,Math.max((forward-target)/100,brakeTrim*.64))):dashing?0:Math.min(.80,correction);
 body.trimLevel=Math.max(-1,Math.min(1,lateral/120));
 body.vx=cx*drive-sy*drift;body.vy=sy*drive+cx*drift;
 body.x+=body.vx*dt;body.y+=body.vy*dt;
}
export function aimHull(body,target,maxTurn,dt){
 const delta=Math.atan2(Math.sin(target-body.angle),Math.cos(target-body.angle));
 body.angle+=Math.max(-maxTurn*dt,Math.min(maxTurn*dt,delta));
}
export function thrust(body,vx,vy,acceleration,dt){
 const dx=vx-(body.vx||0),dy=vy-(body.vy||0);
 const fraction=Math.min(1,acceleration*dt/(Math.hypot(dx,dy)||1));
 body.vx=(body.vx||0)+dx*fraction;body.vy=(body.vy||0)+dy*fraction;
 body.x+=body.vx*dt;body.y+=body.vy*dt;
}
// Circles exchange normal momentum. Massive field rocks act as fixed terrain.
export function contact(a,b,fixed=false){
 const dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy),ra=a.bodyR||a.r,rb=b.bodyR||b.r,depth=ra+rb-d;
 if(depth<=0)return false;
 const nx=d?dx/d:1,ny=d?dy/d:0;
 const wa=1/(ra*ra),wb=fixed?0:1/(rb*rb),sum=wa+wb;
 const offset=(depth+.01)/sum;
 a.x+=nx*offset*wa;a.y+=ny*offset*wa;
 if(!fixed){b.x-=nx*offset*wb;b.y-=ny*offset*wb;}
 const approach=((a.vx||0)-(b.vx||0))*nx+((a.vy||0)-(b.vy||0))*ny;
 if(approach<0){
  const impulse=-1.48*approach/sum;
  a.vx=(a.vx||0)+nx*impulse*wa;a.vy=(a.vy||0)+ny*impulse*wa;
  if(!fixed){b.vx=(b.vx||0)-nx*impulse*wb;b.vy=(b.vy||0)-ny*impulse*wb;}
 }
 return true;
}
export function separate(ship,game){
 if(ship.role){for(const rock of game.asteroids)if(rock.collidable!==false)contact(ship,rock,true);}
 else enemyRockContacts(game,ship);
 for(const other of [game.player,...game.enemies,...game.escorts,game.boss]){
  if(!other||other===ship||other.dead||other.hp<=0||other.warning>0||other.role&&other.role!=='assault')continue;
  contact(ship,other);
 }
}
export function refreshAsteroids(game){
 const p=game.player,cx=Math.floor(p.x/700),cy=Math.floor(p.y/700),key=cx+':'+cy;
 if(game.asteroidCell===key)return;
 game.asteroidCell=key;const rocks=[];
 const add=rock=>{if(distance(p,rock)>125&&!isBrokenRock(game,rock))rocks.push({...rock,...rockState(game,rock)});};
 for(let x=cx-1;x<=cx+1;x++)for(let y=cy-1;y<=cy+1;y++){
  const random=seeded(hash('d1-rock:'+x+':'+y));
  const primary={x:x*700+100+random()*500,y:y*700+100+random()*500,r:22+random()*18,seed:hash(x+':'+y),layer:1,rockId:'field:'+x+':'+y};
  add(primary);
  // An independent cell seed keeps the old anchors and broken-rock saves stable.
  const seed=hash('d1-rock-companion:'+x+':'+y),variant=seeded(seed);
  const px=x*700+42+variant()*27,py=y*700+205+variant()*300,r=24+variant()*16;
  const companion={x:px,y:py,r,seed,layer:1,rockId:'field:'+x+':'+y+':b'};
  // Cells leave over 80 px between hulls, including across their boundaries.
  if(distance(primary,companion)>primary.r+r+36)add(companion);
 }
 game.asteroids=rocks;
}
