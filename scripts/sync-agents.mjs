import {createHash} from 'node:crypto';
import {cpSync,mkdirSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dirname,'..');mkdirSync(resolve(root,'dist/agents'),{recursive:true});cpSync(resolve(root,'agents'),resolve(root,'dist/agents'),{recursive:true});
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?e.name==='assets'?[]:walk(resolve(dir,e.name)):[resolve(dir,e.name)]);
const files=walk(resolve(root,'dist')).filter(p=>!p.endsWith('sw.js')).map(p=>'./'+relative(resolve(root,'dist'),p).split('\\').join('/'));
writeFileSync(resolve(root,'dist/offline-manifest.json'),JSON.stringify(['./',...files.filter(p=>!p.endsWith('offline-manifest.json'))]));

// Isolate each distinct runtime's offline cache. Normalize the previous generated
// cache key so that rebuilding the same runtime produces the same key.
const sw=resolve(root,'dist/sw.js'),source=readFileSync(sw,'utf8');
const pattern=/const CACHE='[^']+'/;
if(!pattern.test(source))throw Error('Missing service worker cache declaration');
const digest=createHash('sha256');
const hashFile=(name,bytes)=>{digest.update(name+'\0'+bytes.length+'\0');digest.update(bytes);};
for(const file of files.filter(f=>!f.endsWith('revision.txt')).sort()){
 hashFile(file,readFileSync(resolve(root,'dist',file)));
}
hashFile('./sw.js',Buffer.from(source.replace(pattern,"const CACHE='defcon1-runtime'")));
writeFileSync(sw,source.replace(pattern,"const CACHE='defcon1-runtime-"+digest.digest('hex').slice(0,24)+"'"));
