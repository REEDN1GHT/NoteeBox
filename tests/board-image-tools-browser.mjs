// Launch Chrome in a scratch profile; only local synthetic raster files are used.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";

const root=new URL("../src/NoteeBox.Desktop/DashboardWeb/",import.meta.url);
const chrome=process.env.CHROME_PATH||(process.platform==="win32"?join(process.env.ProgramFiles,"Google/Chrome/Application/chrome.exe"):"google-chrome");
const dir=await mkdtemp(join(tmpdir(),"noteebox-images-"));
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,"http://127.0.0.1").pathname;
  res.setHeader("Content-Security-Policy","default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  if(path==="/"){res.setHeader("content-type","text/html; charset=utf-8");res.end('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/board-image-tools.css"><button id="open">Show images</button><main id="host"></main><script src="/board-image-tools.js"></script></html>');return;}
  if(!["/style.css","/board-image-tools.js","/board-image-tools.css"].includes(path)){res.statusCode=404;res.end();return;}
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
  await until(()=>run("!!window.NoteeBoxImageTools"),"module ready");
  await run("window.q=s=>document.querySelector(s); window.tools=NoteeBoxImageTools; window.data={items:[]};window.writes=0;window.reject=false;window.decodeCount=0;"
    +" window.origDecode=createImageBitmap;window.createImageBitmap=(...args)=>{decodeCount++;return origDecode(...args);};"
    +" window.file=async (type,w,h,noise=false)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');"
    +" if(noise){const a=ctx.createImageData(w,h);let x=180;for(let i=0;i<a.data.length;i+=4){x=(x*1664525+1013904223)|0;a.data[i]=x>>>24;x=(x*1664525+1013904223)|0;a.data[i+1]=x>>>24;x=(x*1664525+1013904223)|0;a.data[i+2]=x>>>24;a.data[i+3]=255;}ctx.putImageData(a,0,0);}else{ctx.fillStyle='#175';ctx.fillRect(0,0,w/2,h);}"
    +" const b=await new Promise(r=>c.toBlob(r,type));return new File([b],noise?'noise.png':type.slice(6)+'.raster',{type:b.type});};"
    +" window.sendFiles=(selector,list)=>{const el=q(selector),transfer=new DataTransfer();list.forEach(item=>transfer.items.add(item));el.files=transfer.files;el.dispatchEvent(new Event('change',{bubbles:true}));};"
    +" window.ui=tools.mount(q('#host'),{getData:()=>data,commit(next){if(reject)return false;data=next;writes++;return true;},lang:'ru'});q('#open').onclick=ui.open;q('#open').focus();q('#open').click();");

  assert.deepEqual(await run("(async()=>{const out=[];for(const mime of ['image/png','image/jpeg','image/webp']){const f=await file(mime,30,40);out.push(tools.inspect(await f.arrayBuffer()));}return out;})()"),
    ["image/png","image/jpeg","image/webp"].map(mime=>({width:30,height:40,mime})));

  const before=await run("decodeCount");
  assert.deepEqual(await run("(async()=>{const out=[],tryFile=async f=>{try{await tools.encodeFile(f);out.push('accepted');}catch(e){out.push(e.code);}};"
    +"const good=new Uint8Array(await (await file('image/png',40,20)).arrayBuffer());"
    +"const huge=good.slice();new DataView(huge.buffer).setUint32(16,8200);await tryFile(new File([huge],'oversized.png'));"
    +"const apng=Uint8Array.of(0,0,0,8,97,99,84,76,0,0,0,2,0,0,0,0,0,0,0,0);await tryFile(new File([good.slice(0,33),apng,good.slice(33)],'animated.png'));"
    +"const jpeg=Uint8Array.of(255,216,255,192,0,11,8,40,0,0,30,1,1,17,0,255,218,0,6,0,0,0,0);await tryFile(new File([jpeg],'oversized.jpg'));"
    +"const webp=Uint8Array.of(82,73,70,70,22,0,0,0,87,69,66,80,86,80,56,88,10,0,0,0,2,0,0,0,0,0,0,0,0,0);await tryFile(new File([webp],'animated.webp'));"
    +"await tryFile(new File(['<svg xmlns=\"http://www.w3.org/2000/svg\"/>'],'fake.png',{type:'image/png'}));return out;})()"),
    ["dimensions","animation","dimensions","animation","type"]);
  assert.equal(await run("decodeCount"),before,"untrusted oversized and animated containers never reach any decoder");

  assert.deepEqual(await run("(async()=>{const img=await tools.encodeFile(await file('image/png',2320,60));return [img.width,img.height,atob(img.data).length<=300000];})()"),[1600,41,true]);
  const compressed=await run("(async()=>{const img=await tools.encodeFile(await file('image/png',900,740,true),12000);return [atob(img.data).length,img.width,img.height,img.mime];})()");
  assert.ok(compressed[0]<=12000&&compressed[1]<900&&compressed[2]<740&&/^image\//.test(compressed[3]),"high-entropy upload is rescaled under cap");
  await run("(async()=>sendFiles('.bi-controls input',[await file('image/png',30,20),new File(['GIF89a'],'wrong.gif')]))()");
  await until(()=>run("data.items.length===1 && !q('.bi-fieldset').disabled"),"accepted and rejected files in the same selection");
  assert.match(await run("q('.bi-status').textContent"),/wrong\.gif/);
  assert.equal(await run("q('.bi-thumb img').src.startsWith('data:image/webp;base64,')&&!data.items[0].data.includes('data:')"),true);
  assert.equal(await run("q('.bi-card button').textContent"),"Редактировать","gallery works without canvas integration");
  const id=await run("data.items[0].id");
  await run("q('[data-edit-image]').click();const name=q('.bi-edit input:not([type=file])'),alt=q('.bi-edit textarea');name.value='Edited <svg>';alt.value='A <script> tag';[name,alt].forEach(e=>e.dispatchEvent(new Event('input',{bubbles:true})));q('.bi-edit').requestSubmit()");
  await until(()=>run("data.items[0].alt==='A <script> tag'&&!q('.bi-fieldset').disabled"),"name and alt saved");
  assert.equal(await run("q('.bi-name').textContent"),"Edited <svg>");
  assert.equal(await run("!!q('.bi-name svg,.bi-alt script')"),false);
  await run("q('[data-edit-image]').click();(async()=>sendFiles('.bi-edit input[type=file]',[await file('image/jpeg',144,68)]))()");
  await until(()=>run("data.items[0].width===144 && !q('.bi-fieldset').disabled"),"replacement applied");
  assert.equal(await run("data.items[0].id"),id);
  assert.equal(await run("data.items[0].alt"),"A <script> tag");
  await run("reject=true;q('.bi-remove').click()");
  await until(()=>run("q('.bi-status').classList.contains('bi-error')"),"server denies delete in use");
  assert.equal(await run("data.items.length"),1);
  await command("Emulation.setDeviceMetricsOverride",{width:320,height:640,deviceScaleFactor:1,mobile:false});
  assert.equal(await run("q('.bi-dialog').scrollWidth<=q('.bi-dialog').clientWidth"),true);
  await run("reject=false;q('.bi-remove').click()");
  await until(()=>run("data.items.length===0"),"remove unreferenced image");
  await run("ui.close()");
  assert.equal(await run("q('.bi-dialog').open"),false);
  console.log("OK Chrome: raster signatures, pre-decode limits, byte cap, CSP local uploads, naming/alt, replacement, denial and narrow layout");
} finally{
  socket?.close();proc.kill();
  await Promise.race([exit,new Promise(r=>setTimeout(r,4_000))]);
  server.close();
  await rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:120});
}
