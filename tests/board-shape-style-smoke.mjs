import assert from "node:assert/strict";
import {createServer} from "node:http";
import {spawn} from "node:child_process";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve,relative} from "node:path";
import {once} from "node:events";
const src=new URL("../src/NoteeBox.Desktop/DashboardWeb/",import.meta.url);
const chrome=process.env.CHROME_PATH||(process.platform==="win32"?join(process.env.ProgramFiles,"Google/Chrome/Application/chrome.exe"):"google-chrome");
const dir=await mkdtemp(join(tmpdir(),"NoteeBox-shape-style-"));
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,"http://127.0.0.1").pathname.slice(1);
  if(["board-shape-style.js","board-shape-style.css","board-geometry.js","style.css","board.css"].includes(path)){
    res.setHeader("Content-type",path.endsWith(".js")?"text/javascript":"text/css");
    res.end(await readFile(new URL(path,src)));return;
  }
  res.setHeader("Content-type","text/html; charset=utf-8");
  res.end(`<!doctype html><html lang="ru"><meta name="viewport" content="width=device-width,initial-scale=1">
  <link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/board.css">
  <link rel="stylesheet" href="/board-shape-style.css"><script src="/board-geometry.js"></script><script src="/board-shape-style.js"></script>
  <div id="board-page"><div id="mount"></div><article class="board-sticky" data-shape="arrow" id="a" style="transform:translate(31px,17px) rotate(33deg);position:relative"></article>
  <article class="board-sticky" data-shape="triangle" id="b" style="position:relative"></article></div>
  <script>
  try{
    let writes=0,style;
    const A=NoteeBoxShapeStyle,G=NoteeBoxGeometry,q=s=>document.querySelector(s),assert=(b,l)=>{if(!b)throw Error(l)};
    const a=q("#a"),b=q("#b");a.append(G.shapeFace("arrow"));b.append(G.shapeFace("triangle"));
    const original=a.querySelector("path").getAttribute("d"), transform=a.style.transform;
    const editor=A.mount(q("#mount"),{lang:"ru",commit(id,s){assert(id==="one","commit identity");writes++;style=s;A.paint(a,s);return true;}});
    const card={id:"one",shape:"arrow",color:"blue"};
    assert(editor.open(card),"opens supported shape");
    const dialog=()=>q(".nb-shape-dialog[open]"),label=name=>[...dialog().querySelectorAll(".nb-shape-field")].find(x=>x.firstElementChild.textContent===name).lastElementChild;
    const set=(name,value)=>{const e=label(name);if(e.type==="checkbox")e.checked=value;else e.value=value;e.dispatchEvent(new Event("input",{bubbles:true}));};
    const click=name=>[...dialog().querySelectorAll("button")].find(x=>x.textContent.trim()===name).click();
    set("Заливка","gradient");set("Цвет заливки","rgb(120,160,255)");set("Конец градиента","#f80");set("Непрозрачность заливки (%)",72);
    set("Цвет границы","#4215aa");set("Толщина границы",7);set("Непрозрачность границы (%)",51);set("Вид границы","dot");
    set("Скругление углов",30);set("Тень",true);set("Отразить по горизонтали",true);set("Отразить по вертикали",true);
    assert(writes===0&&q(".nb-shape-preview stop").getAttribute("stop-color")==="#78a0ff","live RGB preview before saving");
    click("Применить");
    assert(writes===1&&!dialog()&&style.fill==="#78a0ff"&&style.fill2==="#ff8800"&&style.fillOpacity===72&&style.strokeOpacity===51,"normalized commit");
    const face=a.querySelector("svg"),path=a.querySelector("path");
    assert(path.style.fill.startsWith("url")&&path.style.strokeWidth==="7px"&&path.style.strokeLinecap==="round","visible gradient and border style");
    assert(path.getAttribute("d")!==original&&path.getAttribute("d").includes("Q"),"round polygon corners");
    assert(a.style.transform===transform&&face.classList.contains("nb-shape-flip-x")&&face.classList.contains("nb-shape-flip-y")&&getComputedStyle(face).filter.includes("drop-shadow"),"only face is reflected and shadowed");
    A.paint(b,style);
    assert(a.querySelector("linearGradient").id!==b.querySelector("linearGradient").id,"paint-server IDs are local to each figure");
    A.paint(a,{...style,fillMode:"none"});
    assert(a.querySelector("path").style.fill==="none"&&!a.querySelector("defs"),"no fill drops old gradient");
    editor.open({...card,shapeStyle:style});
    set("Цвет заливки","url(https://example.invalid/x)");
    assert(!label("Цвет заливки").validity.valid,"external paint rejected");
    click("Отмена");
    assert(writes===1&&!dialog(),"cancel does not commit");
    editor.open({...card,shapeStyle:style});click("Сбросить стиль");
    assert(writes===2&&style===null&&a.querySelector("path").getAttribute("d")===original&&a.style.transform===transform,"reset restores original contour and geometry");
    assert(A.normalize({fill:"rgb(999,0,1)",strokeWidth:500}).strokeWidth===20,"applied limits");
    assert(!editor.open({id:"one",shape:"text"}),"not offered for text object");
    document.body.dataset.result="pass";
  }catch(e){document.body.dataset.result="fail";document.body.dataset.error=String(e.stack || e);}
  </script></html>`);
});
try {
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const child=spawn(chrome,["--headless=new","--disable-gpu","--disable-extensions","--disable-background-networking",
    "--no-first-run","--user-data-dir="+dir,"--window-size=420,720","--dump-dom","http://127.0.0.1:"+server.address().port+"/"],
    {stdio:["ignore","pipe","ignore"],windowsHide:true});
  let html="";child.stdout.on("data",chunk=>html+=chunk.toString());
  const timeout=setTimeout(()=>child.kill(),28000);
  try{
    const [exit]=await once(child,"exit");assert.equal(exit,0);
    assert.ok(html.includes('data-result="pass"'),html.match(/data-error="[^"]*"/)?.[0]||"fixture failed");
    console.log("OK Chrome: HEX/RGB validation, gradient/no-fill, opacity, borders, rounding, mirror/shadow, reset and untouched object geometry");
  }finally{clearTimeout(timeout);}
}finally{
  server.close();
  const path=relative(resolve(tmpdir()),resolve(dir));
  if(!path.startsWith("..")&&/^NoteeBox-shape-style-[^\\/]+$/.test(path))await rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:100});
}
