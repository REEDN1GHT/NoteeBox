// Browser test for the full standalone Kanban UI. Uses a disposable Chrome profile
// and an isolated board model, not the user's saved data.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {spawn} from "node:child_process";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve,relative} from "node:path";
import {once} from "node:events";
const src=new URL("../src/NoteeBox.Desktop/DashboardWeb/",import.meta.url);
const chrome=process.env.CHROME_PATH||(process.platform==="win32"?join(process.env.ProgramFiles,"Google/Chrome/Application/chrome.exe"):"google-chrome");
const dir=await mkdtemp(join(tmpdir(),"NoteeBox-kanban-"));
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,"http://127.0.0.1").pathname.slice(1);
  if(["board-kanban.js","board-kanban.css","style.css","board.css"].includes(path)){
    res.setHeader("Content-type",path.endsWith(".js")?"text/javascript":"text/css");
    res.end(await readFile(new URL(path,src)));return;
  }
  res.setHeader("Content-type","text/html; charset=utf-8");
  res.end(`<!doctype html><html lang="ru"><meta name="viewport" content="width=device-width,initial-scale=1">
  <link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/board.css">
  <link rel="stylesheet" href="/board-kanban.css"><script src="/board-kanban.js"></script>
  <div id="board-page" style="position:fixed;inset:40px 0 0 55px;display:flex"><main id="mount"></main></div>
  <script>
  document.body.dataset.result="running";
  try{
    let data=null,writes=0,history=[],metadata;
    const host=document.getElementById("mount");
    const q=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
    const mark=(ok,step)=>{if(!ok)throw Error(step)};
    const open=()=>q(".kb-dialog[open]"), label=l=>[...open().querySelectorAll(".kb-field")].find(x=>x.firstElementChild.textContent===l)?.children[1];
    const value=(l,v)=>{const x=label(l); if(!x)throw Error("missing "+l);x.value=v};
    const byText=(root,txt)=>[...root.querySelectorAll("button")].find(x=>x.textContent.trim()===txt);
    const submit=()=>open().querySelector("form").requestSubmit();
    const card=name=>data.cards.find(x=>x.title===name);
    const commit=(next,context)=>{metadata=context;history.push(data);data=JSON.parse(JSON.stringify(next));writes++;return true};
    const options={getData:()=>data,commit,lang:"ru"};
    let board=NoteeBoxKanban.mount(host,options);
    mark(!writes&&all(".kb-column-head").length===3,"reading old board doesn't write");
    q('[data-kfocus=new-column]').click();
    value("Название","Проверка");value("Цвет колонки","rose");value("Лимит WIP (0 — без лимита)","1");
    submit();
    const col=data.columns.find(x=>x.name==="Проверка"), cid=col.id;
    mark(col.color==="rose"&&col.wip===1&&writes===1,"create custom status");
    q('[data-kfocus="col-'+cid+'"]').click();
    byText(open(),"Переместить левее").click();
    mark(data.columns[2].id===cid,"reorder column");
    function makeTask(name, status, fill) {
      q("[data-kfocus=new-task]").click();
      value("Название",name);value("Статус",status);
      if(fill) {
        value("Описание","Ручной прогон <b>теста</b>");value("Исполнитель","Ирина");value("Автор","Макс");
        value("Приоритет","high");value("Теги","ui, release");value("Дорожка","Релиз");value("Story Points",3);
        value("Дата начала","2026-10-12");value("Срок","2026-10-15");
        byText(open(),"Добавить пункт").click();q(".kb-check-row input[type=text]").value="Проверить сборку";q(".kb-check-row input[type=checkbox]").checked=true;
      }
      submit();
    }
    makeTask("Проверить выпуск",cid,true);makeTask("Найти замечания",cid,false);
    const a=card("Проверить выпуск"), b=card("Найти замечания");
    mark(a.description.includes("<b>")&&a.assignee==="Ирина"&&a.author==="Макс"&&a.tags.length===2&&a.points===3&&a.checklist[0].checked&&a.due==="2026-10-15","structured card round-trip");
    mark(q(".kb-over")?.textContent==="2 / 1","WIP warning without blocking");
    q('[data-task="'+b.id+'"]').click();value("Статус","doing");
    label("Зависит от").querySelector('[value="'+a.id+'"]').selected=true;
    submit();mark(card(b.title).columnId==="doing"&&card(b.title).dependencies[0]===a.id,"keyboard move and dependency data");
    q('[data-task="'+a.id+'"]').click();
    label("Зависит от").querySelector('[value="'+b.id+'"]').selected=true;
    submit();mark(open()&&!q(".kb-form-error").hidden,"detect dependency cycle");
    byText(open(),"Отмена").click();
    const source=q('[data-task="'+a.id+'"]'), dataTransfer=new DataTransfer();
    source.dispatchEvent(new DragEvent("dragstart",{bubbles:true,dataTransfer}));
    q('[data-column="done"]').dispatchEvent(new DragEvent("dragover",{bubbles:true,cancelable:true,dataTransfer}));
    q('[data-column="done"]').dispatchEvent(new DragEvent("drop",{bubbles:true,cancelable:true,dataTransfer}));
    mark(card(a.title).columnId==="done","drag to another status");
    q('[data-kfocus=archive-done]').click();
    mark(card(a.title).archived&&!q('[data-task="'+a.id+'"]'),"archive only completed");
    q('[data-kfocus=archive]').click();q('[data-task="'+a.id+'"]').click();
    byText(open(),"Восстановить").click();mark(!card(a.title).archived,"restore");
    q('[data-kfocus=archive]').click();
    const group=q('[aria-label="Группировка"]');group.value="lane";group.dispatchEvent(new Event("change"));
    mark(all(".kb-lane-title").some(x=>x.textContent.includes("Релиз")),"swimlane");
    const search=q("input[type=search]");search.value="release";search.dispatchEvent(new Event("input"));
    mark(all("[data-task]").length===1,"filter matches tag");
    search.value="";search.dispatchEvent(new Event("input"));
    q('[data-task="'+a.id+'"]').click();byText(open(),"Дублировать").click();
    mark(data.cards.filter(c=>c.title===a.title).length===2&&new Set(data.cards.map(c=>c.id)).size===3,"duplicate with independent id");
    q('[data-task="'+a.id+'"]').click();byText(open(),"Удалить задачу").click();
    mark(data.cards.length===2&&!card(b.title).dependencies.length,"delete clears dependent references");
    data=history.pop();board.refresh();mark(card(b.title).dependencies[0]===a.id,"undo restores both task and references");
    const prev=writes;board.destroy();
    board=NoteeBoxKanban.mount(host,options);
    mark(writes===prev&&all("[data-task]").length===3,"reload from durable snapshot no rewrite");
    mark(board.createFromSticky({id:"s1",text:"Новое название\\nСодержание"})&&label("Название").value==="Новое название"&&label("Описание").value==="Содержание","sticky conversion draft");
    mark(writes===prev,"opening conversion draft does not write");submit();
    mark(metadata.sourceStickyId==="s1"&&card("Новое название").description==="Содержание","conversion metadata and content");
    mark(document.documentElement.scrollWidth===document.documentElement.clientWidth,"overflow stays inside board");
    const btn=q("[data-kfocus=new-task]");mark(btn.getBoundingClientRect().height>=44,"mobile target");
    document.body.dataset.result="pass";
  }catch(e){document.body.dataset.result="fail";document.body.dataset.error=String(e);}
  </script></html>`.replace('<script>\n  document','<script>\n  window.confirm=()=>true;document'));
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
    console.log("OK Chrome: custom statuses, WIP and reorder, task fields/checklist, status by editor and drag, dependencies, archive, swimlanes, filters, duplication, reload and mobile layout");
  }finally{clearTimeout(timeout);}
}finally{
  server.close();
  const path=relative(resolve(tmpdir()),resolve(dir));
  if(!path.startsWith("..")&&/^NoteeBox-kanban-[^\\/]+$/.test(path))await rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:100});
}
