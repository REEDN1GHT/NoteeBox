import assert from "node:assert/strict";
import {createServer} from "node:http";
import {spawn} from "node:child_process";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";
const body = `<!doctype html><meta charset=utf-8><main></main><script src="/layers"></script><script>
try {
const api=NoteeBoxConnectorTools,host=document.querySelector("main");let data,locked=true;
const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify([a,b]));};
const route={start:{x:0,y:0},end:{x:100,y:50}};
eq(api.path(route,{kind:"line"}),"M0 0 L100 50");eq(api.path(route,{kind:"elbow"}),"M0 0 L50 0 L50 50 L100 50");
for(const kind of ["curve","bezier","polyline"])if(!api.path(route,{kind,points:[{x:20,y:10},{x:60,y:40}]}))throw Error(kind);
eq(api.path(route,{kind:"polyline",points:[{x:0,y:"<svg>"}]}),null);
eq(api.marker("constructor"),[]);eq(api.marker("diamond")[0].tag,"path");
const panel=api.mount(host,{lang:"en",commit:(from,to,payload)=>{if(locked)return false;data={from,to,...payload};return true;}});
panel.open({from:"a",to:"b",directed:true,elbow:true,label:"Old"});
const d=host.querySelector("dialog"), field=label=>d.querySelector('[aria-label="'+label+'"]');
const click=label=>[...d.querySelectorAll("button")].find(b=>b.textContent===label).click();
eq(field("Route").value,"elbow");eq(field("End").value,"solidArrow");
field("Route").value="bezier";field("Start").value="crow";field("Stroke pattern").value="dash";
field("Label").value="<svg>";field("Control points (X Y, one pair per line)").value="BAD";click("Save");eq(d.open,true);
field("Control points (X Y, one pair per line)").value="21 40";click("Save");eq(data,undefined);
locked=false;click("Save");eq(d.open,false);eq(data.label,"<svg>");eq(data.style.start,"crow");eq(data.style.points,[{x:21,y:40}]);
document.body.dataset.result="passed";
} catch(error){document.body.dataset.result="failed";document.body.append(error.stack);}
</script>`;
const dir=await mkdtemp(join(tmpdir(),"notebox-connectors-"));
const source=await readFile(new URL("../src/NoteeBox.Desktop/DashboardWeb/board-connector-tools.js",import.meta.url));
const server=createServer((req,res)=>{res.setHeader("Content-type",req.url==="/layers"?"text/javascript; charset=utf-8":"text/html; charset=utf-8");res.end(req.url==="/layers"?source:body);});
try {
 server.listen(0,"127.0.0.1");await once(server,"listening");
 const chrome=process.env.CHROME_PATH || (process.platform==="win32"?join(process.env.ProgramFiles,"Google/Chrome/Application/chrome.exe"):"google-chrome");
 const child=spawn(chrome,["--headless","--disable-gpu","--disable-background-networking","--no-first-run","--user-data-dir="+dir,"--dump-dom","http://127.0.0.1:"+server.address().port]);
 let out="";child.stdout.on("data",b=>out+=b);const [code]=await once(child,"close");assert.equal(code,0);assert.match(out,/<body data-result="passed">/);
 console.log("Connector tools Chromium regression passed");
} finally {server.close();await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:250});}