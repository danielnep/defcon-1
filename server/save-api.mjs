import http from 'node:http';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
const db=new DatabaseSync(process.env.SAVE_DB||'/data/defcon1.sqlite3');
db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000');
db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
db.exec('PRAGMA max_page_count=131072');
const MAX=512*1024, ORIGIN=process.env.SAVE_ORIGIN||'https://defcon-1.hzsys.tech';
const categories=['progress','inventory','rewards','history','checkpoint'];
const tokenPattern=/^[a-f0-9]{64}$/;
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const json=x=>JSON.stringify(x);
const decode=x=>JSON.parse(x);
function getSnapshot(id){
 const row=db.prepare('SELECT payload, revision FROM installation_settings WHERE installation_id=?').get(id);
 if(!row)return null;
 const profiles=db.prepare('SELECT pilot_id,name FROM pilots WHERE installation_id=? ORDER BY pilot_id').all(id).map(p=>{
   const fields=Object.fromEntries(db.prepare('SELECT category,payload FROM pilot_state WHERE installation_id=? AND pilot_id=?').all(id,p.pilot_id).map(s=>[s.category,decode(s.payload)]));
   return {id:p.pilot_id,name:p.name,...fields};
 });
 return {revision:row.revision,snapshot:{settings:decode(row.payload),profiles}};
}
function valid(s){
 return isObj(s)&&isObj(s.settings)&&Array.isArray(s.profiles)&&s.profiles.length>0&&s.profiles.length<=8&&
 new Set(s.profiles.map(p=>p?.id)).size===s.profiles.length&&
 s.profiles.every(p=>isObj(p)&&/^pilot-\d{1,6}$/.test(p.id)&&typeof p.name==='string'&&p.name.length<=24&&isObj(p.progress)&&isObj(p.inventory)&&Array.isArray(p.history)&&(p.checkpoint===null||isObj(p.checkpoint))&&(p.rewards===null||isObj(p.rewards)))&&s.profiles.some(p=>p.id===s.settings.active);
}
const send=(res,status,body)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(json(body));};
const server=http.createServer(async(req,res)=>{
 try{
  if(req.url==='/health'&&req.method==='GET')return send(res,200,{ok:true});
  if(req.url!=='/api/save'||!['GET','PUT'].includes(req.method))return send(res,404,{error:'not_found'});
  if(req.headers.origin&&req.headers.origin!==ORIGIN)return send(res,403,{error:'origin'});
  if(req.method==='PUT'&&req.headers.origin!==ORIGIN)return send(res,403,{error:'origin'});
  const token=(req.headers.authorization||'').replace(/^Bearer /,'');
  if(!tokenPattern.test(token))return send(res,401,{error:'authentication'});
  const id=createHash('sha256').update(token).digest('hex');
  if(req.method==='GET'){const state=getSnapshot(id);return send(res,state?200:404,state||{error:'no_save'});}
  if(!String(req.headers['content-type']||'').startsWith('application/json'))return send(res,415,{error:'type'});
  let size=0;const chunks=[];
  for await(const chunk of req){size+=chunk.length;if(size>MAX){send(res,413,{error:'too_large'});return;}chunks.push(chunk);}
  let input;try{input=decode(Buffer.concat(chunks).toString('utf8'));}catch{return send(res,400,{error:'json'});}
  if(!Number.isSafeInteger(input?.revision)||input.revision<0||!valid(input.snapshot))return send(res,400,{error:'schema'});
  db.exec('BEGIN IMMEDIATE');
  try{
   const current=getSnapshot(id),rev=current?.revision||0;
   if(input.revision!==rev){db.exec('ROLLBACK');return send(res,409,{error:'conflict',revision:rev});}
   if(!current&&db.prepare('SELECT count(*) AS n FROM installations').get().n>=2000){db.exec('ROLLBACK');return send(res,503,{error:'capacity'});}
   db.prepare('INSERT OR IGNORE INTO installations(id,token_hash) VALUES(?,?)').run(id,id);
   const next=rev+1,s=input.snapshot;
   db.prepare('INSERT INTO installation_settings(installation_id,payload,revision) VALUES(?,?,?) ON CONFLICT(installation_id) DO UPDATE SET payload=excluded.payload,revision=excluded.revision,updated_at=CURRENT_TIMESTAMP').run(id,json(s.settings),next);
   for(const p of s.profiles){
    db.prepare('INSERT INTO pilots(installation_id,pilot_id,name) VALUES(?,?,?) ON CONFLICT(installation_id,pilot_id) DO UPDATE SET name=excluded.name').run(id,p.id,p.name);
    for(const category of categories){
     if(category==='rewards'&&p.rewards===null)continue;
     db.prepare('INSERT INTO pilot_state(installation_id,pilot_id,category,payload,revision) VALUES(?,?,?,?,?) ON CONFLICT(installation_id,pilot_id,category) DO UPDATE SET payload=excluded.payload,revision=excluded.revision,updated_at=CURRENT_TIMESTAMP').run(id,p.id,category,json(p[category]),next);
    }
   }
   db.exec('COMMIT');return send(res,200,{revision:next});
  }catch(e){db.exec('ROLLBACK');throw e;}
 }catch(e){console.error('save-api:',e.code||e.name);if(!res.headersSent)send(res,500,{error:'server'});}
});
server.requestTimeout=12000;server.headersTimeout=8000;
server.listen(Number(process.env.PORT||8787),'0.0.0.0');
