const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const lab=process.env.LAB,root=path.join(lab,'capture');const mime={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg','.svg':'image/svg+xml'};
const s=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+(u==='/'?'/index.html':u));if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res);});
(async()=>{await new Promise(x=>s.listen(0,'127.0.0.1',x));const browser=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});try{
 for(const v of [{width:800,height:360},{width:390,height:720}]){
  const c=await browser.newContext({viewport:v,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
  await p.goto('http://127.0.0.1:'+s.address().port+'/?qa=1&layout=mobile');await p.locator('#campaign-mode').tap();await p.locator('#start').tap();await p.locator('#flight-engage').tap();
  await p.waitForFunction(()=>readCockpitQA().time>.5);
  const frames=[],samples=[],submission=[];await p.keyboard.down('ArrowDown');
  for(let j=0;j<24;j++){
   if(j===3)await p.keyboard.down('ArrowLeft');
   if(j===5){await p.keyboard.up('ArrowLeft');await p.keyboard.down('ArrowDown');}
   if(j===10){await p.keyboard.down('ArrowRight');}
   if(j===12){await p.keyboard.up('ArrowRight');}
   if(j===20)await p.keyboard.up('ArrowDown');
   const last=frames.at(-1)?.t||0;
   await p.waitForFunction(t=>readCockpitQA().time>t+.18,last);
   if([5,14,23].includes(j)){
    frames.push(await p.evaluate(()=>holdReplayFrame()));
    await p.screenshot({path:path.join(lab,'evidencia',v.width+'-canvas-'+j+'.png')});
    samples.push(j);
    const style=await p.addStyleTag({content:'html,body{background:transparent!important} #space,#gpu-sky,#sky-2d,.noise{visibility:hidden!important}'});
    await p.screenshot({omitBackground:true,path:path.join(lab,'evidencia',v.width+'-hud-'+j+'.png')});
    await style.evaluate(el=>el.remove());
    submission.push({j,ms:await p.evaluate(()=>measureReplaySubmission())});
    await p.evaluate(()=>continueReplayFrame());
   }else frames.push(await p.evaluate(()=>captureReplayFrame()));
   if((await p.evaluate(()=>readCockpitQA().waiting))==='impact')await p.keyboard.press('ArrowUp');
  }
  assert.deepEqual(errors,[]);assert.equal(frames.length,24);
  fs.writeFileSync(path.join(lab,'evidencia',v.width+'-trace.json'),JSON.stringify({revision:process.env.QA_REV,device:'Brave gráfico em raster software, toque emulado e comandos reais de navegador',samples,submission,frames}));
  console.log(JSON.stringify({v,start:frames[0].t,end:frames.at(-1).t,samples,peakEnemies:Math.max(...frames.map(x=>x.enemies.total)),peakShots:Math.max(...frames.map(x=>x.shots.total+x.hostile.total)),errors}));
  await c.close();
 }
}finally{await browser.close();s.close();}})().catch(e=>{console.error(e);process.exitCode=1;s.close();});
