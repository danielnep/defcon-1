const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--window-size=1210,920']});try{
 const url=process.env.QA_URL||'http://127.0.0.1:4399/',dir=process.env.QA_DIR||'/tmp/defcon3d-019-tactical-private';
 fs.mkdirSync(dir,{recursive:true});
 for(const v of [{width:800,height:360},{width:390,height:720},{width:568,height:320}].filter(v=>!process.env.QA_ONLY||v.width===Number(process.env.QA_ONLY))){
  const c=await b.newContext({viewport:v,hasTouch:true,isMobile:true}),p=await c.newPage(),e=[];p.setDefaultTimeout(10000);p.on('pageerror',x=>e.push(x.message));
  p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))e.push(m.text());});
  await p.goto(url+'?qa=1&layout=mobile');await p.locator('#start').tap();const q=p.locator('#flight-engage');if(await q.isVisible())await q.tap();
  await p.waitForFunction(()=>window.readCockpitQA().time>.32);
  const rail=p.locator('#wing-balance');await rail.waitFor();
  const dim=await rail.boundingBox();assert(dim.height>=v.height*.27,JSON.stringify(dim));assert(dim.height>3*dim.width,JSON.stringify(dim));
  const d=await c.newCDPSession(p);const center=dim.x+dim.width/2;
  const down=async y=>d.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:center,y,id:11}]});
  const move=async y=>d.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:center,y,id:11}]});
  const up=async()=>d.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await down(dim.y+dim.height*.5);await move(dim.y+6);await up();
  await p.waitForFunction(()=>+document.querySelector('#wing-balance').value>=80,null,{timeout:3800});
  const high=+await rail.inputValue(),h=await rail.getAttribute('aria-valuetext');
  await down(dim.y+6);await move(dim.y+dim.height-6);await up();
  await p.waitForFunction(()=>+document.querySelector('#wing-balance').value<=20,null,{timeout:3800});
  const low=+await rail.inputValue(),l=await rail.getAttribute('aria-valuetext');
  assert.notEqual(h,l);
  const a=await p.evaluate(()=>{const box=id=>{const t=document.getElementById(id);return getComputedStyle(t).display==='none'?{width:0,height:0}:t.getBoundingClientRect();};const overlap=(r,s)=>r.width>0&&r.height>0&&s.width>0&&s.height>0&&r.left<s.right&&s.left<r.right&&r.top<s.bottom&&s.top<r.bottom;const v=box('wing-console'),m=box('orbital-minimap'),a=box('operational-alert'),z=box('flight-telemetry'),k=document.querySelector('.capacitor-hud').getBoundingClientRect();return{radar:overlap(v,m),health:overlap(v,z),alert:overlap(v,a),capacitor:overlap(v,k),guide:overlap(v,box('evolution-toast')),heading:document.getElementById('nav-heading').textContent,range:document.getElementById('nav-meta').textContent};});
  for(let i=0;;i++)try{await p.screenshot({path:dir+'/taticos-'+v.width+'.jpg',quality:84,timeout:6500});break;}catch(err){if(i>=2)throw err;await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));}
  assert(!a.radar&&!a.health&&!a.alert&&!a.capacitor&&!a.guide,JSON.stringify(a));assert.match(a.heading,/^\d{3}$/);assert.match(a.range,/1500/);
  assert.deepEqual(e,[]);console.log(JSON.stringify({viewport:v,verticalRailPixels:dim.height,attackAtTop:high,attackAtBottom:low,heading:a.heading,range:a.range,overlaps:[a.radar,a.health,a.alert,a.capacitor,a.guide],errors:e}));
  await c.close();
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});

