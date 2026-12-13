import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const gpsSource=source.slice(source.indexOf('function gpsStatus('),source.indexOf('function onboard(){'));
function setup({secure=true,code=null}={}){const status={textContent:''},button={disabled:false,textContent:'Detect my location'},form={isConnected:true,querySelector:()=>status};let options;const sandbox={window:{isSecureContext:secure},navigator:{geolocation:{getCurrentPosition(ok,fail,opts){options=opts;if(code)fail({code});else ok({coords:{latitude:28.627,longitude:77.367,accuracy:12},timestamp:1700000000000});}}},form,button};vm.createContext(sandbox);vm.runInContext(gpsSource+'\ndetectLocation(form,button);',sandbox);return {status,button,form,options}}
test('GPS detector captures browser coordinates without manual inputs',()=>{const {status,button,form,options}=setup();assert.match(status.textContent,/28\.627000, 77\.367000/);assert.equal(form._detectedLocation.source,'geolocation');assert.equal(form._detectedLocation.accuracy,12);assert.equal(options.maximumAge,0);assert.equal(options.enableHighAccuracy,true);assert.equal(button.disabled,false)});
test('GPS detector handles denied, unavailable, timed-out and insecure contexts',()=>{for(const [code,text] of [[1,'permission denied'],[2,'unavailable'],[3,'timed out']]){const r=setup({code});assert.ok(r.status.textContent.includes(text));assert.equal(r.form._detectedLocation,undefined);assert.equal(r.button.disabled,false)}const r=setup({secure:false});assert.match(r.status.textContent,/HTTPS or localhost/);assert.equal(r.form._detectedLocation,undefined)});
