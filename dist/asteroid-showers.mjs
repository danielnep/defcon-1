import {hash,seeded} from './agents/shared/index.mjs';
export const SHOWER_CAP=12;
export const SHOWER_LIFE=16;
const TAU=Math.PI*2;
export function showerRandom(seed,index){return seeded(hash('d1-shower:'+seed+':'+index));}
// Visual-only streams: finite analytic trajectories, no individual star particles or world colliders.
export function sceneryShower(time,layer,w,h,visit){
 const slot=Math.floor(time/(9+layer*3)),random=showerRandom('scenery:'+layer,slot);
 const interval=9+layer*3,age=time-slot*interval-1-random()*2;
 const angle=random()*TAU,dx=Math.cos(angle),dy=Math.sin(angle),count=3+Math.floor(random()*4);
 const span=Math.hypot(w,h)+160,velocity=span/5.5;
 for(let i=0;i<count;i++){
  const t=age-i*.18,offset=(random()-.5)*Math.min(w,h)*.55,r=(layer===0?2:5)+random()*(layer===0?5:15),sprite=Math.floor(random()*12);
  if(t<0||t>5.5)continue;
  visit(w*.5+dx*(t*velocity-span*.5)-dy*offset,h*.5+dy*(t*velocity-span*.5)+dx*offset,r,sprite,layer);
 }
}
export function updateAsteroidShowers(game,dt){
 const p=game.player,a=game.asteroids;
 let live=0;
 for(const r of a){
  if(r.shower){r.life-=dt;r.x+=r.vx*dt;r.y+=r.vy*dt;
   if(r.life<=0||r.hp<=0||Math.hypot(r.x-p.x,r.y-p.y)>2300)continue;
  }
  a[live++]=r;
 }
 a.length=live;
 // Isolated fixture/disabled world streaming; never changes the test or encounter RNG.
 if(game.asteroidTimer>1)return;
 const state=game.rockShower??={serial:0,next:game.time+7};
 if(game.time<state.next)return;
 const serial=state.serial++,rng=showerRandom(game.rockShowerSeed??'world',serial);
 const angle=rng()*TAU,dx=Math.cos(angle),dy=Math.sin(angle);
 const limit=Math.max(0,SHOWER_CAP-a.filter(r=>r.shower).length);
 const plan=game.maestro.asteroidPlan(rng,limit);
 state.next=game.time+plan.delay;
 const {count,hardIndex}=plan;
 const span=Math.hypot(game.view?.w||430,game.view?.h||820)*.85+180;
 for(let i=0;i<Math.min(count,limit);i++){
  const lateral=(rng()-.5)*420,along=span+90+i*47,r=i===hardIndex?32+rng()*12:8+rng()*20,speed=100+rng()*125;
  const rock={rockId:'shower:'+serial+':'+i,shower:true,life:SHOWER_LIFE,x:p.x-dx*along-dy*lateral,y:p.y-dy*along+dx*lateral,vx:dx*speed,vy:dy*speed,r,seed:Math.floor(rng()*2147483647),layer:1,oreRoll:rng()};
  rock.maxHp=rock.hp=Math.round(100*(r/22)**2);a.push(rock);
 }
}
