import {Trail} from './trail.mjs';
import {aftWake,aftNozzle} from './craft.mjs';
const SIZE=14, LIFE=.25, BANDS=5;
// Only the player. Simulation samples are immutable world-space nozzle positions.
export class PlayerWake {
 constructor(){this.trail=new Trail(LIFE);this.game=null;this.active=false;this.generation=0;this.last=-Infinity;this.kind=null;this.gold=false;this.widthScale=1;}
 capture(game){
  if(this.game!==game||game.time<this.last){this.game=game;this.trail.clear();this.active=false;this.last=-Infinity;this.generation=0;this.kind=null;}
  const p=game.player,kind=game.ship?.kind||'player';
  if(this.kind!==kind){this.trail.clear();this.kind=kind;this.active=false;this.widthScale=Math.min(1,Math.abs(aftNozzle(kind,SIZE,1,5.8)[1])*2/4.6);}
  const t=game.time; if(t===this.last)return;this.last=t;
  const forward=p.vx*Math.cos(p.angle)+p.vy*Math.sin(p.angle);
  const active=game.state==='playing'&&(!game.braking||p.dashTime>0)&&forward>=0;
  // Discontinuities cannot make a long line between separate positions.
  const prev=this.trail.lanes[0][0];
  if(active&&this.active&&prev&&(t-prev.t>.10||Math.hypot(p.x-prev.x,p.y-prev.y)>100)){this.trail.clear();this.active=false;}
  if(active&&!this.active)this.generation++;
  this.active=active;this.gold=p.overloadTime>0;
  this.trail.sample(t,active?[-1,1].map(side=>aftWake(p,kind,SIZE,side)):[],active);
  if(active)for(const lane of this.trail.lanes)if(lane[0]?.t===t)lane[0].generation=this.generation;
 }
 draw(c,game,project,length=.4){
  this.trail.life=length<=.4?LIFE*length/.4:LIFE+(length-.4)*(.5-LIFE)/.6;
  if(length<=0)return;
  if(this.game!==game||game.state==='dead')return;
  const t=game.time;this.trail.prune(t);
  c.save();c.globalCompositeOperation='source-over';c.lineCap='round';c.lineJoin='round';
  for(const lane of this.trail.lanes){
   for(let band=BANDS-1;band>=0;band--){
    const f=1-(band+.5)/BANDS;let drawn=false;c.beginPath();
    for(let i=1;i<lane.length;i++){
     const a=lane[i-1],b=lane[i];if(a.generation!==b.generation)continue;
     const age=(t-(a.t+b.t)/2)/this.trail.life;if(Math.min(BANDS-1,Math.max(0,Math.floor(age*BANDS)))!==band)continue;
     const u=project(a.x,a.y),v=project(b.x,b.y);if(![u.x,u.y,v.x,v.y].every(Number.isFinite))continue;
     c.moveTo(u.x,u.y);c.lineTo(v.x,v.y);drawn=true;
    }
    if(drawn){c.strokeStyle=this.gold?'#ffd087':'#1F98FF';c.globalAlpha=.90*f;c.lineWidth=(3.8*f+.35)*this.widthScale;c.stroke();c.strokeStyle=this.gold?'#fff0c2':'#e5f5ff';c.globalAlpha=.80*f;c.lineWidth=(1.25*f+.25)*this.widthScale;c.stroke();}
   }
  }c.restore();
 }
}
