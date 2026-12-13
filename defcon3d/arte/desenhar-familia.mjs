import fs from 'node:fs';
import {variants,template} from '../src/jatinho-perfil.mjs';
const plate=(pts,color,stroke)=>'<polygon points="'+pts.map(([x,z])=>(x*41).toFixed(2)+','+(z*41).toFixed(2)).join(' ')+'" fill="'+color+'" stroke="'+stroke+'" stroke-width="1.5"/>';
const rows=variants.map((v,i)=>{
 const t=template(v),x=110+i%5*218,y=190+Math.floor(i/5)*260;
 const frame='<path d="M-55-55H55V55H-55Z" fill="none" stroke="#466877" stroke-dasharray="4 5"/><path d="M0 -67V67M-68 0H68" fill="none" stroke="#2c4d60"/>';
 return '<g transform="translate('+x+' '+y+')">'+frame+plate(t.wingL,'#647e8e','#abd3e1')+plate(t.wingR,'#647e8e','#abd3e1')+plate(t.body,'#b3c7d3','#d5e9f2')+plate(t.glass,'#286782','#8ed1e9')+'<text x="0" y="91">'+v.nome+'</text><text x="0" y="110" class="small">'+(v.span/v.length).toFixed(2).replace('.',',')+' · envergadura/comprimento</text></g>';
}).join('');
const lead=variants[0];
const arts='<g transform="translate(150 718)"><path d="M-92 9L-49-7 -17-8 -14-24 14-24 19-8 49-7 92 9 45 13 -45 13Z" fill="#718d9b" stroke="#b0dfe9"/><path d="M-12-21L-13-9H13L12-21Z" fill="#337490"/><text y="41">Frente · asa baixa</text></g>'+
'<g transform="translate(460 718)"><path d="M-105 8L-65-4 -42-21 -6-25 45-9 74-7 84-32 99-32 93 4 104 11 52 16 -86 13Z" fill="#98afbb" stroke="#d3edf6"/><path d="M-67-4L-41-20 -8-22 25-11 -37-9Z" fill="#246780"/><text y="41">Lado · cabine de ônibus espacial</text></g>';
fs.writeFileSync(new URL('prancha-002-jatinhos.svg',import.meta.url),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 810"><defs><pattern id="g" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#274354" stroke-width=".6"/></pattern></defs><rect width="1100" height="810" fill="#0c1826"/><rect width="1100" height="810" fill="url(#g)"/><style>text{font:600 15px monospace;fill:#d6edf4;text-anchor:middle}.small{font-size:10px;fill:#80adba}</style><text x="550" y="43" style="font-size:23px">DEFCON-1 · JATINHOS ORBITAIS / PRANCHA 002</text><text x="550" y="69" class="small">10 VARIANTES · QUADRO 1:1, NÃO CASCO QUADRADO · TOPO COM PROA PARA CIMA</text>'+rows+arts+'<text x="840" y="715">CONTORNO COMPACTO / CAUDA CURTA</text><text x="840" y="741" class="small">Vanguarda: '+lead.length.toFixed(2)+' × '+lead.span.toFixed(2)+' u</text></svg>\n');
