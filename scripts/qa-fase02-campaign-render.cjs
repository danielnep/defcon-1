const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('dist'),out=path.resolve(process.env.QA_OUT||'evidence/f02-18-continuation');fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+u.pathname);if(u.pathname==='/')return res.writeHead(200,{'Content-Type':'text/html'}).end('<body style="margin:0;background:#000"><canvas id="space"></canvas></body>');if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const [w,h,motion,seed] of [[430,820,'reduce',51],[844,390,'no-preference',2026],[1280,720,'reduce',61209]]){
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,reducedMotion:motion,serviceWorkers:'block'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+server.address().port+'/');
  const result=await p.evaluate(async({w,h,motion,seed})=>{
   const {Game}=await import('/engine.mjs'),{Renderer}=await import('/render.mjs'),{MissionNotices}=await import('/mission-notices.mjs'),{hitHostileCarrier}=await import('/hostile-carrier.mjs'),{siegeGate}=await import('/siege-mission.mjs');
   const dt=1/60,initialSeed=seed,random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
   const g=new Game({mode:'campaign',orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,manualFlight:true,random,worldSeed:'qa-'+initialSeed});
   const r=new Renderer(document.querySelector('#space'));r.resize(w,h,1);g.resize(w,h);
   g.startFlight();const q=new MissionNotices();g.missionNoticeReady=(id,n)=>q.before(id,n);
   const events=[],stages=[0],frames=[],captures=[],peak={};let lastStage=-1,maxCenter=0,maxShift=0;
   function capture(name){captures.push({name,data:r.canvas.toDataURL('image/png').split(',')[1]});}
   function render(name){const start=performance.now();r.draw(g,dt);frames.push(performance.now()-start);const s=r.screen(r.pos(g.player.x,g.player.y));maxCenter=Math.max(maxCenter,Math.abs(s.x-w/2),Math.abs(s.y-h/2));maxShift=Math.max(maxShift,Math.hypot(r.sceneShiftX||0,r.sceneShiftY||0));if(name)capture(name);}
   // A real hit tests the preference before the controlled campaign driver protects the pilot.
   g.player.invul=0;g.player.shield=0;g.hurt(5,'laser',{x:g.player.x-30,y:g.player.y});
   const impact=g.damageImpact?.kind;render('impact');const impactShift=Math.hypot(r.sceneShiftX||0,r.sceneShiftY||0);
   const limits={particles:420,bullets:120,hostile:160,pickups:128,rings:48,bombs:20,chainLinks:64};
   // Same controlled objective traversal as the repository's existing campaign test.
   for(let step=0;step<60*420&&g.state==='playing';step++){
    if(g.flightAwaiting==='impact')g.startFlight();
    const player=g.player,d=g.orbitalDock;player.invul=2;
    if(g.stage===0&&d){player.x=d.x;player.y=d.y-d.r-90;player.vx=0;player.vy=0;}
    if(g.stage===2){const gate=siegeGate(g);if(gate){player.x=gate.x;player.y=gate.y;}}
    if((g.stage===3||g.interceptMission?.command?.phase==='capital')&&g.hostileCarrier&&!g.hostileCarrier.dead){const host=g.hostileCarrier;player.x=host.x+250;player.y=host.y;if(step%30===0)hitHostileCarrier(g,220,'pilot',host);}
    if(step%30===0){for(const e of [...g.enemies])if(!e.dead&&e.hp>0&&e.warning<=0&&e.age>.35)g.damageEnemy(e,Math.min(100,e.hp));if(g.boss&&g.boss.warning<=0)g.damageBoss(160);}
    if(g.coreMission?.phase==='escape'){const o=g.coreMission.origin;player.x=o.x+900;player.y=o.y;player.vx=0;player.vy=0;g.pulse();}
    g.update(dt);
    for(const e of g.drain()){events.push({type:e.type,stage:g.stage,t:g.time});if(e.type==='kill'||e.type==='hiveDown')r.shipDestruction.accept(e);if(e.type==='visualContact')r.contactBursts.accept(g,e);if(e.type==='rock:break')r.rockFragments.accept(e);}
    q.tick(dt,g.state==='playing');
    for(const [key,limit] of Object.entries(limits)){const n=g[key].length;peak[key]=Math.max(peak[key]||0,n);if(n>limit)throw Error(key+' cap '+n);}
    if(g.stage!==lastStage){if(lastStage>=0)stages.push(g.stage);lastStage=g.stage;render('stage-'+g.stage);}
    else if(step%120===0)render();
   }
   render('final');frames.sort((a,b)=>a-b);const qtile=p=>frames[Math.ceil(frames.length*p)-1];
   return {w,h,motion,seed:initialSeed,state:g.state,stages,time:g.time,peak,impact,impactShift,maxShift,maxCenter,frames:frames.length,drawP95:qtile(.95),drawP99:qtile(.99),victories:events.filter(e=>e.type==='victory').length,rewards:events.filter(e=>e.type==='sectorReward').length,captures};
  },{w,h,motion,seed});
  const {captures,...report}=result;for(const cap of captures)fs.writeFileSync(path.join(out,w+'-'+cap.name+'.png'),Buffer.from(cap.data,'base64'));
  fs.writeFileSync(path.join(out,w+'-campaign.json'),JSON.stringify({...report,errors},null,2));console.log(JSON.stringify({...report,errors}));
  assert.equal(report.state,'victory');assert.deepEqual(report.stages,[0,1,2,3,4]);assert.equal(report.victories,1);assert.equal(report.rewards,4);assert.equal(report.impact,'hull');assert.equal(report.maxCenter,0);if(motion==='reduce'){assert.equal(report.impactShift,0);assert.equal(report.maxShift,0);}else assert.ok(report.impactShift>0);assert.deepEqual(errors,[]);
  await p.close();
 }
}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
