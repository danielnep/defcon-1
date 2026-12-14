import test from 'node:test';
import assert from 'node:assert/strict';
import {presentation,carousel,readEquip,storeEquip,SHOWCASE} from '../dist/hangar-v9.mjs';
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),m};};
test('carrossel circular mantém cinco silhuetas e não altera a equipagem',()=>{
 const disk=storage();
 assert.equal(storeEquip(disk,'pilot-1','vanguard'),true);
 const viewed=Array.from({length:5},(_,i)=>carousel('vanguard',i));
 assert.equal(new Set(viewed).size,5);
 assert.equal(carousel('vanguard',5),'vanguard');
 assert.equal(carousel('vanguard',-5),'vanguard');
 assert.equal(readEquip(disk,'pilot-1'),'vanguard');
});
test('somente nave autorizada e confirmada é persistida por piloto; chave da produção intacta',()=>{
 const disk=storage();disk.setItem('defcon1-edition2016','original');
 assert.equal(storeEquip(disk,'pilot-1','lancer'),true);
 assert.equal(storeEquip(disk,'pilot-2','bastion'),true);
 assert.equal(storeEquip(disk,'pilot-1',SHOWCASE),false);
 assert.equal(readEquip(disk,'pilot-1'),'lancer');
 assert.equal(readEquip(disk,'pilot-2'),'bastion');
 assert.equal(readEquip(disk,'../../oops'),null);
 assert.equal(disk.getItem('defcon1-edition2016'),'original');
});
test('não declara persistência se o navegador negar armazenamento',()=>{
 const bad={setItem(){throw Error('bloqueado')}};
 assert.equal(storeEquip(bad,'pilot-1','bastion'),false);
 assert.equal(readEquip(bad,'pilot-1'),null);
});
test('cortina está no mesmo Hangar e separa estados sem cobrança; casco premium só de prévia',()=>{
 let s=presentation({id:'vanguard',selected:'lancer',open:true,feedback:'<nova>',cores:0,installed:{},upgrades:{hull:{name:'Blindagem',description:'Defesa',cost:[25,50,85]}}});
 assert.match(s,/data-offset="0"[^>]*aria-label="Vanguarda"[^>]*aria-current="true"/);
 assert.match(s,/id="hv9-improve" aria-expanded="true" aria-controls="hv9-curtain"/);
 assert.match(s,/Em uso:|EM INSPEÇÃO/);
 assert.match(s,/Disponível[\s\S]*Progressão[\s\S]*Premium/);
 assert.match(s,/sem cobrança/);assert.doesNotMatch(s,/<nova>/);
 s=presentation({id:SHOWCASE,selected:'lancer',open:false,cores:0,installed:{},upgrades:{}});
 assert.match(s,/id="hv9-equip" disabled/);assert.match(s,/id="hv9-launch" disabled/);
 assert.match(s,/id="hv9-curtain" class="hv9-curtain" hidden/);
});
