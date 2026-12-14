import {rockState,isBrokenRock,enemyRockContacts} from './asteroid-impact.mjs';
import {hash,seeded} from './agents/shared/index.mjs';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function avoidance(ship,game,{includePlayer=true}={}){let x=0,y=0;const obstacles=[...game.asteroids,...game.enemies.filter(e=>!e.dead),...game.escorts.filter(e=>e.role==='assault'&&e.hp>0)];if(includePlayer)obstacles.push(game.player);if(game.boss)obstacles.push(game.boss);for(const o of obstacles){if(o===ship)continue;const dx=ship.x-o.x,dy=ship.y-o.y,d=Math.hypot(dx,dy),safe=(ship.r||9)+(o.r||12)+34;if(d<safe){const force=(1-d/safe)*3.4,a=d>.01?Math.atan2(dy,dx):((ship.id||1)*2.4);x+=Math.cos(a)*force;y+=Math.sin(a)*force;}}return {x,y};}

export function flightThrust(body,heading,speed,dashing,dt,grip=1,braking=false,assist=false,reverseScale=1){
 const cx=Math.cos(heading),sy=Math.sin(heading),vx=body.vx||0,vy=body.vy||0;
 const forward=vx*cx+vy*sy,lateral=-vx*sy+vy*cx;
 const limit=(value,max)=>Math.max(-max,Math.min(max,value));
 const clamp01=x=>Math.max(0,Math.min(1,x));
 let axial=0,side=0;
 if(dashing){
  axial=limit(speed-forward,8500*dt);side=-limit(lateral,8500*dt);
 }else if(braking){
  const slip=Math.abs(lateral)/Math.max(1,speed);
  const trim=clamp01((slip-.41)/.39),reverse=clamp01((.62-slip)/.30);
  axial=limit(-speed*.32*reverse*Math.max(1,Math.min(1.4,reverseScale))-forward,320*dt);
  side=-limit(lateral,(69+128*trim)*grip*dt);
 }else{
  // Vacuum has no automatic trim. Limit engine power, not inherited velocity.
  const ceiling=speed*1.62;
  const driveLimit=Math.min(speed,Math.sqrt(Math.max(0,ceiling*ceiling-lateral*lateral)));
  const thrust=forward<0?365:forward<speed*.78?385:590;
  axial=Math.max(0,Math.min(driveLimit-forward,thrust*dt));
  // Flight computer: limited active RCS, not ambient friction or a velocity snap.
  // The unassisted physics contract remains available for deterministic comparisons.
  if(assist){
   const overspeed=forward-speed;
   if(overspeed>Math.max(2,speed*.035))axial=-Math.min(overspeed,overspeed*5*dt,1050*dt);
   side=-limit(lateral,Math.min(165*grip*dt,Math.abs(lateral)*3.2*grip*dt));
  }
 }
 body.retroLevel=!dashing&&(braking||assist)?clamp01(-axial/Math.max(.001,(braking?320:1050)*dt)):0;
 body.rcsLevel=!dashing&&(braking||assist)?limit(-side/Math.max(.001,(braking?197:165)*dt),1):0;
 body.trimLevel=limit(lateral/120,1);
 // Never reconstruct the original momentum from projections; rotate only the impulse.
 body.vx=vx+cx*axial-sy*side;body.vy=vy+sy*axial+cx*side;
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
  if(other===game.player){
   const vx=other.vx||0,vy=other.vy||0;
   if(contact(ship,other))game.noteFlightCollision?.(Math.hypot(other.vx-vx,other.vy-vy));
  }else contact(ship,other);
 }
}
export function refreshAsteroids(game){
 const p=game.player,cx=Math.floor(p.x/700),cy=Math.floor(p.y/700),key=cx+':'+cy;
 if(game.asteroidCell===key)return;
 game.asteroidCell=key;const rocks=[];
 const add=rock=>{if(distance(p,rock)>125&&!isBrokenRock(game,rock))rocks.push({...rock,...rockState(game,rock)});};
 for(let x=cx-1;x<=cx+1;x++)for(let y=cy-1;y<=cy+1;y++){
  const random=seeded(hash('d1-rock:'+x+':'+y));
  const primary={x:x*700+100+random()*500,y:y*700+100+random()*500,r:12+random()*16,seed:hash(x+':'+y),layer:1,rockId:'field:'+x+':'+y};
  add(primary);
  // An independent cell seed keeps the old anchors and broken-rock saves stable.
  const seed=hash('d1-rock-companion:'+x+':'+y),variant=seeded(seed);
  const px=x*700+42+variant()*27,py=y*700+205+variant()*300,r=15+variant()*13;
  const companion={x:px,y:py,r,seed,layer:1,rockId:'field:'+x+':'+y+':b'};
  // Cells leave over 80 px between hulls, including across their boundaries.
  if(distance(primary,companion)>primary.r+r+36)add(companion);
 }
 game.asteroids=rocks.concat(game.asteroids.filter(r=>r.shower&&r.life>0&&r.hp>0));
}
