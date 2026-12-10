const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve('dist'),out=path.resolve(process.env.QA_OUT||'evidence/f02-14-15');fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+'/')){res.writeHead(404).end();return;}fs.readFile(p,(err,b)=>{if(err){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':p.endsWith('.mjs')?'application/javascript':p.endsWith('.html')?'text/html':'application/octet-stream'}).end(b);});});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const [w,h] of [[360,640],[430,820],[640,360],[844,390],[1280,720]]){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,serviceWorkers:'block'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+server.address().port+'/index.html');
 const data=await p.evaluate(async({w,h})=>{const {Game}=await import('/engine.mjs'),{Renderer}=await import('/render.mjs'),{Escort}=await import('/escorts.mjs');
 document.body.innerHTML='';document.body.style.cssText='margin:0;background:#000;';const canvas=document.createElement('canvas');document.body.append(canvas);
 const r=new Renderer(canvas);r.resize(w,h,1);
 const g=new Game({stage:1,orbitalIntro:true,extendedCampaign:true,campaignObjectives:true,random:()=>.51});g.time=25;g.stageTime=25;g.state='playing';g.playerLaunch=false;g.spawnTimer=999;g.asteroids=[];g.enemies=[];g.hostileCarrier=null;g.interceptMission=null;g.contactMission=null;Object.assign(g.player,{x:0,y:0,vx:0,vy:0,angle:0,turnRate:0,invul:0,shieldFlash:0});
 g.orbitalDock.wings=[[-46,-38],[-46,38],[48,-42],[48,42]].map(([x,y],slot)=>({x,y,slot,angle:0,launchAt:0,mission:slot%2?'Ataque':'Defesa',assignment:slot%2?'strike':'guard',hp:100,maxHp:100}));
 g.escorts=['assault','interceptor','guardian'].map((role,i)=>{const e=new Escort(role,1,g.player);Object.assign(e,{x:15+i*18,y:68,angle:0,flash:0});return e});
 for(let i=0;i<12;i++){const a=i*Math.PI/6,e=g.spawnEnemy(['scout','hunter','gunner','tank'][i%4],Math.cos(a)*105,Math.sin(a)*105);Object.assign(e,{warning:0,fire:999,angle:a+Math.PI});}
 window.fixture={r,g,canvas};const results=[];for(const zoom of [.55,1.25]){r.camera.zoom=zoom;r.draw(g,0);const q=r.screen(r.pos(g.player.x,g.player.y));results.push({zoom,q,wings:g.orbitalDock.wings.length,escorts:g.escorts.length,enemies:g.enemies.length});}
 return results;},{w,h});
 for(const zoom of [.55,1.25]){await p.evaluate(z=>{const {r,g}=fixture;r.camera.zoom=z;r.draw(g,0);},zoom);await p.locator('canvas').screenshot({path:path.join(out,w+'-'+zoom+'.png')});await p.evaluate(()=>fixture.canvas.style.filter='grayscale(1)');await p.locator('canvas').screenshot({path:path.join(out,w+'-'+zoom+'-gray.png')});await p.evaluate(()=>fixture.canvas.style.filter='none');}
 const timing=await p.evaluate(()=>{const {r,g}=fixture;const a=[];for(let i=0;i<180;i++){g.player.angle=i*.015;const t=performance.now();r.draw(g,1/60);a.push(performance.now()-t);}a.sort((x,y)=>x-y);return {p95:a[Math.floor(a.length*.95)],p99:a[Math.floor(a.length*.99)],n:a.length};});
 for(const d of data){assert.equal(d.q.x,w/2);assert.equal(d.q.y,h/2);assert.equal(d.wings,4);assert.equal(d.escorts,3);assert.equal(d.enemies,12);}assert.deepEqual(errors,[]);
 const result={w,h,data,timing,errors};console.log(JSON.stringify(result));fs.writeFileSync(path.join(out,w+'.json'),JSON.stringify(result,null,2));await p.close();
}}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
