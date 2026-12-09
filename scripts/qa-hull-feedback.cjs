const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||process.cwd(),'dist'),out=path.resolve(process.argv[3]||'/tmp/defcon-camera-qa'),candidate=process.argv[4]==='candidate';fs.mkdirSync(out,{recursive:true});
const mime={'.mjs':'application/javascript','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname==='/bench'){res.setHeader('Content-Type','text/html');return res.end('<body style="margin:0;background:#080c18"><canvas id="sky" style="position:absolute;inset:0;width:100%;height:100%;z-index:0"></canvas><canvas id="c" style="position:absolute;inset:0;width:100%;height:100%;z-index:1"></canvas></body>');}const p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const viewport of [{width:430,height:820},{width:1280,height:720}]){
  const p=await browser.newPage({viewport,deviceScaleFactor:1}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+server.address().port+'/bench');
  const results=await p.evaluate(async()=>{
   const {Game}=await import('/engine.mjs'),{Renderer}=await import('/render.mjs');
   const rows=[];
   for(const ship of ['vanguard','lancer','cyclone','bastion']){
    const g=new Game({mode:'flight',ship,random:()=>.51}),r=new Renderer(document.querySelector('#c'),{sky2dCanvas:document.querySelector('#sky')});
    g.resize(innerWidth,innerHeight);r.resize(innerWidth,innerHeight,1);r.applyRenderBudget();g.asteroids=[];g.enemies=[];g.escorts=[];g.time=6;
    Object.assign(g.player,{x:0,y:0,vx:215,vy:0,angle:0,turnRate:0,invul:0});Object.assign(g.orbitalDock,{x:4000,y:4000});
    r.camera={x:0,y:0,zoom:1.22};
    const frame=()=>{r.draw(g,0);const q=r.screen(r.pos(g.player.x,g.player.y)),d=r.dpr;const x=Math.round(q.x*d)-28,y=Math.round(q.y*d)-28;
     return [...r.c.getImageData(x,y,56,56).data];};
    const quiet=()=>{g.particles=[];g.rings=[];g.damageImpact=null;g.flash=0;g.shake=0;g.player.shieldFlash=0;g.player.invul=0;};
    const clean=frame();
    g.hurt(10,'bullet',{x:120,y:0});quiet();const shield=frame();const hpBefore=g.player.hp;
    g.player.shield=0;g.hurt(12,'bullet',{x:120,y:0});quiet();const light=frame(),hpLight=g.player.hp;
    g.hurt(22,'bullet',{x:-120,y:0});quiet();const severe=frame(),hpSevere=g.player.hp;
    g.player.hp=g.player.maxHp;quiet();const repaired=frame();
    const diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a.slice(i,i+4).some((v,j)=>v!==b[i+j]))n++;return n;};
    rows.push({ship,hpBefore,hpLight,hpSevere,shield:diff(clean,shield),light:diff(clean,light),severe:diff(clean,severe),repaired:diff(clean,repaired)});
    if(ship==='bastion'){g.player.hp=hpSevere;frame();}
   }return rows;
  });
  await p.screenshot({path:path.join(out,viewport.width+'x'+viewport.height+'-severe.png')});
  for(const r of results){assert.equal(r.hpBefore,78);assert.ok(r.hpLight<78&&r.hpSevere<r.hpLight&&r.hpSevere>0);assert.equal(r.shield,0);assert.equal(r.repaired,0);if(candidate){assert.ok(r.light>0);assert.ok(r.severe>r.light);}else{assert.equal(r.light,0);}}
  assert.deepEqual(errors,[]);console.log(JSON.stringify({viewport,results,errors}));await p.close();
 }
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
