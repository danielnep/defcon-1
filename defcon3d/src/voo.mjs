import * as T from 'three';
import {vanguarda,cargueiro} from './meshes.mjs';
import {flightState,stepFlight,cameraState,followCamera,cameraLens} from './voo-core.mjs';
const host=document.querySelector('#space'),status=document.querySelector('#status');
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}
catch(e){status.textContent='WebGL 2 indisponível.';throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.45));
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.01;
host.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x050d18);
const camera=new T.PerspectiveCamera(42,1,.10,2200);
const pilot=vanguarda(),station=cargueiro();station.rotation.y=Math.PI*.072;pilot.rotation.order='YXZ';
scene.add(pilot,station);
scene.add(new T.HemisphereLight(0xabe4ff,0x3a4c68,1.65));
for(const [h,i,pos] of [[0xe2f2ff,2.8,[-7,11,-6]],[0x8bb6fb,2.5,[9,5,8]],[0x75d1d6,.9,[-2,-8,5]]]){
 const l=new T.DirectionalLight(h,i);l.position.set(...pos);scene.add(l);
}
const positions=[],cols=[];
for(let i=1;i<=680;i++){
 const noise=x=>{const n=Math.sin(x*127.1+71.7)*43758.5453;return n-Math.floor(n);};
 const theta=6.283*noise(i), h=2*noise(i+900)-1,r=72+150*noise(i+1800);
 const k=Math.sqrt(1-h*h);
 positions.push(Math.cos(theta)*r*k,h*r,Math.sin(theta)*r*k);
 const f=.38+.58*noise(i+2700);cols.push(f*.67,f*.84,f);
}
const geom=new T.BufferGeometry();
geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));geom.setAttribute('color',new T.Float32BufferAttribute(cols,3));
const stars=new T.Points(geom,new T.PointsMaterial({size:.34,vertexColors:true,transparent:true,opacity:.88}));scene.add(stars);
const data=flightState(),follow=cameraState(data),keys=new Set(),input={turn:0,throttle:0,brake:false};
let started=false,drag=null,previous=null,elapsed=0;
const clamp=(x,m=1)=>Math.min(m,Math.max(-m,x));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const buttons={brake:false,boost:false};
addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)){keys.add(e.code);e.preventDefault();}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();drag=null;buttons.brake=buttons.boost=false;});
host.addEventListener('pointerdown',e=>{if(!started||drag)return;drag={id:e.pointerId,x:e.clientX,turn:0};host.setPointerCapture(e.pointerId);});
host.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)drag.turn=clamp((e.clientX-drag.x)/60);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])host.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null;});
for(const b of document.querySelectorAll('[data-control]')){
 const n=b.dataset.control;
 b.onpointerdown=e=>{buttons[n]=true;b.setPointerCapture(e.pointerId);};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>buttons[n]=false;
}
document.getElementById('start').onclick=()=>{started=true;document.getElementById('ready').hidden=true;document.getElementById('controls').hidden=false;};
function fit(){
 const w=innerWidth,h=innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.fov=cameraLens(camera.aspect);camera.updateProjectionMatrix();
}
fit();addEventListener('resize',fit);
let cam=null;
renderer.setAnimationLoop((time)=>{
 const dt=previous===null?0:Math.min((time-previous)*.001,.045);previous=time;
 if(started){
   input.turn=drag?.turn??(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')));
   input.brake=buttons.brake||keys.has('ArrowDown');
   input.throttle=buttons.boost||keys.has('ArrowUp')||keys.has('Space')?1:drag?.turn!==undefined?.75:.28;
   stepFlight(data,input,dt,{reduced:reduced.matches});
   elapsed+=dt;if(elapsed>.18){status.textContent='IMPULSO '+Math.round(Math.hypot(data.vx,data.vz))+' U/S';elapsed=0;}
 }
 pilot.position.set(data.x,.34,data.z);pilot.rotation.set(0,data.yaw,data.roll,'YXZ');
 cam=followCamera(follow,data,dt);camera.position.set(...cam.eye);camera.up.set(...cam.up);camera.lookAt(...cam.target);
 stars.position.set(data.x*.24,0,data.z*.24);
 renderer.render(scene,camera);
});
Object.defineProperty(window,'defconVoo',{value:{read:()=>({started,player:{...data},stationYaw:station.rotation.y,camera:cam,fov:camera.fov,triangles:renderer.info.render.triangles,webgl:renderer.getContext().getParameter(renderer.getContext().VERSION)})}});
