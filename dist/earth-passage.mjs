// Fictional defended passage: world collision, not a screen click or an Earth target.
export const EARTH_PROTECTION=3;
export const createEarthPassage=()=>({nextDive:18,dischargeUntil:0,intercepted:0,pilotInterceptions:0,wingInterceptions:0,breaches:0,impactUntil:0});
export function passageGeometry(dock){
 const scale=(dock?.r||96)/96;
 return {x:dock.x+142*scale,y:dock.y-36*scale,r:23*scale,approach:85*scale};
}
export function crossedThroat(p,x0,y0,x1,y1){
 const dx=x1-x0,dy=y1-y0,dd=dx*dx+dy*dy;
 const t=dd?Math.max(0,Math.min(1,((p.x-x0)*dx+(p.y-y0)*dy)/dd)):0;
 return Math.hypot(x0+t*dx-p.x,y0+t*dy-p.y)<=p.r;
}
export function earthPassageGate(g){
 return g.earthPassage&&g.orbitalDock?.hp>0?passageGeometry(g.orbitalDock):null;
}
export function selectPassageRaid(g,gate){
 const p=g.earthPassage;
 if(!p||!gate||g.escalation?.mother||g.time<p.nextDive||g.enemies.some(e=>e.earthDive&&!e.dead))return null;
 p.nextDive=g.time+18;
 const target=g.enemies.filter(e=>!e.dead&&e.hp>0&&e.warning<=0&&!e.interceptCourier&&Math.hypot(e.x-gate.x,e.y-gate.y)<510)
  .sort((a,b)=>Math.hypot(a.x-gate.x,a.y-gate.y)-Math.hypot(b.x-gate.x,b.y-gate.y))[0];
 if(target){target.earthDive=true;g.emit('earthDive',{x:target.x,y:target.y,id:target.id});}
 return target??null;
}
export function advancePassageRaider(e,gate,dt){
 const dx=gate.x-e.x,dy=gate.y-e.y,n=Math.hypot(dx,dy)||1,speed=Math.min(164,Math.max(120,e.speed*1.24));
 const k=1-Math.exp(-4.8*dt);
 e.vx=(e.vx||0)+(dx/n*speed-(e.vx||0))*k;e.vy=(e.vy||0)+(dy/n*speed-(e.vy||0))*k;
 e.x+=e.vx*dt;e.y+=e.vy*dt;e.angle=Math.atan2(e.vy,e.vx);
}
export function enterEarthPassage(g,e,gate,x0,y0){
 if(!gate||!e.earthDive||e.earthTransit||e.dead||e.warning>0||!crossedThroat(gate,x0,y0,e.x,e.y))return false;
 e.earthTransit={fromX:e.x,fromY:e.y,toX:gate.x+206,toY:gate.y+184,started:g.time,duration:3.6};
 g.emit('earthTransit',{x:e.x,y:e.y,id:e.id});
 return true;
}
export function advanceEarthTransit(g,e){
 const a=e.earthTransit;if(!a||e.dead)return false;
 const t=Math.min(1,Math.max(0,(g.time-a.started)/a.duration)),bend=Math.sin(t*Math.PI)*32;
 const x=a.fromX+(a.toX-a.fromX)*t+bend,y=a.fromY+(a.toY-a.fromY)*t;
 e.angle=Math.atan2(y-e.y,x-e.x);e.x=x;e.y=y;e.depth=t;
 if(t<1)return true;
 e.dead=true;
 const passage=g.earthPassage;
 passage.breaches++;
 passage.impactUntil=g.time+1.65;
 g.emit('earthImpact',{x,y,remaining:Math.max(0,EARTH_PROTECTION-passage.breaches)});
 if(passage.breaches>=EARTH_PROTECTION){
  g.state='dead';g.missionFailure='earth';g.emit('earthDefeat');
 }
 return true;
}
export const activeEarthRaider=g=>g?.earthPassage&&g.enemies?.find(e=>e.earthDive&&!e.dead&&e.hp>0&&e.warning<=0)||null;
export function recordEarthInterception(g,e,source){
 if(!g.earthPassage||!e.earthDive)return;
 g.earthPassage.intercepted++;
 if(source==='pilot')g.earthPassage.pilotInterceptions++;
 if(source==='wing')g.earthPassage.wingInterceptions++;
 g.earthPassage.dischargeUntil=g.time+1;
 g.emit('earthIntercept',{x:e.x,y:e.y,source});
}

export function passageDepth(body,gate){
 if(!gate||!body)return 0;
 const dx=gate.x-body.x,dy=gate.y-body.y,d=Math.hypot(dx,dy);
 if(d>=gate.approach)return 0;
 const t=1-d/gate.approach;
 return t*t*(3-2*t);
}
