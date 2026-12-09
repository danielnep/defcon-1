import {Trail} from './trail.mjs';
import {aftWake,aftNozzle} from './craft.mjs';
const SIZE=14, LIFE=.13, LONG_LIFE=.28, BANDS=6;
const clamp01=x=>Math.max(0,Math.min(1,x));
// Bound the visible world-space exhaust even when vacuum preserves dash velocity.
export function wakeDistanceLimit(length,boost=false){return (boost?56:32)*Math.max(0,Math.min(1,length/.4));}
const midpoint=(a,b)=>({x:(a.x+b.x)*.5,y:(a.y+b.y)*.5});
// Only the player. Simulation samples are immutable world-space nozzle positions.
export class PlayerWake {
 constructor(){this.trail=new Trail(LIFE);this.reset();}
 reset(){this.trail.clear();this.game=null;this.active=false;this.generation=0;this.last=-Infinity;this.kind=null;this.gold=false;this.widthScale=1;}
 capture(game){
  if(this.game!==game||game.time<this.last){this.game=game;this.trail.clear();this.active=false;this.last=-Infinity;this.generation=0;this.kind=null;}
  const p=game.player,kind=game.ship?.kind||'player';
  if(this.kind!==kind){this.trail.clear();this.kind=kind;this.active=false;this.widthScale=Math.min(1,Math.abs(aftNozzle(kind,SIZE,1,5.8)[1])*2/4.6);}
  const t=game.time; if(t===this.last)return;this.last=t;
  const forward=p.vx*Math.cos(p.angle)+p.vy*Math.sin(p.angle);
  const active=game.state==='playing'&&!game.flightAwaiting&&(!game.braking||p.dashTime>0)&&forward>=0;
  // Discontinuities cannot make a long line between separate positions.
  const prev=this.trail.lanes[0][0];
  if(active&&this.active&&prev&&(t-prev.t>.10||Math.hypot(p.x-prev.x,p.y-prev.y)>100)){this.trail.clear();this.active=false;}
  if(active&&!this.active)this.generation++;
  this.active=active;this.gold=p.overloadTime>0;
  this.trail.sample(t,active?[-1,1].map(side=>aftWake(p,kind,SIZE,side)):[],active);
  if(active)for(const lane of this.trail.lanes)if(lane[0]?.t===t)lane[0].generation=this.generation;
 }
 draw(c,game,project,length=.4){
  const boost=game.player.dashTime>0;
  this.trail.life=(length<=.4?LIFE*length/.4:LIFE+(length-.4)*(LONG_LIFE-LIFE)/.6)*(boost?1.35:1);
  if(length<=0||this.game!==game||game.state==='dead')return;
  const t=game.time,life=this.trail.life;this.trail.prune(t);
  c.save();c.globalCompositeOperation='source-over';c.lineCap='butt';c.lineJoin='round';
  for(const lane of this.trail.lanes){
   const bands=Array.from({length:BANDS},()=>[]);
   let sections=[],section=[],distance=0;const cap=wakeDistanceLimit(length,boost);
   for(const point of lane){
    const p=project(point.x,point.y);
    if(!Number.isFinite(p.x)||!Number.isFinite(p.y)){section=[];continue;}
    if(!section.length||point.generation!==section[0].generation){section=[];sections.push(section);distance=0;}
    const prior=section.at(-1),seg=prior?Math.hypot(p.x-prior.x,p.y-prior.y):0;
    if(distance+seg>cap){
     if(prior&&seg>0&&distance<cap){const f=(cap-distance)/seg;section.push({x:prior.x+(p.x-prior.x)*f,y:prior.y+(p.y-prior.y)*f,t:prior.t+(point.t-prior.t)*f,generation:point.generation});}
     break;
    }
    distance+=seg;section.push({x:p.x,y:p.y,t:point.t,generation:point.generation});
   }
   for(const run of sections){
    if(run.length<2)continue;
    for(let i=0;i<run.length;i++){
     const p=run[i],prior=run[i-1],next=run[i+1];
     const from=prior?midpoint(prior,p):p,to=next?midpoint(p,next):p;
     const band=Math.min(BANDS-1,Math.floor(clamp01((t-p.t)/life)*BANDS)),batch=bands[band];
     if(!i||batch.at(-1)?.run!==run||batch.at(-1)?.i!==i-1)batch.push({from,p,to,run,i});
     else batch.push({p,to,run,i});
    }
   }
   for(let band=BANDS-1;band>=0;band--){
    const f=1-(band+.5)/BANDS;
    // For each uninterrupted burn, batch adjacent curves in each age band.
    // The same midpoint ends one curve and starts the next, so no round-cap dots.
    const batch=bands[band];
    for(let start=0;start<batch.length;){
     const first=batch[start];
     c.beginPath();c.moveTo(first.from.x,first.from.y);
     let end=start;
     do{const {p,to}=batch[end++];c.quadraticCurveTo(p.x,p.y,to.x,to.y);}while(end<batch.length&&!batch[end].from);
     c.strokeStyle=this.gold?'#f1ad55':'#579aff';c.globalAlpha=(boost?.28:.18)*f*f;c.lineWidth=((boost?3.5:2.1)*f+.30)*this.widthScale;c.stroke();
     c.strokeStyle=this.gold?'#ffeece':'#c1e7ff';c.globalAlpha=(boost?.65:.46)*f*f;c.lineWidth=((boost?1.3:.85)*f+.18)*this.widthScale;c.stroke();
     start=end;
    }
   }
  }c.restore();
 }
}
