const TAU=Math.PI*2;
export const IMPLOSION_TIME=.59;
export const shouldPlayCombatEffect=(type,fatal)=>type!=='dead'&&!(fatal&&type==='hurt');
export function implosionFrame(age,reduced=false){
  const end=reduced?.35:IMPLOSION_TIME, pinch=reduced?.12:.22;
  if(age<0||age>=end)return null;
  if(age<pinch){const p=age/pinch;return {phase:'collapse',scale:Math.max(.05,(1-p)**1.6),alpha:1-p*.45,progress:p,end};}
  const t=(age-pinch)/(end-pinch);return {phase:'release',progress:t,alpha:(1-t)**2,scale:.05,end};
}
export function drawImplosion(r,game,age,reduced=false){
 const f=implosionFrame(age,reduced);if(!f)return;const c=r.c,p=game.player,s=r.pos(p.x,p.y);
 c.save();c.translate(s.x,s.y);
 if(f.phase==='collapse'){
  c.save();c.globalAlpha=f.alpha;c.rotate(p.angle);c.scale(f.scale,f.scale);
  r.ship(c,14,game.ship?.kind||'player');c.restore();
  c.globalAlpha=(reduced?.46:.65)*f.progress;c.strokeStyle='#a5d9ff';c.lineWidth=1;
  c.beginPath();c.arc(0,0,20*f.scale+1,0,TAU);c.stroke();
  c.globalAlpha=f.progress*.66;c.fillStyle='#dff4ff';
  c.beginPath();c.ellipse(0,0,Math.max(1,12*f.scale),Math.max(1,3*f.scale),p.angle,0,TAU);c.fill();
 }else{
  c.fillStyle='#e3f1ff';c.globalAlpha=(reduced?.28:.82)*f.alpha;
  c.beginPath();c.ellipse(0,0,2+11*f.progress,1+6*f.progress,p.angle,0,TAU);c.fill();
  for(let i=0;i<(reduced?5:12);i++){
   const a=p.angle+i*2.399963, d=f.progress*(21+(i*19)%54),q=1.1+i%3;
   c.save();c.globalAlpha=f.alpha*.86;c.translate(Math.cos(a)*d,Math.sin(a)*d*.8);c.rotate(a+f.progress*(i%2?2:-2));
   c.fillStyle=i%3===0?'#bed6f2':'#788da9';c.beginPath();c.moveTo(-q,-1);c.lineTo(q,0);c.lineTo(-q*.4,q);c.closePath();c.fill();c.restore();
  }
 }
 c.restore();
}

