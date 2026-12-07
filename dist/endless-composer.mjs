// Bounded deterministic encounter grammar. No network, no model inference cost.
export const ENEMY_CLASSES=Object.freeze({
 scout:Object.freeze({name:'Batedor',role:'interceptação e evasão',cost:1}),
 hunter:Object.freeze({name:'Caçador',role:'perseguição e mísseis',cost:2}),
 gunner:Object.freeze({name:'Artilheiro',role:'controle de área e rajadas',cost:3}),
 tank:Object.freeze({name:'Couraçado',role:'blindagem e granadas',cost:4})
});
const PATTERNS=Object.freeze([['scout','hunter'],['hunter','scout'],['gunner','scout'],['tank','hunter'],['scout','gunner','hunter'],['hunter','tank','scout'],['gunner','hunter','scout'],['tank','scout','gunner']].map(Object.freeze));
export function endlessWave({stage=0,wave=0,count=1,pressure=0,skill=0}={}){
 const level=Math.max(0,Math.min(3,Math.floor(stage)||0));
 const size=Math.max(1,Math.min(5,Math.floor(count)||1));
 const phase=Math.max(0,Math.floor(wave)||0);
 const stressed=pressure>.68;
 const limit=stressed?Math.max(1,level):level+1;
 const unlocked=Object.keys(ENEMY_CLASSES).filter(k=>ENEMY_CLASSES[k].cost<=limit);
 const patterns=PATTERNS.map(p=>p.filter(k=>unlocked.includes(k))).filter(p=>p.length);
 const selected=patterns[(phase+Math.floor(Math.max(0,Math.min(1,skill))*3))%patterns.length]||['scout'];
 const result=[];let heavy=0;
 for(let i=0;i<size;i++){
  let k=selected[(i+Math.floor(phase/3))%selected.length];
  if(ENEMY_CLASSES[k].cost>=3){if(heavy>=1)k=unlocked.includes('hunter')?'hunter':'scout';else heavy++;}
  result.push(k);
 }
 return result;
}
