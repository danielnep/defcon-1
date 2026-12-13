const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),H=require('node:crypto');
const roots={antes:process.env.BEFORE,depois:process.env.AFTER},mime={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const srv=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost').pathname,match=u.match(/^\/(antes|depois)\/(.*)$/);
 if(!match)return res.writeHead(404).end();
 const [,ver,rel]=match,dir=roots[ver],f=path.resolve(dir,rel||'index.html');
 if(!f.startsWith(dir+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
 if(rel==='app.mjs'){
  let code=fs.readFileSync(f,'utf8');
  if(ver==='depois')code+="\nimport {repairBetweenWaves as applyRepair,interwaveBots as visibleBots} from './interwave-repair.mjs';";
  code+=`\nwindow.fixtureOfRepair=()=>{
   game.state='playing';const d=game.orbitalDock;
   d.hp=100;d.hit=0;game.enemies=[];game.escalation.nextAt=game.time+1.8;
   delete game.escalation.pendingOrder;delete d.interwaveSpent;delete d.interwaveRepair;
   const repair=${ver==='depois'?'applyRepair(game)':'0'};
   const bots=${ver==='depois'?'visibleBots(game)?.length??0':'0'};
   renderer.camera.zoom=.82;
   game.state='paused';renderer.draw(game,0);
   return {before:100,after:d.hp,repair,bots,field:d.field??0,wave:game.escalation.wave,visible:renderer.visible(renderer.pos(d.x,d.y),60)};
  };`;
  return res.end(code);
 }
 fs.createReadStream(f).pipe(res);
});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const viewport of [{width:800,height:360},{width:390,height:720}]){
 const rows=[];
 for(const ver of ['antes','depois']){
  const ctx=await browser.newContext({viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',x=>errors.push(x.message));await p.goto('http://127.0.0.1:'+srv.address().port+'/'+ver+'/?qa=1&layout=mobile');
  await p.locator('#start').tap();await p.locator('#flight-engage').tap();
  await p.waitForFunction(()=>readCockpitQA().playing && readCockpitQA().time>.23);
  const state=await p.evaluate(()=>fixtureOfRepair());assert(state.visible); assert.equal(state.field,0);
  assert.equal(state.after,ver==='depois'?107:100);assert.equal(state.bots,ver==='depois'?3:0);
  assert(await p.locator('#orbital-minimap').isVisible());
  const bytes=await p.screenshot({path:path.join(process.env.QA_DIR,'robot-'+ver+'-'+viewport.width+'.png')});
  assert.deepEqual(errors,[]);rows.push({orientation:viewport,ver,state,hash:H.createHash('sha256').update(bytes).digest('hex'),fixture:true,errors});await ctx.close();
 }
 assert.notEqual(rows[0].hash,rows[1].hash);for(const row of rows)console.log(JSON.stringify(row));
}}finally{await browser.close();srv.close();}})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});
