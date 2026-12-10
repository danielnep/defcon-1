const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve('dist'),out=path.resolve('evidence/f02-13-browser');fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 const p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
 if(!p.startsWith(root+'/')){res.writeHead(404).end();return;}
 fs.readFile(p,(err,buf)=>{
  if(err){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(buf);
 });
});

(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const [w,h,mobile] of [[360,640,true],[430,820,true],[640,360,true],[844,390,true],[1280,720,false]]){
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.address().port+'/?layout='+(mobile?'mobile':'desktop'));
 await p.evaluate(async()=>{const {Game}=await import('/engine.mjs'),{Renderer}=await import('/render.mjs');const update=Game.prototype.update,draw=Renderer.prototype.draw;
 Game.prototype.update=function(...a){window.g=this;return update.apply(this,a)};
 Renderer.prototype.draw=function(...a){window.r=this;const result=draw.apply(this,a);if(a[0]?.player){const pilot=a[0].player,q=this.screen(this.pos(pilot.x,pilot.y));if(!window.centerSamples)window.centerSamples=[];window.centerSamples.push({dx:Math.abs(q.x/this.w-.5),dy:Math.abs(q.y/this.h-.5)});}return result};});
 await p.locator('#start').click();await p.waitForFunction(()=>window.g?.flightAwaiting==='launch'&&window.r);
 if(mobile)await p.locator('#flight-engage').tap();else await p.keyboard.press('ArrowUp');
 await p.waitForFunction(()=>g.flightAwaiting===null&&g.time>.15);
 const quiet=await p.evaluate(async()=>{g.mode='flight';g.enemies=[];g.hostileCarrier=null;g.contactMission=null;g.interceptMission=null;g.asteroidTimer=999;g.player.vx=0;g.player.vy=0;g.player.dashTime=0;g.player.invul=999;await new Promise(r=>setTimeout(r,900));return r.camera.zoom;});
 await p.screenshot({path:path.join(out,w+'-quiet.png')});
 const battle=await p.evaluate(async()=>{g.mode='campaign';g.spawnTimer=999;g.contactMission=null;g.stageTime=0;g.enemies=[];const a=[[170,20],[-160,35],[80,-170],[-110,-150]];for(const [dx,dy] of a){let e=g.spawnEnemy('scout',g.player.x+dx,g.player.y+dy);e.warning=0;e.fire=999;e.hp=999;e.maxHp=999;}await new Promise(r=>setTimeout(r,950));return r.camera.zoom;});
 await p.screenshot({path:path.join(out,w+'-battle.png')});
 const leaving=await p.evaluate(async()=>{g.mode='flight';g.enemies=[];g.player.vx=0;g.player.vy=0;await new Promise(r=>setTimeout(r,1200));return r.camera.zoom;});
 assert.ok(quiet>1.09,JSON.stringify({w,quiet,battle,leaving}));assert.ok(battle<.96,JSON.stringify({w,quiet,battle,leaving}));assert.ok(leaving>battle+.12,JSON.stringify({w,quiet,battle,leaving}));assert.deepEqual(errors,[]);
 const center=await p.evaluate(()=>({samples:centerSamples.length,dx:Math.max(...centerSamples.map(x=>x.dx)),dy:Math.max(...centerSamples.map(x=>x.dy))}));assert.ok(center.samples>10&&center.dx<.03&&center.dy<.03,JSON.stringify(center));const result={w,h,quiet,battle,leaving,center,errors};console.log(JSON.stringify(result));fs.writeFileSync(path.join(out,w+'.json'),JSON.stringify(result,null,2));await ctx.close();
}}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
