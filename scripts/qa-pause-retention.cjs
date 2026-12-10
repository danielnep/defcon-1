const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2],'dist'),out=path.resolve(process.argv[3]),candidate=process.argv[4]==='candidate';fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const viewport of [{width:430,height:820},{width:1280,height:720}]){
const ctx=await b.newContext({viewport,deviceScaleFactor:1,hasTouch:viewport.width<500,isMobile:viewport.width<500,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('http://127.0.0.1:'+server.address().port+'/?layout='+(viewport.width<500?'mobile':'desktop'));
await p.evaluate(async()=>{const {Game}=await import('/engine.mjs'),{Renderer}=await import('/render.mjs');const u=Game.prototype.update,d=Renderer.prototype.draw;window.qaDraws=0;window.qaCost=0;Game.prototype.update=function(...a){window.g=this;return u.apply(this,a)};Renderer.prototype.draw=function(...a){window.r=this;const t=performance.now();try{return d.apply(this,a)}finally{qaDraws++;qaCost+=performance.now()-t;}}});
await p.locator('#start').click();await p.waitForFunction(()=>window.g?.flightAwaiting==='launch');if(viewport.width<500)await p.locator('#flight-engage').tap();else await p.keyboard.press('ArrowUp');await p.waitForFunction(()=>window.g?.state==='playing'&&window.g?.flightAwaiting===null&&window.r?.earthAtlas);
await p.evaluate(()=>{g.player.invul=999;g.player.hp=20;g.player.shield=10;g.asteroidTimer=999;r.floating(g.player.x,g.player.y,'QA', '#ffffff');});
await p.locator('#pause').click();await p.waitForFunction(()=>g.state==='paused');await p.waitForTimeout(120);
const initial=await p.evaluate(()=>({t:g.time,visualTime:r.time,labels:r.labels.map(x=>x.life),draws:qaDraws,cost:qaCost,canvas:document.querySelector('#space').toDataURL()}));
const sampled=await p.evaluate(async()=>{let last=0;const samples=[];await new Promise(resolve=>{function f(t){if(last)samples.push(t-last);last=t;if(samples.length===120)resolve();else requestAnimationFrame(f);}requestAnimationFrame(f);});samples.sort((a,b)=>a-b);return {n:samples.length,p95:samples[Math.ceil(samples.length*.95)-1],p99:samples[Math.ceil(samples.length*.99)-1],duration:samples.reduce((a,b)=>a+b,0)};});
const final=await p.evaluate(()=>({t:g.time,visualTime:r.time,labels:r.labels.map(x=>x.life),draws:qaDraws,cost:qaCost,canvas:document.querySelector('#space').toDataURL()}));
assert.equal(initial.t,final.t);
const pause={...sampled,draws:final.draws-initial.draws,drawCost:final.cost-initial.cost,visualSeconds:final.visualTime-initial.visualTime,pixelsStable:initial.canvas===final.canvas,labelsBefore:initial.labels,labelsAfter:final.labels};
await p.screenshot({path:path.join(out,viewport.width+'-pause.png')});
if(candidate){assert.equal(pause.draws,0);assert.equal(pause.visualSeconds,0);assert.ok(pause.pixelsStable);assert.deepEqual(pause.labelsBefore,pause.labelsAfter);}
// Resize invalidates the retained frame; one repaint, then stops again.
const beforeResize=await p.evaluate(()=>qaDraws);await p.setViewportSize({width:viewport.width+20,height:viewport.height});await p.waitForTimeout(300);
const resize=await p.evaluate(n=>({draws:qaDraws-n,width:r.w,height:r.h,canvasWidth:r.canvas.width,nonblank:r.c.getImageData(r.canvas.width>>1,r.canvas.height>>1,1,1).data.some(x=>x!==0)}),beforeResize);
assert.equal(resize.width,viewport.width+20);if(candidate)assert.ok(resize.draws>=1&&resize.draws<=3,JSON.stringify(resize));
await p.locator('#pause-manual').click();await p.waitForTimeout(120);await p.locator('[data-lesson="assault"]').click();await p.waitForTimeout(200);await p.locator('#manual-back').click();await p.locator('#manual-return').click();await p.waitForFunction(()=>g.state==='paused');
await p.locator('#continue').click();await p.waitForFunction(t=>g.state==='playing'&&g.time>t+.1,initial.t);
const resumed=await p.evaluate(()=>({time:g.time,draws:qaDraws,visualTime:r.time}));assert.ok(resumed.draws>final.draws);assert.deepEqual(errors,[]);
const result={viewport,pause,resize,resumed,errors};fs.writeFileSync(path.join(out,viewport.width+'.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));await ctx.close();
}}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
