const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
 const p=await b.newPage({viewport:process.env.QA_PORTRAIT?{width:390,height:720}:{width:800,height:360},isMobile:true,hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(process.env.QA_URL+'?qa=1&layout=mobile');await p.locator('#splash').waitFor({state:'hidden'});assert.equal(await p.locator('meta[name=defcon-revision]').getAttribute('content'),process.env.QA_REV);
 await p.locator('#difficulty').selectOption('cadet');await p.locator('#start').tap();const go=p.locator('#flight-engage');if(await go.isVisible())await go.tap();
 await p.locator('#tactical-toggle').tap();await p.locator('#wing-recall').tap();await p.locator('#tactical-toggle').tap();
 const read=()=>p.evaluate(()=>readCockpitQA());let last='',seen=0;const meters=[];let lastMeter='';let dummy=0,axis='',brake=false,lastTick=-1;const finish=Date.now()+190000;
 for(;Date.now()<finish;){
  const state=await read();const alert=state.alert||'';
  const hud=await p.evaluate(()=>{const item=document.getElementById('earth-integrity'),n=document.getElementById('earth-integrity-number'),rect=id=>{const e=document.getElementById(id);const q=e.getBoundingClientRect();return e.hidden||!q.width||!q.height?null:[q.left,q.top,q.right,q.bottom];};return {v:n.textContent,r:rect('earth-integrity'),base:rect('station-integrity'),alert:rect('operational-alert'),radar:rect('orbital-minimap'),pips:[...item.querySelectorAll('b')].map(x=>getComputedStyle(x).backgroundColor),screen:[innerWidth,innerHeight]};});
  if(hud.r&&hud.v!==lastMeter){lastMeter=hud.v;const cross=(a,b)=>b&&a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];assert(hud.base);assert(!cross(hud.r,hud.base)&&!cross(hud.r,hud.alert),'Medidores ou aviso se sobrepõem');assert(hud.r[0]>=0&&hud.r[1]>=0&&hud.r[2]<=hud.screen[0]&&hud.r[3]<=hud.screen[1]);
    const intact=hud.pips.filter(x=>x!=='rgba(0, 0, 0, 0)'&&x!=='transparent').length;assert.equal(intact,Number.parseInt(hud.v,10));meters.push(hud.v);
    console.log('METER',JSON.stringify({hud,at:state.time,revision:process.env.QA_REV}));await p.screenshot({path:path.join(process.env.QA_DIR,'defesa-'+hud.screen[0]+'-'+intact+'.png')});
  }
if(/^(approach|descent):/.test(alert)&&alert!==last){last=alert;
   const label=await p.locator('#operational-alert').innerText();
   console.log('CORREDOR',JSON.stringify({alert,label,at:state.time,base:state.dock?.hp,revision:process.env.QA_REV}));if(alert.startsWith('descent:')){seen++;await p.screenshot({path:path.join(process.env.QA_DIR,'descida-'+seen+'.png')});}
  }
  if(!state.playing){const title=await p.locator('#modal-title').innerText();const info=await p.locator('.debrief-telemetry .stat').allInnerTexts();console.log('FINAL',JSON.stringify({seen,title,info,why:state.missionFailure,at:state.time,base:state.dock?.hp,errors}));await p.screenshot({path:path.join(process.env.QA_DIR,'resultado.png')});return;}
  if(state.waiting==='impact')await go.tap();
  const dist=Math.hypot(state.px-state.dock.x,state.py-state.dock.y);
  const dir=Math.atan2(state.dock.y-state.py,state.dock.x-state.px)+(dist<240?Math.PI*.64:.20)-state.angle;
  const turn=Math.atan2(Math.sin(dir),Math.cos(dir));
  const next=Math.abs(turn)>.12?(turn>0?'ArrowRight':'ArrowLeft'):'';
  if(next!==axis){if(axis)await p.keyboard.up(axis);if(next)await p.keyboard.down(next);axis=next;}
  const shouldBrake=dist<215;if(shouldBrake!==brake){brake=shouldBrake;if(brake)await p.keyboard.down('ArrowDown');else await p.keyboard.up('ArrowDown');}
  const tick=Math.floor(state.time/10);if(tick!==lastTick){lastTick=tick;console.log('OBS',JSON.stringify({at:state.time,dist:Math.round(dist),foes:state.hostiles,base:state.dock.hp,kills:state.kills,alert}));}
  if(meters.length>=2||state.time>70){assert(meters.includes('3 / 3'));assert.deepEqual(errors,[]);console.log('LIMITE',JSON.stringify({seen,at:state.time,base:state.dock?.hp,meters,errors}));return;}
  await p.waitForTimeout(62);
 }
 console.log('LIMITE',JSON.stringify({seen,at:(await read()).time,errors}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
