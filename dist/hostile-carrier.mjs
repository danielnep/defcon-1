const close=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const carrierVariants=Object.freeze([
 {id:'vespa',label:'VESPEIRO · FERRÃO',accent:'#ff9e72',hot:'#ffe4c5',paint:'#422740',r:112,hp:1740,pattern:'pincer'},
 {id:'manta',label:'VESPEIRO · MANTA',accent:'#cb9fff',hot:'#f3defe',paint:'#37264d',r:122,hp:1860,pattern:'arc'},
 {id:'forja',label:'VESPEIRO · FORJA',accent:'#ffd781',hot:'#fff0c2',paint:'#453341',r:118,hp:1990,pattern:'wedge'}
]);
export const hiveFleet=g=>[g.hostileCarrier,g.supportCarrier].filter(Boolean);
export const reliefDelay=19;
export function spawnHostileCarrier(g,relief=false){
 const key=relief?'supportCarrier':'hostileCarrier';
 if(g.mode==='flight'||g.mode==='campaign'&&g.stage>=4||g[key])return null;
 const picked=Math.min(carrierVariants.length-1,Math.floor(g.random()*carrierVariants.length)),
  prev=g.hostileCarrier?.variant;
 const v=relief&&carrierVariants[picked]===prev?carrierVariants[(picked+1)%3]:carrierVariants[picked];
 const side=g.random()<.5?-1:1,p=g.player,opening=!relief&&g.mode==='campaign'&&g.stage===0;
 const a=p.angle+side*(relief?1.3:g.mode==='duel'?1.10:.69),range=relief?1200:940;
 let x=opening?side*335:p.x+Math.cos(a)*range,y=opening?-1170:p.y+Math.sin(a)*range;
 if(relief&&prev&&close({x,y},g.hostileCarrier)<1570){
  const primary=g.hostileCarrier,heading=Math.atan2(p.y-primary.y,p.x-primary.x);
  x=primary.x+Math.cos(heading)*1760;y=primary.y+Math.sin(heading)*1760;
 }
 const approaching=relief?Math.atan2(p.y-y,p.x-x):Math.PI/2;
 const hp=relief?Math.round(v.hp*.84):v.hp;
 return g[key]={id:relief?'hive-relief':'hive-carrier',variant:v,x,y,side,baseX:x,baseY:y,r:v.r,vx:0,vy:0,angle:approaching,hp,maxHp:hp,warning:0,hit:0,alarm:relief?g.time:null,nextWing:relief?g.time+2.8:Infinity,wingCount:0,cycles:0,dead:false,nextShot:g.time+3,relief};
}
export function hitHostileCarrier(g,damage,driver='pilot',h=g.hostileCarrier){
 if(!h||h.dead||damage<=0||driver==='ally')return false;
 const factor=driver==='pulse'?.26:g.time<h.bayUntil?.63:.43;
 h.hp=Math.max(0,h.hp-Math.max(1,Math.round(damage*factor)));h.hit=.24;
 if(h.alarm===null){
  h.alarm=g.time;h.nextWing=g.time+.60;
  g.emit('hiveAlarm',{x:h.x,y:h.y,variant:h.variant.id});
 }
 if(h.hp===0){
  h.dead=true;h.defeatedAt=g.time;h.nextWing=Infinity;
  g.score+=950;
  g.emit('hiveDown',{x:h.x,y:h.y,accent:h.variant.hot,relief:h.relief});
 }
 return true;
}
function dispatchHiveWing(g,h){
 const limit=g.mode==='duel'?6:11,sortie=h.relief?12:18;
 const active=g.enemies.filter(e=>!e.dead&&e.hp>0).length;
 if(active>=limit)return;
 const count=Math.min(g.mode==='duel'?3:4,limit-active,sortie-h.wingCount);
 if(!count)return;
 const bearing=Math.atan2(g.player.y-h.y,g.player.x-h.x),spread=.47,ordinal=h.cycles;
 for(let i=0;i<count;i++){
  const slot=i-(count-1)/2;
  const a=bearing+slot*spread;
  // Perimeter bays follow the hull, with enough separation for each physical fighter.
  const bay={x:h.x+Math.cos(a)*(h.r*.91),y:h.y+Math.sin(a)*(h.r*.91)};
  const e=g.spawnEnemy(i===1||ordinal>1&&i===2?'hunter':'scout',bay.x,bay.y);
  e.hiveWing=true;e.hiveVariant=h.variant.id;e.warning=.52+i*.07;e.entryDuration=e.warning;
  e.squad={id:h.id+'-'+ordinal,heading:bearing+Math.PI,slot,count,pattern:h.variant.pattern,started:g.time-.75,fireAt:g.time+1.40+i*.21};
  e.fire=1.65+i*.22;
 }
 h.wingCount+=count;h.cycles++;h.nextWing=g.time+4.6;h.bayUntil=g.time+1.65;
 g.emit('hiveWing',{count,fromBay:true,x:h.x,y:h.y});
}
export function updateHostileCarrier(g,dt){
 if(g.mode==='flight'||g.mode==='campaign'&&g.stage>=4)return;
 const delay=g.mode==='endless'?16:g.mode==='duel'?7:g.stage===0?2.25:8;
 if(!g.hostileCarrier&&g.stageTime>=delay)spawnHostileCarrier(g);
 const primary=g.hostileCarrier;if(!primary)return;
 if(!g.supportCarrier&&primary.alarm!==null&&g.time-primary.alarm>=reliefDelay&&close(g.player,primary)<1600){
  const other=spawnHostileCarrier(g,true);if(other)g.emit('hiveRelief',{x:other.x,y:other.y});
 }
 for(const h of hiveFleet(g)){
  h.hit=Math.max(0,h.hit-dt);
  if(h.dead)continue;
  if(h.alarm!==null&&close(g.player,h)>(h.relief?510:730)){
   const course=Math.atan2(g.player.y-h.y,g.player.x-h.x);
   const pace=h.relief?88:35;h.baseX+=Math.cos(course)*pace*dt;h.baseY+=Math.sin(course)*pace*dt;
  }
  const turn=(g.time-h.baseY*.001)*.41;
  h.x=h.baseX+Math.sin(turn)*112;h.y=h.baseY+Math.sin(turn*.64)*52;
  const approaching=h.relief?Math.atan2(g.player.y-h.y,g.player.x-h.x):Math.PI/2;
  h.angle=approaching+Math.cos(turn)*.35;
  if(h.alarm!==null&&g.time>=h.nextShot&&close(g.player,h)<525&&g.hostile.length<18){
   const a=Math.atan2(g.player.y-h.y,g.player.x-h.x);
   for(const side of [-1,1])g.fireHostile(h.x+side*57,h.y+43,a+side*.15,238,4,'bullet',5);
   h.nextShot=g.time+3.7;g.emit('enemyShot');
  }
  if(h.alarm!==null&&h.wingCount<(h.relief?12:18)&&g.time>=h.nextWing&&close(g.player,h)<1000)dispatchHiveWing(g,h);
 }
}
