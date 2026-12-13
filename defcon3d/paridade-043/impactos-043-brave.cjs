const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const roots={antes:process.env.BASELINE,depois:process.env.CANDIDATE},m={'.html':'text/html','.mjs':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.ogg':'audio/ogg','.svg':'image/svg+xml'};
const srv=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost').pathname,p=u.match(/^\/(antes|depois)\/(.*)$/);
 if(!p)return res.writeHead(404).end();
 const dir=roots[p[1]],f=path.resolve(dir,p[2]||'index.html');
 if(!f.startsWith(dir+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Cache-Control':'no-store','Content-Type':m[path.extname(f)]||'application/octet-stream'});
 if(p[2]==='app.mjs')return res.end(fs.readFileSync(f,'utf8')+`\nwindow.fixtureMetal043=(material)=>{
   const green=game.player; game.state='paused';
   renderer.contactBursts.reset();
   renderer.contactBursts.accept(game,{material,x:green.x+48,y:green.y-35,nx:0,ny:1});
   renderer.draw(game,0);
 };`);
 fs.createReadStream(f).pipe(res);
});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
 for(const viewport of [{width:800,height:360},{width:390,height:720}]){
  for(const reducedMotion of ['no-preference','reduce']){
   const seen={};
   for(const ver of ['antes','depois']){
    const c=await b.newContext({viewport,reducedMotion,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+srv.address().port+'/'+ver+'/?qa=1&layout=mobile');await p.locator('#start').tap();await p.locator('#flight-engage').tap();await p.waitForFunction(()=>readCockpitQA().playing&&readCockpitQA().time>.22);
    const hashes=await p.evaluate(async (reduced)=>{
     const {ContactBursts}=await import('./impact-visual.mjs'), hashes={};
     for(const material of ['metal','stone','shield','hull']){
      const canvas=document.createElement('canvas');canvas.width=210;canvas.height=210;
      const scan=new ContactBursts(),g={time:5};scan.accept(g,{material,x:95,y:99,nx:0,ny:1});g.time+=.06;
      const commands=[];
      const c=canvas.getContext('2d');
      const proxy=new Proxy(c,{get(x,k){const v=x[k];if(typeof v!=='function')return v;
       return (...args)=>{commands.push([k,...args]);return v.apply(x,args);};},
       set(x,k,v){commands.push([k,v]);x[k]=v;return true;}});
      scan.draw({c:proxy,pos:(x,y)=>({x,y}),visible:()=>true},g,reduced);
      const data=canvas.getContext('2d').getImageData(0,0,210,210).data;
      let h=2166136261,coverage=0;for(let i=0;i<data.length;i++){h=Math.imul(h^data[i],16777619);if(i%4===3&&data[i])coverage++;}
      hashes[material]={commands:JSON.stringify(commands),coverage,h};
     }return hashes;
    },reducedMotion==='reduce');
    seen[ver]=hashes;
    const hud=()=>p.locator('#orbital-minimap').isVisible();
    assert(await hud()); const pre=await p.evaluate(()=>readCockpitQA());
    await p.keyboard.press('Space');await p.waitForFunction(()=>readCockpitQA().dash>0);
    const post=await p.evaluate(()=>readCockpitQA());assert(post.boostCharge<pre.boostCharge);assert(await hud());
    await p.evaluate(()=>fixtureMetal043('metal'));await p.screenshot({path:path.join(process.env.QA_DIR,'metal-'+ver+'-'+viewport.width+'-'+reducedMotion+'.png')});
    assert.deepEqual(errors,[]);await c.close();
   }
   assert.notEqual(seen.antes.metal.commands,seen.depois.metal.commands); for(const x of ['stone','shield','hull'])assert.equal(seen.antes[x].commands,seen.depois[x].commands);for(const ver of ['antes','depois'])for(const x of Object.keys(seen[ver])){const t=seen[ver][x];t.commandCount=JSON.parse(t.commands).length;delete t.commands;} 
   console.log(JSON.stringify({viewport,reducedMotion,seen,fixtureOnlyContact:true,impulseAndRadarReal:true,errors:[]}));
  }
 }
}finally{await b.close();srv.close();}})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});
