import { createHandler, initializeDatabase } from './core.mjs';
import { timingSafeEqual, createHash } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { assets } from './worker-assets.mjs';

// Every request is protected on Cloudflare, including static files and APIs.
// The shared access key is configured outside the source code.
const security = {
 'Permissions-Policy':'geolocation=(self)', 'X-Content-Type-Options':'nosniff',
 'Referrer-Policy':'same-origin', 'X-Frame-Options':'DENY', 'Cache-Control':'no-store',
 'X-Robots-Tag':'noindex, nofollow',
 'Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
};
const respond = (message,status,headers={}) => new Response(message,{status,headers:{...security,'Content-Type':'text/plain; charset=utf-8',...headers}});
function authorized(request,key){
 if(typeof key!=='string'||key.length<16) return false;
 const header=request.headers.get('Authorization')||'';
 if(!header.startsWith('Basic ')||header.length>4096)return false;
 try { const decoded=Buffer.from(header.slice(6),'base64').toString('utf8');
 const expected='demo:'+key;
 const digest=v=>createHash('sha256').update(v).digest();
 return timingSafeEqual(digest(decoded),digest(expected)); } catch {return false;}
}
export default {async fetch(request,env){
 if(typeof env.DEMO_ACCESS_KEY!=='string'||env.DEMO_ACCESS_KEY.length<16)
  return respond('Demo is locked. Configure DEMO_ACCESS_KEY (at least 16 characters) in Cloudflare.',503);
 if(!authorized(request,env.DEMO_ACCESS_KEY))return respond('Oorderit private demo. Sign in with the showcase access key.',401,{'WWW-Authenticate':'Basic realm="Oorderit Showcase", charset="UTF-8"'});
 const url=new URL(request.url);
 if(!url.pathname.startsWith('/api/')){
  if(request.method!=='GET'&&request.method!=='HEAD')return respond('Method not allowed',405);
  const asset=assets[url.pathname];
  if(!asset)return respond('Not found',404);
  return new Response(request.method==='HEAD'?null:asset.body,{headers:{...security,'Content-Type':asset.type}});
 }
 // Single shared store keeps all three portals consistent for a small demonstration.
 return env.DEMO_STORE.get(env.DEMO_STORE.idFromName('oorderit-showcase-v1')).fetch(request);
}};

// Native Request/Response adapter. Shares exactly the same routes as npm start.
export async function handleFetch(request,options){
 const url=new URL(request.url), headers=Object.fromEntries(request.headers);
 headers.host=url.host;
 const req={url:url.pathname+url.search,method:request.method,headers,secure:url.protocol==='https:',
  async *[Symbol.asyncIterator](){if(!request.body)return;const reader=request.body.getReader();try{while(true){const {done,value}=await reader.read();if(done)break;yield value;}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}}};
 let status=200, responseBody=null;const out=new Headers(security);
 const res={setHeader(k,v){out.delete(k);for(const item of Array.isArray(v)?v:[v])out.append(k,String(item));},
  writeHead(s,h={}){status=s;for(const [k,v] of Object.entries(h))this.setHeader(k,v);},end(v){responseBody=v??null;}};
 await createHandler({...options,publicUrl:url.origin,hostedDemo:true})(req,res);
 return new Response(responseBody,{status,headers:out});
}

const CHUNK=200_000, MAX_BYTES=24*1024*1024;
// Store snapshots as bounded SQLite rows, committed atomically. This intentionally
// preserves v4.2's small-demo data model; it is not a production marketplace schema.
export class DemoStore {
 constructor(ctx,env){this.ctx=ctx;this.env=env;this.tail=Promise.resolve();ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS snapshot (seq INTEGER PRIMARY KEY, chunk BLOB NOT NULL)');}
 fetch(request){const task=this.tail.then(()=>this.run(request));this.tail=task.then(()=>{},()=>{});return task;}
 async run(request){
  try{
   const sql=this.ctx.storage.sql;
   const rows=[...sql.exec('SELECT chunk FROM snapshot ORDER BY seq')];
   const db=rows.length?JSON.parse(Buffer.concat(rows.map(r=>Buffer.from(r.chunk))).toString('utf8')):initializeDatabase();
   let dirty=!rows.length;
   const response=await handleFetch(request,{db,save:()=>{dirty=true},readAsset:p=>assets[p]?.body});
   if(dirty){
    const data=Buffer.from(JSON.stringify(db));
    if(data.length>MAX_BYTES)return respond(JSON.stringify({error:'Demo storage is full. Use smaller food images or a fresh demo deployment.'}),507,{'Content-Type':'application/json'});
    this.ctx.storage.transactionSync(()=>{sql.exec('DELETE FROM snapshot');for(let i=0;i<data.length;i+=CHUNK)sql.exec('INSERT INTO snapshot (seq,chunk) VALUES (?,?)',i/CHUNK,new Uint8Array(data.subarray(i,i+CHUNK)).buffer);});
   }
   return response;
  }catch(e){console.error('Demo request failed',e?.message);return respond(JSON.stringify({error:'Demo storage unavailable. Please retry.'}),503,{'Content-Type':'application/json'});}
 }
}
