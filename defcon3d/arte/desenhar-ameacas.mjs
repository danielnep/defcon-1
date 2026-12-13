import {writeFileSync} from 'node:fs';
import {attacks} from './ameaças-layout.mjs';
const pts=a=>a.map(([x,z])=>[Math.round(x*43),Math.round(z*43)].join(',')).join(' ');
const row=attacks.map((a,i)=>'<g transform="translate('+(105+i%4*226)+' '+(165+Math.floor(i/4)*208)+')"><path d="M-83 0H83M0 -83V83" stroke="#354e64"/><polygon points="'+pts(a.wing)+'" fill="#573641" stroke="#e9a690"/><polygon points="'+pts(a.wing.map(([x,z])=>[-x,z]))+'" fill="#573641" stroke="#e9a690"/><polygon points="'+pts(a.body)+'" fill="#786081" stroke="#e9acaf"/><text x="0" y="98">'+a.label+'</text></g>').join('');
writeFileSync(new URL('prancha-003-ameacas.svg',import.meta.url),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 910 535"><rect width="910" height="535" fill="#101b2a"/><style>text{fill:#eeeeff;font:700 18px monospace;text-anchor:middle}</style><text x="455" y="37">DEFCON-1 · AMEAÇAS / PRANCHA 003</text>'+row+'</svg>\n');
