export class Encounters {
 constructor(){this.size=1;this.rank=0;this.samples=[];this.active=null;this.ready=0;this.round=0;}
 update(g,stage){
  let live=g.enemies.filter(e=>!e.dead);
  if(this.active){
   const encounter=this.active;
   if(encounter.support && g.time>=encounter.arrival){
    const leader=live.find(e=>e.id===encounter.leader);
    if(leader && !g.boss){
     const direction=Math.atan2(leader.y-g.player.y,leader.x-g.player.x);
     const count=Math.min(encounter.support,5-live.length);
     for(let i=0;i<count;i++){
      const point=g.hostileEntry(direction+(i-(count-1)/2)*.42,.5);
      const ally=g.spawnEnemy('hunter',point.x,point.y);
      ally.leaderId=leader.id;
      ally.formationSide=i===2?0:(i===0?-52:52);
      ally.formationDepth=i===2?100:54;
     }
     encounter.size+=Math.max(0,count);
     if(count>0){g.emit('enemyReinforcements',{count});live=g.enemies.filter(e=>!e.dead);}
    }
    encounter.support=0;
   }
   if(live.length){
    const p=g.player;
    const visible=live.some(e=>Math.abs(e.x-p.x)<g.view.w*.45 && Math.abs(e.y-p.y)<g.view.h*.40);
    if(visible)encounter.lastContact=g.time;
    else if(g.time-(encounter.lastContact??encounter.time)>5){
     // Recover genuinely lost members offscreen on their own side, never pop into the pilot's nose.
     for(const enemy of live){
      const dx=enemy.x-p.x,dy=enemy.y-p.y;if(Math.hypot(dx,dy)<Math.min(1550,Math.max(g.view.w,g.view.h)*.95+190))continue;
      const point=g.hostileEntry(Math.atan2(dy,dx),.5);
      enemy.x=point.x;enemy.y=point.y;enemy.warning=.62;enemy.entryDuration=.62;enemy.trail=[];enemy.vx=0;enemy.vy=0;
     }
     encounter.lastContact=g.time;
    }
    if(g.time>=encounter.nextWing && live.length<5 && encounter.size<8 && !g.boss){
     const count=Math.min(2,5-live.length,8-encounter.size);
     g.spawnFormation(stage,count,count);encounter.size+=count;encounter.nextWing=g.time+9;
     g.emit('enemyReinforcements',{count});
    }
    return;
   }
   const a=this.active,seconds=g.time-a.time,shield=g.player.shield/g.player.maxShield;
   const clean=g.kills-a.kills>=a.size&&seconds<20&&shield>.65&&(g.nearMisses>a.dodges||a.hits/Math.max(1,a.shots)>=.24);
   this.samples.push(clean);this.active=null;
   // First clear in Endless: reward control with a clearly signaled second attacker.
   const quickOpening=g.mode==='endless'&&stage===0&&g.kills===1&&a.kills===0&&seconds<13&&shield>=.72;
   this.ready=g.time+(quickOpening?.68:clean?1:1.45);
   if(quickOpening)this.size=Math.max(this.size,2);
   if(this.samples.length===3){
    if(this.samples.every(Boolean)){if(this.round%2===0)this.rank++;else this.size=Math.min(5,this.size+1);this.round++;}
    else if(shield<.45)this.size=Math.max(1,this.size-1);
    this.samples=[];
   }
   return;
  }
  if(g.boss||live.length||g.time<this.ready)return;
  this.active={time:g.time,kills:g.kills,dodges:g.nearMisses,shots:0,hits:0,size:this.size,nextWing:g.time+9};
  g.spawnFormation(stage,this.size,this.size);
  const leader=g.enemies.find(e=>!e.dead);
  if(leader && g.kills>=3){
   this.active.leader=leader.id;
   this.active.support=g.kills>=16?3:g.kills>=8?2:1;
   this.active.arrival=g.time+4.5;
   g.emit('reinforcementCall',{x:leader.x,y:leader.y});
  }
  for(const e of g.enemies.filter(e=>!e.dead)){
   e.speed*=1+.08*Math.min(5,this.rank);
   if(!g.reform&&!this.round&&stage===0){e.duelist=true;e.weapon='bolt';e.movement='pursuit';}
  }
 }
}
export const powers=[
 ['isca','Isca','Desvie os perseguidores com uma cópia da nave.'],
 ['lateral','Salto lateral','Atravesse a linha de tiro de lado.'],
 ['campo','Captura','Traga os recursos próximos para a nave.'],
 ['escudo','Escudo frontal','Intercepte os disparos à sua frente.'],
 ['repulsao','Repulsão','Afaste as naves que estão fechando o cerco.'],
 ['ricochete','Ricochete','Rebata seus tiros nos asteroides.'],
 ['cadeia','Arco','Conecte inimigos próximos a cada acerto.']
];
export function powerCount(g){return Math.min(powers.length,g.unlockedPowers);}
export function activatePower(g){
 if(g.state!=='playing'||!powerCount(g)||g.time<g.powerReady)return false;
 const p=g.player,key=powers[g.powerSlot%powerCount(g)][0];
 g.powerReady=g.time+8;g.powerMode=key;g.powerEnd=g.time+3.5;
 if(key==='isca')g.decoy={x:p.x+Math.cos(p.angle)*80,y:p.y+Math.sin(p.angle)*80,vx:p.vx*.7,vy:p.vy*.7};
 if(key==='lateral'){const s=g.steering<0?-1:1;p.vx-=Math.sin(p.angle)*s*520;p.vy+=Math.cos(p.angle)*s*520;p.invul=Math.max(.35,p.invul);}
 if(key==='repulsao')for(const e of g.enemies){const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy);if(d>0&&d<330){e.vx+=dx/d*440;e.vy+=dy/d*440;}}
 g.rings.push({x:p.x,y:p.y,r:0,max:key==='repulsao'?330:55,life:.35,total:.35,color:'#1F98FF'});return true;
}
