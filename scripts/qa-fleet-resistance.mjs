import {pathToFileURL} from 'node:url';
const root=process.argv[2]||process.cwd();
const {Game}=await import(pathToFileURL(root+'/dist/engine.mjs'));
const {updateIntercept,stepInterceptCommand}=await import(pathToFileURL(root+'/dist/intercept-mission.mjs'));
const {updateDock}=await import(pathToFileURL(root+'/dist/orbital-defense.mjs'));
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const results=[];
for(const difficulty of ['cadet','pilot','ace'])for(const seed of [71,233,509])for(const wings of [0,2]){
 const g=new Game({stage:1,difficulty,orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:rng(seed)});
 g.time=g.stageTime=17;g.campaignScreen.ready=true;g.player.x=g.orbitalDock.x;g.player.y=g.orbitalDock.y-160;updateDock(g,0);updateDock(g,0);
 if(!wings)for(const w of g.orbitalDock.wings){w.hp=0;w.dead=true;}
 updateIntercept(g);const m=g.interceptMission;for(const e of g.enemies){e.dead=true;e.hp=0;}
 m.result='escaped';stepInterceptCommand(g,'escaped');
 const start=g.time,d=g.orbitalDock;let max=0,spawned=0,shots=0,allyShots=0,damage=0,wingDamage=0,playerDamage=0;
 let previousHp=g.player.hp,prevWing=d.wings.reduce((a,w)=>a+w.hp,0),prevBullets=new Set(),prevShield=g.player.shield,shieldDamage=0,hostileShots=0,prevHostile=new Set();
 for(let i=0;i<60*55&&g.state==='playing'&&g.stage===1;i++){
  const p=g.player,near=g.enemies.filter(e=>!e.dead&&e.warning<=0&&e.hp>0).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
  const target=near||d,dx=target.x-p.x,dy=target.y-p.y,n=Math.hypot(dx,dy)||1;
  const steering=near&&n<125?.65:0;g.setInput(dx/n-Math.sign(steering)*dy/n*steering,dy/n+dx/n*steering);
  g.update(1/60);
  max=Math.max(max,g.enemies.filter(e=>!e.dead).length);
  for(const shot of g.bullets)if(shot.escort&&!prevBullets.has(shot))allyShots++;
  prevBullets=new Set(g.bullets);
  for(const shot of g.hostile)if(!prevHostile.has(shot))hostileShots++;prevHostile=new Set(g.hostile);
  if(g.player.shield<prevShield)shieldDamage+=prevShield-g.player.shield;prevShield=g.player.shield;
  const events=g.drain();for(const e of events){if(e.type==='enemyDiscovered')spawned++;if(e.type==='shot')shots+=e.count||1;}
  if(g.player.hp<previousHp)playerDamage+=previousHp-g.player.hp;previousHp=g.player.hp;
  const hp=d.wings.reduce((a,w)=>a+w.hp,0);if(hp<prevWing)wingDamage+=prevWing-hp;prevWing=hp;
 }
 results.push({difficulty,seed,wings,seconds:+(g.time-start).toFixed(2),state:g.state,stage:g.stage,kills:g.kills,spawned,max,shots,allyShots,dockDamage:+(d.damageTaken||0).toFixed(1),wingDamage,playerDamage:+playerDamage.toFixed(1),shieldDamage:+shieldDamage.toFixed(1),hostileShots,waves:m.command?.waves});
}
console.log(JSON.stringify(results));
