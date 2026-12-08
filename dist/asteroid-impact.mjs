// Shared contacts for pilot and hostile hulls. Scenic rocks do not participate.
export const ROCK_IMPACT=Object.freeze({breakRetention:.85,damageThreshold:1.25});
export const rockKey=r=>r.rockId??'field:'+r.x+':'+r.y;
export function rockMaxHp(r){return Math.round(100*(r.r/22)**2);}
export function rockState(game,rock){
 const state=game.rockDamage?.get(rockKey(rock));
 return {hp:state?.hp??rockMaxHp(rock),maxHp:rockMaxHp(rock)};
}
export function isBrokenRock(game,rock){return game.rockDamage?.get(rockKey(rock))?.hp===0;}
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
 if(rock.hp===0){
   game.emit('rock:break',event);
   if(detail.owner==='player'&&detail.source==='laser')game.rewards?.drop(game,rock.x,rock.y,'ore',Math.max(1,Math.min(5,Math.round(rock.r/22))));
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
  const closing=-(vx*nx+vy*ny);
  if(closing>1e-7){
   const state=rockState(game,rock);
   if(damageRock(game,rock,state.hp,{source:'collision',owner,closingSpeed:closing,nx,ny,hullX:p.x,hullY:p.y,hullR,hullVx:vx,hullVy:vy})){
    removed=true;
    p.vx+=nx*closing*(1-ROCK_IMPACT.breakRetention);
    p.vy+=ny*closing*(1-ROCK_IMPACT.breakRetention);
    const incoming=Math.min(3,Math.max(0,Math.ceil(closing/Math.max(1,cruise)-ROCK_IMPACT.damageThreshold)));
    if(incoming>0){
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
