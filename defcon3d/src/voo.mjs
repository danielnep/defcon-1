import {makeEarth} from './terra.mjs';
import {axis,mountControls} from './comandos.mjs';
import './comandos.css';
import * as T from 'three';
import {vanguarda,cargueiro,enemyCraft,catalog,bakeVessel,paintFighter} from './meshes.mjs';
import {combatState,stepCombat,RUPTURE,CORRIDOR} from './combate.mjs';
import {attacks} from './ameaca.mjs';
import {briefing} from './briefing.mjs';
import {flightState,stepFlight,cameraState,followCamera,cameraLens} from './voo-core.mjs';
import {loadProfile,keepProfile,finishSortie} from './perfil.mjs';
import {directorAudio} from './audio.mjs';
import {readCampaign,saveCampaign,clearCampaign,applyCheckpoint} from './checkpoint.mjs';
import {nebulaTexture} from './palco.mjs';
import {makeCombatFeedback} from './feedback.mjs';
const host=document.querySelector('#space'),status=document.querySelector('#status');
const params=new URLSearchParams(location.search);
const requested=params.get('modo');
const session=['campaign','infinite','duel'].includes(requested)?requested:params.get('missao')==='terra'?'proof':'free';
const mission=session!=='free';
const names={campaign:'CAMPANHA',infinite:'INFINITO',duel:'DUELO',proof:'DEFESA DA TERRA · PROVA DE COMBATE'};

