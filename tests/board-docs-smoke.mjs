import assert from "node:assert/strict";
import {createServer} from "node:http";
import {spawn} from "node:child_process";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";
const body = `<!doctype html><meta charset=utf-8><main></main><script src="/layers"></script><script>
try {
let data,rejected=true;
const host=document.querySelector("main");
const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify([a,b]));};
const make=mode=>NoteeBoxDocs.mount(host,{mode,lang:"en",getData:()=>data,commit:d=>{if(rejected)return false;data=d;return true;}});
const active=()=>host.querySelector("dialog[open]");
const click=label=>[...active().querySelectorAll("button")].find(b=>b.textContent===label).click();
const fill=(obj,value)=>{obj.value=value;obj.dispatchEvent(new Event("input"));};
const block=kind=>{const select=active().querySelector("select");select.value=kind;select.dispatchEvent(new Event("change"));};
const docs=make("docs");docs.open();click("New document");fill(active().querySelector("input"),"Plan");
for(const kind of ["heading","text","bullet","check"])block(kind);
fill(active().querySelector("textarea"),"<em>Not HTML</em>");
active().querySelector("input[type=checkbox]").click();click("Save");eq(data,undefined);
rejected=false;click("Save");eq(data.items[0].blocks.map(b=>b.kind),["heading","text","bullet","check"]);
eq(data.items[0].blocks[3].checked,true);docs.close();docs.open();eq(active().querySelector("textarea").value,"<em>Not HTML</em>");docs.close();
data=undefined;
let exported=false;
URL.createObjectURL=blob=>{eq(blob.type,"text/plain;charset=utf-8");exported=true;return "blob:fake";};
HTMLAnchorElement.prototype.click=function(){};
const slides=make("slides");slides.open();click("New slide");fill(active().querySelector("input"),"First");
click("New slide");fill(active().querySelector("input"),"Second");click("Move up");click("Save");eq(data.items[0].title,"Second");
click("Present");eq(active().querySelector(".board-docs-player article h2").textContent,"Second");
click("Next");eq(active().querySelector(".board-docs-player article h2").textContent,"First");
click("Exit slideshow");eq(active().querySelector(".board-docs-player").hidden,true);
click("Export as text");eq(exported,true);
document.body.dataset.result="passed";
} catch(error){document.body.dataset.result="failed";document.body.append(error.stack);}
</script>`;
const dir=await mkdtemp(join(tmpdir(),"notebox-docs-"));
const source=await readFile(new URL("../src/NoteeBox.Desktop/DashboardWeb/board-docs.js",import.meta.url));
const server=createServer((req,res)=>{res.setHeader("Content-type",req.url==="/layers"?"text/javascript; charset=utf-8":"text/html; charset=utf-8");res.end(req.url==="/layers"?source:body);});
try {
 server.listen(0,"127.0.0.1");await once(server,"listening");
 const chrome=process.env.CHROME_PATH || (process.platform==="win32"?join(process.env.ProgramFiles,"Google/Chrome/Application/chrome.exe"):"google-chrome");
 const child=spawn(chrome,["--headless","--disable-gpu","--disable-background-networking","--no-first-run","--user-data-dir="+dir,"--dump-dom","http://127.0.0.1:"+server.address().port]);
 let out="";child.stdout.on("data",b=>out+=b);const [code]=await once(child,"close");assert.equal(code,0);assert.match(out,/<body data-result="passed">/);
 console.log("Documents and slideshow Chromium regression passed");
} finally {server.close();await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:250});}