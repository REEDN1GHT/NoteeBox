// Run: node tests/board-templates.mjs. Uses only synthetic layouts and an isolated local Chrome profile.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {once} from "node:events";
import {spawn} from "node:child_process";
import {readFile,mkdtemp,rm} from "node:fs/promises";
import {join,resolve,relative} from "node:path";
import {tmpdir} from "node:os";
import "../src/NoteeBox.Desktop/DashboardWeb/board-templates.js";
const T=globalThis.NoteeBoxTemplates;
assert.equal(T.ids.length,29);
assert.equal(T.create("unknown"),null);
for(const id of T.ids){
  const en=T.create(id,"en"), ru=T.create(id,"ru-RU");
  assert.notEqual(en.title,ru.title);
  assert.deepEqual(ru.cards.map(c=>c.id),en.cards.map(c=>c.id));
  const cardIds=new Set(ru.cards.map(c=>c.id));
  assert.equal(new Set([...ru.frames,...ru.cards,...ru.groups].map(o=>o.id)).size,ru.frames.length+ru.cards.length+ru.groups.length);
  for(const f of ru.frames) {
    assert.ok(f.width>=160&&f.height>=120&&f.title.length<=100,f.id);
    assert.ok(ru.cards.some(c=>c.x>=f.x&&c.y>=f.y&&c.x+c.width<=f.x+f.width&&c.y+c.height<=f.y+f.height),f.id);
  }
  for(const c of ru.cards){
    assert.ok(c.width>=64&&c.height>=44&&c.text.length<=2000,c.id);
    assert.equal(ru.frames.filter(f=>c.x>=f.x&&c.y>=f.y&&c.x+c.width<=f.x+f.width&&c.y+c.height<=f.y+f.height).length,1,id+":"+c.id);
  }
  for(const e of ru.connections){assert.ok(cardIds.has(e.from)&&cardIds.has(e.to)&&e.from!==e.to&&e.label.length<=80);}
  for(const g of ru.groups){assert.ok(g.members.length>1&&g.members.every(id=>cardIds.has(id)));}
  ru.cards[0].text="local edit";assert.notEqual(T.create(id,"ru").cards[0].text,ru.cards[0].text);
}
assert.deepEqual(T.create("story-map").frames.map(f=>f.id),["activities","mvp","later"]);
assert.equal(T.create("process").connections.length,5);
assert.equal(T.create("customer-journey").cards.filter(c=>c.id.startsWith("cell")).length,18);
assert.match(T.create("customer-journey","ru").cards.find(c=>c.id==="row4").text,/Эмоция/);
assert.ok(T.create("desktop").frames[0].width>T.create("tablet").frames[0].width);
assert.ok(T.create("tablet").frames[0].width>T.create("mobile").frames[0].width);
const file=T.encodeTemplate("Portable",T.create("process"));
assert.ok(file&&T.decodeTemplate(file)?.payload.connections.length===5);
assert.equal(T.decodeTemplate('{"kind":"noteebox-template","version":2}'),null);
const unknown=JSON.parse(file);unknown.payload.cards[0].shape="image";assert.equal(T.decodeTemplate(JSON.stringify(unknown)),null);
const external=JSON.parse(file);external.payload.cards[0].imageId="secret";external.payload.cards[0].color="url(https://example.invalid/x)";
const decoded=T.decodeTemplate(JSON.stringify(external));assert.equal(decoded.payload.cards[0].color,"paper");assert.ok(!("imageId" in decoded.payload.cards[0]));
console.log("OK templates: 29 bilingual, fresh editable payloads; local IDs, valid dimensions and links; release lanes, real screen geometry");
const temp=resolve(tmpdir()), dir=await mkdtemp(join(temp,"NoteeBox-template-spec-"));
const chrome=process.env.CHROME_PATH|| (process.platform==="win32"?join(process.env.ProgramFiles,"Google/Chrome/Application/chrome.exe"):"google-chrome");
const assets=new URL("../src/NoteeBox.Desktop/DashboardWeb/",import.meta.url);
let child,exit,ws;
const serve=createServer(async(req,res)=>{
  const path=new URL(req.url,"http://127.0.0.1").pathname;
  if(["/board-templates.js","/board-templates.css"].includes(path)){
    res.setHeader("content-type",path.endsWith("js")?"text/javascript":"text/css");
    res.end(await readFile(new URL(path.slice(1),assets)));return;
  }
  res.setHeader("content-type","text/html; charset=utf-8");
  res.end('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/board-templates.css"><main></main><script src="/board-templates.js"></script><script>window.accept=false;window.inserts=[];window.own=[];window.api=NoteeBoxTemplates.mount(document.querySelector("main"),{insert:o=>{inserts.push(o);return accept},lang:"ru",getSelectionTemplate:()=>NoteeBoxTemplates.create("process","ru"),getCustom:()=>own,setCustom:next=>{own=structuredClone(next);return true}});api.open()</script>');
});
await new Promise(r=>serve.listen(0,"127.0.0.1",r));
try{
 const page="http://127.0.0.1:"+serve.address().port+"/";
 child=spawn(chrome,["--headless=new","--disable-gpu","--disable-extensions","--disable-background-networking","--no-first-run","--remote-debugging-port=0","--user-data-dir="+dir,page],{stdio:"ignore",windowsHide:true});
 exit=once(child,"exit").catch(()=>{});
 const until=async f=>{for(let i=0;i<100;i++){const value=await f();if(value)return value;await new Promise(r=>setTimeout(r,100));}throw Error("Browser timeout");};
 const port=await until(async()=>{try{return (await readFile(join(dir,"DevToolsActivePort"),"utf8")).split(/\r?\n/)[0];}catch{return false;}});
 const tab=await until(async()=>(await (await fetch("http://127.0.0.1:"+port+"/json/list")).json()).find(p=>p.url===page));
 ws=new WebSocket(tab.webSocketDebuggerUrl);await once(ws,"open");
 let seq=0;const reply=new Map();
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(reply.has(m.id)){reply.get(m.id)(m);reply.delete(m.id);}});
 const cmd=(method,params={})=>new Promise(r=>{const id=++seq;reply.set(id,r);ws.send(JSON.stringify({id,method,params}));});
 const ev=async expression=>{const r=await cmd("Runtime.evaluate",{expression,returnByValue:true});if(r.result?.exceptionDetails||r.error)throw Error(JSON.stringify(r));return r.result.result.value;};
 await cmd("Emulation.setDeviceMetricsOverride",{width:1440,height:950,deviceScaleFactor:1,mobile:false});
 await until(()=>ev("Boolean(document.querySelector('.nbt-dialog')?.open)"));
 await ev("window.q=s=>document.querySelector(s); window.val=(s,v,event)=>{q(s).value=v;q(s).dispatchEvent(new Event(event,{bubbles:true}))}; window.click=s=>q(s).click();");
 assert.equal(await ev("document.querySelectorAll('.nbt-choice').length"),29);
 assert.equal(await ev("document.activeElement.type"),"search");
 await ev("val('.nbt-control[type=search]','story','input')");
 assert.equal(await ev("document.querySelectorAll('.nbt-choice').length"),1);
 assert.equal(await ev("document.querySelectorAll('.nbt-frame').length"),3);
 assert.match(await ev("q('.nbt-detail h3').textContent"),/пользовательских/);
 await ev("click('[data-nbt-favorite=story-map]');val('.nbt-control[type=search]','','input');val('select.nbt-control','favorite','change')");
 assert.equal(await ev("document.querySelectorAll('.nbt-choice').length"),1);
 assert.equal(await ev("JSON.parse(localStorage.getItem('noteebox.template-favorites.v1'))[0]"),"story-map");
 await ev("click('.nbt-insert')");
 assert.equal(await ev("q('.nbt-dialog').open"),true);
 assert.match(await ev("q('.nbt-status').textContent"),/лимиты/);
 assert.equal(await ev("inserts.length"),1);
 await ev("window.accept=true;click('.nbt-insert')");
 assert.equal(await ev("q('.nbt-dialog').open"),false);
 assert.equal(await ev("inserts.length"),2);
 assert.deepEqual(await ev("inserts[1]"),T.create("story-map","ru"));
 await ev("api.open();val('select.nbt-control','design','change');click('[data-nbt-template=mobile]')");
 assert.equal(await ev("document.querySelectorAll('.nbt-choice').length"),6);
 await cmd("Emulation.setEmulatedMedia",{features:[{name:"prefers-color-scheme",value:"dark"}]});
 await cmd("Emulation.setDeviceMetricsOverride",{width:390,height:700,deviceScaleFactor:1,mobile:false});
 assert.ok(await ev("q('.nbt-dialog').getBoundingClientRect().right<=innerWidth"));
 assert.ok(await ev("q('.nbt-preview svg').getBoundingClientRect().height>0"));
 await ev("click('.nbt-save-selection');val('.nbt-naming input','Локальный процесс','input');q('.nbt-naming').requestSubmit()");
 assert.equal(await ev("own.length"),1);
 assert.equal(await ev("own[0].name"),"Локальный процесс");
 assert.equal(await ev("own[0].payload.connections.length"),5);
 assert.equal(await ev("document.querySelectorAll('.nbt-choice').length"),1);
 assert.equal(await ev("q('.nbt-detail h3').textContent"),"Локальный процесс");
 await ev("window.blob=null;URL.createObjectURL=x=>{window.blob=x;return 'blob:noteebox-test'};HTMLAnchorElement.prototype.click=function(){};click('.nbt-export')");
 assert.equal(await ev("blob.type"),"application/json;charset=utf-8");
 await ev("const file=NoteeBoxTemplates.encodeTemplate('Проверка',own[0].payload);const dt=new DataTransfer();dt.items.add(new File([file],'process.noteebox-template.json'));q('input[type=file]').files=dt.files;q('input[type=file]').dispatchEvent(new Event('change'))");
 await until(()=>ev("window.own.length===2"));
 assert.equal(await ev("own[1].payload.cards.length"),T.create("process").cards.length);
 assert.equal(await ev("q('.nbt-detail h3').textContent"),"Проверка");
 assert.notEqual(await ev("own[0].id"),await ev("own[1].id"));
 await ev("click('.nbt-insert')");
 assert.equal(await ev("inserts.at(-1).title"),"Проверка");
 assert.equal(await ev("inserts.at(-1).connections.length"),5);
 await ev("api.open();val('select.nbt-control','custom','change');window.confirm=()=>true;click('.nbt-remove')");
 assert.equal(await ev("own.length"),1);
 console.log("OK Chrome: selection saved as JSON, imported, previewed, recreated as editable objects, and removed");
 await cmd("Browser.close");
 console.log("OK Chrome: RU/EN search, categories, favorite, accurate preview, rejected and accepted insert, mobile dark layout");
}finally{
 ws?.close();if(child){if(child.exitCode===null)child.kill();await exit;}
 serve.closeAllConnections();serve.close();
 const target=relative(temp,dir);
 if(!target||target.startsWith("..")||target.includes("/")||target.includes("\\"))throw Error("Invalid temp test directory");
 await rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:200});
}
