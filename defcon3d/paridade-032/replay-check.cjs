const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const lab=process.env.LAB,root=path.join(lab,'replay','dist'),out=path.join(lab,'evidencia');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.json':'application/json'};
const s=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+u);if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res);});
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
(async()=>{await new Promise(x=>s.listen(0,'127.0.0.1',x));const origin='http://127.0.0.1:'+s.address().port;
 const browser=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 for(const v of [{width:800,height:360},{width:390,height:720}]){
  const trace=fs.readFileSync(path.join(out,v.width+'-trace.json')),a=JSON.parse(trace),c=await browser.newContext({viewport:v,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),errors=[];
  p.on('pageerror',err=>errors.push(err.message));p.setDefaultTimeout(20000);
  const served=p.waitForResponse(r=>r.url().endsWith('/'+v.width+'-trace.json'));
  await p.goto(origin+'/experimento/replay.html');
  const got=await served;assert.equal(hash(await got.body()),hash(trace));assert.equal(got.status(),200);
  await p.waitForFunction(()=>window.replayLab?.frames===24);
  const proof=[];
  for(const j of a.samples){
   const f=a.frames[j],draw=await p.evaluate(i=>window.replayLab.show(i),j);
   const want=1+!!f.base+!!f.mother+!!f.gate+['enemies','friends','rocks','shots','hostile','particles'].reduce((n,k)=>n+f[k].items.length,0);
   assert.equal(draw.visible,want);assert(draw.calls>0&&draw.triangles>2000,JSON.stringify({j,draw}));
   assert.equal(await p.locator('#wave').textContent(),f.overlays.wave);
   assert.equal(await p.locator('#alert').textContent(),f.overlays.alert);
   assert.equal(await p.locator('#life').textContent(),'CASCO '+f.overlays.hull);
   const overlay=await p.evaluate(i=>window.replayLab.overlay(i),j);
   assert.deepEqual(overlay,[v.width,v.height]);
   await p.screenshot({path:path.join(out,v.width+'-webgl-hud-'+j+'.png')});
   proof.push({j,t:f.t,want,draw,baselineCapture:fs.existsSync(path.join(out,v.width+'-canvas-'+j+'.png'))});
  }
  const meta=await p.evaluate(()=>window.replayLab.meta);assert.equal(meta.frames,24);assert.equal(meta.totalDropped,0);
  const cost=await p.evaluate(()=>window.replayLab.cost());assert.deepEqual(errors,[]);
  const base=a.submission.flatMap(x=>x.ms).sort((x,y)=>x-y);
  console.log(JSON.stringify({v,sourceSha:hash(trace),meta,proof,cost,canvasCpu:{n:base.length,p50:base[Math.floor(.5*base.length)],p95:base[Math.floor(.95*base.length)],unit:'CPU submission on frozen frames only'},errors}));
  await c.close();
 }
 }finally{await browser.close();s.close();}
})().catch(e=>{console.error(e);process.exitCode=1;s.close();});
