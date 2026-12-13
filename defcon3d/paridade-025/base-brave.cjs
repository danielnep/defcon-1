const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=process.env.DEFCON_RUNTIME, previous=process.env.DEFCON_BEFORE;
const mime={'.html':'text/html; charset=utf-8','.mjs':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
const srv=http.createServer((req,res)=>{
 const uri=new URL(req.url,'http://localhost').pathname;
 const isBefore=uri.startsWith('/antes/'),dir=isBefore?previous:root;
 const name=uri.replace(/^\/(antes|depois)\//,'/');
 const file=path.resolve(dir,'.'+(name==='/'?'/index.html':name));
 if(!file.startsWith(dir+'/')||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
 if(name==='/app.mjs') return res.end(fs.readFileSync(file,'utf8')+'\nwindow.setTestDockLow=()=>{if(game?.orbitalDock)game.orbitalDock.hp=75;};');
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const results=[];
 try{for(const v of [{width:800,height:360},{width:390,height:720}]){
  for(const version of ['antes','depois']){
   const c=await browser.newContext({viewport:v,isMobile:true,hasTouch:true,serviceWorkers:'block'});
   const p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));p.setDefaultTimeout(15000);
   await p.goto('http://127.0.0.1:'+srv.address().port+'/'+version+'/?qa=1&layout=mobile');
   await p.locator('#campaign-mode').tap();await p.locator('#start').tap();await p.locator('#flight-engage').tap();
   await p.waitForFunction(()=>readCockpitQA().time>.3);
   await p.evaluate(()=>setTestDockLow());
   const box=p.locator('#operational-alert');let observed;
   if(version==='depois'){
    await p.waitForFunction(()=>document.querySelector('#operational-alert').dataset.notice==='dock-critical');
    assert.match(await box.locator('strong').innerText(),/BASE ORBITAL EM RISCO/);
    const r=await box.boundingBox(), radar=await p.locator('#orbital-minimap').boundingBox();
    assert(r&&radar,'alerta e radar visíveis');assert(r.x>=0&&r.y>=0&&r.x+r.width<=v.width+1&&r.y+r.height<=v.height+1,'aviso cabe na tela');
    const overlaps=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
    assert(!overlaps(r,radar),'aviso não cobre radar');
    await p.waitForTimeout(1200);assert.equal(await box.getAttribute('data-notice'),'dock-critical');
    observed={rect:r,radar,text:await box.innerText(),persistent:true};
   }else{
    await p.waitForTimeout(600);assert.notEqual(await box.getAttribute('data-notice'),'dock-critical');
    observed={notice:await box.getAttribute('data-notice')};
   }
   assert.deepEqual(err,[]);await p.screenshot({path:path.join(process.env.QA_DIR,'base-fixture-'+version+'-'+v.width+'.png')});
   results.push({version,v,fixture:'integridade reduzida apenas no servidor local de QA',observed,err});
   await c.close();
  }
 }}finally{await browser.close();srv.close();}
 console.log(JSON.stringify(results));
})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});
