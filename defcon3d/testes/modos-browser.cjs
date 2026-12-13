const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
 const c=await b.newContext({viewport:{width:800,height:360},hasTouch:true,isMobile:true}),p=await c.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(60000);
 const d=await c.newCDPSession(p),root='http://127.0.0.1:'+process.env.QA_PORT+'/voo.html',dir=process.env.QA_DIR;
 fs.mkdirSync(dir,{recursive:true});
 const enter=async mode=>{await p.goto(root+(mode?'?modo='+mode:''));await p.waitForFunction(()=>window.defconVoo?.read().camera);await p.getByRole('button',{name:'Decolar'}).tap();};
 const read=()=>p.evaluate(()=>window.defconVoo.read());
 const shot=name=>p.screenshot({path:path.join(dir,name+'.jpg'),type:'jpeg',quality:83});
 await enter('campaign');
 const touches=[];for(const [i,n] of ['Freio','Disparar'].entries()){
  const b=await p.getByRole('button',{name:n,exact:true}).boundingBox();touches.push({x:b.x+b.width/2,y:b.y+b.height/2,id:i+1});
 }
 await d.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:touches});
 await p.waitForFunction(()=>window.defconVoo.read().combat.progress.rank===1);
 await d.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const campaign=await read();assert.equal(campaign.combat.kills.pilot,2);await shot('01-campanha-aviso-nivel');
 await p.waitForFunction(()=>window.defconVoo.read().combat.enemy?.type==='agulha');
 assert.equal((await read()).combat.enemy.maxHp,4);await shot('02-agulha');
 await enter('duel');await p.waitForFunction(()=>window.defconVoo.read().combat.enemy&&window.defconVoo.read().combat.age>4.1);
 const duel=await read();assert.equal(duel.session,'duel');assert.equal(duel.combat.phase,'incoming');assert.equal(duel.combat.protections,3);await shot('03-duelo');
 await enter('infinite');await p.waitForFunction(()=>window.defconVoo.read().combat.enemy);
 const endless=await read();assert.equal(endless.session,'infinite');await shot('04-infinito');
 await enter(null);await p.waitForFunction(()=>window.defconVoo.read().player.age>2.1);
 const free=await read();assert.equal(free.session,'free');assert.equal(free.combat.serial,0);assert.equal(free.combat.hull,100);
 await shot('05-voo-livre');assert.deepEqual(errors,[]);
 console.log(JSON.stringify({viewport:'800x360 toque emulado; campanha até a Agulha (2 abates por entrada), abertura dos demais modos',campaign:campaign.combat,duel:duel.combat,endless:endless.combat,free:free.combat,errors}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
