// Diagnostic only: isolate rendering groups on the same browser/viewport.
// Suppressed presentation paths are never shipped; timing is not a hardware certification.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve('dist');
const mime={'.mjs':'application/javascript','.js':'application/javascript','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname==='/'){res.setHeader('Content-Type','text/html');return res.end('<body style="margin:0;background:#070c18"><canvas id="sky" style="position:absolute;width:100%;height:100%"></canvas><canvas id="space" style="position:absolute;width:100%;height:100%"></canvas><canvas id="gpu" hidden></canvas></body>');}const f=path.resolve(root,'.'+u.pathname);if(!f.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const viewport={width:1280,height:720},p=await b.newPage({viewport,deviceScaleFactor:1}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.address().port+'/');
 const results=await p.evaluate(async()=>{
  const {Game}=await import('/engine.mjs'),{Renderer}=await import('/render.mjs'),{spawnHostileCarrier}=await import('/hostile-carrier.mjs');
  const g=new Game({orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:()=>.51,worldSeed:'attribution-51'});
  const r=new Renderer(document.querySelector('#space'),{skyCanvas:document.querySelector('#gpu'),sky2dCanvas:document.querySelector('#sky')});r.resize(innerWidth,innerHeight,1);g.resize(innerWidth,innerHeight);
  const d=g.orbitalDock,h=spawnHostileCarrier(g);Object.assign(h,{x:350,y:-430,baseX:350,baseY:-430});g.stageTime=g.time=17;g.contactMission.sent=g.contactMission.sorties.length;g.fireTimer=999;g.asteroidTimer=.5;
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9,e=g.spawnEnemy(i%3===0?'hunter':i%3===1?'gunner':'scout',Math.cos(a)*310,Math.sin(a)*310);Object.assign(e,{warning:0,entryDuration:0,fire:.5+i*.08,openingRaider:true});g.contactMission.raiders.push(e);}
  while(!r.earthAtlas)await new Promise(resolve=>setTimeout(resolve,50));
  const full=r.draw.bind(r),sky=r.drawSkyPlanes.bind(r),q=(xs,p)=>xs.slice().sort((a,b)=>a-b)[Math.ceil(xs.length*p)-1];
  const out=[];let i=0;
  // A B C A C B order; each 180-frame sample follows 40 warmup frames.
  for(const mode of ['full','hold-sky','idle','full','idle','hold-sky']){
   r.drawSkyPlanes=mode==='hold-sky'?()=>{}:sky;
   const intervals=[],cost=[],long=[];let last=0;
   await new Promise(resolve=>{
    let n=0;
    function frame(now){const delta=last?now-last:0;last=now;
     const start=performance.now();
     if(mode!=='idle'){
      Object.assign(g.player,{invul:2,x:0,y:-80,vx:0,vy:0});d.hp=Math.max(80,d.hp);g.fireTimer=999;
      if(i++%20===0)g.explode(180,-130,18,'#ffbe9a');
      g.update(1/60);r.capturePlayerWake(g);for(const e of g.drain()){if(e.type==='kill'||e.type==='hiveDown')r.shipDestruction.accept(e);if(e.type==='visualContact')r.contactBursts.accept(g,e);if(e.type==='rock:break')r.rockFragments.accept(e);}full(g,1/60);
     }
     if(n>=40){intervals.push(delta);cost.push(performance.now()-start);if(delta>50)long.push(delta);}
     if(++n<220)requestAnimationFrame(frame);else resolve();
    }requestAnimationFrame(frame);
   });
   out.push({mode,n:intervals.length,p50:q(intervals,.5),p95:q(intervals,.95),p99:q(intervals,.99),max:Math.max(...intervals),over50:long.length,submitP95:q(cost,.95)});
  }return out;
 });
 console.log(JSON.stringify({viewport,results,errors},null,2));if(errors.length)throw Error(errors.join(';'));
}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
