// Paired lab only: no new shield, allies, rate, difficulty, save or production changes.
// Isolate the value of restoring at most one hit between completely cleared waves.
export function tryInterwaveRepair(game,done,limit=7){
 const station=game.orbitalDock,s=game.escalation;
 if(!station||station.hp<=0||!s||s.mother||s.pendingOrder||!Number.isFinite(s.nextAt)||done.has(s.wave))return 0;
 if(game.enemies.some(e=>!e.dead&&e.hp>0))return 0;
 if(s.nextAt-game.time>2.15||s.nextAt<=game.time||station.hit>0)return 0;
 done.add(s.wave);const amount=Math.min(limit,Math.max(0,station.maxHp-station.hp));
 station.hp+=amount;return amount;
}
