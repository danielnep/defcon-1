const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});try{
 const c=await b.newContext({viewport:{width:800,height:360},hasTouch:true,isMobile:true});
 await c.addInitScript(()=>{
   let analyser=null,ctx=null;
   const original=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(target,...rest){
    if(target===this.context.destination&&!analyser){
     ctx=this.context;analyser=ctx.createAnalyser();analyser.fftSize=256;original.call(this,analyser);
    }
    return original.call(this,target,...rest);
   };
   Object.defineProperty(window,'testMix',{value:()=>{if(!analyser)return null;
    const a=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(a);
    return {state:ctx.state,peak:Math.max(...a.map(Math.abs)),rms:Math.sqrt(a.reduce((p,v)=>p+v*v,0)/a.length)};
   }});
 });
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+process.env.QA_PORT+'/voo.html?missao=terra');
 await p.getByRole('button',{name:'Decolar'}).tap();
 const on=await (await p.waitForFunction(()=>{const x=window.testMix();return x?.peak>.008?x:false;},{},{timeout:15000})).jsonValue();assert(on.peak<.5);
 await p.getByRole('button',{name:'Silenciar som'}).tap();
 const muted=await (await p.waitForFunction(()=>{const x=window.testMix();return x?.peak<.001?x:false;},{},{timeout:15000})).jsonValue();
 await p.getByRole('button',{name:'Ativar som'}).tap();
 const restored=await (await p.waitForFunction(()=>{const x=window.testMix();return x?.peak>.008?x:false;},{},{timeout:15000})).jsonValue();
 assert(restored.peak>muted.peak*8);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({source:'medição do nó final do WebAudio, não escuta humana',on,muted,restored,errors}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
