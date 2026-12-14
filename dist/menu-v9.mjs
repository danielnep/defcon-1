import {drawCraft} from './craft.mjs';

const tau=Math.PI*2, START=0.66, CLOUD_COLOR=[224,233,253];
export const EARTH_PERIOD=92;
const ORBITS={ship:{period:55,rx:1.47,ry:.64,phase:START,depth:1},moon:{period:83,rx:1.95,ry:.82,phase:-.68,depth:1.6}};
export function orbitAt(seconds,r,body='ship'){
 const o=ORBITS[body],a=o.phase-seconds*tau/o.period;
 const depth=o.depth*Math.sin(a), parallax=1+.09*depth;
 const dx=o.rx*r*Math.cos(a)*parallax,dy=o.ry*r*Math.sin(a)*parallax;
 const dp=.09*o.depth*Math.cos(a);
 return {dx,dy,depth,scale:parallax,heading:Math.atan2(-o.ry*(Math.cos(a)*parallax+Math.sin(a)*dp),o.rx*(Math.sin(a)*parallax-Math.cos(a)*dp))};
}
export function surfaceLight(x,y,z){return .092+.908*Math.pow(Math.max(0,x*.78+y*.30+z*.27),.76);}
export function longitudeAt(lambda,t,drift=0){const turns=lambda/tau+t*(1/EARTH_PERIOD+drift)+.44;return turns-Math.floor(turns);}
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
 const atlas=new Image(),luna=new Image(),clouds=new Image(); atlas.src=new URL('./menu-v9-earth.webp',import.meta.url).href; luna.src=new URL('./menu-v9-orbit.webp',import.meta.url).href; clouds.src=new URL('./menu-v9-cloud.webp',import.meta.url).href;
 const stars=seeds(), reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const globe=make(304,304),paint=globe.getContext('2d'),texture=paint.createImageData(304,304),samples=[];
 let surface=null, cloud=null,lastGlobe=-1;
 for(let row=0;row<304;row++)for(let col=0;col<304;col++){
  const x=(col+.5)/152-1,y=1-(row+.5)/152,q=1-x*x-y*y;
  if(q>0){const z=Math.sqrt(q);samples.push([4*(row*304+col),Math.atan2(x,z),.5-Math.asin(y)/Math.PI,surfaceLight(x,y,z),Math.min(255,(1-Math.hypot(x,y))*152*255)]);}
 }
 const approvedOpening=new Image(), approvedHangar=new Image(), root=document.documentElement;
 let decoded=false, firstPaint=false;
 function pixels(image,w,h){
  const c=make(w,h).getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0,w,h);
  const data=c.getImageData(0,0,w,h).data;
  let low=255,high=0;
  for(let i=0;i<data.length;i+=512){low=Math.min(low,data[i]);high=Math.max(high,data[i]);}
  if(high-low<15)throw Error('Invalid orbital texture');
  return data;
 }
 function progress(step,message){const p=document.getElementById('v9-load-progress'), n=document.getElementById('v9-load-status');if(p&&p.value<step)p.value=step;if(n&&message)n.textContent=message;}
 function loadFailed(){root.dataset.v9Boot='error';progress(0,'Não consegui carregar a arte da abertura.');const retry=document.getElementById('v9-load-retry');if(retry)retry.hidden=false;}
 function reveal(){
  if(!root.classList.contains('v9-preparing')||!openingCanReveal({decoded,engine:root.dataset.v9Engine==='ready',painted:firstPaint,failed:root.dataset.v9Boot==='error'}))return;
  progress(4,'Jogo pronto.');root.dataset.v9Boot='revealed';root.classList.remove('v9-preparing');menu.inert=false;menu.setAttribute('aria-busy','false');document.getElementById('splash').hidden=true;document.dispatchEvent(new Event('defcon:v9-opening-ready'));
 }
 document.addEventListener('defcon:v9-engine-ready',()=>{if(decoded)progress(3,'Preparando a primeira cena…');refresh();reveal();});
 fetch(new URL('./menu-v9.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('asset V9');return r.json()}).then(r=>{
  progress(1,'Decodificando as texturas…');approvedOpening.src=r.opening;approvedHangar.src=r.hangar;
  return Promise.all([atlas,luna,clouds,approvedOpening,approvedHangar].map(img=>img.decode()));
 }).then(()=>{surface=pixels(atlas,1536,768);cloud=pixels(clouds,1024,512);decoded=true;progress(2,'Texturas prontas; preparando a cena…');refresh();}).catch(loadFailed);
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
  const frame=Math.floor(t*24);
  if(frame!==lastGlobe){
   lastGlobe=frame;const seconds=frame/24,dst=texture.data;
   for(const [i,lambda,v,light,alpha] of samples){
    const bi=(Math.min(767,Math.floor(v*768))*1536+Math.floor(longitudeAt(lambda,seconds)*1536))*4;
    const ci=(Math.min(511,Math.floor(v*512))*1024+Math.floor(longitudeAt(lambda,seconds,1/2700)*1024))*4;
    const f=Math.max(0,(cloud[ci]-36)/219)*.69;
    for(let k=0;k<3;k++)dst[i+k]=(surface[bi+k]*(1-f)+CLOUD_COLOR[k]*f)*light;
    dst[i+3]=alpha;
   }
   paint.putImageData(texture,0,0);
  }
  ctx.drawImage(globe,x-r,y-r,2*r,2*r);
 }
 function drawMoonAt(m,x,y,r){
  const mr=Math.max(5,r*.151)*m.scale,mx=x+m.dx,my=y+m.dy;
  ctx.save();ctx.translate(mx,my);ctx.beginPath();ctx.arc(0,0,mr,0,tau);ctx.clip();
  ctx.drawImage(approvedOpening,1225,86,55,55,-mr,-mr,mr*2,mr*2);ctx.restore();
 }
 function drawShipAt(p,x,y,size){
  ctx.save();ctx.translate(x+p.dx,y+p.dy);ctx.rotate(p.heading);approvedShip(size*p.scale);ctx.restore();
 }
 function trails(u,r,x,y,size,front){
  for(const side of [-1,1]){
   const p=orbitAt(u,r),start=orbitAt(u-2.2,r);
   const glow=ctx.createLinearGradient(x+p.dx,y+p.dy,x+start.dx,y+start.dy);
   glow.addColorStop(0,'#95f4ffda');glow.addColorStop(.42,'#33cfff90');glow.addColorStop(1,'#309aff00');
   ctx.save();ctx.strokeStyle=glow;ctx.lineWidth=1.5;ctx.shadowColor='#1bbdff';ctx.shadowBlur=8;ctx.beginPath();
   let prev=null;
   for(let n=0;n<=25;n++){
    const q=orbitAt(u-.30-n*.09,r),off=side*size*q.scale*.40;
    const pt=[x+q.dx-Math.sin(q.heading)*off,y+q.dy+Math.cos(q.heading)*off];
    if((q.depth>=0)===front){
     if(!prev)ctx.moveTo(...pt);else ctx.lineTo(...pt);
     prev=pt;
    }else prev=null;
   }ctx.stroke();ctx.restore();
  }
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
  const moonOrbit=Math.min(r,Math.min(x,w-x)/2.24);
  const px=orbitAt(u,r),mp=orbitAt(u,moonOrbit,'moon'),size=Math.max(13,Math.min(30,r*.201));
  if(mp.depth<0)drawMoonAt(mp,x,y,r);
  trails(u,r,x,y,size,false);if(px.depth<0)drawShipAt(px,x,y,size);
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

  if(mp.depth>=0)drawMoonAt(mp,x,y,r);
  trails(u,r,x,y,size,true);if(px.depth>=0)drawShipAt(px,x,y,size);
  const painted=!!(surface&&cloud&&approvedHangar.naturalWidth&&approvedOpening.naturalWidth);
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
