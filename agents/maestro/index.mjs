import {Observador} from '../observador/index.mjs';
import {Inventor} from '../inventor/index.mjs';
import {Estrategista} from '../estrategista/index.mjs';
import {Diretor} from '../diretor/index.mjs';
import {Memoria} from '../memoria/index.mjs';
import {LIMITS,validPolicy,validVariant,copy} from '../shared/index.mjs';
export class Maestro{
  constructor(game,{memory=null}={}){this.game=game;this.memoria=memory||new Memoria();this.profile=this.memoria.snapshot();this.observador=new Observador(this.profile.analysis);if(game.runId&&game.runId===this.profile.activeRun?.id)this.observador.restore(this.profile.activeRun.analysis);this.inventor=new Inventor(this.profile);this.estrategista=new Estrategista(this.profile);this.diretor=new Diretor();this.queue=[];this.trace=[];this.clock={observador:0,estrategista:0,inventor:0,diretor:0,memoria:0};this.intervals={observador:.5,estrategista:2,inventor:8,diretor:1,memoria:5};this.finished=false;this.memoria.begin(game);this.inventor.update(game,this.observador.analysis,this.profile);this.policy=this.diretor.snapshot();game.agentPolicy=this.policy;}
  receive(event){this.queue.push(event);if(this.queue.length>LIMITS.events)this.dispatch();if(['dead','victory'].includes(event.type)){this.dispatch();this.finish(event.type);}}
  dispatch(){for(const e of this.queue){this.observador.receive(e);this.memoria.receive(e);}this.queue.length=0;}
  update(dt){const g=this.game;if(g.state!=='playing')return;this.dispatch();for(const role of Object.keys(this.clock))this.clock[role]+=dt;const due=role=>{if(this.clock[role]+1e-9<this.intervals[role])return false;this.clock[role]=Math.max(0,this.clock[role]-this.intervals[role]);return true;};if(due('observador')){const value=this.observador.update(g);this.estrategista.receive({type:'analysis',value});this.diretor.receive({type:'analysis',value});}if(due('estrategista')){const tactic=this.estrategista.update(g);this.inventor.receive({type:'tactic',...tactic});}if(due('inventor'))this.inventor.update(g,this.observador.analysis,this.memoria.current);if(due('diretor'))this.apply(this.diretor.update(g,this.estrategista.snapshot()));if(due('memoria'))this.memoria.update(g,this.observador.analysis,this.inventor.snapshot(),this.estrategista.snapshot());}
  apply(proposal){if(!validPolicy(proposal))return false;this.policy=copy(proposal);this.game.agentPolicy=this.policy;this.trace.push({time:this.game.time,tactic:this.estrategista.tactic.id,...this.policy});if(this.trace.length>LIMITS.trace)this.trace.shift();return true;}
  // Finite next-wave composition; never re-stat enemies already in play.
  commandWaveBudget(allies){
   const g=this.game,p=g.player;
   const rank=Math.min(3,Math.floor(Math.max(0,g.progression?.index||0)/4));
   const wingSupport=Math.min(3,Math.max(0,Number(allies)||0));
   const pressure=Math.max(0,Math.min(1,g.director?.pressure||0));
   const integrity=p.maxHp>0?p.hp/p.maxHp:1;
   const emergency=pressure>.68||integrity<.38;
   const extra=emergency?Math.min(1,wingSupport):Math.max(0,Math.min(3,wingSupport+rank));
   return {extra,rank,emergency};
  }
  asteroidPlan(rng,available){return this.diretor.asteroidPlan(this.game,rng,available);}
  variant(hull){const rank=this.memoria.current.enemyEvolution[hull]?.level||0,v=this.inventor.select(hull,this.estrategista.tactic,rank);if(!validVariant(v))return null;if(!this.inventor.catalog.some(c=>c.id===v.id))this.inventor.catalog.push(copy(v));this.inventor.catalog=this.inventor.catalog.slice(-LIMITS.catalog);return v;}
  finish(reason='abandoned'){if(this.finished)return false;this.dispatch();const a=this.observador.update(this.game);this.memoria.update(this.game,a,this.inventor.snapshot(),this.estrategista.snapshot());this.finished=this.memoria.finish(this.game,a,reason);return this.finished;}
  snapshot(){return {profile:this.profile.id,analysis:copy(this.observador.analysis),policy:copy(this.policy),tactic:this.estrategista.snapshot(),variants:this.inventor.snapshot(),updates:Object.fromEntries(['observador','inventor','estrategista','diretor'].map(k=>[k,this[k].updates])),trace:copy(this.trace)};}
}
