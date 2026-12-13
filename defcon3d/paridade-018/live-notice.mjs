export function activeNotice(g){
 if(g?.state!=='playing'||g.flightAwaiting==='launch')return null;
 const e=g.enemies?.find(x=>(x.earthDive||x.earthTransit)&&!x.dead&&x.hp>0&&x.warning<=0);
 if(e)return e.earthTransit?{id:'descent:'+e.id,tone:'alert',title:'INTRUSO NO CORREDOR',copy:'Intercepte antes que alcance a Terra.'}:{id:'approach:'+e.id,tone:'alert',title:'INTRUSO A CAMINHO DO CORREDOR',copy:'Intercepte antes da descida.'};
 if(g.flightAwaiting==='resume')return {id:'resume',tone:'info',title:'VOO EM ESPERA',copy:'Dê o comando para retomar.'};
 const s=g.escalation;
 if(s?.nextAt!=null&&!s.mother)return {id:'next:'+s.rank,tone:'alert',title:s.rank>=5?'NAVE-MÃE EM APROXIMAÇÃO':'INIMIGO CHAMOU REFORÇOS',copy:s.rank>=5?'Prepare-se para a Nêmesis.':'Uma formação mais forte está a caminho.'};
 if(s?.mother&&g.boss?.hp>0)return {id:'boss',tone:'alert',title:'NÊMESIS NA ÁREA',copy:'A nave-mãe ainda está em combate.'};
 const arriving=g.enemies?.find(x=>!x.dead&&x.hp>0&&x.warning>0&&(x.orbitalRaider||x.openingRaider||Number.isInteger(x.reformRank)));
 if(arriving)return {id:'rift:'+arriving.id,tone:'info',title:'RUPTURA DETECTADA',copy:'Um inimigo está entrando na órbita.'};
 const active=g.enemies?.find(x=>!x.dead&&x.hp>0&&x.warning<=0&&(x.openingRaider||x.orbitalRaider||Number.isInteger(x.reformRank)));
 if(active)return {id:'contact:'+active.id,tone:'info',title:(active.reformName||'Hostil').toUpperCase()+' EM ÓRBITA',copy:'Acompanhe o alvo no radar.'};
 return null;
}
export function paintActiveNotice(el,g){
 const a=activeNotice(g);const key=a?.id??'';
 if(el.dataset.notice===key)return;
 el.dataset.notice=key;el.hidden=!a;
 if(a){el.dataset.tone=a.tone;el.firstElementChild.textContent=a.title;el.lastElementChild.textContent=a.copy;}
}

