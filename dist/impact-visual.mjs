// Ray exit in CSS pixels. The scene translation is included by the caller.
// Slab intersection also handles a muzzle outside the visible rectangle.
export function rayExit(x,y,dx,dy,w,h){
 if(![x,y,dx,dy,w,h].every(Number.isFinite)||w<=0||h<=0||(!dx&&!dy))return null;
 let enter=0,exit=Infinity;
 for(const [p,d,max] of [[x,dx,w],[y,dy,h]]){
  if(Math.abs(d)<1e-12){if(p<0||p>max)return null;continue;}
  const a=-p/d,b=(max-p)/d;
  enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
  if(exit<enter)return null;
 }
 return Number.isFinite(exit)?{x:x+dx*exit,y:y+dy*exit}:null;
}
// Simulation timestamps; repeated shield hits cannot extend a running pulse.
// Hull may override shield immediately, but never the reverse.
export function noteImpact(previous,kind,time,loss){
 if(!(loss>0))return previous;
 if(previous&&time-previous.time<.32&&!(kind==='hull'&&previous.kind==='shield'))return previous;
 return {kind,time};
}
export function impactFrame(impact,time,reduced=false){
 if(!impact)return null;
 const age=Math.max(0,time-impact.time),hull=impact.kind==='hull',duration=hull?.26:.20;
 if(age>=duration)return null;
 const fade=1-age/duration,amplitude=reduced?0:(hull?11:4)*fade*fade;
 return {kind:impact.kind,fade,x:Math.cos(age*75)*amplitude,y:Math.sin(age*91)*amplitude*.55};
}

