// Super-capital prizes are active gameplay abilities, not another point award.
// A timed, bounded run reward supplements the existing permanent black-box unlock.
export const SUPER_REWARDS=Object.freeze({
 vespa:Object.freeze({name:'FERRÃO TURBO',detail:'Canhões 22% mais rápidos',seconds:50,accent:'#ffb79a'}),
 manta:Object.freeze({name:'CAMPO RESTAURADOR',detail:'Escudo regenera durante o combate',seconds:50,accent:'#c9b5ff'}),
 forja:Object.freeze({name:'PULSO FORJADO',detail:'Pulso amplificado e recarga acelerada',seconds:50,accent:'#ffe09c'})
});
export function restoreSuperReward(saved){
 if(!saved||typeof saved!=='object'||Array.isArray(saved)||!Object.hasOwn(SUPER_REWARDS,saved.id)||
 !Number.isFinite(saved.remaining)||saved.remaining<=0||saved.remaining>SUPER_REWARDS[saved.id].seconds)return null;
 return {id:saved.id,remaining:saved.remaining};
}
export function snapshotSuperReward(game){return restoreSuperReward(game?.superReward);}
export function grantSuperReward(game,id){
 if(!game||game.mode!=='campaign'||!game.extendedCampaign||!Object.hasOwn(SUPER_REWARDS,id))return false;
 // One prize per defeated physical carrier. Killing the same hull twice cannot re-arm it.
 game.superReward={id,remaining:SUPER_REWARDS[id].seconds};
 const reward=SUPER_REWARDS[id];
 game.emit('superReward',{id,name:reward.name,detail:reward.detail,seconds:reward.seconds,accent:reward.accent});
 return true;
}
export function updateSuperReward(game,dt){
 const reward=game?.superReward;
 if(!reward||!Number.isFinite(dt)||dt<=0)return;
 const duration=Math.min(reward.remaining,dt);
 if(reward.id==='manta'&&game.player?.shield<game.player?.maxShield){
  game.player.shield=Math.min(game.player.maxShield,game.player.shield+duration*5.4);
 }else if(reward.id==='forja')game.player.pulseCd=Math.max(0,game.player.pulseCd-duration*.28);
 reward.remaining=Math.max(0,reward.remaining-dt);
 if(reward.remaining<1e-7){game.superReward=null;game.emit('superRewardExpired',{id:reward.id});}
}
