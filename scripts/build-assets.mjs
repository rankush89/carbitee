import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,extname} from 'node:path';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
const assets={};
function walk(dir,prefix=''){for(const e of readdirSync(dir,{withFileTypes:true})){const path=join(dir,e.name),url=prefix+'/'+e.name;if(e.isDirectory())walk(path,url);else if(types[extname(e.name)])assets[url==='/index.html'?'/':url]={type:types[extname(e.name)],body:readFileSync(path,'utf8')};}}
walk('public');writeFileSync('worker-assets.mjs','// Generated from public/ by npm run assets. Do not edit.\nexport const assets = Object.assign(Object.create(null), '+JSON.stringify(assets)+');\n');
