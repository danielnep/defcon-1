export const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number(n)||0));
export const copy=value=>JSON.parse(JSON.stringify(value));
export const hash=text=>{let n=2166136261;for(const c of String(text))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
export function seeded(seed){let n=seed>>>0;return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);}
export const LIMITS=Object.freeze({catalog:24,history:40,events:256,trace:64,enemySpeed:220,shotSpeed:230,minWarning:.8,minCooldown:1.8,maxDamage:32});
export const COMPONENTS=Object.freeze({hulls:['scout','hunter','gunner','tank'],movement:['pursuit','sine','orbit','flank'],weapons:['bolt','fan','missile','grenade'],formations:['wedge','arc','pincer'],traits:['burst','armored','swift','standard']});
export function validVariant(v){return !!v&&typeof v.id==='string'&&v.id.length<=80&&Number.isInteger(v.rank)&&v.rank>=0&&v.rank<=3&&['plate','needle','split','rail'].includes(v.geometry)&&[1,2].includes(v.burst)&&COMPONENTS.hulls.includes(v.hull)&&COMPONENTS.movement.includes(v.movement)&&COMPONENTS.weapons.includes(v.weapon)&&COMPONENTS.traits.includes(v.trait)&&v.speed>=.75&&v.speed<=1.25&&v.hp>=.8&&v.hp<=1.4&&v.warning>=LIMITS.minWarning&&v.cooldown>=LIMITS.minCooldown&&v.shotSpeed>=(v.weapon==='grenade'?60:120)&&v.shotSpeed<=LIMITS.shotSpeed&&v.damage>=10&&v.damage<=LIMITS.maxDamage;}
export function validPolicy(p){return !!p&&COMPONENTS.formations.includes(p.formation)&&Math.abs(p.flank)<=1.1&&p.spawnScale>=.8&&p.spawnScale<=1.4&&p.healthScale>=1&&p.healthScale<=1.65&&p.damageScale>=1&&p.damageScale<=1.5&&p.carrierEvery>=4&&p.carrierEvery<=8;}
export function defaultInventory(){return {cores:0,upgrades:{hull:0,cannon:0,pulse:0,magnet:0},records:{},achievements:[],checkpoint:null,seenLessons:[]};}
