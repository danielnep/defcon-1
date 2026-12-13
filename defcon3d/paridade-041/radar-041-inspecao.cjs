const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
 for(const viewport of [{width:800,height:360},{width:390,height:720}]){
  const c=await b.newContext({viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),errors=[];
  p.on('pageerror',x=>errors.push(x.message));await p.goto(process.env.QA_URL+'?qa=1&layout=mobile');await p.locator('#start').tap();await p.locator('#flight-engage').tap();await p.waitForFunction(()=>readCockpitQA().playing&&readCockpitQA().time>.6);
  const d=await p.evaluate(()=>{const ids=['orbital-minimap','nav-meta','battle-readout','battle-capital-number','operational-alert','hp-num'];return {viewport:[innerWidth,innerHeight],rows:ids.map(id=>{const x=document.getElementById(id),r=x?.getBoundingClientRect();return {id,text:x?.innerText,v:!!(r?.height&&r?.width&&getComputedStyle(x).visibility!=='hidden'),rect:r?[r.x,r.y,r.width,r.height]:null};}),dock:readCockpitQA().dock};});
  await p.screenshot({path:path.join(process.env.QA_DIR,'radar-antes-'+viewport.width+'.png')});
  assert.deepEqual(errors,[]);console.log(JSON.stringify(d));await c.close();
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
