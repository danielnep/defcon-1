import test from 'node:test';import assert from 'node:assert/strict';import {readControls,saveControls,axis} from '../src/comandos.mjs';
test('salva e valida o esquema, com fallback se armazenamento falhar',()=>{const m=new Map(),s={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};assert.equal(readControls(s),'joystick');assert(saveControls(s,'lateral'));assert.equal(readControls(s),'lateral');assert.equal(saveControls(s,'invalido'),false);assert.equal(readControls(s),'lateral');assert.equal(readControls({getItem(){throw Error()}}),'joystick');});
test('manche tem zona neutra e saturação nos extremos',()=>{assert.equal(axis(.08),0);assert.equal(axis(-2),-1);assert.equal(axis(2),1);assert(axis(.5)>0&&axis(.5)<1);});

