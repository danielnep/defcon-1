const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||process.cwd(),'dist'),out=path.resolve(process.argv[3]||'/tmp/defcon-wing-qa'),candidate=process.argv[4]==='candidate';fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const [viewport,mobile] of [[{width:430,height:820},true],[{width:820,height:430},true],[{width:360,height:640},true],[{width:640,height:360},true],[{width:1280,height:720},false]]){
 const ctx=await b.newContext({viewport,deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+server.address().port+'/?layout='+(mobile?'mobile':'desktop'));
 await p.evaluate(async()=>{const {Game}=await import('/engine.mjs');const update=Game.prototype.update;Game.prototype.update=function(...a){window.g=this;return update.apply(this,a);};});
 await p.locator('#start').click();if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').click();await p.waitForFunction(()=>window.g?.state==='playing');
 await p.evaluate(async()=>{const {updateDock}=await import('/orbital-defense.mjs');g.stageTime=14;g.time=14;Object.assign(g.player,{x:g.orbitalDock.x,y:g.orbitalDock.y-100,invul:30});updateDock(g,0);updateDock(g,0);});
 await p.waitForFunction(()=>g.orbitalDock.wings.length===2);
 const rects=await p.evaluate(()=>{const rect=id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom,right:r.right,visible:!!r.width&&!!r.height&&getComputedStyle(e).display!=='none'};};return {mode:getComputedStyle(document.querySelector('#wing-balance')).writingMode,range:rect('wing-balance'),panel:rect('wing-console'),radar:rect('orbital-minimap'),dash:rect('dash'),guard:rect('wing-guard'),strike:rect('wing-strike'),recall:rect('wing-recall')};});
 await p.screenshot({path:path.join(out,viewport.width+'x'+viewport.height+'.png')});
 if(candidate){
  assert.match(rects.mode,/^vertical/);assert.ok(rects.range.h>rects.range.w);
  assert.ok(rects.range.w>=48&&rects.guard.w>=48&&rects.guard.h>=48&&rects.strike.w>=48&&rects.strike.h>=48);
  const overlap=(a,b)=>Math.min(a.right,b.right)>Math.max(a.x,b.x)&&Math.min(a.bottom,b.bottom)>Math.max(a.y,b.y);
  assert.ok(!overlap(rects.panel,rects.radar),'radar overlaps wing control');
  assert.ok(!overlap(rects.panel,rects.dash),'dash overlaps wing control');
  assert.ok(rects.panel.x>=0&&rects.panel.right<=viewport.width&&rects.panel.bottom<=viewport.height);
  const range=p.locator('#wing-balance'),box=await range.boundingBox();
  if(mobile)await p.touchscreen.tap(box.x+box.width/2,box.y+5);else await p.mouse.click(box.x+box.width/2,box.y+5);
  await p.waitForFunction(()=>g.orbitalDock.wingAttack>=80);
  await p.waitForFunction(()=>g.orbitalDock.wings.every(w=>w.assignment==='strike'));
  if(mobile)await p.touchscreen.tap(box.x+box.width/2,box.y+box.height-5);else await p.mouse.click(box.x+box.width/2,box.y+box.height-5);
  await p.waitForFunction(()=>g.orbitalDock.wingAttack<=20);
  await p.waitForFunction(()=>g.orbitalDock.wings.every(w=>w.assignment==='guard'));
  await p.locator('canvas').first().evaluate(e=>document.activeElement?.blur());
  const prior=await p.evaluate(()=>g.orbitalDock.wingAttack);
  await p.keyboard.press('k');await p.waitForFunction(v=>g.orbitalDock.wingAttack===Math.min(100,v+10),prior);
  await p.keyboard.press('j');await p.waitForFunction(v=>g.orbitalDock.wingAttack===v,prior);
  assert.equal(await p.locator('#wing-balance').getAttribute('aria-valuenow'),null);
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({viewport,mobile,...rects,errors}));await ctx.close();
}}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
