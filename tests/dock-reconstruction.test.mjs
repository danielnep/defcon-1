import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {updateDock,damageDock} from '../dist/orbital-defense.mjs';
import {settleContactMission} from '../dist/contact-mission.mjs';
const make=()=>new Game({orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:()=>.51});
function tick(g,seconds){for(let i=0;i<Math.round(seconds*60);i++){g.time+=1/60;g.stageTime+=1/60;updateDock(g,1/60);}}
test('repair crews physically crawl before repairing a specific wound, stay attached and never fire',()=>{
 const g=make(),d=g.orbitalDock,initial=d.hp;
 assert.ok(d.repair.robots.length===3);const b=d.repair.robots[0],p={x:b.x,y:b.y};
 tick(g,.5);assert.ok(Math.hypot(b.x-p.x,b.y-p.y)>3);assert.equal(d.hp,initial);
 for(let i=0;i<600;i++){const x=b.x,y=b.y;tick(g,1/60);assert.ok(Math.hypot(b.x-x,b.y-y)<1);assert.ok(Math.hypot(b.x,b.y)<90);}
 assert.ok(d.hp>initial);assert.ok(d.repair.regions.some(r=>r.remaining<r.initial));assert.ok(d.repair.robots.every(r=>!r.weapon));
});
test('finite shield absorbs first impacts, then hull damage opens a local wound, and dead hull cannot heal',()=>{
 const g=make(),d=g.orbitalDock,hp=d.hp,shield=d.field;
 assert.ok(shield>0);damageDock(g,8,{x:d.x+d.r,y:d.y});
 assert.equal(d.hp,hp);assert.equal(d.field,shield-8);
 damageDock(g,shield+12,{x:d.x+d.r,y:d.y});
 assert.equal(d.field,0);assert.equal(d.hp,hp-20);
 assert.ok(d.repair.regions.find(r=>r.x===57).remaining>0);
 damageDock(g,999,{x:d.x,y:d.y});tick(g,30);assert.equal(d.hp,0);
});
test('opening cannot clear until reconstruction is complete; repair returns full integrity and emits one event',()=>{
 const g=make(),d=g.orbitalDock,m=g.contactMission;
 m.sent=m.sorties.length;m.raiders=[];d.launches=2;
 assert.equal(settleContactMission(g),null);assert.equal(m.withdrawAt,null);
 tick(g,45);assert.equal(d.hp,d.maxHp);
 assert.equal(d.repair.regions.reduce((s,r)=>s+r.remaining,0),0);
 assert.equal(g.events.filter(e=>e.type==='dockReconstructed').length,1);
 assert.equal(settleContactMission(g),null);assert.notEqual(m.withdrawAt,null);
});
test('no repair or new shield in legacy modes; state survives the first transition',()=>{
 const g=make(),d=g.orbitalDock,repair=d.repair;tick(g,5);
 g.state='intermission';g.choosePerk('none');assert.equal(g.orbitalDock.repair,repair);
 for(const mode of ['duel','endless','flight'])assert.equal(new Game({mode}).orbitalDock.repair,undefined);
});

test('a structural impact stops the welding animation as well as actual repair',()=>{
 const g=make(),d=g.orbitalDock;
 tick(g,5);assert.ok(d.repair.robots.some(b=>b.working));
 damageDock(g,d.field+5,{x:d.x+d.r,y:d.y});
 const hp=d.hp;tick(g,.1);
 assert.equal(d.hp,hp);
 assert.ok(d.repair.robots.every(b=>!b.working));
 let resumed=false;for(let i=0;i<45&&d.hp<=hp;i++){tick(g,.1);resumed ||= d.repair.robots.some(b=>b.working);}
 assert.ok(resumed,'robots resume only after traveling to the new wound');assert.ok(d.hp>hp);
});

test('new structural damage during withdrawal requires a fresh uninterrupted safety interval',()=>{
 const g=make(),d=g.orbitalDock,m=g.contactMission;
 m.sent=m.sorties.length;m.raiders=[];d.launches=2;
 tick(g,45);assert.equal(d.hp,d.maxHp);
 assert.equal(settleContactMission(g),null);
 const withdrawal=m.withdrawAt;tick(g,1);
 damageDock(g,d.field+3,{x:d.x+d.r,y:d.y});
 assert.equal(settleContactMission(g),null);
 for(let i=0;i<900&&d.hp<d.maxHp;i++){tick(g,1/60);assert.equal(settleContactMission(g),null);}
 assert.equal(d.hp,d.maxHp);assert.equal(m.withdrawAt,withdrawal);
 tick(g,1.1);assert.equal(settleContactMission(g),null);
 tick(g,.2);assert.equal(settleContactMission(g),'clear');
 assert.equal(g.events.filter(e=>e.type==='contactClear').length,1);
});
