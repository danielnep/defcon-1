// Fictional defended passage: world collision, not a screen click or an Earth target.
export const createEarthPassage=()=>({nextDive:18,dischargeUntil:0,intercepted:0});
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
export function interceptPassage(g,e,gate,x0,y0){
 if(!gate||e.dead||e.warning>0||!crossedThroat(gate,x0,y0,e.x,e.y))return false;
 g.earthPassage.intercepted++;
 g.earthPassage.dischargeUntil=g.time+1;
 g.killEnemy(e,false,0,'orbital-defense');
 g.emit('earthIntercept',{x:gate.x,y:gate.y});
 return true;
}

export function passageDepth(body,gate){
 if(!gate||!body)return 0;
 const dx=gate.x-body.x,dy=gate.y-body.y,d=Math.hypot(dx,dy);
 if(d>=gate.approach)return 0;
 const t=1-d/gate.approach;
 return t*t*(3-2*t);
}
