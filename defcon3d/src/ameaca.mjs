/*
 * Fictional arcade patterns. Deliberate variation is visible in path and shots
 * before numbers/HP begin scaling. Offset fades toward the gate; no teleport.
 */
export const attacks=Object.freeze({
 sonda:{shape:'único',volley:[0],speed:5.8,hints:'Detectando alvo'},
 agulha:{shape:'duplo',volley:[-.045,.045],speed:8.1,hints:'Rajada de ponta'},
 manta:{shape:'leque',volley:[-.27,0,.27],speed:6.3,hints:'Tiros em leque'},
 ferrao:{shape:'pulso',volley:[0],speed:8.8,hints:'Pulso carregando'},
 forja:{shape:'pesada',volley:[-.19,.19],speed:4.9,hints:'Cargas pesadas'},
 cerbero:{shape:'cruzada',volley:[-.20,-.055,.20],speed:7.8,hints:'Rajada cruzada'},
 nemesis:{shape:'capital',volley:[-.30,-.11,.11,.30],speed:6.9,hints:'Bateria da nave-mãe'}
});
export function pathBias(type,t){
 switch(type){
  case 'agulha':return Math.max(0,Math.sin(t*4.4))*.85;
  case 'manta':return Math.sin(t*1.30+.54);
  case 'ferrao':return Math.sin(t*3.8)*.62+Math.sin(t*7.6)*.19;
  case 'forja':return Math.tanh((t-.85)*2.7)*.77;
  case 'cerbero':return Math.tanh(2*Math.sin(t*3.4))*.84;
  case 'nemesis':return Math.sin(t*1.4)*.51;
  default:return 0;
 }
}
