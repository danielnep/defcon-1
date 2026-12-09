import test from 'node:test';
import assert from 'node:assert/strict';
import {FrameRetention} from '../dist/frame-retention.mjs';
const fixture=()=>({game:{state:'paused',time:2,orbitPinned:false},renderer:{w:430,h:820,dpr:1,visual:{},effects:true,earthAtlas:{},skyBackend:'2D',presentationRevision:0}});
test('paused scene paints once, keeps its frame and always resumes active rendering',()=>{
 const {game,renderer}=fixture(),gate=new FrameRetention();
 assert.equal(gate.shouldDraw(game,renderer),true);gate.painted(game,renderer);
 for(let i=0;i<500;i++)assert.equal(gate.shouldDraw(game,renderer),false);
 game.state='playing';assert.equal(gate.shouldDraw(game,renderer),true);assert.equal(gate.shouldDraw(game,renderer),true);
 game.state='paused';assert.equal(gate.shouldDraw(game,renderer),true);gate.painted(game,renderer);
 assert.equal(gate.shouldDraw(game,renderer),false);
});
test('resize, visual settings, orbit, loaded atlas, context loss and new run invalidate only once',()=>{
 const {game,renderer}=fixture(),gate=new FrameRetention();
 const paint=()=>{assert.equal(gate.shouldDraw(game,renderer),true);gate.painted(game,renderer);assert.equal(gate.shouldDraw(game,renderer),false);};
 paint();renderer.w+=20;paint();renderer.visual={};paint();game.orbitPinned=true;paint();
 renderer.earthAtlas={};paint();renderer.presentationRevision++;paint();renderer.effects=false;paint();
 gate.reset();paint();assert.equal(gate.shouldDraw({...game},renderer),true);
});
test('backend switch while painting does not cause redundant paint; menu/death still animate',()=>{
 const {game,renderer}=fixture(),gate=new FrameRetention();
 assert.ok(gate.shouldDraw(game,renderer));renderer.skyBackend='WebGL';gate.painted(game,renderer);
 assert.equal(gate.shouldDraw(game,renderer),false);
 game.state='dead';for(let i=0;i<4;i++)assert.ok(gate.shouldDraw(game,renderer));
 for(let i=0;i<4;i++)assert.ok(gate.shouldDraw(null,renderer));
});
