import {FLEET,shotPattern} from '../dist/fleet.mjs';
import {MILESTONES} from '../dist/progression.mjs';
import {SECTORS,DIFFICULTIES} from '../dist/engine.mjs';
import {CombatDirector} from '../dist/director.mjs';
const round=x=>Math.round(x*100)/100;
// Public store snapshots; ratings and review counts are rounded and vary by region/device.
const sample=[['Space shooter (Unicorn)',4.8,1930000,100000000],['Galaxy Attack (ABI)',4.7,2520000,100000000],['Falcon Squad',4.7,654000,50000000],['Galaxiga',4.7,452000,100000000],['WindWings',4.8,81000,10000000],['Minishoot Adventures',4.8,1110,10000]];
const reviews=sample.reduce((n,g)=>n+g[2],0);
const result={sample:{games:sample.length,reviews,minimumDownloads:sample.reduce((n,g)=>n+g[3],0),meanRating:round(sample.reduce((n,g)=>n+g[1],0)/sample.length),reviewWeightedRating:round(sample.reduce((n,g)=>n+g[1]*g[2],0)/reviews)},fleet:FLEET.map(s=>({ship:s.id,speed:s.speed,baseVolleysPerSecond:round(1/s.rate),baseDps:round(shotPattern(s,1).length*s.damage/s.rate),upgradedDps:round(shotPattern(s,2).length*(s.damage+2)/Math.max(.11,s.rate-.018)),baseShield:s.shield})),progression:{firstUnlockSeconds:MILESTONES[0].flightTime,secondUnlockSeconds:MILESTONES[1].flightTime,lastUnlockSeconds:MILESTONES.at(-1).flightTime,intervals:MILESTONES.slice(1).map((m,i)=>m.flightTime-MILESTONES[i].flightTime)},spawn:SECTORS.slice(0,4).map(s=>({sector:s.name,baseInterval:s.spawn,baseRate:round(1/s.spawn)})),difficulty:Object.entries(DIFFICULTIES).map(([name,d])=>({name,relativeDamage:d.damage,relativeSpawnRate:round(1/d.spawn)})),director:[0,.5,1].map(intensity=>{const d=new CombatDirector();d.intensity=intensity;return {intensity,cap:d.cap(0,40),spawnInterval:round(SECTORS[0].spawn*d.spawnScale)};})};
console.log(JSON.stringify(result,null,2));
