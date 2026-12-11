import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
const dir=await mkdtemp(join(tmpdir(),'defcon-save-qa-')),db=join(dir,'test.sqlite'),port=18787;
const origin='https://defcon-1.hzsys.tech',base='http://127.0.0.1:'+port;
const child=spawn(process.execPath,[new URL('./save-api.mjs',import.meta.url).pathname],{env:{...process.env,SAVE_DB:db,PORT:String(port)},stdio:'inherit'});
try{
 for(let i=0;i<50;i++){try{if((await fetch(base+'/health')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 const token=randomBytes(32).toString('hex'),other=randomBytes(32).toString('hex');
 const snapshot={settings:{active:'pilot-1',serial:2,local:{sound:false}},profiles:[1,2].map(i=>({id:'pilot-'+i,name:'QA '+i,progress:{rewards:{missions:i}},inventory:{cores:i},rewards:{wallet:{cores:i}},history:[],checkpoint:null}))};
 const req=(method,t,body,source=origin)=>fetch(base+'/api/save',{method,headers:{Authorization:'Bearer '+t,Origin:source,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 assert.equal((await req('GET',other)).status,404);
 assert.equal((await req('PUT',token,{revision:0,snapshot},'https://invalid.example')).status,403);
 let r=await req('PUT',token,{revision:0,snapshot});assert.equal(r.status,200);assert.equal((await r.json()).revision,1);
 assert.equal((await req('GET',other)).status,404);assert.equal((await req('GET','bad')).status,401);
 assert.equal((await req('PUT',token,{revision:0,snapshot})).status,409);
 r=await req('GET',token);assert.deepEqual((await r.json()).snapshot,snapshot);
 snapshot.profiles[1].inventory.cores=99;
 r=await req('PUT',token,{revision:1,snapshot});assert.equal(r.status,200);
 const check=new DatabaseSync(db);assert.equal(check.prepare('SELECT count(*) AS n FROM pilot_state').get().n,10);assert.equal(check.prepare('PRAGMA integrity_check').get().integrity_check,'ok');check.close();
 console.log('API: persistência, 2 pilotos, 5 categorias, autenticação, isolamento, CAS e integridade aprovados.');
}finally{child.kill();await new Promise(r=>child.once('exit',r));await rm(dir,{recursive:true,force:true});}
