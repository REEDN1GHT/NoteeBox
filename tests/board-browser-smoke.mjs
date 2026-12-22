// Run with Node 22+ and Chrome: node tests/board-browser-smoke.mjs
// Only an ephemeral loopback fixture and a new headless browser profile are used.
import {createServer} from "node:http";
import {spawn} from "node:child_process";
import {mkdtemp, readFile, rm, mkdir, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";
import assert from "node:assert/strict";

const root = new URL("../src/NoteeBox.Desktop/DashboardWeb/", import.meta.url);
const chrome = process.env.CHROME_PATH || (process.platform === "win32"
  ? join(process.env.ProgramFiles, "Google/Chrome/Application/chrome.exe") : "google-chrome");
const dir = await mkdtemp(join(tmpdir(), "NoteeBox-board-test-"));
const card = (id,x) => ({id, x, y:0, text:id, color:"yellow"});
let board = {name:"Test", revision:1, cards:[card("a",0),card("b",60),card("c",120)],
  connections:[{from:"a",to:"b",directed:true,style:{kind:"curve",color:"#3650bd",width:2,opacity:.8,dash:"dash",
    start:"none",end:"solidArrow",bend:0,labelPosition:.5,points:[{x:20,y:-40}]}}], strokes:[], groups:[],
  frames:[{id:"f",title:"One",x:-25,y:-48,width:450,height:260},{id:"g",title:"Two",x:820,y:260,width:300,height:180}]};
const boardId="00112233445566778899aabbccddeeff";
let writes=0, updateChecks=0, savedView, viewWrites=0, child, exited, socket;
const server = createServer(async (req,res) => {
  const path = new URL(req.url,"http://127.0.0.1").pathname;
  if (path === "/api/boards/"+boardId) {
    if (req.method === "PUT") {
      let body=""; for await (const part of req) body+=part;
      const edit=JSON.parse(body);
      if (edit.revision!==board.revision) {res.writeHead(409).end();return;}
      board={...board,...edit,revision:board.revision+1}; writes++;
    }
    res.setHeader("content-type","application/json"); res.end(JSON.stringify(board)); return;
  }
  if (path === "/api/boards/"+boardId+"/view") {
    if (req.method === "PUT") { let body=""; for await (const part of req) body+=part; savedView=JSON.parse(body); viewWrites++; res.writeHead(204).end(); return; }
    if (!savedView) { res.writeHead(404).end(); return; }
    res.setHeader("content-type","application/json"); res.end(JSON.stringify(savedView)); return;
  }
  if (path.startsWith("/api/")) {
    res.setHeader("content-type","application/json");
    if (path === "/api/updates/check" && req.method === "POST") updateChecks++;
    const data = path === "/api/boards" ? [{id:boardId, name:board.name, revision:board.revision, count:board.cards.length, preview:board.cards}]
      : path === "/api/notes" ? {spaces:[], notes:[]}
      : {state:updateChecks ? "available" : "idle", availableVersion:"9.8.7", installationSupported:false};
    res.end(JSON.stringify(data)); return;
  }
  if (["/board.js", "/app.js", "/graph.js", "/notes.js", "/notes.css", "/board.css", "/style.css", "/mark-light.svg", "/mark-dark.svg", "/board-geometry.css", "/board-geometry.js", "/board-menu.css", "/board-menu.js", "/board-navigation.css", "/board-navigation.js", "/board-backup.js","/board-kanban.js","/board-kanban.css","/board-diagrams.js","/board-diagrams.css","/board-task-views.js","/board-task-views.css","/board-layer-panel.js","/board-layer-panel.css","/board-export.js","/board-document.js","/board-panels.js","/board-panels.css","/board-workspaces.js","/board-workspaces.css","/board-code-tools.js","/board-code-tools.css","/board-image-tools.js","/board-image-tools.css","/board-templates.js","/board-templates.css","/board-docs.js","/board-docs.css","/board-tables.js","/board-tables.css","/board-charts.js","/board-charts.css","/board-local-tools.js","/board-local-tools.css","/board-symbols.js","/board-symbols.css","/board-text-style.js","/board-text-style.css","/board-connector-tools.js","/board-connector-tools.css","/board-shape-style.js","/board-shape-style.css","/board-ink-recognition.js","/board-camera-tools.js","/board-camera-tools.css"].includes(path)) {
    res.setHeader("content-type",path.endsWith("js")?"text/javascript":path.endsWith("svg")?"image/svg+xml":"text/css");
    try {res.end(await readFile(new URL(path.slice(1),root)));}catch{res.writeHead(404).end();} return;
  }
  res.setHeader("content-type","text/html; charset=utf-8");
  const html=await readFile(new URL("index.html",root),"utf8");
  res.end(html.replace('lang="en"','lang="ru" data-language="ru"')
    .replaceAll("{{productName}}","NoteeBox").replaceAll("{{version}}","1.0.3"));

});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
try {
  const page="http://127.0.0.1:"+server.address().port+"/?lang=ru#boards/"+boardId;
  child=spawn(chrome,["--headless=new","--disable-gpu","--disable-extensions","--disable-background-networking",
    "--no-first-run","--remote-debugging-port=0","--user-data-dir="+dir,page],{stdio:"ignore",windowsHide:true});
  exited=once(child,"exit").catch(()=>{});
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  async function until(f,label) {for(let i=0;i<120;i++){const value=await f();if(value)return value;await sleep(100);}throw Error("Timeout: "+label);}
  const port=await until(async()=>{try{return (await readFile(join(dir,"DevToolsActivePort"),"utf8")).split(/\r?\n/)[0];}catch{return false;}},"Chrome startup");
  const target=await until(async()=> (await (await fetch("http://127.0.0.1:"+port+"/json/list")).json()).find(p=>p.url===page),"board tab");
  socket=new WebSocket(target.webSocketDebuggerUrl); await once(socket,"open");
  const pending=new Map();let seq=0;
  socket.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id && pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}});
  const command=(method,params={})=>new Promise(resolve=>{const id=++seq;pending.set(id,resolve);socket.send(JSON.stringify({id,method,params}));});
  async function evaluate(expression) {const r=await command("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if(r.error || r.result?.exceptionDetails) throw Error(JSON.stringify(r));return r.result.result.value;}
  await command("Emulation.setLocaleOverride",{locale:"ru-RU"});
  const ready=()=>until(()=>evaluate("document.querySelectorAll('.board-sticky').length===3"),"board load");
  await ready();
  const helpers=()=>evaluate(`window.q=s=>document.querySelector(s);
    window.handle=id=>q('[data-card="'+id+'"] .board-handle');
    window.lock=()=>[...document.querySelectorAll('.board-object-tools button')].find(b=>!b.hidden && /^(Разблокировать|Заблокировать)$/.test(b.textContent));
    window.change=(sel,val)=>{const s=q(sel);s.value=val;s.dispatchEvent(new Event('change',{bubbles:true}));};
    window.arrow=(sel,key)=>q(sel).dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true})); true`);
  await helpers();
  const saved=async(action,label)=>{const before=writes;await evaluate(action);await until(()=>writes>before,label);};
  await (await import("./board-geometry-browser.mjs")).testGeometry({evaluate,command,until,saved,helpers,getBoard:()=>board});
  await (await import("./board-menu-integration.mjs")).testBoardMenu({evaluate,saved,until,getBoard:()=>board});
  await (await import("./board-search-browser.mjs")).testSearch({evaluate,command,until,saved,getBoard:()=>board});
  await saved("handle('a').click();lock().click()","lock card");
  assert.deepEqual(board.lockedIds,["a"]);
  assert.equal(await evaluate("q('[data-card=a] textarea').readOnly"),true);
  const old=writes;
  await evaluate("handle('a').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))");
  await sleep(420);assert.equal(writes,old);assert.equal(board.cards[0].x,0);
  await saved("arrow('[data-frame=f] .board-frame-grip','ArrowRight')","move frame with contents");
  assert.deepEqual(board.cards.map(c=>c.x),[0,68,128]);
  await saved("q('[data-frame=f] .board-frame-lock').click()","lock frame");
  assert.equal(await evaluate("q('[data-frame=f] .board-frame-resize').disabled"),true);
  assert.equal(await evaluate("q('[data-frame=f] .board-frame-title').readOnly"),true);
  const settle=async action=>{
    await evaluate(action);
    await until(()=>evaluate("!q('.board-viewport').classList.contains('is-navigating')"),"frame transition");
    return evaluate("q('.board-layer').style.transform");
  };
  const count=writes; const first=await settle("change('.board-frame-picker','f')");
  const second=await settle("q('button[aria-label=\"Следующий фрейм\"]').click()");
  assert.notEqual(first,second);assert.equal(await evaluate("q('.board-frame-picker').value"),"g");
  assert.equal(await evaluate("q('button[aria-label=\"Следующий фрейм\"]').disabled"),true);
  await sleep(420);assert.equal(writes,count);
  await saved("handle('a').click();lock().click();change('.board-stack','front')","bring to front");
  assert.deepEqual(board.cards.map(c=>c.id),["b","c","a"]);
  for(const [action,order] of [["backward","b,a,c"],["back","a,b,c"],["forward","b,a,c"]]) {
    await saved("change('.board-stack',"+JSON.stringify(action)+")",action);
    assert.equal(board.cards.map(c=>c.id).join(","),order);
  }
  await evaluate("location.reload();true"); await ready();await helpers();
  assert.equal(await evaluate("getComputedStyle(q('[data-card=a]')).zIndex"),"1");
  assert.equal(await evaluate("q('[data-frame=f] .board-frame-title').readOnly"),true);
  assert.equal(board.connections[0].from,"a");
  await saved(`handle('a').click();
    q('[data-card=c]').dispatchEvent(new PointerEvent('pointerdown',{button:0,shiftKey:true,bubbles:true}));
    [...document.querySelectorAll('.board-object-tools button')].find(b=>!b.hidden && b.textContent==='Группировать').click();
    lock().click()`,"lock group");
  assert.deepEqual(board.groups[0].members.sort(),["a","c"]);
  assert.deepEqual([...board.lockedIds].sort(),["a","c","f"]);
  assert.equal(await evaluate("q('[data-card=a] textarea').readOnly && q('[data-card=c] textarea').readOnly"),true);
  await saved("lock().click();change('.board-stack','back')","send group back");
  assert.deepEqual(board.cards.map(c=>c.id),["a","c","b"]);
  assert.deepEqual(board.lockedIds,["f"]);
  console.log("OK Chrome: locks, keyboard movement, contained objects, persistent card order and frame navigation without saves");


  // Clipboard events use a private DataTransfer, not the machine's clipboard.
  const hotkey = `target => target.dispatchEvent(new KeyboardEvent('keydown', {
    code:'KeyZ', key:'я', ctrlKey:true, bubbles:true, cancelable:true
  }))`;
  await saved(`(() => {
    handle('a').focus(); handle('a').click();
    const clipboardData=new DataTransfer();
    handle('a').dispatchEvent(new ClipboardEvent('copy',{clipboardData,bubbles:true,cancelable:true}));
    if (!clipboardData.getData('application/x-noteebox-cards+json')) throw Error('missing board objects');
    q('.board-viewport').dispatchEvent(new ClipboardEvent('paste',{clipboardData,bubbles:true,cancelable:true}));
  })()`,"paste copied group");
  assert.equal(board.cards.length,5);
  assert.equal(board.groups.length,2);
  assert.equal(new Set(board.cards.map(c=>c.id)).size,5);
  await saved(`(${hotkey})(q('.board-viewport'))`,"undo paste on Russian keyboard");
  assert.equal(board.cards.length,3);
  assert.equal(board.groups.length,1);
  assert.equal(await evaluate(`(${hotkey})(q('textarea.board-note-text'))`),true,"native textarea undo is not cancelled");
  await saved(`(() => {
    const clipboardData=new DataTransfer(); clipboardData.setData('text/plain','Plain text');
    const event=()=>new ClipboardEvent('paste',{clipboardData,bubbles:true,cancelable:true});
    if(!q('.board-note-text').dispatchEvent(event())) throw Error('board intercepted native text paste');
    q('.board-viewport').dispatchEvent(event());
  })()`,"paste standalone canvas text");
  assert.equal(board.cards.at(-1).text,"Plain text");
  assert.equal(board.cards.at(-1).shape,"text");
  await saved(`(${hotkey})(q('.board-viewport'))`,"undo plain-text paste");
  const noWrite=writes;
  const before=await evaluate("q('.board-layer').style.transform");
  const coords=await evaluate(`(() => {
    const b=q('.board-viewport').getBoundingClientRect();
    const c=q('.board-tool.board-primary').getBoundingClientRect();
    return {x:Math.round(b.right-180), y:Math.round(b.top+220), tx:c.x+c.width/2, ty:c.y+c.height/2};
  })()`);
  const mouse=(type,x,y,extra={})=>command("Input.dispatchMouseEvent",{type,x,y,...extra});
  // Collapse after choosing the area tool, reopen by moving into its icon strip, and pan even in area mode.
  await evaluate("q('[data-tool-folder=select]').click();q('.board-folder-panel [role=menuitem]').click()");
  assert.equal(await evaluate("q('.board-creation').inert"),true);
  await mouse("mouseMoved",coords.x,coords.y);
  await mouse("mouseMoved",coords.tx,coords.ty);
  assert.equal(await evaluate("q('.board-creation').inert"),false);
  await mouse("mouseMoved",coords.tx+1,coords.ty);
  await until(()=>evaluate("q('[data-tool-folder=sticky]').getAttribute('aria-expanded')==='true' && !q('.board-folder-popup').hidden"),"hover opens the sticky menu");
  assert.equal(await evaluate("getComputedStyle(q('.board-primary .board-tool-hint')).display"),"none");
  await mouse("mouseMoved",coords.x,coords.y);
  await mouse("mousePressed",coords.x,coords.y,{button:"middle",buttons:4,clickCount:1});
  await mouse("mouseMoved",coords.x+57,coords.y+39,{button:"middle",buttons:4});
  await mouse("mouseReleased",coords.x+57,coords.y+39,{button:"middle",buttons:0,clickCount:1});
  assert.notEqual(await evaluate("q('.board-layer').style.transform"),before);
  assert.equal(await evaluate("q('.board-viewport').classList.contains('is-panning')"),false);
  assert.equal(await evaluate("q('.board-marquee-box').hidden"),true);
  await sleep(420);assert.equal(writes,noWrite);
  console.log("OK Chrome: object clipboard, native editing passthrough, persistent undo, hover menus, middle-mouse pan");


  const camera = () => evaluate(`(() => {
    const m=new DOMMatrix(q('.board-layer').style.transform);
    const b=q('.board-viewport').getBoundingClientRect();
    return {zoom:m.a, tx:m.e, ty:m.f, left:b.left, top:b.top};
  })()`);
  const wheelStart=await camera();
  const wheel=(deltaY)=>mouse("mouseWheel",coords.x,coords.y,{deltaY,deltaX:0});
  await wheel(-120);
  const larger=await until(async()=>{const c=await camera();return c.zoom>wheelStart.zoom && c;},"wheel zoom without Ctrl");
  for (const [axis, near, translation] of [["x","left","tx"],["y","top","ty"]]) {
    const old=(coords[axis]-wheelStart[near]-wheelStart[translation])/wheelStart.zoom;
    const next=(coords[axis]-larger[near]-larger[translation])/larger.zoom;
    assert.ok(Math.abs(next-old)*larger.zoom<0.05,"wheel anchors the point beneath the mouse: "+JSON.stringify({axis,old,next,wheelStart,larger,coords}));
  }
  await wheel(120);
  await until(async()=>Math.abs((await camera()).zoom-wheelStart.zoom)<0.00001,"wheel zoom out without Ctrl");
  await sleep(420);assert.equal(writes,noWrite);
  console.log("OK Chrome: wheel zoom in both directions without Ctrl, pointer anchor, no save");
  await (await import("./board-lasso-smoke.mjs")).verifyBoardLasso({evaluate,command,until,ready,helpers,mouse,sleep,getBoard:()=>board,getSavedView:()=>savedView,setFixture:(b,v)=>{board=b;savedView=v;},getWriteCount:()=>writes});

  await (await import("./board-navigation-smoke.mjs")).verifyBoardNavigation({evaluate,command,until,sleep,mouse,saved,ready,helpers});
  await evaluate("q('.sidebar #updates-check').click()");
  await until(()=>updateChecks===1 && evaluate("q('.sidebar #update-notice-text').textContent.includes('9.8.7')"),"sidebar update status");
  await evaluate("q('.sidebar #updates-details').click()");
  assert.equal(await evaluate("q('#updates-dialog').open && q('#updates-native').hidden"),true);
  assert.equal(await evaluate("!!q('#updates-mode')"),false);
  await evaluate("renderUpdateStatus({state:'available', installationSupported:true, availableVersion:'9.8.7'})");
  assert.equal(await evaluate("q('#updates-native').hidden"),false);
  await evaluate("renderUpdateStatus({state:'current', installationSupported:true})");
  assert.equal(await evaluate("q('#updates-native').hidden"),true);
  await evaluate("q('#updates-dialog').close()");
  const shots=process.env.NOTEEBOX_BOARD_SHOTS;
  if (shots) await mkdir(shots,{recursive:true});
  for (const scheme of ["light", "dark"]) {
    await command("Emulation.setEmulatedMedia",{features:[{name:"prefers-color-scheme",value:scheme},
      {name:"prefers-reduced-motion",value:"reduce"}]});
    for (const width of [1440,1024,820,768,390,320]) {
      await command("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:false});
      await evaluate("window.scrollTo(0,0)");
      const layout=await evaluate(`(() => {
        q('.board-viewport').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
        const canvas=q('.board-viewport').getBoundingClientRect();
        const rect=q('.board-workspace').getBoundingClientRect();
        const sidebar=q('.sidebar').getBoundingClientRect(); const footer=q('.update-footer').getBoundingClientRect();
        const add=q('.board-primary');
        const doc=document.documentElement;
        const clean=q('.board-object-tools').hidden && q('.board-pencil-tools').hidden;
        handle('a').click();
        const selected=q('.board-object-tools').getBoundingClientRect();
        const after=q('.board-viewport').getBoundingClientRect();
        return { palette:getComputedStyle(q('.board-viewport')).backgroundColor,
          paletteText:getComputedStyle(q('#board-page')).color, outside:doc.scrollWidth>doc.clientWidth,
          clipped:[...document.querySelectorAll('.board-dock button,.board-object-tools button,.board-object-tools select')].some(el=>{
            if(!el.getClientRects().length)return false;
            const r=el.getBoundingClientRect();return r.left<rect.left || r.right>rect.right;
          }),
          aligned:Math.abs(canvas.left-sidebar.right)<1 && canvas.right===doc.clientWidth && canvas.bottom===innerHeight && footer.bottom>=sidebar.bottom-21 && !!q(".sidebar #updates-check"),
          edges:[canvas.left,sidebar.right,selected.left,canvas.right,canvas.bottom,footer.bottom], clean, stable:canvas.top===after.top && canvas.left===after.left && canvas.height===after.height,
          thumb:add.getBoundingClientRect().height,
          motion:getComputedStyle(add).transitionDuration
        };
      })()`);
      assert.equal(layout.palette,scheme==="dark"?"rgb(21, 25, 34)":"rgb(247, 248, 251)");
      assert.equal(layout.outside || layout.clipped,false,`toolbar overflow: ${scheme} ${width}`);
      assert.ok(layout.aligned && layout.clean && layout.stable,`context bar or canvas changed: ${scheme} ${width} ${JSON.stringify(layout)}`);
      assert.equal(layout.motion,"0s");
      if(width<=390) assert.ok(layout.thumb>=44);

    }
  }
  console.log("OK Chrome: light and dark layout at 1440, 1024, 820, 768, 390 and 320 px; stable canvas, no horizontal overflow, reduced motion");
  await (await import("./board-workspaces-smoke.mjs")).verifyWorkspaces({evaluate,command,until,saved,ready,helpers,getBoard:()=>board});
  await (await import("./board-motion-browser.mjs")).testBoardMotion({evaluate,command,until,ready,helpers,sleep,
    getBoard:()=>board,setFixture:(b,v)=>{board=b;savedView=v;}});

  if (shots) {
    board={name:"Рабочий план",revision:1,groups:[],lockedIds:[],strokes:[],
      frames:[{id:"f",title:"01   Подготовка",x:0,y:0,width:745,height:300},
        {id:"g",title:"02   Проверка",x:779,y:0,width:503,height:300}],
      cards:[
        {id:"a",x:22,y:76,text:"Сценарии\n\nСобрать основные задачи для доски.",color:"yellow"},
        {id:"b",x:266,y:76,text:"Прототип\n\nПроверить, легко ли собрать схему из трёх шагов.",color:"blue"},
        {id:"c",x:510,y:76,text:"Дизайн\n\nВыбрать один акцент. Оставить больше места на полотне.",color:"paper"},
        {id:"d",x:802,y:76,text:"Светлая и тёмная темы\n\nСравнить контраст текста и состояния кнопок.",color:"mint"},
        {id:"e",x:1046,y:76,text:"Узкое окно\n\nПроверить переносы кнопок и переходы по фреймам.",color:"rose"}],
      connections:[{from:"a",to:"b",directed:true},{from:"b",to:"c",directed:true},
        {from:"d",to:"e",directed:true}]
    };
    for (const scheme of ["light", "dark"]) {
      await command("Emulation.setEmulatedMedia",{features:[{name:"prefers-color-scheme",value:scheme},
        {name:"prefers-reduced-motion",value:"reduce"}]});
      await command("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
      await evaluate("location.reload();true");
      await until(()=>evaluate("document.querySelectorAll('.board-sticky').length===5"),"preview board load");
      await helpers();
      await evaluate(`[...q('.board-zoom').querySelectorAll('button')].at(-1).click();
        handle('b').click(); window.scrollTo(0,0); true`);
      const shot=await command("Page.captureScreenshot",{format:"png"});
      assert.ok(shot.result?.data);
      await writeFile(join(shots,`board-${scheme}-1440.png`),Buffer.from(shot.result.data,"base64"));
    }
  }
  await command("Browser.close");
} finally {
  socket?.close(); if(child){if(child.exitCode===null)child.kill();await exited;}
  server.closeAllConnections();server.close();
  await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
