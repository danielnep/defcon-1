const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('dist'),out=path.resolve('evidence/f02-preserve-effects');fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+u.pathname);if(u.pathname==='/')return res.writeHead(200,{'Content-Type':'text/html'}).end('<body style="margin:0;background:#000"></body>');if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':p.endsWith('.mjs')?'application/javascript':p.endsWith('.png')?'image/png':'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const [w,h] of [[430,820],[844,390],[1280,720]]){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,reducedMotion:'no-preference'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.address().port+'/');
 const report=await p.evaluate(async({w,h})=>{const {Game}=await import('/engine.mjs'),{Renderer}=await import('/render.mjs');const results=[];
 for(const degraded of [false,true]){
  document.body.innerHTML='';const canvas=document.createElement('canvas');document.body.append(canvas);
  let seed=51;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const g=new Game({mode:'flight',random:rng,worldSeed:'fx-51'}),r=new Renderer(canvas);r.resize(w,h,1);g.resize(w,h);
  g.time=25;g.state='playing';g.flightAwaiting=null;g.playerLaunch=false;g.asteroids=[];g.enemies=[];g.escorts=[];Object.assign(g.player,{x:0,y:0,vx:0,vy:0,angle:0,turnRate:0,invul:0,shieldFlash:0});
  if(degraded)for(let i=0;i<450;i++)r.observeFrame(33,true);
  g.particles=[];g.rings=[];g.explode(40,40,90,'#ffc999');
  r.rockFragments.accept({type:'rock:break',rockId:'fx-51',r:40,x:-50,y:-45});
  r.contactBursts.accept(g,{x:50,y:-40,nx:1,ny:0,material:'mineral'});
  r.shipDestruction.accept({type:'hiveDown',x:-80,y:50,blast:{r:65}});r.shipDestruction.items[0].age=.5;
  const particles=g.particles.filter(x=>x.presentation!=='ship'),calls={game:0,rock:0};const orig=r.particle.bind(r);
  r.particle=function(f){if(particles.includes(f))calls.game++;if(f.kind==='asteroid-fragment')calls.rock++;return orig(f);};
  g.time+=.1;r.draw(g,0);
  results.push({quality:r.budget.quality,dpr:r.dpr,calls,population:particles.length,fragments:r.rockFragments.items.length,center:r.screen(r.pos(g.player.x,g.player.y)),image:canvas.toDataURL('image/png').split(',')[1]});
 }
 return results;},{w,h});
 for(const [i,r] of report.entries()){fs.writeFileSync(path.join(out,w+'-'+(i?'degraded':'full')+'.png'),Buffer.from(r.image,'base64'));delete r.image;assert.equal(r.calls.game,r.population);assert.equal(r.calls.rock,r.fragments);assert.ok(r.calls.game>0&&r.calls.rock>0);}
 assert.equal(report[0].quality,1);assert.equal(report[1].quality,.65);assert.deepEqual(report[0].calls,report[1].calls);assert.deepEqual(report[0].center,{x:w/2,y:h/2});assert.deepEqual(report[1].center,{x:w/2,y:h/2});assert.deepEqual(errors,[]);
 console.log(JSON.stringify({w,h,report,errors}));fs.writeFileSync(path.join(out,w+'.json'),JSON.stringify({w,h,report,errors},null,2));await p.close();
}}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
