const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export const PHASE_LABELS={assault:'CONTATO INTENSO',siege:'CERCO',recovery:'JANELA DE RECUPERAÇÃO',overload:'SOBRECARGA'};

// A bounded, local controller. Difficulty still determines damage and speed;
// the director changes formations and pacing in response to actual danger.
export class CombatDirector{
  constructor(){this.phase='assault';this.phaseTime=0;this.duration=9;this.pressure=0;this.recentDamage=0;this.momentum=0;this.reliefCooldown=0;this.waves=0;}
  get label(){return PHASE_LABELS[this.phase];}
  get spawnScale(){return {assault:.82,siege:.61,recovery:1.65,overload:.68}[this.phase];}
  get fireScale(){return {assault:.94,siege:.82,recovery:1.3,overload:1.05}[this.phase];}
  get formationSize(){return this.phase==='recovery'?1:this.phase==='siege'?3:2;}
  cap(stage,time){return (this.phase==='recovery'?9:12)+stage*2+Math.min(4,Math.floor(time/80));}
  setPhase(phase,duration,game){const changed=phase!==this.phase;this.phase=phase;this.phaseTime=0;this.duration=duration;if(changed)game?.emit('combatPhase',{phase,label:this.label});}
  noteHurt(){this.recentDamage=1;}
  noteKill(){this.momentum=clamp(this.momentum+.13,0,1);}
  recover(game,duration=3.4){this.reliefCooldown=14;this.setPhase('recovery',duration,game);}
  reset(game){this.recentDamage=0;this.pressure*=.35;this.reliefCooldown=4;this.setPhase('assault',8.5,game);}
  update(dt,game){
    const p=game.player;let shots=0,foes=0,bombs=0;
    for(const s of game.hostile){const d=distance(p,s);if(d<250)shots+=1-d/250;}
    for(const e of game.enemies){if(!e.dead&&e.warning<=0){const d=distance(p,e);if(d<300)foes+=1-d/300;}}
    for(const b of game.bombs)if(distance(p,b)<b.r+90)bombs+=.15+.12*(1-b.fuse/b.total);
    const sensed=clamp((1-p.hp/p.maxHp)*.34+Math.min(.36,shots*.085)+Math.min(.22,foes*.07)+bombs+this.recentDamage*.23,0,1);
    this.pressure+=(sensed-this.pressure)*(1-Math.exp(-dt*3));
    this.recentDamage*=Math.exp(-dt*.65);this.momentum*=Math.exp(-dt*.09);this.reliefCooldown=Math.max(0,this.reliefCooldown-dt);this.phaseTime+=dt;
    if(p.overloadTime>0){if(this.phase!=='overload')this.setPhase('overload',6,game);return;}
    if(this.phase==='overload'){this.recover(game,2.8);return;}
    if(this.phase!=='recovery'&&this.reliefCooldown<=0&&this.phaseTime>2&&this.pressure>.72){this.recover(game,4.2);game.emit('supplyWindow');return;}
    if(this.phaseTime<this.duration)return;
    if(this.phase==='assault')this.setPhase('siege',7+this.momentum*2,game);
    else if(this.phase==='siege'){this.recover(game);game.emit('supplyWindow');}
    else this.setPhase('assault',9-this.momentum*2,game);
  }
}

export class RewardController{
  constructor(){this.repairMisses=0;this.overloadKills=0;this.overloadsDropped=0;this.nextOverloadAt=0;this.lastRepairAt=-20;this.nextSupplyAt=0;this.criticalTime=0;}
  pending(game,type){return game.pickups.some(p=>p.type===type&&p.life>3&&distance(game.player,p)<420);}
  drop(game,x,y,type,value){const loot={x,y,type,value,life:type==='core'?25:18,r:type==='overload'?13:10};game.pickups.push(loot);return loot;}
  overloadReady(game){return game.time>=this.nextOverloadAt&&game.player.overloadTime<=0&&!this.pending(game,'overload');}
  dropOverload(game,x,y){this.drop(game,x,y,'overload',6);this.overloadsDropped++;this.overloadKills=0;this.nextOverloadAt=game.time+24;game.emit('powerDrop',{x,y});}
  pack(game,x,y,{overload=false}={}){
    this.drop(game,x-20,y,'repair',40);this.drop(game,x+20,y,'guard',3);this.drop(game,x,y+24,'energy',1);this.lastRepairAt=game.time;this.repairMisses=0;this.nextSupplyAt=game.time+20;
    if(overload&&this.overloadReady(game))this.dropOverload(game,x,y-24);
    game.emit('supply',{x,y});
  }
  onKill(game,e){
    this.drop(game,e.x,e.y,'core',e.type==='tank'?3:1);
    this.overloadKills++;
    const ratio=game.player.hp/game.player.maxHp,danger=game.director.pressure,roll=game.random();
    const threshold=this.overloadsDropped===0?8:12;
    if(this.overloadReady(game)&&(this.overloadKills>=threshold||(this.overloadKills>=4&&roll<.09+danger*.13))){
      if(ratio<.45&&game.time>=this.nextSupplyAt)this.pack(game,e.x,e.y,{overload:true});
      else this.dropOverload(game,e.x,e.y-14);
    }
    if(ratio<.9&&!this.pending(game,'repair')){
      this.repairMisses++;
      if(this.repairMisses>=8||roll<.12+(1-ratio)*.2+danger*.08){this.drop(game,e.x+22,e.y,'repair',30);this.repairMisses=0;this.lastRepairAt=game.time;}
      else if(roll<.3)this.drop(game,e.x-22,e.y,'energy',1);
    }else{if(ratio>=.9)this.repairMisses=0;if(roll<.13)this.drop(game,e.x-22,e.y,'energy',1);}
  }
  emergency(game){const p=game.player;this.pack(game,p.x+Math.cos(p.angle)*95,p.y+Math.sin(p.angle)*95,{overload:true});}
  update(dt,game){
    const p=game.player,critical=p.hp/p.maxHp<.35;
    this.criticalTime=critical?this.criticalTime+dt:0;
    if(game.time<this.nextSupplyAt||this.pending(game,'repair'))return;
    const window=game.director.phase==='recovery'&&p.hp/p.maxHp<.6&&game.time-this.lastRepairAt>9;
    if(window||this.criticalTime>=9){this.pack(game,p.x+Math.cos(p.angle)*115,p.y+Math.sin(p.angle)*115,{overload:critical});this.criticalTime=0;}
  }
}
