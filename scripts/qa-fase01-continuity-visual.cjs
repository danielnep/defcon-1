const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||process.cwd(),'dist'),out=path.resolve(process.argv[3]||'/tmp/defcon-camera-qa'),candidate=process.argv[4]==='candidate';fs.mkdirSync(out,{recursive:true});
const mime={'.mjs':'application/javascript','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname==='/bench'){res.setHeader('Content-Type','text/html');return res.end('<body style="margin:0;background:#080c18"><canvas id="gpu" style="position:absolute;inset:0;width:100%;height:100%;z-index:0" hidden></canvas><canvas id="sky" style="position:absolute;inset:0;width:100%;height:100%;z-index:0"></canvas><canvas id="c" style="position:absolute;inset:0;width:100%;height:100%;z-index:1"></canvas></body>');}const p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const viewport of [{width:430,height:820},{width:1280,height:720}]){
  const page=await browser.newPage({viewport,deviceScaleFactor:1}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/bench');
  const init=await page.evaluate(async()=>{
   const {Game}=await import('/engine.mjs'),{Renderer}=await import('/render.mjs'),{updateDock}=await import('/orbital-defense.mjs'),{spawnHostileCarrier}=await import('/hostile-carrier.mjs');
   const g=new Game({orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,manualFlight:true,random:()=>.51});
   const r=new Renderer(document.querySelector('#c'),{skyCanvas:document.querySelector('#gpu'),sky2dCanvas:document.querySelector('#sky')});g.resize(innerWidth,innerHeight);r.resize(innerWidth,innerHeight,1);r.applyRenderBudget();
   g.startFlight();const dock=g.orbitalDock,capital=spawnHostileCarrier(g);g.asteroids=[];g.enemies=[];
   await new Promise((resolve,reject)=>{let n=0;const t=setInterval(()=>{if(r.earthAtlas){clearInterval(t);resolve();}else if(++n>100){clearInterval(t);reject(Error('Earth atlas missing'));}},50);});
   window.fixture={g,r,dock,capital,updateDock};
   window.drawDock=()=>{Object.assign(g.player,{x:dock.x,y:dock.y-128,vx:0,vy:0});Object.assign(r.camera,{x:g.player.x,y:g.player.y,zoom:1});r.draw(g,0);return {hp:dock.hp,robots:dock.repair.robots.map(b=>({x:b.x,y:b.y,working:b.working})),earth:r.earthChannelSource};};
   return drawDock();
  });
  await page.screenshot({path:path.join(out,viewport.width+'x'+viewport.height+'-damage.png')});
  const repairing=await page.evaluate(()=>{const {g,updateDock}=fixture;for(let i=0;i<540;i++){g.time+=1/60;g.stageTime+=1/60;updateDock(g,1/60);}return drawDock();});
  await page.screenshot({path:path.join(out,viewport.width+'x'+viewport.height+'-repair.png')});
  const repaired=await page.evaluate(()=>{const {g,updateDock}=fixture;for(let i=0;i<2700;i++){g.time+=1/60;g.stageTime+=1/60;updateDock(g,1/60);}return drawDock();});
  await page.screenshot({path:path.join(out,viewport.width+'x'+viewport.height+'-restored.png')});
  const continuity=await page.evaluate(()=>{const {g,r,dock,capital}=fixture;const points=[];for(let stage=0;stage<4;stage++){
   r.draw(g,0);const before={earth:{...r.earthChannelSource},dock:[dock.x,dock.y],pilot:[g.player.x,g.player.y],clock:g.time};
   g.state='intermission';if(!g.choosePerk('none'))throw Error('sector transition failed');
   r.draw(g,0);const after={earth:{...r.earthChannelSource},dock:[g.orbitalDock.x,g.orbitalDock.y],pilot:[g.player.x,g.player.y],clock:g.time};
   points.push({stage:g.stage,earthDelta:Math.hypot(after.earth.x-before.earth.x,after.earth.y-before.earth.y),dockDelta:Math.hypot(after.dock[0]-before.dock[0],after.dock[1]-before.dock[1]),pilotDelta:Math.hypot(after.pilot[0]-before.pilot[0],after.pilot[1]-before.pilot[1]),clockDelta:after.clock-before.clock,dockIdentity:g.orbitalDock===dock,hostileIdentity:stage===0?g.hostileCarrier===capital:null});
  }return points;});
  assert.ok(repairing.robots.some(b=>b.working));assert.ok(repairing.hp>init.hp);assert.ok(repaired.hp>repairing.hp);
  assert.ok(continuity.every(p=>p.earthDelta<1e-8&&p.dockDelta===0&&p.pilotDelta===0&&p.clockDelta===0&&p.dockIdentity));assert.equal(continuity[0].hostileIdentity,true);
  assert.deepEqual(errors,[]);console.log(JSON.stringify({viewport,init,repairing,repaired,continuity,errors}));await page.close();
 }
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
