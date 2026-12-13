const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');const root=path.resolve('dist');
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM});try{
const c=await b.newContext({viewport:{width:390,height:720},hasTouch:true,isMobile:true,serviceWorkers:'block'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('http://127.0.0.1:'+server.address().port+'/?reforma=1&layout=mobile');await p.locator('#settings').click();await p.locator('#modal-close').click();await p.evaluate(async()=>{const {Game}=await import('/engine.mjs');const update=Game.prototype.update;Game.prototype.update=function(...args){window.liveGame=this;return update.apply(this,args);};});
await p.locator('#start').tap();await p.locator('#flight-engage').tap();await p.waitForFunction(()=>window.liveGame?.flightAwaiting===null);
const snap=()=>p.evaluate(()=>{const g=window.liveGame,q=g.player;return {time:g.time,angle:q.angle,speed:Math.hypot(q.vx,q.vy),x:q.x,y:q.y,kills:g.kills,state:g.state,hp:q.hp,shield:q.shield}});
const dev=await c.newCDPSession(p),hold=async(x,y,ms)=>{await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await p.waitForTimeout(ms);await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
const x=245,y=495;const full=process.env.QA_FULL_CAMPAIGN==='1';
const before=await snap();let last=null;
for(let i=0;i<(full?2600:250);i++){
 const view=await p.evaluate(()=>{const g=window.liveGame,q=g.player;
 const selectable=g.boss?.final&&g.boss.hp>0?[g.boss]:g.enemies;
 const aim=selectable.filter(e=>!e.dead&&e.warning<=0).sort((a,b)=>Math.hypot(a.x-q.x,a.y-q.y)-Math.hypot(b.x-q.x,b.y-q.y))[0];
 return {active:g.state,kills:g.kills,t:g.time,hp:q.hp,rank:g.escalation?.rank,mother:g.escalation?.mother,aim:aim?Math.atan2(aim.y-q.y,aim.x-q.x):null};});
 if(!full&&view.kills>=6||['dead','victory'].includes(view.active)){last=view;break;}
 if(full&&(i%60===0||view.rank!==last?.rank||view.mother!==last?.mother))console.log('checkpoint',JSON.stringify(view));
 if(await p.locator('#lesson-go').isVisible())await p.locator('#lesson-go').tap();
 if(view.aim===null){await p.waitForTimeout(330);last=view;continue;}
 await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
 await p.waitForTimeout(150);
 await dev.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+Math.cos(view.aim)*40,y:y+Math.sin(view.aim)*40,id:1}]});
 await p.waitForTimeout(200);
 await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});last=view;
}
const after=await snap();assert.deepEqual(errors,[]);
console.log(JSON.stringify({screen:'390x720 toque simulado',before,last,after,input:'toque CDP; nenhuma alteração na partida ou dano injetado',errors}));
}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
