const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2],'dist'),out=path.resolve(process.argv[3]),candidate=process.argv[4]==='candidate';fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const viewport of [{width:430,height:820},{width:1280,height:720}]){
 const mobile=viewport.width<500,ctx=await b.newContext({viewport,deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+server.address().port+'/?layout='+(mobile?'mobile':'desktop'));
 await p.evaluate(async()=>{const {Renderer}=await import('/render.mjs');const {Game}=await import('/engine.mjs');const update=Game.prototype.update;Game.prototype.update=function(...a){window.g=this;return update.apply(this,a);};const draw=Renderer.prototype.draw,starfield=Renderer.prototype.starfield;window.drawCount=0;window.tileBuilds=0;Renderer.prototype.draw=function(...args){window.r=this;drawCount++;return draw.apply(this,args);};Renderer.prototype.starfield=function(...args){tileBuilds++;return starfield.apply(this,args);};});
 await p.locator('#start').click();if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').click();await p.waitForFunction(()=>window.r?.earthAtlas);
 await p.locator('#pause').click();await p.waitForTimeout(250);
 const before=await p.evaluate(()=>({draw:drawCount,build:tileBuilds,time:r.time}));
 for(let i=0;i<12;i++){await p.evaluate(()=>window.dispatchEvent(new Event('resize')));await p.waitForTimeout(100);}
 const same=await p.evaluate(b=>({draws:drawCount-b.draw,tileBuilds:tileBuilds-b.build,visualTime:r.time-b.time}),before);
 if(candidate){assert.equal(same.draws,0);assert.equal(same.tileBuilds,0);}
 else{assert.ok(same.draws>=10);assert.ok(same.tileBuilds>=10);}
 const old=await p.evaluate(()=>({draw:drawCount,build:tileBuilds}));
 await p.setViewportSize({width:viewport.width+22,height:viewport.height});await p.waitForTimeout(250);
 const resized=await p.evaluate(b=>({draws:drawCount-b.draw,tileBuilds:tileBuilds-b.build,width:r.w,height:r.h,canvasWidth:r.canvas.width}),old);
 assert.equal(resized.width,viewport.width+22);assert.ok(resized.draws>=1);assert.ok(resized.tileBuilds>=1);
 await p.screenshot({path:path.join(out,viewport.width+'.png')});await p.locator('#continue').click();await p.waitForFunction(()=>window.g?.state==='playing');
 await p.keyboard.down('ArrowRight');await p.waitForFunction(()=>g.steering>0);
 await p.evaluate(()=>window.dispatchEvent(new Event('resize')));await p.waitForTimeout(100);
 const steering=await p.evaluate(()=>g.steering);
 assert.equal(steering,candidate?1:0);
 await p.keyboard.up('ArrowRight');
 assert.deepEqual(errors,[]);console.log(JSON.stringify({viewport,same,resized,steering,errors}));fs.writeFileSync(path.join(out,viewport.width+'.json'),JSON.stringify({viewport,same,resized,steering,errors}));await ctx.close();
}}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