// Surface coordinates and outward normal from a swept projectile, not the center of the target.
export function projectileContact(body,shot){
 const {px,py,x,y}=shot,dx=x-px,dy=y-py,length=Math.hypot(dx,dy);
 if(length<1e-6)return surfaceContact(body,px,py);
 const ux=dx/length,uy=dy/length,bx=body.x-px,by=body.y-py;
 const along=bx*ux+by*uy,lateral=bx*uy-by*ux,r=body.r+(shot.r||0);
 const t=Math.max(0,Math.min(length,along-Math.sqrt(Math.max(0,r*r-lateral*lateral))));
 return surfaceContact(body,px+ux*t,py+uy*t,-ux,-uy);
}
export function surfaceContact(body,x,y,fx=1,fy=0){
 const dx=x-body.x,dy=y-body.y,n=Math.hypot(dx,dy);
 const nx=n>1e-6?dx/n:fx,ny=n>1e-6?dy/n:fy;
 return {x:body.x+nx*body.r,y:body.y+ny*body.r,nx,ny};
}
export const contactStyles=Object.freeze({
 stone:{rgb:'#ffc994',hot:'#fff6e1',count:14,life:.25,reach:31},
 mineral:{rgb:'#8effde',hot:'#effff2',count:42,life:.56,reach:105},
 shatter:{rgb:'#ffb76d',hot:'#fff4bd',count:35,life:.45,reach:84},
 metal:{rgb:'#ffb086',hot:'#fff1c3',count:23,life:.34,reach:59},
 shield:{rgb:'#82ddff',hot:'#ecfcff',count:20,life:.28,reach:43},
 hull:{rgb:'#ff956c',hot:'#fff1cf',count:28,life:.37,reach:61}
});
const fract=n=>n-Math.floor(n);
export class ContactBursts{
 constructor(){this.items=[];this.reset();}
 reset(){this.items.length=0;this.game=null;this.serial=0;}
 accept(game,event){
  const style=contactStyles[event.material];
  if(!style||![event.x,event.y,event.nx,event.ny].every(Number.isFinite))return;
  if(this.game!==game){this.items.length=0;this.game=game;this.serial=0;}
  if(this.items.length>=22)this.items.shift();
  const seed=++this.serial*.731,fan=event.material==='mineral'||event.material==='shatter'?Math.PI*2:2.65;
  const heading=Math.atan2(event.ny,event.nx),rays=Array.from({length:style.count},(_,i)=>{
   const a=heading+(i/(style.count-1)-.5)*fan+(fract(Math.sin(i*31.17+seed)*4389)*.23-.115);
   return {x:Math.cos(a),y:Math.sin(a),speed:.38+fract(Math.sin(i*67.7+seed)*22391)*.62,tail:.5+fract(Math.sin(i*9.2+seed)*3755)*.5};
  });
  this.items.push({style,x:event.x,y:event.y,nx:event.nx,ny:event.ny,material:event.material,time:game.time,rays});
 }
 draw(renderer,game,reduced=false,brightness=1){
  if(game!==this.game)return;
  const c=renderer.c;
  for(let i=this.items.length-1;i>=0;i--){
   const e=this.items[i],t=(game.time-e.time)/e.style.life;
   if(t>=1){this.items.splice(i,1);continue;}
   const q=renderer.pos(e.x,e.y);if(!renderer.visible(q,e.style.reach+20))continue;
   const power=1-t,light=brightness,step=reduced||renderer.budget.quality<.8?3:1;
   const large=e.material==='mineral'||e.material==='shatter';
   c.save();c.translate(q.x,q.y);
   if(large&&!reduced){
    const span=17+39*t;
    c.fillStyle=e.style.rgb;c.globalAlpha=light*.16*power*power;
    c.beginPath();c.arc(0,0,span,0,Math.PI*2);c.fill();
    c.strokeStyle=e.style.hot;c.globalAlpha=light*.57*power*power;c.lineWidth=1.4;
    c.beginPath();c.moveTo(-span,0);c.lineTo(span,0);c.moveTo(0,-span*.6);c.lineTo(0,span*.6);c.stroke();
   }
   c.strokeStyle=e.style.rgb;c.globalAlpha=light*power*.9;c.lineWidth=1.65;c.lineCap='round';
   if(!reduced||t<.35){
    c.beginPath();
    for(let k=0;k<e.rays.length;k+=step){const r=e.rays[k],trail=(reduced?.25:large?.11+t:t)*e.style.reach*r.speed,lead=trail+3+13*r.tail*power;
     c.moveTo(r.x*trail,r.y*trail);c.lineTo(r.x*lead,r.y*lead);
    }
    c.stroke();
   }
   // Batched secondary layer: luminous cores and short, square fragments.
   if(!reduced&&renderer.budget.quality>=.8){
    c.globalAlpha=light*.75*power*power;c.strokeStyle=e.style.hot;c.lineWidth=.8;
    c.beginPath();
    for(let k=0;k<e.rays.length;k+=3){
     const r=e.rays[k],v=t*e.style.reach*r.speed;
     c.moveTo(r.x*v,r.y*v);c.lineTo(r.x*(v+4+6*power),r.y*(v+4+6*power));
    }
    c.stroke();
    if(large||e.material==='hull'){
     c.fillStyle=e.style.rgb;c.globalAlpha=light*.65*power;
     for(let k=1;k<e.rays.length;k+=4){
      const r=e.rays[k],v=(.06+t)*e.style.reach*r.speed,sz=.7+2.6*r.tail*power;
      c.fillRect(r.x*v,r.y*v,sz,sz*.8);
     }
    }
   }
   if(e.material==='shield'||e.material==='mineral'||e.material==='shatter'){
    c.save();c.rotate(Math.atan2(e.ny,e.nx));
    c.globalAlpha=light*.75*power;c.lineWidth=e.material==='shield'?2.1:1.3;c.beginPath();
    c.ellipse(1,0,5+(reduced?4:12*t),11+(reduced?5:21*t),0,-1.05,e.material==='shield'?1.05:Math.PI*1.45);c.stroke();c.restore();
   }
   c.fillStyle=e.style.hot;c.globalAlpha=light*.85*power*power;
   c.beginPath();c.arc(0,0,1+4.5*power,0,Math.PI*2);c.fill();c.restore();
  }
 }
}
