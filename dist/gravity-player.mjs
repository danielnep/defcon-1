// Adapted from Gravity prototype; player-only, fixed simulation clock.
const TAU=Math.PI*2;
export const segmentDistance=(x,y,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy;const u=den?Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/den)):0;return Math.hypot(a.x+u*dx-x,a.y+u*dy-y)};
export class Gravity {
 constructor(kind,{x=0,y=0,radius=150,core=20,id=kind}={}){Object.assign(this,{kind,x,y,radius,core,id});this.inside=false;this.entered=0;this.fatal=false;this.warned=false;this.control=1;this.neutralized=false;}
 step(t,p){const dx=this.x-p.x,dy=this.y-p.y,d=Math.hypot(dx,dy),inside=d<this.radius,events=[];const warn=d<this.radius+(this.radius>240?210:110);if(warn&&!this.warned)events.push('gravity:warning');this.warned=warn;if(inside&&!this.inside){this.entered=t;events.push('gravity:enter')}if(!inside&&this.inside){events.push('gravity:exit');this.fatal=false;this.neutralized=false}this.inside=inside;let control=1,ax=0,ay=0;if(inside&&this.kind==='distortion'){const age=t-this.entered;if(age>=.55&&age<1.15)control=0;else if(age>=.18&&age<2.2)control=age<1.15?.32:.55}if(control!==this.control){events.push(control===1?'gravity:control-restored':'gravity:control-reduced');this.control=control}if(inside&&this.kind==='vortex'&&!this.neutralized&&d>0){const force=(this.radius>240?280:245)+665*Math.max(0,1-d/this.radius)**1.4;ax=dx/d*force;ay=dy/d*force}return {control,ax,ay,events,distance:d,warning:warn};}
 coreHit(a,b){if(this.kind!=='vortex'||this.fatal||this.neutralized||segmentDistance(this.x,this.y,a,b)>this.core)return false;this.fatal=true;return true;}
 draw(c,t,optional=true){c.save();c.translate(this.x,this.y);c.lineWidth=1.55;c.strokeStyle='#ccb8ff';c.globalAlpha=.9;c.setLineDash([4,5]);c.beginPath();c.arc(0,0,this.radius,0,TAU);c.stroke();c.setLineDash([]);c.globalAlpha=1;c.font='bold 10px monospace';c.textAlign='center';c.fillStyle='#e3d9f8';c.fillText(this.kind==='vortex'?(this.neutralized?'RESERVA • CAMPO NEUTRALIZADO':'ANOMALIA • NÚCLEO FATAL'):this.kind==='lens'?'LENTE GRAVITACIONAL • DESVIO DE TIROS':'DISTORÇÃO • CONTROLE INSTÁVEL',0,-this.radius-8);if(this.kind==='vortex'){c.strokeStyle=this.neutralized?'#9cdec5':'#ffc2a2';c.beginPath();c.arc(0,0,this.core,0,TAU);c.stroke();c.fillStyle='#080610';c.fill();if(!this.neutralized){for(let i=0;i<(optional?6:3);i++){const a=(optional?t*.65:0)+i*TAU/(optional?6:3);c.strokeStyle='#c9a9ff';c.globalAlpha=.8;c.beginPath();for(let j=0;j<=14;j++){const u=j/14,r=this.radius*(.93-.72*u),b=a+u*1.45;const x=r*Math.cos(b),y=r*Math.sin(b);j?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}}}else{for(let i=0;i<(optional?4:2);i++){const r=15+(((optional?t*37:0)+i*31)%(this.radius-15));c.globalAlpha=.58*(1-r/this.radius)+.32;c.strokeStyle=this.kind==='lens'?'#9eddec':'#d8c7ff';c.lineWidth=i===0?2:1.25;c.beginPath();for(let j=0;j<=32;j++){const a=j*TAU/32,rr=r+5*Math.sin(a*7+(optional?t*4:0));j?c.lineTo(rr*Math.cos(a),rr*Math.sin(a)):c.moveTo(rr*Math.cos(a),rr*Math.sin(a))}c.stroke()}}c.restore()}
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
  if(d<(game.anomalyMap?920:f.radius+110)&&d<best){nearest=f;best=d;}
  if(!renderer.visible(p,f.radius+28))continue;
  c.save();c.translate(p.x-f.x,p.y-f.y);f.draw(c,game.time,optional);c.restore();
 }
 if(!nearest||game.state!=='playing')return;
 const p=renderer.pos(game.player.x,game.player.y),q=renderer.pos(nearest.x,nearest.y);
 const name=nearest.kind==='vortex'?'BURACO NEGRO':nearest.kind==='lens'?'LENTE GRAVITACIONAL':'DISTORÇÃO';
 let tint=nearest.kind==='vortex'?'#ffc2a2':nearest.kind==='lens'?'#9eddec':'#e3d9f8';
 let label=name,x,y;
 if(best<nearest.radius+120){
  x=p.x;y=p.y+46;
  label=nearest.kind==='vortex'?(nearest.neutralized?'RESERVA: CAMPO NEUTRALIZADO':'NÚCLEO FATAL • DESVIE / IMPULSO')
    :nearest.kind==='lens'?'LENTE • TRAJETÓRIA DOS TIROS DESVIADA'
    :nearest.control===0?'DIREÇÃO BLOQUEADA • SAIA DO CAMPO':nearest.control<1?'DIREÇÃO INSTÁVEL':'ATENÇÃO • DISTORÇÃO';
 }else if(game.anomalyMap){
  x=Math.max(90,Math.min(renderer.w-90,q.x));y=Math.max(128,Math.min(renderer.h-110,q.y));
  label=name+' · '+Math.round(best/50)*50+' u';
  c.save();c.translate(x,y-12);c.rotate(Math.atan2(q.y-p.y,q.x-p.x));c.fillStyle=tint;c.beginPath();c.moveTo(5,0);c.lineTo(-5,-3);c.lineTo(-5,3);c.closePath();c.fill();c.restore();
 }else return;
 c.save();c.font='bold 10px monospace';c.textAlign='center';c.fillStyle=tint;c.fillText(label,x,y);c.restore();
}
