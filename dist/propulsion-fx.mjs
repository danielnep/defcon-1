import {aftWake} from './craft.mjs';
// Visual-only particles. Their coordinates and velocity are fixed at emission;
// neither the ship's next rotation nor its acceleration changes emitted exhaust.
export class PropulsionFX{
 constructor(){this.particles=[];this.reset();}
 reset(){this.particles.length=0;this.clock=0;this.run=null;this.lastTime=0;this.serial=0;}
 step(game,quality=1){
  if(this.run!==game){this.run=game;this.particles=[];this.clock=0;this.lastTime=game.time;}
  const dt=Math.max(0,game.time-this.lastTime);this.lastTime=game.time;
  for(const p of this.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}
  let live=0;for(const p of this.particles)if(p.life>0)this.particles[live++]=p;this.particles.length=live;
  if(game.state!=='playing')return;
  this.clock+=dt;const period=quality<.8?.075:.045;
  if(this.clock<period)return;this.clock%=period;
  const p=game.player;
  if(!game.flightAwaiting&&(!game.braking||p.dashTime>0))this.emit(p,game.ship?.kind||'player',14,p.dashTime>0?1.25:.55,p.overloadTime>0?'gold':'player',p.dashTime>0?'boost':'cruise');
  for(const e of game.enemies)if(!e.dead&&e.warning<=0&&Math.hypot(e.x-p.x,e.y-p.y)<1100)this.emit(e,e.type,e.r*(e.tier===3?.95:e.tier===2?.88:.8),.85,'enemy');
  for(const e of game.escorts)if(e.role==='assault'&&e.hp>0)this.emit(e,e.role,9,.75,'player');
  if(game.boss&&game.boss.hp>0&&game.boss.warning<=0)this.emit(game.boss,'boss',39,1,'enemy');
  if(this.particles.length>192)this.particles.splice(0,this.particles.length-192);
 }
 emit(body,kind,size,power,color,profile=null){
  const a=body.angle||0,cs=Math.cos(a),sn=Math.sin(a);
  for(const side of [-1,1]){
   const n=aftWake({...body,angle:a,turnRate:body.turnRate||0},kind,size,side);
   const phase=++this.serial*2.399963,spread=Math.sin(phase)*size*.11;
   const cruise=profile==='cruise',boost=profile==='boost';
   const speed=(cruise?85:110)+size*3*power+Math.cos(phase)*18,life=cruise?.09:boost?.15:.14+.07*power;
   // Birth just within the visible nozzle; the hull occludes the joint.
   this.particles.push({x:n.x+cs*size*.045,y:n.y+sn*size*.045,
    vx:(body.vx||0)-cs*speed-sn*spread,vy:(body.vy||0)-sn*speed+cs*spread,
    life,total:life,r:Math.max(.55,size*(cruise?.045:.075)),color,intensity:cruise?.42:boost?.72:1});
  }
 }
}
