const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const a=path.resolve(process.argv[2],'dist'),b=path.resolve(process.argv[3],'dist');
const cacheKey=root=>fs.readFileSync(path.join(root,'sw.js'),'utf8').match(/const CACHE='([^']+)'/)[1];
const oldKey=cacheKey(a),newKey=cacheKey(b);assert.notEqual(oldKey,newKey);
const crypto=require('node:crypto'),digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const oldHash=digest(fs.readFileSync(path.join(a,'app.mjs'))),newHash=digest(fs.readFileSync(path.join(b,'app.mjs')));assert.notEqual(oldHash,newHash);
let root=a,fail=false,failed=0;
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
 if(!p.startsWith(root+'/'))return res.writeHead(404).end();
 res.setHeader('Cache-Control','no-store');
 if(fail&&u.pathname==='/engine.mjs'){failed++;return res.writeHead(503).end('Interrupted update');}
 fs.readFile(p,(e,data)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(data));
});
async function fly(p){
 await p.evaluate(async()=>{const {Game}=await import('/engine.mjs');const update=Game.prototype.update;Game.prototype.update=function(...a){window.g=this;return update.apply(this,a);};});
 await p.locator('#start').click();
 await p.waitForFunction(()=>window.g?.state==='playing'||document.querySelector('#resume-run')?.getBoundingClientRect().width>0);
 const resume=p.locator('#resume-run');if(await resume.isVisible())await resume.click();
 await p.waitForFunction(()=>window.g?.state==='playing');
 if(await p.evaluate(()=>!!g.flightAwaiting)){
  if(await p.evaluate(()=>document.documentElement.dataset.layout==='mobile'))await p.locator('#flight-engage').tap();
  else await p.keyboard.press('ArrowUp');
 }
 await p.waitForFunction(()=>window.g?.state==='playing'&&!g.flightAwaiting&&g.time>1);
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const ctx=await browser.newContext({viewport:{width:430,height:820},hasTouch:true,isMobile:true,serviceWorkers:'allow'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+server.address().port+'/?layout=mobile');
  await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  assert.ok((await p.evaluate(()=>caches.keys())).includes(oldKey));
  await p.evaluate(()=>localStorage.setItem('qa-release-preservation','persist-across-update'));
  root=b;fail=true;
  // Observe the actual installing worker until the deliberately failed install becomes redundant.
  const outcome=await p.evaluate(async()=>{
   const reg=await navigator.serviceWorker.register('./sw.js?qa=next',{updateViaCache:'none'});
   const w=reg.installing;
   if(!w)throw Error('No installing worker');
   return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('failed update did not settle')),15000);
    const observe=()=>{if(w.state==='redundant'||w.state==='activated'){clearTimeout(timer);resolve(w.state);}};
    w.addEventListener('statechange',observe);observe();
   });
  });
  assert.equal(outcome,'redundant');assert.ok(failed>0);
  const before=await p.evaluate(async()=>({source:await (await fetch('./app.mjs')).text(),keys:await caches.keys()}));
  assert.ok(before.keys.includes(oldKey));assert.equal(digest(before.source),oldHash);
  await ctx.setOffline(true);await p.reload({waitUntil:'domcontentloaded'});await fly(p);
  assert.ok(await p.locator('#hud').isVisible());console.log('Old revision offline flight verified');
  await ctx.setOffline(false);fail=false;
  await p.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js?qa=retry',{updateViaCache:'none'});});
  await p.waitForFunction(async key=>(await caches.keys()).includes(key)&&!((await caches.keys()).some(k=>k.startsWith('defcon1-')&&k!==key)),newKey,{timeout:25000});
  await p.waitForFunction(async expected=>{const source=await (await fetch('./app.mjs')).text();const bytes=new TextEncoder().encode(source),h=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('')===expected;},newHash,{timeout:15000});
  await ctx.setOffline(true);await p.reload({waitUntil:'domcontentloaded'});
  await fly(p);
  assert.equal(await p.evaluate(()=>localStorage.getItem('qa-release-preservation')),'persist-across-update');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({oldKey,newKey,failedInstall:outcome,failedRequests:failed,oldOfflinePlayable:true,newOfflinePlayable:true,localStoragePreserved:true,oldHash,newHash,errors}));
  await ctx.close();
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
