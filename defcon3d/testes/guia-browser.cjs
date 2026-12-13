const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
 const c=await b.newContext({viewport:{width:800,height:360},hasTouch:true,isMobile:true,reducedMotion:'reduce'}),p=await c.newPage(),e=[];
 p.on('pageerror',x=>e.push(x.message));p.setDefaultTimeout(30000);
 const url='http://127.0.0.1:'+process.env.QA_PORT,dir=process.env.QA_DIR;fs.mkdirSync(dir,{recursive:true});
 await p.goto(url+'/jogo.html');await p.getByRole('link',{name:'Como jogar'}).tap();await p.waitForURL('**/guia.html');await p.getByRole('heading',{name:'Manual de voo'}).waitFor();
 assert.equal(await p.locator('li').count(),4);assert(await p.getByText('Corredor ciano').isVisible());
 await p.screenshot({path:path.join(dir,'01-guia.jpg'),type:'jpeg',quality:78});
 await p.getByRole('link',{name:'Decolar na campanha'}).tap();await p.getByRole('button',{name:'Decolar',exact:true}).tap();
 await p.waitForFunction(()=>document.querySelector('#alarm').dataset.kind==='rupture');
 assert(await p.getByText(/Ruptura detectada/).isVisible());await p.screenshot({path:path.join(dir,'02-alerta.jpg'),type:'jpeg',quality:78});
 await p.getByRole('button',{name:'Pausar'}).tap();assert(await p.getByText('Voo pausado').isVisible());
 assert.equal(await p.evaluate(()=>window.defconVoo.read().player.roll),0);assert.deepEqual(e,[]);
 console.log(JSON.stringify({viewport:'800x360 toque emulado',reducedMotion:true,guideItems:4,launch:true,ruptureAlert:true,pause:true,errors:e}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
