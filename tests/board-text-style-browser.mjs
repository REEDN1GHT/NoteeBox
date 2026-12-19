// Real browser regression for object formatting under NoteeBox CSP.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";

const root=new URL("../src/NoteeBox.Desktop/DashboardWeb/",import.meta.url);
const chrome=process.env.CHROME_PATH||(process.platform==="win32"?join(process.env.ProgramFiles,"Google/Chrome/Application/chrome.exe"):"google-chrome");
const dir=await mkdtemp(join(tmpdir(),"noteebox-text-style-"));
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,"http://127.0.0.1").pathname;
  res.setHeader("Content-Security-Policy","default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  if(path==="/"){res.setHeader("content-type","text/html; charset=utf-8");res.end('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/board.css"><link rel="stylesheet" href="/board-text-style.css"><button id="open">Show</button><main id="host"><textarea class="board-note-text">Some text</textarea></main><script src="/board-text-style.js"></script></html>');return;}
  if(!["/style.css","/board.css","/board-text-style.js","/board-text-style.css"].includes(path)){res.statusCode=404;res.end();return;}
  res.setHeader("content-type",path.endsWith(".js")?"text/javascript":"text/css");
  res.end(await readFile(new URL(path.slice(1),root)));
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const url="http://127.0.0.1:"+server.address().port+"/";
const proc=spawn(chrome,["--headless=new","--disable-gpu","--disable-extensions","--disable-background-networking","--remote-debugging-port=0","--no-first-run","--user-data-dir="+dir,url],{stdio:"ignore",windowsHide:true});
const exit=Promise.race([once(proc,"exit"),once(proc,"error")]).catch(()=>{});
let socket;
try{
  const until=async(fn,label)=>{
    for(let i=0;i<120;i++){try{const result=await fn();if(result)return result;}catch{}await new Promise(r=>setTimeout(r,85));}
    throw Error("Timeout: "+label);
  };
  const port=await until(async()=>Number((await readFile(join(dir,"DevToolsActivePort"),"utf8")).split(/\r?\n/)[0]),"Chrome");
  const target=await until(async()=>(await (await fetch("http://127.0.0.1:"+port+"/json/list")).json()).find(p=>p.url===url),"tab");
  socket=new WebSocket(target.webSocketDebuggerUrl);await once(socket,"open");
  const pending=new Map();let sequence=0;
  socket.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}});
  const command=(method,params={})=>new Promise(resolve=>{const id=++sequence;pending.set(id,resolve);socket.send(JSON.stringify({id,method,params}));});
  const run=async expression=>{
    const r=await command("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if(r.error||r.result?.exceptionDetails)throw Error(JSON.stringify(r));return r.result.result.value;
  };
  await until(()=>run("!!window.NoteeBoxTextStyle"),"module ready");
  await run("window.q=s=>document.querySelector(s);window.card={id:'a',shape:'sticky',color:'yellow',text:'<svg onload=alert(1)>literal',format:null};"
    +" window.writes=0;window.reject=false;window.bt=NoteeBoxTextStyle;"
    +" window.fill=(s,v,event='input')=>{const input=q(s);input.value=v;input.dispatchEvent(new Event(event,{bubbles:true}));};"
    +" window.inspect=s=>{const style=getComputedStyle(q(s)); return {font:style.fontFamily,size:style.fontSize,color:style.color,background:style.backgroundColor,weight:style.fontWeight,decoration:style.textDecorationLine,align:style.textAlign,line:style.lineHeight,spacing:style.letterSpacing};};"
    +" window.ui=bt.mount(q('#host'),{lang:'ru',commit(id,format){if(reject)return false;if(id!=='a')throw Error('wrong id');card.format=format;bt.paint(q('.board-note-text'),format);writes++;return true;}});"
    +" q('#open').onclick=()=>ui.open(card);q('#open').focus();q('#open').click();");
  assert.equal(await run("q('.bt-preview').value"),"<svg onload=alert(1)>literal");
  assert.equal(await run("!!q('.bt-dialog svg')"),false,"preview is plain text");
  await run("fill('[name=font]','mono','change');fill('[name=size]','32');fill('[name=textColor]','#aabbcc');fill('[name=background]','#202125');"
    +"fill('[name=align]','right','change');fill('[name=lineHeight]','1.75');fill('[name=letterSpacing]','3.5');"
    +"for(const b of document.querySelectorAll('.bt-flag'))b.click()");
  const preview=await run("inspect('.bt-preview')");
  assert.deepEqual({...preview,font:preview.font.split(',')[0]},
    {font:"Consolas",size:"32px",color:"rgb(170, 187, 204)",background:"rgb(32, 33, 37)",weight:"700",decoration:"underline line-through",align:"right",line:"56px",spacing:"3.5px"});
  assert.equal(await run("writes"),0,"preview changes are not persisted");
  await run("fill('[name=textColor]','url(...)');q('.bt-form').requestSubmit()");
  assert.equal(await run("writes"),0,"invalid raw color cannot be applied");
  await run("fill('[name=textColor]','#aabbcc');reject=true;q('.bt-form').requestSubmit()");
  await until(()=>run("q('.bt-status').textContent.length>0"),"commit failure shown");
  assert.equal(await run("q('.bt-dialog').open"),true);
  await run("reject=false;q('.bt-form').requestSubmit()");
  await until(()=>run("writes===1&&!q('.bt-dialog').open"),"apply and close");
  assert.deepEqual(await run("inspect('.board-note-text')"),preview);
  assert.equal(await run("q('.board-note-text').value"),"Some text","paint does not touch the text value");
  assert.deepEqual(await run("card.format"),{font:"mono",size:32,textColor:"#aabbcc",background:"#202125",bold:true,italic:true,underline:true,strike:true,align:"right",lineHeight:1.75,letterSpacing:3.5});
  await until(()=>run("document.activeElement===q('#open')"),"focus restored");
  await run("q('#open').click();fill('[name=size]','22');([...document.querySelectorAll('.bt-actions button')][1]).click()");
  assert.equal(await run("card.format.size"),32,"cancel does not change board format");

  await command("Emulation.setEmulatedMedia",{features:[{name:"prefers-color-scheme",value:"dark"}]});
  await command("Emulation.setDeviceMetricsOverride",{width:320,height:640,deviceScaleFactor:1,mobile:false});
  await run("q('#open').click();q('.bt-reset').click()");
  assert.equal(await run("q('.bt-dialog').scrollWidth<=q('.bt-dialog').clientWidth"),true);
  assert.equal(await run("q('.bt-preview').style.fontFamily"),"");
  await run("q('.bt-form').requestSubmit()");
  await until(()=>run("writes===2&&!q('.bt-dialog').open"),"persisted reset");
  assert.equal(await run("card.format"),null);
  assert.equal(await run("q('.board-note-text').style.cssText"),"");
  assert.equal(await run("bt.normalize({font:'url(https://example.test)',bold:'true',textColor:'expression(a)',size:-11,lineHeight:Infinity,letterSpacing:99,align:'bogus'})"),null);
  console.log("OK Chrome: formatting preview, validated values, rejection/cancel/reset, canvas painting, CSP and narrow dark layout");
} finally{
  socket?.close();proc.kill();
  await Promise.race([exit,new Promise(r=>setTimeout(r,4_000))]);
  server.close();
  await rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:120});
}
