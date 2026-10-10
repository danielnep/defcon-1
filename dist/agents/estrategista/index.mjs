import {clamp,copy} from '../shared/index.mjs';
export class Estrategista{
  constructor(profile){this.history=profile.analysis;this.lineages=profile.enemyEvolution;this.tactic={id:'approach',formation:'wedge',flank:0,preferredWeapon:'bolt',movement:'pursuit'};this.updates=0;this.analysis=null;}
  receive(message){if(message.type==='analysis')this.analysis=message.value;}
  update(game){const a=this.analysis?.confidence>=.4?this.analysis:this.history||this.analysis;let id='approach',formation='wedge',flank=0,preferredWeapon='bolt',movement='pursuit';if(a&&game.time>=15){if(a.projectileDifficulty>.5){id='spaced-training';formation='arc';preferredWeapon='bolt';movement='orbit';}else if(a.straightRatio>.7&&a.confidence>.35){id='crossing';formation='pincer';flank=.6;preferredWeapon='grenade';movement='flank';}else if(Math.abs(a.turnBias)>.2){id='opposite-flank';formation='arc';flank=-Math.sign(a.turnBias)*.65;preferredWeapon=a.missileDifficulty?'bolt':'missile';movement='flank';}else if(a.skill>.55){id='staggered-volley';formation='arc';preferredWeapon='fan';movement='sine';}}this.tactic={id,formation,flank:clamp(flank,-1.1,1.1),preferredWeapon,movement};this.updates++;return this.snapshot();}
  snapshot(){return copy(this.tactic);}
}
