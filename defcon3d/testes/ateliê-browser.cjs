const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
 const c=await b.newContext({viewport:{width:800,height:360},hasTouch:true,isMobile:true});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
 await p.goto('http://127.0.0.1:'+process.env.QA_PORT);await p.waitForFunction(()=>window.defcon3d?.read().frames>2);
 const out=process.env.QA_DIR;fs.mkdirSync(out,{recursive:true});
 const buttons=p.locator('#family button');assert.equal(await buttons.count(),10);
 const names=new Set();
 for(let i=0;i<10;i++){
  const choice=buttons.nth(i),name=await choice.innerText();
  await choice.tap();
  assert.equal(await p.locator('#ship-name').textContent(),name);
  assert(await p.locator('#ship-profile').isVisible());assert(await p.locator('#ship-span').isVisible());assert(await p.locator('#ship-length').isVisible());
  names.add(name);
 }
 assert.equal(names.size,10);assert.equal(await p.locator('details,summary,[aria-expanded]').count(),0);

 const read=()=>p.evaluate(()=>window.defcon3d.read());
 let field=[];
 for(const [m,views] of [['vanguarda',['orbita','frente']],['cargueiro',['frente','lado','popa']],['sonda',['orbita']]]){
  await p.locator('[data-ship='+m+']').tap();
  for(const v of views){
   await p.locator('[data-view='+v+']').tap();
   await p.waitForFunction(([m,v])=>window.defcon3d.read().choice===m&&window.defcon3d.read().view===v,[m,v]);
   const shot=await read();assert.match(shot.webgl,/WebGL 2/i);assert(shot.meshCount>=3);assert(shot.triangles<10000);field.push(shot);
   await p.screenshot({path:path.join(out,m+'-'+v+'.jpg'),type:'jpeg',quality:82});
  }
 }
 const a=field.filter(f=>f.choice==='cargueiro').map(v=>v.camera.map(x=>Math.round(x)).join());
 assert.equal(new Set(a).size,3);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({variants:names.size,hangar:'sem expansão; três detalhes visíveis por seleção',input:'toque emulado',viewport:'800x360',field,errors}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
