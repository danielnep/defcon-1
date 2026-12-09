// Real app loop including HUD and Web Audio. Controlled combat fixture; not human play.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'.','dist'),out=path.resolve(process.argv[3]||'evidence/app-stress');fs.mkdirSync(out,{recursive:true});
const frames=Number(process.argv[4]||900);
const trace=process.env.DEFCON_CHROME_TRACE==='1';
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});try{
 for(const viewport of [{width:430,height:820},{width:1280,height:720}]){
 const mobile=viewport.width<500,ctx=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+server.address().port+'/?layout='+(mobile?'mobile':'desktop'));
 await p.evaluate(async()=>{
  const {Game}=await import('/engine.mjs'),{Renderer}=await import('/render.mjs'),{GameAudio}=await import('/audio.mjs');
  const update=Game.prototype.update,draw=Renderer.prototype.draw,music=GameAudio.prototype.music;
  Game.prototype.update=function(...args){window.g=this;const t=performance.now();try{return update.apply(this,args)}finally{if(window.qa)qa.sim+=performance.now()-t;}};
  Renderer.prototype.draw=function(...args){window.r=this;const t=performance.now();try{return draw.apply(this,args)}finally{if(window.qa)qa.draw+=performance.now()-t;}};
  GameAudio.prototype.music=function(...args){window.a=this;const t=performance.now();try{return music.apply(this,args)}finally{if(window.qa)qa.audio+=performance.now()-t;}};
 });
 await p.locator('#start').click();await p.waitForFunction(()=>window.g?.state==='playing'&&g.flightAwaiting==='launch'&&window.r?.earthAtlas);
 if(mobile)await p.locator('#flight-engage').tap();else await p.keyboard.press('ArrowUp');
 await p.waitForFunction(()=>g.flightAwaiting===null&&g.time>.15);
 // Controlled survival fixture leaves runtime HUD, audio, input, simulation, and renderer real.
 await p.evaluate(async()=>{
  const {spawnHostileCarrier}=await import('/hostile-carrier.mjs');const h=spawnHostileCarrier(g);
  Object.assign(h,{x:350,y:-430,baseX:350,baseY:-430});g.contactMission.sent=g.contactMission.sorties.length;
  for(let i=0;i<9;i++){const angle=i*Math.PI*2/9,e=g.spawnEnemy(i%3===0?'hunter':i%3===1?'gunner':'scout',g.player.x+Math.cos(angle)*310,g.player.y+Math.sin(angle)*310);Object.assign(e,{warning:0,entryDuration:0,fire:.5+i*.08,openingRaider:true});g.contactMission.raiders.push(e);}
  window.qa={sim:0,draw:0,audio:0};window.protect=()=>{g.player.invul=2;g.orbitalDock.hp=Math.max(80,g.orbitalDock.hp);};protect();
 });
 if(!mobile)await p.keyboard.down('ArrowRight');
 const cdp=trace?await ctx.newCDPSession(p):null;
 if(cdp)await cdp.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing,cc,viz,gpu,toplevel,disabled-by-default-devtools.timeline.frame',transferMode:'ReturnAsStream'});
 const result=await p.evaluate(async frames=>{
  const q=(xs,p)=>xs.slice().sort((a,b)=>a-b)[Math.ceil(xs.length*p)-1];
  const rows=[];let i=0,last=0,start=performance.now(),maxEnemies=0,maxNodes=0,initial=g.time;
  await new Promise((resolve,reject)=>{function frame(now){try{
   const dt=last?now-last:0;last=now;protect();
   if(i%20===0)g.explode(g.player.x+100,g.player.y-80,18,'#ffbe9a');
   if(i>=120)rows.push({dt,sim:qa.sim,draw:qa.draw,audio:qa.audio});
   qa.sim=qa.draw=qa.audio=0;maxEnemies=Math.max(maxEnemies,g.enemies.length);maxNodes=Math.max(maxNodes,a.nodes);
   if(g.state!=='playing')throw Error('Unexpected state '+g.state);
   if(++i<frames+120)requestAnimationFrame(frame);else resolve();
  }catch(e){reject(e);}}requestAnimationFrame(frame);});
  return {n:rows.length,p95:q(rows.map(x=>x.dt),.95),p99:q(rows.map(x=>x.dt),.99),max:Math.max(...rows.map(x=>x.dt)),over50:rows.filter(x=>x.dt>50).length,over100:rows.filter(x=>x.dt>100).length,simP95:q(rows.map(x=>x.sim),.95),drawP95:q(rows.map(x=>x.draw),.95),audioP95:q(rows.map(x=>x.audio),.95),wallSeconds:(performance.now()-start)/1000,simSeconds:g.time-initial,maxEnemies,maxNodes,state:g.state,sky:r.skyBackend,quality:r.budget.quality,audioContext:a.ctx?.state,canvas:[r.canvas.width,r.canvas.height],steering:g.steering};
 },frames);
 if(cdp){
  const completed=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));
  await cdp.send('Tracing.end');const {stream}=await completed;
  const fd=fs.openSync(path.join(out,viewport.width+'-trace.json'),'w');
  try{for(;;){const part=await cdp.send('IO.read',{handle:stream});fs.writeSync(fd,Buffer.from(part.data,part.base64Encoded?'base64':'utf8'));if(part.eof)break;}}finally{fs.closeSync(fd);await cdp.send('IO.close',{handle:stream});}
 }
 if(!mobile)await p.keyboard.up('ArrowRight');
 assert.deepEqual(result.canvas,[viewport.width,viewport.height]);assert.equal(result.audioContext,'running');assert.ok(result.simSeconds>5);assert.deepEqual(errors,[]);
 await p.screenshot({path:path.join(out,viewport.width+'-combat.png')});await p.locator('#pause').click();await p.waitForFunction(()=>g.state==='paused');const before=await p.evaluate(()=>g.time);await p.waitForTimeout(300);assert.equal(await p.evaluate(()=>g.time),before);await p.locator('#continue').click();await p.waitForFunction(t=>g.state==='playing'&&g.time>t,before);
 console.log(JSON.stringify({viewport,result,errors,pausedAndResumed:true}));fs.writeFileSync(path.join(out,viewport.width+'.json'),JSON.stringify({viewport,result,errors,pausedAndResumed:true},null,2));await ctx.close();
 }
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
