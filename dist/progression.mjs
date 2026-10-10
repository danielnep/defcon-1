// Mission upgrades have public, fixed requirements. Damage never changes secretly.
export const MILESTONES = [
  {flightTime:25,xp:18,key:'weapon',level:2,name:'Canhões III',copy:'Três canhões frontais. Mais dano a cada passagem.'},
  {flightTime:55,xp:42,key:'assault',level:1,name:'Escolta Vórtex',copy:'Ataca automaticamente o inimigo mais próximo.'},
  {flightTime:85,xp:68,key:'interceptor',level:1,name:'Escolta Prisma',copy:'Intercepta um projétil próximo a cada 2,4 segundos.'},
  {flightTime:115,xp:100,key:'pulse',level:2,name:'Pulso II',copy:'Mais alcance e dano. Desarma bombas e desacelera inimigos.'},
  {flightTime:150,xp:138,key:'guardian',level:1,name:'Escolta Égide',copy:'Bloqueia um acerto. Recarrega a proteção em 12 segundos.'},
  {flightTime:185,xp:180,key:'weapon',level:3,name:'Canhões IV',copy:'Quatro canhões e maior cadência. A mira continua frontal.'},
  {flightTime:225,xp:230,key:'assault',level:2,name:'Vórtex II',copy:'Dois disparos por ataque e recarga mais rápida.'},
  {flightTime:270,xp:286,key:'interceptor',level:2,name:'Prisma II',copy:'Intercepta até dois projéteis, com maior alcance.'},
  {flightTime:315,xp:350,key:'guardian',level:2,name:'Égide II',copy:'Duas cargas de proteção. Cada carga retorna em 10 segundos.'},
  {flightTime:360,xp:420,key:'pulse',level:3,name:'Pulso III',copy:'Onda ampliada. Mais potência e controle do cerco.'},
  {flightTime:405,xp:500,key:'assault',level:3,name:'Vórtex III',copy:'Três disparos por ataque. Dano e alcance no máximo.'},
  {flightTime:450,xp:590,key:'interceptor',level:3,name:'Prisma III',copy:'Remove até três projéteis por varredura.'},
  {flightTime:495,xp:690,key:'guardian',level:3,name:'Égide III',copy:'Três cargas de proteção. Recarga de 8 segundos.'},
  {flightTime:540,xp:800,key:'pulse',level:4,name:'Pulso IV',copy:'Alcance de 380 e potência de 235. Recarga ainda menor.'},
];
export class Progression {
  constructor(snapshot=null){this.xp=0;this.flightTime=0;this.index=0;this.levels={weapon:1,pulse:1,assault:0,interceptor:0,guardian:0};if(snapshot)this.restore(snapshot);}
  get next(){return MILESTONES[this.index]||null;}
  get previousXP(){return MILESTONES[this.index-1]?.xp||0;}
  get fraction(){return this.next?Math.max(0,Math.min(1,(this.xp-this.previousXP)/(this.next.xp-this.previousXP),this.flightTime/this.next.flightTime)):1;}
  earn(amount,game){this.xp+=Math.max(0,Number(amount)||0);this.check(game);}
  tick(dt,game){this.flightTime+=dt;this.check(game);}
  check(game){while(this.next&&this.xp>=this.next.xp&&this.flightTime+1e-8>=this.next.flightTime){const m=this.next;this.levels[m.key]=m.level;this.index++;game.syncEscorts();game.emit('evolution',{...m});}}
  restore(snapshot){this.xp=Math.max(0,Math.min(1000000,Number(snapshot?.xp)||0));this.flightTime=Math.max(0,Math.min(1000000,Number(snapshot?.flightTime)||0));this.index=0;this.levels={weapon:1,pulse:1,assault:0,interceptor:0,guardian:0};while(this.next&&this.xp>=this.next.xp&&this.flightTime+1e-8>=this.next.flightTime){this.levels[this.next.key]=this.next.level;this.index++;}}
  snapshot(){return {xp:this.xp,flightTime:this.flightTime};}
}
