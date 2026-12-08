import test from 'node:test';
import assert from 'node:assert/strict';
import {startTouchPilot,moveTouchPilot,touchPilotInput,releaseTouchPilot,mobileBriefing} from '../dist/controls.mjs';
const touch=(mode,x,y=440)=>startTouchPilot(mode,x,y,400,0);
test('laterais giram e o centro freia no layout mobile',()=>{
 for(const [x,steer,brake] of [[51,-1,false],[201,0,true],[345,1,false]]){
  const s=touch('sides',x);
  assert.equal(touchPilotInput(s).steer,steer);
  assert.equal(touchPilotInput(s).brake,brake);
  assert.equal(releaseTouchPilot(s,35).brake,brake);
 }
});
test('joystick troca apenas a direção; conserva freio central e gesto de impulso',()=>{
 const s=touch('joystick',199);
 assert.equal(touchPilotInput(s).brake,true);
 assert.equal(moveTouchPilot(s,221,440,105),false);
 assert.equal(touchPilotInput(s).brake,false);assert.equal(touchPilotInput(s).x,1);
 for(const style of ['sides','joystick']){
  const a=touch(style,270);
  assert.equal(moveTouchPilot(a,275,380,130),true);
  assert.equal(moveTouchPilot(a,275,345,160),false);
  const i=touchPilotInput(a);assert.equal(i.brake,false);assert.equal(i.steer,0);
  assert.equal(releaseTouchPilot(a,160),null);
 }
});
test('arrasto curto, lento ou diagonal não confunde a pilotagem com impulso',()=>{
 for(const [dx,dy,t] of [[0,-24,120],[0,-63,360],[49,-65,110],[4,60,90]]){
  const s=touch('joystick',244);assert.equal(moveTouchPilot(s,244+dx,440+dy,t),false);
 }
});
test('demonstração pequena em toda partida e explicação nas três primeiras',()=>{
 const begin=mobileBriefing('sides',0),last=mobileBriefing('sides',3),stick=mobileBriefing('joystick',0);
 assert.ok(begin.seconds>last.seconds&&last.seconds>0);
 assert.match(begin.description,/centro/i);assert.match(stick.description,/centro/i);
 assert.match(stick.description,/para cima/i);
});
