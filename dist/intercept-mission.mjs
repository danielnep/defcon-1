const launchAt=2.7,windowSeconds=27;
export function createIntercept(){return {courier:null,heading:0,sentAt:null,clearAt:null,result:null};}
export function updateIntercept(g){
 const m=g.interceptMission;
 if(!m||m.courier||g.stageTime<launchAt||g.state!=='playing')return;
 const p=g.player,angle=p.angle+.28,ux=Math.cos(angle),uy=Math.sin(angle);
 const entry=g.entryPoint(angle,80),distance=Math.max(545,Math.min(790,Math.hypot(entry.x-p.x,entry.y-p.y)));
 const x=p.x+ux*distance,y=p.y+uy*distance;
 const e=g.spawnEnemy('hunter',x,y);
 Object.assign(e,{interceptCourier:true,dockRaider:false,weapon:null,carrier:false,angle,warning:.7,entryDuration:.7,hp:205,maxHp:205,r:20,value:300});
 m.courier=e;m.sentAt=g.stageTime;m.heading=angle;
 for(const side of [-1,1]){
  const ally=g.spawnEnemy('scout',x-ux*105-uy*side*82,y-uy*105+ux*side*82);
  ally.warning=1.15;ally.entryDuration=1.15;ally.fire=1.8;
 }
 g.emit('interceptLaunch');
}
export function moveCourier(g,e,dt){
 const m=g.interceptMission,elapsed=g.stageTime-m.sentAt;
 const heading=m.heading+Math.sin(elapsed*.72)*.36,speed=(g.difficulty==='ace'?139:g.difficulty==='cadet'?105:123);
 e.vx=Math.cos(heading)*speed;e.vy=Math.sin(heading)*speed;
 e.x+=e.vx*dt;e.y+=e.vy*dt;e.angle=heading;e.aimAngle=heading;
}
export function settleIntercept(g){
 const m=g.interceptMission;
 if(!m?.courier||m.result||g.state!=='playing')return null;
 if(m.courier.dead||m.courier.hp<=0){
  if(m.clearAt===null){m.clearAt=g.time;g.emit('interceptClear');}
  if(g.time-m.clearAt>=1.8)return m.result='clear';
 }else if(g.stageTime-m.sentAt>=windowSeconds)return m.result='escaped';
 return null;
}
export function interceptStatus(g){
 const m=g.interceptMission;
 if(m.clearAt!==null)return 'Sinal bloqueado';
 if(!m.courier)return 'Busque o sinal hostil';
 return `Intercepte o mensageiro · ${Math.max(0,Math.ceil(windowSeconds-(g.stageTime-m.sentAt)))} s`;
}
