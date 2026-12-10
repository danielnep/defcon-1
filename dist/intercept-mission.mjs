import {beforeMissionEvent,courierNotice} from './mission-notices.mjs';
import {spawnHostileCarrier,dispatchCommandWave,rebalanceCommandWave} from './hostile-carrier.mjs';
import {thrust,aimHull} from './navigation.mjs';
import {isBrokenRock} from './asteroid-impact.mjs';
const launchAt=2.7;
export function createIntercept(){return {courier:null,destination:null,escorts:[],sentAt:null,clearAt:null,result:null,route:[],routeIndex:0,transfers:0,relayAttempts:0,relay:null,nextRelayAt:0,reportSerial:0,command:null};}
export function updateIntercept(g){
 const m=g.interceptMission;
 if(!m||m.courier||g.campaignScreen?.ready===false||g.stageTime<launchAt||g.state!=='playing')return;
 if(!beforeMissionEvent(g,'intercept:courier',courierNotice))return;
 const p=g.player,angle=p.angle+.28,ux=Math.cos(angle),uy=Math.sin(angle);
 const entry=g.entryPoint(angle,80),distance=Math.max(545,Math.min(790,Math.hypot(entry.x-p.x,entry.y-p.y)));
 const x=p.x+ux*distance,y=p.y+uy*distance;
 const destination=g.hostileCarrier||spawnHostileCarrier(g);
 if(!destination)return;
 const endAngle=angle+.24*destination.side;
 const endX=x+Math.cos(endAngle)*1880,endY=y+Math.sin(endAngle)*1880;
 // The extended campaign already placed its capital in world space. A courier must never relocate it.
 if(!g.extendedCampaign)Object.assign(destination,{x:endX,y:endY,baseX:endX,baseY:endY});
 const e=g.spawnEnemy('hunter',x,y);
 Object.assign(e,{interceptCourier:true,dockRaider:false,weapon:null,carrier:false,angle,warning:.7,entryDuration:.7,hp:g.extendedCampaign?275:205,maxHp:g.extendedCampaign?275:205,r:20,value:300,counterFire:2.8});
 m.courier=e;m.destination=destination;m.sentAt=g.stageTime;
 if(g.extendedCampaign){
  const dx=destination.x-x,dy=destination.y-y,n=Math.hypot(dx,dy)||1,side=destination.side||1;
  m.route=[{x:x+dx*.32-dy/n*260*side,y:y+dy*.32+dx/n*260*side},{x:x+dx*.67+dy/n*300*side,y:y+dy*.67-dx/n*300*side}];
  m.nextRelayAt=g.time+2.5;
 }
 for(const side of g.extendedCampaign?[-1,1,-2,2]:[-1,1]){
  const escort=g.spawnEnemy(side<0?'scout':'hunter',x-ux*80-uy*side*118,y-uy*80+ux*side*118);
  Object.assign(escort,{courierEscort:side,dockRaider:false,carrier:false,movement:'flank',warning:.95,entryDuration:.95,fire:1.85});
  m.escorts.push(escort);
 }
 g.emit('interceptLaunch');
}
function cancelRelay(g,m){
 if(m?.relay){m.relay.ship.courierRelay=false;m.relay=null;m.nextRelayAt=g.time+5;}
}
function validRelay(g,m){
 return !!(m?.relay&&m.courier&&!m.courier.dead&&m.courier.hp>0&&m.destination&&!m.destination.dead&&m.destination.hp>0&&!m.result&&g.state==='playing'&&g.time<=m.relay.expires&&!m.relay.ship.dead&&m.relay.ship.hp>0);
}
function assignCourier(ship){
 Object.assign(ship,{interceptCourier:true,courierRelay:false,courierEscort:0,dockRaider:false,orbitalRaider:false,raidTarget:'pilot',weapon:null,carrier:false});
 delete ship.raidWingSlot;delete ship.squad;delete ship.leaderId;
}
export function moveCourier(g,e,dt){
 const m=g.interceptMission,elapsed=g.stageTime-m.sentAt,h=m.destination;
 if(!h||h.dead||m.result){cancelRelay(g,m);return;}
 let destination=h;
 if(g.extendedCampaign){
  const waypoint=m.route[m.routeIndex];
  if(waypoint&&Math.hypot(e.x-waypoint.x,e.y-waypoint.y)<55)m.routeIndex++;
  destination=m.route[m.routeIndex]??h;
  // Finite rendezvous, no signal transfer by destruction or teleportation.
  if(m.relay&&!validRelay(g,m))cancelRelay(g,m);
  if(!m.relay&&m.transfers<2&&g.time>=m.nextRelayAt&&Math.hypot(g.player.x-e.x,g.player.y-e.y)<500&&Math.hypot(h.x-e.x,h.y-e.y)>350){
   const eligible=m.escorts.filter(s=>s!==e&&!s.dead&&s.hp>0&&s.warning<=0&&Math.hypot(s.x-e.x,s.y-e.y)<640);
   eligible.sort((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)-Math.hypot(b.x-e.x,b.y-e.y));
   if(eligible.length&&beforeMissionEvent(g,"courier:relay:"+m.reportSerial+":"+m.relayAttempts,{title:"Possível transferência do sinal",copy:"Uma escolta está se aproximando do Mensageiro.",tone:"intel"})){m.relay={ship:eligible[0],expires:g.time+6};m.relayAttempts++;eligible[0].courierRelay=true;}
  }
 }
 const dx=destination.x-e.x,dy=destination.y-e.y,range=Math.hypot(dx,dy);
 let heading=Math.atan2(dy,dx)+Math.sin(elapsed*.72)*.27*Math.min(1,Math.max(0,(range-(destination===h?h.r+50:25))/475));
 let speed=(g.difficulty==='ace'?139:g.difficulty==='cadet'?105:123);
 if(g.extendedCampaign){
  if(m.relay)speed*=.72;
  // A short local obstacle probe steers round physical debris without moving it.
  const fx=Math.cos(heading),fy=Math.sin(heading);
  let closest=null,forward=Infinity;
  for(const rock of g.asteroids||[]){
   if(rock.collidable===false||rock.hp===0||isBrokenRock(g,rock))continue;
   const rx=rock.x-e.x,ry=rock.y-e.y,ahead=rx*fx+ry*fy,lateral=-rx*fy+ry*fx;
   if(ahead>0&&ahead<Math.max(120,rock.r+65)&&Math.abs(lateral)<rock.r+e.r+22&&ahead<forward){closest={rock,lateral};forward=ahead;}
  }
  if(closest)heading+=(closest.lateral>=0?-1:1)*.9;
 }
 e.vx=Math.cos(heading)*speed;e.vy=Math.sin(heading)*speed;
 e.x+=e.vx*dt;e.y+=e.vy*dt;e.angle=heading;
 const p=g.player,rangeToPilot=Math.hypot(p.x-e.x,p.y-e.y);
 e.aimAngle=Math.atan2(p.y-e.y,p.x-e.x);
 if(rangeToPilot<480&&rangeToPilot>57){
  e.counterFire-=dt;
  if(e.counterFire<=0&&g.hostile.length<16){
   const a=e.aimAngle,cos=Math.cos(a),sin=Math.sin(a);
   for(const spread of [-.07,.07]){
    const shot=g.fireHostile(e.x+cos*e.r,e.y+sin*e.r,a+spread,330,3,'bullet',8);shot.courierShot=true;
   }
   e.counterFire=g.difficulty==='ace'?2.05:2.65;
   g.emit('enemyShot');
  }
 }else e.counterFire=Math.max(.67,e.counterFire);
 e.fire=e.counterFire;
}
export function moveCourierRelay(g,e,dt){
 const m=g.interceptMission,c=m?.courier;
 if(!m?.relay||m.relay.ship!==e){e.courierRelay=false;return false;}
 if(!validRelay(g,m)){cancelRelay(g,m);return false;}
 const dx=c.x-e.x,dy=c.y-e.y,range=Math.hypot(dx,dy);
 if(range<=32&&e.warning<=0){
  const oldSlot=e.courierEscort||1;
  Object.assign(c,{interceptCourier:false,courierEscort:oldSlot,weapon:'bolt',fire:1.8});
  assignCourier(e);e.counterFire=1.8;
  m.escorts=m.escorts.filter(s=>s!==e);m.escorts.push(c);
  m.courier=e;m.relay=null;m.transfers++;m.nextRelayAt=g.time+7;
  g.emit('courierRelay',{from:c.id,to:e.id,count:m.transfers,x:e.x,y:e.y});return true;
 }
 const tx=c.x+(c.vx||0)*.25-e.x,ty=c.y+(c.vy||0)*.25-e.y,n=Math.hypot(tx,ty)||1;
 thrust(e,tx/n*178,ty/n*178,490,dt);aimHull(e,Math.atan2(ty,tx),5,dt);
 return true;
}
export function settleIntercept(g){
 const m=g.interceptMission;
 if(!m?.courier||m.result||g.state!=='playing')return null;
 if(m.courier.dead||m.courier.hp<=0||m.destination?.dead){
  if(m.clearAt===null){m.clearAt=g.time;g.emit('interceptClear');}
  if(g.time-m.clearAt>=1.8)return m.result='clear';
 }else if(m.destination&&m.courier.warning<=0&&(!g.extendedCampaign||m.routeIndex>=m.route.length)&&Math.hypot(m.courier.x-m.destination.x,m.courier.y-m.destination.y)<=m.destination.r+24)return m.result='escaped';
 return null;
}
const alive=e=>!e.dead&&e.hp>0;
// Escalation is deterministic. Damage/difficulty affect the original weapon and
// Maestro systems, not a secret HP multiplier on enemies already in flight.
export const COMMAND_WAVES=Object.freeze([
 {phase:'fighters',label:'Batedores',types:['scout','scout','hunter']},
 {phase:'flank',label:'Flancos',types:['hunter','scout','gunner','scout']},
 {phase:'medium',label:'Esquadrão misto',types:['hunter','gunner','tank']},
 {phase:'heavy',label:'Contra-ataque blindado',types:['gunner','tank','hunter','gunner']},
 {phase:'breakthrough',label:'Última barreira',types:['hunter','tank','gunner','tank','hunter']}
]);

