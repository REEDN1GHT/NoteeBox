// Real offline Chrome acceptance for grid controls and per-board camera bookmarks.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {createServer} from "node:http";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";

const root=new URL("../src/NoteeBox.Desktop/DashboardWeb/",import.meta.url);
const chrome=process.env.CHROME_PATH||(process.platform==="win32"?join(process.env.ProgramFiles,"Google/Chrome/Application/chrome.exe"):"google-chrome");
const dir=await mkdtemp(join(tmpdir(),"noteebox-camera-tools-"));
const runner=String.raw`
(async()=>{
const A=window.NoteeBoxCameraTools;
const ok=(v,m)=>{if(!v)throw Error(m)};
const equal=(a,b,m)=>ok(JSON.stringify(a)===JSON.stringify(b),m+": "+JSON.stringify(a));
const q=s=>document.querySelector(s), wait=()=>new Promise(r=>setTimeout(r,20));
const html=(node)=>node.getBoundingClientRect();
let storedGrid=null,writes=0,bookmarks=[],capture={cx:125.625,cy:-34.75,zoom:1.75},arrived=null;
const panel=A.mount(document.querySelector("main"),{lang:"ru",getGrid:()=>storedGrid,setGrid:grid=>{storedGrid=grid;writes++;return true;},
  getBookmarks:()=>bookmarks,setBookmarks:next=>{bookmarks=next;return true;},getCamera:()=>capture,go:p=>{arrived=p;return true;}});
const current=q(".nb-camera-dialog");
const form=sel=>q(sel).dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));
function change(node,value){
  if(node.type==="checkbox")node.checked=value;else node.value=value;
  node.dispatchEvent(new Event("input",{bubbles:true}));
}
panel.open("grid");
ok(current.open&&q(".nb-camera-grid").getAttribute("role")==="tabpanel","grid modal opens");
const selectors=".nb-camera-fields input";
const [step,color,opacity,custom,background]=current.querySelectorAll(selectors);
change(q(".nb-camera-fields select"),"lines");
change(step,"36");change(color,"#2266cc");change(opacity,"48");change(custom,true);change(background,"#112233");
const preview=q(".nb-camera-preview");
ok(preview.dataset.mode==="lines"&&preview.style.getPropertyValue("--nb-preview-bg")==="#112233","preview updates before saving");
equal(writes,0,"preview does not modify board");
form(".nb-camera-grid");await wait();
equal(storedGrid,{mode:"lines",step:36,color:"#2266cc",opacity:48,background:"#112233"},"grid controls persist");
change(step,"5");form(".nb-camera-grid");await wait();equal(writes,1,"reject out-of-range values");
change(step,"36");change(q(".nb-camera-fields select"),"none");
ok(step.disabled&&color.disabled&&opacity.disabled,"grid controls disabled while grid inactive");
form(".nb-camera-grid");await wait();equal(storedGrid.mode,"none","disabled grid saved");
q(".nb-camera-actions button:last-child").click();await wait();equal(storedGrid,null,"theme defaults restore null");
const tab=q(".nb-camera-tabs [aria-selected=true]");tab.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true,cancelable:true}));
ok(!q(".nb-camera-bookmarks").hidden&&q(".nb-camera-grid").hidden,"tabs are keyboard navigable");
const name=q(".nb-camera-new input");name.value="Угол 1";form(".nb-camera-new");await wait();
ok(bookmarks.length===1&&bookmarks[0].name==="Угол 1","save new camera bookmark");
equal({cx:bookmarks[0].cx,cy:bookmarks[0].cy,zoom:bookmarks[0].zoom},capture,"capture fractional camera");
q(".nb-camera-row-actions button:nth-child(2)").click();
const rename=q(".nb-camera-rename input");rename.value="План";form(".nb-camera-rename");await wait();
equal(bookmarks[0].name,"План","rename existing bookmark");
const frozen={...capture};capture={cx:0,cy:0,zoom:.1};
q(".nb-camera-row-actions button:first-child").click();await wait();
equal(arrived,frozen,"jump to bookmark's saved camera, not current location");
ok(!current.open,"successful jump closes modal");
panel.open("camera");
window.confirm=()=>true;q(".nb-camera-row-actions button:last-child").click();await wait();
equal(bookmarks,[],"delete bookmark");
bookmarks=Array.from({length:16},(_,i)=>({id:"limit-"+i,name:"Заметка "+i,cx:i,cy:-i,zoom:1}));
panel.refresh();ok(q(".nb-camera-new button").disabled,"limit enforced in UI");
name.value="Extra";form(".nb-camera-new");await wait();equal(bookmarks.length,16,"limit enforced when handler invoked directly");
ok(A.normalizeBookmark({id:"<outside>",name:"test",cx:0,cy:0,zoom:1})===null,"bad ids rejected");
ok(A.normalizeGrid({mode:"dots",step:12,color:"url(https://example.org/)",opacity:5,background:null})===null,"unsafe colors rejected");
ok(html(current).right<=innerWidth+.01&&current.scrollWidth<=current.clientWidth+1,"modal fits available width");
document.getElementById("result").textContent="CAMERA_TEST_OK";
})().catch(err=>{document.getElementById("result").textContent="CAMERA_TEST_FAIL "+err.stack;});
`;
const server=createServer(async (req,res)=>{
  const path=new URL(req.url,"http://127.0.0.1").pathname;
  if(path==="/test.js"){res.setHeader("content-type","text/javascript;charset=utf-8");return res.end(runner);}
  if(path==="/board-camera-tools.css"||path==="/board-camera-tools.js"){
    res.setHeader("content-type",path.endsWith("css")?"text/css":"text/javascript");
    return res.end(await readFile(new URL(path.slice(1),root)));
  }
  res.setHeader("content-type","text/html;charset=utf-8");
  res.end("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width, initial-scale=1'><link rel=stylesheet href=/board-camera-tools.css><main></main><output id=result></output><script src=/board-camera-tools.js></script><script src=/test.js></script>");
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
try {
  const child=spawn(chrome,["--headless=new","--disable-gpu","--disable-background-networking","--no-first-run",
    "--user-data-dir="+dir,"--window-size=420,760","--virtual-time-budget=7000","--dump-dom","http://127.0.0.1:"+server.address().port],{stdio:["ignore","pipe","ignore"],windowsHide:true});
  child.stdout.setEncoding("utf8");let out="";
  child.stdout.on("data",chunk=>out+=chunk);
  const [code]=await once(child,"close");
  assert.equal(code,0);
  assert.match(out,/<output id="result">CAMERA_TEST_OK<\/output>/,out.match(/<output[^>]*>[\s\S]+?<\/output>/)?.[0]??"Camera test did not finish");
  console.log("OK Chrome: grid styles and preview, safe settings, keyboard tabs, camera bookmark capture/reopen/rename/jump/delete/limit");
} finally {
  server.close();
  await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
