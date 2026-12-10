const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'.','dist'),out=path.resolve(process.argv[3]||'evidence/f02-18-marker-hud'),candidate=process.argv[4]==='candidate';fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const [w,h,mobile] of [[360,640,true],[430,820,true],[640,360,true],[844,390,true],[1280,720,false]]){
  const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+server.address().port+'/?layout='+(mobile?'mobile':'desktop'));
  await p.evaluate(async()=>{const {Game}=await import('/engine.mjs'),{Renderer}=await import('/render.mjs');const u=Game.prototype.update,d=Renderer.prototype.draw;Game.prototype.update=function(...a){window.g=this;return u.apply(this,a)};Renderer.prototype.draw=function(...a){window.r=this;return d.apply(this,a)};});
  await p.locator('#start').click();await p.waitForFunction(()=>window.g?.flightAwaiting==='launch');
  if(mobile)await p.locator('#flight-engage').tap();else await p.keyboard.press('ArrowUp');
  await p.waitForFunction(()=>g.flightAwaiting===null&&g.time>.2);
  await p.evaluate(async()=>{const {spawnHostileCarrier}=await import('/hostile-carrier.mjs');const host=spawnHostileCarrier(g);Object.assign(host,{x:g.player.x+5000,y:g.player.y,baseX:g.player.x+5000,baseY:g.player.y});g.player.invul=999;g.superReward={id:'vespa',remaining:49};g.unlockedPowers=2;});
  await p.waitForTimeout(350);
  const result=await p.evaluate(({w,h})=>{
   const ids=['flight-telemetry','flight-mission','evolution-hud','battle-readout','orbital-minimap','wing-console','mission-card','mobile-wave-indicator','pulse','dash','cable-kit','power','power-next','pause','field-manual','flight-engage','desktop-commands','shield-alert'];
   const hud=ids.map(id=>{const el=document.getElementById(id),q=el?.getBoundingClientRect();return q&&q.width>0&&q.height>0?{id,left:q.left,right:q.right,top:q.top,bottom:q.bottom}:null;}).filter(Boolean);
   const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
   const c=r.c,originalText=c.fillText,originalDraw=r.drawObjectiveMarkers.bind(r),reports=[];
   const fixture=(angle)=>{const pilot=g.player;const target=(d)=>({x:pilot.x+Math.cos(angle)*d,y:pilot.y+Math.sin(angle)*d,r:12,hp:100});return {state:'playing',player:pilot,interceptMission:{courier:target(3000)},hostileCarrier:{...target(5000),variant:{label:'VESPEIRO · MANTA'}}};};
   for(let i=0;i<8;i++){
    const marks=[];c.save();c.setTransform(1,0,0,1,0,0);
    c.fillText=function(text,x,y,...rest){const t=this.getTransform(),q=this.measureText(text),sx=t.e+x,sy=t.f+y,width=q.width;const left=this.textAlign==='center'?sx-width/2:this.textAlign==='right'?sx-width:sx;marks.push({text,left,right:left+width,top:sy-10,bottom:sy+3,arrow:{left:t.e-10,right:t.e+10,top:t.f-10,bottom:t.f+10}});return originalText.call(this,text,x,y,...rest);};
    try{originalDraw(fixture(i*Math.PI/4));}finally{c.fillText=originalText;c.restore();}
    const collisions=marks.flatMap(m=>hud.filter(q=>overlap(m,q)||overlap(m.arrow,q)).map(q=>m.text+':'+q.id));
    const outside=marks.filter(m=>m.left<0||m.right>w||m.top<0||m.bottom>h).map(m=>m.text);
    const intersect=marks.some((m,j)=>marks.some((n,k)=>j!==k&&(overlap(m,n)||overlap(m,n.arrow)||overlap(m.arrow,n.arrow))));
    reports.push({direction:i,marks:marks.length,collisions,outside,intersect});
   }
   r.drawObjectiveMarkers=()=>originalDraw(fixture(Math.PI*1.5));
   return {w,h,hud:hud.length,cached:r.objectiveHudRects?.length||0,reports};
  },{w,h});
  await p.screenshot({path:path.join(out,w+'-north.png')});fs.writeFileSync(path.join(out,w+'.json'),JSON.stringify({...result,errors},null,2));
  console.log(JSON.stringify({...result,errors}));if(candidate){assert.ok(result.cached>0);for(const item of result.reports){assert.equal(item.marks,2,JSON.stringify(item));assert.deepEqual(item.collisions,[]);assert.deepEqual(item.outside,[]);assert.equal(item.intersect,false);}}assert.deepEqual(errors,[]);await ctx.close();
 }
}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
