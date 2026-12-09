import test from 'node:test';
import assert from 'node:assert/strict';
import {hudText,hudProperty,hudDataset,hudStyle,hudClass} from '../dist/hud-presentation.mjs';
function fixture(){
 const writes=[],values={textContent:'',hidden:false,disabled:false},classes=new Set(),styleValues={};
 const node=new Proxy({...values,dataset:{},style:new Proxy(styleValues,{set(o,k,v){writes.push(['style',k,v]);o[k]=v.replaceAll(', ', ',');return true;}}),classList:{contains:k=>classes.has(k),toggle(k,v){writes.push(['class',k,v]);v?classes.add(k):classes.delete(k);}}},{set(o,k,v){writes.push([k,v]);o[k]=v;return true;}});
 return {node,writes};
}
test('unchanged HUD values cause no repeated text, class, attribute or CSS writes',()=>{
 const {node,writes}=fixture();
 for(let i=0;i<120;i++){
  hudText(node,78);hudProperty(node,'hidden',true);hudProperty(node,'disabled',true);
  hudClass(node,'low',true);hudStyle(node,'background','linear-gradient(90deg, red, blue)');
  hudStyle(node,'width','75%');hudDataset(node,'phase','field');
 }
 assert.equal(writes.length,6);assert.equal(node.textContent,'78');assert.equal(node.style.width,'75%');assert.equal(node.dataset.phase,'field');
});
test('changed values and external edits are restored on the next presentation, including CSSOM normalization',()=>{
 const {node,writes}=fixture();
 hudStyle(node,'background','linear-gradient(90deg, red, blue)');
 assert.equal(hudStyle(node,'background','linear-gradient(90deg, red, blue)'),false);
 node.style.background='none';assert.equal(hudStyle(node,'background','linear-gradient(90deg, red, blue)'),true);
 hudText(node,'78 / 78');assert.equal(hudText(node,'21 / 78'),true);
 assert.equal(hudProperty(node,'hidden',true),true);node.hidden=false;assert.equal(hudProperty(node,'hidden',true),true);
 assert.equal(hudClass(node,'low',true),true);assert.equal(hudClass(node,'low',false),true);
 const second=fixture().node;assert.equal(hudStyle(second,'background','linear-gradient(90deg, red, blue)'),true);
 assert.ok(writes.length>=8);
});
