// Real browser acceptance for the lasso, no test changes the user's boards.
import assert from "node:assert/strict";

export async function verifyBoardLasso({evaluate,command,until,ready,helpers,mouse,sleep,getBoard,getSavedView,setFixture,getWriteCount}) {
  const snapshot = getBoard(), view = getSavedView();
  const metrics = await evaluate("({width:innerWidth,height:innerHeight,deviceScaleFactor:devicePixelRatio,mobile:false})");
  const test = structuredClone(snapshot);
  const known = (id,x,y,width,height,rotation=0)=>({id,x,y,width,height,rotation,color:"yellow",shape:"process",text:"lasso-"+id});
  Object.assign(test,{revision:snapshot.revision+1, cards:[
    known("a",16,25,114,80),known("b",275,72,148,88,45),known("c",542,31,110,88)
  ], groups:[{id:"lasso-group",members:["a","c"]}], connections:[], lockedIds:[],
  frames:[{id:"lasso-frame",title:"Frame",x:-9,y:-25,width:160,height:170}], strokes:[]});
  const getText=(id,text)=>evaluate("document.querySelector('[data-card="+id+"] textarea')?.value==="+JSON.stringify(text));
  async function reload(sample) {
    await evaluate("location.reload();true"); await ready();
    await until(()=>getText("a",sample),"correct board loaded after lasso fixture switch");
    await helpers();
  }
  async function outline(points,{shift=false,cancel=false}={}) {
    const [x,y]=points[0].map(Math.round), modifiers=shift?8:0;
    const target=await evaluate("document.elementFromPoint("+x+","+y+")?.outerHTML?.slice(0,200)");
    await mouse("mouseMoved",x,y,{modifiers});
    await mouse("mousePressed",x,y,{modifiers,button:"left",buttons:1,clickCount:1});
    for (const [px,py] of points.slice(1)) await mouse("mouseMoved",Math.round(px),Math.round(py),{modifiers,buttons:1});
    assert.equal(await evaluate("q('.board-lasso-overlay').hasAttribute('hidden')"),false,"freeform outline is visible: "+target);
    if (cancel) await evaluate("q('.board-viewport').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true,cancelable:true}))");
    const [lastX,lastY]=points.at(-1).map(Math.round);
    await mouse("mouseReleased",lastX,lastY,{modifiers,button:"left",buttons:0,clickCount:1});
    assert.equal(await evaluate("q('.board-lasso-overlay').hasAttribute('hidden')"),true,"outline hidden on finish");
  }
  const rectangle=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b],[l,t]];
  const selected=()=>evaluate("Array.from(document.querySelectorAll('.board-sticky.is-selected'),n=>n.dataset.card).sort().join(',')");
  const bounds = id=>evaluate("(()=>{const r=q('[data-card="+id+"]').getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height};})()");
  const priorWrites = getWriteCount();

  try {
    await command("Emulation.setDeviceMetricsOverride",{width:1200,height:820,deviceScaleFactor:1,mobile:false});
    setFixture(test,{cx:330,cy:140,zoom:1,grid:true});
    await reload("lasso-a");
    const mapButton = ".board-zoom .board-toggle-map";
    assert.equal(await evaluate("q('"+mapButton+"').getAttribute('aria-controls')==='board-minimap'"),true);
    assert.ok(await evaluate("q('"+mapButton+"').getBoundingClientRect().width>0"),"minimap button is discoverable in HUD");
    const mapStart = await evaluate("q('#board-minimap').hidden");
    await evaluate("q('"+mapButton+"').click()");
    assert.equal(await evaluate("q('#board-minimap').hidden"),!mapStart);
    assert.equal(await evaluate("q('"+mapButton+"').getAttribute('aria-pressed')"),String(mapStart));
    await evaluate("q('.board-viewport').dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM',key:'m',bubbles:true,cancelable:true}))");
    assert.equal(await evaluate("q('#board-minimap').hidden"),mapStart);
    await evaluate("if(q('.board-creation').inert)q('.board-dock-toggle').click();q('[data-tool-folder=select]').click();[...document.querySelectorAll('#board-tool-folder button')].find(x=>x.textContent==='Лассо').click()");
    assert.equal(await evaluate("String(q('.board-viewport').classList.contains('using-lasso'))"),"true");

    const b=await bounds("b"), cy=(b.y+b.b)/2;
    const corner=rectangle(b.x+3,b.y+3,b.x+18,b.y+18);
    await outline(corner);
    assert.equal(await selected(),"","empty corner of rotated bounding box doesn't count");
    // All four lasso vertices are outside the rotated card, but this strip crosses two edges.
    await outline(rectangle(b.x-18,cy-7,b.r+18,cy+7));
    assert.equal(await selected(),"b","boundary intersection selects rotated card without contained vertices");

    const a=await bounds("a"), c=await bounds("c");
    const aroundA=rectangle(a.x-10,a.y-10,a.r+10,a.b+10);
    await outline(aroundA,{shift:true,cancel:true});
    assert.equal(await selected(),"b","Escape preserves prior selection");
    // Freehand concave outline includes the card in a frame; group member outside block is also selected.
    const concave = [[a.x-12,a.y-12],[a.r+15,a.y-12],[a.r+15,a.y+30],[a.r+5,a.y+32],
      [a.r+15,a.y+45],[a.r+15,a.b+12],[a.x-12,a.b+12],[a.x-12,a.y-12]];
    await outline(concave,{shift:true});
    assert.equal(await selected(),"a,b,c","Shift adds the whole group through its nested card");
    // A lasso wholly within a card also selects (polygon-in-card containment); toggle the group once.
    await outline(rectangle(c.x+12,c.y+12,c.x+40,c.y+36),{shift:true});
    assert.equal(await selected(),"b","Shift removes the whole group without touching other cards");
    await outline(concave);
    assert.equal(await selected(),"a,c","ordinary lasso replaces selection");
    await sleep(420);
    assert.equal(getWriteCount(),priorWrites,"lasso doesn't persist edits");
  } finally {
    setFixture(snapshot,view);
    await command("Emulation.setDeviceMetricsOverride",metrics);
    await reload(snapshot.cards.find(card=>card.id==="a").text);
  }
  console.log("OK Chrome: freeform lasso, rotated intersections, contained frame card, group Shift toggles, cancellation and visible minimap control");
}
