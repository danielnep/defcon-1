import assert from 'node:assert/strict';
import test from 'node:test';
import {pathToFileURL} from 'node:url';
const {metalContactMark,contactStyles,impactFrame}=await import(pathToFileURL(process.env.DEFCON_RUNTIME+'/impact-visual.mjs'));
test('forma angular só existe em metal e acaba antes da faísca',()=>{
 for(const material of ['stone','shield','hull','mineral','shatter'])assert.equal(metalContactMark(material,.25),null);
 const m=metalContactMark('metal',.25);assert(m.span>0&&m.depth>0&&m.alpha>0);
 assert.equal(metalContactMark('metal',.78),null);assert.equal(metalContactMark('metal',-1),null);
 assert(contactStyles.metal.life*.78<.27);
});
test('em movimento reduzido, contorno estático com fade; impacto da câmera segue a regra anterior',()=>{
 const a=metalContactMark('metal',.1,true),b=metalContactMark('metal',.5,true);
 assert.equal(a.span,b.span);assert.equal(a.depth,b.depth);assert(b.alpha<a.alpha);
 assert.equal(impactFrame({kind:'hull',time:4},4.1,true).x,0);
});
