export const liveries=Object.freeze({
 padrao:{label:'Original',glyph:'○',medal:null,condition:'Pintura original do hangar.'},
 vigilia:{label:'Vigília',glyph:'◈',medal:'first',condition:'Intercepte uma nave e termine a partida.',armor:0x4b98ae,wing:0x275978,stripe:0x74f0dd},
 aurora:{label:'Aurora',glyph:'✦',medal:'campaign',condition:'Vença a Nêmesis na Campanha.',armor:0xd6a679,wing:0x3e4c79,stripe:0xffdca0},
 eclipse:{label:'Eclipse',glyph:'◒',medal:'duel',condition:'Vença os seis oponentes do Duelo.',armor:0x9978b5,wing:0x3e3c69,stripe:0xe4aaff}
});
export const hasLivery=(profile,id)=>Object.hasOwn(liveries,id)&&(!liveries[id].medal||profile.medals.includes(liveries[id].medal));
export function chooseLivery(profile,id){
 if(!hasLivery(profile,id))return false;
 profile.livery=id;return true;
}
