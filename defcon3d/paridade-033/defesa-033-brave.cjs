const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const before=process.env.DEFCON_BEFORE,root=process.env.DEFCON_RUNTIME,mime={'.html':'text/html','.mjs':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
const s=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname, dir=u.startsWith('/antes/')?before:root;
 const name=u.replace(/^\/(antes|depois)\//,'/'),file=path.resolve(dir,'.'+(name==='/'?'/index.html':name));
 if(!file.startsWith(dir+'/')||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
 if(name==='/app.mjs')return res.end(fs.readFileSync(file,'utf8')+`\nwindow.qaThreatCase=(step)=>{
  if(step==='contact'){
   game.player.x=0;game.player.y=0;game.player.vx=0;game.player.vy=0;
   game.enemies=[];game.setBrake(true);const e=game.spawnEnemy('scout',174,-79);
   e.warning=0;e.dockRaider=false;e.earthDive=false;e.fire=10;window.qaMarked=e;
  }else if(step==='attack'){window.qaMarked.dockRaider=true;window.qaMarked.fire=10;}
  else if(step==='descent'){window.qaMarked.earthDive=true;}
  return window.qaMarked.id;
 };`);
 fs.createReadStream(file).pipe(res);
});
(async()=>{await new Promise(r=>s.listen(0,'127.0.0.1',r));const brave=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});try{
 const results=[];
 for(const v of [{width:800,height:360},{width:390,height:720}]){
  for(const ver of ['antes','depois']){
   const c=await brave.newContext({viewport:v,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(21000);
   await p.addInitScript(()=>{const write=CanvasRenderingContext2D.prototype.fillText;window.textFromCanvas=[];CanvasRenderingContext2D.prototype.fillText=function(t,...a){if(/^ATACA A BASE/.test(t)&&this.canvas.id==='space')textFromCanvas.push(t);return write.call(this,t,...a);};});
   await p.goto('http://127.0.0.1:'+s.address().port+'/'+ver+'/?qa=1&layout=mobile');
   await p.locator('#campaign-mode').tap();await p.locator('#start').tap();await p.locator('#flight-engage').tap();
   await p.waitForFunction(()=>readCockpitQA().time>.45);
   await p.evaluate(()=>qaThreatCase('contact'));
   await p.waitForFunction(()=>document.getElementById('operational-alert').dataset.notice.startsWith('contact:'));
   const ui=await p.evaluate(()=>{const a=document.querySelector('#operational-alert'),st=getComputedStyle(a),copy=getComputedStyle(a.lastElementChild),m=document.querySelector('#orbital-minimap').getBoundingClientRect(),b=a.getBoundingClientRect();return {copy:copy.display,background:st.backgroundImage,rect:[b.x,b.y,b.width,b.height],radar:[m.x,m.y,m.width,m.height],split:document.querySelector('#wing-split-readout').textContent};});
   if(ver==='antes'){assert.notEqual(ui.copy,'none');assert(!ui.split.includes('D '));}
   else{
    assert.equal(ui.copy,'none');assert.equal(ui.background,'none');assert.match(ui.split,/D \d+ \/ A \d+/);assert(ui.rect[1]+ui.rect[3]<v.height*.28);
    const id=await p.evaluate(()=>qaThreatCase('attack'));
    await p.waitForFunction(id=>readCockpitQA().stationThreatId===id,id);
    await p.waitForFunction(()=>textFromCanvas.length>0);
    const sameTime=await p.evaluate(()=>{const m=document.querySelector('#mission-card'),r=document.querySelector('#rupture-alert');return [m,r].filter(e=>!e.hidden&&getComputedStyle(e).visibility!=='hidden').length;});
    assert(sameTime<=1,'briefing e ruptura não devem se sobrepor');

    await p.screenshot({path:path.join(process.env.QA_DIR,'defesa-033-alvo-'+v.width+'.png')});
    await p.evaluate(()=>qaThreatCase('descent'));
    await p.waitForFunction(()=>readCockpitQA().stationThreatId===null&&/^(approach|descent):/.test(readCockpitQA().alert));
    const active=await p.locator('#operational-alert small').isVisible();assert(active);
    await p.screenshot({path:path.join(process.env.QA_DIR,'defesa-033-terra-'+v.width+'.png')});
    ui.mark=true;ui.earthPriority=true;
   }
   assert.deepEqual(errors,[]);results.push({v,ver,ui,errors});await c.close();
  }
 }console.log(JSON.stringify(results));
}finally{await brave.close();s.close();}})().catch(e=>{console.error(e);process.exitCode=1;s.close();});
