// Standalone browser regression for both read/write views; no access to the user's profile.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";

const root=new URL("../src/NoteeBox.Desktop/DashboardWeb/",import.meta.url);
const chrome=process.env.CHROME_PATH||(process.platform==="win32"?join(process.env.ProgramFiles,"Google/Chrome/Application/chrome.exe"):"google-chrome");
const dir=await mkdtemp(join(tmpdir(),"noteebox-task-views-"));
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,"http://127.0.0.1").pathname;
  if(path==="/"){res.setHeader("content-type","text/html; charset=utf-8");res.end('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/board-task-views.css"><main id="host"></main><script src="/board-task-views.js"></script></html>');return;}
  if(!["/style.css","/board-task-views.js","/board-task-views.css"].includes(path)){res.statusCode=404;res.end();return;}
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
  await until(()=>run("!!window.NoteeBoxTaskViews"),"module ready");
  await run("window.q=s=>document.querySelector(s); window.fill=(s,v,event='input')=>{const el=q(s);el.value=v;el.dispatchEvent(new Event(event,{bubbles:true}));};");
  await run("window.db={columns:[{id:'todo',name:'Очередь',color:'blue'},{id:'doing',name:'В работе',color:'green',done:false}],cards:[]};"
    +" const create=(id,title,columnId,start,due,extra)=>({id,title,columnId,start,due,description:'',author:'',assignee:'',priority:'medium',createdAt:'2026-04-04',points:null,archived:false,tags:[],checklist:[],dependencies:[],lane:'',...extra});"
    +" db.cards=[create('a','Альфа','todo','2026-04-01','2026-04-15',{assignee:'Ирина',checklist:[{id:'x',text:'Тест',checked:true}]}),create('b','Бета','doing','2026-04-17','2026-04-24',{dependencies:['a']}),create('c','Черновик','todo',null,null,{archived:true})];"
    +" window.writes=0;window.original=db;window.opened=0;"
    +" window.mount=mode=>{window.pageMode=mode;window.ui=NoteeBoxTaskViews.mount(q('#host'),{getData:()=>db,lang:'ru',mode,openKanban:()=>opened++,commit(next){if(db===next)throw Error('must clone');db=next;writes++;return true;}});};mount('table');");
  assert.equal(await run("document.querySelectorAll('tr[data-task]').length"),2);
  assert.equal(await run("q('progress').value"),100);
  await run("fill('input[type=search]','ирина')");
  assert.equal(await run("document.querySelectorAll('tr[data-task]').length"),1);
  await run("fill('input[type=search]',''); q('[data-sort=title] button').click()");
  assert.equal(await run("q('tr[data-task]').dataset.task"),"b");
  await run("fill('tr[data-task=a] select','doing','change')");
  await until(()=>run("db.cards[0].columnId==='doing'"),"shared status committed");
  assert.equal(await run("original.cards[0].columnId"),"todo","source snapshot remains immutable");
  await run("q('tr[data-task=a] .tv-task-name').click();fill('[name=title]','Первая задача');fill('[name=start]','2026-04-30');q('.tv-form').requestSubmit()");
  await until(()=>run("q('.tv-error').textContent.length>0"),"invalid date blocked");
  assert.equal(await run("writes"),1);
  await run("fill('[name=start]','2026-04-02'); q('.tv-form').requestSubmit()");
  await until(()=>run("!q('.tv-dialog') && db.cards[0].title==='Первая задача'"),"shared edit committed");

  await run("q('.tv-fields summary').click();q('.tv-field-choice:nth-child(2) button').click()");
  assert.equal(await run("document.querySelectorAll('thead th')[1].dataset.sort"),"priority");
  await run("q('.tv-field-choice:first-child input').click()");
  assert.equal(await run("!!q('th[data-sort=priority]')"),false);
  await run("window.exported=null;URL.createObjectURL=blob=>{window.exported=blob;return 'blob:local-export-test';}; HTMLAnchorElement.prototype.click=()=>{}; [...document.querySelectorAll('.tv-toolbar button')].find(b=>b.textContent==='Экспорт CSV').click()");
  assert.match(await run("exported.text()"),/"Первая задача"/);
  await run("mount('timeline');fill('.tv-timeline-controls select','day','change');fill('.tv-timeline-controls input','2026-04-11','change')");
  assert.equal(await run("document.querySelectorAll('.tv-tick').length"),21);
  assert.equal(await run("document.querySelectorAll('.tv-bar').length"),2);
  assert.equal(await run("document.querySelectorAll('.tv-gantt-arrows path').length"),1);
  assert.equal(await run("q('[data-task=a] .tv-bar-fill').style.width"),"100%");
  const center=await run("(()=>{const box=q('[data-task=a] .tv-bar').getBoundingClientRect();return {x:Math.round(box.left+box.width/2),y:Math.round(box.top+box.height/2)};})()");
  await command("Input.dispatchMouseEvent",{type:"mousePressed",...center,button:"left",buttons:1,clickCount:1});
  await command("Input.dispatchMouseEvent",{type:"mouseMoved",x:center.x+70,y:center.y,button:"left",buttons:1});
  await command("Input.dispatchMouseEvent",{type:"mouseReleased",x:center.x+70,y:center.y,button:"left",buttons:0,clickCount:1});
  await until(()=>run("db.cards[0].start>'2026-04-02'&&db.cards[0].due>'2026-04-15'"),"timeline drag saved both dates");
  assert.equal(await run("Date.parse(db.cards[0].due)-Date.parse(db.cards[0].start)"),13*86_400_000);
  await run("fill('.tv-timeline-controls select','year','change')");
  assert.equal(await run("document.querySelectorAll('.tv-tick').length"),5);
  await run("mount('table')");
  assert.match(await run("q('tr[data-task=a]').textContent"),/Первая задача/);
  const onceUpdated=await run("db.cards[0].start");
  assert.match(await run("q('tr[data-task=a]').textContent"),new RegExp(onceUpdated));
  await command("Emulation.setDeviceMetricsOverride",{width:320,height:640,deviceScaleFactor:1,mobile:false});
  assert.equal(await run("document.documentElement.scrollWidth <= document.documentElement.clientWidth"),true);
  await run("mount('timeline')");
  assert.equal(await run("document.documentElement.scrollWidth <= document.documentElement.clientWidth"),true);
  await run("db={columns:[],cards:[]};ui.refresh();q('.tv-empty button').click()");
  assert.equal(await run("opened"),1);
  console.log("OK Chrome: task table filter/sort/status, shared edit, date validation, Timeline scale/drag/dependencies/progress, responsive empty state");
} finally{
  socket?.close();proc.kill();
  await Promise.race([exit,new Promise(r=>setTimeout(r,4_000))]);
  server.close();
  await rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:120});
}
