import {HOSTILE_RANKS,ESCALATION_SECONDS} from './reform-escalation.mjs';
import {FLEET} from './fleet.mjs';
export const REFORM_CAMPAIGN_KEY='defcon1-reform-campaign-v1';
const max=HOSTILE_RANKS.length-1;
const rewardId=s=>typeof s==='string'&&/^[-\w:]{1,144}$/.test(s);
const int=(x,low=0,high=1e9)=>Number.isSafeInteger(x)&&x>=low&&x<=high;
function valid(s){
 if(!s||!int(s.earthBreaches??0,0,2)||!int(s.earthPilot??0,0,10000)||!int(s.earthWing??0,0,10000)||s.version!==1||!int(s.rank,0,max)||!int(s.count,0,HOSTILE_RANKS[s.rank].quota))return false;
 if(!['cadet','pilot','ace'].includes(s.difficulty)||!(s.ship==='premium-preview'||FLEET.some(x=>x.id===s.ship))||typeof s.reserve!=='boolean'||typeof s.reserveUsed!=='boolean')return false;
 if(!['wave','alert','mother'].includes(s.phase)||s.phase==='mother'&&(s.rank!==max||s.count!==0)||s.phase==='alert'&&s.count!==HOSTILE_RANKS[s.rank].quota||s.phase==='wave'&&s.count===HOSTILE_RANKS[s.rank].quota)return false;
 return (s.runId===undefined||rewardId(s.runId)&&int(s.earned??0,0,1e6))&&int(s.kills)&&int(s.score)&&int(s.hp,1,500)&&int(s.shield,0,500)&&Array.isArray(s.perRank)&&s.perRank.length===HOSTILE_RANKS.length&&s.perRank.every(x=>int(x))&&s.perRank[s.rank]>=s.count&&s.perRank.reduce((a,b)=>a+b,0)===s.kills;
}
export function readReformCampaign(storage){
 try{const s=JSON.parse(storage.getItem(REFORM_CAMPAIGN_KEY));return valid(s)?s:null;}catch{return null;}
}
export function storeReformCampaign(storage,g){
 const e=g?.escalation;
 if(!e||!['playing','paused'].includes(g.state)||g.player.hp<=0)return false;
 const snapshot={version:1,earthBreaches:g.earthPassage?.breaches??0,earthPilot:g.earthPassage?.pilotInterceptions??0,earthWing:g.earthPassage?.wingInterceptions??0,rank:e.rank,count:e.kills,phase:e.mother?'mother':e.nextAt!==null?'alert':'wave',
  ship:g.ship.id,difficulty:g.difficulty,reserve:!!g.reserveEnabled,reserveUsed:!!g.player.reserveUsed,
  ...(rewardId(g.runId)?{runId:g.runId,earned:g.cores}:{}),kills:g.kills,score:Math.round(g.score),hp:Math.max(1,Math.ceil(g.player.hp)),shield:Math.ceil(g.player.shield),perRank:[...g.reformKills]};
 try{if(!valid(snapshot))return false;storage.setItem(REFORM_CAMPAIGN_KEY,JSON.stringify(snapshot));return true;}catch{return false;}
}
export function clearReformCampaign(storage){try{storage.removeItem(REFORM_CAMPAIGN_KEY);return true;}catch{return false;}}
export function restoreReformCampaign(g,s){
 if(!g?.escalation||!valid(s))return false;
 const e=g.escalation;
 e.rank=s.rank;e.kills=s.count;e.mother=s.phase==='mother';
 if(g.earthPassage){g.earthPassage.breaches=s.earthBreaches??0;g.earthPassage.pilotInterceptions=s.earthPilot??0;g.earthPassage.wingInterceptions=s.earthWing??0;g.earthPassage.intercepted=g.earthPassage.pilotInterceptions+g.earthPassage.wingInterceptions;}
 g.kills=s.kills;g.score=s.score;g.reformKills=[...s.perRank];
 g.player.hp=Math.min(g.player.maxHp,s.hp);g.player.shield=Math.min(g.player.maxShield,s.shield);
 if(e.mother)g.spawnBoss();
 if(s.phase==='alert'){
  e.nextAt=g.time+ESCALATION_SECONDS;
  g.emit('reformAdvance',{rank:s.rank,next:HOSTILE_RANKS[s.rank+1]?.name??'Nêmesis',mother:s.rank===max,count:s.count});
 }
 return true;
}
