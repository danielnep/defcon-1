import test from 'node:test';
import assert from 'node:assert/strict';
import {implosionFrame,IMPLOSION_TIME,shouldPlayCombatEffect} from '../dist/player-implosion.mjs';
import {Encounters} from '../dist/encounters.mjs';
test('death feedback contracts before fragments, then expires; reduced motion is shorter',()=>{
 assert.equal(implosionFrame(.1).phase,'collapse');
 assert.ok(implosionFrame(.2).scale<implosionFrame(.04).scale);
 assert.equal(implosionFrame(.28).phase,'release');
 assert.equal(implosionFrame(IMPLOSION_TIME),null);
 assert.equal(implosionFrame(.37,true),null);
});
test('only a strong first clear in Endless brings an earlier two-ship encounter',()=>{
 const state=(mode,shield)=>({mode,player:{shield,maxShield:100},enemies:[],kills:1,time:5,nearMisses:1});
 for(const [mode,shield,size,wait] of [['endless',85,2,.68],['endless',50,1,1.45],['campaign',85,1,1]]){
  const e=new Encounters();e.active={time:0,kills:0,size:1,shots:5,hits:2,dodges:0};
  e.update(state(mode,shield),0);
  assert.equal(e.size,size);
  assert.ok(Math.abs(e.ready-(5+wait))<.001);
 }
});

test('a fatal tick has no external explosion or duplicate hull impact but regular shots retain sound',()=>{
 assert.equal(shouldPlayCombatEffect('dead',true),false);
 assert.equal(shouldPlayCombatEffect('hurt',true),false);
 assert.equal(shouldPlayCombatEffect('hurt',false),true);
 assert.equal(shouldPlayCombatEffect('shot',true),true);
});