const ready=document.querySelector('#ready'),hud=document.querySelector('#combat-state'),alarm=document.querySelector('#alarm'),result=document.querySelector('#result'),pause=document.querySelector('#pause');
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}
catch(e){status.textContent='WebGL 2 indisponível.';throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.45));
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.01;
host.append(renderer.domElement);
const scene=new T.Scene();scene.background=nebulaTexture();
const camera=new T.PerspectiveCamera(42,1,.10,2200);
const profile=loadProfile(localStorage),audio=directorAudio();
const pilot=bakeVessel(paintFighter((catalog[profile.ship]??vanguarda)(),profile.livery)),station=bakeVessel(cargueiro());station.rotation.y=Math.PI*.072;pilot.rotation.order='YXZ';
pilot.scale.setScalar(1.26);scene.add(pilot,station);
const pilotMark=new T.Mesh(new T.TorusGeometry(1.61,.027,5,28,2.23),new T.MeshBasicMaterial({color:0x8dfff1,transparent:true,opacity:.73,depthWrite:false}));
pilotMark.rotation.set(-Math.PI/2,0,-Math.PI*.32);
const pilotLight=new T.Group();pilotLight.add(pilotMark);scene.add(pilotLight);
const feedback=makeCombatFeedback(scene);
function portal(color,r,x,z){
 const g=new T.Group();g.position.set(x,.22,z);
 for(let i=0;i<4;i++){
  const m=new T.Mesh(new T.TorusGeometry(r-i*.17,.022,8,48,Math.PI*(1.77-.14*i)),
   new T.MeshBasicMaterial({color,transparent:true,opacity:.71-i*.13}));
  m.rotation.set(-Math.PI/2,0,i*.79);g.add(m);
 }
 scene.add(g);return g;
}
const rift=portal(0xd796fe,1.02,RUPTURE.x,RUPTURE.z),corridor=portal(0x74e4e8,1.24,CORRIDOR.x,CORRIDOR.z);
rift.visible=false;corridor.visible=mission;
const hostiles=Object.fromEntries(['sonda','agulha','manta','ferrao','forja','cerbero','nemesis'].map(n=>{
 const m=bakeVessel(enemyCraft(n));m.visible=false;scene.add(m);return [n,m];
}));
const escort=bakeVessel(vanguarda());escort.scale.setScalar(.71);escort.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.multiply(new T.Color(0x709d98));}});escort.visible=false;scene.add(escort);
const laserMaterial=new T.MeshBasicMaterial({color:0x8fcfff});
const lasers=Array.from({length:18},()=>{const m=new T.Mesh(new T.BoxGeometry(.045,.045,.48),laserMaterial);m.visible=false;scene.add(m);return m;});
const shapeColors={único:0xf6ac87,duplo:0xffd295,leque:0xafb3ff,pulso:0xf5d287,pesada:0xf4aafc,cruzada:0xf19ba6,capital:0xffceb1};
const hostileM=new T.MeshBasicMaterial({color:0xffa779});
const materials=Object.fromEntries(Object.entries(shapeColors).map(([style,h])=>[style,new T.MeshBasicMaterial({color:h})]));
const forecast=new T.Mesh(new T.TorusGeometry(.9,.028,8,44),new T.MeshBasicMaterial({color:0xffc5a3,transparent:true,opacity:.66}));
forecast.rotation.x=-Math.PI/2;forecast.visible=false;scene.add(forecast);
const hostileLasers=Array.from({length:36},()=>{const m=new T.Mesh(new T.BoxGeometry(.065,.065,.40),hostileM);m.visible=false;scene.add(m);return m;});
const globe=makeEarth();globe.visible=mission;scene.add(globe);
scene.add(new T.HemisphereLight(0xadd9ff,0x22334d,1.04));
for(const [h,i,pos] of [[0xf3f9ff,3.4,[-9,13,-5]],[0x879cf8,1.28,[11,4,5]],[0x67c9cd,.63,[-2,-8,5]]]){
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
let started=false,drag=null,brakeSteer=null,previous=null,elapsed=0,combat=combatState(session),shownOutcome=null;
const clamp=(x,m=1)=>Math.min(m,Math.max(-m,x));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const buttons={brake:false,boost:false,fire:false,defense:false,left:false,right:false};
let mode='joystick', stickState=null;
const stick=document.querySelector('#stick'), lateral=document.querySelector('#lateral');
const pauseSettings=document.querySelector('#pause-settings');
function resetStick(){stickState=null;stick.style.setProperty('--stick-x','0px');stick.style.setProperty('--stick-y','0px');}
function clearInput(){keys.clear();drag=null;brakeSteer=null;resetStick();for(const n of Object.keys(buttons))buttons[n]=false;}
function syncInputLabel(){
 document.querySelector('#briefing-input').textContent=matchMedia('(pointer:coarse)').matches
  ? (mode==='lateral'?'Segure ◀ ou ▶ para virar. Use Freio e Impulso para controlar a velocidade.':'Arraste o joystick para virar; empurre para cima para acelerar.')
  : 'Setas para pilotar · Espaço para disparar · F para Defesa';
}
const controlSettings=mountControls([document.querySelector('#briefing-settings'),pauseSettings],next=>{
 mode=next;clearInput();stick.hidden=next!=='joystick';lateral.hidden=next!=='lateral';syncInputLabel();
});
stick.addEventListener('pointerdown',e=>{if(stickState)return;stickState={id:e.pointerId,x:e.clientX,y:e.clientY,turn:0,throttle:0};stick.setPointerCapture(e.pointerId);});
stick.addEventListener('pointermove',e=>{if(stickState?.id!==e.pointerId)return;const x=e.clientX-stickState.x,y=e.clientY-stickState.y,r=Math.max(28,Math.hypot(x,y));stickState.turn=axis(x/r);stickState.throttle=Math.max(0,axis(-y/r));stick.style.setProperty('--stick-x',x/r*16+'px');stick.style.setProperty('--stick-y',y/r*16+'px');});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(ev,e=>{if(stickState?.id===e.pointerId)resetStick();});
const brief=briefing[session];
document.title='DEFCON-1 | '+brief.title;
document.getElementById('mode-label').textContent=names[session]??'VOO LIVRE';
document.getElementById('briefing-title').textContent=brief.title;
document.getElementById('briefing-goal').textContent=brief.line;
document.getElementById('briefing-rule').textContent=brief.rule;
syncInputLabel();
if(mission){
 ['fire','defense'].forEach(n=>document.querySelector('[data-control="'+n+'"]').hidden=false);
 hud.hidden=false;
}
pause.hidden=false;
function flipPause(){
 if(!started||combat.outcome)return;
 clearInput();
 combat.paused=!combat.paused;pause.textContent=combat.paused?'Continuar':'Pausar';alarm.hidden=!combat.paused;pauseSettings.hidden=!combat.paused;
 if(combat.paused){audio.stop();alarm.textContent='Voo pausado';alarm.dataset.kind='info';}
}
pause.onclick=flipPause;const mute=document.querySelector('#mute');
let muted=false;mute.onclick=()=>{muted=!muted;audio.mute(muted);if(!muted)audio.prime();
 mute.setAttribute('aria-pressed',String(muted));mute.setAttribute('aria-label',muted?'Ativar som':'Silenciar som');};

addEventListener('keydown',e=>{if(controlSettings.dialog.open)return;if(e.code==='Escape'&&!e.repeat)flipPause();
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyF'].includes(e.code)){keys.add(e.code);e.preventDefault();}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',clearInput);
host.addEventListener('pointerdown',e=>{if(!started||drag||mode!=='joystick'||combat.paused)return;drag={id:e.pointerId,x:e.clientX,turn:0};host.setPointerCapture(e.pointerId);});
host.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)drag.turn=clamp((e.clientX-drag.x)/60);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])host.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null;});
for(const b of document.querySelectorAll('[data-control]')){
 const n=b.dataset.control;
 b.onpointerdown=e=>{buttons[n]=true;
  if(n==='brake'&&mode==='joystick'&&e.pointerType==='touch')brakeSteer={id:e.pointerId,x:e.clientX,turn:0};
  b.setPointerCapture(e.pointerId);
 };
 if(n==='brake')b.onpointermove=e=>{if(brakeSteer?.id===e.pointerId){
   const dx=e.clientX-brakeSteer.x;brakeSteer.turn=Math.abs(dx)<=8?0:clamp((dx-Math.sign(dx)*8)/46);
 }};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{buttons[n]=false;if(brakeSteer?.id===e.pointerId)brakeSteer=null;};
}
document.getElementById('start').onclick=()=>{
 if(session==='campaign'){
  if(params.get('retomar')==='1')applyCheckpoint(combat,readCampaign(localStorage));else clearCampaign(localStorage);
 }
 audio.prime();started=true;ready.hidden=true;document.getElementById('controls').hidden=false;
};
document.getElementById('restart').onclick=()=>{
 audio.prime();combat=combatState(session);Object.assign(data,flightState());Object.assign(follow,cameraState(data));keys.clear();drag=null;brakeSteer=null;for(const n of Object.keys(buttons))buttons[n]=false;shownOutcome=null;result.hidden=true;alarm.hidden=true;
 document.getElementById('controls').hidden=false;pause.textContent='Pausar';pauseSettings.hidden=true;clearInput();
};
function paintMission(time){
 const e=combat.enemy,a=combat.ally;
 const cap=document.querySelector('#capital-readout'),arrow=document.querySelector('#threat-edge');cap.hidden=e?.type!=='nemesis';
 if(!cap.hidden)document.querySelector('#capital-health').value=e.hp/e.maxHp;
 arrow.hidden=true;
 if(e){
  const n=new T.Vector3(e.x,.36-(e.depth||0)*2.75,e.z).project(camera);
  if(n.z>0&&n.z<1&&(Math.abs(n.x)>.90||Math.abs(n.y)>.72)){
   const x=Math.max(.09,Math.min(.91,(n.x+1)*.5)),y=Math.max(.31,Math.min(.72,(1-n.y)*.5));
   arrow.hidden=false;arrow.style.left=x*100+'%';arrow.style.top=y*100+'%';
   const axis=Math.abs(n.x)>Math.abs(n.y)?(n.x>0?'→':'←'):(n.y>0?'↑':'↓');arrow.textContent=axis+' '+e.name.toUpperCase();
  }
 }
 const selected=e?.type||'sonda';
 const prepares=!!e&&session!=='proof'&&!combat.paused&&e.nextAttack-combat.age>0&&e.nextAttack-combat.age<.48&&Math.hypot(e.x-data.x,e.z-data.z)<24;
 forecast.visible=prepares;
 if(prepares){
  forecast.position.set(e.x,.13-(e.depth||0)*2.75,e.z);forecast.material.color.setHex(shapeColors[attacks[selected]?.shape]||shapeColors.único);
  forecast.scale.setScalar(selected==='nemesis'?1.7:1);
 }
 for(const [key,ship] of Object.entries(hostiles))ship.visible=!!e&&key===selected;
 const hostile=hostiles[selected];escort.visible=!!a;
 if(e){hostile.position.set(e.x,.36-(e.depth||0)*2.75,e.z);hostile.rotation.y=e.yaw;}
 if(a){escort.position.set(a.x,.41,a.z);escort.rotation.y=a.yaw;}
 rift.visible=!!e&&combat.age-e.phaseAt<1.9&&e.phase==='incoming';
 corridor.visible=session!=='duel';
 if(!combat.paused&&!combat.outcome){rift.rotation.y=time*.0007;corridor.rotation.y=-time*.00052;}
 for(let i=0;i<lasers.length;i++){const shot=combat.shots[i],l=lasers[i];l.visible=!!shot;if(shot){l.position.set(shot.x,.36,shot.z);l.rotation.y=Math.atan2(shot.vx,shot.vz);}}
 for(let i=0;i<hostileLasers.length;i++){const shot=combat.hostileShots[i],l=hostileLasers[i];l.visible=!!shot;if(shot){l.position.set(shot.x,.38,shot.z);l.rotation.y=Math.atan2(shot.vx,shot.vz);l.material=materials[shot.style]??hostileM;
  l.scale.setScalar(shot.style==='pesada'?1.57:shot.style==='pulso'?1.19:1);}}
 const reward=document.querySelector('#repair-prize'),perk=combat.reward;
 reward.hidden=!perk||combat.age>=perk.until;
 if(!reward.hidden)reward.textContent='REPARO DA BASE +'+perk.hull+' CASCO';
 const state=(session==='duel'?'DUELO':('TERRA '+combat.protections+'/3'))+' · CASCO '+combat.hull+' · ABATES '+combat.progress.total;
 const sub=document.querySelector('#wave-status');sub.hidden=session==='proof';
 if(!sub.hidden){
  const p=combat.progress, state=p.capitalPending?'NAVE-MÃE · NÊMESIS':'NÍVEL '+(p.rank+1)+'/6 · '+(e?.name||'aguardando contato');
  if(sub.textContent!==state)sub.textContent=state;
 }
 if(hud.textContent!==state)hud.textContent=state;
 const defButton=document.querySelector('[data-control="defense"]'),recharge=Math.max(0,Math.ceil(combat.defenseReadyAt-combat.age));
 defButton.disabled=!combat.readyDefense||recharge>0||!e;
 defButton.textContent=recharge?'Defesa '+recharge+'s':'Defesa';
 if(!combat.paused){
   const note=combat.notice;
   alarm.hidden=!note||(combat.age>note.until&&!combat.outcome);
   if(!alarm.hidden&&alarm.textContent!==note.text){alarm.textContent=note.text;alarm.dataset.kind=note.kind;}
 }
 if(combat.outcome&&shownOutcome!==combat.outcome){
  shownOutcome=combat.outcome;if(session==='campaign')clearCampaign(localStorage);audio.stop();audio.play([combat.outcome==='protected'?'intercept':'impactEarth'],false);result.hidden=false;
  const before=new Set(profile.medals);const loot=finishSortie(profile,combat);if(loot)keepProfile(localStorage,profile);
  const score=document.querySelector('#result-prizes');
  const unlocks=[['first','Vigília'],['campaign','Aurora'],['duel','Eclipse']].filter(([k])=>!before.has(k)&&profile.medals.includes(k)).map(([,n])=>n);
 score.textContent=(loot?.added?.length?'Conquista: '+loot.added.join(' · '):'Melhor partida: '+profile.best)+(unlocks.length?' · Pintura liberada no Hangar: '+unlocks.join(', '):'');
document.getElementById('controls').hidden=true;
  document.getElementById('result-title').textContent=combat.outcome==='protected'?(session==='duel'?'Duelo vencido':'Terra protegida'):combat.outcome==='lost'?'Nave perdida':'Terra atingida';
  document.getElementById('result-detail').textContent='Piloto '+combat.kills.pilot+' · Defesa '+combat.kills.defense+' · Pontos '+combat.points;
 }
}
function fit(){
 const w=innerWidth,h=innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.fov=cameraLens(camera.aspect);camera.updateProjectionMatrix();
}
fit();addEventListener('resize',fit);
let cam=null;
renderer.setAnimationLoop((time)=>{
 const dt=previous===null?0:Math.min((time-previous)*.001,.045);previous=time;
 if(started&&!combat.paused&&!combat.outcome){
   input.turn=(stickState?.turn??drag?.turn??brakeSteer?.turn??0)||(Number(keys.has('ArrowRight')||buttons.right)-Number(keys.has('ArrowLeft')||buttons.left));
   input.brake=buttons.brake||keys.has('ArrowDown');
   input.throttle=buttons.boost||keys.has('ArrowUp')||(!mission&&keys.has('Space'))?1:stickState?stickState.throttle:drag?.turn!==undefined?.75:(mission?0:.28);
   stepFlight(data,input,dt,{reduced:reduced.matches,idleThrottle:mission?0:.28});
   if(mission){stepCombat(combat,data,{fire:buttons.fire||keys.has('Space'),defense:buttons.defense||keys.has('KeyF')},dt);saveCampaign(localStorage,combat);audio.play(combat.events,true);feedback.emit(combat,data,combat.events,reduced.matches);}
   else audio.play([],true);
   elapsed+=dt;if(elapsed>.18){status.textContent='IMPULSO '+Math.round(Math.hypot(data.vx,data.vz))+' U/S';elapsed=0;}
 }
 pilot.position.set(data.x,.34,data.z);pilot.rotation.set(0,data.yaw,data.roll,'YXZ');pilotLight.position.set(data.x,.06,data.z);pilotLight.rotation.y=data.yaw;
 cam=followCamera(follow,data,dt);camera.position.set(...cam.eye);camera.up.set(...cam.up);camera.lookAt(...cam.target);
 stars.position.set(data.x*.24,0,data.z*.24);
 if(mission){
  if(!combat.paused)feedback.advance(dt,reduced.matches);
  const aimed=new T.Vector3(...cam.target),behind=aimed.clone().sub(camera.position).normalize().multiplyScalar(40);
  globe.position.copy(aimed.add(behind));globe.position.z-=6.2;globe.rotation.set(1.08,-.69+(reduced.matches?0:time*.000012),.13);
  paintMission(time);
 }
 renderer.render(scene,camera);
});
Object.defineProperty(window,'defconVoo',{value:{read:()=>({started,controlMode:mode,player:{...data},stationYaw:station.rotation.y,camera:cam,fov:camera.fov,mission,session,ship:profile.ship,livery:profile.livery,paint:pilot.children.some(x=>x.material?.name.startsWith('Pintura ')),combat:{hull:combat.hull,progress:{...combat.progress},age:combat.age,outcome:combat.outcome,kills:{...combat.kills},protections:combat.protections,serial:combat.serial,phase:combat.enemy?.phase,enemy:combat.enemy?{...combat.enemy}:null,paused:combat.paused},triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls,webgl:renderer.getContext().getParameter(renderer.getContext().VERSION)})}});
