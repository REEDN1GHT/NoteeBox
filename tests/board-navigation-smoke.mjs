// Called from board-browser-smoke.mjs against the actual dashboard with temporary profiles.
import assert from "node:assert/strict";

export async function verifyBoardNavigation({evaluate,command,until,sleep,mouse,saved,ready,helpers}) {
  const local = async () => evaluate('window.vp=()=>q(".board-viewport"); window.navKey=(code,mods={},node=vp())=>node.dispatchEvent(new KeyboardEvent("keydown",{code,key:code,bubbles:true,cancelable:true,...mods})); window.matrix=()=>new DOMMatrix(q(".board-layer").style.transform);true');
  await local();
  const settle = () => until(()=>evaluate("!vp().classList.contains('is-navigating')"), "camera settles");
  const key = async(code,mods={})=>{
    await evaluate('navKey('+JSON.stringify(code)+','+JSON.stringify(mods)+')');
    await settle();
  };
  // Full-range camera, anchored fit and HUD.
  await key("Digit0",{ctrlKey:true});
  assert.equal(await evaluate("matrix().a"),1);
  await evaluate("for(let i=0;i<36;i++) navKey('Equal',{ctrlKey:true})");
  await settle();
  assert.equal(await evaluate("matrix().a"),40);
  await evaluate("for(let i=0;i<60;i++) navKey('Minus',{ctrlKey:true})");
  await settle();
  assert.ok(Math.abs((await evaluate("matrix().a"))-.01)<1e-8);
  await key("Digit1",{altKey:true});
  await evaluate("handle('b').click()");
  await key("Digit2",{altKey:true});
  const off = await evaluate("(()=>{const a=q('[data-card=b]').getBoundingClientRect(),b=vp().getBoundingClientRect();return [a.x+a.width/2-b.x-vp().clientLeft-vp().clientWidth/2,a.y+a.height/2-b.y-vp().clientTop-vp().clientHeight/2];})()");
  assert.ok(off.every(n=>Math.abs(n)<.1),'selected card centered in content area: '+off.join(','));
  await key("KeyG");
  assert.equal(await evaluate("q('.board-grid').classList.contains('no-grid')"),true);
  await key("KeyM");
  await until(()=>evaluate("!q('.board-minimap').hidden && !!q('.map-camera')"),"minimap objects and camera visible");
  const miniCenter=await evaluate("(()=>{const b=q('.board-minimap svg').getBoundingClientRect();return [Math.round(b.x+b.width*.2), Math.round(b.y+b.height*.36)]})()");
  const prev = await evaluate("q('.board-layer').style.transform");
  await mouse("mousePressed",...miniCenter,{button:"left",buttons:1,clickCount:1});
  await mouse("mouseReleased",...miniCenter,{button:"left",buttons:0,clickCount:1});
  assert.notEqual(await evaluate("q('.board-layer').style.transform"),prev);
  await key("KeyM");
  await key("Digit1",{altKey:true});
  await evaluate("vp().focus();");
  const at=await evaluate("(()=>{const b=vp().getBoundingClientRect();return [Math.round(b.x+b.width*.6), Math.round(b.y+b.height*.35)]})()");
  async function drag() {
    await mouse("mouseMoved",...at);
    await mouse("mousePressed",...at,{button:"left",buttons:1,clickCount:1});
    await mouse("mouseMoved",at[0]+35,at[1]+24,{button:"left",buttons:1});
    await mouse("mouseReleased",at[0]+35,at[1]+24,{button:"left",buttons:0,clickCount:1});
  }
  await key("KeyH");
  assert.equal(await evaluate("q('.board-viewport').classList.contains('using-hand')"),true);
  let tx=await evaluate("matrix().e"); await drag();
  assert.ok(Math.abs((await evaluate("matrix().e"))-tx-35)<.1);
  await key("KeyP");
  assert.equal(await evaluate("q('.board-draw-surface').hidden"),false);
  await evaluate("vp().focus()");
  await command("Input.dispatchKeyEvent",{type:"rawKeyDown",key:" ",code:"Space",windowsVirtualKeyCode:32});
  assert.equal(await evaluate("vp().classList.contains('using-hand')"),true);
  const lines=await evaluate("q('.board-ink-layer').childElementCount");
  tx=await evaluate("matrix().e"); await drag();
  await command("Input.dispatchKeyEvent",{type:"keyUp",key:" ",code:"Space",windowsVirtualKeyCode:32});
  assert.ok(Math.abs((await evaluate("matrix().e"))-tx-35)<.1);
  assert.equal(await evaluate("q('.board-ink-layer').childElementCount"),lines);
  assert.equal(await evaluate("vp().classList.contains('using-hand')"),false);
  await key("KeyV");
  const view=await evaluate("q('.board-layer').style.transform");
  await sleep(600); await evaluate("location.reload();true"); await ready();await helpers();await local();
  await until(()=>evaluate("q('.board-layer').style.transform==="+JSON.stringify(view)),"per-board camera restored");
  assert.equal(await evaluate("q('.board-grid').classList.contains('no-grid')"),true);
  await key("KeyG");
  await key("F1");
  assert.equal(await evaluate("!!q('dialog[open] .nav-keys')"),true);
  await evaluate("q('dialog[open]').close()");
  await key("KeyK",{ctrlKey:true});
  assert.ok(await evaluate("!!q('dialog[open] .board-tool-search')"));
  await evaluate("q('.board-tool-search').value='карандаш';q('.board-tool-search').dispatchEvent(new Event('input'))");
  assert.equal(await evaluate("q('.board-tool-list').children.length"),1);
  await evaluate("q('.board-tool-row button').click()");
  assert.equal(await evaluate("q('.board-draw-surface').hidden"),false);
  await key("KeyV");
  const openView=()=>evaluate("q('button[aria-label=\"Настройки вида\"]').click()");

  // Snap is an explicit preference, never a side effect of showing the grid.
  await evaluate("handle('b').click()"); await key("Digit2",{altKey:true});
  const snapToggle = () => evaluate("[...q('dialog[open]').querySelectorAll('button')].find(x=>x.textContent==='Привязка к сетке').click()");
  await openView(); await snapToggle();
  const snap=await evaluate("(()=>{const obj=q('[data-card=b]'),r=handle('b').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,step:parseFloat(q('.board-grid').style.backgroundSize)/matrix().a, start:[new DOMMatrix(obj.style.transform).e,new DOMMatrix(obj.style.transform).f]};})()");
  const hX=Math.round(snap.x),hY=Math.round(snap.y);
  await mouse("mouseMoved",hX,hY);
  await mouse("mousePressed",hX,hY,{button:"left",buttons:1,clickCount:1});
  await mouse("mouseMoved",hX+57,hY+39,{button:"left",buttons:1});
  await mouse("mouseReleased",hX+57,hY+39,{button:"left",buttons:0,clickCount:1});
  const snapped = await evaluate("(()=>{const c=q('[data-card=b]');const m=new DOMMatrix(c.style.transform);return [m.e,m.f];})()");
  assert.notDeepEqual(snapped,snap.start,"snap drag moves the card");
  for(const coord of snapped) assert.ok(Math.abs(coord/Math.round(snap.step)-Math.round(coord/Math.round(snap.step)))<1e-5,"snaps to the drawn lattice");
  await until(()=>evaluate("q('.board-status [data-state]').dataset.state==='saved'"),"save grid drag");
  await saved("navKey('KeyZ',{ctrlKey:true})","undo snapped drag");
  await openView(); await snapToggle();
  await openView();
  await evaluate("[...q('dialog[open]').querySelectorAll('button')].find(x=>x.textContent==='Закрепить панель').click();q('dialog[open]').close();q('.board-dock-toggle').click()");
  assert.equal(await evaluate("q('.board-creation').inert"),false);
  await openView(); await evaluate("[...q('dialog[open]').querySelectorAll('button')].find(x=>x.textContent==='Закрепить панель').click()");
  if (await evaluate("document.fullscreenEnabled")) {
    const target=await evaluate("(()=>{const b=[...q('dialog[open]').querySelectorAll('button')].find(x=>x.textContent==='Полный экран').getBoundingClientRect();return [Math.round(b.x+b.width/2),Math.round(b.y+b.height/2)]})()");
    await mouse("mousePressed",...target,{button:"left",buttons:1,clickCount:1});
    await mouse("mouseReleased",...target,{button:"left",buttons:0,clickCount:1});
    await until(()=>evaluate("document.fullscreenElement===q('.board-workspace')"),"native fullscreen");
    await evaluate("document.exitFullscreen()");
  } else await evaluate("q('dialog[open]').close()");
  await saved("navKey('KeyN')","create card via N");
  assert.equal(await evaluate("document.querySelectorAll('.board-sticky').length"),4);
  assert.equal(await evaluate("navKey('KeyH',{},q('.board-note-text'))"),true,"do not hijack text entry");
  await saved("navKey('KeyZ',{ctrlKey:true})","undo shortcut");
  await saved("navKey('KeyY',{ctrlKey:true})","redo shortcut");
  assert.equal(await evaluate("document.querySelectorAll('.board-sticky').length"),4);
  await saved("navKey('KeyZ',{ctrlKey:true})","undo after redo");
  await saved("navKey('KeyZ',{ctrlKey:true,shiftKey:true})","redo via Ctrl+Shift+Z");
  await saved("navKey('KeyZ',{ctrlKey:true})","restore fixture after redo");
  console.log("OK Chrome: 1–4000%, focused selection, canvas pan, temporary hand over drawing, camera persistence, minimap, grid, pin, command search, help, fullscreen and redo.");
}
