const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'dist'),out=path.resolve(process.argv[3]||'evidence/mobile-cockpit'),candidate=process.argv[4]!=='baseline';fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const [w,h] of [[360,640],[430,820],[640,360],[844,390]]){
 const context=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:true,isMobile:true,serviceWorkers:'block'}),p=await context.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{let seed=61211;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}});
 await p.goto('http://127.0.0.1:'+server.address().port+'/?layout=mobile');
 await p.evaluate(async()=>{const {Game}=await import('/engine.mjs');const update=Game.prototype.update;Game.prototype.update=function(...args){window.g=this;return update.apply(this,args)};window.frames=[];let last=0;function frame(t){if(last)frames.push(t-last);last=t;requestAnimationFrame(frame)}requestAnimationFrame(frame)});
 await p.locator('#start').tap();await p.waitForFunction(()=>g?.flightAwaiting==='launch');await p.locator('#flight-engage').tap();await p.waitForFunction(()=>g?.time>.4);
 await p.waitForFunction(()=>!document.querySelector('#mission-card').hidden);
 await p.screenshot({path:path.join(out,w+'-opening.png')});
 const idle=await p.locator('#wing-console').evaluate(e=>Number(getComputedStyle(e).opacity));
 const range=await p.locator('#wing-balance').boundingBox();const client=await context.newCDPSession(p);
 const x=Math.round(range.x+range.width/2),y=Math.round(range.y+range.height/2);
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:Math.round(range.y+5)}]});
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await p.waitForTimeout(350);const active=await p.locator('#wing-console').evaluate(e=>Number(getComputedStyle(e).opacity)),allocation=await p.evaluate(()=>g.orbitalDock.wingAttack);
 await p.screenshot({path:path.join(out,w+'-interaction.png')});
 await p.waitForTimeout(2300);const afterIdle=await p.locator('#wing-console').evaluate(e=>Number(getComputedStyle(e).opacity));
 // Fixture exercises simultaneous unlocked controls and real mission events, not a human victory.
 await p.evaluate(()=>{g.player.invul=999;g.unlockedPowers=2;g.powerReady=0;g.arsenal='cable';g.player.pulseCd=0;g.player.dashCd=0;g.superReward={id:'vespa',remaining:40};g.emit('shieldLow');});
 await p.waitForTimeout(250);
 const layout=await p.evaluate(()=>{
 const rect=id=>{const e=document.getElementById(id);if(!e||e.hidden||e.classList.contains('hidden')||getComputedStyle(e).display==='none'||getComputedStyle(e).visibility==='hidden')return null;const r=e.getBoundingClientRect();return r.width&&r.height?{id,x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height}:null};
 const ids=['orbital-minimap','flight-telemetry','flight-mission','evolution-hud','battle-readout','mobile-wave-indicator','wing-console','pause','field-manual','pulse','dash','cable-kit','power','power-next','mission-card','shield-alert','evolution-toast','banner'];
 const rs=ids.map(rect).filter(Boolean),overlaps=[];
 for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){const a=rs[i],b=rs[j];if(Math.min(a.r,b.r)-Math.max(a.x,b.x)>1&&Math.min(a.b,b.b)-Math.max(a.y,b.y)>1)overlaps.push([a.id,b.id]);}
 const critical=rs.filter(r=>r.x<innerWidth/2+28&&r.r>innerWidth/2-28&&r.y<innerHeight/2+28&&r.b>innerHeight/2-28).map(r=>r.id);
 const hits=[];for(const x of [.12,.5,.88])for(const y of [.82,.92])hits.push({x,y,id:document.elementFromPoint(innerWidth*x,innerHeight*y)?.id});
 const actionIds=['wing-balance','wing-strike','wing-guard','wing-recall','minimap-expand','pulse','dash','cable-kit','power','power-next','pause','field-manual'];
 const actions=actionIds.map(rect).filter(Boolean).map(r=>({...r,hit:document.getElementById(r.id).contains(document.elementFromPoint(r.x+r.w/2,r.y+r.h/2))}));
 const f=frames.slice(30).sort((a,b)=>a-b),q=p=>f[Math.floor((f.length-1)*p)];
 return {rs,overlaps,critical,hits,actions,p95:q(.95),p99:q(.99),samples:f.length};
 });
 await p.screenshot({path:path.join(out,w+'-combat.png')});
 const report={w,h,idle,active,afterIdle,allocation,...layout,errors};fs.writeFileSync(path.join(out,w+'.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({w,h,idle,active,afterIdle,allocation,overlaps:layout.overlaps,critical:layout.critical,hits:layout.hits,actions:layout.actions.map(a=>({id:a.id,w:a.w,h:a.h,hit:a.hit})),p95:layout.p95,p99:layout.p99,errors}));
 if(candidate){assert.deepEqual(errors,[]);assert.ok(active>.9&&idle<.65&&afterIdle<.65,'opacity states');assert.ok(allocation>50,'vertical slider changes real allocation');assert.deepEqual(layout.overlaps,[]);assert.deepEqual(layout.critical,[]);assert.ok(layout.hits.every(x=>x.id==='space'));assert.ok(layout.actions.every(x=>x.w>=44&&x.h>=44&&x.hit));}
 await context.close();
 }
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
