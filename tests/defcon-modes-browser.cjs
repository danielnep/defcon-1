const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('dist'),out=process.env.QA_SCREENSHOTS||'/tmp/defcon-flight-bay';
fs.mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.mjs':'application/javascript','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!f.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'}).end(b));});
const intersects=(a,b)=>!!a&&!!b&&Math.min(a.x+a.width,b.x+b.width)>Math.max(a.x,b.x)&&Math.min(a.y+a.height,b.y+b.height)>Math.max(a.y,b.y);
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM});try{
 for(const [mode,id] of [['duel','duel-mode'],['endless','endless-mode'],['flight','flight-mode']]){
  const c=await b.newContext({viewport:{width:800,height:360},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+server.address().port+'/?layout=mobile&reforma=1');
  await p.locator('#settings').tap();await p.locator('#modal-close').tap();
  await p.evaluate(async()=>{const {Game}=await import('/engine.mjs'),old=Game.prototype.update;Game.prototype.update=function(...a){window.qaModes=this;return old.apply(this,a);};});
  await p.locator('#'+id).tap();
  await p.locator('#start').tap();await p.locator('#flight-engage').tap();
  await p.waitForFunction(m=>window.qaModes?.mode===m&&window.qaModes?.time>=5,mode);
  const snap=await p.evaluate(()=>{const g=window.qaModes;return {mode:g.mode,hostis:g.enemies.filter(x=>!x.dead).length,reforma:g.reform,passagem:!!g.earthPassage};});
  if(mode==='duel')assert.equal(snap.hostis,1);
  if(mode==='endless')assert(snap.hostis>0);
  if(mode==='flight'){assert.equal(snap.hostis,0);assert.match(await p.locator('#survey-status').innerText(),/VOO LIVRE/);}
  assert.equal(snap.passagem,false);assert.deepEqual(errors,[]);
  console.log(JSON.stringify(snap));
  await c.close();
 }
}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
