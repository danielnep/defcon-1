// Mission upgrades have public, fixed requirements. Damage never changes secretly.
export const MILESTONES = [
  {flightTime:30,xp:18,key:'weapon',level:2,name:'Canhões III',copy:'Três canhões frontais. Mais dano a cada passagem.'},
  {flightTime:105,xp:42,key:'assault',level:1,name:'Escolta Vórtex',copy:'Combate por perto, desvia e protege você. Retorna quando você se afasta.'},
  {flightTime:165,xp:68,key:'interceptor',level:1,name:'Módulo Prisma',copy:'Módulo acoplado. Intercepta até dois projéteis a cada 0,73 segundo.'},
  {flightTime:210,xp:100,key:'pulse',level:2,name:'Pulso II',copy:'Mais alcance e dano. Desarma bombas e desacelera inimigos.'},
  {flightTime:270,xp:138,key:'guardian',level:1,name:'Escudo Égide',copy:'Escudo acoplado. Uma carga bloqueia um acerto e recarrega em 12 segundos.'},
  {flightTime:330,xp:180,key:'weapon',level:3,name:'Canhões IV',copy:'Quatro canhões e maior cadência. A mira continua frontal.'},
  {flightTime:410,xp:230,key:'assault',level:2,name:'Vórtex II',copy:'Dois disparos por ataque e recarga mais rápida.'},
  {flightTime:490,xp:286,key:'interceptor',level:2,name:'Prisma II',copy:'Intercepta até três projéteis por varredura. Recarga de 0,61 segundo.'},
  {flightTime:570,xp:350,key:'guardian',level:2,name:'Égide II',copy:'Duas cargas de proteção. Cada carga retorna em 10 segundos.'},
  {flightTime:650,xp:420,key:'pulse',level:3,name:'Pulso III',copy:'Onda ampliada. Mais potência e controle do cerco.'},
  {flightTime:750,xp:500,key:'assault',level:3,name:'Vórtex III',copy:'Três disparos por ataque. Dano e alcance no máximo.'},
  {flightTime:850,xp:590,key:'interceptor',level:3,name:'Prisma III',copy:'Intercepta até quatro projéteis por varredura. Recarga de 0,49 segundo.'},
  {flightTime:960,xp:690,key:'guardian',level:3,name:'Égide III',copy:'Três cargas de proteção. Recarga de 8 segundos.'},
  {flightTime:1080,xp:800,key:'pulse',level:4,name:'Pulso IV',copy:'Alcance de 380 e potência de 235. Recarga ainda menor.'},
];
// Preserve earned powers in checkpoints from edition 4 when pacing changes.
// New missions and new snapshots always use the current public requirements.
export function migrateLegacySnapshot(snapshot){
 if(!snapshot||snapshot.version>=5)return snapshot;
 const oldTimes=[25,55,85,115,150,185,225,270,315,360,405,450,495,540];let earned=-1;
 const xp=Math.max(0,Number(snapshot.xp)||0),flight=Math.max(0,Number(snapshot.flightTime)||0);
 for(let i=0;i<MILESTONES.length;i++)if(xp>=MILESTONES[i].xp&&flight>=oldTimes[i])earned=i;else break;
 return {xp,flightTime:earned<0?flight:Math.max(flight,MILESTONES[earned].flightTime+flight-oldTimes[earned]),version:5};
}
export class Progression {
  constructor(snapshot=null){this.xp=0;this.flightTime=0;this.nextEligible=0;this.index=0;this.levels={weapon:1,pulse:1,assault:0,interceptor:0,guardian:0};if(snapshot)this.restore(snapshot);}
  get next(){return MILESTONES[this.index]||null;}
  get previousXP(){return MILESTONES[this.index-1]?.xp||0;}
  get fraction(){return this.next?Math.max(0,Math.min(1,(this.xp-this.previousXP)/(this.next.xp-this.previousXP),this.flightTime/Math.max(this.next.flightTime,this.nextEligible))):1;}
  earn(amount,game){this.xp+=Math.max(0,Number(amount)||0);this.check(game);}
  tick(dt,game){this.flightTime+=dt;this.check(game);}
  check(game){if(this.next&&this.xp>=this.next.xp&&this.flightTime+1e-8>=Math.max(this.nextEligible,this.next.flightTime)){this.nextEligible=this.flightTime+30;const m=this.next;this.levels[m.key]=m.level;this.index++;game.syncEscorts();const weaponName=m.key==='weapon'?`Armamento nível ${m.level}`:m.name;const weaponCopy=m.key==='weapon'?game.ship?.weapon==='rail'?'Mais lanças de íons. Perfura alvos alinhados.':game.ship?.weapon==='fan'?'Leque ampliado e maior cadência. Cobre mais trajetórias.':m.copy:m.copy;game.emit('evolution',{...m,name:weaponName,copy:weaponCopy});}}
  restore(snapshot){this.xp=Math.max(0,Math.min(1000000,Number(snapshot?.xp)||0));this.flightTime=Math.max(0,Math.min(1000000,Number(snapshot?.flightTime)||0));this.index=0;this.levels={weapon:1,pulse:1,assault:0,interceptor:0,guardian:0};this.nextEligible=Math.max(0,Number(snapshot.nextEligible)||0);while(this.next&&(snapshot.version>=6?this.index<snapshot.index:this.xp>=this.next.xp&&this.flightTime+1e-8>=this.next.flightTime)){this.levels[this.next.key]=this.next.level;this.index++;}}
  snapshot(){return {xp:this.xp,flightTime:this.flightTime,index:this.index,nextEligible:this.nextEligible,version:6};}
}
