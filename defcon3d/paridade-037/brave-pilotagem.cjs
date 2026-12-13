const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{for(const viewport of [{width:800,height:360},{width:390,height:720}]){
 for(const mode of ['joystick','sides']){
  const c=await b.newContext({viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),errors=[];
  p.setDefaultTimeout(17000); p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.QA_URL+'?qa=1&layout=mobile');
  await p.locator('#splash').waitFor({state:'hidden'});
  if(process.env.QA_REV)assert.equal(await p.locator('meta[name=defcon-revision]').getAttribute('content'),process.env.QA_REV);
  await p.locator('#settings').tap();
  const opt=p.locator('#toggle-control'); const label={joystick:'JOYSTICK',sides:'LADOS DA TELA'}[mode]; await opt.waitFor();
  const first=await opt.boundingBox();
  assert(first.height>=44 && first.y>=0 && first.y+first.height<=viewport.height,'escolha fora da primeira dobra');
  if((await opt.innerText()).trim()!==label)await opt.focus(),await p.keyboard.press('Enter');
  assert.equal((await opt.innerText()).trim(),label);
  if(mode==='sides')assert.equal(await p.evaluate(()=>document.activeElement.id),'toggle-control','foco não preservado');
  const explanation=await p.locator('#pilot-controls-guide').innerText();
  assert(mode==='sides'?explanation.includes('Toque à esquerda'):explanation.includes('Arraste'));
  await p.screenshot({path:path.join(process.env.QA_DIR,'ajustes-depois-'+viewport.width+'-'+mode+'.png')});
  await p.reload();await p.locator('#splash').waitFor({state:'hidden'});
  await p.locator('#settings').tap();assert.equal((await opt.innerText()).trim(),label);
  await p.locator('#modal-close').tap();await p.locator('#campaign-mode').tap();await p.locator('#start').tap();await p.locator('#flight-engage').tap();
  await p.waitForFunction(()=>readCockpitQA().playing&&readCockpitQA().time>.5);
  const read=()=>p.evaluate(()=>readCockpitQA()),d=await c.newCDPSession(p),y=Math.round(viewport.height*.62),maneuvers=[];
  for(const sign of [-1,1]){
   const x=Math.round(viewport.width*(mode==='joystick'?.34:sign<0?.30:.70));
   const prev=(await read()).angle;
   await d.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
   if(mode==='joystick')await d.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+sign*46,y,id:1}]});
   await p.waitForFunction(s=>-s*readCockpitQA().view.bank>.18,sign);
   const g=await read();assert(g.controls===mode&&!g.braking);
   maneuvers.push({sign,angleBefore:prev,angle:g.angle,bank:g.view.bank}); await p.screenshot({path:path.join(process.env.QA_DIR,'voo-'+viewport.width+'-'+mode+'-'+sign+'.png')});
   await d.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await p.waitForFunction(()=>readCockpitQA().view.bank===0);
  }
  await p.keyboard.down('ArrowRight');await p.waitForFunction(()=>readCockpitQA().view.bank<-.18);await p.keyboard.up('ArrowRight');await p.waitForFunction(()=>readCockpitQA().view.bank===0);
  assert(await p.locator('#orbital-minimap').isVisible());assert.deepEqual(errors,[]);
  console.log(JSON.stringify({viewport,mode,first,explanation,maneuvers,neutral:(await read()).view.bank,keyboard:true,errors,fixture:false}));
  await c.close();
 }
}}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
