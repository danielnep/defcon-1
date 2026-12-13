const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const roots={antes:process.env.BASELINE,depois:process.env.CANDIDATE},mime={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.ogg':'audio/ogg'};
const srv=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost').pathname,k=u.match(/^\/(antes|depois)\/(.*)$/);if(!k)return res.writeHead(404).end();
 const dir=roots[k[1]],f=path.resolve(dir,k[2]||'index.html');if(!f.startsWith(dir+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Cache-Control':'no-store','Content-Type':mime[path.extname(f)]||'application/octet-stream'});
 if(k[2]==='app.mjs')return res.end(fs.readFileSync(f,'utf8')+`\nwindow.fixturePickup045=(type)=>{
  const ctx=renderer.c,original=ctx.fillText,rows=[],prior=game.pickups, state=game.state;
  game.state='paused';game.pickups=[{type,x:game.player.x+3200,y:game.player.y+800,life:10}];
  ctx.fillText=function(text,x,y){rows.push({text,x,y});return original.call(this,text,x,y);};
  try{renderer.rewardBeacons(game);}finally{ctx.fillText=original;game.state=state;game.pickups=prior;}
  return rows;
 };`);
 fs.createReadStream(f).pipe(res);
});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});
try{for(const viewport of [{width:800,height:360},{width:390,height:720}]){
 for(const ver of ['antes','depois']){
  const c=await b.newContext({viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),errors=[];
  p.on('pageerror',x=>errors.push(x.message));await p.goto('http://127.0.0.1:'+srv.address().port+'/'+ver+'/?qa=1&layout=mobile');await p.locator('#splash').waitFor({state:'hidden'});await p.locator('#help').tap();
  const boost=await p.locator('[data-lesson=boost]').count();
  const read=()=>p.evaluate(()=>({copy:document.querySelector('.lesson-copy').textContent,tip:document.querySelector('.lesson-tip').textContent}));
  await p.locator('[data-lesson=energy]').tap();const energy=await read();assert(ver==='depois'?energy.tip.includes('não repõe'):energy.copy.includes('Recarrega o impulso'));
  await p.locator('#manual-back').tap();if(ver==='depois'){assert.equal(boost,1);await p.locator('[data-lesson=boost]').tap();assert((await read()).copy.includes('raio verde'));await p.screenshot({path:path.join(process.env.QA_DIR,'carga-depois-'+viewport.width+'.png')});await p.locator('#manual-back').tap();}
  else assert.equal(boost,0);
  await p.locator('#modal-close').tap();await p.locator('#start').tap();await p.locator('#flight-engage').tap();await p.waitForFunction(()=>readCockpitQA().time>.2);
  const markers=await p.evaluate(()=>({boost:fixturePickup045('boost'),energy:fixturePickup045('energy')}));
  assert(markers.boost.some(x=>x.text===(ver==='depois'?'IMPULSO':'ITEM')));
  if(ver==='depois')assert(markers.boost.some(x=>x.text==='ϟ')&&markers.energy.some(x=>x.text==='◇'));
  for(const x of [...markers.boost,...markers.energy])assert(x.x>0&&x.x<viewport.width&&x.y>0&&x.y<viewport.height);
  assert.deepEqual(errors,[]);console.log(JSON.stringify({viewport,ver,boost,energy,markers,fixtureOnlyMarkers:true,realLaunch:true,errors}));await c.close();
 }
}}finally{await b.close();srv.close();}})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});
