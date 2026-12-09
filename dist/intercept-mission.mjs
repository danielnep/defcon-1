import {beforeMissionEvent,courierNotice} from './mission-notices.mjs';
import {spawnHostileCarrier} from './hostile-carrier.mjs';
import {thrust,aimHull} from './navigation.mjs';
const launchAt=2.7;
export function createIntercept(){return {courier:null,destination:null,escorts:[],sentAt:null,clearAt:null,result:null,route:[],routeIndex:0,transfers:0,relay:null,nextRelayAt:0};}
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
export function moveCourier(g,e,dt){
 const m=g.interceptMission,elapsed=g.stageTime-m.sentAt,h=m.destination;
 if(!h||h.dead)return;
 let destination=h;
 if(g.extendedCampaign){
  const waypoint=m.route[m.routeIndex];
  if(waypoint&&Math.hypot(e.x-waypoint.x,e.y-waypoint.y)<55)m.routeIndex++;
  destination=m.route[m.routeIndex]??h;
  // Finite rendezvous, no signal transfer by destruction or teleportation.
  if(m.relay&&(m.relay.ship.dead||m.relay.ship.hp<=0||g.time>m.relay.expires)){
   m.relay.ship.courierRelay=false;m.relay=null;m.nextRelayAt=g.time+5;
  }
  if(!m.relay&&m.transfers<2&&g.time>=m.nextRelayAt&&Math.hypot(g.player.x-e.x,g.player.y-e.y)<500&&Math.hypot(h.x-e.x,h.y-e.y)>350){
   const eligible=m.escorts.filter(s=>s!==e&&!s.dead&&s.hp>0&&s.warning<=0&&Math.hypot(s.x-e.x,s.y-e.y)<640);
   eligible.sort((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)-Math.hypot(b.x-e.x,b.y-e.y));
   if(eligible.length){m.relay={ship:eligible[0],expires:g.time+6};eligible[0].courierRelay=true;}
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
 if(!m?.relay||m.relay.ship!==e||!c||c.dead||c.hp<=0){e.courierRelay=false;return false;}
 const dx=c.x-e.x,dy=c.y-e.y,range=Math.hypot(dx,dy);
 if(range<=32&&e.warning<=0){
  const oldSlot=e.courierEscort||1;
  Object.assign(c,{interceptCourier:false,courierEscort:oldSlot,weapon:'bolt',fire:1.8});
  Object.assign(e,{interceptCourier:true,courierRelay:false,courierEscort:0,weapon:null,carrier:false,counterFire:1.8});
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
 }else if(m.destination&&m.courier.warning<=0&&Math.hypot(m.courier.x-m.destination.x,m.courier.y-m.destination.y)<=m.destination.r+24)return m.result='escaped';
 return null;
}
export function interceptStatus(g){
 const m=g.interceptMission;
 if(m.clearAt!==null)return 'Sinal bloqueado';
 if(!m.courier)return 'Busque o sinal hostil';
 const h=m.destination,c=m.courier;
 return h?`Intercepte o mensageiro · ${Math.max(0,Math.round(Math.hypot(c.x-h.x,c.y-h.y)-h.r))} u da baia`:'Intercepte o mensageiro';
}
