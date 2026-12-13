const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
 const c=await b.newContext({viewport:{width:800,height:360},hasTouch:true,isMobile:true});
 const p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));p.setDefaultTimeout(45000);
 const base=process.env.QA_BASE||'http://127.0.0.1:'+process.env.QA_PORT;
 const o=process.env.QA_DIR;fs.mkdirSync(o,{recursive:true});
 await p.goto(base+'/jogo.html');assert.equal(await p.getByRole('link',{name:'Retomar campanha'}).count(),0);
 await p.getByRole('link',{name:'Campanha',exact:true}).tap();await p.getByRole('button',{name:'Decolar'}).tap();
 await p.keyboard.down('Space');await p.waitForFunction(()=>window.defconVoo.read().combat.progress.rank===1);
 await p.keyboard.up('Space');const first=await p.evaluate(()=>window.defconVoo.read().combat);assert.equal(first.kills.pilot,2);
 await p.getByRole('link',{name:'Menu',exact:true}).tap();
 await p.getByRole('link',{name:'Retomar campanha'}).waitFor();
 await p.screenshot({path:path.join(o,'retomar-no-menu.jpg'),type:'jpeg',quality:81});
 await p.getByRole('link',{name:'Retomar campanha'}).tap();await p.getByRole('button',{name:'Decolar'}).tap();
 await p.waitForFunction(()=>window.defconVoo.read().combat.progress.rank===1);
 const resumed=await p.evaluate(()=>window.defconVoo.read().combat);
 assert.equal(resumed.progress.total,2);assert.equal(resumed.kills.pilot,2);assert.equal(resumed.protections,3);
 assert.deepEqual(err,[]);console.log(JSON.stringify({viewport:'800x360',continuaNoInicioDaOnda:true,first,resumed,errors:err}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
