// Run offline against a throwaway Chrome profile: node tests/board-charts.mjs
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {createServer} from "node:http";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";

const root = new URL("../src/NoteeBox.Desktop/DashboardWeb/",import.meta.url);
const chrome = process.env.CHROME_PATH || (process.platform==="win32" ? join(process.env.ProgramFiles,"Google/Chrome/Application/chrome.exe") : "google-chrome");
const dir=await mkdtemp(join(tmpdir(),"noteebox-charts-"));
const html="<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width, initial-scale=1'><link rel=stylesheet href=/board-charts.css><main><button id=open>Chart</button></main><output id=result></output><script src=/board-charts.js></script><script src=/test.js></script>";
const runner=String.raw`
(async()=>{
const A=globalThis.NoteeBoxCharts;
function ok(v,message){if(!v)throw Error(message);}
const quote=A.parseCsv("\uFEFFИмя;Значение\r\n\"Один; раз\";1,5\r\n\"Два \"\"цитата\"\"\";-2\r\n");
ok(quote.rows[0].label==="Один; раз"&&quote.rows[0].values[0]===1.5&&quote.rows[1].values[0]===-2,"RFC CSV quoting, BOM/decimal");
const tsv=A.parseCsv("Name\tResult\nOne\t1\nTwo\t2");
ok(tsv.rows.length===2,"TSV delimiter");
for(const invalid of ["a,b\n<test>,=2+2","a,b\nval,1e99","a,b\nbad","a,b\n\"unterminated,2"])
  {let caught=false;try{A.parseCsv(invalid);}catch{caught=true;}ok(caught,"invalid data rejected without execution");}
const chart={title:"<script>alert(1)</script>",units:"u",labels:true,grid:true,legend:true,axes:true,palette:"green",scale:"linear",hidden:[]};
const positive=A.parseCsv("Point,X,Y,Size\nA,10,7,9\nB,5,4,3\nC,30,17,13\nD,20,22,4");
for(const type of A.types) {
  const shape=A.draw({...chart,type},positive,"en",type==="heatmap");
  ok(shape.nodeName==="svg"&&shape.querySelector("title").textContent===chart.title,type+": preserves chart title as text");
  ok(shape.querySelectorAll("rect,circle,path,polygon").length>1,type+": renders data glyphs");
  ok(!shape.querySelector("script,a,image,foreignObject")&&!/NaN|Infinity/.test(shape.outerHTML),type+": SVG only, finite output");
}
ok(A.types.length===15,"all 15 chart types");
const negative=A.parseCsv("Point,Plan,Actual\nA,-10,7\nB,5,-4\nC,30,17");
ok(A.draw({...chart,type:"stacked",scale:"percent"},negative).querySelectorAll("rect").length>=7,"signed percentage bars");
let data=[], tables=[{id:"local", title:"My table",headers:["Name","Count"],rows:[["One","5"],["Two","8"]]}];
const controller=A.mount(document.querySelector("main"),{getData:()=>data,commit:next=>(data=next,true),getTables:()=>tables,lang:"en"});
document.querySelector("#open").addEventListener("click",()=>controller.open());
document.querySelector("#open").click();
const q=s=>document.querySelector(s), field=(name)=>[...document.querySelectorAll(".chart-field")].find(n=>n.querySelector("span")?.textContent===name).lastElementChild;
ok(q(".board-charts").open && q(".chart-svg"),"mount opens live preview");
const file=field("Import CSV"),transfer=new DataTransfer();
transfer.items.add(new File(["Month,Amount\nOne,25\nTwo,12"],"local.csv",{type:"text/csv"}));file.files=transfer.files;
file.dispatchEvent(new Event("change",{bubbles:true}));
for(let i=0;i<20&&!field("Chart data").value.includes("One,25");i++)await new Promise(r=>setTimeout(r,10));
ok(field("Chart data").value.includes("One,25"),"local input file is imported and shown");
const source=field("Data source");source.value="local";source.dispatchEvent(new Event("change",{bubbles:true}));
ok(q(".chart-data").hidden,"local sources hide CSV editor");
const glyph=()=>[...document.querySelectorAll(".chart-svg rect>title")].map(e=>e.textContent).join("|");
ok(glyph().includes("Count: 5"),"linked data rendered");
tables[0].rows[0][1]="21";controller.refresh();
ok(glyph().includes("Count: 21"),"linked table updates in place");
const series=q(".chart-series input");series.checked=false;series.dispatchEvent(new Event("change",{bubbles:true}));
ok(q(".chart-preview-message").textContent.includes("No visible"),"can hide each series");
series.checked=true;series.dispatchEvent(new Event("change",{bubbles:true}));
q(".chart-save").click();
await Promise.resolve();await Promise.resolve();
ok(data.length===1 && data[0].sourceId==="local" && data[0].csv==="","commit only persists chart config and table reference");
controller.close();await Promise.resolve();controller.open();
ok(q(".board-charts").open&&field("Data source").value==="local","reopen reads saved chart config");
tables=[];controller.refresh();
ok(q(".chart-preview-message").textContent.includes("missing")&&!q(".chart-svg"),"deleted source reported, no stale plot");
controller.reset();
ok(!q(".board-charts").open,"board reset closes chart editor");
document.getElementById("result").textContent="CHART_TEST_OK";
})().catch(error=>{document.getElementById("result").textContent="CHART_TEST_FAIL: "+error.stack;});
`;
const server=createServer(async (req,res)=>{
  const path=new URL(req.url,"http://127.0.0.1").pathname;
  if(path==="/test.js"){res.setHeader("content-type","text/javascript;charset=utf-8");return res.end(runner);}
  if(path==="/board-charts.css"||path==="/board-charts.js"){
    res.setHeader("content-type",path.endsWith("css")?"text/css":"text/javascript");
    return res.end(await readFile(new URL(path.slice(1),root)));
  }
  res.setHeader("content-type","text/html;charset=utf-8");res.end(html);
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
try {
  const child=spawn(chrome,["--headless=new","--disable-gpu","--disable-background-networking","--no-first-run",
    "--user-data-dir="+dir,"--virtual-time-budget=8000","--dump-dom","http://127.0.0.1:"+server.address().port],{stdio:["ignore","pipe","ignore"],windowsHide:true});
  child.stdout.setEncoding("utf8");let out="";
  child.stdout.on("data",chunk=>out+=chunk);
  const [code]=await once(child,"close");
  assert.equal(code,0);
  assert.match(out,/<output id="result">CHART_TEST_OK<\/output>/,out.match(/<output[^>]*>[\s\S]+?<\/output>/)?.[0]??"Chart test did not finish");
  console.log("OK Chrome: 15 offline chart types, safe SVG, local CSV, saved chart settings and live table binding");
} finally {
  server.close();
  await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
