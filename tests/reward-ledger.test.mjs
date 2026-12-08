import test from 'node:test';
import assert from 'node:assert/strict';
import {applyReward,DEPOSIT_IDS,depositCredits} from '../dist/reward-ledger.mjs';
const victory={type:'claim-vespeiro',mode:'campaign',target:'vespeiro',destroyed:true,playerAlive:true,effectiveDamage:1};
test('first qualifying Vespeiro grants the box once, including an ally finishing it',()=>{
 const first=applyReward(null,{...victory,lastHit:'escort'});
 assert.equal(first.reason,'black-box');assert.equal(first.state.selectionPending,true);
 assert.equal(applyReward(first.state,victory).reason,'already-claimed');
 assert.equal(depositCredits(first.state),0);
 for(const change of [{effectiveDamage:0},{playerAlive:false},{destroyed:false},{mode:'endless'},{target:'other'}])assert.equal(applyReward(null,{...victory,...change}).changed,false);
});
test('only five fixed deposits are unique in free flight, never renewed by seeds or replay',()=>{
 let s;
 for(const id of DEPOSIT_IDS){
  const a={type:'deposit',mode:'flight',id,seed:1};
  const r=applyReward(s,a);assert.equal(r.changed,true);s=r.state;
  assert.equal(applyReward(s,{...a,seed:543}).changed,false);
 }
 assert.equal(depositCredits(s),5);
 assert.equal(applyReward(s,{type:'deposit',mode:'flight',id:'generated-rock'}).changed,false);
 assert.equal(applyReward(null,{type:'deposit',mode:'campaign',id:DEPOSIT_IDS[0]}).changed,false);
});
test('configuration is a single choice, free to replace, and original remains available',()=>{
 assert.equal(applyReward(null,{type:'equip',id:'interceptor'}).changed,false);
 let s=applyReward(null,victory).state;
 for(const id of ['interceptor','bastiao','original','interceptor','original']){
  s=applyReward(s,{type:'equip',id}).state;
  assert.equal(s.config,id);assert.equal(s.selectionPending,false);assert.equal(s.blackBox,true);
 }
 assert.equal(depositCredits(s),0);
});
test('existing balance is imported once; a deposited crystal can fund a real hangar upgrade',()=>{
 const init=applyReward(null,{type:'wallet:init',legacy:{cores:29}}).state;
 const same=applyReward(init,{type:'wallet:init',legacy:{cores:200}});assert.equal(same.state.wallet.cores,29);
 const purchase={type:'wallet:upgrade',ship:'vanguard',key:'cannon',expectedLevel:0};
 assert.equal(applyReward(init,purchase).reason,'insufficient');
 const earned=applyReward(init,{type:'deposit',mode:'flight',id:DEPOSIT_IDS[0]}).state;
 const bought=applyReward(earned,purchase);
 assert.equal(bought.state.wallet.cores,0);assert.equal(bought.state.wallet.fleet.vanguard.cannon,1);
 assert.equal(applyReward(bought.state,purchase).reason,'stale');
 assert.equal(applyReward(bought.state,{type:'deposit',mode:'flight',id:DEPOSIT_IDS[0]}).changed,false);
});
test('a reloaded checkpoint credits only new crystals without resetting the profile wallet',()=>{
 let s=applyReward(null,{type:'wallet:init',legacy:{cores:40}}).state;
 const action={type:'wallet:credit',runId:'pilot-1-run',earned:13,baseline:10};
 s=applyReward(s,action).state;assert.equal(s.wallet.cores,43);
 assert.equal(applyReward(s,{...action,baseline:0}).changed,false);
 assert.equal(applyReward(s,{...action,earned:16,baseline:13}).state.wallet.cores,46);
 assert.equal(applyReward(s,{...action,runId:'__proto__'}).state.wallet.cores,46);
});
