const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
 const c=await b.newContext({viewport:{width:800,height:360},hasTouch:true,isMobile:true});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(140000);
 const d=await c.newCDPSession(p),url='http://127.0.0.1:'+process.env.QA_PORT+'/voo.html?missao=terra',out=process.env.QA_DIR;
 fs.mkdirSync(out,{recursive:true});
 const open=async()=>{await p.goto(url);await p.waitForFunction(()=>window.defconVoo?.read().camera);await p.getByRole('button',{name:'Decolar'}).tap();};
 const snap=n=>p.screenshot({path:path.join(out,n+'.jpg'),type:'jpeg',quality:83});
 const read=()=>p.evaluate(()=>window.defconVoo.read().combat);
 const touch=async (...names)=>{
   const points=[];for(const [i,n] of names.entries()){const box=await p.getByRole('button',{name:n,exact:true}).boundingBox();assert(box);points.push({x:box.x+box.width/2,y:box.y+box.height/2,id:i+1});}
   await d.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
 };
 const release=()=>d.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await open();
 await touch('Freio','Disparar');await p.getByRole('heading',{name:'Terra protegida'}).waitFor();await release();
 assert((await read()).kills.pilot===1);const pilot=await read();await snap('01-interceptacao-piloto');
 await p.getByRole('button',{name:'Jogar de novo'}).tap();assert.equal((await read()).protections,3);
 await p.waitForFunction(()=>window.defconVoo.read().combat.phase==='descending');await snap('02-sonda-em-descida');
 await p.getByRole('button',{name:'Pausar',exact:true}).tap();
 const frozen=await read();assert(frozen.paused);await p.waitForTimeout(250);
 assert.equal((await read()).age,frozen.age);
 await p.getByRole('button',{name:'Continuar',exact:true}).tap();
 await touch('Defesa');await p.waitForFunction(()=>window.defconVoo.read().combat.outcome==='protected');await release();
 const defense=await read();assert(defense.kills.defense===1);await snap('03-interceptacao-defesa');
 await p.getByRole('button',{name:'Jogar de novo'}).tap();await touch('Freio');
 await p.waitForFunction(()=>window.defconVoo.read().combat.protections===2);const first=await read();assert.equal(first.outcome,null);await snap('04-primeiro-ataque');
 await p.getByRole('heading',{name:'Terra atingida'}).waitFor();await release();
 const defeat=await read();assert.equal(defeat.protections,0);assert.equal(defeat.serial,3);assert.equal(defeat.kills.pilot+defeat.kills.defense,0);
 assert.deepEqual(errors,[]);await snap('05-terra-atingida');
 console.log(JSON.stringify({mode:'prova WebGL 2 de Defesa da Terra',device:'toque emulado 800×360',pilot,defense,first,defeat,errors}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
