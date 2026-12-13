const variantsJson = [{"id":"vanguarda","nome":"Vanguarda","perfil":"Jatinho de referência · asa baixa e cabine longa","span":2.42,"length":2.42,"sweep":0.26,"tip":0.28,"body":0.29,"canopy":1.0,"tone":"pearl","accent":"guide"},{"id":"andorinha","nome":"Andorinha","perfil":"Ponta de asa estreita e cauda fina","span":2.43,"length":2.4,"sweep":0.29,"tip":0.22,"body":0.27,"canopy":0.95,"tone":"pearl","accent":"guide"},{"id":"pioneira","nome":"Pioneira","perfil":"Laterais mais largas e faixa frontal azul","span":2.39,"length":2.43,"sweep":0.22,"tip":0.31,"body":0.32,"canopy":1.04,"tone":"pearl","accent":"glass"},{"id":"meridiano","nome":"Meridiano","perfil":"Asas de ponta reta e cabine recuada","span":2.41,"length":2.4,"sweep":0.17,"tip":0.36,"body":0.29,"canopy":0.9,"tone":"alloy","accent":"guide"},{"id":"apogeu","nome":"Apogeu","perfil":"Cabine alongada e asas de bordo limpo","span":2.44,"length":2.42,"sweep":0.24,"tip":0.28,"body":0.28,"canopy":1.12,"tone":"pearl","accent":"guide"},{"id":"nacar","nome":"Nácar","perfil":"Acabamento claro e nariz mais curto","span":2.39,"length":2.37,"sweep":0.21,"tip":0.31,"body":0.31,"canopy":1.02,"tone":"pearl","accent":"guide"},{"id":"alvorada","nome":"Alvorada","perfil":"Faixa coral e estabilizador alto","span":2.42,"length":2.44,"sweep":0.25,"tip":0.28,"body":0.29,"canopy":1.05,"tone":"alloy","accent":"coral"},{"id":"vetor","nome":"Vetor","perfil":"Asas recuadas e cabine facetada","span":2.44,"length":2.45,"sweep":0.34,"tip":0.26,"body":0.28,"canopy":0.97,"tone":"alloy","accent":"guide"},{"id":"orbital","nome":"Orbital","perfil":"Traseira mais robusta e asas médias","span":2.41,"length":2.43,"sweep":0.23,"tip":0.32,"body":0.33,"canopy":0.98,"tone":"pearl","accent":"glass"},{"id":"zefero","nome":"Zéfiro","perfil":"Cabine estreita e extremidades turquesa","span":2.4,"length":2.42,"sweep":0.28,"tip":0.25,"body":0.26,"canopy":1.05,"tone":"pearl","accent":"guide"}];
export const variants=Object.freeze(variantsJson.map(v=>Object.freeze({...v})));
export function template(v){
 const nose=-v.length*.51, tail=v.length*.49,w=v.span/2,b=v.body;
 const body=[[-.08,nose],[-b*.82,nose+.29],[-b,-.234],[-b*.96,.68],[-b*.64,tail],[b*.64,tail],[b*.96,.68],[b,-.234],[b*.82,nose+.29],[.08,nose]];
 const lead=-.15+v.sweep, atEnd=lead+v.tip, wingR=[[b*.84,-.25],[w*.65,lead-.09],[w,lead],[w,atEnd],[w*.71,atEnd+.13],[b*.86,.80]];
 const wingL=wingR.map(([x,z])=>[-x,z]);
 const C=v.canopy,glass=[[-b*.67,-.50*C],[-b*.70,.22*C],[b*.70,.22*C],[b*.67,-.50*C],[b*.47,-.73*C],[-b*.47,-.73*C]];
 return {body,wingL,wingR,glass,nose,tail,w};
}

// Runtime coordinates: nose +X, bilateral wing coordinate Y. Keep the drawing project as source.
export function webglHullParts(id){
 const profile=variants.find(v=>v.id===id);if(!profile)return null;
 const m=template(profile),gain=.82;
 const ring=points=>points.map(([x,z])=>[-z*gain,x*gain]);
 return {physicalClassUnchanged:true,id,body:ring(m.body),wingL:ring(m.wingL),wingR:ring(m.wingR),canopy:ring(m.glass),width:profile.span*gain,length:profile.length*gain};
}
