const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--window-size=1120,780']});try{
 const c=await b.newContext({viewport:{width:800,height:360},hasTouch:true,isMobile:true});const p=await c.newPage();
 const mode=process.env.QA_BASE,dir=process.env.QA_DIR;
 fs.mkdirSync(dir,{recursive:true});
 async function shot(n){for(let tries=0;;tries++)try{await p.screenshot({path:dir+'/'+n+'.jpg',type:'jpeg',quality:83,timeout:4500});break;}catch(e){if(tries>=3)throw e;await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));}}
 await p.goto(mode+'/jogo.html');await p.getByRole('link',{name:'Campanha',exact:true}).waitFor();await shot('menu');
 assert.equal(await p.getByRole('button',{name:'Controles',exact:true}).count(),0);
 await p.goto(mode+'/index.html');await p.waitForFunction(()=>window.defcon3d?.read().frames>2);await shot('hangar');
 await p.goto(mode+'/voo.html?modo=campaign');await p.getByRole('button',{name:'Decolar'}).tap();
 await p.waitForFunction(()=>window.defconVoo?.read().combat.age>.8);assert.equal(await p.getByRole('button',{name:'Virar à esquerda',exact:true}).count(),0);await shot('voo');
 console.log(JSON.stringify({mode,viewport:'800×360',visibleWindow:true,switchInMenu:false,lateralInFlight:false,controlsFromDOM:true}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});

