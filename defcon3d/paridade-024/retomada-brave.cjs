const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=process.env.DEFCON_RUNTIME;
const mime={'.html':'text/html; charset=utf-8','.mjs':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2'};
const s=root?http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname;
 const f=path.resolve(root,'.'+(name==='/'?'/index.html':name));
 if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res);
}):null;
const out=process.env.QA_DIR;
(async()=>{
 if(s)await new Promise(r=>s.listen(0,'127.0.0.1',r));
 const base=root?'http://127.0.0.1:'+s.address().port+'/':process.env.DEFCON_QA_URL;
 const browser=await chromium.launch({headless:false,executablePath:process.env.DEXT_BRAVE,chromiumSandbox:false,
   args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking']});
 try{
  const sizes=process.env.QA_ONE==='portrait'?[{width:390,height:720}]:process.env.QA_ONE?[{width:800,height:360}]:[{width:800,height:360},{width:390,height:720}];
  const proof=[];
  for(const v of sizes){
   const c=await browser.newContext({viewport:v,hasTouch:true,isMobile:true,serviceWorkers:'block'});
   const p=await c.newPage(), errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(22000);
   const go=()=>p.goto(base+(base.includes('?')?'&':'?')+'qa=1&layout=mobile');
   const read=()=>p.evaluate(()=>readCockpitQA()); const engage=p.locator('#flight-engage');
   await go();let revision=await p.locator('meta[name=defcon-revision]').getAttribute('content');
   if(process.env.QA_REVISION)assert.equal(revision,process.env.QA_REVISION);
   await p.locator('#flight-mode').tap(); await p.locator('#start').tap();await engage.tap();
   await p.waitForFunction(()=>readCockpitQA().time>.4);
   let heading='',target=null,lastBoost=-8;const started=Date.now();
   for(;Date.now()-started<60000;){
    const g=await read();if(g.waiting==='impact')break;
    if(!g.playing)throw Error('voo livre terminou');
    let rock=g.rocks.find(x=>x.id===target);
    if(!rock){rock=g.rocks[0];target=rock?.id;}
    if(rock){
      const a=Math.atan2(rock.y-g.py,rock.x-g.px)-g.angle,d=Math.atan2(Math.sin(a),Math.cos(a));
      const k=Math.abs(d)>.15?(d<0?'ArrowLeft':'ArrowRight'):'';
      if(k!==heading){if(heading)await p.keyboard.up(heading);if(k)await p.keyboard.down(k);heading=k;}
      if(!k&&g.time-lastBoost>3&&Math.hypot(rock.y-g.py,rock.x-g.px)>90){await p.keyboard.press('Space');lastBoost=g.time;}
    }
    await p.waitForTimeout(40);
   }
   if(heading)await p.keyboard.up(heading);
   const impact=await read();assert.equal(impact.waiting,'impact',JSON.stringify(impact));
   const notice=p.locator('#operational-alert');
   await p.waitForFunction(()=>document.getElementById('operational-alert').dataset.notice==='impact-flight');
   const wording=await notice.locator('strong').textContent();
   assert.match(wording,/RETOME O VOO/);await engage.waitFor({state:'visible',timeout:8000});
   await p.screenshot({path:path.join(out,'impact-'+v.width+'.png')});
   await engage.tap();await p.waitForFunction(()=>readCockpitQA().waiting===null);
   await p.waitForFunction(()=>document.getElementById('operational-alert').dataset.notice!=='impact-flight');
   await engage.waitFor({state:'hidden',timeout:8000});assert.deepEqual(errors,[]);
   proof.push({revision,viewport:v,mode:'voo livre',realInputs:'setas e Espaço em navegador; retomada por toque',impact:impact.rockHullHits,
               observed:wording,resumed:true,errors});
   // Campanha em aba limpa e sem save injetado; não confundir abertura com uma vitória integral.
   if(!process.env.QA_FAST){
    await go();
    await p.locator('#campaign-mode').tap();await p.locator('#start').tap();
    assert.equal(await p.locator('#resume-run').isVisible(),false);
    await p.waitForFunction(()=>document.getElementById('flight-engage')&&!document.getElementById('flight-engage').hidden);
    await engage.tap();
    await p.waitForFunction(()=>{const g=readCockpitQA();return g.playing&&g.mode==='campaign'&&g.time>.8&&g.escalation.wave===0},null,{timeout:20000});
    const g=await read();assert(g.dock.hp>0);assert(!g.boss);
    await p.screenshot({path:path.join(out,'abertura-'+v.width+'.png')});
    proof.push({revision,viewport:v,mode:'campanha',wave:g.escalation.wave+1,base:g.dock.hp,motherPremature:false,endedFullCampaign:false,errors});
   }
   await c.close();
  }
  console.log(JSON.stringify(proof));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>s?.close());
