const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
 const c=await b.newContext({viewport:{width:800,height:360},hasTouch:true,isMobile:true}),p=await c.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(120000);
 const root='http://127.0.0.1:'+process.env.QA_PORT,dir=process.env.QA_DIR;fs.mkdirSync(dir,{recursive:true});
 await p.goto(root+'/voo.html?modo=campaign');await p.getByRole('button',{name:'Decolar'}).tap();
 await p.getByRole('button',{name:'Silenciar som'}).tap();
 await p.keyboard.down('Space');await p.keyboard.down('KeyF');await p.keyboard.down('ArrowDown');
 let old=null,axis='',ticks=0;
 const limit=Number(process.env.QA_SECONDS||250)*1000,start=Date.now();
 const read=()=>p.evaluate(()=>window.defconVoo.read());
 while(Date.now()-start<limit){
  const t=await read(),g=t.combat;
  const stage=g.progress.capitalPending?'Nêmesis':(g.progress.rank+1);
  if(stage!==old||g.outcome){
   old=stage;console.log('stage',JSON.stringify({stage,age:g.age,kills:g.kills,hull:g.hull,protections:g.protections,outcome:g.outcome}));
   await p.screenshot({path:path.join(dir,'stage-'+stage+(g.outcome?'-'+g.outcome:'')+'.jpg'),type:'jpeg',quality:79});
  }
  if(g.outcome)break;
  let key='';
  if(g.enemy){
   const pl=t.player,dt=.1;
   const yaw=Math.atan2(pl.x-g.enemy.x,pl.z-g.enemy.z),angle=Math.atan2(Math.sin(yaw-pl.yaw),Math.cos(yaw-pl.yaw));
   if(Math.abs(angle)>.13)key=angle>0?'ArrowLeft':'ArrowRight';
  }
  if(axis!==key){if(axis)await p.keyboard.up(axis);axis=key;if(axis)await p.keyboard.down(axis);}
  ticks++;await p.waitForTimeout(64);
 }
 if(axis)await p.keyboard.up(axis);
 for(const k of ['Space','KeyF','ArrowDown'])await p.keyboard.up(k);
 const last=await read();assert.deepEqual(errors,[]);
 console.log(JSON.stringify({type:'partida completa por comandos reais de teclado, sem injetar estado',viewport:'800x360',ticks,last,errors}));
 assert.equal(last.combat.outcome,'protected');
 assert.equal(last.combat.progress.total,24);
 assert(last.combat.kills.pilot>=1);
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
