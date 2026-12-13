const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
 const c=await b.newContext({viewport:{width:800,height:360},hasTouch:true,isMobile:true});const p=await c.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://127.0.0.1:'+process.env.QA_PORT+'/voo.html?modo=campaign');
 await p.getByRole('button',{name:'Decolar'}).tap();
 await p.waitForFunction(()=>window.defconVoo.read().combat.age>1.5);
 const metrics=await p.evaluate(()=>new Promise(resolve=>{
  let last=null,a=[];function loop(now){
   if(last!==null)a.push(now-last);last=now;
   if(a.length>=75){a.sort((x,y)=>x-y);const d=window.defconVoo.read();resolve({p50:a[Math.floor(.5*a.length)],p95:a[Math.floor(.95*a.length)],max:a.at(-1),triangles:d.triangles,drawCalls:d.drawCalls,gpu:'Chromium WebGL 2 na VPS',frames:a.length});}
   else requestAnimationFrame(loop);
  }requestAnimationFrame(loop);
 }));
 assert(metrics.triangles<19000);assert.deepEqual(errs,[]);
 console.log(JSON.stringify({viewport:'800x360; VPS e raster por software, não aparelho físico',metrics,errs}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