const SPARK='#ffe7c5',COOL='#bcd8ff',PLATE='#8596b6',DARK='#514874';
const clamp01=n=>Math.max(0,Math.min(1,n));
function fragment(seed,index){
 const phase=index*2.399963+seed,a=phase+Math.sin(phase*1.7)*.32,t=.5+.5*Math.cos(phase*3.813);
 return {a,dx:Math.cos(a),dy:Math.sin(a),speed:.42+t*.73,size:.035+t*.08,spin:(t-.5)*4.4};
}
export function destructionFrame(effect,age,reduced=false){
 if(age<0||age>=effect.duration)return null;
 const delay=effect.heavy?(reduced?.14:.26):0;
 if(age<delay){
  const t=age/delay;
  return {phase:'collapse',p:t,r:(1-t)*effect.radius,energy:.4+.6*t};
 }
 const t=clamp01((age-delay)/(effect.duration-delay)), energy=(1-t)**1.65;
 return {phase:'release',p:t,r:effect.radius*(.25+1.65*t),energy};
}
export class ShipDestruction{
 constructor(){this.items=[];this.run=null;this.lastEvent=0;}
 reset(){this.items.length=0;this.lastEvent=0;this.run=null;}
 accept(ev){
  if(!['kill','hiveDown'].includes(ev.type)||!Number.isFinite(ev.x)||!Number.isFinite(ev.y))return false;
  const b=ev.blast??{},hive=ev.type==='hiveDown',heavy=hive||['boss','tank','gunner'].includes(ev.enemyType);
  const base=hive?98:ev.enemyType==='boss'?64:heavy?39:25;
  const radius=Math.max(17,Math.min(126,(b.r||base)*(hive?1:.96)));
  const seed=(++this.lastEvent)*.81, count=hive?25:heavy?16:10;
  const e={x:ev.x,y:ev.y,angle:b.angle||0,vx:b.vx||0,vy:b.vy||0,heavy,radius,age:0,duration:hive?1.60:heavy?1.19:.62,
   color:ev.accent||b.color||(heavy?'#ce9dff':'#ffb36f'),chunks:Array.from({length:count},(_,i)=>fragment(seed,i))};
  this.items.push(e);
  if(this.items.length>20)this.items.shift();
  return true;
 }
 focus(pilot){
  let best=null,dist=650;
  for(const e of this.items){if(e.heavy&&e.radius>=43&&e.age<e.duration*.80){
   const d=Math.hypot(e.x-pilot.x,e.y-pilot.y);if(d<dist){best=e;dist=d;}
  }}
  return best;
 }
 draw(renderer,game,dt,reduced=false){
  const c=renderer.c;
  if(this.run!==game)this.run=game;
  const pace=game.state==='paused'?0:Math.max(0,Math.min(.055,dt)), low=reduced||renderer.budget?.quality<.8;
  for(const e of this.items){
   const f=destructionFrame(e,e.age,reduced);e.age+=pace;
   if(!f)continue;
   const s=renderer.pos(e.x+e.vx*e.age*.32,e.y+e.vy*e.age*.32);
   if(!renderer.visible(s,Math.max(45,e.radius*2.4)))continue;
   const r=e.radius,t=f.p;
   if(f.phase==='release')renderer.glow(s.x,s.y,r*(1+1.7*t),e.heavy?'plasma':'gold',f.energy*(low?.32:.88));
   c.save();c.translate(s.x,s.y);
   if(f.phase==='collapse'){
    c.globalAlpha=(low?.44:.70)*f.energy;c.strokeStyle=e.color;c.lineWidth=1.25;c.beginPath();
    const spokes=low?5:9;
    for(let k=0;k<spokes;k++){
     const d=e.chunks[k],outer=r*(.25+(1-t)*1.25),inner=r*.16*(1-t);
     c.moveTo(d.dx*outer,d.dy*outer);c.quadraticCurveTo(d.dx*inner-d.dy*r*.24,d.dy*inner+d.dx*r*.24,0,0);
    }
    c.stroke();c.globalAlpha=.65*f.energy;c.fillStyle=COOL;
    c.beginPath();c.ellipse(0,0,Math.max(1,r*.34*(1-t)),Math.max(1,r*.13*(1-t)),e.angle,0,TAU);c.fill();
   }else{
    // Short hot flash, then long sharp ribbons and cold plates. No smoke sprites.
    c.globalAlpha=f.energy*Math.max(.03,1-t*2.55);c.fillStyle=SPARK;
    c.beginPath();c.ellipse(0,0,r*(.34+t*.32),r*(.10+t*.11),e.angle,0,TAU);c.fill();
    c.globalAlpha=f.energy*(low?.54:.86);c.strokeStyle=e.color;c.lineWidth=low?1:1.35;c.beginPath();
    for(let k=0;k<e.chunks.length;k+=low?4:2){
     const d=e.chunks[k],along=(.34+t*d.speed*2.35)*r,base=along-r*(.095+(1-t)*.28);
     const off=(k%4===0?.15:-.11)*r;
     c.moveTo(d.dx*base+Math.cos(e.angle)*off,d.dy*base*.81+Math.sin(e.angle)*off);
     c.lineTo(d.dx*along+Math.cos(e.angle)*off,d.dy*along*.81+Math.sin(e.angle)*off);
    }
    c.stroke();
    if(e.heavy&&t<.70){
     c.globalAlpha=f.energy*(1-t)*.66;c.strokeStyle=e.color;c.lineWidth=Math.max(1,2.2*(1-t));
     for(const a of [e.angle,e.angle+Math.PI]){c.beginPath();c.arc(0,0,Math.max(2,f.r),a-.70,a+.70);c.stroke();}
    }
    for(let k=0;k<e.chunks.length;k+=(low?2:1)){
     const d=e.chunks[k],distance=(.22+d.speed*t*2.00)*r,sz=Math.min(10,Math.max(1,r*d.size*.73));
     c.save();c.translate(d.dx*distance,d.dy*distance*.83);c.rotate(d.a+d.spin*t);
     c.globalAlpha=f.energy*.96;c.fillStyle=k%4===0?SPARK:k%4===1?e.color:k%4===2?PLATE:DARK;
     c.beginPath();c.moveTo(-sz,-sz*.45);c.lineTo(sz*.7,-sz*.65);c.lineTo(sz,sz*.33);c.lineTo(-sz*.61,sz*.7);c.closePath();c.fill();
     if(!low&&k%3===0){c.globalAlpha=f.energy*.54;c.strokeStyle=SPARK;c.lineWidth=1;c.beginPath();c.moveTo(-sz,0);c.lineTo(-sz*(2.5+t),0);c.stroke();}
     c.restore();
    }
   }
   c.restore();
  }
  this.items=this.items.filter(e=>e.age<e.duration);
 }
}
