export function checkShield(game){
 const p=game.player,ratio=p.shield/p.maxShield;
 if(ratio>.4){p.shieldWarning=0;return;}
 if(p.shield<=0&&p.shieldWarning!==2){p.shieldWarning=2;game.emit('shieldEmpty');game.rewards.shieldSupply(game,true);}
 else if(p.shield>0&&ratio<=.28&&!p.shieldWarning){p.shieldWarning=1;game.emit('shieldLow',{value:Math.ceil(p.shield)});game.rewards.shieldSupply(game);}
}
export function absorbShield(game,damage,source){
 const p=game.player;if(p.shield<=0)return damage;
 const absorbed=Math.min(p.shield,damage);p.shield-=absorbed;p.shieldFlash=.32;p.shieldQuiet=0;p.invul=Math.max(p.invul,.18);
 game.emit('shieldHit',{damage:absorbed,source});game.director.noteHurt();checkShield(game);return Math.max(0,damage-absorbed);
}
export function restoreShield(game,amount){
 const p=game.player,before=p.shield;p.shield=Math.min(p.maxShield,p.shield+amount);p.shieldFlash=.55;p.shieldHitAngle=null;checkShield(game);return p.shield-before;
}
export function updateShield(game,dt){
 const p=game.player;p.shieldQuiet+=dt;
 // A damaged field can stabilize. A shattered field requires a physical cell.
 if(p.shield>0&&p.shieldQuiet>4.5)p.shield=Math.min(p.maxShield,p.shield+7*dt);
 checkShield(game);
}
