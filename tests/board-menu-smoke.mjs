// Standalone browser regression for board-menu. Keys/menu geometry use real DOM/focus;
// the fixture records the action callback instead of touching the user's boards.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {spawn} from "node:child_process";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";
const files = new URL("../src/NoteeBox.Desktop/DashboardWeb/", import.meta.url);
const chrome = process.env.CHROME_PATH || (process.platform === "win32"
  ? join(process.env.ProgramFiles,"Google/Chrome/Application/chrome.exe") : "google-chrome");
const dir = await mkdtemp(join(tmpdir(),"NoteeBox-menu-smoke-"));
const server = createServer(async (req,res) => {
  const name = new URL(req.url,"http://127.0.0.1").pathname.slice(1);
  if (["board-menu.js","board-menu.css","board.css","style.css"].includes(name)) {
    res.setHeader("Content-type",name.endsWith(".js") ? "text/javascript" : "text/css");
    res.end(await readFile(new URL(name,files))); return;
  }
  res.setHeader("Content-type","text/html; charset=utf-8");
  res.end(`<!doctype html><html lang="ru"><meta name="viewport" content="width=device-width,initial-scale=1">
    <link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/board.css">
    <link rel="stylesheet" href="/board-menu.css"><script src="/board-menu.js"></script>
    <div id="board-page"><div id="view" tabindex="0" style="position:fixed;inset:30px 0 0 55px">
      <button id="grip">Object</button><textarea id="editor"></textarea></div></div><button id="outside">Outside</button>
    <script>
    try {
      const q = s=>document.querySelector(s), view=q('#view'), grip=q('#grip'), editor=q('#editor'), outside=q('#outside');
      const check=(v,m)=>{if(!v)throw Error(m)};
      let actions=[], opens=0, last;
      const menu=NoteeBoxMenu.attach(view,{resolve(target,point) {
        opens++; last=point;
        return {focus:target===grip ? grip : view, actions:target===grip ? {
          edit:()=>actions.push('edit'), copy:()=>actions.push('copy'), remove:()=>actions.push('delete')
        } : {paste:()=>actions.push('paste'), fit:()=>actions.push('fit')}};
      }});
      const key=(el,key,shiftKey=false)=>el.dispatchEvent(new KeyboardEvent('keydown',{key,shiftKey,cancelable:true,bubbles:true}));
      const right=(el,x,y)=>el.dispatchEvent(new MouseEvent('contextmenu',{clientX:x,clientY:y,cancelable:true,bubbles:true,button:2}));
      const is=(id)=>document.activeElement?.dataset.command===id;
      const button=(id)=>q('[data-command="'+id+'"]');
      grip.focus(); check(!key(grip,'F10',true),'no keyboard menu');
      check(last.keyboard && is('edit'),'focus at first command');
      check(button('edit').textContent==='Редактировать' && !button('lock'),'localization and unavailable command filtering');
      key(document.activeElement,'End'); check(is('remove'),'end key');
      key(document.activeElement,'ArrowDown'); check(is('edit'),'wrap down');
      key(document.activeElement,'ArrowUp'); check(is('remove'),'wrap up');
      key(document.activeElement,'Home'); key(document.activeElement,'к'); check(is('copy'),'localized typeahead');
      document.activeElement.click();
      check(!q('[role=menu]') && actions.join(',')==='copy' && document.activeElement===grip,'single action and restored focus');
      document.documentElement.lang='en';
      check(!right(view,innerWidth-1,innerHeight-1),'cursor trigger');
      const panel=q('[role=menu]'), r=panel.getBoundingClientRect(), b=view.getBoundingClientRect();
      check(r.left>=b.left && r.right<=b.right && r.top>=b.top && r.bottom<=b.bottom,'clamped within board');
      check(button('paste').textContent==='Paste' && !button('edit'),'canvas context and English');
      key(document.activeElement,'Escape'); check(!q('[role=menu]') && document.activeElement===view,'dismiss/focus');
      const n=opens; check(right(editor,100,100) && opens===n && !q('[role=menu]'),'preserve native editing menu');
      right(view,100,100); outside.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
      check(!q('[role=menu]'),'dismiss on outside click');
      right(grip,120,110); outside.focus();
      check(document.activeElement===outside,'outside focus');
      // Chrome --dump-dom can set activeElement without dispatching focusin for an inactive window.
      if(!document.hasFocus()) outside.dispatchEvent(new FocusEvent('focusin',{bubbles:true}));
      check(!q('[role=menu]'),'dismiss on outside focus');
      menu.destroy(); check(right(grip,120,110) && !q('[role=menu]'),'detach');
      document.body.dataset.result='pass';
    } catch(e) { document.body.dataset.result='fail'; document.body.dataset.error=String(e); }
    </script></html>`);
});
try {
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const page="http://127.0.0.1:"+server.address().port+"/";
  const child=spawn(chrome,["--headless=new","--disable-gpu","--disable-extensions","--disable-background-networking",
    "--no-first-run","--user-data-dir="+dir,"--window-size=420,540","--dump-dom",page],{stdio:["ignore","pipe","ignore"],windowsHide:true});
  let html=""; child.stdout.on("data",chunk=>html+=chunk.toString());
  const timeout=setTimeout(()=>child.kill(),25000);
  try {
    const [exit]=await once(child,"exit"); assert.equal(exit,0);
    assert.ok(html.includes('data-result="pass"'),html.match(/data-error="[^"]*"/)?.[0] || "fixture failed");
    console.log("OK Chrome: localized context, keyboard focus/wrap/typeahead, unavailable commands, clamped popup, native text menu and dismissal");
  } finally {clearTimeout(timeout);}
} finally {
  server.close(); await rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:100});
}
