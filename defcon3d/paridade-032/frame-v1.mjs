// Observational frame contract. No save, pilot name, client data, references to live entities, or engine writes.
const finite = x=>Number.isFinite(x)?x:0;
const txt=(x,max=85)=>typeof x==='string'?x.slice(0,max):'';
const entity=(e,i)=>({id:txt(String(e.id??e.rockId??e.slot??i),24),x:finite(e.x),y:finite(e.y),angle:finite(e.angle),r:Math.max(0,finite(e.r)),hp:finite(e.hp),warning:finite(e.warning),kind:txt(e.reformName??e.type??e.kind)});
const objects=(es,cap,predicate=()=>true)=>{
 const all=(es||[]).filter(predicate);
 return {total:all.length,items:all.slice(0,cap).map(entity)};
};
const live=e=>!e.dead;
export function frameFromGame(game,renderer,overlays={}){
 if(!game?.player||!renderer?.camera)throw Error('Sem simulação ou câmera ativa');
 const p=game.player,view=renderer.flightView||{};
 return {
  schema:'defcon.replay-frame.v1',t:finite(game.time),mode:txt(game.mode),viewport:[finite(renderer.w),finite(renderer.h)],
  camera:{x:finite(renderer.camera.x),y:finite(renderer.camera.y),zoom:finite(renderer.camera.zoom),yaw:finite(view.yaw)},
  pilot:{...entity(p,'pilot'),kind:txt(game.ship?.kind),bank:finite(view.bank),pitch:finite(view.pitch),shield:finite(p.shield),charge:finite(p.boostCharge)},
  earth:renderer.parallaxProof?.earth?{x:finite(renderer.parallaxProof.earth.x),y:finite(renderer.parallaxProof.earth.y),r:finite(renderer.parallaxProof.earth.r)}:null,
  base:game.orbitalDock?{...entity(game.orbitalDock,'base'),maxHp:finite(game.orbitalDock.maxHp)}:null,
  mother:game.boss?{...entity(game.boss,'mother'),bank:finite(game.boss.bank),guard:finite(game.boss.guard)}:null,
  gate:renderer.earthGateView?{...entity(renderer.earthGateView,'gate')}:null,
  enemies:objects(game.enemies,64,live),friends:objects(game.orbitalDock?.wings,8,live),rocks:objects(game.asteroids,100),
  shots:objects(game.bullets,100),hostile:objects(game.hostile,90),particles:objects(game.particles,160),
  wave:Math.max(1,(game.escalation?.wave??0)+1),kills:finite(game.kills),
  overlays:{alert:txt(overlays.alert,140),wave:txt(overlays.wave),radar:txt(overlays.radar),controls:txt(overlays.controls),hull:txt(overlays.hull),shield:txt(overlays.shield)}
 };
}
export function validateTrace(trace){
 if(!Array.isArray(trace)||trace.length<4||trace.length>130)throw Error('Tamanho de amostra inválido');
 const mode=trace[0].mode;let prev=-1;
 for(const f of trace){
  if(f.schema!=='defcon.replay-frame.v1'||f.mode!==mode||!(f.t>prev)||f.viewport.some(n=>n<200)||!f.base||!f.pilot)throw Error('Quadro inválido ou fora de série');
  prev=f.t;
  for(const k of ['enemies','friends','rocks','shots','hostile','particles']){
   const v=f[k];
   if(!v||v.total<v.items.length||v.items.some(x=>!Number.isFinite(x.x)||!Number.isFinite(x.y)))throw Error('Contagem ou posição inválida: '+k);
  }
 }
 return {frames:trace.length,from:trace[0].t,to:trace.at(-1).t,totalDropped:trace.reduce((n,f)=>n+['enemies','friends','rocks','shots','hostile','particles'].reduce((s,k)=>s+f[k].total-f[k].items.length,0),0)};
}
