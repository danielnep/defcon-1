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
