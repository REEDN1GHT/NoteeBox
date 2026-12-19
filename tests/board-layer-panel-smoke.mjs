import assert from "node:assert/strict";
import {createServer} from "node:http";
import {spawn} from "node:child_process";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";
const body = `<!doctype html><meta charset=utf-8><main></main><script src="/layers"></script><script>
try {
let data, selected=["a"], reject=false;
const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify([a,b]));};
const names=["Planning","Renamed","Ideas"];
window.prompt=()=>names.shift(); window.confirm=()=>true;
const q=selector=>document.querySelector(selector);
const row=()=>[...document.querySelectorAll(".board-layer-row")];
const click=(label,idx)=>{const area=idx==null?document:row()[idx];const button=[...area.querySelectorAll("button")].find(b=>b.textContent===label);if(!button||button.disabled)throw Error(label);button.click();};
const panel=NoteeBoxLayers.mount(q("main"),{getData:()=>data,commit:d=>{if(reject)return false;data=d;return true;},getCards:()=>[{id:"a"},{id:"b"}],
 getGroups:()=>[{id:"group",members:["a","b"]}],getSelection:()=>selected,select:ids=>selected=ids,lang:"en"});
panel.open(); eq(row()[0].querySelector("strong").textContent,"Base layer (1)");
click("New layer");const id=data.activeId;
click("Move selection here",1);eq(data.assignments,[{objectId:"a",layerId:id},{objectId:"b",layerId:id}]);
click("Select",1);eq(selected,["a","b"]);
click("Rename",1);eq(data.items[0].name,"Renamed");
click("Lock",1);eq([...row()[0].querySelectorAll("button")].find(b=>b.textContent==="Move selection here").disabled,true);
click("Unlock",1);click("Hide",1);eq(data.items[0].visible,false);
click("Show",1);click("New layer");click("Move up",2);eq(data.items[1].id,id);
reject=true;click("Hide",2);eq(data.items[1].visible,true);reject=false;
click("Active",2);eq(data.activeId,id);click("Delete",2);eq(data.activeId,null);eq(data.assignments,[]);
panel.close();eq(q("dialog").open,false);
document.body.dataset.result="passed";
} catch(error){document.body.dataset.result="failed";document.body.append(error.stack);}
</script>`;
const dir=await mkdtemp(join(tmpdir(),"notebox-layers-"));
const source=await readFile(new URL("../src/NoteeBox.Desktop/DashboardWeb/board-layer-panel.js",import.meta.url));
const server=createServer((req,res)=>{res.setHeader("Content-type",req.url==="/layers"?"text/javascript; charset=utf-8":"text/html; charset=utf-8");res.end(req.url==="/layers"?source:body);});
try {
 server.listen(0,"127.0.0.1");await once(server,"listening");
 const chrome=process.env.CHROME_PATH || (process.platform==="win32"?join(process.env.ProgramFiles,"Google/Chrome/Application/chrome.exe"):"google-chrome");
 const child=spawn(chrome,["--headless","--disable-gpu","--disable-background-networking","--no-first-run","--user-data-dir="+dir,"--dump-dom","http://127.0.0.1:"+server.address().port]);
 let out="";child.stdout.on("data",b=>out+=b);const [code]=await once(child,"close");assert.equal(code,0);assert.match(out,/<body data-result="passed">/);
 console.log("Layer panel Chromium regression passed");
} finally {server.close();await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:250});}