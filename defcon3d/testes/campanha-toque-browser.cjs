const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
 const c=await b.newContext({viewport:{width:800,height:360},hasTouch:true,isMobile:true}),p=await c.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const d=await c.newCDPSession(p),url=process.env.QA_URL;
 assert(url);await p.goto(url);await p.getByRole('button',{name:'Decolar'}).tap();await p.getByRole('button',{name:'Silenciar som'}).tap();
 const read=()=>p.evaluate(()=>window.defconVoo.read());
 const point=async (name,id)=>{const r=await p.getByRole('button',{name,exact:true}).boundingBox();return{x:r.x+r.width/2,y:r.y+r.height/2,id};};
 const all=[await point('Freio',1),await point('Disparar',2)];
 const anchor=all[0].x+24;all[0].x=anchor;
 const send=(type,touchPoints)=>d.send('Input.dispatchTouchEvent',{type,touchPoints});
 await send('touchStart',all);
 let old,prev=0,ticks=0,lastDefense=-99;const start=Date.now(),limit=Number(process.env.QA_SECONDS||320)*1000,dir=process.env.QA_DIR;
 if(dir)fs.mkdirSync(dir,{recursive:true});
 while(Date.now()-start<limit){
  const t=await read(),g=t.combat,stage=g.progress.capitalPending?'Nêmesis':g.progress.rank+1;
  if(stage!==old||g.outcome){old=stage;console.log('stage',JSON.stringify({stage,age:g.age,kills:g.kills,hull:g.hull,protections:g.protections,outcome:g.outcome}));if(dir)await p.screenshot({path:dir+'/'+stage+(g.outcome?'-'+g.outcome:'')+'.jpg',type:'jpeg',quality:75});}
  if(g.outcome)break;
  const defense=p.getByRole('button',{name:'Defesa',exact:true});
  if(g.enemy&&g.age-lastDefense>=7.6&&await defense.isEnabled()){
   await send('touchEnd',[]);
   await send('touchStart',[await point('Defesa',2)]);
   await p.waitForTimeout(230);
   await send('touchEnd',[]);
   lastDefense=g.age;prev=0;all[0].x=anchor;
   await send('touchStart',all);
  }
  let delta=0;
  if(g.enemy){const pl=t.player,yaw=Math.atan2(pl.x-g.enemy.x,pl.z-g.enemy.z),angle=Math.atan2(Math.sin(yaw-pl.yaw),Math.cos(yaw-pl.yaw));if(Math.abs(angle)>.13)delta=-Math.sign(angle)*54;}
  if(delta!==prev){all[0].x=anchor+delta;await send('touchMove',all);prev=delta;}
  ticks++;await p.waitForTimeout(64);
 }
 await send('touchEnd',[]);
 const last=await read();console.log(JSON.stringify({type:'campanha dirigida por dois contatos emulados no Chromium, sem alterar estado',url,viewport:'800x360',ticks,last,errors}));
 assert.deepEqual(errors,[]);assert.equal(last.combat.outcome,'protected');assert.equal(last.combat.progress.total,24);assert(last.combat.kills.pilot>0&&last.combat.kills.defense>0);
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
