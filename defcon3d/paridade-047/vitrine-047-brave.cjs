const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});
try{for(const viewport of [{width:800,height:360},{width:390,height:720}]){
 const c=await b.newContext({viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),errors=[];
 p.on('pageerror',x=>errors.push(x.message));await p.goto(process.env.QA_URL+'?layout=mobile');
 await p.locator('#splash').waitFor({state:'hidden'});assert.equal(await p.locator('meta[name=defcon-revision]').getAttribute('content'),process.env.QA_REV);
 await p.locator('#hangar').tap();await p.locator('#hangar-preview').waitFor();
 const state=()=>p.evaluate(()=>{const el=document.querySelector('#hangar-preview'),r=el.getBoundingClientRect();
   return {name:el.getAttribute('aria-label'),preview:[r.x,r.y,r.width,r.height],cores:document.querySelector('.balance').textContent.trim(),stats:document.querySelector('.ship-stats').innerHTML,shop:document.querySelector('.premium-preview header').innerText,parts:document.querySelector('.premium-simulation').innerText,actions:[...document.querySelectorAll('[data-premium]')].map(x=>x.dataset.premium)};});
 const before=await state();await p.locator('[data-premium=equinox]').tap();const after=await state();
 assert.equal(await p.locator('[data-premium=equinox]').getAttribute('aria-pressed'),'true');
 assert.equal(after.cores,before.cores);assert.equal(after.stats,before.stats);
 await p.screenshot({path:path.join(process.env.QA_DIR,'vitrine-'+viewport.width+'.png')});
 assert.deepEqual(errors,[]);console.log(JSON.stringify({viewport,before,after,errors}));await c.close();
}}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
