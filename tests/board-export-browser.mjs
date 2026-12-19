// Production exporter exercised through Chrome on isolated loopback and disk downloads.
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
const dir = await mkdtemp(join(tmpdir(),"NoteeBox-export-test-"));
const downloads = join(dir,"downloads");
await mkdir(downloads);
const server = createServer(async (req,res)=>{
  res.setHeader("Content-Security-Policy","default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  if (req.url==="/") {
    res.setHeader("Content-Type","text/html; charset=utf-8");
    res.end('<!doctype html><meta charset="utf-8"><script defer src="/board-geometry.js"></script><script defer src="/board-export.js"></script><body></body>');
    return;
  }
  if (!["/board-geometry.js","/board-export.js"].includes(req.url)) {res.writeHead(404).end();return;}
  res.setHeader("Content-Type","text/javascript");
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
  await until(()=>run("!!window.NoteeBoxExport"),"export module");
  const data = {
    name:"Export QA",token:"not-for-export",
    frames:[{id:"f",title:"Frame",x:-25,y:-10,width:420,height:160}],
    cards:[
      {id:"a",shape:"star",text:"A & B\n<script>no()</script>",x:0,y:0,width:150,height:115,rotation:23,color:"#0a3162"},
      {id:"b",shape:"text",text:"B - clipboard test",x:215,y:25,width:160,height:80,color:"paper"},
      {id:"c",shape:"sticky",text:"C - outside",x:730,y:25,color:"yellow"},
    ],
    strokes:[{points:[{x:0,y:0},{x:30,y:20},{x:40,y:30}],width:5,marker:true,color:"#8844aa"}],
    connections:[{from:"a",to:"b",directed:true,elbow:true,label:"edge < & >"},{from:"b",to:"c",directed:true,label:"other edge"}],
  };
  await run("window.data="+JSON.stringify(data));
  const result=await run("NoteeBoxExport.exportBoard(data,{format:'svg',scope:'selection',selectedIds:new Set(['a','b']),transparent:true})");
  const xml=await until(()=>readFile(join(downloads,result.filename),"utf8"),"SVG download");
  const inspected=await run("(()=>{const root=new DOMParser().parseFromString("+JSON.stringify(xml)+",'image/svg+xml');"+
    "return {valid:!root.querySelector('parsererror'),scripts:root.querySelectorAll('script,foreignObject,image,style').length,"+
    "tags:root.documentElement.textContent, marker:root.querySelector('[marker-end]')?.getAttribute('marker-end'),"+
    "transform:root.querySelector('[transform]')?.getAttribute('transform'), external:!!root.querySelector('[href]')};})()");
  assert.equal(inspected.valid,true);
  assert.equal(inspected.scripts,0);
  assert.match(inspected.tags,/<script>no\(\)<\/script>/);
  assert.match(inspected.tags,/edge < & >/);
  assert.doesNotMatch(inspected.tags,/C - outside|other edge|not-for-export/);
  assert.match(inspected.marker,/#export-arrow/);
  assert.match(inspected.transform,/rotate\(23 /);
  assert.equal(inspected.external,false);
  assert.equal(await run("NoteeBoxExport.exportBoard(data,{scope:'selection'}).catch(error=>error.code)"),"EMPTY_SELECTION");
  assert.equal(await run("NoteeBoxExport.exportBoard(data,{scope:'frame',frameId:'missing'}).catch(error=>error.code)"),"INVALID_FRAME");

  const frame=await run("NoteeBoxExport.exportBoard(data,{format:'svg',scope:'frame',frameId:'f'})");
  assert.deepEqual([frame.width,frame.height],[420,160]);
  const frameXml=await until(()=>readFile(join(downloads,frame.filename),"utf8"),"frame download");
  assert.match(frameXml,/viewBox="-25 -10 420 160"/);
  assert.doesNotMatch(frameXml,/C - outside|other edge/);

  const image=await run("NoteeBoxExport.exportBoard(data,{format:'png',scope:'selection',selectedIds:['a','b'],transparent:true,pixelRatio:2})");
  const png=await until(()=>readFile(join(downloads,image.filename)),"PNG download");
  assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[result.width*2,result.height*2]);
  const sample=await run("(async()=>{const image=new Image();image.src='data:image/png;base64,"+png.toString("base64")+"';await image.decode();"+
    "const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const ctx=c.getContext('2d');ctx.drawImage(image,0,0);"+
    "const a=ctx.getImageData(0,0,c.width,c.height).data;return [a[3],a.some((pixel,i)=>i%4===3 && pixel>200)];})()");
  assert.deepEqual(sample,[0,true], "transparent edge and painted content");
  const wide=await run("NoteeBoxExport.exportBoard({name:'Wide',cards:[{id:'a',x:-100000,y:0,text:'start'},{id:'b',x:100000,y:0,text:'end'}]},{format:'png',pixelRatio:4})");
  assert.ok(wide.width<=8192 && wide.width*wide.height<=16_777_216);
  await until(()=>readFile(join(downloads,wide.filename)),"bounded PNG download");
  console.log("OK Chrome: SVG/PNG downloads under production CSP, safe XML, rotated shapes/links, exact frame crop, transparent oversampling and bounded raster");
} finally {
  socket?.close();if(child && child.exitCode===null){child.kill();await exited;}
  server.close();await rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:100});
}
