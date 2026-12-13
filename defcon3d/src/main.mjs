import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {chooseLivery,hasLivery,liveries} from './insignias.mjs';
import {catalog,bakeVessel,paintFighter} from './meshes.mjs';
import {stageHangar} from './palco.mjs';
import {variants,template} from './jatinho-perfil.mjs';
import {loadProfile,pickShip,keepProfile} from './perfil.mjs';
const host=document.getElementById('viewport'), status=document.getElementById('status');
let renderer;
try {renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}
catch(e){status.textContent='WebGL 2 indisponível neste navegador.';throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
host.appendChild(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x07111c);scene.fog=new T.FogExp2(0x07111c,.038);
const camera=new T.PerspectiveCamera(37,1,.1,250);
const ctl=new OrbitControls(camera,renderer.domElement);ctl.enableDamping=true;ctl.enablePan=false;ctl.minDistance=2.1;ctl.maxDistance=65;
scene.add(new T.HemisphereLight(0xaaccff,0x27374c,1.4));
const key=new T.DirectionalLight(0xf1f6ff,2.55);key.position.set(-5,8,-5);scene.add(key);
const rim=new T.DirectionalLight(0x859dff,2.5);rim.position.set(6,1,4);scene.add(rim);
const fill=new T.DirectionalLight(0x68e1e1,.65);fill.position.set(0,-5,2);scene.add(fill);
stageHangar(scene);
const group=new T.Group();scene.add(group);
const profile=loadProfile(localStorage);
let choice=profile.ship, view='orbita', radius=2.3, count=0, model;
const axes={frente:new T.Vector3(.04,.33,-1),lado:new T.Vector3(1,.33,.015),popa:new T.Vector3(.04,.30,1),orbita:new T.Vector3(1,.66,-1)};
function setView(v){
 view=v;ctl.autoRotate=false;
 ctl.autoRotateSpeed=.85;
 camera.position.copy(axes[v].clone().normalize().multiplyScalar(radius*3.1/Math.min(camera.aspect,1.0)));ctl.target.set(0,.18,0);ctl.update();
 for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===v));
}
function setModel(k){
 if(model){
  model.traverse(o=>{if(o.isMesh)o.geometry.dispose();});group.remove(model);
 }
 choice=k;if(pickShip(profile,k))keepProfile(localStorage,profile);model=bakeVessel(paintFighter(catalog[k](),profile.livery));count=0;
 model.traverse(o=>{if(o.isMesh)count++;});group.add(model);
 const b=new T.Box3().setFromObject(model);radius=Math.max(...b.getSize(new T.Vector3()).toArray())*.51;
 for(const e of document.querySelectorAll('[data-ship]'))e.setAttribute('aria-pressed',String(e.dataset.ship===k));
 setView(view);
 status.hidden=true;
 const f=variants.find(v=>v.id===k),meter=n=>n.toFixed(2).replace('.',',')+' u';
 document.getElementById('ship-name').textContent=f?.nome??model.name.split(' / ')[0];
 document.getElementById('ship-profile').textContent=f?.perfil??(k==='cargueiro'?'Duas baias na proa · ponte e dois motores na popa':'Nave de reconhecimento · lentes frontais e aletas laterais');
 document.getElementById('family-size').hidden=!f;document.getElementById('livery').hidden=!f;updateLivery();
 if(f){document.getElementById('ship-span').textContent=meter(f.span);document.getElementById('ship-length').textContent=meter(f.length);}
}
function fit(){
 const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);
 camera.aspect=w/h;camera.updateProjectionMatrix();
}
const family=document.getElementById('family');
const footprint=(pts)=>pts.map(([x,z])=>x.toFixed(3)+','+z.toFixed(3)).join(' ');
family.innerHTML=variants.map(f=>{
 const s=template(f);
 return '<button type="button" data-ship="'+f.id+'"><svg aria-hidden="true" viewBox="-1.27 -1.26 2.54 2.52"><polygon class="wing" points="'+footprint(s.wingL)+'"></polygon><polygon class="wing" points="'+footprint(s.wingR)+'"></polygon><polygon class="body" points="'+footprint(s.body)+'"></polygon><polygon class="glass" points="'+footprint(s.glass)+'"></polygon></svg><span>'+f.nome+'</span></button>';
}).join('');
for(const n of [family,document.getElementById('encounter')])n.onclick=e=>{
 const b=e.target.closest('button[data-ship]');
 if(b&&n.contains(b))setModel(b.dataset.ship);
};
document.querySelector('.view').onclick=e=>{if(e.target.dataset.view)setView(e.target.dataset.view);};
addEventListener('resize',()=>{fit();setView(view);});
const liveryButtons=document.getElementById('livery-options'),note=document.getElementById('livery-note');
liveryButtons.innerHTML=Object.entries(liveries).map(([id,d])=>'<button type="button" data-livery="'+id+'" aria-label="'+d.label+'"><span aria-hidden="true">'+d.glyph+'</span> '+d.label+'</button>').join('');
function updateLivery(){
 for(const b of liveryButtons.children){b.setAttribute('aria-pressed',String(b.dataset.livery===profile.livery));b.dataset.locked=String(!hasLivery(profile,b.dataset.livery));}
 note.textContent='Selecionada: '+liveries[profile.livery].label+'. Só muda a aparência.';
}
liveryButtons.onclick=e=>{
 const b=e.target.closest('button[data-livery]');if(!b||!liveryButtons.contains(b))return;
 const def=liveries[b.dataset.livery];
 if(!chooseLivery(profile,b.dataset.livery)){note.textContent='Para liberar '+def.label+': '+def.condition;return;}
 keepProfile(localStorage,profile);setModel(choice);
};
fit();setModel(choice);
Object.defineProperty(window,'defcon3d',{value:{read:()=>({choice,view,livery:profile.livery,paint:model.children.some(x=>x.material?.name==='Pintura '+liveries[profile.livery].label),meshCount:count,triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls,frames:renderer.info.render.frame,camera:camera.position.toArray(),webgl:renderer.getContext().getParameter(renderer.getContext().VERSION)})}});
renderer.setAnimationLoop(()=>{ctl.update();renderer.render(scene,camera);});
