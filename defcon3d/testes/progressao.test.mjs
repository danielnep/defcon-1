import test from 'node:test';import assert from 'node:assert/strict';
import {createProgress,creditThreat,profileFor,threats,mother} from '../src/progressao.mjs';
test('campanha libera 6 famílias por abates, anuncia a nave-mãe e só acaba ao vencer a nave-mãe',()=>{
 const p=createProgress('campaign');
 for(let i=0;i<threats.length;i++){
  assert.equal(profileFor(p),threats[i]);for(let j=1;j<threats[i].abates;j++)assert.equal(creditThreat(p),null);
  const n=creditThreat(p);assert.equal(n.kind,i===5?'mother':'wave');assert(!p.complete);
 }
 assert.equal(profileFor(p),mother);assert.equal(creditThreat(p).kind,'victory');assert(p.complete);
});
test('infinito recicla, duelo termina sem nave-mãe e a prova exige uma interceptação',()=>{
 const n=threats.reduce((s,t)=>s+t.abates,0),a=createProgress('infinite'),b=createProgress('duel');
 for(let i=0;i<n;i++){creditThreat(a);creditThreat(b);}
 assert.equal(a.rank,0);assert(!a.complete&&!a.capitalPending);
 assert(b.complete&&!b.capitalPending);assert.equal(creditThreat(createProgress()).kind,'victory');
});
