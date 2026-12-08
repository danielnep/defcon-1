// Adapted from Gravity prototype; player-only, fixed simulation clock.
const TAU=Math.PI*2;
export const segmentDistance=(x,y,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy;const u=den?Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/den)):0;return Math.hypot(a.x+u*dx-x,a.y+u*dy-y)};
export class Gravity {
 constructor(kind,{x=0,y=0,radius=150,core=20,id=kind}={}){Object.assign(this,{kind,x,y,radius,core,id});this.inside=false;this.entered=0;this.fatal=false;this.warned=false;this.control=1;this.neutralized=false;}
 step(t,p){const dx=this.x-p.x,dy=this.y-p.y,d=Math.hypot(dx,dy),inside=d<this.radius,events=[];const warn=d<this.radius+(this.radius>240?210:110);if(warn&&!this.warned)events.push('gravity:warning');this.warned=warn;if(inside&&!this.inside){this.entered=t;events.push('gravity:enter')}if(!inside&&this.inside){events.push('gravity:exit');this.fatal=false;this.neutralized=false}this.inside=inside;let control=1,ax=0,ay=0;if(inside&&this.kind==='distortion'){const age=t-this.entered;if(age>=.55&&age<1.15)control=0;else if(age>=.18&&age<2.2)control=age<1.15?.32:.55}if(control!==this.control){events.push(control===1?'gravity:control-restored':'gravity:control-reduced');this.control=control}if(inside&&this.kind==='vortex'&&!this.neutralized&&d>0){const force=(this.radius>240?280:245)+665*Math.max(0,1-d/this.radius)**1.4;ax=dx/d*force;ay=dy/d*force}return {control,ax,ay,events,distance:d,warning:warn};}
 coreHit(a,b){if(this.kind!=='vortex'||this.fatal||this.neutralized||segmentDistance(this.x,this.y,a,b)>this.core)return false;this.fatal=true;return true;}
 draw(c,t,optional=true){
  const r=this.radius,motion=optional?t:0;
  c.save();c.translate(this.x,this.y);c.lineCap='round';
  if(this.kind==='vortex'){
   c.fillStyle='#050308';c.beginPath();c.arc(0,0,this.core,0,TAU);c.fill();
   c.strokeStyle=this.neutralized?'#94d4bf':'#ffbc9e';c.lineWidth=1.7;c.beginPath();c.arc(0,0,this.core+1,.25,TAU-.3);c.stroke();
   if(!this.neutralized){for(let k=0;k<4;k++){
    c.globalAlpha=.40+k%2*.15;c.strokeStyle=k%2?'#b997f5':'#ffad9b';c.lineWidth=1.2;
    c.beginPath();
    for(let j=0;j<=25;j++){
     const u=j/25,span=r*(.86-.68*u),a=k*TAU/4+motion*.22+u*2.7,x=Math.cos(a)*span,y=Math.sin(a)*span;
     j?c.lineTo(x,y):c.moveTo(x,y);
    }
    c.stroke();
   }}
  }else if(this.kind==='lens'){
   c.rotate(-.36);c.globalAlpha=.52;c.strokeStyle='#94e4fa';c.lineWidth=1.1;
   for(let k=0;k<4;k++){
    const width=r*(.42+k*.16),squash=r*(.16+k*.068);
    for(const dir of [-1,1]){
     c.beginPath();c.ellipse(0,dir*r*.12,width,squash,0,dir>0?.18:Math.PI+.18,dir>0?Math.PI-.18:TAU-.18);c.stroke();
    }
   }
   c.globalAlpha=.84;c.fillStyle='#c2f7ff';c.fillRect(-2,-2,4,4);
  }else{
   c.rotate(.34);c.strokeStyle='#cdb9ff';
   for(let lane=-2;lane<=2;lane++){
    const span=r*(.91-Math.abs(lane)*.08);c.lineWidth=1.05;c.globalAlpha=.38-Math.abs(lane)*.07;c.beginPath();
    for(let j=0;j<=26;j++){
     const u=j/26,x=(2*u-1)*span,env=Math.sin(Math.PI*u),y=lane*r*.215+env*(7*Math.sin(u*TAU*2.7-motion*2.9+lane*.82)+3*Math.sin(u*TAU*5+motion*1.3));
     j?c.lineTo(x,y):c.moveTo(x,y);
    }
    c.stroke();
   }
  }
  c.restore();
 }
}
export function createPlayerAnomalies(){return [new Gravity('distortion',{id:'distortion-1',x:-140,y:-570,radius:174}),new Gravity('vortex',{id:'vortex-1',x:310,y:-720,radius:188,core:24})];}
const publish=(game,field,type,extra={})=>game.emit(type,{anomalyId:field.id,kind:field.kind,...extra});
export function beforePlayerGravity(game,dt){const p=game.player;let control=1,ax=0,ay=0,torsion=0;for(const field of game.playerAnomalies||[]){const s=field.step(game.time,p);control=Math.min(control,s.control);ax+=s.ax;ay+=s.ay;if(field.radius>240&&field.kind==='distortion'&&s.control<1)torsion+=Math.sin((game.time-field.entered)*8)*1.3*(1-s.control);for(const event of s.events)publish(game,field,event,{control:s.control});}const scale=Math.min(1,(p.dashTime>0?430:890)/(Math.hypot(ax,ay)||1));p.vx+=ax*scale*dt;p.vy+=ay*scale*dt;return {control,torsion,previous:{x:p.x,y:p.y}};}
export function afterPlayerGravity(game,previous){if(game.state!=='playing')return;for(const field of game.playerAnomalies||[]){if(!field.coreHit(previous,game.player))continue;publish(game,field,'gravity:fatal-request');game.resolveGravityCore();if(game.state==='playing'){field.neutralized=true;publish(game,field,'gravity:reserve-neutralized');}return;}}
export function drawPlayerAnomalies(renderer,game){
 const fields=game.playerAnomalies||[];if(!fields.length)return;
 const c=renderer.c,optional=renderer.effects&&(typeof matchMedia!=='function'||!matchMedia('(prefers-reduced-motion: reduce)').matches);
 let nearest=null,best=Infinity;
 for(const f of fields){
  const p=renderer.pos(f.x,f.y),d=Math.hypot(game.player.x-f.x,game.player.y-f.y);
  if(renderer.visible(p,f.radius+28)){
   c.save();c.translate(p.x-f.x,p.y-f.y);f.draw(c,game.time,optional);c.restore();
  }
  const gap=d-f.radius;if(gap<best&&gap<92){nearest=f;best=gap;}
 }
 if(!nearest||game.state!=='playing')return;
 const p=renderer.pos(game.player.x,game.player.y);
 const tint=nearest.kind==='vortex'?'#ffbeab':nearest.kind==='lens'?'#8feaff':'#cfb0ff';
 const label=nearest.kind==='vortex'?(nearest.neutralized?'NÚCLEO NEUTRALIZADO':best<0?'PUXE PARA FORA · USE O IMPULSO':'ATRAÇÃO À FRENTE')
 :nearest.kind==='lens'?'LENTE · TIROS CURVAM':nearest.control===0?'DIREÇÃO BLOQUEADA':nearest.control<1?'DIREÇÃO INSTÁVEL':'DISTORÇÃO À FRENTE';
 c.save();c.font='700 10px system-ui';c.textAlign='center';c.fillStyle=tint;c.strokeStyle='#080c18';c.lineWidth=3;
 c.strokeText(label,p.x,p.y+39);c.fillText(label,p.x,p.y+39);c.restore();
}
