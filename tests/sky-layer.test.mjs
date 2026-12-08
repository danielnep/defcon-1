import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '../dist/render.mjs';

test('a visible 2D sky layer is not copied into the playfield each frame',()=>{
 const calls=[],paint={setTransform(...args){calls.push(['transform',...args]);}},canvas={hidden:true};
 const playfield={clearRect(...args){calls.push(['clear',...args]);},save(){},restore(){},drawImage(){calls.push(['duplicate']);}};
 const renderer={sky2d:null,sky2dTiles:null,sky2dLayer:{canvas,ctx:paint},surface:()=>({width:720,height:405,getContext:()=>paint}),starfield:()=>['stars'],drawSkyPlanes(...args){calls.push(['paint',...args]);}};
 const wake={x:2,y:3,opacity:.2};
 Renderer.prototype.fallbackSky.call(renderer,playfield,1280,720,wake);
 assert.equal(canvas.hidden,false);
 assert.equal(canvas.width,720);
 assert.equal(canvas.height,405);
 assert.deepEqual(calls,[['transform',.5625,0,0,.5625,0,0],['paint',paint,1280,720,['stars'],wake],['clear',0,0,1280,720]]);
});

test('devices without the extra canvas still draw the sky into the playfield',()=>{
 const playfield={};let drawn;
 const renderer={sky2d:null,starTiles:null,starfield:()=>['fallback'],drawSkyPlanes(...args){drawn=args;}};
 Renderer.prototype.fallbackSky.call(renderer,playfield,480,700,null);
 assert.deepEqual(drawn,[playfield,480,700,['fallback'],null]);
});
