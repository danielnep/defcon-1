import {thrust,aimHull} from './navigation.mjs';
import {dockLaunchPoint,damageSites,capitalDockScale} from './capital-mesh.mjs';

export function wingAllocation(count,attack=50,recalled=false){
 const n=Math.max(0,Math.trunc(count)||0),p=Math.max(0,Math.min(100,Number(attack)||0));
 const strike=recalled?0:n-Math.round(n*(100-p)/100);
 return {guard:n-strike,strike};
}

export function orderOrbitalWing(game,order,value){
 const d=game.orbitalDock;
 if(game.mode!=='campaign'||game.state!=='playing'||!d||d.hp<=0)return false;
 if(order==='split'){
  if(!Number.isFinite(value))return false;
  d.wingAttack=Math.max(0,Math.min(100,value));d.wingRecall=false;
 }else if(order==='recall'){
  d.wingRecall=true;
 }else return false;
 return true;
}

export function createOrbitalDock(mode,stage,{x=0,y=0}={}){
 const combat=mode==='campaign'||mode==='endless';
 return {x,y:y+152,vx:0,vy:0,angle:-Math.PI/2,r:96,hp:160,maxHp:160,launches:0,wings:[],wingAttack:50,wingRecall:false,hit:0,combat,stage};

}
// All coordinates are hull-local; the moving capital is their parent.
export function initializeDockRepair(d){
 const regions=damageSites.map(site=>({...site,remaining:0,initial:0}));
 const active=regions.filter(r=>d.hp/d.maxHp<r.threshold);
 const wounded=active.length?active:[regions[0]];
 const deficit=d.maxHp-d.hp;
 for(const r of wounded){r.remaining=deficit/wounded.length;r.initial=r.remaining;}
 d.fieldMax=24;d.field=d.fieldMax;d.fieldHit=0;d.fieldAngle=0;
 d.repair={regions,robots:[{x:-12,y:-18},{x:12,y:-18},{x:0,y:7}].map((p,id)=>({...p,id,homeX:p.x,homeY:p.y,phase:0,angle:0,target:null,working:false})),complete:deficit<=0};
}
function addWound(d,amount,point){
 if(!d.repair||amount<=0)return;
 const scale=capitalDockScale(d),x=(point.x-d.x)/scale,y=(point.y-d.y)/scale;
 const region=d.repair.regions.reduce((a,b)=>Math.hypot(a.x-x,a.y-y)<=Math.hypot(b.x-x,b.y-y)?a:b);
 region.remaining+=amount;region.initial=Math.max(region.initial,region.remaining);d.repair.complete=false;
}
function updateReconstruction(game,d,dt){
 const repair=d.repair;if(!repair||d.hp<=0)return;
 // Reconcile externally restored hull values (save migration and existing tools).
 const missing=Math.max(0,d.maxHp-d.hp),tracked=repair.regions.reduce((sum,r)=>sum+r.remaining,0);
 if(missing>tracked+1e-5)addWound(d,missing-tracked,{x:d.x,y:d.y});
 else if(tracked>missing+1e-5){const factor=missing/tracked;for(const r of repair.regions)r.remaining*=factor;}
 const claimed=new Set();
 for(const b of repair.robots){
  b.working=false;
  const current=repair.regions[b.target];
  if(b.target===null||!current||current.remaining<=1e-6||claimed.has(b.target)){
   let best=Infinity;b.target=null;
   for(const [i,r] of repair.regions.entries()){
    if(r.remaining<=1e-6||claimed.has(i))continue;
    const gap=Math.hypot(r.x-b.x,r.y-b.y);
    if(gap<best){best=gap;b.target=i;}
   }
  }
  if(b.target!==null)claimed.add(b.target);
  const r=repair.regions[b.target],tx=r?.x??b.homeX,ty=r?.y??b.homeY;
  const dx=tx-b.x,dy=ty-b.y,dist=Math.hypot(dx,dy),speed=game.extendedCampaign&&game.stage===0?35:21;
  if(dist>.15){
   const step=Math.min(dist,speed*dt);b.x+=dx/dist*step;b.y+=dy/dist*step;
   b.angle=Math.atan2(dy,dx);b.phase+=step*.54;
  }else if(r&&r.remaining>0){
   // Welding feedback and actual repair share the same active state.
   b.working=d.hit<=0;
   if(b.working){const rate=game.extendedCampaign&&game.stage===0?3.4:.92;const amount=Math.min(r.remaining,dt*rate,d.maxHp-d.hp);r.remaining-=amount;d.hp+=amount;}
  }
 }
 if(d.maxHp-d.hp<1e-5){
  d.hp=d.maxHp;for(const r of repair.regions)r.remaining=0;
  if(!repair.complete){repair.complete=true;game.emit('dockReconstructed',{hp:d.hp,maxHp:d.maxHp});}
 }
}
// Versioned snapshot stores physical carrier state without serializing engine references.
const savedWingNumbers=['x','y','vx','vy','angle','launchAt','launchX','launchY','fire'];
const finiteSave=(v,limit=1e7)=>Number.isFinite(v)&&Math.abs(v)<=limit;
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function decodeWing(w,index){
 if(!record(w)||w.slot!==index||!savedWingNumbers.every(k=>finiteSave(w[k])))return null;
 const maxHp=w.maxHp===undefined?60:w.maxHp;
 const hp=w.hp===undefined?(w.dead===true?0:maxHp):w.hp;
 const dead=w.dead===undefined?hp===0:w.dead;
 const r=w.r===undefined?10:w.r,hit=w.hit===undefined?0:w.hit;
 if(!finiteSave(maxHp,1000)||maxHp<=0||!finiteSave(hp,maxHp)||hp<0||
    typeof dead!=='boolean'||dead!==(hp===0)||!finiteSave(r,100)||r<=0||
    !finiteSave(hit,10)||hit<0||w.fire<0)return null;
 const clean=Object.fromEntries(savedWingNumbers.map(k=>[k,w[k]]));
 Object.assign(clean,{slot:index,r,hp,maxHp,dead,hit});
 if(['recall','strike','guard'].includes(w.assignment))clean.assignment=w.assignment;
 if(['Reagrupar','Defesa','Interceptação','Cobertura','Assalto à matriz'].includes(w.mission))clean.mission=w.mission;
 return clean;
}
export function snapshotDock(d,now=0){
 if(!d?.repair||d.hp<=0)return null;
 return {version:1,x:d.x,y:d.y,vx:d.vx,vy:d.vy,hp:d.hp,field:d.field,damageTaken:d.damageTaken||0,hit:d.hit||0,fieldHit:d.fieldHit||0,fieldAngle:d.fieldAngle||0,
  regions:d.repair.regions.map(r=>({remaining:r.remaining,initial:r.initial})),
  robots:d.repair.robots.map(b=>({x:b.x,y:b.y,angle:b.angle,phase:b.phase,target:b.target})),
  launches:d.launches,wingAttack:d.wingAttack,wingRecall:d.wingRecall,wingClock:'relative',
  wings:d.wings.map((w,i)=>decodeWing({...w,launchAt:Math.min(0,w.launchAt-now)},i))};
}
export function restoreDock(d,s,now=0){
 const valid=finiteSave;
 if(!d?.repair||s?.version!==1||![s.x,s.y,s.vx,s.vy,s.hp,s.field].every(v=>valid(v))||s.hp<=0||s.hp>d.maxHp||s.field<0||s.field>d.fieldMax)return false;
 if(!Array.isArray(s.regions)||s.regions.length!==d.repair.regions.length||!Array.from(s.regions).every(r=>record(r)&&valid(r.remaining,d.maxHp)&&valid(r.initial,d.maxHp*2)&&r.remaining>=0&&r.initial>=r.remaining))return false;
 if(Math.abs(s.regions.reduce((a,r)=>a+r.remaining,0)-(d.maxHp-s.hp))>1e-3)return false;
 if(!Array.isArray(s.robots)||s.robots.length!==d.repair.robots.length||!Array.from(s.robots).every(b=>record(b)&&valid(b.x,90)&&valid(b.y,90)&&Math.hypot(b.x,b.y)<91&&valid(b.angle)&&valid(b.phase)&& (b.target===null||Number.isInteger(b.target)&&b.target>=0&&b.target<s.regions.length)))return false;
 if(!Number.isInteger(s.launches)||s.launches<0||s.launches>4||!Array.isArray(s.wings)||s.wings.length!==s.launches)return false;
 const wingAttack=s.wingAttack===undefined?50:s.wingAttack,wingRecall=s.wingRecall===undefined?false:s.wingRecall;
 if(!valid(wingAttack,100)||wingAttack<0||typeof wingRecall!=='boolean')return false;
 const damageTaken=s.damageTaken??0,hit=s.hit??0,fieldHit=s.fieldHit??0,fieldAngle=s.fieldAngle??0;
 if(!valid(damageTaken)||damageTaken<0||!valid(hit,1)||hit<0||!valid(fieldHit,1)||fieldHit<0||!valid(fieldAngle,Math.PI))return false;
 if(s.wingClock!==undefined&&s.wingClock!=='relative')return false;
 const wings=Array.from(s.wings,decodeWing);
 if(wings.some(w=>!w)||!valid(now)||s.wingClock==='relative'&&wings.some(w=>w.launchAt>0))return false;
 // Restore elapsed launch age against the active simulation clock, not the old sector clock.
 // Legacy v1 absolute timestamps can only be clamped; their original save time is unavailable.
 for(const w of wings)w.launchAt=s.wingClock==='relative'?now+w.launchAt:Math.min(now,w.launchAt);
 // Only commit after the entire snapshot is validated; no partial state changes.
 Object.assign(d,{x:s.x,y:s.y,vx:s.vx,vy:s.vy,hp:s.hp,field:s.field,damageTaken,hit,fieldHit,fieldAngle,launches:s.launches,wingAttack,wingRecall,wings});
 for(const [i,r] of d.repair.regions.entries())Object.assign(r,{remaining:s.regions[i].remaining,initial:s.regions[i].initial});
 for(const [i,b] of d.repair.robots.entries()){
  const {x,y,angle,phase,target}=s.robots[i];Object.assign(b,{x,y,angle,phase,target,working:false});
 }
 d.repair.complete=d.hp>=d.maxHp;return true;
}
export function dockTarget(game,e){
 const d=game.orbitalDock;
 if(!d?.combat||!e.dockRaider||d.hp<=0||!e.orbitalRaider&&Math.hypot(game.player.x-d.x,game.player.y-d.y)>700)return null;
 return d;
}
export function wingTarget(game,e){
 if(e.raidTarget!=='wing')return null;
 return game.orbitalDock?.wings.find(w=>w.slot===e.raidWingSlot&&!w.dead&&w.hp>0)??null;
}
export function damageWing(game,w,amount){
 if(!w||w.dead||!Number.isFinite(w.hp)||!Number.isFinite(amount)||amount<=0)return false;
 w.hp=Math.max(0,w.hp-amount);w.hit=.23;
 game.emit('allyWingHit',{slot:w.slot,hp:w.hp,maxHp:w.maxHp,x:w.x,y:w.y});
 if(!w.hp){w.dead=true;game.explode(w.x,w.y,12,'#81ffd8');game.emit('allyWingLost',{slot:w.slot,x:w.x,y:w.y});}
 return true;
}
export function damageDock(game,amount,point){
 const d=game.orbitalDock;if(!d||d.hp<=0)return false;
 if(!Number.isFinite(amount)||amount<=0)return false;
 const absorbed=Math.min(d.field||0,amount);
 if(absorbed>0){
  d.field-=absorbed;d.fieldHit=.32;d.fieldAngle=Math.atan2(point.y-d.y,point.x-d.x);
  game.emit('dockFieldHit',{field:d.field,maxField:d.fieldMax,x:point.x,y:point.y});
 }
 const before=d.hp;d.hp=Math.max(0,d.hp-(amount-absorbed));
 if(d.hp<before){d.damageTaken=(d.damageTaken||0)+before-d.hp;d.hit=.25;addWound(d,before-d.hp,point);game.emit('dockHit',{hp:d.hp,maxHp:d.maxHp,x:point.x,y:point.y});}
 if(d.hp===0)game.emit('dockOffline');
 return true;
}
export function updateDock(game,dt){
 const d=game.orbitalDock;
 if(!d)return;
 d.hit=Math.max(0,d.hit-dt);
 if(d.repair){d.fieldHit=Math.max(0,d.fieldHit-dt);updateReconstruction(game,d,dt);}
 // Damaged propulsion has a continuous, bounded velocity rather than jumping between poses.
 if(game.extendedCampaign&&d.repair&&d.hp>0){
  const damage=Math.max(0,Math.min(1,1-d.hp/d.maxHp)),t=game.time;
  const tx=damage*(48*Math.sin(t*.83)+22*Math.sin(t*1.91));
  const ty=damage*(36+24*Math.sin(t*1.13));
  const blend=1-Math.exp(-2.2*dt);
  d.vx+=(tx-d.vx)*blend;d.vy+=(ty-d.vy)*blend;
  d.x+=d.vx*dt;d.y+=d.vy*dt;
 }
 const p=game.player,activeDistance=Math.hypot(p.x-d.x,p.y-d.y);
 if(d.combat&&d.hp>0&&activeDistance<700&&game.stageTime>2.2){
  let count=game.enemies.filter(e=>e.dockRaider&&!e.dead&&e.hp>0).length;
  const max=game.stageTime>16?2:1;
  for(const e of game.enemies){
   if(count>=max)break;
   if(e.dead||e.dockRaider||e.hiveWing||e.interceptCourier||e.courierRelay||e.courierEscort||e.raidTarget||e.hp<=0||Math.hypot(e.x-d.x,e.y-d.y)>810)continue;
   e.dockRaider=true;count++;
  }
 }
 const total=d.launches;
 // Later reinforcements launch from Earth while the pilot is pursuing the enemy.
 // Only the extended campaign expands to four ships; other modes retain two.
 const maxWings=game.extendedCampaign?4:2;
 const clocks=game.contactMission?[4,13,24,38]:game.extendedCampaign?[3.5,12,22,36]:[5,16];
 const canLaunch=activeDistance<1250||!!game.escalation||game.extendedCampaign&&game.stage>=1;
 if(d.hp>0&&canLaunch&&total<maxWings&&game.stageTime>=clocks[total]){
  d.launches++;const {x,y}=dockLaunchPoint(d,total%2);
  d.wings.push({slot:total,x,y,vx:0,vy:-125,r:10,angle:-Math.PI/2,launchAt:game.time,launchX:x,launchY:y,fire:1.12,...(d.repair?{hp:60,maxHp:60,dead:false,hit:0}:{})});
  game.emit('dockLaunch',{count:d.launches});
  game.orbitBriefUntil=game.time+2.8;
 }
 const living=d.wings.filter(w=>!w.dead),commanded=game.mode==='campaign',allocation=wingAllocation(living.length,d.wingAttack,d.wingRecall);
 for(const [index,w] of living.entries()){
  w.hit=Math.max(0,(w.hit||0)-dt);
  const age=game.time-w.launchAt,side=w.slot%2?1:-1,lane=Math.floor(w.slot/2);
  const regroup=commanded&&d.wingRecall,strike=commanded&&index>=allocation.guard;
  w.assignment=regroup?'recall':strike?'strike':'guard';
  const courier=strike?game.interceptMission?.courier:null;
  const pursuit=courier&&!courier.dead&&courier.hp>0&&courier.warning<=0;
  w.mission=regroup?'Reagrupar':!strike?'Defesa':pursuit?'Interceptação':'Cobertura';
  const anchor=strike?p:d;
  let tx=regroup?d.x+side*(74+lane*43):anchor.x+side*((strike?88:120)+lane*43);
  let ty=(regroup?d.y-54:strike?p.y-Math.cos(p.angle||0)*45:d.y-140)-lane*28,best=regroup?0:330,target=null;
  if(d.combat&&d.hp>0&&!regroup)for(const e of game.enemies){const gap=Math.hypot(e.x-w.x,e.y-w.y);if(e.dead||e.warning>0||e.hp<=0||Math.hypot(e.x-anchor.x,e.y-anchor.y)>450||gap>=best)continue;best=gap;target=e;}
  if(game.earthPassage&&!strike&&!regroup){const raider=game.enemies.find(e=>e.earthDive&&!e.dead&&e.warning<=0&&Math.hypot(e.x-w.x,e.y-w.y)<475);if(raider){target=raider;w.mission='Defesa da Terra';}}
  if(pursuit&&Math.hypot(courier.x-p.x,courier.y-p.y)<780&&Math.hypot(courier.x-w.x,courier.y-w.y)<640)target=courier;
  const matrix=game.hostileCarrier,assault=strike&&game.interceptMission?.command?.phase==='capital'&&matrix&&!matrix.dead;
  if(assault&&!target){target=matrix;w.mission='Assalto à matriz';}
  if(age<.91){tx=w.x;ty=w.y-120;}
  else if(target){if(target===matrix){const a=Math.atan2(w.y-matrix.y,w.x-matrix.x)+side*.35;tx=matrix.x+Math.cos(a)*(matrix.r+110);ty=matrix.y+Math.sin(a)*(matrix.r+110);}else{tx=target.x+side*56;ty=target.y-35;}}
  else if(!regroup){tx+=Math.sin(age*1.1+w.slot)*36;ty+=Math.cos(age*.75)*26;}
  const dx=tx-w.x,dy=ty-w.y,gap=Math.hypot(dx,dy)||1,pace=Math.min(strike?Math.max(190,Math.min(280,p.speed||190)):190,gap*3);
  thrust(w,dx/gap*pace,dy/gap*pace,510,dt);
  const a=target?Math.atan2(target.y-w.y,target.x-w.x):Math.atan2(dy,dx);
  aimHull(w,a,7,dt);w.fire=Math.max(0,w.fire-dt);
  if(target&&age>1.05&&w.fire===0&&Math.hypot(target.x-w.x,target.y-w.y)<(target.r||10)+400){
   const x=w.x+Math.cos(a)*12,y=w.y+Math.sin(a)*12;
   game.bullets.push({x,y,px:x,py:y,vx:Math.cos(a)*720,vy:Math.sin(a)*720,r:2,life:.56,damage:10,escort:true,color:'#81ffd8'});
   w.fire=.85+w.slot*.12;
  }
 }
}
