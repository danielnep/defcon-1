import {beforeMissionEvent,courierNotice} from './mission-notices.mjs';
import {spawnHostileCarrier} from './hostile-carrier.mjs';
const launchAt=2.7;
export function createIntercept(){return {courier:null,destination:null,escorts:[],sentAt:null,clearAt:null,result:null};}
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
 Object.assign(destination,{x:endX,y:endY,baseX:endX,baseY:endY});
 const e=g.spawnEnemy('hunter',x,y);
 Object.assign(e,{interceptCourier:true,dockRaider:false,weapon:null,carrier:false,angle,warning:.7,entryDuration:.7,hp:g.extendedCampaign?275:205,maxHp:g.extendedCampaign?275:205,r:20,value:300,counterFire:2.8});
 m.courier=e;m.destination=destination;m.sentAt=g.stageTime;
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
 const dx=h.x-e.x,dy=h.y-e.y,range=Math.hypot(dx,dy);
 const heading=Math.atan2(dy,dx)+Math.sin(elapsed*.72)*.27*Math.min(1,Math.max(0,(range-h.r-50)/475)),speed=(g.difficulty==='ace'?139:g.difficulty==='cadet'?105:123);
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
