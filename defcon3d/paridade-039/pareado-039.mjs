import {pathToFileURL} from 'node:url';
const rt=dir=>pathToFileURL(dir+'/engine.mjs');
const {Game:Base}=await import(rt(process.env.BASELINE));
const {Game:Candidate}=await import(rt(process.env.CANDIDATE));
const {orderOrbitalWing}=await import(pathToFileURL(process.env.BASELINE+'/orbital-defense.mjs'));
// Paired in-engine exercise. Timing and pilot policy are synthetic, not browser or human QA.
const rng=seed=>{let a=seed;return()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296;}};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function run(seed,alternative){
 const Constructor=alternative?Candidate:Base;const g=new Constructor({mode:'campaign',reform:true,manualFlight:true,random:rng(seed),runId:'paired-'+seed}); g.startFlight();orderOrbitalWing(g,'split',30);
 let added=0,last=0,repairAt=-1;
 for(let j=0;j<60*330&&g.state==='playing';j++){
  if(g.flightAwaiting==='impact')g.startFlight();
  const p=g.player,d=g.orbitalDock,targets=g.enemies.filter(e=>!e.dead&&e.hp>0&&e.warning<=0);
  targets.sort((a,b)=>(a.dockRaider?0:150)+(a.earthDive?-200:0)+Math.hypot(a.x-d.x,a.y-d.y)-((b.dockRaider?0:150)+(b.earthDive?-200:0)+Math.hypot(b.x-d.x,b.y-d.y)));
  const range=Math.hypot(p.x-d.x,p.y-d.y),aim=!g.boss&&range>420?d:g.boss??targets[0];
  g.setBrake(aim?Math.hypot(p.x-aim.x,p.y-aim.y)<135:range<150);
  if(aim){
   const angle=Math.atan2(aim.y-p.y,aim.x-p.x),err=Math.atan2(Math.sin(angle-p.angle),Math.cos(angle-p.angle));
   g.setSteer(clamp(err*.9,-1,1));
   if(Math.hypot(aim.x-p.x,aim.y-p.y)<160&&g.time-last>2.4){g.pulse();last=g.time;}
  }else g.setSteer(0);
  g.update(1/60);
  if(g.orbitalDock.interwaveRepair&&g.orbitalDock.interwaveRepair.at!==repairAt){repairAt=g.orbitalDock.interwaveRepair.at;added+=g.orbitalDock.interwaveRepair.amount;}
  if(j%45===0)g.drain();
 }
 return {seed,alternative,wave:g.escalation.wave+1,mother:!!g.boss,reason:g.missionFailure??g.state,kills:g.kills,t:+g.time.toFixed(2),base:+g.orbitalDock.hp.toFixed(2),repairCredit:+added.toFixed(2),field:g.orbitalDock.field??0};
}
for(const seed of [47,208,3012,7711])for(const alt of [false,true])console.log(JSON.stringify(run(seed,alt)));
