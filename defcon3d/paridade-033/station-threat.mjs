import {dockTarget,wingTarget} from './orbital-defense.mjs';
// Instrumentation reads the exact turret priority and range, without choosing for the AI.
export function stationThreat(game){
 const dock=game?.orbitalDock;
 if(game?.mode!=='campaign'||!dock||dock.hp<=0||game.state!=='playing')return null;
 let target=null,best=440;
 for(const e of game.enemies||[]){
  if(e.dead||e.hp<=0||e.warning>0||e.earthDive||e.earthTransit||wingTarget(game,e)||dockTarget(game,e)!==dock)continue;
  const gap=Math.hypot(e.x-dock.x,e.y-dock.y);
  if(gap<=77||gap>=best)continue;
  best=gap;target=e;
 }
 return target;
}
export const wingSplitLabel=(attack=50)=>'D '+(100-attack)+' / A '+attack;
