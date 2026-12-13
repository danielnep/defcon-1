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
   await p.locator('#hangar').tap();
   const hangar=p.locator('#modal[data-kind=hangar]');
   const nav=hangar.locator('[data-ship]');
   assert.equal(await nav.count(),4);
   const audit={arrows:await hangar.locator('.fleet-arrow').count(),collapsed:await hangar.locator('details').count(),stats:await hangar.locator('.ship-stats').isVisible()};
   if(version==='antes'){assert.equal(audit.arrows,2);assert.equal(audit.collapsed,1);}
   if(version==='depois'){
    assert.equal(audit.arrows,0);assert.equal(audit.collapsed,0);assert(audit.stats);
    const sizes=await nav.evaluateAll(el=>el.map(b=>[b.offsetWidth,b.offsetHeight]));assert(sizes.every(([w,h])=>w>=44&&h>=44));audit.sizes=sizes;
    await nav.filter({hasText:'Siroco'}).tap();
    assert.equal(await hangar.locator('.ship-heading h3').innerText(),'Siroco');
    assert.equal(await hangar.locator('.ship-heading > span').innerText(),'DISPONÍVEL');
    await hangar.locator('#use-ship').tap();assert.equal(await hangar.locator('.ship-heading > span').innerText(),'EM USO');
    assert.match(await hangar.locator('#hangar-go').innerText(),/SIROCO/);
    assert(await hangar.locator('#hangar-workshop-title').isVisible());assert(await hangar.locator('.hangar-engineering [data-buy]').first().isVisible());
    const presentation=await hangar.evaluate(e=>({scroll:e.querySelector('.panel').scrollTop,card:getComputedStyle(e.querySelector('.premium-preview')).borderRadius}));
    assert.equal(presentation.scroll,0);assert.equal(presentation.card,'0px');audit.presentation=presentation;
    const fit=await hangar.evaluate(e=>{const a=e.querySelector('.ship-stats').getBoundingClientRect(),b=e.querySelector('.hangar-launchbar').getBoundingClientRect();return {statsBeforeFly:a.bottom<=b.top,statsInView:a.bottom<=innerHeight,buttonBeforeWorkshop:b.bottom<=e.querySelector('.hangar-engineering').getBoundingClientRect().top}});assert(fit.statsBeforeFly&&fit.buttonBeforeWorkshop);if(v.width>v.height)assert(fit.statsInView);audit.fit=fit;

    await p.screenshot({path:path.join(process.env.QA_DIR,'hangar-depois-'+v.width+'.png')});
    await hangar.locator('#hangar-go').tap();
    if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').tap();
    await p.waitForFunction(()=>{const g=readCockpitQA();return g.playing&&g.time>.5&&g.ship==='cyclone';});
    audit.flight='cyclone';
    await p.reload();await p.locator('#hangar').tap();
    assert.equal(await hangar.locator('.ship-heading h3').innerText(),'Siroco');
    assert.equal(await hangar.locator('.ship-heading > span').innerText(),'EM USO');
    audit.saved=true;
   }else await p.screenshot({path:path.join(process.env.QA_DIR,'hangar-antes-'+v.width+'.png')});
   assert.deepEqual(err,[]);
   results.push({version,v,audit,err});
   await c.close();
  }
 }}finally{await browser.close();srv.close();}
 console.log(JSON.stringify(results));
})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});