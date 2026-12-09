const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||process.cwd(),'dist'),out=path.resolve(process.argv[3]||'/tmp/defcon-camera-qa'),candidate=process.argv[4]==='candidate';fs.mkdirSync(out,{recursive:true});
const mime={'.mjs':'application/javascript','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname==='/bench'){res.setHeader('Content-Type','text/html');return res.end('<body style="margin:0;background:#080c18"><canvas id="sky" style="position:absolute;inset:0;width:100%;height:100%;z-index:0"></canvas><canvas id="c" style="position:absolute;inset:0;width:100%;height:100%;z-index:1"></canvas></body>');}const p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const viewport of [{width:430,height:820},{width:820,height:430},{width:1280,height:720}]){
  const p=await browser.newPage({viewport,deviceScaleFactor:1}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+server.address().port+'/bench');
  const setup=await p.evaluate(async()=>{const {Game}=await import('/engine.mjs'),{Renderer}=await import('/render.mjs'),{spawnHostileCarrier}=await import('/hostile-carrier.mjs');
   const g=new Game({mode:'flight',random:()=>.51}),r=new Renderer(document.querySelector('#c'),{sky2dCanvas:document.querySelector('#sky')});
   g.resize(innerWidth,innerHeight);r.resize(innerWidth,innerHeight,1);r.applyRenderBudget();
   Object.assign(g.player,{x:0,y:0,vx:215,vy:0,angle:0,dashTime:0});Object.assign(g.orbitalDock,{x:4000,y:4000});g.asteroids=[];g.enemies=[];g.time=6;
   window.fixture={g,r,spawnHostileCarrier};
   window.renderCamera=(frames=80)=>{let maxStep=0;for(let i=0;i<frames;i++){const z=r.camera.zoom;r.draw(g,1/60);maxStep=Math.max(maxStep,Math.abs(r.camera.zoom-z));}return {zoom:r.camera.zoom,x:r.camera.x,y:r.camera.y,maxStep};};
   const result=renderCamera();const q=r.screen(r.pos(g.player.x,g.player.y)),d=r.dpr;const pixels=r.c.getImageData(Math.round(q.x*d)-8,Math.round(q.y*d)-8,16,16).data;const drawn=pixels.some((v,i)=>i%4===3&&v>128);if(!drawn)throw Error("player canvas has no rendered pixels");return {...result,drawn};
  });
  await p.screenshot({path:path.join(out,viewport.width+'x'+viewport.height+'-quiet.png')});
  const boost=await p.evaluate(()=>{const {g}=fixture;g.player.vx=920;g.player.dashTime=.2;return renderCamera();});
  const threat=await p.evaluate(()=>{const {g}=fixture;g.player.vx=215;g.player.dashTime=0;g.mode='campaign';for(const [x,y] of [[170,0],[0,170]]){const e=g.spawnEnemy('scout',x,y);e.warning=0;}return renderCamera();});
  const cap=await p.evaluate(()=>{const {g,spawnHostileCarrier}=fixture;g.enemies=[];g.extendedCampaign=true;const h=spawnHostileCarrier(g);Object.assign(h,{x:0,y:100,r:148,baseX:0,baseY:100});return renderCamera();});
  await p.screenshot({path:path.join(out,viewport.width+'x'+viewport.height+'-capital.png')});
  await p.emulateMedia({reducedMotion:'reduce'});const reduced=await p.evaluate(()=>renderCamera());
  assert.ok(boost.zoom<.90);assert.ok(threat.zoom<1.02);assert.ok(Math.abs(reduced.zoom-1)<.02);
  if(candidate){assert.ok(setup.zoom>=1.18&&setup.zoom<=1.26);assert.ok(cap.zoom<=1.01);assert.ok(setup.maxStep<.025);}
  assert.deepEqual(errors,[]);console.log(JSON.stringify({viewport,quiet:setup,boost,threat,capital:cap,reduced,errors}));await p.close();
 }
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
