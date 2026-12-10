const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('dist'),out=path.resolve('evidence/battle-hud');fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
 if(!p.startsWith(root+'/')){res.writeHead(404).end();return;}
 fs.readFile(p,(err,buf)=>{if(err)res.writeHead(404).end();else res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(buf);});
});

(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const [w,h,mobile] of [[360,640,true],[430,820,true],[640,360,true],[844,390,true],[1280,720,false]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+server.address().port+'/?layout='+(mobile?'mobile':'desktop'));
 await p.evaluate(async()=>{const {Game}=await import('/engine.mjs');const update=Game.prototype.update;Game.prototype.update=function(...args){window.g=this;return update.apply(this,args)};});
 await p.locator('#start').click();await p.waitForFunction(()=>window.g?.flightAwaiting==='launch');
 if(mobile)await p.locator('#flight-engage').tap();else await p.keyboard.press('ArrowUp');
 await p.waitForFunction(()=>g.flightAwaiting===null&&g.time>.15);
 await p.evaluate(()=>{g.superReward={id:'vespa',remaining:48.9};g.player.invul=999;});
 await p.waitForFunction(()=>document.getElementById('battle-prize-name').textContent==='FERRÃO TURBO'&&document.getElementById('battle-readout').hidden===false);
 await p.waitForTimeout(130);
 const report=await p.evaluate(()=>{
  const ids=['battle-readout','flight-mission','evolution-hud','orbital-minimap','wing-console','desktop-commands','pulse','dash','flight-engage'];
  const rect=id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();return {id,x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom,visible:r.width>0&&r.height>0&&getComputedStyle(e).display!=='none'};};
  const geometry=ids.map(rect);const a=geometry[0],overlap=b=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y));
  const touching=geometry.filter(q=>q.id!==a.id&&q.visible&&overlap(q)>1).map(q=>({id:q.id,area:overlap(q)}));
  const threshold=innerHeight*(innerWidth>innerHeight?.68:innerHeight<=720?.69:.62);
  const hits=[];for(const x of [innerWidth*.12,innerWidth*.5,innerWidth*.88])for(const y of [threshold+8,innerHeight*.85])hits.push({x,y,id:document.elementFromPoint(x,y)?.id});
  return {geometry,touching,threshold,underSteering:a.bottom>threshold,hits,phase:document.getElementById('battle-phase').textContent,
   wave:document.getElementById('battle-wave').textContent,hostiles:document.getElementById('battle-hostiles').textContent,
   bonus:document.getElementById('battle-prize-name').textContent,timer:document.getElementById('battle-prize-time').textContent};
 });
 await p.screenshot({path:path.join(out,w+'.png')});fs.writeFileSync(path.join(out,w+'.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify({w,h,mobile,...report,errors}));
 const critical=await p.evaluate(()=>{
  const item=document.getElementById('battle-capital');item.hidden=false;document.getElementById('battle-readout').classList.add('capital-visible');
  const ids=['battle-readout','pulse','dash','orbital-minimap','wing-console'];
  const q=id=>document.getElementById(id).getBoundingClientRect(),a=q(ids[0]),control=ids.slice(1).map(id=>({id,r:q(id)}));
  const overlap=b=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
  const threshold=innerHeight*(innerWidth>innerHeight?.68:innerHeight<=720?.69:.62);
  return {bottom:a.bottom,threshold,overlap:control.filter(x=>overlap(x.r)>1).map(x=>x.id),scroll:document.getElementById('battle-readout').scrollWidth,width:document.getElementById('battle-readout').clientWidth};
 });
 console.log('CRITICAL',JSON.stringify({w,critical}));
 assert.ok(critical.bottom<=critical.threshold+.5,JSON.stringify({w,critical}));
 assert.deepEqual(critical.overlap,[],JSON.stringify({w,critical}));
 assert.ok(critical.scroll<=critical.width+1,JSON.stringify({w,critical}));
 assert.equal(report.bonus,'FERRÃO TURBO');assert.equal(report.phase,'RESGATE');
 assert.ok(!report.touching.length,JSON.stringify(report.touching));assert.ok(!report.underSteering,JSON.stringify(report.geometry[0]));
 assert.deepEqual(errors,[]);await ctx.close();
 }
}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
