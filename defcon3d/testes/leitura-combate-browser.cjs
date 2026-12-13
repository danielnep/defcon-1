const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--window-size=1120,780']});
try{const dir=process.env.QA_DIR;fs.mkdirSync(dir,{recursive:true});const base=process.env.QA_URL||'http://127.0.0.1:'+process.env.QA_PORT;
for(const [mode,scheme] of [['joystick','Joystick'],['lateral','Teclas laterais']]){
 const c=await b.newContext({viewport:{width:800,height:360},hasTouch:true,isMobile:true});const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await p.goto(base+'/voo.html?modo=campaign');
 const button=n=>p.getByRole('button',{name:n,exact:true});
 async function shot(n){for(let i=0;;i++)try{await p.screenshot({path:dir+'/'+n+'.jpg',type:'jpeg',quality:84,timeout:6000});break;}catch(e){if(i>=2)throw e;await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));}}
 await button('Controles').tap();await p.getByRole('radio',{name:scheme,exact:true}).tap();await button('Voltar').tap();
 await button('Decolar').tap();
 await p.waitForFunction(()=>defconVoo.read().combat.age>.8);
 await shot('voo-'+mode+'-mesmo-instante');
 const state=await p.evaluate(()=>defconVoo.read());assert.equal(state.controlMode,mode);
 const d=await c.newCDPSession(p);
 const point=async(n,id)=>{const x=await button(n).boundingBox();return{x:x.x+x.width/2,y:x.y+x.height/2,id};};
 let hit=await point('Disparar',1);
 await d.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[hit]});
 await p.waitForFunction(()=>defconVoo.read().combat.progress.total>=1,null,{timeout:15000});
 await d.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const f=await p.evaluate(()=>defconVoo.read());assert.equal(f.combat.protections,3);assert(f.combat.kills.pilot>0);
 assert.deepEqual(errors,[]);
 await shot('interceptacao-'+mode);
 console.log(JSON.stringify({mode,personalInterception:f.combat.kills.pilot,earth:f.combat.protections,triangles:f.triangles,drawCalls:f.drawCalls,browserWindow:true,errors}));
 await c.close();
}
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});

