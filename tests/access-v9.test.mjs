import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {TEST_LEDGER,DEMO_SECONDS,PREMIUM_HULL,readAccess,updateAccess,flightLoadout,demoEnded,scopedRecordStorage} from '../dist/access-v9.mjs';
import {presentation} from '../dist/hangar-v9.mjs';
import {applyReward} from '../dist/reward-ledger.mjs';
import {storeReformCampaign,readReformCampaign} from '../dist/reform-save.mjs';
const local=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
test('prévia padrão, sem módulo ou casco premium mesmo solicitados',()=>{
 const ls=local();
 assert.equal(readAccess(ls,'pilot-1').tier,'free');
 assert.equal(updateAccess(ls,'pilot-1',{tier:'fake'}),false);
 assert.deepEqual(flightLoadout({tier:'free',module:true},PREMIUM_HULL,{}),{ship:'vanguard',upgrades:{hull:0,cannon:0,pulse:0,magnet:0},v9PremiumHull:false,v9Module:false});
 assert.equal(demoEnded('free',DEMO_SECONDS-.01),false);assert.equal(demoEnded('free',DEMO_SECONDS),true);assert.equal(demoEnded('premium',200),false);
});
test('simulação persistente por piloto, retorno preserva preferências, nenhum débito',()=>{
 const ls=local();assert.equal(updateAccess(ls,'pilot-1',{tier:'premium',hull:PREMIUM_HULL,module:true}),true);
 assert.equal(readAccess(ls,'pilot-2').tier,'free');
 updateAccess(ls,'pilot-1',{tier:'free'});assert.equal(flightLoadout(readAccess(ls,'pilot-1'),PREMIUM_HULL,{}).v9Module,false);
 updateAccess(ls,'pilot-1',{tier:'premium'});assert.equal(flightLoadout(readAccess(ls,'pilot-1'),PREMIUM_HULL,{}).v9Module,true);
 assert.equal(updateAccess(ls,'origem?',{tier:'premium'}),false);
 assert.equal(updateAccess({setItem(){throw Error()},getItem(){return null}},'pilot-1',{tier:'premium'}),false);
});
test('casco premium de fato tem arma, velocidade e escudo; módulo aumenta máximo em 30',()=>{
 const g=(ship,module=false,reform=true)=>new Game({reform,...flightLoadout({tier:'premium',module},ship,{})});
 const stock=g('vanguard');const base=g(PREMIUM_HULL),up=g(PREMIUM_HULL,true);
 assert.equal(base.ship.id,PREMIUM_HULL);assert.notEqual(base.ship.weapon,stock.ship.weapon);assert.notEqual(base.ship.speed,stock.ship.speed);
 assert.equal(up.player.maxShield-base.player.maxShield,30);assert.equal(up.player.shield,up.player.maxShield);
 assert.equal(g(PREMIUM_HULL,true,false).ship.id,'vanguard');assert.equal(g(PREMIUM_HULL,true,false).player.maxShield,stock.player.maxShield);
});
test('recompensa não reaparece em retomada e melhoria não paga em dobro',()=>{
 assert.notEqual(TEST_LEDGER,'defcon1-rewards-v1');
 let state=applyReward(undefined,{type:'wallet:init',legacy:{cores:0}}).state;
 const deposit=earned=>applyReward(state,{type:'wallet:credit',runId:'v9:proof',earned});
 state=deposit(25).state; assert.equal(deposit(25).changed,false); state=deposit(33).state; assert.equal(state.wallet.cores,33);
 const buy={type:'wallet:upgrade',ship:'vanguard',key:'hull',expectedLevel:0};
 state=applyReward(state,buy).state;assert.equal(state.wallet.cores,8);assert.equal(state.wallet.fleet.vanguard.hull,1);assert.equal(applyReward(state,buy).changed,false);
});
test('novo checkpoint retém total já ganho; leitura de recorde padrão não mistura premium',()=>{
 const ls=local();const g=new Game({reform:true,runId:'v9:run',...flightLoadout({tier:'premium'},PREMIUM_HULL,{})});
 g.cores=26;assert.equal(storeReformCampaign(ls,g),true);assert.equal(readReformCampaign(ls).earned,26);assert.equal(readReformCampaign(ls).ship,PREMIUM_HULL);
 ls.setItem('record','30');const premium=scopedRecordStorage(ls,'premium');premium.setItem('record','50');
 assert.equal(ls.getItem('record'),'30');assert.equal(premium.getItem('record'),'50');
});
test('Hangar informa simulação, bloqueia decolagem, não altera estoque nem cortina',()=>{
 const view=tier=>presentation({id:PREMIUM_HULL,selected:'vanguard',open:true,upgrades:{},cores:0,access:{tier,module:false}});
 assert.match(view('free'),/id="hv9-launch" disabled/); assert.match(view('free'),/Bloqueado na prévia/);
 assert.doesNotMatch(view('premium'),/id="hv9-launch" disabled/);assert.match(view('premium'),/Aurora/);assert.match(view('premium'),/\+30 de escudo/);
 assert.match(view('premium'),/SEM COBRANÇA/);assert.match(view('premium'),/hv9-curtain/);
});
