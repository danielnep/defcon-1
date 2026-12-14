const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
for(const v of [{width:800,height:360},{width:390,height:720}]){
 const c=await b.newContext({viewport:v,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),errors=[];
 p.on('pageerror',x=>errors.push(x.message));
 await p.goto(process.env.QA_URL+'?qa=1&layout=mobile');await p.locator('#splash').waitFor({state:'hidden'});
 assert.equal(await p.locator('meta[name=defcon-revision]').getAttribute('content'),process.env.QA_REV);
 const menu=await p.evaluate(()=>Object.fromEntries(['pilot-profile','difficulty','survival-mode','start','hangar','help','flight-controls','settings'].map(id=>{const e=document.getElementById(id);if(!e)return [id,false];const q=e.getBoundingClientRect();return [id,q.width>0&&q.height>0&&q.bottom<=innerHeight&&q.right<=innerWidth]})));
 await p.screenshot({path:process.env.QA_DIR+'/menu-'+v.width+'.png'});
 if(await p.locator('#flight-controls').count()){
   const fc=p.locator('#flight-controls');assert.equal(await fc.inputValue(),'sides');
   await fc.selectOption('joystick');await p.reload();await p.locator('#splash').waitFor({state:'hidden'});assert.equal(await fc.inputValue(),'joystick');
   await fc.selectOption('sides');
  }
 else{await p.locator('#settings').tap();if((await p.locator('#toggle-control').innerText()).includes('JOYSTICK'))await p.locator('#toggle-control').tap();await p.locator('#modal-close').tap();}
 await p.locator('#flight-mode').tap();await p.locator('#start').tap();if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').tap();
 const q=()=>p.evaluate(()=>readCockpitQA()),cdp=await c.newCDPSession(p),data=[];
 await p.waitForFunction(()=>readCockpitQA().playing&&readCockpitQA().time>.65);
 assert.equal((await q()).controls,'sides');
 const touch=(x)=>cdp.send('Input.dispatchTouchEvent',{type:x===null?'touchEnd':'touchStart',touchPoints:x===null?[]:[{x,y:Math.round(v.height*.57),id:1}]});
 const diff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 for(const dir of [1,-1]){
  const a=await q();await touch(Math.round(v.width*(dir===1?.72:.28)));await p.waitForFunction(a=>readCockpitQA().time>=a, a.time+.38);
  const mid=await q();await touch(null);await p.waitForFunction(n=>readCockpitQA().time>=n,mid.time+.42);const end=await q();
  data.push({dir,angle:diff(a.angle,mid.angle),yaw:mid.view.yaw,bank:mid.view.bank,neutral:end.view.bank,duration:mid.time-a.time});
  if(process.env.QA_AFTER){assert(dir*diff(a.angle,mid.angle)>.48&&Math.abs(diff(a.angle,mid.angle))<1.54,JSON.stringify(data));assert.equal(mid.view.yaw,0);assert(-dir*mid.view.bank>.23);assert.equal(end.view.bank,0);}
 }
 await p.screenshot({path:process.env.QA_DIR+'/voo-'+v.width+'.png'});
 if(process.env.QA_AFTER){assert(Object.values(menu).every(Boolean),JSON.stringify(menu));assert(Math.abs(Math.abs(data[0].bank)-Math.abs(data[1].bank))<.055);assert.deepEqual(errors,[]);}
 console.log(JSON.stringify({v,menu,data,errors,fixture:false}));await c.close();
}
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