function raidBaseline(g){return {damage:g.orbitalDock.damageTaken||0,pilot:g.player.hp+g.player.shield,wings:g.orbitalDock.wings.reduce((n,w)=>n+(w.hp||0),0)};}
function launchSecondaryReport(g,m,c,ship){
 const h=m.destination,dx=h.x-ship.x,dy=h.y-ship.y,n=Math.hypot(dx,dy)||1;
 m.reportSerial++;m.transfers=0;m.relayAttempts=0;m.relay=null;m.nextRelayAt=g.time+2.5;
 m.courier=ship;m.sentAt=g.stageTime;m.clearAt=null;m.result=null;m.routeIndex=0;
 m.route=[{x:ship.x+dx*.40-dy/n*210,y:ship.y+dy*.40+dx/n*210},{x:ship.x+dx*.72+dy/n*180,y:ship.y+dy*.72-dx/n*180}];
 assignCourier(ship);ship.counterFire=2.2;
 m.escorts=c.active.filter(e=>e!==ship&&alive(e));
 c.resumePhase=c.phase;c.phase='report';c.attempts++;
 g.emit('interceptLaunch',{report:m.reportSerial+1});
}
// Existing mission owns the entire bounded response; no second spawn director or auto-victory.
export function stepInterceptCommand(g,outcome){
 const m=g.interceptMission,h=m?.destination;
 if(!g.extendedCampaign||!m||!h)return false;
 if(outcome){
  if(m.relay){m.relay.ship.courierRelay=false;m.relay=null;}
  if(outcome==='escaped'){m.courier.docked=true;m.courier.dead=true;g.emit('courierDelivered',{report:m.reportSerial+1});}
  else if(h.dead&&alive(m.courier)){Object.assign(m.courier,{interceptCourier:false,courierEscort:1,weapon:'bolt',fire:1.8});}
  if(!m.command)m.command={phase:'fighters',attempts:1,reports:outcome==='escaped'?1:0,waves:0,active:[],awaiting:true,nextAt:g.time+1.4,extra:false,baseline:raidBaseline(g)};
  else if(m.command.phase==='report'){
   const c=m.command;c.phase=c.resumePhase;
   if(outcome==='escaped'){c.reports++;c.extra=true;}
  }
 }
 const c=m.command;if(!c||c.phase==='report')return false;
 const unresolved=g.enemies.filter(e=>alive(e)&&(e.phaseOneRaider||e.courierEscort||e.interceptCourier));
 if(h.dead)return unresolved.length===0;
 if(c.phase==='capital')return false;
 if(c.awaiting){
  if(g.time<c.nextAt)return false;
  if(c.phase==='capitalPending'){
   if(!beforeMissionEvent(g,'phase1:capital',{title:'Matriz exposta',copy:'As alas inimigas foram repelidas. Ataque o casco junto dos caças aliados.',tone:'alert'}))return false;
   c.phase='capital';c.awaiting=false;h.alarm??=g.time;h.nextShot=g.time+1.3;h.nextWing=Infinity;g.emit('capitalAssault');return false;
  }
  const plan=COMMAND_WAVES.find(w=>w.phase===c.phase);
  if(!plan)return false;
  const types=[...plan.types];
  // Add reinforcements only to the next wave. Surviving allies protect Earth;
  // new attackers primarily engage the pursuing pilot.
  const allied=g.orbitalDock.wings.filter(w=>!w.dead&&w.hp>0).length;
  const budget=g.maestro?.commandWaveBudget(allied);
  const extra=Math.min(g.difficulty==='cadet'?1:3,budget?.extra??Math.min(2,allied));
  for(let i=0;i<extra;i++)types.push(c.phase==='heavy'||c.phase==='breakthrough'?'hunter':i===0?'hunter':'scout');
  if(c.reports)types.push(c.phase==='fighters'?'hunter':'gunner');
  const number=c.waves+1;
  if(!beforeMissionEvent(g,'phase1:wave:'+c.waves,{title:`Onda ${number} · ${plan.label}`,copy:c.reports?'Mensageiro entregou dados. A matriz mudou a formação.':'Avance contra os esquadrões; a defesa terrestre está com seus aliados.',tone:'alert'}))return false;
  c.active=dispatchCommandWave(g,h,types,c.waves,c.reports);c.waves++;c.awaiting=false;c.baseline=raidBaseline(g);c.waveAt=g.time;
  g.emit('commandWave',{number,total:COMMAND_WAVES.length+(c.extra?1:0),label:plan.label,count:c.active.length});
  return false;
 }
 rebalanceCommandWave(g,c);
 if(c.phase==='fighters'&&c.attempts<2&&g.time-c.waveAt>=3){
  const now=raidBaseline(g),success=now.damage-c.baseline.damage>=8||c.baseline.pilot-now.pilot>=18||c.baseline.wings-now.wings>=12;
  const ship=c.active.find(e=>alive(e)&&e.warning<=0&&(e.type==='scout'||e.type==='hunter'));
  if(success&&ship&&beforeMissionEvent(g,'phase1:report:'+c.attempts,{title:'Novo relatório hostil detectado',copy:'Um caça tenta levar à matriz informações sobre os danos causados.',tone:'intel'})){launchSecondaryReport(g,m,c,ship);return false;}
 }
 if(unresolved.length)return false;
 c.awaiting=true;
 // A skilled pilot cannot skip the intended counterattack by wiping one wave in one frame.
 c.nextAt=Math.max(g.time+2.2,c.waveAt+8);
 if(c.phase==='fighters'&&c.extra){c.extra=false;}
 else {
  const at=COMMAND_WAVES.findIndex(w=>w.phase===c.phase);
  c.phase=at>=0&&at<COMMAND_WAVES.length-1?COMMAND_WAVES[at+1].phase:'capitalPending';
 }
 return false;
}
export function interceptStatus(g){
 const m=g.interceptMission;
 const c=m.command;
 if(c&&c.phase!=='report')return c.phase==='capital'?'Ataque a matriz inimiga · seu fogo é decisivo':c.phase==='capitalPending'?'Avance até a matriz · blindagem cedendo':`Destrua a onda ${Math.max(1,c.waves)} / ${COMMAND_WAVES.length}`;
 if(m.clearAt!==null)return 'Sinal bloqueado';
 if(!m.courier)return 'Busque o sinal hostil';
 const h=m.destination,carrier=m.courier;
 return h?`Intercepte o mensageiro · ${Math.max(0,Math.round(Math.hypot(carrier.x-h.x,carrier.y-h.y)-h.r))} u da baia`:'Intercepte o mensageiro';
}
