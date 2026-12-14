import {hash,seeded} from './agents/shared/index.mjs';
// Shared contacts for pilot and hostile hulls. Scenic rocks do not participate.
export const ROCK_IMPACT=Object.freeze({breakRetention:.85,damageThreshold:1.25,contactCooldown:.28});
export const rockKey=r=>r.rockId??'field:'+r.x+':'+r.y;
export function rockMaxHp(r){return Math.round(100*(r.r/22)**2);}
export function rockState(game,rock){
 const state=rock.shower?rock:game.rockDamage?.get(rockKey(rock));
 return {hp:state?.hp??rockMaxHp(rock),maxHp:rockMaxHp(rock)};
}
export function isBrokenRock(game,rock){return rock.shower?rock.hp===0:game.rockDamage?.get(rockKey(rock))?.hp===0;}
// Shared HP ledger and event contract, used by contact and mining equipment.
export function damageRock(game,rock,amount,detail={}){
 if(game.reform&&detail.source==='shot')return false;
 if(rock.collidable===false||isBrokenRock(game,rock)||!game.asteroids.includes(rock)||!(amount>0))return false;
 const ledger=game.rockDamage??=new Map(),id=rockKey(rock),state=rockState(game,rock);
 const collision=detail.source==='collision',floor=collision&&rock.r>=30&&!detail.shatterOnSecond?1:0;
 const loss=Math.min(Math.max(0,state.hp-floor),Math.max(1,Math.round(amount)));
 rock.hp=state.hp-loss;rock.maxHp=state.maxHp;
 const previous=ledger.get(id);
 if(collision)rock.lastImpact=game.time;
 if(!rock.shower)ledger.set(id,{hp:rock.hp,lastImpact:collision?game.time:previous?.lastImpact});
 const event={rockId:id,x:rock.x,y:rock.y,r:rock.r,hp:rock.hp,maxHp:rock.maxHp,damage:loss,...detail};
 game.emit('rock:impact',event);
 if(rock.hp===0){
   game.emit('rock:break',event);
   if(detail.owner==='player'&&['laser','shot','collision','cable'].includes(detail.source)&&(rock.oreRoll??seeded(hash('ore:'+id))())<.38)game.rewards?.drop(game,rock.x,rock.y,'ore',Math.max(1,Math.min(5,Math.round(rock.r/22))));
 }
 return rock.hp===0;
}
export function playerRockContacts(game){hullRockContacts(game,game.player,game.ship.speed);}
export function enemyRockContacts(game,body){hullRockContacts(game,body,body.speed||game.ship.speed,'enemy');}
function hullRockContacts(game,p,cruise,owner='player'){
 let removed=false;
 for(const rock of game.asteroids){
  if(rock.collidable===false)continue;
  if(isBrokenRock(game,rock)){removed=true;continue;}
  const dx=p.x-rock.x,dy=p.y-rock.y,d=Math.hypot(dx,dy),hullR=p.bodyR||p.r,sum=hullR+rock.r;
  if(d>sum)continue;
  const vx=p.vx||0,vy=p.vy||0,speed=Math.hypot(vx,vy);
  const nx=d>1e-8?dx/d:speed?-vx/speed:1,ny=d>1e-8?dy/d:speed?-vy/speed:0;
  const closing=-((vx-(rock.vx||0))*nx+(vy-(rock.vy||0))*ny);
  if(closing>1e-7){
   const state=rockState(game,rock);
   const large=rock.r>=30, v9Heavy=!!game.reform&&large&&owner==='player';
   const distinct=game.v9HeavyContacts??=(new Map());
   const hits=distinct.get(rockKey(rock))||0;
   const credible=closing>=Math.max(16,cruise*.15);
   const damage=v9Heavy?(hits>=1?state.hp:Math.min(state.hp-1,Math.round(state.maxHp*.51))):large?Math.min(Math.max(1,Math.round(state.maxHp*.45)),Math.max(1,Math.round(closing*1.2))):state.hp;
   const lastImpact=rock.shower?rock.lastImpact:game.rockDamage?.get(rockKey(rock))?.lastImpact;
   const fresh=!large||lastImpact===undefined||game.time-lastImpact>=ROCK_IMPACT.contactCooldown;
   const counted=fresh&&(!v9Heavy||credible);
   const broken=counted&&damageRock(game,rock,damage,{source:'collision',owner,shatterOnSecond:v9Heavy&&hits>=1,closingSpeed:closing,nx,ny,hullX:p.x,hullY:p.y,hullR,hullVx:vx,hullVy:vy});
   if(v9Heavy&&counted&&!broken&&damage>0)distinct.set(rockKey(rock),hits+1);
   if(broken){removed=true;distinct.delete(rockKey(rock));}
   // Normal impulse changes trajectory; no snapping of heading or steering input.
   const impulse=closing*(broken?(1-ROCK_IMPACT.breakRetention):1.08);
   p.vx+=nx*impulse;p.vy+=ny*impulse;
   if(owner==='player'&&!broken)game.noteFlightCollision?.(impulse);
   if(!broken){const offset=Math.max(0,sum-d+.02);p.x+=nx*offset;p.y+=ny*offset;}
   if(rock.shower&&!broken){const massRatio=Math.min(.65,(hullR/rock.r)**2);rock.vx-=nx*impulse*massRatio;rock.vy-=ny*impulse*massRatio;}
   {
    const legacyDamage=Math.ceil(closing/Math.max(1,cruise)-ROCK_IMPACT.damageThreshold);
    const incoming=Math.min(3,Math.max(v9Heavy&&counted?1:0,legacyDamage));
    if(fresh&&incoming>0){
     if(owner==='player')game.hurt(incoming,'asteroid',{x:rock.x,y:rock.y});
     else if(p===game.boss)game.damageBoss(incoming);
     else game.damageEnemy(p,incoming);
    }
   }
  }else if(d<sum){
   const offset=sum-d+.01;p.x+=nx*offset;p.y+=ny*offset;
  }
  if(game.state!=='playing'||p.dead||p.hp<=0)break;
 }
 if(removed)game.asteroids=game.asteroids.filter(r=>!isBrokenRock(game,r));
}
