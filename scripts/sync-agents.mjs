import {cpSync,mkdirSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dirname,'..');mkdirSync(resolve(root,'dist/agents'),{recursive:true});cpSync(resolve(root,'agents'),resolve(root,'dist/agents'),{recursive:true});
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?e.name==='assets'?[]:walk(resolve(dir,e.name)):[resolve(dir,e.name)]);
const files=walk(resolve(root,'dist')).filter(p=>!p.endsWith('sw.js')).map(p=>'./'+relative(resolve(root,'dist'),p));
writeFileSync(resolve(root,'dist/offline-manifest.json'),JSON.stringify(['./',...files.filter(p=>!p.endsWith('offline-manifest.json'))]));
