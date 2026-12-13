import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import worker,{DemoStore} from '../worker.mjs';
import { Buffer } from 'node:buffer';
const sqlDB=new DatabaseSync(':memory:');
const storage={sql:{exec(query,...args){const s=sqlDB.prepare(query);const v=args.map(a=>a instanceof ArrayBuffer?new Uint8Array(a):a);if(/^SELECT/i.test(query))return s.all(...v);s.run(...v);return[];}},transactionSync(fn){sqlDB.exec('BEGIN');try{const r=fn();sqlDB.exec('COMMIT');return r}catch(e){sqlDB.exec('ROLLBACK');throw e}}};
const key='testing-only-showcase-key';let object=new DemoStore({storage},{});const env={DEMO_ACCESS_KEY:key,DEMO_STORE:{idFromName:n=>n,get:()=>object}};
const origin='https://demo.example.com';const auth='Basic '+Buffer.from('demo:'+key).toString('base64');
const request=(path,opts={})=>worker.fetch(new Request(origin+path,opts),env);
function client(role){let cookie='';return async(path,data,expected=200)=>{const r=await request('/api'+path,{method:data===undefined?'GET':'POST',headers:{authorization:auth,cookie,'X-Oorderit-Role':role,'Content-Type':'application/json',origin},...(data===undefined?{}:{body:JSON.stringify(data)})});for(const h of r.headers.getSetCookie()){if(h.startsWith('cb_session_'+role+'='))cookie=h.split(';')[0]}const out=await r.json();assert.equal(r.status,expected,JSON.stringify(out));return out}}
const c=client('customer'),p=client('restaurant'),a=client('admin'),anon=client('customer');
let shop,order;
test('Hosted website allows public access without an access key', async () => {
  const { default: worker } = await import('../worker.mjs');

  const response = await worker.fetch(
    new Request('https://oorderit.com/'),
    {}
  );

  assert.equal(response.status, 200);
  assert.equal(
    response.headers.get('WWW-Authenticate'),
    null
  );
});
test('Hosted OTP, checkout default and duplicate-order concurrency',async()=>{shop=(await anon('/shops'))[0];assert.equal(shop.name,'The Tandoori Lane');await c('/otp/send',{phone:'9876543210'});await c('/otp/verify',{phone:'9876543210',code:'123456'});const items=shop.menu.slice(0,3).map(i=>({id:i.id,qty:1}));const q=await c('/quote',{shopId:shop.id,items});const payload={key:'worker-order-test-1234',shopId:shop.id,items,expectedTotal:q.total,car:'DEMO CAR',color:'Red',spot:'Bay 1'};const r=await Promise.all([c('/orders',payload,201),c('/orders',payload,200)]);order=r[0];assert.equal(r[0].id,r[1].id);assert.equal(order.method,'booking');assert.equal(order.paid,531);assert.equal(order.commission,450);assert.equal((await c('/orders')).length,1)});
test('Shop sees same countdown and SQLite persists across object restart',async()=>{await p('/login',{role:'restaurant',email:'partner@oorderit.demo',password:'Partner@12345'});assert.equal((await p('/partner')).orders[0].readyAt,order.readyAt);object=new DemoStore({storage},{});assert.equal((await c('/orders/'+order.id)).readyAt,order.readyAt);await p('/partner/status',{id:order.id,status:'preparing'});await p('/partner/status',{id:order.id,status:'ready'});assert.equal((await c('/orders/'+order.id)).status,'ready');assert.ok((await c('/orders/'+order.id)).completedAt);await anon('/orders/'+order.id,undefined,401)});
test('Hosted onboarding, image upload, GPS and approval persist',async()=>{const owner=client('restaurant');const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jWZkAAAAASUVORK5CYII=';const b={name:'Showcase Cafe',email:'showcase@oorderit.demo',password:'TestPassword123',phone:'9876543220',address:'Sample Noida',parking:'Bay 4',license:'12345678901234',location:{latitude:28.6,longitude:77.3,accuracy:10,source:'geolocation',capturedAt:new Date().toISOString()},menu:[{name:'Coffee',price:12000,category:'Drinks',diet:'Veg',image}]};await owner('/onboard',{...b,location:null},400);const result=await owner('/onboard',b,201);assert.ok(!(await anon('/shops')).some(s=>s.id===result.shopId));await a('/login',{role:'admin',email:'admin@oorderit.demo',password:'Admin@12345'});await a('/admin/approve',{id:result.shopId,status:'approved'});object=new DemoStore({storage},{});assert.equal((await owner('/partner')).shop.status,'approved');assert.equal((await anon('/shops')).find(s=>s.id===result.shopId).menu[0].image,image)});
test('Hosted QR resolves to HTTPS deployed origin; sample AI works; paid AI disabled',async()=>{const r=await request('/api/qr/'+shop.slug,{headers:{authorization:auth}});assert.equal(r.status,200);assert.match(await r.text(),/<svg/);assert.equal((await anon('/scan',{demo:true})).source,'sample');await anon('/scan',{data:'data:image/png;base64,AAAA'},503);const bad=await request('/api/otp/send',{method:'POST',headers:{authorization:auth,origin:'https://other.example.com','Content-Type':'application/json'},body:JSON.stringify({phone:'9876543210'})});assert.equal(bad.status,403)});
test.after(()=>sqlDB.close());
