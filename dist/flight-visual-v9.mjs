// Local presentation only: signed, already-smoothed steering; no camera, physics or input changes.
export function v9PlayerBank(turnRate) {
 if(!Number.isFinite(turnRate)||Math.abs(turnRate)<=.12)return 0;
 const magnitude=Math.min(.55,(Math.abs(turnRate)-.12)*.17);
 return turnRate<0?-magnitude:magnitude;
}
