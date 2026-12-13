import {createProgress,creditThreat,profileFor} from "./progressao.mjs";
export const RUPTURE=Object.freeze({x:0,z:-20});
export const CORRIDOR=Object.freeze({x:1.5,z:-10.5});
export const EARTH=Object.freeze({x:4.6,z:-4.5});
const hypot=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function sweptCircle(x,z,nx,nz,c,radius){
 const dx=nx-x,dz=nz-z,l=dx*dx+dz*dz;
 const t=l===0?0:Math.min(1,Math.max(0,((c.x-x)*dx+(c.z-z)*dz)/l));
 return (x+dx*t-c.x)**2+(z+dz*t-c.z)**2<=radius*radius;
}
export function combatState(mode="proof"){
 return {age:0,protections:3,outcome:null,points:0,kills:{pilot:0,defense:0},enemy:null,ally:null,shots:[],nextSpawn:2,serial:0,
  fireAt:0,defenseReadyAt:0,readyDefense:true,notice:null,events:[],paused:false,reward:null,mode,progress:createProgress(mode),hull:100,hostileShots:[]};
}
const message=(g,kind,text,seconds=2.3)=>{g.notice={kind,text,until:g.age+seconds};g.events.push(kind);};
function pursue(w,target,speed,dt){
 const dx=target.x-w.x,dz=target.z-w.z,d=Math.hypot(dx,dz)||1;
 w.yaw=Math.atan2(-dx,-dz);
 const step=Math.min(d,speed*dt);
 w.x+=dx*step/d;w.z+=dz*step/d;
}
function finishInterception(g,source){
 const name=g.enemy?.name||'Sonda';
 g.actionSpot={x:g.enemy.x,z:g.enemy.z};
 g.kills[source]++;g.points+=100;g.enemy=null;g.ally=null;g.readyDefense=true;
 const transition=creditThreat(g.progress);
 if(transition?.kind==='victory'){
  g.outcome='protected';message(g,'intercept',source==='pilot'?name+' interceptada por você.':'A defesa interceptou '+name+'.',4);
 }else if(transition){
  g.nextSpawn=g.age+3.3;
  if(g.mode==='campaign'){
   const gain=Math.min(14,100-g.hull);
   if(gain>0){g.hull+=gain;g.reward={hull:gain,until:g.age+2.2};g.events.push('repair');}
  }
  message(g,transition.kind,transition.kind==='mother'?'A nave-mãe Nêmesis está chegando':('O inimigo enviará '+transition.threat.nome+' · '+transition.threat.comportamento),3.15);
 }else{g.nextSpawn=g.age+1.8;message(g,'intercept',name+' interceptada · +100 pontos');}

}
export function stepCombat(g,p,actions={},dt=1/60){
 if(g.paused||g.outcome)return g;
 dt=Math.max(0,Math.min(.045,dt));g.age+=dt;g.events=[];
 if(g.age>=g.nextSpawn&&!g.enemy){
  const rank=g.progress.rank,t=profileFor(g.progress),i=++g.serial,sign=i%2?1:-1;
  g.enemy={...RUPTURE,x:RUPTURE.x+(g.mode==='proof'?0:sign*Math.min(5,rank*1.2)),id:i,type:t.id,name:t.nome,
   yaw:Math.PI,phase:'incoming',phaseAt:g.age,depth:0,hp:t.vida,maxHp:t.vida,nextAttack:g.age+1.32,flank:sign};
  message(g,'rupture','Ruptura detectada · '+t.nome+' a caminho',2);
 }
 const e=g.enemy;
 if(actions.fire&&g.age>=g.fireAt){
  const sx=-Math.sin(p.yaw),sz=-Math.cos(p.yaw);g.fireAt=g.age+.21;
  g.shots.push({x:p.x+sx*.81,z:p.z+sz*.81,vx:sx*35+.45*p.vx,vz:sz*35+.45*p.vz,ttl:1.25});
  g.events.push('fire');
 }
 if(e&&actions.defense&&g.readyDefense&&g.age>=g.defenseReadyAt){
  g.readyDefense=false;if(g.mode!=='proof')g.defenseReadyAt=g.age+7.6;
  g.ally={x:-1.9,z:-3.9,yaw:0};
  message(g,'defense','Ala de defesa a caminho',1.55);
 }
 if(e&&g.mode==='duel'){
  const rank=g.progress.rank,t=profileFor(g.progress),age=g.age-e.phaseAt;
  const a=Math.atan2(e.x-p.x,e.z-p.z)+.65+rank*.045;
  const radius=4.7+Math.sin(age*1.7)*Math.max(.3,t.deriva);
  const follow={x:p.x+Math.sin(a)*radius,z:p.z+Math.cos(a)*radius};
  pursue(e,follow,t.ritmo,dt);
 }else if(e&&e.phase==='incoming'){
  const t=profileFor(g.progress),f=Math.min(1,hypot(e,CORRIDOR)/6),age=g.age-e.phaseAt;
  const fx=Math.sin(age*(2+g.progress.rank*.35))*t.deriva*f*e.flank;
  const sight=g.mode==='proof'?CORRIDOR:{x:CORRIDOR.x+fx,z:CORRIDOR.z};
  pursue(e,sight,t.ritmo,dt);
  if(hypot(e,CORRIDOR)<.17){e.phase='descending';e.phaseAt=g.age;message(g,'corridor',e.name+' entrou no corredor · intercepte!',2.5);}
 }else if(e){
  const capital=e.type==='nemesis';
  e.depth=Math.min(1,(g.age-e.phaseAt)/(capital?5.9:3.2));
  pursue(e,EARTH,capital?1.30:2.24,dt);
 }
 if(e&&g.mode!=='proof'&&g.age>=e.nextAttack&&hypot(e,p)<24){
   const t=profileFor(g.progress),rank=g.progress.capitalPending?6:g.progress.rank, aim=Math.atan2(p.x-e.x,p.z-e.z);
   const patterns=[
    {fan:[0],vel:5.8},
    {fan:[-.045,.045],vel:8.1},
    {fan:[-.25,0,.25],vel:6.3},
    {fan:[0],vel:9.0},
    {fan:[-.18,.18],vel:4.85},
    {fan:[-.16,.065,.22],vel:8.0},
    {fan:[-.32,-.1,.1,.32],vel:7.0}
   ];
   const {fan,vel:speed}=patterns[rank];
   for(const f of fan){
    const a=aim+f;g.hostileShots.push({x:e.x,z:e.z,vx:Math.sin(a)*speed,vz:Math.cos(a)*speed,ttl:2.1,power:3+rank});
   }
   e.nextAttack=g.age+t.periodo;g.events.push('enemyFire');
 }
 for(const b of g.hostileShots){
  const x=b.x,z=b.z;b.x+=b.vx*dt;b.z+=b.vz*dt;b.ttl-=dt;
  if(sweptCircle(x,z,b.x,b.z,p,.65)){b.ttl=0;g.hull=Math.max(0,g.hull-b.power);g.events.push('playerHit');}
 }
 g.hostileShots=g.hostileShots.filter(b=>b.ttl>0).slice(-36);
 if(g.hull===0){g.outcome='lost';message(g,'playerHit','Casco comprometido · voo encerrado',4);return g;}
 for(const b of g.shots){
  const x=b.x,z=b.z;b.x+=b.vx*dt;b.z+=b.vz*dt;b.ttl-=dt;
  const radius=e?.type==='nemesis'?1.49:e?.type==='manta'||e?.type==='forja'?1.02:.68;
  if(g.enemy&&sweptCircle(x,z,b.x,b.z,e,radius)){b.ttl=0;e.hp--;g.events.push('impact');if(e.hp<=0)finishInterception(g,'pilot');}
 }
 g.shots=g.shots.filter(b=>b.ttl>0).slice(-18);
 if(g.enemy&&g.ally){
  pursue(g.ally,e,8.5,dt);
  if(hypot(g.ally,e)<=.86){
   if(g.progress.capitalPending){e.hp=Math.max(1,e.hp-6);g.ally=null;}
   else finishInterception(g,'defense');
  }
 }
 if(g.enemy&&g.enemy.phase==='descending'&&g.enemy.depth>=1){
  g.enemy=null;g.ally=null;if(g.mode!=='duel')g.protections--;g.readyDefense=true;g.nextSpawn=g.age+2.2;
  if(g.protections===0)g.outcome='breached';
  message(g,'impactEarth',g.outcome?'Terra atingida · defesa rompida':'Terra atingida · uma proteção perdida',2.1);
 }
 return g;
}
