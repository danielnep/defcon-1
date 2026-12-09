const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=path.resolve(process.argv[2]),candidate=path.resolve('dist');
const out=path.resolve(process.argv[3]||'evidence/culling');fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/')return res.writeHead(200,{'Content-Type':'text/html'}).end('<canvas id="a"></canvas><canvas id="b"></canvas>');
 const [_,version,...segments]=u.pathname.split('/'),root=version==='base'?base:candidate,file=path.resolve(root,...segments);
 if(!file.startsWith(root+'/'))return res.writeHead(404).end();
 fs.readFile(file,(e,data)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':file.endsWith('.mjs')?'application/javascript':'application/octet-stream'}).end(data));
});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const p=await browser.newPage({viewport:{width:1280,height:900}});await p.goto('http://127.0.0.1:'+server.address().port+'/');
 const report=await p.evaluate(async()=>{
  const A=(await import('/base/render.mjs')).Renderer,B=(await import('/candidate/render.mjs')).Renderer;
  const results=[];
  for(const [w,h] of [[430,820],[1280,720]])for(const zoom of [.5,1,1.4])for(const shake of [-18,0,18]){
   const canvases=['a','b'].map(id=>document.getElementById(id));const rs=[A,B].map((R,i)=>new R(canvases[i]));let draws=[0,0];
   for(const [i,r] of rs.entries()){
    r.resize(w,h,1);r.camera={x:0,y:0,zoom};r.sceneShiftX=shake;r.sceneShiftY=-shake;
    const c=r.c;c.setTransform(1,0,0,1,0,0);c.fillStyle='#101426';c.fillRect(0,0,w,h);c.translate(w*.5,h*.56);c.scale(zoom,zoom);c.translate(-w*.5+shake,-h*.56-shake);
    const original=r.ship.bind(r);r.ship=(...args)=>{draws[i]++;return original(...args)};
    const es=[[-2000,0],[2000,0],[0,0],[-w*.55,0],[w*.55,0],[0,-h*.6],[0,h*.6]];
    for(const [index,[x,y]] of es.entries())r.escort({x,y,role:index%2?'assault':'guardian',angle:.4,hp:100,maxHp:100,invul:0,flash:.2,charges:2,chargeMax:3,beams:[{x:-x,y:-y,life:.15}]});
    r.drawRockLaser({time:1,rockLaser:{player:{charge:null},enemies:new Map(),beams:[{x:3000,y:3000,tx:4000,ty:4000,until:1.1,owner:'player'},{x:-2000,y:0,tx:2000,ty:0,until:1.1,owner:'player'}]}});
   }
   const a=rs[0].c.getImageData(0,0,w,h).data,b=rs[1].c.getImageData(0,0,w,h).data;
   let diff=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])diff++;
   results.push({w,h,zoom,shake,draws,differingChannels:diff});
  }
  return results;
 });
 fs.writeFileSync(path.join(out,'pixel-comparison.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({scenes:report.length,differences:report.reduce((n,r)=>n+r.differingChannels,0),baseDraws:report.reduce((n,r)=>n+r.draws[0],0),candidateDraws:report.reduce((n,r)=>n+r.draws[1],0)}));assert.ok(report.every(r=>r.differingChannels===0));assert.ok(report.some(r=>r.draws[1]<r.draws[0]));
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
