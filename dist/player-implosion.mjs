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
