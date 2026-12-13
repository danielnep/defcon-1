const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');const root=path.resolve('dist');const evidence=process.env.QA_SCREENSHOTS||'.';const screen=f=>path.join(evidence,f);fs.mkdirSync(evidence,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});

const inspectGame=async p=>{await p.evaluate(async()=>{const {Game}=await import('/engine.mjs');const update=Game.prototype.update;Game.prototype.update=function(...a){window.qaGame=this;const value=update.apply(this,a);const action=window.qaNextTick;if(action){window.qaNextTick=null;action(this);}return value;};});};

(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM||undefined});try{
for(const [w,h,mobile] of [[360,640,true],[1280,720,false]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:mobile,isMobile:mobile,serviceWorkers:'block',deviceScaleFactor:1});const p=await ctx.newPage();
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(14000);
 await p.goto('http://127.0.0.1:'+server.address().port+'/?reforma=1&layout='+(mobile?'mobile':'desktop'));
 await p.locator('#settings').click();await p.locator('#modal-close').click();
 const first=await p.locator('#start').boundingBox();assert(first&&first.y>=0&&first.y+first.height<=h,'Jogar fora da primeira tela '+JSON.stringify(first));
 await p.screenshot({path:screen('reforma-menu-'+w+'.png'),timeout:9000});
 assert.equal(await p.getByRole('group',{name:'Modo de jogo'}).getByRole('button').count(),4);
 await p.locator('#hangar').click();await p.screenshot({path:screen('reforma-hangar-'+w+'.png'),timeout:9000});
 await p.locator('[data-ship="lancer"]').click();await p.locator('#use-ship').click();
 assert.match(await p.locator('#use-ship').innerText(),/NAVE SELECIONADA/);
 await p.locator('.hangar-engineering summary').click();
 await p.locator('[data-premium="boreal"]').click();assert.equal(await p.locator('[data-premium="boreal"]').getAttribute('aria-pressed'),'true');
 assert.match(await p.locator('.premium-simulation').innerText(),/14,24/);
 assert.match(await p.locator('.premium-simulation').innerText(),/3,56/);
 assert.equal(await p.locator('.premium-preview').getByRole('button',{name:'Comprar',exact:true}).count(),0);
 await p.locator('#modal-close').click();await inspectGame(p);
 await p.locator('#start').click();await p.waitForFunction(()=>window.qaGame?.flightAwaiting==='launch');if(mobile)await p.locator('#flight-engage').tap();else await p.keyboard.press('ArrowUp');
 await p.waitForFunction(()=>window.qaGame?.flightAwaiting===null);
 assert.match(await p.locator('#reform-rank').innerText(),/SONDA/);
 await p.evaluate(()=>{const g=window.qaGame;g.player.invul=60;for(let i=0;i<6;i++){const x=g.spawnEnemy('scout',g.player.x+180,g.player.y-140);g.killEnemy(x);}});
 await p.waitForFunction(()=>document.querySelector('#mission-card-title')?.textContent==='Eles perceberam nossa defesa');
 assert.equal(await p.evaluate(()=>window.qaGame.escalation.rank),0);
 const radio=await p.locator('#mission-card').boundingBox(),rankBox=await p.locator('#reform-rank').boundingBox(),radar=await p.locator('#orbital-minimap').boundingBox();
 assert(radio&&rankBox,'rádio e nível visíveis');
 const overlap=(a,b)=>a&&b&&a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;
 assert(!overlap(radio,rankBox)&&!overlap(radio,radar),'rádio não pode encobrir nível ou radar');
 assert.equal(await p.locator('#flight-mission').isVisible(),false,'o objetivo clássico não pode contradizer a onda atual');
 await p.screenshot({path:screen('reforma-alerta-'+w+'.png'),timeout:9000});
 await p.waitForFunction(()=>window.qaGame.escalation.rank===1,{},{timeout:16000});
 await p.waitForFunction(()=>document.querySelector('#reform-rank')?.textContent.includes('AGULHA'));
 if(mobile){
  const snapshot=await p.evaluate(()=>JSON.parse(localStorage.getItem('defcon1-reform-campaign-v1')));
  assert.equal(snapshot.rank,1);
  await p.reload();await inspectGame(p);
  await p.locator('#start').tap();await p.locator('#resume-run').tap();
  await p.waitForFunction(()=>window.qaGame?.flightAwaiting==='launch');
  await p.locator('#flight-engage').tap();
  await p.waitForFunction(()=>window.qaGame?.flightAwaiting===null);
  assert.equal(await p.evaluate(()=>window.qaGame.escalation.rank),1);
  assert.equal(await p.evaluate(()=>window.qaGame.reformKills[0]),6);
  assert.equal(await p.evaluate(()=>localStorage.getItem('defcon1-edition2016')),null);
  console.log('360×640: recarregou no navegador, retomou Agulha com seis Sondas e não escreveu no save clássico.');
 }

 assert.match(await p.locator('#reform-rank').innerText(),/AGULHA/);
 if(mobile){
  for(const [rank,quota] of [[1,8],[2,10],[3,12],[4,14],[5,16]]){
   await p.evaluate(({rank,quota})=>{const g=window.qaGame;g.player.invul=900;g.player.hp=g.player.maxHp;for(let i=0;i<quota;i++){const e=g.spawnEnemy('scout',g.player.x+270,g.player.y-170);if(e.reformRank!==rank)throw new Error('nível errado');g.killEnemy(e);}},{rank,quota});
   if(rank===5){
    await p.waitForFunction(()=>document.querySelector('#mission-card-title')?.textContent==='Nave-mãe a caminho',{},{timeout:18000});
    assert.equal(await p.evaluate(()=>window.qaGame.boss),null);
    await p.waitForFunction(()=>window.qaGame.escalation.mother&&window.qaGame.boss?.final,{},{timeout:20000});
    await p.screenshot({path:screen('reforma-nemesis-'+w+'.png'),timeout:9000});
    await p.evaluate(()=>{window.qaNextTick=g=>{Object.assign(g.boss,{x:g.player.x+310,y:g.player.y,warning:0,laser:0});};});
    await p.waitForFunction(()=>window.qaGame.beams.some(b=>b.side!=null&&b.locked&&b.warning>0));
    const windowSeconds=await p.evaluate(()=>window.qaGame.beams.find(b=>b.side!=null&&b.locked&&b.warning>0)?.lockWindow);
    assert.equal(windowSeconds,.4);
    await p.screenshot({path:screen('reforma-esquiva-'+w+'.png'),timeout:9000});
    await p.evaluate(()=>{window.qaNextTick=g=>{g.boss.warning=0;g.damageBoss(g.boss.hp);};});
    await p.waitForFunction(()=>document.querySelector('#modal-title')?.textContent.includes('Nêmesis abatida'));
    assert.match(await p.locator('#modal-content').innerText(),/Bastião de Ruptura/);
    assert.equal(await p.evaluate(()=>localStorage.getItem('defcon1-reform-campaign-v1')),null);
   }else await p.waitForFunction(k=>window.qaGame.escalation.rank===k,rank+1,{timeout:22000});
  }
  console.log('360×640: seis escalões, aviso antes da Nêmesis, vitória só após derrotar a nave-mãe; abates e dano antecipados por fixture.');
 }
 assert.equal(await p.evaluate(()=>localStorage.getItem('defcon1-edition2016')),null);
 assert.deepEqual(errors,[]);
 console.log(w+'×'+h+': menu visível, quatro modos, hangar equipa Lança, vitrine sem cobrança, aviso antes de Agulha, sem escrita no save real. 6 abates provocados em fixture, não campanha jogada completa.');
 await ctx.close();
}
}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
