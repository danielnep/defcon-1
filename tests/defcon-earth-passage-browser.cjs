const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('dist'),out=process.env.QA_SCREENSHOTS||'/tmp/defcon-flight-bay';
fs.mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.mjs':'application/javascript','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!f.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'}).end(b));});
const intersects=(a,b)=>!!a&&!!b&&Math.min(a.x+a.width,b.x+b.width)>Math.max(a.x,b.x)&&Math.min(a.y+a.height,b.y+b.height)>Math.max(a.y,b.y);
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM});try{
 const c=await b.newContext({viewport:{width:800,height:360},hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const p=await c.newPage(),errors=[];p.on('pageerror',x=>errors.push(x.message));p.setDefaultTimeout(15000);
 await p.goto('http://127.0.0.1:'+server.address().port+'/?layout=mobile&reforma=1');
 await p.locator('#settings').tap();await p.locator('#modal-close').tap();
 await p.evaluate(async()=>{const {Game}=await import('/engine.mjs'),u=Game.prototype.update;Game.prototype.update=function(...a){window.qaBase=this;return u.apply(this,a);};});
 await p.locator('#start').tap();
 await p.waitForFunction(()=>window.qaBase?.flightAwaiting==='launch');
 const origin=await p.evaluate(async()=>{const g=window.qaBase,{dockLaunchPoint}=await import('/capital-mesh.mjs');return {spawn:dockLaunchPoint(g.orbitalDock),player:{x:g.player.x,y:g.player.y}};});
 assert.deepEqual(origin.spawn,origin.player);
 await p.screenshot({path:path.join(out,'base-orbital-800.png')});
 await p.locator('#flight-engage').tap();
 await p.waitForFunction(()=>document.querySelector('#mission-card-title')?.textContent==='Intruso confirmado');
 assert.match(await p.locator('#mission-card-copy').innerText(),/origem é desconhecida/i);
 const launchIntruder=()=>p.evaluate(async()=>{
  const g=window.qaBase,{earthPassageGate}=await import('/earth-passage.mjs');
  const gate=earthPassageGate(g);g.orbitalDock.combat=false;g.player.x=gate.x-800;g.player.y=gate.y-130;g.player.angle=Math.PI;g.player.vx=-100;g.player.vy=0;const e=g.spawnEnemy('scout',gate.x+88,gate.y);
  e.warning=0;e.earthDive=true;e.vx=-70;e.vy=0;window.qaDiver=e;
  return {gate,score:g.score,hp:g.player.hp,previous:g.earthPassage.breaches};
 });
 const initial=await launchIntruder();
 await p.screenshot({path:path.join(out,'corredor-800.png')});
 await p.waitForFunction(()=>!!window.qaDiver?.earthTransit&&!window.qaDiver.dead);
 assert.equal(await p.evaluate(()=>window.qaBase.earthPassage.breaches),initial.previous);
 await p.waitForFunction(v=>window.qaBase?.earthPassage?.breaches===v+1&&window.qaDiver?.dead,initial.previous);
 const after=await p.evaluate(()=>({score:window.qaBase.score,hp:window.qaBase.player.hp,hits:window.qaBase.earthPassage.breaches}));
 assert(after.score>=initial.score);assert.deepEqual(errors,[]);
 await p.screenshot({path:path.join(out,'impacto-terra-800.png')});
 console.log(JSON.stringify({initial,after,viewport:'800×360 toque emulado; fixture posiciona o invasor vivo com alas fora da prova de vazamento, que atravessa o corredor e chega à Terra em tempo real',errors}));
 for(const expected of [2,3]){
  await launchIntruder();
  await p.waitForFunction(n=>window.qaBase?.earthPassage?.breaches===n,expected);
  if(expected===2)assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('defcon1-reform-campaign-v1'))?.earthBreaches),2);
 }
 await p.waitForFunction(()=>document.querySelector('#modal-title')?.textContent.includes('Terra atingida'));
 assert.equal(await p.evaluate(()=>localStorage.getItem('defcon1-reform-campaign-v1')),null);
 assert.deepEqual(errors,[]);
 console.log('Três brechas exibiram derrota por Terra atingida e encerraram o save; ausência de punição em pontos validada isoladamente no teste unitário.');

}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
