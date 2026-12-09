// Controlled scheduler interruptions exercise the actual application frame loop.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2],'dist'),out=path.resolve(process.argv[3]),candidate=process.argv[4]==='candidate';fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const viewport of [{width:430,height:820},{width:1280,height:720}]){
 const mobile=viewport.width<500,ctx=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+server.address().port+'/?layout='+(mobile?'mobile':'desktop'));
 await p.evaluate(async()=>{const {Game}=await import('/engine.mjs'),{Renderer}=await import('/render.mjs');const u=Game.prototype.update,o=Renderer.prototype.observeFrame;window.qaSamples=[];window.qaSteps=[];Game.prototype.update=function(dt){window.g=this;this.player.invul=999;qaSteps.push(dt);return u.call(this,dt)};Renderer.prototype.observeFrame=function(ms,active){window.r=this;if(active)qaSamples.push(ms);return o.call(this,ms,active)};});
 await p.locator('#settings').click();await p.locator('#toggle-frame-probe').click();await p.locator('#modal-close').click();await p.locator('#flight-mode').click();await p.locator('#start').click();if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').click();await p.waitForFunction(()=>window.g?.state==='playing'&&window.r?.earthAtlas);
 await p.evaluate(()=>{r.budget.quality=1;r.budget.reset();qaSamples.length=0;qaSteps.length=0;});
 for(let i=0;i<6;i++){await p.evaluate(()=>{const end=performance.now()+310;while(performance.now()<end){};});await p.waitForTimeout(80);}
 await p.waitForFunction(()=>qaSamples.length>=100,{},{timeout:20000});
 const results=await p.evaluate(()=>({max:Math.max(...qaSamples),severe:qaSamples.filter(n=>n>250).length,quality:r.budget.quality,steps:qaSteps.length,maxStep:Math.max(...qaSteps),diag:document.querySelector('#frame-diagnostics').textContent,active:g.state}));
 assert.equal(results.active,'playing');assert.ok(results.maxStep<=1/60+1e-8);
 if(candidate){assert.ok(results.severe>=6,JSON.stringify(results));assert.ok(results.quality<1);assert.match(results.diag,/p99/);assert.match(results.diag,/acima de 250 ms/);}
 else assert.ok(results.max<=120.01,JSON.stringify(results));
 await p.screenshot({path:path.join(out,viewport.width+'.png')});
 await p.locator('#pause').click();await p.waitForFunction(()=>g.state==='paused');const paused=await p.evaluate(()=>({t:g.time,samples:qaSamples.length}));
 await p.waitForTimeout(300);assert.deepEqual(await p.evaluate(()=>({t:g.time,samples:qaSamples.length})),paused);await p.locator('#continue').click();await p.waitForFunction(()=>g.state==='playing');
 assert.deepEqual(errors,[]);const report={viewport,...results,errors};console.log(JSON.stringify(report));fs.writeFileSync(path.join(out,viewport.width+'.json'),JSON.stringify(report,null,2));await ctx.close();
}}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
