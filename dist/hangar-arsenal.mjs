import {damageRock,isBrokenRock,rockKey,rockState} from './asteroid-impact.mjs';
import {rayRock} from './rock-laser.mjs';
export const ARSENAL=Object.freeze({
 cable:Object.freeze({name:'Lança com Cabos',price:24,description:'Engate um asteroide à frente. Acione de novo para lançá-lo contra uma formação.'}),
 laser:Object.freeze({name:'Laser Anti-Asteroide',price:18,description:'Seu laser mineral já vem equipado desde a saída. Não dispara em naves.'}),
});
export class CableLauncher{
 constructor(){this.active=null;this.ready=0;}
 press(g){
  if(g.state!=='playing'||g.arsenal!=='cable')return false;
  const p=g.player,ux=Math.cos(p.angle),uy=Math.sin(p.angle);
  if(this.active?.phase==='hold'){
   const a=this.active;a.phase='launch';a.vx=ux*560+p.vx*.30;a.vy=uy*560+p.vy*.30;a.until=g.time+1.25;
   g.emit('cable:launch',{x:a.x,y:a.y});return true;
  }
  if(this.active||g.time<this.ready)return false;
  const hit=rayRock({x:p.x+ux*14,y:p.y+uy*14},p.angle,265,g.asteroids,g);
  const r=hit.rock;if(!r||r.r>48)return false;
  this.active={phase:'hold',id:rockKey(r),rock:r,x:r.x,y:r.y,until:g.time+1.5};
  g.emit('cable:attach',{x:r.x,y:r.y});return true;
 }
 step(g,dt){
  const a=this.active;if(!a)return;
  const p=g.player;
  let r=g.asteroids.find(o=>rockKey(o)===a.id);
  if(isBrokenRock(g,a.rock)){this.active=null;this.ready=g.time+1;return;}
  if(!r){r=a.rock;g.asteroids.push(r);}
  if(a.phase==='hold'){
   const gap=(p.r||12)+r.r+32,blend=1-Math.exp(-dt*14);
   a.x+=(p.x+Math.cos(p.angle)*gap-a.x)*blend;
   a.y+=(p.y+Math.sin(p.angle)*gap-a.y)*blend;
  }else{
   a.x+=a.vx*dt;a.y+=a.vy*dt;
  }
  r.x=a.x;r.y=a.y;r.rockId=a.id;a.rock=r;
  if(a.phase==='launch'){
   const victim=g.enemies.find(e=>!e.dead&&e.warning<=0&&Math.hypot(e.x-r.x,e.y-r.y)<r.r+e.r);
   if(victim){
    g.damageEnemy(victim,95);
    damageRock(g,r,rockState(g,r).hp,{source:'cable',owner:'player',nx:Math.cos(p.angle),ny:Math.sin(p.angle)});
    g.asteroids=g.asteroids.filter(o=>o!==r);
    this.active=null;this.ready=g.time+2;return;
   }
  }
  if(g.time>=a.until){this.active=null;this.ready=g.time+1.5;}
 }
}
