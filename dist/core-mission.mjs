const escapeDistance = 320;

export function createCoreMission(game) {
  if (game.mode === 'campaign' && game.stage === 4 && game.campaignObjectives) {
    return {phase: 'battle', origin: null};
  }
  return null;
}

export function beginEscape(game) {
  game.boss = null;
  game.coreMission.phase = 'escape';
  game.coreMission.origin = {x: game.player.x, y: game.player.y};
  game.player.pulseCd = 0;
  if(game.extendedCampaign){
    const a=game.player.angle+.9;
    for(const side of [-1,1]){
      const pt=game.entryPoint(a+side*.5,35);
      const e=game.spawnEnemy('hunter',pt.x,pt.y);e.fire=1.6;
    }
  }
}

function distanceRemaining(game) {
  const {x, y} = game.coreMission.origin;
  return Math.max(0, Math.ceil((game.extendedCampaign?795:escapeDistance) - Math.hypot(game.player.x - x, game.player.y - y)));
}

export function coreStatus(game) {
  if (game.coreMission.phase === 'battle') return 'Destrua Nêmesis para cortar o ataque à Terra.';
  const remaining = distanceRemaining(game);
  return remaining ? `Saia da interferência · ${remaining} m` : 'Sinal livre · use PULSO para avisar a Terra.';
}

export function transmit(game) {
  if (game.coreMission?.phase !== 'escape' || distanceRemaining(game)) return false;
  game.coreMission.phase = 'transmitting';
  return true;
}

export function finishTransmission(game) {
  if(game.extendedCampaign&&!game.finalMotherShipDestroyed)return false;
  if(game.coreMission?.phase!=='transmitting')return false;
  game.coreMission.phase = 'complete';
  game.cores += 60;
  game.state = 'victory';
  game.emit('victory');
  return true;
}
