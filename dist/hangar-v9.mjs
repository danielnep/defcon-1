import { FLEET,V9_PREMIUM_SHIP } from './fleet.mjs';

export const SHOWCASE='premium-preview';
export const HANGAR_ORDER=['bastion','lancer','vanguard','cyclone',SHOWCASE];
const legal=id=>FLEET.some(s=>s.id===id);
const key=p=>/^pilot-\d{1,6}$/.test(p)?'defcon-v9-teste:hangar:equipped:'+p:null;
export function readEquip(storage,pilot){
 try{const k=key(pilot),id=k&&storage?.getItem(k);return legal(id)?id:null;}catch{return null;}
}
export function storeEquip(storage,pilot,id){
 const k=key(pilot);
 if(!k||!legal(id))return false;
 try{storage?.setItem(k,id);return storage?.getItem(k)===id;}catch{return false;}
}
export function carousel(id,offset=0){
 const n=HANGAR_ORDER.length,i=Math.max(0,HANGAR_ORDER.indexOf(id));
 return HANGAR_ORDER[((i+offset)%n+n)%n];
}
const names={...Object.fromEntries(FLEET.map(x=>[x.id,x.name])),[SHOWCASE]:'Nave premium'};
const shipArt=id=>`<i class="hv9-ship hv9-${id}" aria-hidden="true"></i>`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function presentation({id,selected,open,feedback,cores,installed,upgrades,access=null}){
 const stock=FLEET.find(x=>x.id===id),full=access?.tier==='premium';
 const displayName=key=>full&&key===SHOWCASE?V9_PREMIUM_SHIP.name:names[key];
 const ship=stock||(full&&id===SHOWCASE?V9_PREMIUM_SHIP:null),locked=!ship;
 const accessLine=access?'<div class="hv9-test" role="group" aria-label="Simulação de acesso"><button id="hv9-access" type="button" aria-pressed="'+full+'">'+(full?'Voltar à prévia grátis':'Simular acesso completo')+'</button><small>'+(full?'ACESSO COMPLETO SIMULADO':'PRÉVIA GRÁTIS')+' · SEM COBRANÇA</small></div>':'';
 const module=access?'<span>Defletor orbital · +30 de escudo</span>'+(full?'<button type="button" id="hv9-module" aria-pressed="'+access.module+'">'+(access.module?'Remover do voo':'Equipar no voo')+'</button>':'<span>Bloqueado na prévia</span>'):'<span>Conteúdo premium da frota</span><span>Prévia · sem cobrança</span>';
 const upgradesList=stock?Object.entries(upgrades).map(([k,u])=>{
  const level=installed[k]||0,cost=u.cost[level];
  return {k,name:u.name,detail:u.description,cost,canBuy:cost!=null&&cores>=cost};
 }):[];
 const first=upgradesList.find(u=>u.cost!=null)||upgradesList[0];
 const progress=first?'<select id="hv9-upgrade-choice" aria-label="Melhoria de progressão">'+upgradesList.map(u=>'<option value="'+u.k+'" '+(u===first?'selected':'')+'>'+u.name+'</option>').join('')+'</select><span class="hv9-help" id="hv9-upgrade-help">'+first.detail+'</span>':full?'Sem melhoria de progressão para a Aurora neste teste.':'Melhorias depois de obter a nave.';
 const action=first?'<button type="button" id="hv9-upgrade-apply" data-hv9-upgrade="'+first.k+'" '+(first.canBuy?'':'disabled')+'>'+(first.cost==null?'Máximo':first.canBuy?'Instalar · '+first.cost+' cristais':'Faltam '+(first.cost-cores)+' cristais')+'</button>':full?'<span>—</span>':'<span>Bloqueada</span>';
 return `<section class="hv9${open?" hv9-open":""}" aria-labelledby="modal-title">
 <header class="hv9-header"><span>DEXTPLAY / COMANDO DE LANÇAMENTO</span><h2 id="modal-title">Hangar orbital</h2><span>FROTA XF</span></header>
 <div class="hv9-dock" id="hv9-carousel" role="group" aria-label="Carrossel de naves">
  <button class="hv9-arrow hv9-prev" id="hv9-prev" type="button" aria-label="Nave anterior">‹</button>
  <div class="hv9-line">${[-2,-1,0,1,2].map(off=>{const item=carousel(id,off);return `<button class="hv9-bay" data-offset="${off}" type="button" aria-label="${esc(displayName(item))}" aria-current="${off===0?'true':'false'}">${shipArt(item)}</button>`;}).join('')}</div>
  <button class="hv9-arrow hv9-next" id="hv9-next" type="button" aria-label="Próxima nave">›</button>
 </div>
 <div class="hv9-details" aria-live="polite"><div class="hv9-readout">${ship?ship.code:'VITRINE PREMIUM'} <span>·</span> ${id===selected?'EQUIPADA':locked?'BLOQUEADA':'EM INSPEÇÃO'}</div><h3>${esc(displayName(id))}</h3>
 <p>${ship?esc(ship.role)+' · Escudo '+ship.shield:'Nave em prévia. Compra não disponível neste teste.'}</p></div>
 ${accessLine}<div class="hv9-actions">
  <button type="button" id="hv9-improve" aria-expanded="${open}" aria-controls="hv9-curtain">Melhorias</button>
  <button type="button" id="hv9-equip" ${locked||id===selected?'disabled':''}>Equipar</button>
  <button type="button" class="hv9-launch" id="hv9-launch" ${locked?'disabled':''}>${id===selected?'Decolar':'Equipar e decolar'}</button>
 </div>
 <div class="hv9-status" role="status">${esc(feedback||'Em uso: '+displayName(selected)+'.')}</div>
 <section id="hv9-curtain" class="hv9-curtain" ${open?'':'hidden'} aria-label="Melhorias da nave selecionada">
  <header><h3>Melhorias / ${esc(displayName(id))}</h3><button type="button" id="hv9-curtain-close">Fechar</button></header>
  <div class="hv9-items">
   <div class="hv9-row"><span class="hv9-state available">Disponível</span><span>Acabamento original</span><span>Em uso</span></div>
   <div class="hv9-row"><span class="hv9-state progress">Progressão</span><span>${progress}</span>${action}</div>
   <div class="hv9-row"><span class="hv9-state premium">Premium</span>${module}</div>
  </div>
 </section></section>`;
}

