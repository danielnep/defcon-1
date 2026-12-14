import test from 'node:test';
import assert from 'node:assert/strict';
import {radarProject,radarMark,arenaContacts,arenaTelemetry,portalCurve,BASE_OUTLINE,COMBAT_MODES} from '../dist/arena-v9.mjs';

test('projeção norte-fixo não usa a direção da nave e limita extremos sem setas acidentais',()=>{
 const p={x:24,y:-18,angle:0}, target={x:24,y:-800}, q=radarProject(target,p,352,190);
 assert.deepEqual(q,radarProject(target,{...p,angle:Math.PI},352,190));
 assert.ok(q[1]<95);assert.equal(q[0],176);
 const [x,y,out]=radarProject({x:80000,y:-50000},p,352,190);
 assert.ok(x<352&&y>=0&&out);
 assert.equal(BASE_OUTLINE.length,22);assert.ok(BASE_OUTLINE.some(([x,y])=>x===-87&&y===27));
 for(const id of ['pilot','ally','hostile','courier','carrier'])assert.equal(radarMark(id),'arrow');
 for(const id of ['base','asteroid','portal','earth'])assert.equal(radarMark(id),id);
});
test('Base e portal terrestre são reais na campanha, ausentes em sobrevivência e duelo',()=>{
 const player={x:0,y:0,dashCd:1,reserveUsed:false};const orbitalDock={x:20,y:80,hp:12,maxHp:12,r:96,wings:[{x:15,y:20,hp:2}]};
 const options={time:42,player,orbitalDock,earthPassage:{breaches:1},enemies:[{x:35,y:47,hp:1,warning:1}],asteroids:[{x:100,y:30}],reserveEnabled:true,dashMax:4};
 assert.equal(arenaContacts({...options,mode:'campaign'}).filter(i=>i.type==='portal').length,2);
 assert.equal(arenaTelemetry({...options,mode:'campaign'}).earth,2);
 assert.equal(arenaTelemetry({...options,mode:'campaign'}).boost,75);
 for(const id of ['endless','duel']){
  const g={...options,mode:id};
  assert.equal(arenaTelemetry(g).earth,null);
  assert.ok(!arenaContacts(g).some(r=>r.type==='base'));
 }
 assert.deepEqual(Object.keys(COMBAT_MODES),['campaign','endless','duel']);
});
test('redemoinho evolui sem alterar alcance ou centro',()=>{
 const a=portalCurve(.25,0),b=portalCurve(.78,0);
 assert.notDeepEqual(a,b);assert.ok(Math.abs(Math.hypot(...a[17])-Math.hypot(...b[17]))<1e-12);
 assert.notDeepEqual(a,portalCurve(.25,1));
});
test('recorde usa segundos inteiros por piloto e dificuldade, sem substituir placar original',async()=>{
 const {recordSurvival}=await import('../dist/arena-v9.mjs');
 const m=new Map([['records','original']]);const storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 assert.equal(recordSurvival(storage,'pilot-1','pilot',142.8),142);
 assert.equal(recordSurvival(storage,'pilot-1','pilot',87),142);
 assert.equal(recordSurvival(storage,'pilot-1','pilot'),142);
 assert.equal(recordSurvival(storage,'pilot-1','ace'),0);
 assert.equal(recordSurvival(storage,'pilot-2','pilot'),0);
 assert.equal(m.get('records'),'original');
});
test('V9: disparos comuns não trincam rocha; dois impactos distintos quebram e não suspendem voo',async()=>{
 const {Game}=await import('../dist/engine.mjs');
 const {damageRock,rockState,playerRockContacts}=await import('../dist/asteroid-impact.mjs');
 const r={x:0,y:0,r:40};const g=new Game({reform:true,mode:'campaign',manualFlight:true});
 g.startFlight();g.asteroids=[r];const original=rockState(g,r).hp;
 assert.equal(damageRock(g,r,45,{source:'shot',owner:'player'}),false);
 assert.equal(rockState(g,r).hp,original);
 const contact=t=>{g.time=t;Object.assign(g.player,{x:-51,y:0,vx:215,vy:0,hp:78});playerRockContacts(g);};
 contact(1);const after=rockState(g,r).hp;
 assert.ok(after<original&&after>0);assert.equal(g.flightAwaiting,null);
 contact(1.1);assert.equal(rockState(g,r).hp,after);
 contact(2);assert.ok(!g.asteroids.includes(r));assert.equal(g.flightAwaiting,null);
});
test('V9: ré 40% acima da de referência, decolagem ainda exige comando',async()=>{
 const { flightThrust }=await import('../dist/navigation.mjs');
 const { Game }=await import('../dist/engine.mjs');
 const std={x:0,y:0,vx:0,vy:0},v9={...std};
 for(let i=0;i<90;i++){
  flightThrust(std,0,215,false,.02,1,true,true,1);
  flightThrust(v9,0,215,false,.02,1,true,true,1.4);
 }
 assert.ok(Math.abs(v9.vx/std.vx-1.4)<1e-10);
 flightThrust(v9,0,215,false,.02,1,false,true,1.4);
 assert.ok(v9.vx>std.vx*1.4);
 const g=new Game({mode:'campaign',reform:true,manualFlight:true});
 assert.equal(g.flightAwaiting,'launch');assert.ok(g.startFlight());assert.equal(g.flightAwaiting,null);
});
test('V9: campanha mantém Base real; sobrevivência e duelo não repõem objetivos ou reforços de Base',async()=>{
 const {Game}=await import('../dist/engine.mjs');
 assert.ok(new Game({mode:'campaign',reform:true}).orbitalDock);
 for(const mode of ['endless','duel']){
  const g=new Game({mode,reform:true,manualFlight:true});
  assert.equal(g.orbitalDock,null);g.startFlight();
  for(let i=0;i<280;i++)g.update(.02);assert.equal(g.orbitalDock,null);
 }
 assert.ok(new Game({mode:'endless',reform:false}).orbitalDock);
});
test('radar separa Base e portal próximos sem girar nem falsear o norte; mantém referência original',async()=>{
 const {placeRadarGlyphs}=await import('../dist/arena-v9.mjs');
 const p={x:0,y:0,angle:1},base={type:'base',x:-750,y:330},portal={type:'portal',x:-608,y:294};
 const marks=placeRadarGlyphs([portal,base,{...p,type:'pilot'}],p,352,190);
 const b=marks.find(a=>a.t.type==='base'),v=marks.find(a=>a.t.type==='portal');
 assert.equal(b.gx,b.x);assert.ok(Math.hypot(b.gx-v.gx,b.gy-v.gy)>b.size+v.size);
 assert.deepEqual(marks.map(a=>[a.gx,a.gy]),placeRadarGlyphs([portal,base,{...p,angle:3,type:'pilot'}],{...p,angle:3},352,190).map(a=>[a.gx,a.gy]));
});

test('a separação da pausa é exclusiva do V9 desktop, sem empilhar sobre o radar compacto',async()=>{
 const {readFile}=await import('node:fs/promises');
 const css=await readFile(new URL('../dist/arena-v9.css',import.meta.url),'utf8');
 const matches=[...css.matchAll(/([^{}\n]*#pause)\{([^}]+)\}/g)];
 assert.equal(matches.length,2);
 for (const [,selector] of matches) {
  assert.match(selector,/\[data-v9-arena="yes"\]\[data-layout="desktop"\]/);
  assert.match(selector,/#hud\[data-reform="yes"\]/);
 }
 assert.match(matches[0][2],/top:calc\(var\(--safe-top\) \+ 4px\)/);
 assert.match(matches[0][2],/bottom:auto/);
 assert.match(matches[1][2],/\+ 151px/);
});
