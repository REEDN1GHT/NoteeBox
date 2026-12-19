// Imported by the shared headless Chrome smoke fixture. It never uses the OS clipboard.
import assert from "node:assert/strict";
export async function testGeometry({evaluate,command,until,saved,helpers,getBoard}) {
  await command("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await evaluate("q('.board-viewport').focus(); q('.board-viewport').dispatchEvent(new KeyboardEvent('keydown',{code:'KeyS',key:'s',bubbles:true,cancelable:true}))");
  assert.equal(await evaluate("q('.board-shape-picker').open"),true);
  assert.equal(await evaluate("q('.board-shape-picker').querySelectorAll('[data-shape-kind]').length"),42);
  const added=["cone","equilateral-triangle","isosceles-triangle","up-arrow","down-arrow","left-arrow","circular-arrow","curved-arrow","folder","ring","brackets","callout"];
  for(const key of added) {
    const info=await evaluate(`(()=>{const node=document.querySelector('[data-shape-kind="${key}"] svg path');return {len:node?.getTotalLength(),valid:!node?.parentNode?.querySelector("image,script,a,foreignObject")};})()`);
    assert.ok(info.len>20&&info.valid,"valid trusted SVG: "+key);
  }
  const ring=await evaluate(`(()=>{const p=q('[data-shape-kind=ring] svg path');return [p.isPointInFill(new DOMPoint(50,50)),p.isPointInFill(new DOMPoint(90,50))];})()`);
  assert.deepEqual(ring,[false,true],"ring has a transparent cutout");
  await evaluate("const searchShape=q('.board-shape-picker input');searchShape.value='звезд';searchShape.dispatchEvent(new Event('input'))");
  assert.equal(await evaluate("q('.board-shape-picker').querySelectorAll('[data-shape-kind]').length"),1);
  await saved("q('[data-shape-kind=star]').click()","create star geometry");
  const id=getBoard().cards.find(c=>c.shape==="star").id;
  const selector='[data-card="'+id+'"]';
  const expr=(suffix)=>"q("+JSON.stringify(selector+" "+suffix)+")";
  const inspect=()=>getBoard().cards.find(c=>c.id===id);
  await saved(expr(".board-transform-resize")+".dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',shiftKey:true,bubbles:true,cancelable:true}))","keyboard resize");
  assert.equal(inspect().width,222);assert.equal(inspect().height,154);
  await saved(expr(".board-transform-rotate")+".dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',shiftKey:true,bubbles:true,cancelable:true}))","keyboard rotate");
  assert.equal(inspect().rotation,15);
  const c=await evaluate("(()=>{const n="+expr(".board-transform-resize")+",r=n.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,width:r.width,top:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.outerHTML?.slice(0,200),cls:n.parentNode.className,hit:n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};})()");
  assert.equal(c.hit,true,"resize handle is reachable above the canvas: "+JSON.stringify(c));
  const mouse=(type,x,y,extra)=>command("Input.dispatchMouseEvent",{type,x,y,...extra});
  await mouse("mouseMoved",c.x,c.y,{});
  await mouse("mousePressed",c.x,c.y,{button:"left",buttons:1,clickCount:1});
  await mouse("mouseMoved",c.x+18,c.y+11,{button:"left",buttons:1});
  await mouse("mouseReleased",c.x+18,c.y+11,{button:"left",buttons:0,clickCount:1});
  await until(()=>inspect().width>222,"pointer resizing persisted");
  const grown=inspect().width;
  const keyboard=(code,mods="")=>"q('.board-viewport').dispatchEvent(new KeyboardEvent('keydown',{code:'"+code+"',key:'z',ctrlKey:true,bubbles:true,cancelable:true"+mods+"}))";
  await saved(keyboard("KeyZ"),"gesture undo");assert.equal(inspect().width,222);
  await saved(keyboard("KeyZ",",shiftKey:true"),"gesture redo");assert.equal(inspect().width,grown);

  // Rotate via a real mouse arc around the object's screen-space center, then undo.
  const rotationGrip=await evaluate("(()=>{const n="+expr(".board-transform-rotate")+",r=n.getBoundingClientRect(),card=n.parentElement.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,cx:card.x+card.width/2,cy:card.y+card.height/2};})()");
  const {x:rx,y:ry,cx,cy}=rotationGrip, dx=rx-cx,dy=ry-cy,theta=Math.PI/9;
  const ex=cx+dx*Math.cos(theta)-dy*Math.sin(theta),ey=cy+dx*Math.sin(theta)+dy*Math.cos(theta);
  await mouse("mouseMoved",rx,ry,{});
  await mouse("mousePressed",rx,ry,{button:"left",buttons:1,clickCount:1});
  await mouse("mouseMoved",ex,ey,{button:"left",buttons:1});
  await mouse("mouseReleased",ex,ey,{button:"left",buttons:0,clickCount:1});
  await until(()=>inspect().rotation>28 && inspect().rotation<42,"real pointer rotation persisted");
  await saved(keyboard("KeyZ"),"rotation gesture undo");assert.equal(inspect().rotation,15);

  await evaluate("location.reload();true");await until(()=>evaluate("!!document.querySelector("+JSON.stringify(selector)+")"),"geometry reload");await helpers();
  await evaluate("handle("+JSON.stringify(id)+").click()");
  const restored=await evaluate("(()=>{const node=q("+JSON.stringify(selector)+");return {width:node.style.width,transform:node.style.transform};})()");
  assert.equal(restored.width,grown+"px");assert.ok(restored.transform.includes("15deg"));
  await saved("lock().click()","lock shape");
  assert.equal(await evaluate("getComputedStyle("+expr(".board-transform-resize")+").display"),"none");
  await saved("lock().click()","unlock shape");
  await saved("(()=>{const d=new DataTransfer(),n="+expr(".board-handle")+"; n.focus();n.dispatchEvent(new ClipboardEvent('copy',{clipboardData:d,bubbles:true,cancelable:true}));q('.board-viewport').dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}));})()","paste sized rotated shape");
  const pasted=getBoard().cards.at(-1);
  assert.equal(pasted.shape,"star");assert.equal(pasted.width,grown);assert.equal(pasted.rotation,15);
  await saved(keyboard("KeyZ"),"undo cloned shape");
  await saved("handle("+JSON.stringify(id)+").click();window.confirm=()=>true;q('.board-selection button:last-child').click()","remove test star");
  assert.equal(getBoard().cards.length,3);
  console.log("OK Chrome: 42-shape library, RU search, real pointer + keyboard resize/rotate, undo/redo, persistence, locks and clipboard");
}
