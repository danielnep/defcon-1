import {beforeMissionEvent,openingNotice} from './mission-notices.mjs';
import {launchRoute} from './orbital-view.mjs';
const sorties=[
 {at:3.4,types:['scout','scout'],label:'Caças do Vespeiro nas baias',side:1,kind:'fighters'},
 {at:7.8,types:['hunter','gunner'],label:'Reforços médios do Vespeiro',side:-1,kind:'medium'}
];
// F02: the opening is a short rescue, not three defensive rounds.
 // Subsequent mixed wings belong to the pursuit and offensive battle.
const extendedSorties=[{...sorties[0],types:['scout','scout','scout']}];
export function createContactMission(extended=false){return {sorties:extended?extendedSorties:sorties,lastClearAt:null,sent:0,launchBrief:false,withdrawAt:null,secureSince:null,firstClearAt:null,raiders:[],done:false};}
export function openingAlarmFrame(g,reduced=false){
 if(!g.contactMission||g.contactMission.done||g.state!=='playing'||!g.orbitalDock?.hp)return null;
 const t=g.stageTime,power=Math.max(0,1-t/7);
 const impact=Math.min(1,(g.orbitalDock.hit||0)*4);
 if(power===0&&impact===0)return null;
 const uneven=reduced?1:.7+.3*Math.sin(t*7.2+Math.sin(t*3.1));
 const motion=reduced?0:Math.max(power*.82,impact*.44);
 return {opacity:Math.max(power*.54,impact*.24)*uneven,roll:motion*(Math.sin(t*15)*.016+Math.sin(t*23)*.011),
  dx:motion*(Math.sin(t*18)*4.5+Math.sin(t*29)*2),dy:motion*(Math.sin(t*15)*3+Math.sin(t*9)*2)};
}
export function updateContactSorties(g){
 const m=g.contactMission,d=g.orbitalDock,h=g.hostileCarrier;
 if(!m||!d?.hp||m.done||m.withdrawAt!==null)return;
 if(!m.launchBrief&&g.stageTime>=1.08){m.launchBrief=true;g.emit('contactLaunch');}
 // The last wave also reports the first clear; do not require a fictitious next wave.
 if(m.sent>0){
  if(m.raiders.some(e=>!e.dead&&e.hp>0))return;
  if(m.lastClearAt===null){m.lastClearAt=g.time;if(m.sent===1){m.firstClearAt=g.time;g.emit('contactSectorSecured');}}
  if(g.time-m.lastClearAt<1.55)return;
 }
 const w=m.sorties[m.sent];
 if(!w)return;
 if(g.stageTime+1e-8<w.at)return;
 if(!beforeMissionEvent(g,'contact:sortie:'+m.sent,m.sent===0?openingNotice:{source:'COMANDO ORBITAL',title:w.label,copy:'Mantenha a defesa do cargueiro. Nova ala a caminho.',tone:'alert'}))return;
 // If the mothership was already destroyed, surviving reserves enter from its last bearing.
 const facing=h?.side??1,source=h??{x:d.x+facing*390,y:d.y-1310,r:112};
 m.sent++;m.lastClearAt=null;
 for(const [i,type] of w.types.entries()){
  const side=w.side*facing,x=d.x+side*(365+i*83),y=d.y-(245+i*102);
  const a=Math.atan2(y-source.y,x-source.x),slot=i-(w.types.length-1)/2;
  const dx=Math.cos(a)*source.r*.72,dy=Math.sin(a)*source.r*.72;
  const bay={x:source.x+dx-slot*36*Math.sin(a),y:source.y+dy+slot*36*Math.cos(a)};
  const raider=g.spawnEnemy(type,x,y);
  Object.assign(raider,{dockRaider:true,orbitalRaider:true,openingRaider:true,openingTier:w.kind,warning:1.25+i*.18,entryDuration:1.25+i*.18,angle:a,aimAngle:a,fire:1.4+i*.3});
  raider.orbitalEntry=launchRoute(bay,{x,y},slot*79);
  m.raiders.push(raider);
 }
 if(h&&!h.dead)h.bayUntil=g.time+1.8;
 g.emit('contactSortie',{wave:m.sent,label:w.label});
}
export function settleContactMission(g){
 const m=g.contactMission,d=g.orbitalDock;
 if(!m||m.done||g.state!=='playing')return null;
 if(!d?.hp){m.done=true;return 'lost';}
 if(m.sent<m.sorties.length||d.launches<(g.extendedCampaign?1:2)||m.raiders.some(e=>!e.dead&&e.hp>0)||d.repair&&!d.repair.complete){
  m.secureSince=null;return null;
 }
 if(m.withdrawAt===null){
  m.withdrawAt=g.time;
  if(g.hostileCarrier&&!g.hostileCarrier.dead){g.hostileCarrier.retreatAt=g.time;g.hostileCarrier.retreatFromY=g.hostileCarrier.y;}
  g.emit('contactClear');
 }
 // A renewed structural breach resets the safe interval, not the carrier's retreat.
 if(m.secureSince==null)m.secureSince=g.time;
 if(g.time-m.secureSince>=(g.extendedCampaign?1.25:2.6)){m.done=true;g.emit('courierBrief');return 'clear';}
 return null;
}
export function contactStatus(g){
 const m=g.contactMission,d=g.orbitalDock;
 const hull=`Base orbital ${Math.ceil(100*d.hp/d.maxHp)}%`;
 if(m.withdrawAt!==null)return `${hull} · Vespeiro recuando`;
 const pressure=m.raiders.filter(e=>!e.dead&&e.hp>0).length;
 if(Math.hypot(g.player.x-d.x,g.player.y-d.y)>=1250)return `${hull} · Volte ao cargueiro`;
 if(d.repair&&!d.repair.complete&&m.sent>=m.sorties.length)return `${hull} · Reconstrução em curso`;
 if(m.lastClearAt!==null)return `Base orbital protegida · Reforços chegando`;
 if(pressure)return `${hull} · Intercepte ${pressure} ${pressure===1?'invasor':'invasores'}`;
 return `${hull} · Caças lançados ${d.launches}/${g.extendedCampaign?1:2}`;
}

