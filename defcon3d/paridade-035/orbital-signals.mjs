// Presentation geometry only: no path, hitbox, timer or simulation writes.
const tau=Math.PI*2,limit=(x,a,b)=>Math.max(a,Math.min(b,x));
export function corridorArms(radius,time,reduced=false){
 const r=Math.max(1,radius),t=reduced?.38:time*.95,n=reduced?2:4,count=reduced?32:48;
 return Array.from({length:n},(_,i)=>Array.from({length:count+1},(_,j)=>{
  const u=j/count,a=i*tau/n+t+u*tau*1.48,d=r*(.17+1.36*u);
  return [Math.cos(a)*d,Math.sin(a)*d*.69];
 }));
}
export function ruptureFault(radius,progress,time,reduced=false){
 const p=limit(progress,0,1),r=Math.max(1,radius),s=r*(.5+.64*Math.sin(p*Math.PI*.81)),t=reduced?0:time;
 const k=[[-1.12,-.21],[-.74,-.13],[-.48,-.48],[-.18,-.15],[.12,-.36],[.40,-.06],[.69,-.22],[1.17,.18]];
 return {alpha:Math.sin(p*Math.PI),points:k.map(([x,y],i)=>[x*s,(y+Math.sin(i*2.17+t*.74)*.035)*s])};
}
const line=(c,pts)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));};
export function paintCorridorCore(c,r,t,reduced,flash){
 const halo=c.createRadialGradient(0,0,r*.14,0,0,r*1.84);
 halo.addColorStop(0,'#030e24e3');halo.addColorStop(.45,'#163a547e');halo.addColorStop(.7,flash?'#b7fbef80':'#62d8ee53');halo.addColorStop(1,'#55daf100');
 c.fillStyle=halo;c.beginPath();c.ellipse(0,0,r*1.83,r*1.26,0,0,tau);c.fill();
 const core=c.createRadialGradient(-r*.18,-r*.13,0,0,0,r*.55);
 core.addColorStop(0,'#010511f2');core.addColorStop(.62,'#07182cb5');core.addColorStop(1,'#2589af00');
 c.fillStyle=core;c.beginPath();c.ellipse(0,0,r*.58,r*.39,0,0,tau);c.fill();
 const arms=corridorArms(r,t,reduced);
 for(const [j,pts] of arms.entries()){
  line(c,pts);c.strokeStyle=j%2?'#74d4ff49':'#62e8e157';c.lineWidth=reduced?2.4:3.3;c.stroke();
  c.strokeStyle=j%2?'#aee9ffcc':'#bafce7eb';c.lineWidth=reduced?1.05:1.45;c.stroke();
 }
 c.lineWidth=.9;c.strokeStyle='#9ffdfb9c';c.beginPath();c.ellipse(0,0,r*1.49,r*1.05,0,-.23,2.31);c.stroke();
}
export function paintHostileFault(c,r,t,phase,reduced){
 const g=ruptureFault(r,t,phase,reduced);if(g.alpha<=0)return;
 c.save();c.globalAlpha=g.alpha;c.lineJoin='bevel';
 const width=Math.max(6,r*.34);
 const g2=c.createLinearGradient(0,-width,0,width);
 g2.addColorStop(0,'#bb4ce900');g2.addColorStop(.3,'#5b15708a');g2.addColorStop(.52,'#160d2eed');g2.addColorStop(.78,'#65305bb0');g2.addColorStop(1,'#ad479d00');
 line(c,g.points);c.strokeStyle=g2;c.lineWidth=width*(reduced?.68:1.2);c.stroke();
 line(c,g.points);c.strokeStyle='#cc76fb92';c.lineWidth=reduced?2.2:4.6;c.stroke();
 line(c,g.points);c.strokeStyle='#ffe1f7';c.lineWidth=1.1;c.stroke();
 for(const i of reduced?[2,5]:[1,2,4,6]){
  const [x,y]=g.points[i];const side=i%2?1:-1;c.strokeStyle='#f18fd0be';c.lineWidth=.85;
  line(c,[[x,y],[x+r*.11,y+side*r*.16],[x+r*.04,y+side*r*.32]]);c.stroke();
 }
 c.restore();
}
