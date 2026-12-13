const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--window-size=1210,920']});
try{
const url=process.env.QA_URL||'http://127.0.0.1:4398/',dir=process.env.QA_DIR||'/tmp/defcon3d-018-private-qa';
fs.mkdirSync(dir,{recursive:true});
for(const viewport of [{width:800,height:360},{width:390,height:720},{width:568,height:320}]){
 const c=await b.newContext({viewport,hasTouch:true,isMobile:true,deviceScaleFactor:1}),p=await c.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',x=>{if(x.type()==='error'&&!x.text().includes('Failed to load resource'))errors.push(x.text());});
 p.setDefaultTimeout(16500);await p.goto(url+'?qa=1&layout=mobile');await p.locator('#menu').waitFor();
 const d=await c.newCDPSession(p),read=()=>p.evaluate(()=>window.readCockpitQA());
 const shot=async(n,target=p)=>{for(let i=0;;i++)try{return await target.screenshot({path:dir+'/'+viewport.width+'-'+n+'.jpg',quality:82,timeout:5000});}catch(e){if(i>2)throw e;await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));}};
 const names=[];
 if(viewport.width===800){
  await p.locator('#hangar').tap();
  for(const ship of ['vanguard','lancer','cyclone','bastion']){
   await p.locator('#modal [data-ship="'+ship+'"]').tap();
   assert.equal(await p.locator('#modal [data-ship="'+ship+'"]').getAttribute('aria-pressed'),'true');
   const image=await shot('hangar-'+ship,p.locator('#hangar-preview'));
   names.push(crypto.createHash('sha256').update(image).digest('hex'));
  }
  assert.equal(new Set(names).size,4);await p.locator('#modal-close').tap();
 }
 if(viewport.width!==800){
  await p.locator('#settings').tap();await p.locator('#toggle-control').tap();assert.match(await p.locator('#toggle-control').innerText(),/LADOS/);await p.locator('#modal-close').tap();
  await p.reload();await p.locator('#menu').waitFor();
 }
 await p.evaluate(()=>{window.__alertSamples=[];let last='';function f(){const t=window.readCockpitQA?.();const k=t?.alert??'';if(last!==k){const r=document.querySelector('#operational-alert').getBoundingClientRect(),a=document.querySelector('#orbital-minimap').getBoundingClientRect(),b=document.querySelector('#flight-telemetry').getBoundingClientRect();const overlap=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;window.__alertSamples.push({time:t.time,key:k,over:!!k&&(overlap(r,a)||overlap(r,b))});last=k;}requestAnimationFrame(f);}requestAnimationFrame(f);});
 await p.locator('#start').tap();await p.locator('#hud').waitFor();
 let s=await read();
 if(s.waiting==='launch')await p.locator('#flight-engage').tap();
 await p.waitForFunction(()=>window.readCockpitQA().time>.35);
 for(const id of ['orbital-minimap','flight-telemetry','hp-bar','shield-bar','pulse','dash'])assert(await p.locator('#'+id).isVisible(),id);
 assert.notEqual(await p.locator('#hp-bar').evaluate(e=>getComputedStyle(e).backgroundImage),await p.locator('#shield-bar').evaluate(e=>getComputedStyle(e).backgroundImage));
 assert.equal((await read()).controls,viewport.width===800?'joystick':'sides');
 const layout=await p.evaluate(()=>{const r=id=>document.getElementById(id).getBoundingClientRect();const z=r('orbital-minimap'),t=r('flight-telemetry'),m=r('operational-alert').width?r('operational-alert'):r('mission-card');const overlap=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;return{radarHealth:overlap(z,t),alertRadar:m.width&&overlap(m,z)||false,alertHealth:m.width&&overlap(m,t)||false,radarW:z.width,healthW:t.width,alertY:m.y};});
 assert(!layout.radarHealth&&!layout.alertRadar&&!layout.alertHealth,JSON.stringify(layout));
 await shot('hud');
 const start=await read(), point={x:viewport.width*.26,y:viewport.height*.56,id:1};
 await d.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
 if(start.controls==='joystick')await d.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,x:point.x-53,y:point.y+4}]});
 await p.waitForFunction(a=>Math.abs(Math.sin(window.readCockpitQA().angle-a))>.20,start.angle,{timeout:8500});
 await d.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 let turn='',observedFx=0,alertFrames=0,alertEnd=false,previous='';
 const begin=Date.now();
 while(Date.now()-begin<29000){
  s=await read();if(!s.playing)break;
  observedFx=Math.max(observedFx,s.fragments,s.particles);
  if(s.alert){++alertFrames;previous=s.alert;}else if(previous)alertEnd=true;
  const enemies=s.enemies.filter(e=>e.warning<=0);
  const target=enemies.sort((a,b)=>Math.hypot(a.x-s.px,a.y-s.py)-Math.hypot(b.x-s.px,b.y-s.py))[0];
  const heading=target?Math.atan2(target.y-s.py,target.x-s.px):s.angle;const diff=Math.atan2(Math.sin(heading-s.angle),Math.cos(heading-s.angle));
  const key=target&&Math.abs(diff)>.16?(diff>0?'ArrowRight':'ArrowLeft'):'';
  if(turn!==key){if(turn)await p.keyboard.up(turn);if(key)await p.keyboard.down(key);turn=key;}
  if(s.shotsObserved>1&&observedFx>0)break;
  await p.waitForTimeout(70);
 }
 if(turn)await p.keyboard.up(turn);
 const samples=await p.evaluate(()=>window.__alertSamples);assert(samples.some(x=>x.key.startsWith('rift:'))&&samples.some(x=>x.key.startsWith('contact:')),JSON.stringify(samples));assert(samples.every(x=>!x.over),JSON.stringify(samples));
 const final=await read(); assert(final.shotsObserved>0,JSON.stringify(final));assert(observedFx>0,JSON.stringify(final));assert.deepEqual(errors,[]);
 await shot('combat');
 const metric=await p.evaluate(()=>new Promise(ok=>{let last=0,arr=[];function f(t){if(last)arr.push(t-last);last=t;if(arr.length>=60){arr.sort((a,b)=>a-b);ok({p50:arr[30],p95:arr[57],max:arr[59]});return;}requestAnimationFrame(f);}requestAnimationFrame(f);}));
 console.log(JSON.stringify({viewport,controls:start.controls,layout,ships:names.length,shotsWithNoFireInput:final.shotsObserved,particlesOrFragments:observedFx,kills:final.kills,alertSamples:samples,metric,errors}));
 await c.close();
}
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});

