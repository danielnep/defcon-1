const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--window-size=1120,780']});try{
const c=await b.newContext({viewport:{width:800,height:360},hasTouch:true,isMobile:true});const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const dir=process.env.QA_DIR;fs.mkdirSync(dir,{recursive:true});
await p.goto(process.env.QA_URL);await p.getByRole('button',{name:'Decolar'}).tap();await p.getByRole('button',{name:'Silenciar som'}).tap();
await p.keyboard.down('Space');await p.keyboard.down('KeyF');let keys=new Set();const apply=async(w)=>{const n=new Set(w);for(const k of keys)if(!n.has(k))await p.keyboard.up(k);for(const k of n)if(!keys.has(k))await p.keyboard.down(k);keys=n;};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
let st='',prev=null,prevAge=0,moveUntil=0,moveEnd=0,moveDir=1,moveStart=0,acted=-1,evades=0,history=[];
const shot=async name=>{for(let i=0;;i++)try{await p.screenshot({path:dir+'/'+name+'.jpg',quality:83,timeout:7000});break;}catch(e){if(i>=2)throw e;await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));}};
const start=Date.now();let t;
while(Date.now()-start<400000){
 t=await p.evaluate(()=>window.defconVoo.read());const g=t.combat,pl=t.player,en=g.enemy,stage=g.progress.capitalPending?'Nêmesis':g.progress.rank+1;
 if(stage!==st||g.outcome){st=stage;const a={stage,age:g.age,kills:g.kills,hull:g.hull,protections:g.protections,outcome:g.outcome};console.log('stage',JSON.stringify(a));history.push(a);await shot('stage-'+stage+(g.outcome?'-'+g.outcome:''));}
 if(g.outcome)break;
 // Shift origin in the lull after each interception from offset to opposite offset.
 if(g.age>25&&!en&&acted!==g.progress.total&&g.progress.total%2===0){
  acted=g.progress.total;moveDir=pl.x>0?-1:1;moveStart=g.age;moveUntil=g.age+1.6;moveEnd=g.age+.83;evades++;
 }
 let desired=pl.yaw,thrust=false;
 if(g.age<moveUntil){
  desired=-moveDir*Math.PI*.48;
  thrust=g.age>=moveEnd&&Math.abs(wrap(desired-pl.yaw))<.51;
 }else if(en){
  const dt=g.age-prevAge,match=prev&&prev.serial===g.serial&&dt>.01&&dt<.4;
  const lead=Math.min(.36,Math.hypot(pl.x-en.x,pl.z-en.z)/35)*.84;
  const dx=match?(en.x-prev.x)/dt*lead:0,dz=match?(en.z-prev.z)/dt*lead:0;
  desired=Math.atan2(pl.x-en.x-dx,pl.z-en.z-dz);
 }
 const a=wrap(desired-pl.yaw),next=[];
 if(Math.abs(a)>.045)next.push(a>0?'ArrowLeft':'ArrowRight');
 next.push(thrust?'ArrowUp':'ArrowDown');await apply(next);
 prev=en?{x:en.x,z:en.z,serial:g.serial}:null;prevAge=g.age;
 await p.waitForTimeout(29);
}
await apply([]);await p.keyboard.up('Space');await p.keyboard.up('KeyF');
if(!t)throw Error('sem estado');
console.log(JSON.stringify({window:true,actions:'teclado por interface, impulso sob comando entre ondas e alvo por leitura, sem alterar estado',viewport:'800x360',evades,combat:t.combat,errors}));
assert.deepEqual(errors,[]);assert.equal(t.combat.outcome,'protected');assert.equal(t.combat.progress.total,24);
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});

