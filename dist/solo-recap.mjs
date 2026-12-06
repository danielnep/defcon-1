const SOURCES = {bullet:'Disparo inimigo',missile:'Projétil guiado',grenade:'Explosão próxima',laser:'Feixe inimigo',contact:'Colisão',collision:'Colisão',impact:'Colisão'};
export class FlightRecap{
 constructor(){this.samples=[];this.next=0;this.cause=null;}
 record(time,p,force=false){
  if(time<this.next&&!force)return;
  this.next=time+.08;
  this.samples.push({time,x:p.x,y:p.y,shield:p.shield,hp:p.hp});
  while(this.samples.length>54||this.samples[0].time<time-4)this.samples.shift();
 }
 end(time,p,source){this.cause=Object.hasOwn(SOURCES,source)?SOURCES[source]:'Dano de combate';this.record(time,p,true);}
 view(){
  if(!this.cause)return null;
  const trace=this.samples;
  const start=trace[0],end=trace.at(-1);
  const dx=Math.max(30,...trace.map(s=>Math.abs(s.x-end.x))),dy=Math.max(30,...trace.map(s=>Math.abs(s.y-end.y)));
  const points=trace.map(s=>`${(150+(s.x-end.x)*136/dx).toFixed(1)},${(44+(s.y-end.y)*36/dy).toFixed(1)}`);
  const lastShield=trace.find(s=>s.shield<=0);
  const tip=lastShield?'Seu escudo acabou antes do fim. Quebre a linha de ataque e procure uma célula azul.':'Mude o rumo com antecedência, em vez de virar só no último instante.';
  return {cause:this.cause,points:points.join(' '),seconds:Math.max(0,end.time-start.time),tip};
 }
}
