const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--window-size=1210,920']});try{
 const base=process.env.QA_URL||'http://127.0.0.1:4399/',before=process.env.QA_BASE||'http://127.0.0.1:4398/',dir=process.env.QA_DIR||'/tmp/defcon3d-019-private';
 fs.mkdirSync(dir,{recursive:true});
 const time=async p=>p.evaluate(()=>new Promise(ok=>{let last=0,a=[];function f(t){if(last)a.push(t-last);last=t;if(a.length===100){a.sort((x,y)=>x-y);ok({p50:a[50],p95:a[95],max:a.at(-1)});}else requestAnimationFrame(f);}requestAnimationFrame(f);}));
 async function play(url,viewport,label,reduced=false){
  const c=await b.newContext({viewport,isMobile:true,hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'}),p=await c.newPage(),e=[];
  p.setDefaultTimeout(16000);p.on('pageerror',x=>e.push(x.message));p.on('console',x=>{if(x.type()==='error'&&!x.text().includes('Failed to load resource'))e.push(x.text());});
  await p.goto(url+'?qa=1&layout=mobile');await p.locator('#start').tap();const f=p.locator('#flight-engage');if(await f.isVisible())await f.tap();
  await p.waitForFunction(()=>window.readCockpitQA().time>.35);
  const state=()=>p.evaluate(()=>window.readCockpitQA());
  const first=await state(),advance=p.locator('#dash');
  const fg=await p.evaluate(()=>{let a=document.querySelector('#orbital-minimap');let b=document.querySelector('#flight-telemetry');return [a.hidden,b.getBoundingClientRect().width>0];});
  assert.deepEqual(fg,[false,true]);
  await advance.tap();
  const d=await c.newCDPSession(p),v={x:viewport.width*.29,y:viewport.height*.58,id:1};
  await d.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[v]});await d.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...v,x:v.x-46,y:v.y-5}]});
  await p.waitForFunction(a=>Math.abs(Math.sin(window.readCockpitQA().angle-a))>.22,first.angle);
  await d.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForFunction(t=>window.readCockpitQA().time>t+1.22,first.time);
  const second=await state(),speed=await time(p);
  for(let i=0;;i++)try{await p.screenshot({path:dir+'/'+viewport.width+'-'+label+'.jpg',quality:82,timeout:7000});break;}catch(err){if(i>=2)throw err;await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));}
  assert.deepEqual(e,[]);
  if(label!=='before'){
   const x=first.background,y=second.background;assert(x&&y);
   if(reduced){assert.equal(x.time,0);assert.deepEqual(x.earth,y.earth);assert.deepEqual(x.moon,y.moon);}
   else{assert(y.time>x.time);assert(Math.hypot(x.earth.x-y.earth.x,x.earth.y-y.earth.y)>.06);assert.notDeepEqual(x.moon,y.moon);}
   for(const q of [x,y]){assert(q.moon.x-q.moon.r>0&&q.moon.x+q.moon.r<viewport.width);assert(q.moon.y-q.moon.r>0&&q.moon.y+q.moon.r<viewport.height);}
   console.log(JSON.stringify({viewport,label,sceneAnimated:!reduced,earthDelta:Math.hypot(x.earth.x-y.earth.x,x.earth.y-y.earth.y),moonDelta:Math.hypot(x.moon.x-y.moon.x,x.moon.y-y.moon.y),metric:speed,angleChanged:true,errors:e}));
  }else console.log(JSON.stringify({viewport,label,metric:speed,angleChanged:true,errors:e}));
  await c.close();
 }
 for(const v of [{width:800,height:360},{width:390,height:720}]){await play(before,v,'before');await play(base,v,'candidate');}
 await play(base,{width:390,height:720},'reduced',true);
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});

