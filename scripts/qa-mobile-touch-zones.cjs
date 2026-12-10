const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('dist'),out=path.resolve('evidence/zones');fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
for(const viewport of [{width:360,height:640},{width:430,height:820},{width:640,height:360},{width:844,height:390}]){
 const c=await b.newContext({viewport,deviceScaleFactor:1,hasTouch:true,isMobile:true,serviceWorkers:'block'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+server.address().port+'/?layout=mobile');
 await p.evaluate(async()=>{const {Game}=await import('/engine.mjs');const u=Game.prototype.update;Game.prototype.update=function(...a){window.g=this;return u.apply(this,a)};});
 await p.locator('#settings').click();
 if((await p.locator('#toggle-control').innerText()).includes('JOYSTICK'))await p.locator('#toggle-control').click();
 await p.locator('#modal-close').click();
 await p.locator('#start').click();await p.waitForFunction(()=>window.g?.flightAwaiting==='launch');await p.locator('#flight-engage').tap();await p.waitForFunction(()=>g.flightAwaiting===null&&g.time>.15);
 await p.evaluate(()=>{g.player.invul=999;g.asteroids=[];g.unlockedPowers=2;g.powerReady=0;g.powerSlot=0;g.player.pulseCd=0;g.player.dashCd=0;g.arsenal='cable';});
 await p.waitForTimeout(150);
 const result=await p.evaluate(()=>{
 const ids=['pulse','dash','cable-kit','power','power-next','pause','field-manual','wing-guard','wing-strike','wing-balance','wing-recall','minimap-expand'];
 const rects=ids.map(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();return {id,x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom,visible:r.width>0&&r.height>0,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};}).filter(r=>r.visible);
 const lower=innerHeight*(innerWidth>innerHeight?.68:innerHeight<=720?.69:.62);
 const hits=[];for(const y of [lower+8,innerHeight*.85,innerHeight-12])for(const x of [12,innerWidth*.2,innerWidth*.5,innerWidth*.8,innerWidth-12])hits.push({x,y,id:document.elementFromPoint(x,y)?.id});
 const overlaps=[];for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){const a=rects[i],b=rects[j];if(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>1&&Math.min(a.b,b.b)-Math.max(a.y,b.y)>1)overlaps.push([a.id,b.id]);}
 const centerClear=rects.every(r=>r.x+r.w<=innerWidth/2-16||r.x>=innerWidth/2+16||r.b<=innerHeight/2-16||r.y>=innerHeight/2+16);
 return {lower,rects,hits,overlaps,centerClear};
 });
 console.log(JSON.stringify({viewport,...result,errors}));fs.writeFileSync(path.join(out,viewport.width+'.json'),JSON.stringify(result,null,2));await p.screenshot({path:path.join(out,viewport.width+'.png')});
 assert.ok(result.rects.every(r=>r.x>=0&&r.y>=0&&r.x+r.w<=viewport.width+.5&&r.b<=result.lower+.5&&r.hit),JSON.stringify(result.rects));assert.deepEqual(result.overlaps,[]);assert.ok(result.centerClear,'player center is not covered by an action');assert.ok(result.rects.every(r=>Math.min(r.w,r.h)>=44),JSON.stringify(result.rects));assert.ok(result.hits.every(r=>r.id==='space'),JSON.stringify(result.hits));
 const session=await c.newCDPSession(p);
 for(const [x,sign] of [[viewport.width*.15,-1],[viewport.width*.85,1]]){
  const y=Math.round(viewport.height*.85);
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:Math.round(x),y}]});
  await p.waitForFunction(sign=>g.steering===sign,sign,{timeout:4000});
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForFunction(()=>g.steering===0);
 }
 console.log('SIDE_STEERING_OK',viewport.width);
 await p.locator('#pulse').tap();await p.locator('#dash').tap();await p.locator('#power-next').tap();await p.locator('#power').tap();await p.waitForFunction(()=>g.player.pulseCd>0&&g.player.dashCd>0&&g.powerReady>g.time);
 assert.deepEqual(errors,[]);await c.close();
}
}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
