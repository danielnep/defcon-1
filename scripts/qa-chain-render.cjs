const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve('dist'),base=path.resolve(process.argv[2],'dist'),output=process.argv[3];
const original=fs.readFileSync(path.join(base,'render.mjs'),'utf8').split('\n').find(l=>l.includes('for(const link of game.chainLinks)'));
assert.ok(original);
// Execute the exact pre-refactor loop, not an approximation.
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname==='/')return res.writeHead(200,{'Content-Type':'text/html'}).end('<body></body>');const f=path.resolve(root,'.'+u.pathname);if(!f.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':'application/javascript'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const p=await browser.newPage();await p.goto('http://127.0.0.1:'+server.address().port+'/');const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const report=await p.evaluate(async original=>{
  const {Renderer}=await import('/render.mjs'),old=new Function('game','const c=this.c;'+original),rows=[];
  for(const [w,h] of [[430,820],[1280,720]])for(const zoom of [.5,1,1.4])for(const shake of [-18,0,18])for(const effects of [true,false]){
   const rs=[0,1].map(()=>{const r=new Renderer(document.createElement('canvas'));r.resize(w,h,1);r.camera={x:0,y:0,zoom};r.sceneShiftX=shake;r.sceneShiftY=-shake;r.effects=effects;return r;});
   const links=[];for(let i=0;i<56;i++)links.push({x:-2500-i*10,y:2000,tx:-2400-i*10,ty:2050,life:.1,total:.22});
   for(const [x,y,tx,ty] of [[0,0,80,60],[-w/2/zoom-5,0,-w/2/zoom+30,40],[w/2/zoom+20,0,w/2/zoom+50,30],[0,-h*.56/zoom-12,30,-h*.56/zoom+15],[-2000,0,2000,0],[0,-2000,0,2000],[w/2/zoom+60,40,w/2/zoom+90,60],[w/2/zoom-10,0,w/2/zoom+30,40]])links.push({x,y,tx,ty,life:.12,total:.22});
   const game={chainLinks:links},counts=[0,0];
   for(const [i,r] of rs.entries()){
    const c=r.c,stroke=c.stroke.bind(c);c.stroke=(...a)=>{counts[i]++;return stroke(...a);};
    c.setTransform(1,0,0,1,0,0);c.fillStyle='#101426';c.fillRect(0,0,w,h);c.translate(w*.5,h*.56);c.scale(zoom,zoom);c.translate(-w*.5+shake,-h*.56-shake);
    if(i===0)old.call(r,game);else r.drawChainLinks(game);
   }
   const [a,b]=rs.map(r=>r.c.getImageData(0,0,w,h).data);let diff=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])diff++;
   rows.push({w,h,zoom,shake,effects,counts,differingChannels:diff});
  }return rows;
 },original);
 if(output)fs.writeFileSync(output,JSON.stringify(report,null,2));
 assert.ok(report.every(r=>r.differingChannels===0));assert.deepEqual(errors,[]);
 console.log(JSON.stringify({scenes:report.length,baseStrokes:report.reduce((n,r)=>n+r.counts[0],0),candidateStrokes:report.reduce((n,r)=>n+r.counts[1],0),differingChannels:report.reduce((n,r)=>n+r.differingChannels,0),errors}));
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
