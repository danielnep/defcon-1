import {launchRoute} from './orbital-view.mjs';
const close=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const carrierVariants=Object.freeze([
 {id:'vespa',label:'VESPEIRO · FERRÃO',accent:'#ff9e72',hot:'#ffe4c5',paint:'#422740',r:112,hp:1740,pattern:'pincer'},
 {id:'manta',label:'VESPEIRO · MANTA',accent:'#cb9fff',hot:'#f3defe',paint:'#37264d',r:122,hp:1860,pattern:'arc'},
 {id:'forja',label:'VESPEIRO · FORJA',accent:'#ffd781',hot:'#fff0c2',paint:'#453341',r:118,hp:1990,pattern:'wedge'}
]);
export const hiveFleet=g=>g.hostileCarrier?[g.hostileCarrier]:[];
export function spawnHostileCarrier(g){
 if(g.mode==='flight'||g.mode==='campaign'&&g.stage>=4||g.hostileCarrier)return null;
 const v=carrierVariants[Math.min(carrierVariants.length-1,Math.floor(g.random()*carrierVariants.length))];
 const side=g.random()<.5?-1:1,p=g.player,opening=g.mode==='campaign'&&g.stage===0;
 const continuous=g.extendedCampaign&&g.stage<=1;
 const a=p.angle+side*(g.mode==='duel'?1.10:.69),range=continuous?2600:940;
 const x=opening?side*390:p.x+Math.cos(a)*range,y=opening?(continuous?-2600:-1400):p.y+Math.sin(a)*range;
 return g.hostileCarrier={id:'hive-carrier',variant:v,x,y,side,baseX:x,baseY:y,r:continuous?v.r*1.30:v.r,vx:0,vy:0,angle:Math.PI/2,hp:v.hp,maxHp:v.hp,warning:0,hit:0,alarm:null,nextWing:Infinity,wingCount:0,cycles:0,dead:false,nextShot:g.time+3,raidSent:false,created:g.time};
}
export function hitHostileCarrier(g,damage,driver='pilot',h=g.hostileCarrier){
 if(!h||h.dead||!Number.isFinite(damage)||damage<=0||driver==='ally')return false;
 const factor=driver==='pulse'?.26:g.time<h.bayUntil?.63:.43;
 const hpBefore=h.hp;h.hp=Math.max(0,h.hp-Math.max(1,Math.round(damage*factor)));h.hit=.24;
 if(g.mode==='campaign'&&(driver==='pilot'||driver==='pulse'))h.pilotDamage=(h.pilotDamage||0)+hpBefore-h.hp;
 if(h.alarm===null){
  h.alarm=g.time;h.nextWing=g.time+.60;
  g.emit('hiveAlarm',{x:h.x,y:h.y,variant:h.variant.id});
 }
 if(h.hp===0){
  h.dead=true;h.defeatedAt=g.time;h.nextWing=Infinity;
  g.score+=950;
  g.emit('hiveDown',{x:h.x,y:h.y,accent:h.variant.hot,blast:{r:h.r,angle:h.angle,vx:h.vx,vy:h.vy},reward:{type:'claim-vespeiro',mode:g.mode,target:'vespeiro',destroyed:true,playerAlive:g.state==='playing'&&g.player.hp>0,effectiveDamage:h.pilotDamage||0}});
 }
 return true;
}
function dispatchHiveWing(g,h,raid=false){
 const limit=g.mode==='duel'?6:11,sortie=g.mode==='duel'?10:24;
 const active=g.enemies.filter(e=>!e.dead&&e.hp>0).length;
 if(active>=limit)return;
 const count=Math.min(raid?2:g.mode==='duel'?3:4,limit-active,sortie-h.wingCount);
 if(!count)return;
 const bearing=Math.atan2(g.player.y-h.y,g.player.x-h.x),spread=.47,ordinal=h.cycles;
 for(let i=0;i<count;i++){
  const slot=i-(count-1)/2;
  const dock=g.orbitalDock,raider=dock?.combat&&dock.hp>0&&(raid&&i===0||!raid&&ordinal%2===0&&i===0);
  const a=(raider?Math.atan2(dock.y-h.y,dock.x-h.x):bearing)+slot*spread;
  // Perimeter bays follow the hull, with enough separation for each physical fighter.
  const ax=Math.cos(a),ay=Math.sin(a);
  const bay={x:h.x+ax*(h.r*.79),y:h.y+ay*(h.r*.79)};
  const entry={x:h.x+ax*(h.r+115+Math.abs(slot)*28),y:h.y+ay*(h.r+115+Math.abs(slot)*28)};
  const e=g.spawnEnemy(i===1||ordinal>1&&i===2?'hunter':'scout',entry.x,entry.y);
  e.hiveWing=true;e.hiveVariant=h.variant.id;e.warning=1.26+i*.13;e.entryDuration=e.warning;
  e.orbitalEntry=launchRoute(bay,entry,slot*28);
  e.angle=a;e.aimAngle=a;
  if(raider){e.dockRaider=true;e.orbitalRaider=true;}
  if(!raider)e.squad={id:h.id+'-'+ordinal,heading:bearing+Math.PI,slot,count,pattern:h.variant.pattern,started:g.time-.75,fireAt:g.time+1.40+i*.21};
  e.fire=1.65+i*.22;
 }
 h.wingCount+=count;h.cycles++;if(!raid)h.nextWing=g.time+4.6;h.bayUntil=g.time+1.65;
 g.emit('hiveWing',{count,fromBay:true,x:h.x,y:h.y});
 g.orbitBriefUntil=g.time+2.8;
}
export function updateHostileCarrier(g,dt){
 if(g.mode==='flight'||g.mode==='campaign'&&g.stage>=4)return;
 const delay=g.ruptureMission?1.8:g.mode==='endless'?16:g.mode==='duel'?7:g.stage===0?2.25:8;
 if(!g.hostileCarrier&&g.campaignScreen?.ready!==false&&g.stageTime>=delay)spawnHostileCarrier(g);
 const h=g.hostileCarrier;if(!h||h.dead)return;
 h.hit=Math.max(0,h.hit-dt);
 const continuous=g.extendedCampaign&&g.stage<=1;
 if(h.retreatAt!=null&&!continuous){h.y=h.retreatFromY-(g.time-h.retreatAt)*290;return;}
 const dock=g.orbitalDock;
 if(!g.contactMission&&g.mode==='campaign'&&g.stage===0&&h.alarm===null&&!h.raidSent&&g.time-h.created>=6&&close(g.player,h)<1750){
  h.raidSent=true;dispatchHiveWing(g,h,true);
 }
 const turn=(g.time-h.baseY*.001)*.29;
 if(continuous){
  const gap=close(g.player,h);
  let tx=Math.cos(turn)*24,ty=Math.cos(turn*.64)*14;
  // Patrol becomes evasive steering on detection; never set world coordinates from the pilot.
  if(gap<850&&gap>1){
   const pressure=Math.max(0,Math.min(1,(850-gap)/500));
   tx+=(h.x-g.player.x)/gap*105*pressure;
   ty+=(h.y-g.player.y)/gap*105*pressure;
  }
  const separation=dock?close(h,dock):Infinity;
  if(separation<1500&&separation>1){
   const push=(1500-separation)/1500*140;
   tx+=(h.x-dock.x)/separation*push;ty+=(h.y-dock.y)/separation*push;
  }
  if(h.retreatAt!=null){tx=0;ty=-180;}
  const pace=Math.hypot(tx,ty)||1,cap=Math.min(1,180/pace),blend=1-Math.exp(-1.9*dt);
  h.vx+=(tx*cap-h.vx)*blend;h.vy+=(ty*cap-h.vy)*blend;
  h.x+=h.vx*dt;h.y+=h.vy*dt;
  h.angle+=(Math.PI/2+Math.cos(turn)*.40-h.angle)*blend;
  if(h.retreatAt!=null)return;
 }else{
  h.x=h.baseX+Math.sin(turn)*132;h.y=h.baseY+Math.sin(turn*.64)*58;h.angle=Math.PI/2+Math.cos(turn)*.40;
  if(dock&&close(h,dock)<1150){
   const a=Math.atan2(h.y-dock.y,h.x-dock.x);
   h.x=dock.x+Math.cos(a)*1150;h.y=dock.y+Math.sin(a)*1150;
  }
 }
 if(h.alarm!==null&&g.time>=h.nextShot&&close(g.player,h)<525&&g.hostile.length<18){
  const a=Math.atan2(g.player.y-h.y,g.player.x-h.x);
  for(const side of [-1,1])g.fireHostile(h.x+side*57,h.y+43,a+side*.15,238,4,'bullet',5);
  h.nextShot=g.time+3.7;g.emit('enemyShot');
 }
 if(!g.contactMission&&h.alarm!==null&&h.wingCount<(g.mode==='duel'?10:24)&&g.time>=h.nextWing&&close(g.player,h)<1250)dispatchHiveWing(g,h);
}
