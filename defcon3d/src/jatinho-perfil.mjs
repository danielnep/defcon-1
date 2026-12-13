import variantsJson from '../arte/familia-vanguarda.json' with {type:'json'};
export const variants=Object.freeze(variantsJson.map(v=>Object.freeze({...v})));
export function template(v){
 const nose=-v.length*.51, tail=v.length*.49,w=v.span/2,b=v.body;
 const body=[[-.08,nose],[-b*.82,nose+.29],[-b,-.234],[-b*.96,.68],[-b*.64,tail],[b*.64,tail],[b*.96,.68],[b,-.234],[b*.82,nose+.29],[.08,nose]];
 const lead=-.15+v.sweep, atEnd=lead+v.tip, wingR=[[b*.84,-.25],[w*.65,lead-.09],[w,lead],[w,atEnd],[w*.71,atEnd+.13],[b*.86,.80]];
 const wingL=wingR.map(([x,z])=>[-x,z]);
 const C=v.canopy,glass=[[-b*.67,-.50*C],[-b*.70,.22*C],[b*.70,.22*C],[b*.67,-.50*C],[b*.47,-.73*C],[-b*.47,-.73*C]];
 return {body,wingL,wingR,glass,nose,tail,w};
}
