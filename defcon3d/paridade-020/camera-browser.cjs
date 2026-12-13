const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--window-size=1210,920']});try{
 const base=process.env.QA_URL||'http://127.0.0.1:4400/',dir=process.env.QA_DIR||'/tmp/defcon3d-020-qa-private';fs.mkdirSync(dir,{recursive:true});
 for(const v of [{width:800,height:360},{width:390,height:720}]){
  const c=await b.newContext({viewport:v,isMobile:true,hasTouch:true}),p=await c.newPage(),errors=[];p.setDefaultTimeout(13000);
  p.on('pageerror',e=>errors.push(e.message));p.on('console',x=>{if(x.type()==='error'&&!x.text().includes('Failed to load resource'))errors.push(x.text());});
  await p.goto(base+'?qa=1&layout=mobile');await p.locator('#start').tap();const f=p.locator('#flight-engage');if(await f.isVisible())await f.tap();await p.waitForFunction(()=>readCockpitQA().view&&readCockpitQA().time>.25);
  const read=()=>p.evaluate(()=>readCockpitQA()),head=()=>p.locator('#nav-heading').innerText();
  const shot=async n=>{for(let i=0;;i++)try{await p.screenshot({path:dir+'/c-'+v.width+'-'+n+'.jpg',quality:82,timeout:6000});break;}catch(x){if(i>2)throw x;await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));}};
  const north=await head(),baseState=await read();
  await p.keyboard.down('ArrowLeft');
  await p.waitForFunction(()=>readCockpitQA().view.bank>.19);
  const left=await read();assert(Math.abs(Math.atan2(Math.sin(left.angle+left.view.yaw+Math.PI/2),Math.cos(left.angle+left.view.yaw+Math.PI/2)))<.18);await shot('esquerda');
  await p.keyboard.up('ArrowLeft');await p.keyboard.down('ArrowRight');
  await p.waitForFunction(()=>readCockpitQA().view.bank<-.19);
  const right=await read();assert(left.view.bank*right.view.bank<0);await shot('direita');
  await p.keyboard.up('ArrowRight');
  await p.waitForFunction(()=>Math.abs(readCockpitQA().view.bank)<.018);
  const neutral=await read();await shot('neutro');
  assert(Math.abs(left.angle-baseState.angle)>.1); // radar pode voltar a 000 após giro reverso
  await p.keyboard.down('ArrowDown');
  await p.waitForFunction(()=>readCockpitQA().view.pitch<-.10);
  const brake=await read();await p.keyboard.up('ArrowDown');
  await p.locator('#dash').tap();
  await p.waitForFunction(()=>readCockpitQA().view.pitch>.05);
  const boost=await read();
  await p.waitForFunction(()=>Math.abs(readCockpitQA().view.pitch)<.025);
  assert(await p.locator('#orbital-minimap').isVisible());
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({v,initial:baseState.view,left:left.view,right:right.view,neutral:neutral.view,brake:brake.view.pitch,boost:boost.view.pitch,radarHeading:await head(),errors}));
  await c.close();
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});