// The objective view derives from mission state, never from translated strings.
function liveRaiders(g){return g.contactMission.raiders.filter(e=>!e.dead&&e.hp>0);}
export function contactThreat(g){
 const m=g.contactMission,d=g.orbitalDock;if(!m||!d?.hp||m.done||m.withdrawAt!==null)return null;
 let threat=null,range=Infinity;
 for(const e of liveRaiders(g)){
  const score=Math.hypot(e.x-d.x,e.y-d.y)+Math.max(0,e.warning||0)*88;
  if(score<range){range=score;threat=e;}
 }
 return threat;
}
export function contactFocus(g){
 const m=g.contactMission,d=g.orbitalDock;if(!m||!d)return null;
 const wave=m.sent+'/'+m.sorties.length,hull='Base orbital '+Math.ceil(100*d.hp/d.maxHp)+'%';
 const view=(key,title,context='')=>({key,title,detail:context?hull+' · '+context:hull,wave});
 if(m.withdrawAt!==null)return view('withdraw','Base orbital segura','Vespeiro em retirada');
 if(g.stageTime<1.08)return view('launch','Saia da baia','A plataforma está avariada');
 if(Math.hypot(g.player.x-d.x,g.player.y-d.y)>=1250)return view('return','Volte ao cargueiro','Mantenha a defesa ao alcance');
 const alive=liveRaiders(g).length;
 if(alive)return view('intercept',m.sent===1?'Intercepte a primeira ala':'Intercepte a ala '+m.sent,'Ala '+wave+' · '+alive+(alive===1?' hostil':' hostis'));
 if(m.lastClearAt!==null)return view('reforming','Reforme a defesa','Ala '+wave+' repelida');
 return view('protect','Proteja o cargueiro',m.sent?'Mantenha a baia livre':'Primeira ala a caminho');
}
