const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=process.env.DEFCON_RUNTIME, previous=process.env.DEFCON_BEFORE;
const mime={'.html':'text/html; charset=utf-8','.mjs':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
const srv=http.createServer((req,res)=>{
 const uri=new URL(req.url,'http://localhost').pathname;
 const isBefore=uri.startsWith('/antes/'),dir=isBefore?previous:root;
 const name=uri.replace(/^\/(antes|depois)\//,'/');
 const file=path.resolve(dir,'.'+(name==='/'?'/index.html':name));
 if(!file.startsWith(dir+'/')||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const results=[];
 try{for(const v of [{width:800,height:360},{width:390,height:720}]){
  for(const version of ['depois']){
   const c=await browser.newContext({viewport:v,isMobile:true,hasTouch:true,serviceWorkers:'block'});
   const p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));p.setDefaultTimeout(15000);
   await p.goto('http://127.0.0.1:'+srv.address().port+'/'+version+'/?qa=1&layout=mobile');
   await p.locator('#hangar').tap();
   const hangar=p.locator('#modal[data-kind=hangar]');
   const rack=hangar.locator('.hull-rack-options button'); assert.equal(await rack.count(),12);
   const result=await p.evaluate(async ()=>{
    const {drawFighterVolume}=await import('./ship-volume.mjs');
    const {variants}=await import('./hangar-blueprint.mjs');
    const out=[];for(const hull of variants){
     const c=document.createElement('canvas');c.width=c.height=340;const g=c.getContext('2d');g.translate(170,170);
     if(!drawFighterVolume(g,100,'player',0,{shape:hull.id}))throw Error('WebGL não desenhou '+hull.id);
     const bytes=g.getImageData(0,0,340,340).data;let count=0,key=2166136261;
     for(let k=3;k<bytes.length;k+=4){const alpha=bytes[k];if(alpha>95)count++;key=Math.imul(key^(alpha>95?1:0),16777619);}
     out.push({id:hull.id,count,silhouette:key});
    }return out;
   });
   assert(new Set(result.map(x=>x.silhouette)).size===10);assert(result.every(x=>x.count>1000));
   await rack.filter({hasText:/^Meridiano$/}).tap();assert.equal(await hangar.locator('#hull-rack-choice').innerText(),'Meridiano');
   await rack.filter({hasText:/^Zéfiro$/}).tap();assert.equal(await hangar.locator('#hull-rack-choice').innerText(),'Zéfiro');
   await hangar.locator('.fleet-view').scrollIntoViewIfNeeded();
   await p.screenshot({path:path.join(process.env.QA_DIR,'volume-027-'+v.width+'.png')});
   await hangar.locator('#hangar-go').tap();
   if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').tap();
   await p.waitForFunction(()=>{const g=readCockpitQA();return g.playing&&g.time>.5&&g.ship==='player';});
   await p.reload();await p.locator('#hangar').tap();assert.equal(await hangar.locator('#hull-rack-choice').innerText(),'Zéfiro');
   assert.deepEqual(err,[]);results.push({v,result,selected:'zefero',flight:true,saved:true,err});
   await c.close();
  }
 }}finally{await browser.close();srv.close();}
 console.log(JSON.stringify(results));
})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});