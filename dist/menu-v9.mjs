import {drawEarthAndMoon,earthTexture,drawMoon} from './earth.mjs';
import {drawCraft} from './craft.mjs';

const tau=Math.PI*2, START=0.72;
export function orbitAt(seconds,r){
 const a=START-seconds*tau/55;
 const dx=1.47*r*Math.cos(a),dy=1.33*r*Math.sin(a);
 return {dx,dy,heading:Math.atan2(-1.33*Math.cos(a),1.47*Math.sin(a))};
}
export const starBrightness=(seconds,phase,period)=>.4+.18*Math.sin(tau*seconds/period+phase);
function seeds(){
 let s=982451653;
 const random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
 return Array.from({length:145},()=>({x:random(),y:random(),size:.38+random()*.72,phase:random()*tau,period:4.5+random()*10}));
}
const browser=typeof document!=='undefined';
if(browser){
 const menu=document.querySelector('#menu'),canvas=document.querySelector('#v9-orbital-art'),ctx=canvas?.getContext('2d');
 if(menu&&ctx){
 const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const atlas=new Image(),luna=new Image(); atlas.src=new URL('./menu-v9-earth.webp',import.meta.url).href; luna.src=new URL('./menu-v9-orbit.webp',import.meta.url).href;
 const fallback=earthTexture(make), stars=seeds(), reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let frame=0,last=null,elapsed=0,fontMotion=0;
 const visible=()=>!menu.classList.contains('hidden')&&!document.hidden;
 function draw(){
  const w=menu.clientWidth,h=menu.clientHeight;if(!w||!h)return;
  const ratio=Math.min(1.75,devicePixelRatio||1),cw=Math.round(w*ratio),ch=Math.round(h*ratio);
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const narrow=w<620&&h>w, x=w*(narrow?.64:.745),y=h*(narrow?.31:.49),r=Math.min(w*(narrow?.192:.143),h*(narrow?.131:.245));
  const t=reduced.matches?0:elapsed, u=reduced.matches?0:fontMotion;
  ctx.fillStyle='#050a13';ctx.fillRect(0,0,w,h);
  for(const star of stars){
   ctx.globalAlpha=starBrightness(t,star.phase,star.period);
   ctx.fillStyle='#e1efff';ctx.fillRect(star.x*w,star.y*h,star.size*1.35,star.size*1.35);
  }
  ctx.globalAlpha=1;
  // The distant light enters from outside the frame and keeps its direction while the surface turns.
  ctx.save();ctx.translate(w*.88,0);ctx.rotate(.87);ctx.scale(1,.21);
  const a=ctx.createRadialGradient(0,0,0,0,0,Math.max(w,h)*.66);
  a.addColorStop(0,'#efaa6590');a.addColorStop(.30,'#b46b4438');a.addColorStop(1,'#81511b00');
  ctx.fillStyle=a;ctx.fillRect(-w,-h*4,w*2,h*8);ctx.restore();
  if(atlas.complete&&atlas.naturalWidth){
   const i=Math.floor(t*.60)%24, j=(i+1)%24, mix=t*.60%1, z=r/.446;
   ctx.save();ctx.translate(2*x,0);ctx.scale(-1,1);
   ctx.drawImage(atlas,(i%6)*320,Math.floor(i/6)*320,320,320,x-z/2,y-z/2,z,z);
   ctx.globalAlpha=mix;ctx.drawImage(atlas,(j%6)*320,Math.floor(j/6)*320,320,320,x-z/2,y-z/2,z,z);
   ctx.restore();
  }else drawEarthAndMoon(ctx,fallback,x,y,r,24+t*.80,null,null,false);
  ctx.save();ctx.lineWidth=Math.max(1,r*.014);
  const atmosphere=ctx.createLinearGradient(x-r,y+r,x+r,y-r);
  atmosphere.addColorStop(0,'#2068a700');atmosphere.addColorStop(.43,'#31b7f47f');atmosphere.addColorStop(.74,'#8de8ffbd');atmosphere.addColorStop(1,'#ffdc91b0');
  ctx.strokeStyle=atmosphere;ctx.shadowColor='#34aaf2';ctx.shadowBlur=r*.12;
  ctx.beginPath();ctx.arc(x,y,r*.997,0,tau);ctx.stroke();ctx.restore();
  const hx=x+r*.53,hy=y-r*.79,amber=ctx.createRadialGradient(hx,hy,0,hx,hy,r*.52);
  amber.addColorStop(0,'#ffe2a7a0');amber.addColorStop(.32,'#e3a55044');amber.addColorStop(1,'#e3a55000');
  ctx.fillStyle=amber;ctx.fillRect(hx-r,hy-r,r*2,r*2);
  ctx.save();ctx.translate(x+r*1.46,y-r*.94);ctx.rotate(t*.042);
  const mr=Math.max(5,r*.165);if(luna.complete&&luna.naturalWidth)ctx.drawImage(luna,-mr,-mr,mr*2,mr*2);else drawMoon(ctx,0,0,mr);ctx.restore();
  const px=orbitAt(u,r), size=Math.max(8,Math.min(20,r*.17));
  for(let i=17;i>=1;i--){
   const back=orbitAt(u-i*.15,r);ctx.globalAlpha=(1-i/18)*.56;ctx.fillStyle='#79dcfb';
   ctx.beginPath();ctx.arc(x+back.dx,y+back.dy,Math.max(.6,size*(.07-i*.002)),0,tau);ctx.fill();
  }
  ctx.globalAlpha=1;ctx.save();ctx.translate(x+px.dx,y+px.dy);ctx.rotate(px.heading);
  drawCraft(ctx,size,'player',0,'rail','arco');ctx.restore();
 }
 function tick(ts){frame=0;if(!visible())return;if(last!==null){
 const delta=Math.min(.067,(ts-last)/1000);elapsed+=delta;fontMotion+=delta;
 }last=ts;draw();if(!reduced.matches)frame=requestAnimationFrame(tick);}
 function refresh(){if(frame)cancelAnimationFrame(frame);frame=0;last=null;if(visible())frame=requestAnimationFrame(tick);}
 new MutationObserver(refresh).observe(menu,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',refresh);addEventListener('resize',refresh);
 reduced.addEventListener('change',refresh);atlas.addEventListener('load',refresh);luna.addEventListener('load',refresh);refresh();
 }
}
