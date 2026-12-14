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
