import {drawEarthAndMoon,earthTexture,drawMoon} from './earth.mjs';
import {drawCraft} from './craft.mjs';

const tau=Math.PI*2, START=0.66;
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
 const approvedOpening=new Image(), approvedHangar=new Image(), earthPaint=make(240,240), earthSource=make(240,240);
 const ec=earthPaint.getContext('2d'),ep=earthSource.getContext('2d',{willReadFrequently:true});
 let lastPaint=-1,earthPixels=null;const srcImage=ec.createImageData(240,240),coords=[];
 for(let row=0;row<240;row++)for(let col=0;col<240;col++){const x=(col+.5)/120-1,y=(row+.5)/120-1,q=1-x*x-y*y;if(q>=0)coords.push([row*240+col,row,Math.atan2(x,Math.sqrt(q)),Math.sqrt(1-y*y)]);} 
 for(const asset of [approvedOpening,approvedHangar])asset.addEventListener('load',refresh);
 fetch(new URL('./menu-v9.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('asset V9');return r.json()}).then(r=>{
  approvedOpening.src=r.opening;approvedHangar.src=r.hangar;
 }).catch(()=>{menu.dataset.orbitalAssets='unavailable';});
 const outline=[[124,2],[134,7],[145,25],[153,47],[161,68],[165,86],[181,96],[211,114],[246,137],[247,190],[223,211],[205,226],[200,243],[173,244],[169,228],[153,237],[94,237],[85,226],[77,243],[52,243],[46,225],[25,213],[2,190],[2,139],[13,130],[48,111],[80,93],[85,68],[94,48],[107,21],[116,7]];
 function approvedShip(size){
  if(!approvedHangar.complete||!approvedHangar.naturalWidth){drawCraft(ctx,size,'player',0,'rail','arco');return;}
  ctx.save(); ctx.rotate(Math.PI/2);ctx.scale(size/112,size/112);ctx.translate(-124,-122);ctx.beginPath();
  outline.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
  ctx.drawImage(approvedHangar,625,201,250,247,0,0,250,247);ctx.restore();
 }
 let frame=0,last=null,elapsed=0,fontMotion=0;
 const visible=()=>!menu.classList.contains('hidden')&&!document.hidden;
 function draw(){
  const w=menu.clientWidth,h=menu.clientHeight;if(!w||!h)return;
  const ratio=Math.min(1.75,devicePixelRatio||1),cw=Math.round(w*ratio),ch=Math.round(h*ratio);
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const narrow=w<620&&h>w, x=w*(narrow?.59:.678),y=h*(narrow?.29:.49),r=Math.min(w*(narrow?.205:.112),h*(narrow?.126:.337));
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
   const i=Math.floor(t*.88)%24, j=(i+1)%24, mix=t*.88%1, z=r/.446;
   ctx.save();ctx.translate(2*x,0);ctx.scale(-1,1);
   ctx.drawImage(atlas,(i%6)*320,Math.floor(i/6)*320,320,320,x-z/2,y-z/2,z,z);
   ctx.globalAlpha=mix;ctx.drawImage(atlas,(j%6)*320,Math.floor(j/6)*320,320,320,x-z/2,y-z/2,z,z);
   ctx.restore();
  }else drawEarthAndMoon(ctx,fallback,x,y,r,24+t*.80,null,null,false);
  if(approvedOpening.complete&&approvedOpening.naturalWidth){
   // Use the approved painted hemisphere. As it turns, previously unseen longitudes
   // are drawn from the geographic atlas below it. The lighting overlay stays put.
   if(!earthPixels){
    ep.drawImage(approvedOpening,849,75,315,306,0,0,240,240);
    earthPixels=ep.getImageData(0,0,240,240).data;
   }
   const paintFrame=Math.floor(t*16);
   if(lastPaint!==paintFrame){
    lastPaint=paintFrame;const dst=srcImage.data,a=(paintFrame/16*tau/62)%tau;
    for(const [idx,row,longitude,ring] of coords){
     const phi=longitude+a,z=Math.cos(phi),i=idx*4;
     // Blend the original visible surface continuously into the rotating globe;
     // do not paint a hard seam or spin the directional light with the geography.
     const feather=Math.max(0,Math.min(1,(z-.19)/.66));
     dst[i+3]=Math.round(255*feather*feather*(3-2*feather));
     if(!feather)continue;
     const sx=Math.max(0,Math.min(239,(Math.sin(phi)*ring+1)*119.5)), col=Math.floor(sx), mix=sx-col;
     const offset=(row*240+col)*4,n=(row*240+Math.min(239,col+1))*4;
     for(let channel=0;channel<3;channel++)dst[i+channel]=earthPixels[offset+channel]*(1-mix)+earthPixels[n+channel]*mix;
    }
    ec.putImageData(srcImage,0,0);
   }
   ctx.save();ctx.beginPath();ctx.arc(x,y,r*.997,0,tau);ctx.clip();
   ctx.drawImage(earthPaint,x-r,y-r,r*2,r*2);ctx.restore();
  }
  ctx.save();ctx.lineWidth=Math.max(1,r*.014);
  const atmosphere=ctx.createLinearGradient(x-r,y+r,x+r,y-r);
  atmosphere.addColorStop(0,'#2068a700');atmosphere.addColorStop(.43,'#31b7f47f');atmosphere.addColorStop(.74,'#8de8ffbd');atmosphere.addColorStop(1,'#ffdc91b0');
  ctx.strokeStyle=atmosphere;ctx.shadowColor='#34aaf2';ctx.shadowBlur=r*.12;
  ctx.beginPath();ctx.arc(x,y,r*.997,0,tau);ctx.stroke();ctx.restore();
  const hx=x+r*.53,hy=y-r*.79,amber=ctx.createRadialGradient(hx,hy,0,hx,hy,r*.52);
  amber.addColorStop(0,'#ffe2a7a0');amber.addColorStop(.32,'#e3a55044');amber.addColorStop(1,'#e3a55000');
  ctx.fillStyle=amber;ctx.fillRect(hx-r,hy-r,r*2,r*2);
  ctx.save();ctx.translate(x+r*1.46,y-r*.94);ctx.rotate(t*.23);
  const mr=Math.max(5,r*.165);
  if(approvedOpening.complete&&approvedOpening.naturalWidth){ctx.beginPath();ctx.arc(0,0,mr,0,tau);ctx.clip();ctx.drawImage(approvedOpening,1225,86,55,55,-mr,-mr,mr*2,mr*2);}
  else if(luna.complete&&luna.naturalWidth)ctx.drawImage(luna,-mr,-mr,mr*2,mr*2);else drawMoon(ctx,0,0,mr);ctx.restore();
  const px=orbitAt(u,r), size=Math.max(13,Math.min(30,r*.201));
  for(const side of [-1,1]){
   const glow=ctx.createLinearGradient(x+px.dx,y+px.dy,x+orbitAt(u-2.2,r).dx,y+orbitAt(u-2.2,r).dy);
   glow.addColorStop(0,'#95f4ffda');glow.addColorStop(.42,'#33cfff90');glow.addColorStop(1,'#309aff00');
   ctx.save();ctx.strokeStyle=glow;ctx.lineWidth=1.5;ctx.shadowColor='#1bbdff';ctx.shadowBlur=8;ctx.beginPath();
   for(let n=0;n<=24;n++){
    const q=orbitAt(u-.30-n*.09,r),off=side*size*.40;
    const tx=x+q.dx-Math.sin(q.heading)*off,ty=y+q.dy+Math.cos(q.heading)*off;
    if(n)ctx.lineTo(tx,ty);else ctx.moveTo(tx,ty);
   }ctx.stroke();ctx.restore();
  }
  ctx.save();ctx.translate(x+px.dx,y+px.dy);ctx.rotate(px.heading);
  approvedShip(size);ctx.restore();
  menu.dataset.orbitalAssets=approvedOpening.complete&&approvedOpening.naturalWidth&&approvedHangar.complete&&approvedHangar.naturalWidth?'approved-v9':'loading';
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
