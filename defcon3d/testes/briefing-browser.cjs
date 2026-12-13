const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
 const c=await b.newContext({viewport:{width:568,height:320},hasTouch:true,isMobile:true}),p=await c.newPage(),errors=[],report=[];
 p.on('pageerror',e=>errors.push(e.message));
 const origin=process.env.QA_URL||'http://127.0.0.1:'+process.env.QA_PORT;
 for(const [q,mode,includes] of [['?modo=campaign','Campanha','Sonda'],['?modo=infinite','Infinito','sem fim'],['?modo=duel','Duelo','Seis oponentes'],['?modo=invalido','Voo Livre','sem ataques'],['?missao=terra&modo=invalido','Defesa da Terra','descida']]){
  await p.goto(origin+'/voo.html'+q);
  await p.getByRole('heading',{name:mode,exact:true}).waitFor();
  assert((await p.locator('#briefing-goal').textContent()).includes(includes));
  const launch=p.getByRole('button',{name:'Decolar',exact:true});
  const d=await launch.boundingBox();assert(d&&d.y>0&&d.height>=44&&d.y+d.height<320);
  await launch.tap();await p.waitForFunction(()=>window.defconVoo.read().started);
  assert(!await p.locator('#ready').isVisible());
  report.push({mode,launch:true});
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({viewport:'568x320 toque emulado',report,errors}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
