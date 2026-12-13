export const RUPTURE=Object.freeze({x:0,z:-20});
export const CORRIDOR=Object.freeze({x:1.5,z:-10.5});
export const EARTH=Object.freeze({x:4.6,z:-4.5});
const hypot=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function combatState(){
 return {age:0,protections:3,outcome:null,points:0,kills:{pilot:0,defense:0},enemy:null,ally:null,shots:[],nextSpawn:2,serial:0,
  fireAt:0,readyDefense:true,notice:null,events:[],paused:false};
}
const message=(g,kind,text,seconds=2.3)=>{g.notice={kind,text,until:g.age+seconds};g.events.push(kind);};
function pursue(w,target,speed,dt){
 const dx=target.x-w.x,dz=target.z-w.z,d=Math.hypot(dx,dz)||1;
 w.yaw=Math.atan2(-dx,-dz);
 const step=Math.min(d,speed*dt);
 w.x+=dx*step/d;w.z+=dz*step/d;
}
function finishInterception(g,source){
 g.kills[source]++;g.points+=100;g.enemy=null;g.ally=null;g.outcome='protected';
 message(g,'intercept',source==='pilot'?'Sonda interceptada por você.':'A defesa interceptou a Sonda.',4);
}
export function stepCombat(g,p,actions={},dt=1/60){
 if(g.paused||g.outcome)return g;
 dt=Math.max(0,Math.min(.045,dt));g.age+=dt;g.events=[];
 if(g.age>=g.nextSpawn&&!g.enemy){
  g.enemy={...RUPTURE,id:++g.serial,yaw:Math.PI,phase:'incoming',phaseAt:g.age,depth:0,hp:3};
  message(g,'rupture','Ruptura detectada · Sonda a caminho',2);
 }
 const e=g.enemy;
 if(actions.fire&&g.age>=g.fireAt){
  const sx=-Math.sin(p.yaw),sz=-Math.cos(p.yaw);g.fireAt=g.age+.21;
  g.shots.push({x:p.x+sx*.81,z:p.z+sz*.81,vx:sx*35+.45*p.vx,vz:sz*35+.45*p.vz,ttl:1.25});
  g.events.push('fire');
 }
 if(e&&actions.defense&&g.readyDefense){
  g.readyDefense=false;g.ally={x:-1.9,z:-3.9,yaw:0};
  message(g,'defense','Ala de defesa a caminho',1.55);
 }
 if(e&&e.phase==='incoming'){
  pursue(e,CORRIDOR,3.45,dt);
  if(hypot(e,CORRIDOR)<.12){e.phase='descending';e.phaseAt=g.age;message(g,'corridor','Sonda entrou no corredor · intercepte!',2.5);}
 }else if(e){
  e.depth=Math.min(1,(g.age-e.phaseAt)/3.2);
  pursue(e,EARTH,2.24,dt);
 }
 for(const b of g.shots){
  b.x+=b.vx*dt;b.z+=b.vz*dt;b.ttl-=dt;
  if(g.enemy&&hypot(b,e)<.64){b.ttl=0;e.hp--;g.events.push('impact');if(e.hp<=0)finishInterception(g,'pilot');}
 }
 g.shots=g.shots.filter(b=>b.ttl>0).slice(-18);
 if(g.enemy&&g.ally){
  pursue(g.ally,e,8.5,dt);
  if(hypot(g.ally,e)<=.86)finishInterception(g,'defense');
 }
 if(g.enemy&&g.enemy.phase==='descending'&&g.enemy.depth>=1){
  g.enemy=null;g.ally=null;g.protections--;g.readyDefense=true;g.nextSpawn=g.age+2.2;
  if(g.protections===0)g.outcome='breached';
  message(g,'impactEarth',g.outcome?'Terra atingida · defesa rompida':'Terra atingida · uma proteção perdida',2.1);
 }
 return g;
}
