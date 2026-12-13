const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
 const c=await b.newContext({viewport:{width:800,height:360},hasTouch:true,isMobile:true,reducedMotion:'reduce'}),p=await c.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000);
 const base='http://127.0.0.1:'+process.env.QA_PORT,dir=process.env.QA_DIR;fs.mkdirSync(dir,{recursive:true});
 await p.goto(base+'/voo.html?modo=campaign');await p.getByRole('button',{name:'Decolar',exact:true}).tap();
 await p.waitForFunction(()=>document.querySelector('#alarm')?.dataset.kind==='rupture');
 const dimensions=()=>p.evaluate(()=>Object.fromEntries(['[data-control=brake]','[data-control=boost]','[data-control=fire]','[data-control=defense]','#pause','#alarm','#threat-edge','#combat-state','#wave-status','#status'].map(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return [s,{left:r.left,right:r.right,top:r.top,bottom:r.bottom,height:r.height,width:r.width,hidden:e.hidden}]})));
 const check=r=>{
  for(const name of ['[data-control=brake]','[data-control=boost]','[data-control=fire]','[data-control=defense]'])assert(r[name].height>=44&&r[name].width>=44);
  assert(r['[data-control=boost]'].right<r['[data-control=fire]'].left);
  assert(r['#pause'].bottom<r['#alarm'].top);
  for(const key of ['#combat-state','#wave-status','#status']){
   const a=r['#alarm'],b=r[key];assert(b.hidden||a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top,'Alerta cobre '+key);
  }
  if(!r['#threat-edge'].hidden)assert(r['#threat-edge'].top>r['#alarm'].bottom);
 };
 const wide=await dimensions();check(wide);await p.screenshot({path:path.join(dir,'paisagem.jpg'),type:'jpeg',quality:82});
 await p.setViewportSize({width:568,height:320});const compact=await dimensions();check(compact);await p.screenshot({path:path.join(dir,'paisagem-compacta.jpg'),type:'jpeg',quality:82});
 await p.setViewportSize({width:390,height:720});await p.waitForFunction(()=>window.defconVoo.read().fov>42);
 const slim=await dimensions();check(slim);await p.screenshot({path:path.join(dir,'retrato.jpg'),type:'jpeg',quality:82});
 await p.getByRole('button',{name:'Pausar',exact:true}).tap();assert(await p.getByText('Voo pausado',{exact:true}).isVisible());
 assert.deepEqual(errors,[]);console.log(JSON.stringify({input:'toque emulado',wide,compact,slim,errors}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
