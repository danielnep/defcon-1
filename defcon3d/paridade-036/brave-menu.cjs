const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try {
 for(const viewport of [{width:800,height:360},{width:568,height:320},{width:390,height:720}]){
  const c=await b.newContext({viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),err=[];
  p.on('pageerror',e=>err.push(String(e)));
  await p.goto(process.env.QA_URL+'?layout=mobile');await p.locator('#start').waitFor();
  await p.locator('#splash').waitFor({state:'hidden'});
  const d=await p.evaluate(()=>{
   const rect=id=>{const el=document.getElementById(id),r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height];}
   return {viewport:[innerWidth,innerHeight],brand:document.querySelector('.command-brand').textContent.trim(),title:document.querySelector('h1').textContent,rects:Object.fromEntries(['start','pilot-profile','difficulty','survival-mode','hangar','help'].map(x=>[x,rect(x)])),menuWidth:document.querySelector('#menu').scrollWidth}
  });
  console.log(JSON.stringify(d));
  assert.equal(d.brand,'DextPlay');assert.equal(d.title,'DEFCON-1');
  for(const [id,[x,y,w,h]] of Object.entries(d.rects)){
   assert(x>=0 && y>=0 && w>0 && h>0 && x+w<=d.viewport[0]+1 && y+h<=d.viewport[1]+1,'fora do quadro '+id);
   if(['pilot-profile','difficulty','survival-mode'].includes(id))assert(h>=44,'altura menor que 44 '+id);
  }
  const [a,bx,cx,dx]=d.rects.start;
  for(const target of ['hangar','help','survival-mode']){
   const [x,y,w,h]=d.rects[target];
   assert(a+cx<=x || x+w<=a || bx+dx<=y || y+h<=bx,'Jogar cobre '+target);
  }
  assert.equal(await p.title(),'DEFCON-1 · DextPlay');
  assert(d.menuWidth<=d.viewport[0]+1);
  await p.screenshot({path:path.join(process.env.QA_DIR,'menu-036-depois-'+viewport.width+'.png')});
  await p.locator('#difficulty').selectOption('cadet');
  await p.locator('#survival-mode').selectOption('reserve');
  await p.locator('#flight-mode').tap();
  await p.locator('#survival-mode').waitFor({state:'hidden'});
  await p.locator('#campaign-mode').tap();
  assert.equal(await p.locator('#survival-mode').inputValue(),'reserve');
  await p.reload();await p.locator('#splash').waitFor({state:'hidden'});
  assert.equal(await p.locator('#difficulty').inputValue(),'cadet');
  await p.locator('#start').tap();await p.locator('#hud').waitFor();
  await p.locator('#pause').tap();await p.locator('#modal').waitFor();
  assert.deepEqual(err,[]);console.log(JSON.stringify({viewport,verified:['cadet persistente','reserva preservada','Voo livre sem reserva','Campanha abre com HUD','pausa funciona'],errors:err}));await c.close();
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
