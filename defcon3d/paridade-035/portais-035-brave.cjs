const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=process.env.DEFCON_RUNTIME,before=process.env.DEFCON_BEFORE,mime={'.html':'text/html','.mjs':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
const s=http.createServer((req,res)=>{
 const uri=new URL(req.url,'http://localhost').pathname,dir=uri.startsWith('/antes/')?before:root,u=uri.replace(/^\/(antes|depois)\//,'/'),f=path.resolve(dir,'.'+(u==='/'?'/index.html':u));
 if(!f.startsWith(dir+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
 if(u==='/app.mjs')return res.end(fs.readFileSync(f,'utf8')+`\nwindow.qaPortalFrame=(kind,phase)=>{
  game.state='paused';
  const ship=game.player;ship.x=0;ship.y=0;ship.vx=0;ship.vy=0;
  renderer.camera.zoom=.82;if(renderer.flightView)renderer.flightView.yaw=0;
  game.orbitalDock.x=-120;game.orbitalDock.y=98;game.enemies=[];
  if(kind==='rift'){const e=game.spawnEnemy('scout',72,-93);e.warning=(1-phase)*1.5;e.entryDuration=1.5;e.orbitalEntry={x0:95,y0:-109,x1:72,y1:-93,curve:15};}
  renderer.draw(game,0);
  return {life:game.orbitalDock.hp,gate:renderer.earthGateView,enemy:game.enemies[0]?.warning??null,mode:game.mode};
 };`);
 fs.createReadStream(f).pipe(res);
});
(async()=>{await new Promise(r=>s.listen(0,'127.0.0.1',r));const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});try{
 const out=[];
 for(const viewport of [{width:800,height:360},{width:390,height:720}]){
  for(const ver of ['antes','depois']){
   const c=await b.newContext({viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),err=[];p.on('pageerror',x=>err.push(x.message));p.setDefaultTimeout(21000);
   const url='http://127.0.0.1:'+s.address().port+'/'+ver+'/?qa=1&layout=mobile';await p.goto(url);
   await p.locator('#campaign-mode').tap();await p.locator('#start').tap();await p.locator('#flight-engage').tap();await p.waitForFunction(()=>readCockpitQA().playing&&readCockpitQA().time>.75);
   const first=await p.evaluate(()=>qaPortalFrame('passage',0));
   assert.equal(first.gate.r,23);assert.equal(first.mode,'campaign');
   const img=await p.screenshot({path:path.join(process.env.QA_DIR,'portais-035-'+ver+'-'+viewport.width+'-passagem.png')});
   const next=await p.evaluate(()=>qaPortalFrame('rift',.51));assert.deepEqual(first.gate,next.gate);assert.equal(first.life,next.life);
   assert(next.enemy>.5&&next.enemy<1);
   const rift=await p.screenshot({path:path.join(process.env.QA_DIR,'portais-035-'+ver+'-'+viewport.width+'-ruptura.png')});
   if(ver==='depois')assert(!rift.equals(img));
   assert(await p.locator('#orbital-minimap').isVisible());assert.deepEqual(err,[]);
   out.push({viewport,ver,first,next,err,scope:'fixture só de composição; não altera gameplay publicado'});await c.close();
  }
 }console.log(JSON.stringify(out));
}finally{await b.close();s.close();}})().catch(e=>{console.error(e);process.exitCode=1;s.close();});
