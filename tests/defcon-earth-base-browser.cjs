const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('dist'),out=process.env.QA_SCREENSHOTS||'/tmp/defcon-flight-bay';
fs.mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.mjs':'application/javascript','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!f.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'}).end(b));});
const intersects=(a,b)=>!!a&&!!b&&Math.min(a.x+a.width,b.x+b.width)>Math.max(a.x,b.x)&&Math.min(a.y+a.height,b.y+b.height)>Math.max(a.y,b.y);
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM});try{
 const c=await b.newContext({viewport:{width:800,height:360},hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const p=await c.newPage(),errors=[];p.on('pageerror',x=>errors.push(x.message));p.setDefaultTimeout(15000);
 await p.goto('http://127.0.0.1:'+server.address().port+'/?layout=mobile&reforma=1');
 await p.locator('#settings').tap();await p.locator('#modal-close').tap();
 await p.evaluate(async()=>{const {Game}=await import('/engine.mjs'),u=Game.prototype.update;Game.prototype.update=function(...a){window.qaBase=this;return u.apply(this,a);};});
 await p.locator('.command-prep summary').tap();await p.locator('#difficulty').selectOption('cadet');await p.locator('#survival-mode').selectOption('reserve');
 await p.locator('#start').tap();
 await p.waitForFunction(()=>window.qaBase?.flightAwaiting==='launch');
 const origin=await p.evaluate(async()=>{const g=window.qaBase,{dockLaunchPoint}=await import('/capital-mesh.mjs');return {spawn:dockLaunchPoint(g.orbitalDock),player:{x:g.player.x,y:g.player.y}};});
 assert.deepEqual(origin.spawn,origin.player);
 await p.screenshot({path:path.join(out,'base-orbital-800.png')});
 await p.locator('#flight-engage').tap();
 await p.waitForFunction(()=>document.querySelector('#mission-card-title')?.textContent==='Intruso confirmado');
 assert.match(await p.locator('#mission-card-copy').innerText(),/origem é desconhecida/i);
 const dev=await c.newCDPSession(p),shots=new Set(),began=Date.now();
 for(let i=0;i<150;i++){
  const view=await p.evaluate(()=>{const g=window.qaBase,d=g.orbitalDock,p=g.player,x=p.x-d.x,y=p.y-d.y,r=Math.hypot(x,y)||1;
   const yaw=Math.atan2(x,-y),toward=yaw+.50,tx=d.x+138*Math.sin(toward),ty=d.y-138*Math.cos(toward);
   return {yaw,r,t:g.time,ends:g.state!=='playing',heading:Math.atan2(ty-p.y-p.vy*.32,tx-p.x-p.vx*.32),wings:d.wings.length};
  });
  const angle=[['frente',Math.abs(view.yaw)<.45],['lado',Math.abs(Math.abs(view.yaw)-Math.PI/2)<.61],['traseira',Math.abs(view.yaw)>2.65]].find(x=>x[1])?.[0];
  if(angle&&view.r<290&&!shots.has(angle)){
   await p.screenshot({path:path.join(out,'base-orbital-'+angle+'.png')});
   shots.add(angle);console.log('ângulo',JSON.stringify({angle,...view}));
  }
  if((shots.size===3&&view.wings===2)||view.ends||Date.now()-began>55000)break;
  if(await p.locator('#lesson-go').isVisible())await p.locator('#lesson-go').tap({timeout:1400}).catch(()=>{});
  const X=260,Y=225;
  await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:X,y:Y,id:1}]});
  await p.waitForTimeout(145);
  await dev.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:X+Math.cos(view.heading)*39,y:Y+Math.sin(view.heading)*39,id:1}]});
  await p.waitForTimeout(205);
  await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }
 assert.deepEqual([...shots].sort(),['frente','lado','traseira']);
 await p.waitForFunction(()=>window.qaBase?.orbitalDock?.wings.length===2,{},{timeout:22000});
 const alas=await p.evaluate(()=>window.qaBase.orbitalDock.wings.map(w=>({assignment:w.assignment,x:w.launchX,y:w.launchY})));
 assert.deepEqual(alas.map(w=>w.assignment),['guard','strike']);assert.notEqual(alas[0].x,alas[1].x);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({origin,alas,viewport:'800×360 toque emulado',errors}));
}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
