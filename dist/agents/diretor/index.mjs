import {clamp,copy} from '../shared/index.mjs';
// Coordinates the existing CombatDirector, RewardController and public XP milestones.
// Stat changes only apply at spawn: an enemy on screen never gains hidden health.
export class Diretor{
  constructor(){this.analysis=null;this.updates=0;this.lastMerit=0;this.lastHardRockAt=-Infinity;this.policy={formation:'wedge',flank:0,spawnScale:1,healthScale:1,damageScale:1,carrierEvery:5};}
  receive(message){if(message.type==='analysis')this.analysis=message.value;}
  update(game,tactic){const a=this.analysis||{},lv=game.progression.levels,power=(lv.weapon-1)*.08+lv.assault*.055+(lv.pulse-1)*.04;const growth=Math.min(.28,game.time/1200);const skill=a.confidence>.5?Math.max(0,(a.skill||0)-.5)*.12:0;const relief=game.director.phase==='recovery'||a.projectileDifficulty>.6;this.policy={formation:tactic.formation,flank:tactic.flank,spawnScale:clamp(relief?1.3:1-power*.4-skill,.8,1.4),healthScale:clamp(1+power+growth,1,1.65),damageScale:clamp(1+growth+power*.35,1,1.5),carrierEvery:5};const merit=Math.floor(game.nearMisses/10);if(merit>this.lastMerit){this.lastMerit=merit;game.progression.earn(3,game);game.emit('merit',{name:'Precisão de esquiva',copy:'+3 XP por dez esquivas próximas.'});}this.updates++;return this.snapshot();}
  // Environmental pacing shares combat context. Never change an existing rock's HP,
  // manipulate rewards, or introduce a new heavy obstacle during an emergency.
  asteroidPlan(game,rng,available){
   const p=game.player,t=game.time,flight=game.mode==='flight';
   const near=game.enemies.filter(e=>!e.dead&&Math.hypot(e.x-p.x,e.y-p.y)<600).length;
   const vulnerable=p.hp/p.maxHp<.65||p.shield/Math.max(1,p.maxShield)<.45;
   const pressured=vulnerable||(!flight&&(near>=4||game.boss||game.director.phase==='recovery'||game.director.phase==='overload'||game.director.intensity>.65||this.analysis?.projectileDifficulty>.6));
   const count=Math.min(available,pressured?2+Math.floor(rng()*2):3+Math.floor(rng()*3));
   const existingHard=game.asteroids.some(r=>r.r>=30&&r.hp>0);
   const allowHard=count>0&&!pressured&&!existingHard&&t>=24&&t-this.lastHardRockAt>=36;
   const hardIndex=allowHard&&rng()<.30?Math.floor(rng()*count):-1;
   if(hardIndex>=0)this.lastHardRockAt=t;
   return {count,hardIndex,delay:pressured?16+rng()*8:11+rng()*7};
  }
  snapshot(){return copy(this.policy);}
}
