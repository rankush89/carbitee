import http from 'node:http';
import {readFileSync,writeFileSync,renameSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {initializeDatabase,createHandler,split,quote} from './core.mjs';
export {split,quote};
const root=dirname(fileURLToPath(import.meta.url));
export function createApp({dataFile=process.env.DATA_FILE||resolve(root,'data','db.json'),publicUrl=process.env.PUBLIC_URL||'',aiKey=process.env.OPENAI_API_KEY||'',aiModel=process.env.OPENAI_MODEL||'gpt-4.1-mini'}={}){
 mkdirSync(dirname(dataFile),{recursive:true});
 const db=initializeDatabase(existsSync(dataFile)?JSON.parse(readFileSync(dataFile,'utf8')):undefined);
 const save=()=>{writeFileSync(dataFile+'.tmp',JSON.stringify(db,null,2),{mode:0o600});renameSync(dataFile+'.tmp',dataFile)};save();
 const readAsset=p=>readFileSync(resolve(root,'public',p==='/'?'index.html':p.slice(1)));
 return http.createServer(createHandler({db,save,readAsset,publicUrl,aiKey,aiModel}));
}
if(process.argv[1]===fileURLToPath(import.meta.url)){const port=Number(process.env.PORT||3000);createApp().listen(port,process.env.HOST||'127.0.0.1',()=>console.log(`Oorderit demo → http://localhost:${port}`))}
