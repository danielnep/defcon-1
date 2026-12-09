const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'.','dist'),out=path.resolve(process.argv[3]||'evidence/keyboard');fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const viewport of [{width:1280,height:720},{width:430,height:820},{width:844,height:390}]){
 const mobile=viewport.width!==1280,ctx=await b.newContext({viewport,deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+server.address().port+'/?layout='+(mobile?'mobile':'desktop'));
 await p.evaluate(async()=>{const {Game}=await import('/engine.mjs');const u=Game.prototype.update;Game.prototype.update=function(...a){window.g=this;return u.apply(this,a)};});
 await p.locator('#start').click();await p.waitForFunction(()=>window.g?.flightAwaiting==='launch');
 if(mobile){assert.ok(await p.locator('#flight-engage').isVisible());await p.locator('#flight-engage').tap();}
 else{assert.ok(!(await p.locator('#flight-engage').isVisible()));assert.ok(await p.locator('#desktop-flight-cue').isVisible());await p.keyboard.press('ArrowUp');}
 await p.waitForFunction(()=>g.flightAwaiting===null&&g.time>.15);
 await p.evaluate(()=>{g.player.invul=999;g.asteroids=[];g.unlockedPowers=2;g.powerReady=0;g.powerSlot=0;g.player.pulseCd=0;g.player.dashCd=0;});
 await p.waitForTimeout(120);
 for(const id of ['pulse','dash','power','power-next'])assert.equal(await p.locator('#'+id).isVisible(),mobile,id);
 assert.equal(await p.locator('#desktop-commands').isVisible(),!mobile);
 if(mobile){await p.locator('#pulse').tap();await p.locator('#dash').tap();await p.locator('#power-next').tap();await p.locator('#power').tap();}
 else{await p.keyboard.press('e');await p.keyboard.press('Space');await p.keyboard.press('q');await p.keyboard.press('f');}
 await p.waitForFunction(()=>g.player.pulseCd>0&&g.player.dashCd>0&&g.powerSlot===1&&g.powerReady>g.time);
 await p.screenshot({path:path.join(out,viewport.width+'x'+viewport.height+'.png')});
 assert.deepEqual(errors,[]);console.log(JSON.stringify({viewport,mobile,pulseDashPower:true,errors}));await ctx.close();
}}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
