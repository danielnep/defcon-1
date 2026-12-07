const close=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const carrierVariants=Object.freeze([
 {id:'vespa',label:'VESPEIRO · FERRÃO',accent:'#ff9e72',hot:'#ffe4c5',paint:'#422740',r:62,hp:258,pattern:'pincer'},
 {id:'manta',label:'VESPEIRO · MANTA',accent:'#cb9fff',hot:'#f3defe',paint:'#37264d',r:70,hp:298,pattern:'arc'},
 {id:'forja',label:'VESPEIRO · FORJA',accent:'#ffd781',hot:'#fff0c2',paint:'#453341',r:68,hp:322,pattern:'wedge'}
]);
export function spawnHostileCarrier(g){
 if(g.mode==='flight'||g.mode==='campaign'&&g.stage>=4||g.hostileCarrier)return null;
 const v=carrierVariants[Math.min(carrierVariants.length-1,Math.floor(g.random()*carrierVariants.length))];
 const side=g.random()<.5?-1:1,p=g.player,opening=g.mode==='campaign'&&g.stage===0;
 const a=p.angle+side*(g.mode==='duel'?1.10:.67),x=opening?side*185:p.x+Math.cos(a)*690,y=opening?-690:p.y+Math.sin(a)*690;
 return g.hostileCarrier={id:'hive-carrier',variant:v,x,y,side,baseX:x,baseY:y,r:v.r,vx:0,vy:0,angle:Math.PI/2,hp:v.hp,maxHp:v.hp,warning:0,hit:0,alarm:null,nextWing:Infinity,wingCount:0,dead:false,nextShot:g.time+3};
}
export function hitHostileCarrier(g,damage,driver='pilot'){
 const h=g.hostileCarrier;if(!h||h.dead||damage<=0)return false;
 if(driver!=='pilot')return false;
 h.hp=Math.max(0,h.hp-damage);h.hit=.24;
 if(h.alarm===null){
  h.alarm=g.time;h.nextWing=g.time+.50;
  g.emit('hiveAlarm',{x:h.x,y:h.y,variant:h.variant.id});
 }
 if(h.hp===0){
  h.dead=true;h.defeatedAt=g.time;
  g.score+=600;
  g.emit('hiveDown',{x:h.x,y:h.y,accent:h.variant.hot});
 }
 return true;
}
function dispatchHiveWing(g,h){
 const limit=g.mode==='duel'?4:8,sortie=g.mode==='duel'?3:6;
 const active=g.enemies.filter(e=>!e.dead&&e.hp>0).length;
 if(active>=limit)return;
 const count=Math.min(3,limit-active,sortie-h.wingCount);
 if(!count)return;
 const first=h.wingCount===0&&!h.dead,angle=Math.atan2(h.y-g.player.y,h.x-g.player.x);
 for(let i=0;i<count;i++){
  const slot=i-(count-1)/2;
  // The initial three leave separated bays; follow-ups intercept from the opposite side.
  const bearing=angle+Math.PI+slot*.43;
  const bay=first?{x:h.x+slot*48,y:h.y+27+Math.abs(slot)*15}:g.hostileEntry(bearing,.56);
  const e=g.spawnEnemy(i===1?'hunter':'scout',bay.x,bay.y);
  e.hiveWing=true;e.hiveVariant=h.variant.id;e.warning=first?.4:.66;e.entryDuration=e.warning;
  e.squad={id:'hive-'+h.wingCount,heading:first?angle:bearing-slot*.43,slot,count,pattern:h.variant.pattern,started:g.time-1,fireAt:g.time+1.15+i*.22};
  e.fire=1.25+i*.22;
 }
 h.wingCount+=count;h.nextWing=g.time+3.25;
 g.emit('hiveWing',{count,fromBay:first,x:h.x,y:h.y});
}
export function updateHostileCarrier(g,dt){
 if(g.mode==='flight'||g.mode==='campaign'&&g.stage>=4)return;
 const delay=g.mode==='endless'?16:g.mode==='duel'?7:g.stage===0?2.25:8;
 if(!g.hostileCarrier&&g.stageTime>=delay)spawnHostileCarrier(g);
 const h=g.hostileCarrier;if(!h)return;
 h.hit=Math.max(0,h.hit-dt);
 if(!h.dead){
  const turn=(g.time-h.baseY*.001)*.54;
  h.x=h.baseX+Math.sin(turn)*82;h.y=h.baseY+Math.sin(turn*.64)*30;
  h.angle=Math.PI/2+Math.cos(turn)*.25;
  if(h.alarm!==null&&g.time>=h.nextShot&&close(g.player,h)<480&&g.hostile.length<18){
   const a=Math.atan2(g.player.y-h.y,g.player.x-h.x);
   for(const side of [-1,1])g.fireHostile(h.x+side*28,h.y+26,a+side*.15,238,4,'bullet',5);
   h.nextShot=g.time+3.4;g.emit('enemyShot');
  }
 }
 if(h.alarm!==null&&h.wingCount<(g.mode==='duel'?3:6)&&g.time>=h.nextWing&&close(g.player,h)<880)dispatchHiveWing(g,h);
}
