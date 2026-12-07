import {damageRock,isBrokenRock,rockKey,rockState} from './asteroid-impact.mjs';
// Candidate calibration: local equipment, no global targeting or hull steering.
export const ROCK_LASER=Object.freeze({charge:.24,range:320,cone:Math.PI/9,playerCooldown:1.6,enemyCooldown:2.8,beamLife:.23});
const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const eligible=(g,r)=>r.collidable!==false&&!isBrokenRock(g,r);
const muzzle=(b)=>({x:b.x+Math.cos(b.angle)*(b.r||12),y:b.y+Math.sin(b.angle)*(b.r||12)});
export function rayRock(origin,angle,range,rocks,game){
 const ux=Math.cos(angle),uy=Math.sin(angle);let hit=null,best=range;
 for(const r of rocks){
  if(!eligible(game,r))continue;
  const dx=r.x-origin.x,dy=r.y-origin.y,along=dx*ux+dy*uy,perp=dx*uy-dy*ux;
  if(Math.abs(perp)>r.r)continue;
  const half=Math.sqrt(Math.max(0,r.r*r.r-perp*perp));
  if(along+half<0)continue;
  const t=Math.max(0,along-half);
  if(t<=best){best=t;hit=r;}
 }
 return {rock:hit,distance:best,x:origin.x+ux*best,y:origin.y+uy*best};
}
export function predictRock(game,body){
 const o=muzzle(body),t=ROCK_LASER.charge;
 const future={x:o.x+(body.vx||0)*t,y:o.y+(body.vy||0)*t};
 let best=null;
 for(const r of game.asteroids){
  if(!eligible(game,r))continue;
  const dx=r.x-future.x,dy=r.y-future.y,d=Math.hypot(dx,dy);
  if(d<=r.r||d>ROCK_LASER.range+r.r)continue;
  const angle=Math.atan2(dy,dx);
  if(Math.abs(delta(angle,body.angle))>ROCK_LASER.cone)continue;
  // Only rocks on the current forward path, not distant off-axis targets.
  if((r.x-o.x)*Math.cos(body.angle)+(r.y-o.y)*Math.sin(body.angle)<=0)continue;
  if(!best||d<best.distance)best={rockId:rockKey(r),x:r.x,y:r.y,r:r.r,origin:future,angle,distance:d};
 }
 return best;
}
export class RockLaser{
 constructor(){this.acquired=false;this.pickup=null;this.nextPickup=1;this.player={ready:0,charge:null};this.enemies=new Map();this.beams=[];}
 updatePlayer(game){
  this.beams=this.beams.filter(b=>b.until>game.time);
  const p=game.player;
  if(!this.acquired){
   if(this.pickup&&Math.hypot(p.x-this.pickup.x,p.y-this.pickup.y)<=p.r+18){
    this.acquired=true;this.pickup=null;game.emit('rockLaser:acquired');return;
   }
   if(this.pickup&&game.time>=this.pickup.until){this.pickup=null;this.nextPickup=game.time+1;}
   if(!this.pickup&&game.time>=this.nextPickup){
    const speed=Math.hypot(p.vx,p.vy),a=speed>35?Math.atan2(p.vy,p.vx):p.angle;
    this.pickup={x:p.x+Math.cos(a)*100,y:p.y+Math.sin(a)*100,until:game.time+7};
   }
   return;
  }
  this.step(game,p,this.player,'player');
 }
 updateEnemies(game){
  if(game.mode==='flight')return;
  const alive=new Set();
  for(const e of game.enemies){
   if(e.dead||e.hp<=0||e.id%3!==1)continue;
   alive.add(e.id);
   if(e.warning>0)continue;
   let state=this.enemies.get(e.id);
   if(!state){state={ready:game.time+.3,charge:null};this.enemies.set(e.id,state);}
   this.step(game,e,state,'enemy');
  }
  for(const id of this.enemies.keys())if(!alive.has(id))this.enemies.delete(id);
 }
 step(game,body,state,owner){
  if(state.charge){
   if(game.time<state.charge.fireAt)return;
   const charge=state.charge;state.charge=null;
   state.ready=game.time+(owner==='player'?ROCK_LASER.playerCooldown:ROCK_LASER.enemyCooldown);
   // No firing behind the hull after steering, no tracking during charge.
   if(Math.abs(delta(charge.angle,body.angle))>ROCK_LASER.cone)return;
   const origin=muzzle(body),hit=rayRock(origin,charge.angle,ROCK_LASER.range,game.asteroids,game);
   this.beams.push({owner,x:origin.x,y:origin.y,tx:hit.x,ty:hit.y,until:game.time+ROCK_LASER.beamLife});
   if(this.beams.length>24)this.beams.splice(0,this.beams.length-24);
   game.emit('rockLaser:shot',{owner,hit:!!hit.rock});
   if(hit.rock){
    const r=hit.rock,broken=damageRock(game,r,rockState(game,r).hp,{source:'laser',owner,closingSpeed:0,contactX:hit.x,contactY:hit.y,nx:Math.cos(charge.angle)*-1,ny:Math.sin(charge.angle)*-1});
    if(broken)game.asteroids=game.asteroids.filter(a=>a!==r);
   }
   return;
  }
  if(game.time<state.ready)return;
  const prediction=predictRock(game,body);
  if(prediction)state.charge={...prediction,fireAt:game.time+ROCK_LASER.charge};
 }
}
