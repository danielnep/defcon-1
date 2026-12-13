import * as T from 'three';
import {vanguarda,cargueiro,sonda,bakeVessel} from '../src/meshes.mjs';
import {validateTrace} from './frame-v1.mjs';
const read=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({canvas:read('world'),antialias:true,alpha:true,powerPreference:'low-power'});
renderer.setClearColor(0,0);renderer.setPixelRatio(1);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.1,800);
scene.add(new T.HemisphereLight(0xc8eaff,0x2a3852,2));
const key=new T.DirectionalLight(0xc9ecff,2.15);key.position.set(-5,9,-2);scene.add(key);
const geometry={pilot:bakeVessel(vanguarda()),base:bakeVessel(cargueiro()),enemy:bakeVessel(sonda())};
const layers=new Map(),material={
 rock:new T.MeshStandardMaterial({color:0x647481,roughness:.88}),shot:new T.MeshBasicMaterial({color:0x83eaff}),hostile:new T.MeshBasicMaterial({color:0xffa47a}),gate:new T.MeshBasicMaterial({color:0x74e9ef,transparent:true,opacity:.62}),fragment:new T.MeshBasicMaterial({color:0xb8d9f4})};
const rock=new T.IcosahedronGeometry(1,1),dot=new T.SphereGeometry(1,5,5),ring=new T.TorusGeometry(1,.043,5,30);
function create(kind){
 if(kind==='pilot'||kind==='friend')return geometry.pilot.clone(true);
 if(kind==='base')return geometry.base.clone(true);
 if(kind==='enemy'||kind==='mother')return geometry.enemy.clone(true);
 return new T.Mesh(kind==='gate'?ring:kind==='rock'?rock:dot,material[kind]);
}
function object(kind,id){
 const k=kind+':'+id;
 if(!layers.has(k)){const x=create(kind);scene.add(x);layers.set(k,x); }
 return layers.get(k);
}
const ratio=30;
function place(kind,list){
 list.forEach((s,index)=>{
  const r=object(kind,s.id+':'+index);r.visible=true;r.position.set(s.x/ratio,kind==='rock'?-.2:.22,s.y/ratio);
  const sb=s.r/ratio;
  const m=kind==='base'?Math.max(.6,sb/3.2):kind==='pilot'?.49:kind==='friend'?.34:kind==='enemy'?.45:kind==='mother'?1.7:Math.max(.045,sb);
  r.scale.setScalar(m);if(kind==='gate')r.rotation.set(-Math.PI/2,0,0);
  else r.rotation.set(kind==='pilot'?(s.pitch||0):0,-s.angle-Math.PI/2,kind==='pilot'||kind==='mother'?(s.bank||0):0);
 });
}
function radar(f){
 const c=read('radar').getContext('2d');c.clearRect(0,0,146,86);c.strokeStyle='#195569';c.lineWidth=.6;
 for(let x=13;x<146;x+=12){c.beginPath();c.moveTo(x,0);c.lineTo(x,86);c.stroke();}
 for(let y=7;y<86;y+=12){c.beginPath();c.moveTo(0,y);c.lineTo(146,y);c.stroke();}
 const dot=(z,color)=>{
  c.fillStyle=color;c.fillRect(72+Math.max(-68,Math.min(68,(z.x-f.pilot.x)/16)),43+Math.max(-38,Math.min(38,(z.y-f.pilot.y)/16)),3,3);
 };
 dot(f.pilot,'#fff');if(f.base)dot(f.base,'#80f3ff');f.friends.items.forEach(v=>dot(v,'#96e3aa'));f.enemies.items.forEach(v=>dot(v,'#ff9a95'));
}
function backdrop(f){
 const e=read('earth'),a=f.earth;if(!a){e.hidden=true;return;}
 e.hidden=false;const span=(a.r||35)*176/72,x=a.x-span/2,y=a.y-span/2,i=(Math.round(f.t*3.8*180/720)%180+180)%180;
 Object.assign(e.style,{width:span+'px',height:span+'px',left:x+'px',top:y+'px',backgroundImage:'url(./earth-rotation.webp)',backgroundSize:span*12+'px '+span*15+'px',backgroundPosition:(-(i%12)*span)+'px '+(-Math.floor(i/12)*span)+'px'});
}
function corridor(f){
 const el=read('passage'),[w,h]=f.viewport;
 if(el.width!==w||el.height!==h){el.width=w;el.height=h;}
 const c=el.getContext('2d');c.clearRect(0,0,w,h);
 if(!f.gate||!f.earth)return;
 const xyz=new T.Vector3(f.gate.x/ratio,.23,f.gate.y/ratio).project(camera);
 const gx=(xyz.x*.5+.5)*w,gy=(.5-xyz.y*.5)*h,dx=f.earth.x-gx,dy=f.earth.y-gy;
 const n=Math.hypot(dx,dy),rad=Math.max(6,f.gate.r*f.camera.zoom*.88);
 if(gx< -40||gx>w+40||gy< -40||gy>h+40)return;
 c.save();
 if(n>20){
  const grad=c.createLinearGradient(gx,gy,gx+dx,gy+dy);grad.addColorStop(0,'#8beafaac');grad.addColorStop(1,'#74a6dc12');
  c.strokeStyle=grad;c.lineWidth=1.25;
  for(const side of [-1,1]){
   c.beginPath();c.moveTo(gx,gy);
   for(let k=1;k<=22;k++){const t=k/22,d=Math.sin(t*Math.PI)*Math.sin(t*10-f.t*2+side)*9,cx=gx+t*dx-d*dy/n,cy=gy+t*dy+d*dx/n;c.lineTo(cx,cy);}
   c.stroke();
  }
 }
 c.translate(gx,gy);c.rotate(Math.atan2(dy,dx));const light=c.createRadialGradient(0,0,rad*.2,0,0,rad*1.7);
 light.addColorStop(0,'#061625b5');light.addColorStop(.56,'#39c6e233');light.addColorStop(1,'#59d2ee00');
 c.fillStyle=light;c.beginPath();c.ellipse(0,0,rad*1.75,rad*1.22,0,0,Math.PI*2);c.fill();
 for(let j=0;j<4;j++){const k=((f.t*.24+j/4)%1);c.strokeStyle='rgba(119,226,246,'+(1-k)*.66+')';c.lineWidth=1;c.beginPath();c.ellipse(0,0,rad*(.38+k*1.05),rad*(.25+k*.66),0,k*.7,k*.7+5.4);c.stroke();}
 c.restore();
}
function draw(f,index,overlays=true){
 for(const m of layers.values())m.visible=false;
 place('pilot',[f.pilot]);if(f.base)place('base',[f.base]);if(f.mother)place('mother',[f.mother]);if(f.gate)place('gate',[f.gate]);
 for(const [name,key] of [['enemy','enemies'],['friend','friends'],['rock','rocks'],['shot','shots'],['hostile','hostile'],['fragment','particles']])place(name,f[key].items);
 const [w,h]=f.viewport,zoom=Math.max(.2,f.camera.zoom),pitch=.21,heading=-Math.PI/2-f.camera.yaw,
  dx=Math.cos(heading),dz=Math.sin(heading),half=h*.5/ratio/zoom,dist=half/Math.tan(camera.fov*Math.PI/360);
 if(renderer.domElement.width!==w||renderer.domElement.height!==h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 camera.position.set(f.camera.x/ratio-dx*Math.sin(pitch)*dist,Math.cos(pitch)*dist,f.camera.y/ratio-dz*Math.sin(pitch)*dist);
 camera.lookAt(f.camera.x/ratio,0,f.camera.y/ratio);renderer.render(scene,camera);
 if(overlays){
  backdrop(f);corridor(f);radar(f);read('life').textContent='CASCO '+f.overlays.hull;read('shield').textContent='ESCUDO '+f.overlays.shield;
  read('wave').textContent=f.overlays.wave;read('alert').textContent=f.overlays.alert;read('position').textContent='QUADRO '+index+' · '+f.t.toFixed(2)+' s';
 }
 return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,visible:[...layers.values()].filter(v=>v.visible).length};
}
const width=innerWidth>innerHeight?800:390;
const url='./'+width+'-trace.json',trace=await (await fetch(url,{cache:'no-store'})).json(),meta=validateTrace(trace.frames);
window.replayLab={show:i=>draw(trace.frames[i],i),async overlay(i){const image=read('captured-hud');image.src='./'+width+'-hud-'+i+'.png';await image.decode();image.hidden=false;return [image.naturalWidth,image.naturalHeight];},frames:trace.frames.length,revision:trace.revision,meta,times:trace.frames.map(f=>f.t),samples:trace.samples,
 cost(rounds=2){const a=[];for(let j=0;j<rounds;j++)for(const [i,f] of trace.frames.entries()){const t=performance.now();draw(f,i,false);a.push(performance.now()-t);}a.sort((x,y)=>x-y);return {unit:'CPU submission only',peak:a.at(-1),p50:a[Math.floor(.50*a.length)],p95:a[Math.floor(.95*a.length)],n:a.length};}};
window.replayLab.show(trace.samples[0]);
