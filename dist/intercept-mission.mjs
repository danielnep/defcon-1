import {spawnHostileCarrier} from './hostile-carrier.mjs';
const launchAt=2.7;
export function createIntercept(){return {courier:null,destination:null,sentAt:null,clearAt:null,result:null};}
export function updateIntercept(g){
 const m=g.interceptMission;
 if(!m||m.courier||g.stageTime<launchAt||g.state!=='playing')return;
 const p=g.player,angle=p.angle+.28,ux=Math.cos(angle),uy=Math.sin(angle);
 const entry=g.entryPoint(angle,80),distance=Math.max(545,Math.min(790,Math.hypot(entry.x-p.x,entry.y-p.y)));
 const x=p.x+ux*distance,y=p.y+uy*distance;
 const destination=g.hostileCarrier||spawnHostileCarrier(g);
 if(!destination)return;
 const endAngle=angle+.24*destination.side;
 const endX=x+Math.cos(endAngle)*1880,endY=y+Math.sin(endAngle)*1880;
 Object.assign(destination,{x:endX,y:endY,baseX:endX,baseY:endY});
 const e=g.spawnEnemy('hunter',x,y);
 Object.assign(e,{interceptCourier:true,dockRaider:false,weapon:null,carrier:false,angle,warning:.7,entryDuration:.7,hp:205,maxHp:205,r:20,value:300});
 m.courier=e;m.destination=destination;m.sentAt=g.stageTime;
 for(const side of [-1,1]){
  const ally=g.spawnEnemy('scout',x-ux*105-uy*side*82,y-uy*105+ux*side*82);
  ally.warning=1.15;ally.entryDuration=1.15;ally.fire=1.8;
 }
 g.emit('interceptLaunch');
}
export function moveCourier(g,e,dt){
 const m=g.interceptMission,elapsed=g.stageTime-m.sentAt,h=m.destination;
 if(!h||h.dead)return;
 const dx=h.x-e.x,dy=h.y-e.y,range=Math.hypot(dx,dy);
 const heading=Math.atan2(dy,dx)+Math.sin(elapsed*.72)*.27*Math.min(1,Math.max(0,(range-h.r-50)/475)),speed=(g.difficulty==='ace'?139:g.difficulty==='cadet'?105:123);
 e.vx=Math.cos(heading)*speed;e.vy=Math.sin(heading)*speed;
 e.x+=e.vx*dt;e.y+=e.vy*dt;e.angle=heading;e.aimAngle=heading;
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
