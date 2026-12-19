// Local code tools exercised through Chrome on isolated loopback and disk downloads.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {mkdtemp, mkdir, readFile, rm} from "node:fs/promises";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";

const web = new URL("../src/NoteeBox.Desktop/DashboardWeb/", import.meta.url);
const chrome = process.env.CHROME_PATH || (process.platform === "win32"
  ? join(process.env.ProgramFiles, "Google/Chrome/Application/chrome.exe") : "google-chrome");
const dir = await mkdtemp(join(tmpdir(),"NoteeBox-code-test-"));
const downloads = join(dir,"downloads");
await mkdir(downloads);
const server = createServer(async (req,res)=>{
  res.setHeader("Content-Security-Policy","default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  if (req.url==="/") {
    res.setHeader("Content-Type","text/html; charset=utf-8");
    res.end('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/board-code-tools.css"><script defer src="/board-code-tools.js"></script><body></body>');
    return;
  }
  if (!["/board-code-tools.css","/board-code-tools.js"].includes(req.url)) {res.writeHead(404).end();return;}
  res.setHeader("Content-Type",req.url.endsWith(".css")?"text/css":"text/javascript");
  res.end(await readFile(new URL(req.url.slice(1),web)));
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));

let child,exited,socket;
const sleep = n=>new Promise(resolve=>setTimeout(resolve,n));
async function until(fn,label) {
  for (let i=0;i<120;i++) {
    try {const value=await fn();if(value)return value;} catch {}
    await sleep(100);
  }
  throw Error("Timeout: "+label);
}
try {
  const page="http://127.0.0.1:"+server.address().port+"/";
  child=spawn(chrome,["--headless=new","--disable-gpu","--disable-extensions","--disable-background-networking","--no-first-run",
    "--user-data-dir="+join(dir,"profile"),"--remote-debugging-port=0",page],{stdio:"ignore",windowsHide:true});
  exited=once(child,"exit").catch(()=>{});
  const port=await until(async()=>(await readFile(join(dir,"profile","DevToolsActivePort"),"utf8")).split(/\r?\n/)[0],"Chrome");
  const target=await until(async()=>(await (await fetch("http://127.0.0.1:"+port+"/json/list")).json()).find(p=>p.url===page),"board tab");
  socket=new WebSocket(target.webSocketDebuggerUrl);await once(socket,"open");
  const pending=new Map();let seq=0;
  socket.onmessage=event=>{const message=JSON.parse(event.data),resolve=pending.get(message.id);if(resolve){pending.delete(message.id);resolve(message);}};
  const command=(method,params={})=>new Promise(resolve=>{const id=++seq;pending.set(id,resolve);socket.send(JSON.stringify({id,method,params}));});
  async function run(expression) {
    const response=await command("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if (response.error || response.result?.exceptionDetails) throw Error(response.result?.exceptionDetails?.exception?.description ?? JSON.stringify(response));
    return response.result.result.value;
  }

  assert.ok(!(await command("Browser.setDownloadBehavior",{behavior:"allow",downloadPath:downloads})).error);
  await until(()=>run("!!window.NoteeBoxCodeTools"),"code module");
  await run("window.data={items:[]}; window.writes=0; window.confirm=()=>true;"+
    "Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text;}}});"+
    "window.tools=NoteeBoxCodeTools.mount(document.body,{lang:'ru',getData:()=>data,commit:next=>{data=structuredClone(next);writes++;return true;}});"+
    "tools.open();true");
  const add=()=>run("document.querySelector('.nb-code-sidebar > button').click();true");
  const fields={name:".nb-code-fields input",language:".nb-code-fields select",source:".nb-code-source"};
  const fill=(field,value)=>run("(()=>{const e=document.querySelector("+JSON.stringify(fields[field])+");e.value="+JSON.stringify(value)+";e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true;})()");
  const save=()=>run("document.querySelector('.nb-code-primary').click();true");
  const preview=()=>run("document.querySelector('.nb-code-modes button:nth-child(2)').click();true");
  const first="const sample = '<img src=x onerror=alert(1)>';\n// Test & preview\nreturn 42;";
  await add();await fill("name","First example");await fill("language","javascript");await fill("source",first);await save();
  assert.equal(await run("data.items[0].code"),first);
  await preview();
  const view=await run("(()=>{const pre=document.querySelector('.nb-code-preview');return {s:pre.textContent,keywords:[...pre.querySelectorAll('.nb-code-token-keyword')].map(e=>e.textContent),comments:pre.querySelector('.nb-code-token-comment').textContent,i:pre.querySelectorAll('img,script').length,l:pre.querySelectorAll('.nb-code-line').length};})()");
  assert.deepEqual(view,{s:first,keywords:["const","return"],comments:"// Test & preview",i:0,l:3});
  await run("document.querySelector('.nb-code-actions button:nth-child(3)').click();document.querySelector('.nb-code-actions button:nth-child(4)').click();true");
  assert.equal(await run("copied"),first);
  const downloaded=await until(()=>readFile(join(downloads,"NoteeBox - First example.txt"),"utf8"),"source download");
  assert.equal(downloaded,first);

  const second="SELECT name FROM tasks;\n-- readonly\nSELECT true;";
  await add();await fill("name","SQL demo");await fill("language","sql");await fill("source",second);
  await run("(()=>{const e=new KeyboardEvent('keydown',{code:'KeyS',key:'s',ctrlKey:true,bubbles:true,cancelable:true});document.querySelector('.nb-code-source').dispatchEvent(e);return e.defaultPrevented;})()");
  assert.equal(await run("data.items.length"),2);
  await preview();
  assert.equal(await run("document.querySelector('.nb-code-token-keyword')?.textContent"),"SELECT");
  await run("tools.close();tools.open();true");
  assert.equal(await run("document.querySelector('.nb-code-fields input').value"),"First example");
  await run("document.querySelector('.nb-code-actions button:nth-child(2)').click();true");
  assert.deepEqual(await run("data.items.map(item=>item.title)"),["SQL demo"]);

  await run("window.confirm=()=>false;true");
  await fill("source","unsaved");
  assert.equal(await run("tools.close()"),false);
  assert.equal(await run("document.querySelector('.nb-code-dialog').open"),true);
  assert.equal(await run("tools.close({force:true})"),true);
  assert.equal(await run("data.items[0].code"),second);
  await run("window.confirm=()=>true; data.items=Array.from({length:15},(_,i)=>({id:String(i),title:String(i),language:'plain',code:'x'.repeat(10000)}));tools.open();true");
  await add();await fill("name","Too much");await fill("source","x");await save();
  assert.equal(await run("data.items.length"),15);
  assert.match(await run("document.querySelector('.nb-code-message').textContent"),/150 000/);
  assert.equal(await run("writes"),3);
  assert.equal(await run("NoteeBoxCodeTools.languages.length"),18);

  for (const width of [1440,390,320]) {
    await command("Emulation.setDeviceMetricsOverride",{width,height:820,deviceScaleFactor:1,mobile:false});
    const layout=await run("(()=>{const d=document.querySelector('.nb-code-dialog'),r=d.getBoundingClientRect();return {x:r.x,w:r.width,scroll:d.scrollWidth};})()");
    assert.ok(layout.x>=0&&layout.x+layout.w<=width);
    assert.ok(layout.scroll<=layout.w,JSON.stringify(layout));
  }
  console.log("OK Chrome: 18 supported languages, inert highlighted source and line numbers, code editing/limits, raw copy and local download, responsive layouts");
} finally {
  socket?.close();if(child && child.exitCode===null){child.kill();await exited;}
  server.close();await rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:100});
}
