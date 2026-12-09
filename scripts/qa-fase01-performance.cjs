// Deterministic, isolated browser stress scenario; no production or save mutation.
// Node + Playwright. Usage: node scripts/qa-fase01-performance.cjs <checkout> <evidence-dir> [frames]
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(process.argv[2]||'.','dist'),out=path.resolve(process.argv[3]||'qa-evidence');
const frames=Number(process.argv[4]||1200);
if(!Number.isInteger(frames)||frames<300||frames>7200)throw Error('frames must be 300..7200');
fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;
 if(p==='/bench'){res.setHeader('Content-Type','text/html');return res.end('<body style="margin:0;background:#070c18"><canvas id="gpu" style="position:absolute;width:100%;height:100%" hidden></canvas><canvas id="fallback" style="position:absolute;width:100%;height:100%" hidden></canvas><canvas id="c" style="position:absolute;width:100%;height:100%"></canvas></body>');}
 const file=path.resolve(root,'.'+p);
 if(!file.startsWith(root+path.sep)){res.writeHead(404);return res.end();}
 fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);return res.end();}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(b);});
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  for(const viewport of [{width:430,height:820},{width:1280,height:720}]){
   const page=await browser.newPage({viewport,deviceScaleFactor:1,serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/bench');
   const result=await page.evaluate(async frames=>{
    const {Game}=await import('/engine.mjs'),{Renderer}=await import('/render.mjs'),{spawnHostileCarrier}=await import('/hostile-carrier.mjs');
    const rng=(()=>{let s=51;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};})();
    const g=new Game({orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:rng,worldSeed:'fase01-stress-51'});
    const r=new Renderer(document.querySelector('#c'),{skyCanvas:document.querySelector('#gpu'),sky2dCanvas:document.querySelector('#fallback')});
    r.resize(innerWidth,innerHeight,1);g.resize(innerWidth,innerHeight);
    await new Promise((resolve,reject)=>{let tries=0;const timer=setInterval(()=>{if(r.earthAtlas){clearInterval(timer);resolve();}else if(++tries>100){clearInterval(timer);reject(Error('Earth atlas not loaded'));}},50);});
    const d=g.orbitalDock,h=spawnHostileCarrier(g);
    Object.assign(h,{x:350,y:-430,baseX:350,baseY:-430});
    g.stageTime=g.time=17;g.contactMission.sent=g.contactMission.sorties.length;g.fireTimer=999;g.asteroidTimer=.5;g.rockShower={serial:0,next:g.time+1};
    for(let i=0;i<9;i++){
     const a=i*Math.PI*2/9,e=g.spawnEnemy(i%3===0?'hunter':i%3===1?'gunner':'scout',Math.cos(a)*310,Math.sin(a)*310);
     Object.assign(e,{warning:0,entryDuration:0,fire:.5+i*.08,openingRaider:true});g.contactMission.raiders.push(e);
    }
    const dt=1/60,windowSize=300,records=[],warmup=120;let i=0,last=0,started=0,simTotal=0;
    const quant=(a,p)=>{const b=a.slice().sort((x,y)=>x-y);return b[Math.max(0,Math.ceil(b.length*p)-1)]??0;};
    const summary=rows=>({n:rows.length,p50:quant(rows.map(x=>x.interval),.50),p95:quant(rows.map(x=>x.interval),.95),p99:quant(rows.map(x=>x.interval),.99),max:Math.max(...rows.map(x=>x.interval)),over50:rows.filter(x=>x.interval>50).length,over100:rows.filter(x=>x.interval>100).length,simP95:quant(rows.map(x=>x.sim),.95),drawP95:quant(rows.map(x=>x.draw),.95),maxParticles:Math.max(...rows.map(x=>x.particles)),maxPhysicalRocks:Math.max(...rows.map(x=>x.rocks)),maxShowerRocks:Math.max(...rows.map(x=>x.showers)),maxFragments:Math.max(...rows.map(x=>x.fragments)),maxPropulsion:Math.max(...rows.map(x=>x.propulsion)),maxEntities:Math.max(...rows.map(x=>x.entities)),quality:rows.at(-1).quality,heapStart:rows[0].heap,heapEnd:rows.at(-1).heap});
    await new Promise((resolve,reject)=>{
     function step(now){
      try{
       if(!started)started=now;
       const interval=last?now-last:16.7;last=now;
       // Fixed scenario: controlled position/protection; no artificial reduction of effects.
       const p=g.player;p.invul=2;p.x=0;p.y=-80;p.vx=p.vy=0;g.fireTimer=999;
       d.hp=Math.max(80,d.hp); // Prevent scripted stress from ending on dock defeat.
       if(i%20===0){g.explode(180,-130,18,'#ffbe9a');g.fireHostile(-170,-200,.45,250,3,'bullet',3);}
       const a=performance.now();g.update(dt);r.capturePlayerWake(g);simTotal+=dt;
       for(const e of g.drain()){
        if(e.type==='kill'||e.type==='hiveDown')r.shipDestruction.accept(e);
        if(e.type==='visualContact')r.contactBursts.accept(g,e);
        if(e.type==='rock:break')r.rockFragments.accept(e);
       }
       const b=performance.now();r.observeFrame(interval,true);r.draw(g,dt);const end=performance.now();
       if(i>=warmup)records.push({interval,sim:b-a,draw:end-b,particles:g.particles.length,rocks:g.asteroids.length,showers:g.asteroids.filter(r=>r.shower).length,fragments:r.rockFragments.items.length,propulsion:r.propulsionFX.particles.length,entities:g.enemies.length+g.hostile.length+g.bullets.length+g.particles.length,quality:r.budget.quality,heap:performance.memory?.usedJSHeapSize??null});
       if(g.state!=='playing')throw Error('Stress scenario ended: '+g.state);
       if(g.particles.length>420||r.propulsionFX.particles.length>192||g.asteroids.filter(r=>r.shower).length>12)throw Error('Particle cap breached');
       if(++i>=warmup+frames){resolve();return;}
       requestAnimationFrame(step);
      }catch(e){reject(e);}
     }
     requestAnimationFrame(step);
    });
    const windows=[];for(let i=0;i<records.length;i+=windowSize)windows.push(summary(records.slice(i,i+windowSize)));
    return {seed:51,viewport:{w:innerWidth,h:innerHeight},sky:r.skyBackend,earthAtlas:!!r.earthAtlas,simulatedSeconds:simTotal,wallSeconds:(last-started)/1000,all:summary(records),windows,state:g.state};
   },frames);
   await page.screenshot({path:path.join(out,viewport.width+'x'+viewport.height+'.png')});
   result.errors=errors;fs.writeFileSync(path.join(out,viewport.width+'x'+viewport.height+'.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
   if(errors.length)throw Error(errors.join('\n'));
   await page.close();
  }
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
