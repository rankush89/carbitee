import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read = name => readFileSync(new URL('../public/'+name, import.meta.url),'utf8');
const app = read('app.js');
const css = read('styles.css');
const split = /<span class="brand-accent">oorder<\/span><span class="brand-rest">it<\/span>/;
test('Header renders the updated wordmark for each portal and signed-out users',()=>{
  const headerView=app.slice(app.indexOf('function headerView()'),app.indexOf('const currentShop='));
  for(const role of [null,'customer','restaurant','admin']){
    const header={innerHTML:''};
    vm.runInNewContext(headerView+'\nheaderView();',{header,S:{user:role?{role}:null},btn:()=>'<button>Log out</button>'});
    assert.match(header.innerHTML,split);
    assert.match(header.innerHTML,/aria-label="Oorderit home"/);
  }
});
test('Footer and illustrated label match red oorder / white it on dark backgrounds',()=>{
  assert.match(read('index.html'),split);
  assert.match(css,/\.brand-accent\{color:#ff454d\}/i);
  assert.match(css,/\.brand-rest\{color:#fff\}/i);
  assert.match(css,/header\{background:var\(--black\)/);
  assert.match(css,/footer\{background:var\(--black\)/);
  assert.match(read('hero.svg'),/<tspan fill="#ff454d">oorder<\/tspan><tspan fill="#ffffff">it<\/tspan>/);
});
