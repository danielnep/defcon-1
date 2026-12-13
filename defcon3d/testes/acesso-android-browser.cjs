const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
 const c=await b.newContext({viewport:{width:360,height:800},deviceScaleFactor:2,hasTouch:true,isMobile:true}),p=await c.newPage(),errors=[],bad=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&r.url().includes('/assets/'))bad.push(r.url());});
 const url='https://defcon-3d.hzsys.tech/reconstrucao-3d/voo.html?modo=campaign';
 await p.goto(url);
 await p.waitForFunction(()=>window.defconVoo?.read().camera,{},{timeout:20000});
 const check=await p.evaluate(()=>({title:document.title,sw:!!navigator.serviceWorker.controller,css:getComputedStyle(document.querySelector('#ready')).position,canvas:!!document.querySelector('canvas'),mode:window.defconVoo.read().session}));
 assert.equal(check.sw,false);assert.equal(check.css,'fixed');assert(check.canvas);assert.equal(check.mode,'campaign');
 await p.getByRole('button',{name:'Decolar',exact:true}).tap();await p.waitForFunction(()=>window.defconVoo.read().started);
 await p.screenshot({path:'/tmp/defcon3d-novo-link-android.jpg',type:'jpeg',quality:80});
 assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);console.log(JSON.stringify({url,android:'viewport 360x800, DPR2, toque emulado',check,started:true,errors,bad}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
