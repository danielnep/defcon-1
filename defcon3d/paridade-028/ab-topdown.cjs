const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const browser=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});try{
 const results=[];
 for(const viewport of [{width:800,height:360},{width:390,height:720}]){
  for(const engine of ['paridade','webgl']){
   const isCurrent=engine==='paridade',c=await browser.newContext({viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),err=[];
   p.on('pageerror',e=>err.push(e.message));p.setDefaultTimeout(20000);
   await p.goto(isCurrent?process.env.QA_URL+'?qa=1&layout=mobile':'https://defcon-3d.hzsys.tech/reconstrucao-3d/voo.html?modo=campaign');
   if(isCurrent){await p.locator('#campaign-mode').tap();await p.locator('#start').tap();await p.locator('#flight-engage').tap();}
   else await p.getByRole('button',{name:'Decolar'}).tap();
   const read=()=>p.evaluate(current=>{if(current){const x=readCockpitQA();return {time:x.time,view:x.view,ship:x.ship,mode:x.mode,dock:x.dock};}const x=window.defconVoo.read();return {time:x.combat.age,view:x.camera,ship:x.ship,drawCalls:x.drawCalls,triangles:x.triangles};},isCurrent);
   await p.waitForFunction(current=>current?readCockpitQA().time>.5:window.defconVoo?.read().combat.age>.5,isCurrent);
   const before=await read();
   await p.screenshot({path:path.join(process.env.QA_DIR,'ab-'+engine+'-'+viewport.width+'-inicio.png')});
   await p.keyboard.down('ArrowUp');await p.keyboard.down('ArrowLeft');await p.waitForTimeout(700);
   const turn=await read();
   await p.screenshot({path:path.join(process.env.QA_DIR,'ab-'+engine+'-'+viewport.width+'-curva.png')});
   await p.keyboard.up('ArrowLeft');await p.keyboard.up('ArrowUp');await p.waitForTimeout(450);
   const settled=await read();
   const frames=await p.evaluate(()=>new Promise(ok=>{let last=null,a=[];function frame(t){if(last!==null)a.push(t-last);last=t;if(a.length<72){requestAnimationFrame(frame);return;}a.sort((a,b)=>a-b);ok({median:a[36],p95:a[68],max:a.at(-1),n:a.length});}requestAnimationFrame(frame);}));
   assert.deepEqual(err,[]);results.push({engine,viewport,before,turn,settled,frames,err});
   await c.close();
  }
 }
 console.log(JSON.stringify(results));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
