const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
 for(const v of [{width:800,height:360},{width:390,height:720},{width:568,height:320}]){
 const c=await b.newContext({viewport:v,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),errors=[];p.on('pageerror',x=>errors.push(x.message));
 await p.goto(process.env.QA_URL+'?qa=1&layout=mobile');await p.locator('#splash').waitFor({state:'hidden'});
 assert.equal(await p.locator('meta[name=defcon-revision]').getAttribute('content'),process.env.QA_REV);
 const vol=await p.evaluate(async()=>{const {drawFighterVolume}=await import('./ship-volume.mjs');let counts=[],hashes=[],shot=[];for(const kind of ['player','lancer','cyclone','bastion'])for(const roll of [-.44,0,.44]){
 const cvs=document.createElement('canvas');cvs.width=cvs.height=170;const g=cvs.getContext('2d');g.translate(85,85);if(!drawFighterVolume(g,59,kind,roll))return {supported:false};let bright=0,opaque=0;const d=g.getImageData(0,0,170,170).data;let h=2166136261;
 for(let i=0;i<d.length;i+=4){if(d[i+3]<180)continue;opaque++;if(d[i]+d[i+1]+d[i+2]>690)bright++;h=Math.imul(h^d[i]^d[i+1]*3^d[i+2]*13,16777619);}
 counts.push({kind,roll,opaque,bright});hashes.push(h);if(kind==='player')shot.push(cvs.toDataURL());}
 return {supported:true,counts,hashes,shot};});
 assert(vol.supported);assert.equal(new Set(vol.hashes).size,12);assert(vol.counts.every(x=>x.opaque>700));
 if(v.width===800){const fs=require('node:fs');for(let i=0;i<3;i++)fs.writeFileSync(process.env.QA_DIR+'/malha-'+i+'.png',Buffer.from(vol.shot[i].split(',')[1],'base64'));}
 delete vol.shot;
 if(await p.locator('#flight-controls').count())await p.locator('#flight-controls').selectOption('joystick');
 await p.locator('#settings').tap();await p.locator('#toggle-frame-probe').tap();await p.locator('#modal-close').tap();
 await p.locator('#campaign-mode').tap();await p.locator('#start').tap();if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').tap();
 await p.waitForFunction(()=>readCockpitQA().time>2);
 const pos={x:Math.round(v.width*.28),y:Math.round(v.height*.60)},cdp=await c.newCDPSession(p);
 for(const sign of [-1,1]){
  const x=sign<0?pos.x:v.width-pos.x,y=pos.y;const end=x+sign*36;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:end,y,id:1}]});
  const pre=await p.evaluate(()=>readCockpitQA());await p.waitForFunction(t=>readCockpitQA().time>t,pre.time+.27);
  const q=await p.evaluate(()=>readCockpitQA());await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert(q.playing&&q.controls==='joystick');if(process.env.QA_AFTER)assert.equal(q.view.yaw,0);
 }
 const read=()=>p.locator('#frame-diagnostics').textContent();
 await p.waitForFunction(()=>/p99/.test(document.getElementById('frame-diagnostics').textContent));const fps=await read();assert.deepEqual(errors,[]);
 assert(await p.locator('#orbital-minimap').isVisible());await p.locator('#pause').tap();await p.locator('#continue').tap();
 console.log(JSON.stringify({v,vol,fps,errors}));await c.close();
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
