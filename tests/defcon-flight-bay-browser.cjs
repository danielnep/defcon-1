const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('dist'),out=process.env.QA_SCREENSHOTS||'/tmp/defcon-flight-bay';
fs.mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.mjs':'application/javascript','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!f.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'}).end(b));});
const intersects=(a,b)=>!!a&&!!b&&Math.min(a.x+a.width,b.x+b.width)>Math.max(a.x,b.x)&&Math.min(a.y+a.height,b.y+b.height)>Math.max(a.y,b.y);
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM});try{
 for(const [w,h] of [[360,640],[800,360]])for(const reform of [false,true]){
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,serviceWorkers:'block'}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(11000);
  await p.goto('http://127.0.0.1:'+server.address().port+'/?layout=mobile'+(reform?'&reforma=1':''));
  await p.locator('#settings').tap();await p.locator('#modal-close').tap();
  await p.locator('#hangar').tap();
  const ids=p.locator('[data-ship]');
  assert.equal(await ids.count(),4);assert.equal(await p.locator('[data-ship] svg').count(),4);
  assert.equal(await p.locator('.hangar-engineering').getAttribute('open'),null);
  const bay=await p.locator('#modal>.panel').boundingBox();assert(bay.width>=w-2&&bay.height>=h-2,JSON.stringify(bay));
  for(const id of ['vanguard','lancer','cyclone','bastion'])assert(await p.locator('[data-ship="'+id+'"]').isVisible());
  await p.screenshot({path:path.join(out,'hangar-'+w+'-'+reform+'.png')});
  await p.locator('[data-ship=lancer]').tap();await p.locator('#use-ship').tap();
  assert.match(await p.locator('#hangar-go').innerText(),/LANÇA/);
  await p.locator('.hangar-engineering summary').tap();assert(await p.locator('[data-premium=boreal]').isVisible());await p.locator('#modal-close').tap();
  await p.evaluate(async()=>{const {Game}=await import('/engine.mjs');const tick=Game.prototype.update;Game.prototype.update=function(...a){window.qaFlightBay=this;return tick.apply(this,a);};});
  await p.locator('#start').tap();await p.locator('#flight-engage').tap();
  await p.waitForFunction(()=>!!window.qaFlightBay);
  await p.evaluate(()=>{window.qaFlightBay.unlockedPowers=3;window.qaFlightBay.arsenal='cable';});
  await p.waitForFunction(()=>!document.querySelector('#power-box').hidden);
  const hud=p.locator('#hud');
  assert(await p.locator('#hull-field').isVisible(),'casco invisível');
  assert.doesNotMatch(await p.locator('#power').innerText(),/· F/);assert.equal(await p.locator('#power-next').innerText(),'Trocar');
  assert(await p.locator('#orbital-minimap').isVisible(),'radar invisível');
  const center={x:w*.33,y:h*.35,width:w*.34,height:h*.30};
  for(const sel of ['#pulse','#dash','#cable-kit','#power-box','#orbital-minimap','#tactical-toggle','#pause']){
    const box=await p.locator(sel).boundingBox();assert(!intersects(box,center),sel+' invade centro '+JSON.stringify(box));
  }
  for(const sel of ['#flight-mission','#evolution-hud','#battle-readout','#wing-console'])assert(!await p.locator(sel).isVisible());
  await p.screenshot({path:path.join(out,'voo-'+w+'-'+reform+'.png')});
  await p.locator('#tactical-toggle').tap();assert.equal(await p.locator('#tactical-toggle').getAttribute('aria-pressed'),'true');
  if(!reform)assert(await p.locator('#flight-mission').isVisible());
  await p.locator('#tactical-toggle').tap();assert(!await p.locator('#flight-mission').isVisible());assert.deepEqual(errs,[]);
  console.log(w+'×'+h+' '+(reform?'reforma':'clássico')+': 4 silhuetas, equipamento e Oficina, centro livre, radar/casco, painel voluntário, zero erro JS.');
  await c.close();
 }
}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
