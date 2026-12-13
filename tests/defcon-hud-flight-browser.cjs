const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');const root=path.resolve('dist');
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM});try{
const landscape=process.env.QA_LANDSCAPE==='1',screen=landscape?{width:800,height:360}:{width:390,height:720};
const c=await b.newContext({viewport:screen,hasTouch:true,isMobile:true,serviceWorkers:'block'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('http://127.0.0.1:'+server.address().port+'/?reforma=1&layout=mobile');await p.locator('#settings').click();await p.locator('#modal-close').click();await p.evaluate(async()=>{const {Game}=await import('/engine.mjs');const update=Game.prototype.update;Game.prototype.update=function(...args){window.liveGame=this;return update.apply(this,args);};});
const bossOnly=process.env.QA_BOSS_CHECKPOINT==='1';
if(bossOnly){await p.evaluate(()=>localStorage.setItem('defcon1-reform-campaign-v1',JSON.stringify({version:1,rank:5,count:0,phase:'mother',ship:'lancer',difficulty:'pilot',reserve:false,reserveUsed:false,kills:66,score:0,hp:78,shield:100,perRank:[6,8,10,12,14,16]})));}
const cadet=process.env.QA_CADET==='1'&&!bossOnly;
if(cadet){
 await p.locator('.command-prep summary').tap();
 await p.locator('#difficulty').selectOption('cadet');
 await p.locator('#survival-mode').selectOption('reserve');
}
await p.locator('#start').tap();if(bossOnly)await p.locator('#resume-run').tap();await p.locator('#flight-engage').tap();await p.waitForFunction(()=>window.liveGame?.flightAwaiting===null);
const snap=()=>p.evaluate(()=>{const g=window.liveGame,q=g.player;return {time:g.time,angle:q.angle,speed:Math.hypot(q.vx,q.vy),x:q.x,y:q.y,kills:g.kills,state:g.state,hp:q.hp,shield:q.shield}});
const dev=await c.newCDPSession(p),hold=async(x,y,ms)=>{await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await p.waitForTimeout(ms);await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
const x=landscape?240:245,y=landscape?235:495;const full=bossOnly||process.env.QA_FULL_CAMPAIGN==='1';
const ability=async selector=>{
 const el=p.locator(selector);
 if(!await el.isVisible()||!await el.isEnabled())return false;
 try{await el.tap({timeout:240});return true;}
 catch(e){if(e.name!=='TimeoutError')throw e;return false;}
};
const before=await snap();let last=null,lastDodge=-10,lastPulse=-10;
for(let i=0;i<(full?2600:250);i++){
 const view=await p.evaluate(()=>{const g=window.liveGame,q=g.player;
 const divers=g.enemies.filter(e=>e.earthDive&&!e.dead&&e.warning<=0);
 const selectable=g.boss?.final&&g.boss.hp>0?[g.boss]:divers.length?divers:g.enemies;
 const aim=selectable.filter(e=>!e.dead&&e.warning<=0).sort((a,b)=>Math.hypot(a.x-q.x,a.y-q.y)-Math.hypot(b.x-q.x,b.y-q.y))[0];
 const ray=g.beams.filter(e=>e.side!=null&&e.locked&&e.warning>0&&e.warning<.37).at(-1);
 const rx=ray?q.x-ray.x:0,ry=ray?q.y-ray.y:0,across=ray?-rx*Math.sin(ray.angle)+ry*Math.cos(ray.angle):0,along=ray?rx*Math.cos(ray.angle)+ry*Math.sin(ray.angle):0;
 let dodge=ray&&along>0&&along<ray.length&&Math.abs(across)<70?ray.angle+(across<0?-1:1)*Math.PI/2:null;
 const hazard=(g.playerAnomalies??[]).filter(a=>a.core>0).map(a=>({a,d:Math.hypot(a.x-q.x,a.y-q.y),lead:Math.hypot(a.x-q.x-q.vx*.52,a.y-q.y-q.vy*.52)})).filter(a=>a.lead<Math.max(115,a.a.core+70)||a.d<a.a.core+74).sort((a,b)=>a.lead-b.lead)[0];
 if(hazard)dodge=Math.atan2(q.y-hazard.a.y,q.x-hazard.a.x);
 const range=aim?Math.hypot(aim.x-q.x,aim.y-q.y):null,lead=Math.min(.15,(range??0)/1800);
 return {active:g.state,kills:g.kills,t:g.time,hp:q.hp,shield:q.shield,bossHp:g.boss?.hp??null,hazard:!!hazard,breaches:g.earthPassage?.breaches??0,intercepted:g.earthPassage?.intercepted??0,rank:g.escalation?.rank,mother:g.escalation?.mother,dodge,range,dash:q.dashCd<=0,pulse:q.pulseCd<=0,aim:aim?Math.atan2(aim.y+((aim.vy??0)-q.vy*.3)*lead-q.y,aim.x+((aim.vx??0)-q.vx*.3)*lead-q.x):null};});
 if(!full&&view.kills>=6||['dead','victory'].includes(view.active)){last=view;break;}
 if(full&&(i%60===0||view.rank!==last?.rank||view.mother!==last?.mother))console.log('checkpoint',JSON.stringify(view));
 if(await p.locator('#lesson-go').isVisible())await p.locator('#lesson-go').tap();
 if(view.aim===null&&view.dodge===null){await p.waitForTimeout(330);last=view;continue;}
 if(view.mother&&view.range<210&&view.pulse&&view.t-lastPulse>1&&await ability('#pulse'))lastPulse=view.t;
 const angle=view.dodge??view.aim;
 await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
 await p.waitForTimeout(95);
 await dev.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+Math.cos(angle)*42,y:y+Math.sin(angle)*42,id:1}]});
 const tryDash=view.dodge!==null&&view.t-lastDodge>.5&&view.dash;
 if(view.dodge!==null&&view.t-lastDodge>.5){
   lastDodge=view.t;console.log('esquiva',JSON.stringify({t:view.t,bossHp:view.bossHp,shield:view.shield}));

 }
 await p.waitForTimeout(view.mother?115:200);
 await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});if(tryDash)await ability('#dash');last=view;
}
await p.screenshot({path:'/tmp/defcon-hud-flight-after.jpg',type:'jpeg',quality:80});const boxes=await p.evaluate(()=>Object.fromEntries(['#wing-map','#pause','#pulse','#dash','#tactical-toggle'].map(id=>[id,document.querySelector(id).getBoundingClientRect().toJSON()])));assert(boxes['#pulse'].left>400);assert(boxes['#pulse'].width>=44);assert(boxes['#dash'].right<=boxes['#tactical-toggle'].left);console.log(JSON.stringify({boxes}));await p.screenshot({path:'/tmp/defcon-hud-flight-final.jpg',type:'jpeg',quality:80});await p.locator('#tactical-toggle').tap();const w=await p.locator('#wing-console').boundingBox();assert(w);assert(w.x>=605);assert(w.y+w.height<304);await p.screenshot({path:'/tmp/defcon-hud-flight-tactical.jpg',type:'jpeg',quality:80});await p.locator('#tactical-toggle').tap();const after=await snap();assert.deepEqual(errors,[]);
console.log(JSON.stringify({screen:screen.width+'x'+screen.height+' toque simulado',partida:bossOnly?'fixture de checkpoint anterior à Nêmesis':cadet?'partida nova Cadete com reserva, selecionados no menu':'partida nova',before,last,after,input:'toque CDP; nenhuma alteração na partida ou dano injetado',errors}));
}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
