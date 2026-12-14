import {drawMoon} from './earth.mjs';
import {drawCraft} from './craft.mjs';

const tau=Math.PI*2, START=0.66;
export function orbitAt(seconds,r){
 const a=START-seconds*tau/55;
 const dx=1.47*r*Math.cos(a),dy=1.33*r*Math.sin(a);
 return {dx,dy,heading:Math.atan2(-1.33*Math.cos(a),1.47*Math.sin(a))};
}
export const openingCanReveal=({decoded,engine,painted,failed})=>!!(decoded&&engine&&painted&&!failed);
export const starBrightness=(seconds,phase,period)=>.53+.38*Math.sin(tau*seconds/period+phase);
function seeds(){
 let s=982451653;
 const random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
 return Array.from({length:156},()=>({x:random(),y:random(),size:.46+random()*.99,phase:random()*tau,period:2.7+random()*4.3}));
}
const browser=typeof document!=='undefined';
if(browser){
 const menu=document.querySelector('#menu'),canvas=document.querySelector('#v9-orbital-art'),ctx=canvas?.getContext('2d');
 if(menu&&ctx){
 const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const atlas=new Image(),luna=new Image(); atlas.src=new URL('./menu-v9-earth.webp',import.meta.url).href; luna.src=new URL('./menu-v9-orbit.webp',import.meta.url).href;
 const stars=seeds(), reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const globe=make(240,240),paint=globe.getContext('2d'),source=make(256,256),src=source.getContext('2d',{willReadFrequently:true});
 let original=null, back=null, lastGlobe=-1; const texture=paint.createImageData(240,240), samples=[];
 for(let row=0;row<240;row++)for(let col=0;col<240;col++){const x=(col+.5)/120-1,y=1-(row+.5)/120,q=1-x*x-y*y;if(q>0){const z=Math.sqrt(q);samples.push([row*240+col,x,y,z,Math.atan2(x,z),Math.asin(y)]);}}
 const approvedOpening=new Image(), approvedHangar=new Image(), root=document.documentElement;
 let decoded=false, firstPaint=false;
 function progress(step,message){const p=document.getElementById('v9-load-progress'), n=document.getElementById('v9-load-status');if(p&&p.value<step)p.value=step;if(n&&message)n.textContent=message;}
 function loadFailed(){root.dataset.v9Boot='error';progress(0,'Não consegui carregar a arte da abertura.');const retry=document.getElementById('v9-load-retry');if(retry)retry.hidden=false;}
 function reveal(){
  if(!root.classList.contains('v9-preparing')||!openingCanReveal({decoded,engine:root.dataset.v9Engine==='ready',painted:firstPaint,failed:root.dataset.v9Boot==='error'}))return;
  progress(4,'Jogo pronto.');root.dataset.v9Boot='revealed';root.classList.remove('v9-preparing');menu.inert=false;menu.setAttribute('aria-busy','false');document.getElementById('splash').hidden=true;document.dispatchEvent(new Event('defcon:v9-opening-ready'));
 }
 document.addEventListener('defcon:v9-engine-ready',()=>{if(decoded)progress(3,'Preparando a primeira cena…');refresh();reveal();});
 fetch(new URL('./menu-v9.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('asset V9');return r.json()}).then(r=>{
  progress(1,'Decodificando as texturas…');approvedOpening.src=r.opening;approvedHangar.src=r.hangar;
  return Promise.all([atlas,luna,approvedOpening,approvedHangar].map(img=>img.decode()));
 }).then(()=>{decoded=true;progress(2,'Texturas prontas; preparando a cena…');refresh();}).catch(loadFailed);
 const outline=[[124,2],[134,7],[145,25],[153,47],[161,68],[165,86],[181,96],[211,114],[246,137],[247,190],[223,211],[205,226],[200,243],[173,244],[169,228],[153,237],[94,237],[85,226],[77,243],[52,243],[46,225],[25,213],[2,190],[2,139],[13,130],[48,111],[80,93],[85,68],[94,48],[107,21],[116,7]];
 function approvedShip(size){
  if(!approvedHangar.complete||!approvedHangar.naturalWidth){drawCraft(ctx,size,'player',0,'rail','arco');return;}
  ctx.save(); ctx.rotate(Math.PI/2);ctx.scale(size/112,size/112);ctx.translate(-124,-122);ctx.beginPath();
  outline.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
  ctx.drawImage(approvedHangar,625,201,250,247,0,0,250,247);ctx.restore();
 }
 let frame=0,last=null,elapsed=0,fontMotion=0;
 const visible=()=>!menu.classList.contains('hidden')&&!document.hidden;
 function earthSurface(t,x,y,r){
  if(!original&&approvedOpening.complete&&approvedOpening.naturalWidth){
   src.clearRect(0,0,256,256);src.drawImage(approvedOpening,849,74,315,307,0,0,256,256);
   const read=src.getImageData(0,0,256,256).data;
   if(read[(124*256+147)*4+3]===255&&read[(124*256+147)*4+2]>4)original=read;
  }
  if(!back&&atlas.complete&&atlas.naturalWidth){
   const s=make(1024,512),c=s.getContext('2d',{willReadFrequently:true});c.drawImage(atlas,0,0,1024,512);
   const read=c.getImageData(0,0,1024,512).data;
   if(read[(240*1024+700)*4+3]===255&&read[(240*1024+700)*4+2]>8)back=read;
  }
  const frame=Math.floor(t*20);
  if(original&&back&&frame!==lastGlobe){
   lastGlobe=frame;const spin=frame/20*tau/92, dst=texture.data;
   for(const [index,xn,yn,z,lambda,lat] of samples){
    const i=index*4, phi=lambda+spin, cs=Math.cos(phi), sx=Math.sin(phi)*Math.sqrt(1-yn*yn);
    const qx=Math.min(255,Math.max(0,Math.round((sx+1)*127.5))),qy=Math.min(255,Math.max(0,Math.round((1-yn)*127.5)));
    const si=(qy*256+qx)*4;
    const bx=Math.floor(((phi-Math.PI/6+Math.PI)%tau+tau)%tau/tau*1024), by=Math.min(511,Math.max(0,Math.round((.5-lat/Math.PI)*511))), bi=(by*1024+bx)*4;
    const smooth=Math.max(0,Math.min(1,cs/.50));
    const guard=Math.max(0,Math.min(1,(.956-Math.hypot(sx,yn))/.23));
    const mix=smooth*smooth*(3-2*smooth)*((1-Math.min(1,t*.65))+Math.min(1,t*.65)*guard*guard*(3-2*guard));
    const n=Math.max(0,xn*.72+yn*.28+z*.48), illum=.12+.83*Math.pow(n,.76);
    const origN=Math.max(0,sx*.72+yn*.28+Math.max(0,cs)*Math.sqrt(1-yn*yn)*.48);
    const ratio=Math.min(1.28,illum/(.18+.82*Math.pow(origN,.77)));
    const startBlend=Math.min(1,t*.95);
    for(let channel=0;channel<3;channel++){
     const painted=original[si+channel]*(1-startBlend+startBlend*ratio);
     dst[i+channel]=painted*mix+back[bi+channel]*illum*(1-mix);
    }
    dst[i+3]=Math.min(255,z*1850);
   }
   paint.putImageData(texture,0,0);
  }
  if(original&&back)ctx.drawImage(globe,x-r,y-r,2*r,2*r);
  else if(approvedOpening.complete&&approvedOpening.naturalWidth){ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.clip();ctx.drawImage(approvedOpening,849,74,315,307,x-r,y-r,2*r,2*r);ctx.restore();}
 }
 function draw(){
  if(!decoded)return;
  const w=menu.clientWidth,h=menu.clientHeight;if(!w||!h)return;
  const ratio=Math.min(1.75,devicePixelRatio||1),cw=Math.round(w*ratio),ch=Math.round(h*ratio);
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const narrow=w<620&&h>w, x=w*(narrow?.59:.678),y=h*(narrow?.239:.49),r=Math.min(w*(narrow?.205:.112),h*(narrow?.126:.337));
  const t=reduced.matches||!firstPaint?0:elapsed, u=reduced.matches||!firstPaint?0:fontMotion;
  ctx.fillStyle='#050a13';ctx.fillRect(0,0,w,h);
  for(const star of stars){
   ctx.globalAlpha=starBrightness(t,star.phase,star.period);
   ctx.fillStyle='#e1efff';ctx.fillRect(star.x*w,star.y*h,star.size*1.50,star.size*1.50);
  }
  ctx.globalAlpha=1;
  // A warm bloom opens from beyond the top-right of the frame. It is a field of
  // light, not a ray: an open soft lobe plus a large corner glow, both stationary.
  const sx=w+r*.23,sy=-r*.52,fall=Math.max(w*.51,h*.65);
  ctx.save();ctx.translate(sx,sy);ctx.rotate(-.47);ctx.scale(1,.63);
  const wide=ctx.createRadialGradient(0,0,0,0,0,fall);
  wide.addColorStop(0,'#ffe1adbb');wide.addColorStop(.25,'#df9a5b66');wide.addColorStop(.58,'#ad6a382b');wide.addColorStop(1,'#6b3b1700');
  const bound=Math.hypot(w,h)*4;ctx.fillStyle=wide;ctx.fillRect(-bound,-bound,bound*2,bound*2);ctx.restore();
  const soft=ctx.createRadialGradient(w*.98,-h*.08,0,w*.98,-h*.08,Math.min(w*.51,h*.92));
  soft.addColorStop(0,'#ffd3a157');soft.addColorStop(.48,'#cf8c4935');soft.addColorStop(1,'#87491e00');
  ctx.fillStyle=soft;ctx.fillRect(0,0,w,h);
  earthSurface(t,x,y,r);
  ctx.save();ctx.lineWidth=Math.max(1,r*.014);
  const atmosphere=ctx.createLinearGradient(x-r,y+r,x+r,y-r);
  atmosphere.addColorStop(0,'#2068a700');atmosphere.addColorStop(.43,'#31b7f47f');atmosphere.addColorStop(.74,'#8de8ffbd');atmosphere.addColorStop(1,'#ffdc91b0');
  ctx.strokeStyle=atmosphere;ctx.shadowColor='#34aaf2';ctx.shadowBlur=r*.12;
  ctx.beginPath();ctx.arc(x,y,r*.997,0,tau);ctx.stroke();ctx.restore();
  // The sunlit rim is a separate reflection. It stays on the incoming side while
  // continent imagery rotates and never creates a hotspot on the night side.
  ctx.save();ctx.lineCap='round';
  const warm=ctx.createLinearGradient(x-r*.32,y-r,x+r,y+r*.40);
  warm.addColorStop(0,'#ffd4a300');warm.addColorStop(.45,'#ffd5a376');warm.addColorStop(.71,'#fff0c4e0');warm.addColorStop(1,'#e7a96300');
  ctx.strokeStyle=warm;ctx.lineWidth=Math.max(1.5,r*.024);ctx.shadowColor='#ffbc78';ctx.shadowBlur=r*.185;
  ctx.beginPath();ctx.arc(x,y,r*.997,-1.63,.39);ctx.stroke();ctx.restore();

  ctx.save();ctx.translate(x+r*1.46,y-r*.94);ctx.rotate(t*.32);
  const mr=Math.max(5,r*.165);
  if(approvedOpening.complete&&approvedOpening.naturalWidth){ctx.beginPath();ctx.arc(0,0,mr,0,tau);ctx.clip();ctx.drawImage(approvedOpening,1225,86,55,55,-mr,-mr,mr*2,mr*2);}
  else if(luna.complete&&luna.naturalWidth)ctx.drawImage(luna,-mr,-mr,mr*2,mr*2);else drawMoon(ctx,0,0,mr);ctx.restore();
  ctx.save();const mx=x+r*1.46,my=y-r*.94;ctx.beginPath();ctx.arc(mx,my,mr,0,tau);ctx.clip();const night=ctx.createLinearGradient(mx-mr,my+mr,mx+mr,my-mr);night.addColorStop(0,'#050b1b9e');night.addColorStop(.62,'#060d1900');ctx.fillStyle=night;ctx.fillRect(mx-mr,my-mr,mr*2,mr*2);ctx.restore();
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
  const painted=!!(original&&back&&approvedHangar.complete&&approvedHangar.naturalWidth);
  menu.dataset.orbitalAssets=painted?'approved-v9':'loading';
  if(painted&&!firstPaint){firstPaint=true;elapsed=0;fontMotion=0;}
  reveal();
 }
 function tick(ts){frame=0;if(!visible())return;if(last!==null&&firstPaint){
 const delta=Math.min(.067,(ts-last)/1000);elapsed+=delta;fontMotion+=delta;
 }last=ts;draw();if(!reduced.matches||decoded&&!firstPaint)frame=requestAnimationFrame(tick);}
 function refresh(){if(frame)cancelAnimationFrame(frame);frame=0;last=null;if(visible())frame=requestAnimationFrame(tick);}
 new MutationObserver(refresh).observe(menu,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',refresh);addEventListener('resize',refresh);
 reduced.addEventListener('change',refresh);atlas.addEventListener('load',refresh);luna.addEventListener('load',refresh);refresh();
 }
}
