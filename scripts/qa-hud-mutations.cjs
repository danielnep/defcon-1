const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(process.argv[2],'dist'),out=path.resolve(process.argv[3]);fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
for(const viewport of [{width:430,height:820},{width:1280,height:720}]){
 const mobile=viewport.width<500,ctx=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'}),pg=await ctx.newPage(),errors=[];
 pg.on('pageerror',e=>errors.push(e.message));
 await pg.goto('http://127.0.0.1:'+server.address().port+'/?layout='+(mobile?'mobile':'desktop'));
 await pg.evaluate(async()=>{const {Game}=await import('/engine.mjs');const old=Game.prototype.update;Game.prototype.update=function(...a){window.qaGame=this;if(!window.qaFreeze)return old.apply(this,a);};});
 await pg.locator('#start').click();if(await pg.locator('#flight-engage').isVisible())await pg.locator('#flight-engage').click();await pg.waitForFunction(()=>window.qaGame?.state==='playing');
 // Isolate a stable HUD state while the actual RAF, renderer and UI loop continue.
 // Freeze only simulation, not the presentation clock. Do not simulate a human playthrough.
 await pg.evaluate(()=>{const g=qaGame;g.player.invul=999;g.stageTime=8;g.time=8;g.controlBriefUntil=0;g.asteroidTimer=999;g.fireTimer=999;g.player.hp=60;g.player.shield=75;g.player.overloadTime=0;g.player.pulseCd=0;g.player.dashCd=0;g.score=321;window.qaFreeze=true;});
 await pg.waitForTimeout(300);
 const measure=()=>pg.evaluate(async()=>{const hud=document.getElementById('hud'),counts={childList:0,attributes:0,characterData:0},byTarget={};const ob=new MutationObserver(records=>{for(const rec of records){counts[rec.type]++;const target=rec.target.nodeType===1?rec.target:rec.target.parentElement;const key=(target?.id||target?.tagName||'text')+':'+(rec.attributeName||rec.type);byTarget[key]=(byTarget[key]||0)+1;}});ob.observe(hud,{subtree:true,attributes:true,childList:true,characterData:true});const intervals=[];let last;await new Promise(resolve=>{let n=0;function f(t){if(last!==undefined)intervals.push(t-last);last=t;if(++n>=181)resolve();else requestAnimationFrame(f);}requestAnimationFrame(f);});ob.disconnect();const sorted=intervals.slice().sort((a,b)=>a-b),q=p=>sorted[Math.ceil(p*sorted.length)-1];return {counts,total:Object.values(counts).reduce((a,b)=>a+b,0),byTarget,p95:q(.95),p99:q(.99),n:intervals.length,elapsed:intervals.reduce((a,b)=>a+b,0),state:qaGame.state};});
 const steady=await measure();
 // A real change to gameplay state must reach the same HUD fields at the existing cadence.
 await pg.evaluate(()=>{const g=qaGame;g.player.hp=21;g.player.shield=12;g.player.pulseCd=2.4;g.score=678;g.kills=4;g.capacitorCharge=30;g.orbitalDock.wingAttack=70;});
 await pg.waitForFunction(()=>document.getElementById('hp-num').textContent==='21 / 78'&&document.getElementById('score').textContent==='000678'&&document.getElementById('wing-balance').value==='70');
 const changed=await pg.evaluate(()=>({hp:document.getElementById('hp-num').textContent,shield:document.getElementById('shield-num').textContent,score:document.getElementById('score').textContent,kills:document.getElementById('kill-total').textContent,pulse:document.querySelector('#pulse small').textContent,charge:document.getElementById('capacitor-value').textContent,wing:document.getElementById('wing-balance').value,shieldLow:document.getElementById('shield-field').classList.contains('low')}));
 await pg.screenshot({path:path.join(out,viewport.width+'-hud.png')});
 await pg.evaluate(()=>{window.qaFreeze=false;qaGame.player.invul=999;});
 if(mobile){const cdp=await ctx.newCDPSession(pg);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:140,y:450}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:210,y:450}]});await pg.waitForTimeout(400);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 else{await pg.keyboard.down('ArrowRight');await pg.waitForTimeout(400);await pg.keyboard.up('ArrowRight');}
 const active=await measure();await pg.locator('#pause').click();await pg.waitForFunction(()=>qaGame.state==='paused');await pg.waitForTimeout(200);
 const frozen=await pg.evaluate(()=>qaGame.time),paused=await measure();assert.equal(await pg.evaluate(()=>qaGame.time),frozen);
 assert.deepEqual(errors,[]);const result={viewport,steady,active,paused,changed,errors};fs.writeFileSync(path.join(out,viewport.width+'.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));await ctx.close();
}
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
