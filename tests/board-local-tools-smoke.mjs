import assert from "node:assert/strict";
import {createServer} from "node:http";
import {spawn} from "node:child_process";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";
const body = `<!doctype html><meta charset=utf-8><main></main><script src="/layers"></script><script>
try {
const host=document.querySelector("main");let data;
const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify([a,b]));};
const make=mode=>NoteeBoxLocalTools.mount(host,{mode,lang:"en",getData:()=>data,commit:d=>{data=d;return true;},getPoint:()=>({x:12,y:14}),getSelection:()=>new Set(["a"]),getCards:()=>[{id:"a",text:"Card"}]});
const active=()=>host.querySelector("dialog[open]");
const click=label=>[...active().querySelectorAll("button")].find(b=>b.textContent===label).click();
const fill=(obj,value)=>{obj.value=value;obj.dispatchEvent(new Event("change"));};
const widgets=make("widgets");widgets.open();
const kinds=[...active().querySelector("select").options].map(o=>o.value);eq(kinds.length,23);
for(const kind of kinds){active().querySelector("select").value=kind;click("Add widget");}
eq(data.items.length,23);
click("+");eq(data.items.find(i=>i.kind==="counter").value,1);
click("Start");eq(typeof data.items.find(i=>i.kind==="timer").stamp,"number");
click("Pause");eq(data.items.find(i=>i.kind==="timer").stamp,null);
const note=active().querySelector("textarea");fill(note,"A task");active().querySelector("article input[type=checkbox]").click();
eq(data.items.find(i=>i.kind==="checklist").text,"[x] A task");
widgets.close();data=undefined;
const comments=make("comments");comments.open();click("Add comment");
eq(data.items.map(({x,y,objectId})=>[x,y,objectId]),[[12,14,"a"]]);
fill(active().querySelector("textarea"),"<em>Literal</em>");eq(data.items[0].text,"<em>Literal</em>");
click("Resolve");eq(data.items[0].resolved,true);
fill(active().querySelector("select"),"open");eq(active().querySelectorAll("article").length,0);
fill(active().querySelector("select"),"resolved");click("Reopen");eq(data.items[0].resolved,false);
click("Hide comments");eq(active().querySelectorAll("article").length,0);
click("Show comments");fill(active().querySelector("select"),"all");eq(active().querySelectorAll("article").length,1);
document.body.dataset.result="passed";
} catch(error){document.body.dataset.result="failed";document.body.append(error.stack);}
</script>`;
const dir=await mkdtemp(join(tmpdir(),"notebox-local-tools-"));
const source=await readFile(new URL("../src/NoteeBox.Desktop/DashboardWeb/board-local-tools.js",import.meta.url));
const server=createServer((req,res)=>{res.setHeader("Content-type",req.url==="/layers"?"text/javascript; charset=utf-8":"text/html; charset=utf-8");res.end(req.url==="/layers"?source:body);});
try {
 server.listen(0,"127.0.0.1");await once(server,"listening");
 const chrome=process.env.CHROME_PATH || (process.platform==="win32"?join(process.env.ProgramFiles,"Google/Chrome/Application/chrome.exe"):"google-chrome");
 const child=spawn(chrome,["--headless","--disable-gpu","--disable-background-networking","--no-first-run","--user-data-dir="+dir,"--dump-dom","http://127.0.0.1:"+server.address().port]);
 let out="";child.stdout.on("data",b=>out+=b);const [code]=await once(child,"close");assert.equal(code,0);assert.match(out,/<body data-result="passed">/);
 console.log("Local widgets and comments Chromium regression passed");
} finally {server.close();await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:250});}