// Preview-only campaign change. Other modes and the legacy field/drone logic remain untouched.
export const INTERWAVE_REPAIR_LIMIT=7;
export function repairBetweenWaves(game){
 const d=game.orbitalDock,s=game.escalation;
 if(game.mode!=='campaign'||game.state!=='playing'||!d||d.hp<=0||!s||s.mother||s.pendingOrder||
    !Number.isInteger(s.wave)||(d.interwaveSpent??-1)>=s.wave||!Number.isFinite(s.nextAt))return 0;
 const remaining=s.nextAt-game.time;
 if(remaining<=0||remaining>2.15||d.hit>0||game.enemies.some(e=>!e.dead&&e.hp>0))return 0;
 d.interwaveSpent=s.wave;
 const amount=Math.min(INTERWAVE_REPAIR_LIMIT,Math.max(0,d.maxHp-d.hp));
 if(!amount)return 0;
 d.hp+=amount;
 d.interwaveRepair={wave:s.wave,at:game.time,until:game.time+Math.min(1.26,remaining),amount};
 game.emit('interwaveRepair',{wave:s.wave,amount,hp:d.hp,maxHp:d.maxHp,x:d.x,y:d.y});
 return amount;
}
const anchors=[[-31,-12,.32],[22,9,2.54],[-4,-25,1.07]];
export function interwaveBots(game){
 const d=game.orbitalDock,s=game.escalation,fx=d?.interwaveRepair;
 if(!fx||!s||s.mother||d.hp<=0||d.hit>0||s.wave!==fx.wave||game.time>=fx.until||game.enemies.some(e=>!e.dead&&e.hp>0))return null;
 const phase=(game.time-fx.at)*8;
 return anchors.map(([x,y,angle],i)=>({x,y,angle,phase:phase+i,working:true}));
}
