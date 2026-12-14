import {earthPassageGate,EARTH_PROTECTION} from './earth-passage.mjs';
import {orbitalEye} from './orbital-view.mjs';

const TAU=Math.PI*2, RANGE=1500;
export const BASE_OUTLINE=[[-25,-99],[25,-99],[45,-79],[52,-56],[80,-32],[87,-20],[87,27],[73,46],[60,71],[38,94],[25,94],[25,84],[-25,84],[-25,94],[-38,94],[-60,71],[-73,46],[-87,27],[-87,-20],[-80,-32],[-52,-56],[-45,-79]];
export const COMBAT_MODES={campaign:'Campanha',endless:'Sobrevivência',duel:'Duelo'};
export function radarProject(contact,pilot,w,h){
 const x=contact.x-pilot.x,y=contact.y-pilot.y;
 const scale=Math.min(w*.5-14,h*.5-14)/RANGE;
 const edge=Math.max(1,Math.abs(x)*scale/(w*.5-14),Math.abs(y)*scale/(h*.5-14));
 return [w*.5+x*scale/edge,h*.5+y*scale/edge,edge>1];
}
export function radarMark(type){
 return type==='pilot'||type==='hostile'||type==='ally'||type==='courier'||type==='carrier'?'arrow':type;
}
export function arenaContacts(game){
 const {player:p,orbitalDock:base}=game, here=([x,y])=>Math.hypot(x-p.x,y-p.y)<RANGE*1.15;
 if(!p)return [];
 const all=[];
 const add=(type,o,color)=>{if(o&&!o.dead&&Number.isFinite(o.x)&&Number.isFinite(o.y))all.push({...o,type,color});};
 add('earth',orbitalEye,'#8abafa');
 if(game.mode==='campaign'&&base){
  add('base',base,base.hp>0?'#7af1ea':'#8198a9');
  add('portal',earthPassageGate(game),'#70dbff');
  for(const w of base.wings||[])if(w.hp!==0)add('ally',w,'#6de3dd');
 }
 for(const e of (game.enemies||[]))if(!e.dead&&e.hp>0&&here([e.x,e.y])){
  if(e.warning>0)add('portal',e,'#dfa5f2');
  else add(e.interceptCourier?'courier':'hostile',e,e.interceptCourier?'#ffd09d':'#efa8dc');
 }
 for(const e of (game.escorts||[]))if(e.hp>0&&!e.dead&&here([e.x,e.y]))add('ally',e,'#82d9ef');
 add('carrier',game.hostileCarrier,'#ffb8e6');
 if(game.boss?.hp>0)add('carrier',game.boss,'#ffc1f1');
 for(const e of (game.asteroids||[]).filter(a=>a.collidable!==false&&here([a.x,a.y])).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,12))add('asteroid',e,'#9aaabd');
 add('pilot',p,'#f6fcff');
 return all;
}
export function placeRadarGlyphs(contacts,p,w,h){
 const order={pilot:0,base:1,earth:2,portal:3,carrier:4,courier:5,hostile:6,ally:7,asteroid:8};
 const arranged=[];
 for(const t of [...contacts].sort((a,b)=>order[a.type]-order[b.type])){
  const [x,y,out]=radarProject(t,p,w,h);
  const size=t.type==='pilot'?12:t.type==='carrier'?11:t.type==='base'?9:t.type==='asteroid'?4.4:7;
  let gx=x,gy=y,ok=false;
  const free=(u,v)=>u>=size+3&&u<=w-size-3&&v>=size+3&&v<=h-size-3&&!(u>w-32&&v<18+size)
    &&arranged.every(a=>Math.hypot(a.gx-u,a.gy-v)>=a.size+size+2);
  if(t.type==='pilot'||free(x,y))ok=true;
  for(const step of [10,16,22,29]){
   if(ok)break;
   for(const a of [0,Math.PI,Math.PI/2,-Math.PI/2,Math.PI/4,-Math.PI/4,Math.PI*3/4,-Math.PI*3/4]){
    const u=x+Math.cos(a)*step,v=y+Math.sin(a)*step;if(free(u,v)){gx=u;gy=v;ok=true;break;}
   }
  }
  if(ok)arranged.push({t,x,y,gx,gy,out,size});
 }
 return arranged;
}
export function drawArenaRadar(c,w,h,game){
 c.clearRect(0,0,w,h);const cx=w/2,cy=h/2,p=game.player;if(!p)return;
 c.save();c.strokeStyle='#9cb5c43b';c.lineWidth=1;
 for(let i=1;i<7;i++){c.beginPath();c.moveTo(w*i/7,0);c.lineTo(w*i/7,h);c.stroke();}
 for(let i=1;i<5;i++){c.beginPath();c.moveTo(0,h*i/5);c.lineTo(w,h*i/5);c.stroke();}
 c.beginPath();c.moveTo(cx,2);c.lineTo(cx,h-2);c.moveTo(3,cy);c.lineTo(w-3,cy);c.stroke();
 c.font='bold 14px monospace';c.fillStyle='#ceecff';c.textAlign='right';c.fillText('N ↑',w-7,15);
 for(const {t,x,y,gx,gy,out,size:s} of placeRadarGlyphs(arenaContacts(game),p,w,h)){
  const mark=radarMark(t.type);
  if(Math.hypot(gx-x,gy-y)>2){c.save();c.strokeStyle=t.color+'71';c.lineWidth=.9;c.beginPath();c.moveTo(x,y);c.lineTo(gx,gy);c.stroke();c.restore();}
  c.save();c.translate(gx,gy);c.lineWidth=t.type==='pilot'?2.3:1.7;c.strokeStyle=t.color;c.fillStyle=t.color;c.globalAlpha=out?.54:1;c.beginPath();
  if(mark==='arrow'){c.rotate(Number.isFinite(t.angle)?t.angle:-Math.PI*.5);c.moveTo(s,0);c.lineTo(-s*.64,-s*.62);c.lineTo(-s*.36,0);c.lineTo(-s*.64,s*.62);c.closePath();if(t.type==='pilot')c.fill();else c.stroke();}
  else if(mark==='base'){BASE_OUTLINE.forEach(([u,v],i)=>i?c.lineTo(u*s/95,v*s/95):c.moveTo(u*s/95,v*s/95));c.closePath();c.stroke();c.beginPath();c.moveTo(0,-s*.66);c.lineTo(0,s*.57);c.stroke();}
  else if(mark==='portal'){c.arc(0,0,s,.42,TAU-.35);c.stroke();c.beginPath();c.arc(0,0,s*.53,1.0,4.65);c.stroke();}
  else if(mark==='asteroid'){for(let k=0;k<6;k++){const a=(k+.33)*TAU/6,r=s*(k%3===1?.74:1.13);if(k)c.lineTo(Math.cos(a)*r,Math.sin(a)*r);else c.moveTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.stroke();}
  else{c.arc(0,0,s,0,TAU);c.stroke();c.beginPath();c.ellipse(0,0,s*.38,s,0,0,TAU);c.stroke();}
  c.restore();
 }
 c.restore();
}
export function arenaTelemetry(g){
 const stage=g.escalation,earth=g.mode==='campaign'&&g.earthPassage?Math.max(0,EARTH_PROTECTION-g.earthPassage.breaches):null;
 return {mode:COMBAT_MODES[g.mode]??'',seconds:Math.max(0,g.time||0),earth,
  wave:g.mode==='campaign'?(stage?Math.min(stage.rank+1,6)+' / 6':String((g.stage??0)+1)):'',reserve:g.reserveEnabled&&!g.player.reserveUsed,
  boost:Math.round(Math.max(0,Math.min(1,1-(g.player.dashCd??0)/(g.dashMax||1)))*100)};
}
export function portalCurve(t,arm,steps=28){
 return Array.from({length:steps+1},(_,i)=>{const f=i/steps,r=.16+f*.91,a=arm*TAU/4+f*4.5-t*1.9;return [Math.cos(a)*r,Math.sin(a)*r];});
}
export function drawArenaPortal(c,x,y,r,t,style='earth',fx=true,opacity=1){
 if(!(r>1))return;
 c.save();c.translate(x,y);c.globalAlpha=opacity;
 const earth=style==='earth',outer=earth?'#3cedf6':'#e491ff',inner=earth?'#d3ffff':'#ffdaee';
 if(fx){
  const glow=c.createRadialGradient(0,0,r*.12,0,0,r*1.27);
  glow.addColorStop(0,earth?'#08161cc7':'#150e1bcc');glow.addColorStop(.43,outer+'38');glow.addColorStop(.70,outer+'40');glow.addColorStop(1,outer+'00');
  c.fillStyle=glow;c.beginPath();c.arc(0,0,r*1.27,0,TAU);c.fill();
 }
 c.lineCap='round';
 for(let i=0;i<4;i++){
  const pts=portalCurve(t,i,fx?24:14),a=pts[0],b=pts.at(-1);
  const fade=c.createLinearGradient(a[0]*r,a[1]*r,b[0]*r,b[1]*r);
  fade.addColorStop(0,outer+'21');fade.addColorStop(.38,inner+'e9');fade.addColorStop(.73,outer+'ca');fade.addColorStop(1,outer+'12');
  c.beginPath();for(const [n,pt] of pts.entries())if(n)c.lineTo(pt[0]*r,pt[1]*r);else c.moveTo(pt[0]*r,pt[1]*r);
  if(fx){c.lineWidth=Math.max(2,r*.17);c.strokeStyle=outer+'36';c.stroke();}
  c.strokeStyle=fade;c.lineWidth=Math.max(1,r*.056);c.stroke();
 }
 c.restore();
}

export function arenaEarthArt(surface){
 const canvas=surface(160,160), g=canvas?.getContext('2d');
 if(!g||typeof Image!=='function')return null;
 const atlases=['menu-v9-earth.webp','menu-v9-cloud.webp'].map(file=>{
  const img=new Image();img.src=new URL('./'+file,import.meta.url).href;return img;
 });
 let maps=null,failed=false,last=-1; const moon=new Image();moon.src=new URL('./menu-v9-orbit.webp',import.meta.url).href;
 function pixels(img,w,h){const b=surface(w,h),q=b.getContext('2d',{willReadFrequently:true});q.drawImage(img,0,0,w,h);return q.getImageData(0,0,w,h).data;}
 Promise.all(atlases.map(img=>img.decode())).then(()=>{maps=[pixels(atlases[0],768,384),pixels(atlases[1],512,256)];}).catch(()=>{failed=true;});
 const frame=g.createImageData(160,160),out=frame.data,rows=[];
 for(let y=0;y<160;y++)for(let x=0;x<160;x++){
  const u=(x+.5)/80-1,v=1-(y+.5)/80,l=u*u+v*v;if(l>=1)continue;
  const z=Math.sqrt(1-l),light=.09+.91*Math.pow(Math.max(0,u*.78+v*.30+z*.27),.76);
  rows.push([(y*160+x)*4,Math.atan2(u,z)/TAU+.44,.5-Math.asin(v)/Math.PI,light,Math.min(255,(1-Math.sqrt(l))*80*255)]);
 }
 return {draw(c,x,y,r,t){
  if(failed||!maps)return false;
  const tick=Math.floor(t*9);
  if(last!==tick){
   last=tick;
   const spin=tick/(9*92),drift=tick/(9*2700);
   for(const [i,lon,lat,light,a] of rows){
    const u=lon+spin,l=u-Math.floor(u),du=u+drift,cx=du-Math.floor(du);
    const m=(Math.floor(lat*384)*768+Math.floor(l*768))*4;
    const c=(Math.floor(lat*256)*512+Math.floor(cx*512))*4;
    const f=Math.max(0,(maps[1][c]-36)/219)*.69;
    out[i]=(maps[0][m]*(1-f)+224*f)*light;
    out[i+1]=(maps[0][m+1]*(1-f)+233*f)*light;
    out[i+2]=(maps[0][m+2]*(1-f)+253*f)*light;out[i+3]=a;
   }
   g.putImageData(frame,0,0);
  }
  c.drawImage(canvas,x-r,y-r,r*2,r*2);
  c.save();c.lineWidth=Math.max(1,r*.013);const h=c.createLinearGradient(x-r,y+r,x+r,y-r);
  h.addColorStop(0,'#2669a400');h.addColorStop(.80,'#79e9ffa8');h.addColorStop(1,'#ffe6a9dd');
  c.strokeStyle=h;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
  c.globalAlpha*=.85;const mr=r*.14,mx=x+r*1.78,my=y+r*.10;
  if(moon.complete&&moon.naturalWidth){c.beginPath();c.arc(mx,my,mr,0,TAU);c.clip();c.drawImage(moon,mx-mr,my-mr,mr*2,mr*2);}else{c.fillStyle='#aeb8ca';c.beginPath();c.arc(mx,my,mr,0,TAU);c.fill();}
  c.restore();return true;
 }};
}
function timeRecordKey(pilot,difficulty){
 return /^pilot-\d{1,6}$/.test(pilot)&&['cadet','pilot','ace'].includes(difficulty)?'arena-v9:recorde:'+pilot+':'+difficulty:null;
}
export function recordSurvival(storage,pilot,difficulty,seconds=null){
 const key=timeRecordKey(pilot,difficulty);if(!key)return 0;
 let previous=0;
 try{const v=Number(storage?.getItem(key));if(Number.isFinite(v)&&v>=0)previous=v;}catch{}
 const candidate=Number.isFinite(seconds)&&seconds>=0?Math.floor(seconds):0;
 if(candidate<=previous)return previous;
 try{storage?.setItem(key,String(candidate));}catch{}
 return candidate;
}
