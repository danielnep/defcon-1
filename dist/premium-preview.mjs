const LOOKS=Object.freeze({
 standard:Object.freeze({name:'Original',kind:'standard',description:'A assinatura da frota.'}),
 eclipse:Object.freeze({name:'Eclipse Prateado',kind:'hull',description:'Pintura grafite com faixas de prata e rastro lilás.',hull:'#d6deff',wake:'#ad93ff'}),
 boreal:Object.freeze({name:'Canhões Aurora',kind:'weapon',description:'Acabamento e feixes turquesa. Mesmo dano, alcance e cadência.',bolt:'#84ffe6'}),
 equinox:Object.freeze({name:'Pacote Equinócio',kind:'bundle',description:'Faixas douradas no casco, propulsão azul e feixe de luz rosa.',hull:'#ffdb83',wake:'#81c5ff',bolt:'#ff9ddb'})
});
export const PREMIUM_CATALOG=LOOKS;
export const premiumPreview=id=>Object.hasOwn(LOOKS,id)?LOOKS[id]:LOOKS.standard;
export function drawPremiumMark(c,size,look){
 if(!look?.hull&&!look?.wake)return;
 c.save();c.lineCap='round';
 if(look.hull){c.strokeStyle=look.hull;c.globalAlpha=.8;c.lineWidth=Math.max(1,size*.045);
  for(const side of [-1,1]){c.beginPath();c.moveTo(-size*.44,side*size*.44);c.lineTo(size*.12,side*size*.33);c.stroke();}}
 if(look.wake){c.strokeStyle=look.wake;c.globalAlpha=.62;c.lineWidth=Math.max(1,size*.075);
  for(const side of [-1,1]){c.beginPath();c.moveTo(-size*.78,side*size*.28);c.lineTo(-size*1.06,side*size*.28);c.stroke();}}
 c.restore();
}
export function simulatedBundleParts(parts=[990,790],percent=20){
 if(!Array.isArray(parts)||parts.length<2||parts.some(n=>!Number.isSafeInteger(n)||n<=0)||!Number.isInteger(percent)||percent<0||percent>50)return null;
 const base=parts.reduce((sum,n)=>sum+n,0);if(!Number.isSafeInteger(base)||base>100000000)return null;
 const price=Math.round(base*(100-percent)/100);
 return Object.freeze({base,price,saving:base-price,percent});
}
export const brMoney=cents=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(cents/100);
