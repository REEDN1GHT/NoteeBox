// Local symbols exercised through Chrome on isolated loopback and disk downloads.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {mkdtemp, mkdir, readFile, writeFile, rm} from "node:fs/promises";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";

const web = new URL("../src/NoteeBox.Desktop/DashboardWeb/", import.meta.url);
const chrome = process.env.CHROME_PATH || (process.platform === "win32"
  ? join(process.env.ProgramFiles, "Google/Chrome/Application/chrome.exe") : "google-chrome");
const dir = await mkdtemp(join(tmpdir(),"NoteeBox-symbols-test-"));
const downloads = join(dir,"downloads");
await mkdir(downloads);
const server = createServer(async (req,res)=>{
  res.setHeader("Content-Security-Policy","default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  if (req.url==="/") {
    res.setHeader("Content-Type","text/html; charset=utf-8");
    res.end('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/board-symbols.css"><script defer src="/board-symbols.js"></script><body></body>');
    return;
  }
  if (!["/board-symbols.css","/board-symbols.js"].includes(req.url)) {res.writeHead(404).end();return;}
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
  await until(()=>run("!!window.NoteeBoxSymbols"),"symbol module");
  await run("window.commits=[];window.confirm=()=>true;window.library=NoteeBoxSymbols.mount(document.body,{lang:'ru',insert:item=>{commits.push(item);return true;}});library.open();true");
  assert.equal(await run("document.querySelectorAll('.nb-symbol-card').length"),70);
  const category=(value)=>run("(()=>{const e=document.querySelector('.nb-symbol-filters select');e.value="+JSON.stringify(value)+";e.dispatchEvent(new Event('change',{bubbles:true}));return true;})()");
  const search=(value)=>run("(()=>{const e=document.querySelector('.nb-symbol-filters input');e.value="+JSON.stringify(value)+";e.dispatchEvent(new Event('input',{bubbles:true}));return true;})()");
  const visible=()=>run("[...document.querySelectorAll('.nb-symbol-card')].map(e=>e.dataset.symbolId)");
  await search("AWS S3");assert.deepEqual(await visible(),["icon-bucket"]);
  await run("document.querySelector('.nb-symbol-fav').click();true");
  await search("");await category("favorite");assert.deepEqual(await visible(),["icon-bucket"]);
  await run("document.querySelector('.nb-symbol-pick').click();true");
  await until(()=>run("!document.querySelector('.nb-symbol-dialog').open"),"inserted SVG icon");
  assert.equal(await run("commits[0].kind"),"icon");
  assert.equal(await run("commits[0].label"),"Объектное хранилище");
  const vector=await run("NoteeBoxSymbols.render('icon-bucket',{paint:'#212121',opacity:.45}).outerHTML");
  assert.match(vector,/<path d=/);assert.match(vector,/opacity="0.45"/);assert.match(vector,/stroke="#212121"/);
  assert.equal(await run("NoteeBoxSymbols.render('javascript:alert(1)')"),null);
  await run("library.open();true");await category("recent");assert.deepEqual(await visible(),["icon-bucket"]);
  await category("emoji");await search("идея");assert.deepEqual(await visible(),["emoji-idea"]);
  await run("document.querySelector('.nb-symbol-pick').click();true");
  assert.deepEqual(await run("commits[1]"),{id:"emoji-idea",label:"Идея",kind:"emoji",text:"💡"});
  await run("library.open();true");await category("sticker");assert.equal((await visible()).length,6);
  assert.match(await run("NoteeBoxSymbols.render('sticker-heart').outerHTML"),/#ec8c9c/);
  const mine=join(dir,"Mine.svg"),active=join(dir,"Active.svg"),external=join(dir,"External.svg");
  await writeFile(mine,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g transform="translate(2 2)"><path d="M1 1L12 12Z" stroke="#010203"/></g></svg>');
  await writeFile(active,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="10" cy="10" r="3" onload="alert(1)"/></svg>');
  await writeFile(external,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><use href="https://example.invalid/icon.svg#x"/></svg>');
  async function file(chosen) {
    const tree=(await command("DOM.getDocument")).result.root.nodeId;
    const nodeId=(await command("DOM.querySelector",{nodeId:tree,selector:".nb-symbol-footer input"})).result.nodeId;
    assert.ok(!(await command("DOM.setFileInputFiles",{nodeId,files:[chosen]})).error);
  }
  await file(mine);
  const custom=await until(async()=>{let ids=await visible();return ids.length===1&&ids[0].startsWith("custom-")&&ids[0];},"custom SVG");
  assert.match(await run("NoteeBoxSymbols.render("+JSON.stringify(custom)+").outerHTML"),/stroke="#010203"/);
  for(const unsafe of [active,external]) {
    const seen=await run("document.querySelector('.nb-symbol-status').textContent");
    await run("document.querySelector('.nb-symbol-status').textContent='';true");
    await file(unsafe);
    await until(()=>run("document.querySelector('.nb-symbol-status').textContent.includes('Неподдерживаемый')"),"unsafe SVG rejected");
    assert.deepEqual(await visible(),[custom]);
  }
  await run("document.querySelector('.nb-symbol-pick').click();true");
  const placed=await run("commits.at(-1)");
  assert.match(placed.svg,/<path/);assert.doesNotMatch(placed.svg,/onload|https:\/\/example/);
  await run("library.open();true");
  await category("custom");
  await run("document.querySelector('.nb-symbol-footer button:nth-child(2)').click();true");
  const archivePath=join(downloads,"NoteeBox-symbols.json");
  const archive=await until(async()=>JSON.parse(await readFile(archivePath,"utf8")),"library download");
  assert.deepEqual([archive.format,archive.version,archive.items[0].title],["NoteeBox.SymbolLibrary",1,"Mine"]);
  await run("document.querySelector('.nb-symbol-remove').click();true");
  assert.deepEqual(await visible(),[]);
  await file(archivePath);
  await until(async()=>{const ids=await visible();return ids.length===1&&ids[0].startsWith("custom-");},"library round trip");
  for(const width of [1440,390,320]) {
    await command("Emulation.setDeviceMetricsOverride",{width,height:820,deviceScaleFactor:1,mobile:false});
    const layout=await run("(()=>{const d=document.querySelector('.nb-symbol-dialog'),r=d.getBoundingClientRect();return {x:r.x,w:r.width,scroll:d.scrollWidth};})()");
    assert.ok(layout.x>=0&&layout.x+layout.w<=width);
    assert.ok(layout.scroll<=layout.w,JSON.stringify(layout));
  }
  console.log("OK Chrome: 70 local assets, bilingual/vendor search, favorites/recent, vector render and emoji insertion, SVG whitelist, JSON library round trip and responsive modal");
} finally {
  socket?.close();if(child && child.exitCode===null){child.kill();await exited;}
  server.close();await rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:100});
}
