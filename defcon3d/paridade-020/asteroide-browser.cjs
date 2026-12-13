const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--window-size=1190,930']});try{
const url=process.env.QA_URL||'http://127.0.0.1:4401/',dir=process.env.QA_DIR||'/tmp/defcon3d-020-rocks-private';fs.mkdirSync(dir,{recursive:true});
for(const v of [{width:800,height:360},{width:390,height:720}]){
 const p=await b.newPage({viewport:v,isMobile:true,hasTouch:true});let key='',errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
 await p.goto(url+'?qa=1&layout=mobile');
 await p.locator('#settings').tap();assert(await p.locator('#modal .orbital-control-line').count()>0);assert.equal(await p.locator('#modal .orbital-card').count(),0);
 await p.locator('#modal-close').tap();
 assert.equal(await p.locator('.command-modes button.mode .mode-glyph').count(),4);
 await p.locator('#flight-mode').tap();await p.locator('#start').tap();const f=p.locator('#flight-engage');if(await f.isVisible())await f.tap();
 const read=()=>p.evaluate(()=>readCockpitQA());
 await p.waitForFunction(()=>readCockpitQA().time>.35);
 const before=await read();let locked=null,lastBoost=-5,done=null;
 const start=Date.now();while(Date.now()-start<42000){
 const g=await read();if(g.rockHullHits>before.rockHullHits&&g.hull<before.hull){done=g;break;}
 let r=locked&&g.rocks.find(a=>a.id&&a.id===locked);
 if(!r){r=g.rocks[0];locked=r?.id??null;}
 const angle=r?Math.atan2(r.y-g.py,r.x-g.px):g.angle;
 const d=Math.atan2(Math.sin(angle-g.angle),Math.cos(angle-g.angle)),k=Math.abs(d)>.13?(d>0?'ArrowRight':'ArrowLeft'):'';
 if(k!==key){if(key)await p.keyboard.up(key);if(k)await p.keyboard.down(k);key=k;}
 if(r&&Math.abs(d)<.13&&g.time-lastBoost>4&&Math.hypot(r.x-g.px,r.y-g.py)>95){await p.keyboard.press('Space');lastBoost=g.time;}
 await p.waitForTimeout(38);
 }
 if(key)await p.keyboard.up(key);
 assert(done,JSON.stringify(await read()));
 assert.equal(done.shield,before.shield);
 assert(done.hull>=before.hull-6);
 assert.deepEqual(errors,[]);
 await p.screenshot({path:dir+'/batida-'+v.width+'.jpg',quality:82});
 console.log(JSON.stringify({viewport:v,beforeHull:before.hull,afterHull:done.hull,shield:done.shield,impacts:done.rockHullHits-before.rockHullHits,visibleControls:'menu 4 actions + settings rows',input:'steer and accelerate with game keys, flight mode, no state injection',errors}));
 await p.close();
}
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});

