// Shared contacts for pilot and hostile hulls. Scenic rocks do not participate.
export const ROCK_IMPACT=Object.freeze({cooldown:.30,releaseGap:3,releaseRadii:1,minClosing:25,restitution:.65,breakRetention:.85,damageThreshold:1.25});
export const rockKey=r=>r.rockId??'field:'+r.x+':'+r.y;
export function rockMaxHp(r){return Math.round(100*(r.r/22)**2);}
export function rockState(game,rock){
 const state=game.rockDamage?.get(rockKey(rock));
 return {hp:state?.hp??rockMaxHp(rock),maxHp:rockMaxHp(rock)};
}
export function isBrokenRock(game,rock){return game.rockDamage?.get(rockKey(rock))?.hp===0;}
export function impactDamage(closing,cruise,maxHp){
 const ratio=closing/Math.max(1,cruise);
 // Square of normal impact speed, normalized to one quarter HP at cruise
 // for the smallest field rock. Cap damage at the rock's maximum HP.
 const direct=Math.max(0,Math.min(1,(ratio-1)/.65));
 return Math.min(maxHp,Math.max(1,Math.round(25*ratio*ratio+maxHp*direct)));
}
// Shared HP ledger and event contract, used by contact and mining equipment.
export function damageRock(game,rock,amount,detail={}){
 if(rock.collidable===false||isBrokenRock(game,rock)||!game.asteroids.includes(rock)||!(amount>0))return false;
 const ledger=game.rockDamage??=new Map(),id=rockKey(rock),state=rockState(game,rock);
 const loss=Math.min(state.hp,Math.max(1,Math.round(amount)));
 rock.hp=state.hp-loss;rock.maxHp=state.maxHp;
 const previous=ledger.get(id);
 ledger.set(id,{hp:rock.hp,lastImpact:detail.source==='laser'?previous?.lastImpact:game.time});
 const event={rockId:id,x:rock.x,y:rock.y,r:rock.r,hp:rock.hp,maxHp:rock.maxHp,damage:loss,...detail};
 game.emit('rock:impact',event);
 if(rock.hp===0)game.emit('rock:break',event);
 return rock.hp===0;
}
export function playerRockContacts(game){game.rockContacts=hullRockContacts(game,game.player,game.rockContacts,game.ship.speed);}
export function enemyRockContacts(game,body){
 const contacts=game.enemyRockContacts??=new WeakMap();
 contacts.set(body,hullRockContacts(game,body,contacts.get(body),body.speed||game.ship.speed,'enemy'));
}
function hullRockContacts(game,p,previous=new Set(),cruise,owner='player'){
 const next=new Set();
 const damage=game.rockDamage??=new Map();let removed=false;
 for(const rock of game.asteroids){
  if(rock.collidable===false)continue;
  if(isBrokenRock(game,rock)){removed=true;continue;}
  const id=rockKey(rock),dx=p.x-rock.x,dy=p.y-rock.y,d=Math.hypot(dx,dy),sum=(p.bodyR||p.r)+rock.r;
  // A bounce or one-pixel separation is not a new approach. Rearm only
  // after clearing an entire combined collision radius beyond the surface.
  const releaseGap=Math.max(ROCK_IMPACT.releaseGap,sum*ROCK_IMPACT.releaseRadii);
  if(d>sum+releaseGap)continue;
  const latched=previous.has(id);
  if(latched)next.add(id);
  if(d>=sum)continue;
  const speed=Math.hypot(p.vx||0,p.vy||0);
  const nx=d>1e-8?dx/d:speed?-(p.vx||0)/speed:1,ny=d>1e-8?dy/d:speed?-(p.vy||0)/speed:0;
  const normal=(p.vx||0)*nx+(p.vy||0)*ny,closing=Math.max(0,-normal);
  const state=rockState(game,rock),last=damage.get(id)?.lastImpact??-Infinity;
  let broken=false;
  if(closing>=ROCK_IMPACT.minClosing&&!latched){
   next.add(id);
   if(game.time-last>=ROCK_IMPACT.cooldown){
    broken=damageRock(game,rock,impactDamage(closing,cruise,state.maxHp),{source:'collision',owner,closingSpeed:closing,nx,ny});
    if(broken)removed=true;
    // Only above cruise, small capped damage through the existing protection pipeline.
    const incoming=Math.min(3,Math.max(0,Math.ceil(closing/cruise-ROCK_IMPACT.damageThreshold)));
    if(incoming>0){
     if(owner==='player')game.hurt(incoming,'asteroid',{x:rock.x,y:rock.y});
     else if(p===game.boss)game.damageBoss(incoming);
     else game.damageEnemy(p,incoming);
    }
   }
  }
  if(broken){
   // Continue through the fragmented rock with a small loss of normal speed.
   p.vx+=nx*closing*(1-ROCK_IMPACT.breakRetention);
   p.vy+=ny*closing*(1-ROCK_IMPACT.breakRetention);
  }else{
   // Correct penetration, reflect only the normal component. Drift is untouched.
   const offset=sum-d+.01;p.x+=nx*offset;p.y+=ny*offset;
   // First approach rebounds; persistent contact projects only the
   // inward normal velocity out, letting steering slide along the surface.
   if(closing>0){const impulse=closing*(1+(latched?0:ROCK_IMPACT.restitution));p.vx+=nx*impulse;p.vy+=ny*impulse;}
  }
  if(game.state!=='playing'||p.dead||p.hp<=0)break;
 }
 // Remove before subsequent enemy, projectile and loot queries in this tick.
 if(removed)game.asteroids=game.asteroids.filter(r=>!isBrokenRock(game,r));
 return next;
}
