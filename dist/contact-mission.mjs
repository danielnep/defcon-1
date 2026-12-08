// The opening only: pressure grows in two sorties, then a short, playable withdrawal.
const sorties=[
 {at:3.4,count:2,kind:'scout',label:'Primeira investida',side:1},
 {at:11.5,count:3,kind:'hunter',label:'Contra-ataque do Vespeiro',side:-1}
];
export function createContactMission(){return {sent:0,withdrawAt:null,raiders:[],done:false};}
export function updateContactSorties(g){
 const m=g.contactMission,d=g.orbitalDock;
 if(!m||!d?.hp||m.done||m.withdrawAt!==null)return;
 const w=sorties[m.sent];
 if(!w||g.stageTime+1e-8<w.at)return;
 m.sent++;
 const facing=g.hostileCarrier?.side??1;
 for(let i=0;i<w.count;i++){
  const side=w.side*facing,x=d.x+side*(490+i*86),y=d.y-(280+i*112);
  const raider=g.spawnEnemy(i===0?w.kind:'scout',x,y);
  raider.dockRaider=true;raider.orbitalRaider=true;raider.openingRaider=true;
  raider.fire=1.4+i*.3;
  m.raiders.push(raider);
 }
 g.emit('contactSortie',{wave:m.sent,label:w.label});
}
export function settleContactMission(g){
 const m=g.contactMission,d=g.orbitalDock;
 if(!m||m.done||g.state!=='playing')return null;
 if(!d?.hp){m.done=true;return 'lost';}
 if(m.sent<sorties.length||d.launches<2||m.raiders.some(e=>!e.dead&&e.hp>0))return null;
 if(m.withdrawAt===null){
  m.withdrawAt=g.time;
  if(g.hostileCarrier&&!g.hostileCarrier.dead){g.hostileCarrier.retreatAt=g.time;g.hostileCarrier.retreatFromY=g.hostileCarrier.y;}
  g.emit('contactClear');
 }
 if(g.time-m.withdrawAt>=2.6){m.done=true;g.emit('courierBrief');return 'clear';}
 return null;
}
export function contactStatus(g){
 const m=g.contactMission,d=g.orbitalDock;
 const hull=`Cargueiro ${Math.ceil(100*d.hp/d.maxHp)}%`;
 if(m.withdrawAt!==null)return `${hull} · Vespeiro recuando`;
 const pressure=m.raiders.filter(e=>!e.dead&&e.hp>0).length;
 if(Math.hypot(g.player.x-d.x,g.player.y-d.y)>=1250)return `${hull} · Volte ao cargueiro`;
 if(pressure)return `${hull} · Intercepte ${pressure} ${pressure===1?'invasor':'invasores'}`;
 return `${hull} · Caças lançados ${d.launches}/2`;
}
