export function createRupture(g){
 return g.campaignObjectives&&g.mode==='campaign'&&g.stage===3?{located:false,baySeen:false,clearAt:null}:null;
}
export function ruptureTarget(g){
 const h=g.hostileCarrier;
 return g.ruptureMission&&h&&!h.dead&&h.hp>0?h:null;
}
export function ruptureStatus(g){
 const m=g.ruptureMission,h=ruptureTarget(g);
 if(m.clearAt!==null)return 'Vespeiro abatido · Acesso ao Núcleo';
 if(!h){
  const escorts=g.extendedCampaign&&g.hostileCarrier?.dead?g.enemies.filter(e=>e.hiveWing&&!e.dead).length:0;
  return escorts?'Vespeiro abatido · Elimine a última ala ('+escorts+')':'Localize o Vespeiro';
 }
 const percent=Math.max(1,Math.ceil(h.hp/h.maxHp*100));
 if(g.time<h.bayUntil)return `Baia exposta · Casco ${percent}%`;
 return `Vespeiro · Casco ${percent}%`;
}
export function stepRupture(g){
 const m=g.ruptureMission,h=g.hostileCarrier;
 if(!m||!h||g.state!=='playing')return false;
 if(!m.located){m.located=true;g.emit('ruptureContact');}
 if(!h.dead&&!m.baySeen&&g.time<h.bayUntil){m.baySeen=true;g.emit('ruptureBay');}
 if(!h.dead)return false;
 if(g.extendedCampaign&&g.enemies.some(e=>e.hiveWing&&!e.dead))return false;
 if(m.clearAt===null){m.clearAt=g.time;g.emit('ruptureClear');}
 return g.time-m.clearAt>=1.8;
}
