import assert from "node:assert/strict";
import {createServer} from "node:http";
import {spawn} from "node:child_process";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve,relative} from "node:path";
import {once} from "node:events";
const src=new URL("../src/NoteeBox.Desktop/DashboardWeb/",import.meta.url);
const chrome=process.env.CHROME_PATH||(process.platform==="win32"?join(process.env.ProgramFiles,"Google/Chrome/Application/chrome.exe"):"google-chrome");
const dir=await mkdtemp(join(tmpdir(),"NoteeBox-tables-"));
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,"http://127.0.0.1").pathname.slice(1);
  if(["board-tables.js","board-tables.css","style.css","board.css"].includes(path)){
    res.setHeader("Content-type",path.endsWith(".js")?"text/javascript":"text/css");
    res.end(await readFile(new URL(path,src)));return;
  }
  res.setHeader("Content-type","text/html; charset=utf-8");
  res.end(`<!doctype html><html lang="ru"><meta name="viewport" content="width=device-width,initial-scale=1">
  <link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/board.css">
  <link rel="stylesheet" href="/board-tables.css"><script src="/board-tables.js"></script>
  <div id="board-page" style="position:fixed;inset:30px 0 0 32px;display:flex"><main id="mount"></main></div>
  <script>
  document.body.dataset.result="running";
  async function main(){
    let data=null,writes=0,transferred;
    const host=document.getElementById("mount");
    const q=s=>document.querySelector(s), mark=(val,label)=>{if(!val)throw Error(label)};
    const open=()=>q(".nt-dialog[open]"), label=l=>[...open().querySelectorAll(".nt-field")].find(x=>x.firstElementChild.textContent===l)?.children[1];
    const byText=(root,txt)=>[...root.querySelectorAll("button")].find(x=>x.textContent.trim()===txt);
    const act=(txt,root=document)=>{const b=byText(root,txt);if(!b)throw Error("missing "+txt);b.click();};
    const val=(l,v)=>{const x=label(l);if(!x)throw Error("label "+l);x.value=v};
    const submit=()=>open().querySelector("form").requestSubmit();
    const A=NoteeBoxTables;
    const view=A.mount(host,{getData:()=>data,commit(next){data=structuredClone(next);writes++;return true},lang:"ru",insert(x){transferred=x;return true}});
    view.open();mark(writes===0,"opening old board is read-only");
    act("Новая таблица");val("Название","Проверки");submit();
    mark(data.items[0].name==="Проверки","table persisted");
    const hc=(i)=>q(".nt-table thead th:nth-child("+(i+2)+") button");
    const bc=(r,c)=>q('[data-r="'+r+'"][data-c="'+c+'"]');
    hc(0).click();val("Тип","number");val("Ширина (px)","178");label("Закрепить столбец").checked=true;submit();
    hc(1).click();val("Тип","formula");submit();
    function edit(r,c,value){bc(r,c).dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));val("Ячейка",value);submit();}
    edit(0,0,"4");edit(1,0,"7");edit(0,1,"=SUM(A1:A2)*2");
    mark(bc(0,1).textContent==="22"&&data.items[0].columns[0].width===178,"typed values and formulas persisted");
    edit(1,1,"=B2+1");mark(bc(1,1).textContent==="#ERR","formula cycle rejected safely");
    edit(1,1,"=AVERAGE(A1:A2)");mark(bc(1,1).textContent==="5.5","arithmetic evaluates");
    bc(0,0).click();bc(1,1).dispatchEvent(new MouseEvent("click",{shiftKey:true,bubbles:true}));
    act("Объединить");mark(data.items[0].merges.length===1&&bc(0,0).closest("td").rowSpan===2,"merge");
    act("Разделить");mark(data.items[0].merges.length===0&&bc(1,1).textContent==="5.5","split preserves underlying values");
    bc(1,0).dispatchEvent(new KeyboardEvent("keydown",{key:"F2",bubbles:true}));
    label("Задать цвет").checked=true;val("Цвет ячейки","#dbeafe");val("Выравнивание","end");label("Полужирный").checked=true;submit();
    mark(data.items[0].rows[1].cells[0].bold&&bc(1,0).parentElement.dataset.align==="end","formatting");
    act("Данные");
    mark(q(".nt-table tfoot").textContent.includes("Сумма: 11")&&q(".nt-table .nt-pinned"),"aggregates and pin");
    const sort=q('[aria-label="Сортировка"]');sort.value=data.items[0].columns[0].id;sort.dispatchEvent(new Event("change"));
    act("По возрастанию");
    mark(q(".nt-table tbody tr").dataset.row==="1","sort");
    const search=q("input[type=search]");search.value="22";search.dispatchEvent(new Event("input"));
    mark(q(".nt-table tbody tr").dataset.row==="0"&&!q('.nt-table [data-row="1"]'),"filter matches formula result");
    const row=q(".nt-row-index input");row.checked=true;row.dispatchEvent(new Event("change"));
    act("Строки в стикеры");mark(transferred.kind==="sticky"&&transferred.rows.length===1&&transferred.rows[0][1]==="22","conversion uses only selected visible rows");
    act("+ Строка");act("+ Столбец");mark(data.items[0].columns.length===3&&data.items[0].rows.length===3,"add row and column");
    const csv=A.readCSV('A;B\\r\\n"1;2";"three\\nlines"');mark(csv[1][0]==="1;2"&&csv[1][1]==="three\\nlines","CSV quoting and separator");
    mark(A.csv([["=mismatch",'+cmd',"-5"]]).includes("'=mismatch"),"CSV formulas stay literal");
    const xl=A.writeXlsx([["Первый","Второй"],["quoted & <","line\\nbreak"]]);
    mark(xl[0]===80&&xl[1]===75,"xlsx ZIP container");
    const xr=await A.readXlsx(xl.buffer);
    mark(xr[1][0]==="quoted & <"&&xr[1][1]==="line\\nbreak","XLSX read/write round-trip");
    const up=q('input[type=file]'), dt=new DataTransfer();dt.items.add(new File([xl],"import.xlsx"));
    up.files=dt.files;up.dispatchEvent(new Event("change"));
    for(let i=0;i<100&&data.items.length<2;i++)await new Promise(r=>setTimeout(r,10));
    mark(data.items.length===2&&data.items[1].rows[0].cells[1].value==="line\\nbreak","real local file input import");
    view.close();view.open(data.items[0].id);
    mark(data.items.length===2&&q(".nt-table tbody").textContent.includes("22"),"existing board snapshot reopens");
    mark(document.documentElement.scrollWidth===document.documentElement.clientWidth,"overflow remains internal");
  }
  main().then(()=>document.body.dataset.result="pass",e=>{document.body.dataset.result="fail";document.body.dataset.error=String(e);});
  </script></html>`);
});
try {
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const child=spawn(chrome,["--headless=new","--disable-gpu","--disable-extensions","--disable-background-networking",
    "--no-first-run","--user-data-dir="+dir,"--window-size=420,720","--virtual-time-budget=5000","--dump-dom","http://127.0.0.1:"+server.address().port+"/"],
    {stdio:["ignore","pipe","ignore"],windowsHide:true});
  let html="";child.stdout.on("data",chunk=>html+=chunk.toString());
  const timeout=setTimeout(()=>child.kill(),28000);
  try{
    const [exit]=await once(child,"exit");assert.equal(exit,0);
    assert.ok(html.includes('data-result="pass"'),html.match(/data-error="[^"]*"/)?.[0]||"fixture failed");
    console.log("OK Chrome: visual grid, merges, cell styles, typed values, formulas, data view, totals, sort/filter, selected row transfer, local CSV and XLSX, restart and narrow layout");
  }finally{clearTimeout(timeout);}
}finally{
  server.close();
  const path=relative(resolve(tmpdir()),resolve(dir));
  if(!path.startsWith("..")&&/^NoteeBox-tables-[^\\/]+$/.test(path))await rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:100});
}
