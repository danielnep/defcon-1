const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export const PHASE_LABELS={assault:'CONTATO INTENSO',siege:'CERCO',recovery:'JANELA DE RECUPERAÇÃO',overload:'DESCARGA CAPACITIVA'};

// A bounded, local controller. Difficulty still determines damage and speed;
// the director changes formations and pacing in response to actual danger.
export class CombatDirector{
  constructor(){this.phase='assault';this.phaseTime=0;this.duration=9;this.pressure=0;this.recentDamage=0;this.momentum=0;this.reliefCooldown=0;this.waves=0;this.intensity=0;}
  get label(){return PHASE_LABELS[this.phase];}
  get spawnScale(){return (2.3-1.3*this.intensity)*{assault:.82,siege:.61,recovery:1.65,overload:.68}[this.phase];}
  get fireScale(){return {assault:.94,siege:.82,recovery:1.3,overload:1.05}[this.phase];}
  get formationSize(){if(this.intensity<.35)return 1;return this.phase==='recovery'?1:this.phase==='siege'?3:2;}
  cap(stage,time){const full=(this.phase==='recovery'?9:12)+stage*2+Math.min(4,Math.floor(time/80));
    return 1+Math.floor((full-1)*this.intensity);}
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
    const sensed=clamp((1-p.hp/p.maxHp)*.22+(1-p.shield/p.maxShield)*.2+Math.min(.36,shots*.085)+Math.min(.22,foes*.07)+bombs+this.recentDamage*.23,0,1);
    this.pressure+=(sensed-this.pressure)*(1-Math.exp(-dt*3));
    const opening=clamp((game.time-6)/26,0,1);
    const target=opening*clamp(.32+.9*this.momentum-.72*this.pressure,0,1);
    const response=target<this.intensity?2:5;
    this.intensity+=(target-this.intensity)*(1-Math.exp(-dt/response));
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
  constructor(){this.repairMisses=0;this.lastRepairAt=-20;this.nextSupplyAt=0;this.criticalTime=0;this.nextSalvageAt=4;this.nextShieldAt=0;}
  pending(game,type){return game.pickups.some(p=>p.type===type&&p.life>3&&distance(game.player,p)<420);}
  drop(game,x,y,type,value){const loot={x,y,type,value,life:type==='core'?35:26,r:type==='capacitor'?8:10};game.pickups.push(loot);return loot;}
  pack(game,x,y){
    this.drop(game,x-20,y,'repair',40);this.drop(game,x+20,y,'guard',game.player.maxShield*.7);this.drop(game,x,y+24,'energy',1);this.lastRepairAt=game.time;this.repairMisses=0;this.nextSupplyAt=game.time+20;
    game.emit('supply',{x,y});
  }
  onKill(game,e){
    this.drop(game,e.x,e.y,'core',e.tier===3?5:e.tier===2?3:1);
    if(game.player.shield<game.player.maxShield*.8&&game.random()<.24)this.drop(game,e.x-25,e.y,'guard',game.player.maxShield*.55);
    if(e.carrier){this.drop(game,e.x,e.y-14,'capacitor',25);game.emit('powerDrop',{x:e.x,y:e.y,value:25});}
    const ratio=game.player.hp/game.player.maxHp,danger=game.director.pressure,roll=game.random();
    if(ratio<.9&&!this.pending(game,'repair')){
      this.repairMisses++;
      if(this.repairMisses>=8||roll<.12+(1-ratio)*.2+danger*.08){this.drop(game,e.x+22,e.y,'repair',30);this.repairMisses=0;this.lastRepairAt=game.time;}
      else if(roll<.3)this.drop(game,e.x-22,e.y,'energy',1);
    }else{if(ratio>=.9)this.repairMisses=0;if(roll<.13)this.drop(game,e.x-22,e.y,'energy',1);}
  }
  shieldSupply(game,urgent=false){
    const p=game.player;if(game.time<this.nextShieldAt||this.pending(game,'guard'))return;
    const a=p.angle+(game.random()<.5?-1:1)*(.85+game.random()*.35),d=urgent?330:420;
    const loot=this.drop(game,p.x+Math.cos(a)*d,p.y+Math.sin(a)*d,'guard',p.maxShield*.8);loot.beacon=true;
    this.nextShieldAt=game.time+8;game.emit('shieldSupply',{x:loot.x,y:loot.y});
  }
  salvage(game){
    const entry=game.entryPoint(game.player.angle+(game.random()-.5)*.4,140),p=game.player;
    this.drop(game,entry.x,entry.y,'core',2+Math.floor(game.random()*3));
    if(p.shield<p.maxShield*.85)this.shieldSupply(game);
    else if(!this.pending(game,'guard')&&game.time%24<12)this.drop(game,entry.x+35,entry.y,'guard',p.maxShield*.65);
    game.emit('salvage',{x:entry.x,y:entry.y});this.nextSalvageAt=game.time+8+game.random()*4;
  }
  emergency(game){const p=game.player;this.pack(game,p.x+Math.cos(p.angle)*95,p.y+Math.sin(p.angle)*95);}
  update(dt,game){
    const p=game.player,critical=p.hp/p.maxHp<.35;
    if(game.time>=this.nextSalvageAt)this.salvage(game);if(p.shield<p.maxShield*.4)this.shieldSupply(game,p.shield<=0);
    this.criticalTime=critical?this.criticalTime+dt:0;
    if(game.time<this.nextSupplyAt||this.pending(game,'repair'))return;
    const window=game.director.phase==='recovery'&&p.hp/p.maxHp<.6&&game.time-this.lastRepairAt>9;
    if(window||this.criticalTime>=9){this.pack(game,p.x+Math.cos(p.angle)*115,p.y+Math.sin(p.angle)*115);this.criticalTime=0;}
  }
}
