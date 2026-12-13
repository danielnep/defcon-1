import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {updateBeams} from '../dist/boss.mjs';

function scene(lockWindow){
 const hits=[];
 const events=[];
 const beam={side:1,angle:0,warning:.55,active:.36,length:850,width:7,hit:false,life:.91,lockWindow};
 const game={boss:{x:0,y:0,angle:0,hp:100},player:{x:260,y:95,r:12},beams:[beam],emit:type=>events.push(type),hurt:(...args)=>hits.push(args)};
 return {game,beam,hits,events};
}
test('Núcleo acompanha durante o aviso e fixa o rumo antes do tiro',()=>{
 const {game,beam,hits}=scene(.4);
 updateBeams(game,.1);
 assert.ok(beam.angle>0);
 const angle=beam.angle;
 game.player.y=170;
 updateBeams(game,.1);
 assert.equal(beam.angle,angle);
 assert.equal(beam.locked,true);
 for(let i=0;i<26;i++)updateBeams(game,1/60);
 assert.equal(beam.angle,angle);
 assert.equal(hits.length,0);
});
test('feixe fixado ainda causa o dano normal se o jogador ficar na faixa',()=>{
 const {game,beam,hits}=scene(.4);
 beam.warning=.25;beam.life=.61;game.player.y=27;
 for(let i=0;i<32;i++)updateBeams(game,1/60);
 assert.equal(hits.length,1);
 assert.equal(hits[0][0],30);
});
test('outros feixes preservam rastreamento legado',()=>{
 const {game,beam}=scene(undefined);
 beam.warning=.25;beam.life=.61;
 updateBeams(game,1/60);
 assert.ok(beam.angle>0);
});

test('Nêmesis final oferece janela de esquiva no Núcleo clássico e na campanha da reforma',()=>{
 for(const [options,expected] of [[{stage:4,campaignObjectives:true},.4],[{reform:true},.4],[{mode:'endless'},undefined]]){
  const game=new Game(options);
  if(game.escalation)game.escalation.mother=true;
  if(!game.boss)game.spawnBoss(!!game.escalation);
  Object.assign(game.boss,{x:game.player.x+180,y:game.player.y,warning:0,laser:0});
  game.update(1/60);
  assert.equal(game.beams.length,1);
  assert.equal(game.beams[0].lockWindow,expected);
  assert.equal(game.beams[0].locked,undefined);
 }
});
test('a transição para esquiva avisa uma vez mesmo com dois feixes',()=>{
 const {game,beam,events}=scene(.4);
 game.beams.push({...beam,side:-1});
 updateBeams(game,.1);
 assert.deepEqual(events,[]);
 updateBeams(game,.1);
 updateBeams(game,.1);
 assert.deepEqual(events,['laserLock']);
});
