const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('dist'),out=path.resolve('evidence/browser');fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const viewport of [{width:430,height:820},{width:1280,height:720}]){
 const mobile=viewport.width<500,ctx=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+server.address().port+'/?layout='+(mobile?'mobile':'desktop'));
 await p.evaluate(async()=>{const {Game}=await import('/engine.mjs');const {Renderer}=await import('/render.mjs');const u=Game.prototype.update,d=Renderer.prototype.draw;Game.prototype.update=function(...a){window.g=this;return u.apply(this,a)};Renderer.prototype.draw=function(...a){window.r=this;return d.apply(this,a)};});
 await p.locator('#flight-mode').click();await p.locator('#start').click();if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').click();await p.waitForFunction(()=>window.g?.state==='playing'&&window.r?.earthAtlas);
 const initial=await p.evaluate(()=>({total:g.asteroids.length,hard:g.asteroids.filter(x=>x.r>=30).length}));assert.equal(initial.hard,0);
 // Control only scheduler time and seed to reproduce admission deterministically.
 const admitted=await p.evaluate(async()=>{const {showerRandom,updateAsteroidShowers}=await import('/asteroid-showers.mjs');g.time=40;g.player.hp=g.player.maxHp;g.player.shield=g.player.maxShield;g.player.invul=999;g.asteroidTimer=.5;g.asteroids=[];let seed;for(let i=0;i<1000;i++){const r=showerRandom('qa-'+i,0);r();r();if(r()<.30){seed='qa-'+i;break;}}if(!seed)throw Error('seed not found');g.rockShowerSeed=seed;g.rockShower={serial:0,next:40};updateAsteroidShowers(g,0);return {seed,count:g.asteroids.length,hard:g.asteroids.filter(x=>x.r>=30).length};});
 assert.equal(admitted.hard,1);
 // Actual game loop continues. Position fixture rock in the frame without altering art or physics.
 await p.evaluate(()=>{const rock=g.asteroids.find(x=>x.r>=30);rock.x=g.player.x+85;rock.y=g.player.y+60;rock.vx=0;rock.vy=0;g.rockShower.next=999;});
 await p.waitForTimeout(400);await p.screenshot({path:path.join(out,viewport.width+'-occasional.png')});
 const vulnerable=await p.evaluate(async()=>{const {updateAsteroidShowers}=await import('/asteroid-showers.mjs');g.time=100;g.player.hp=g.player.maxHp*.30;g.player.shield=0;g.asteroids=[];g.rockShower={serial:0,next:100};g.asteroidTimer=.5;updateAsteroidShowers(g,0);return {total:g.asteroids.length,hard:g.asteroids.filter(x=>x.r>=30).length};});
 assert.equal(vulnerable.hard,0);assert.ok(vulnerable.total>=2&&vulnerable.total<=3);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({viewport,initial,admitted,vulnerable,errors}));await ctx.close();
}}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
