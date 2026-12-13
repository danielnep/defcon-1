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
   await p.waitForFunction(()=>{const a=readCockpitQA();return a.time>2&&a.mode==='campaign'&&a.playing&&a.dock.hp>0;});
   const caption=await p.locator('#reform-rank').innerText();
   if(version==='depois'){assert.match(caption,/ONDA 1\/8.*SONDA.*0\/4/);}
   else{assert.match(caption,/1\/6 SONDA.*0\/6/);}
   await p.locator('#tactical-toggle').tap();
   for(let j=0;j<10;j++){if(await p.locator('#wing-guard').isDisabled())break;await p.locator('#wing-guard').tap();}
   const allocation=await p.locator('#wing-balance').getAttribute('aria-valuetext');assert.match(allocation,/100% defesa/);
   await p.locator('#tactical-toggle').tap();
   const receipt=await p.evaluate(async()=>{
     const path=new URL('./earth-rotation.webp',location.href), resp=await fetch(path), data=await resp.blob();
     const img=await createImageBitmap(data);const proof={bytes:data.size,w:img.width,h:img.height};img.close();return proof;
   });
   assert.equal(receipt.w,2112);assert.equal(receipt.h,2640);assert.deepEqual(err,[]);
   await p.screenshot({path:path.join(process.env.QA_DIR,'comando-029-'+version+'-'+v.width+'.png')});
   const g=await p.evaluate(()=>readCockpitQA());results.push({version,v,receipt,caption,allocation,base:g.dock.hp,playing:g.playing,wave:g.escalation.wave+1,err});
   await c.close();
  }
 }}finally{await browser.close();srv.close();}
 console.log(JSON.stringify(results));
})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});