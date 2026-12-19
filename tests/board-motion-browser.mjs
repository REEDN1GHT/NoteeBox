import assert from "node:assert/strict";

// Use real pointer capture, hit testing, animation frames and board persistence.
export async function testBoardMotion({evaluate,command,until,ready,helpers,sleep,getBoard,setFixture}) {
  const metrics = await evaluate("({width:innerWidth,height:innerHeight,deviceScaleFactor:devicePixelRatio,mobile:false})");
  const motion = value => command("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value}]});
  const center = selector => evaluate(`(()=>{const b=q('${selector}').getBoundingClientRect();
    return {x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2)};})()`);
  const mouse = async(type,pt,button="left",modifiers=0) => {
    const r=await command("Input.dispatchMouseEvent",{type,...pt,button,modifiers,clickCount:1,
      buttons:type==="mouseReleased" || button==="none" ? 0 : button==="right" ? 2 : 1});
    assert.ok(!r.error);
  };
  const key = (key,code,mods="") => evaluate(`q('.board-viewport').dispatchEvent(new KeyboardEvent('keydown',
    {key:'${key}',code:'${code}',bubbles:true,cancelable:true,${mods}}))`);
  const undo = async (label) => {
    const old=getBoard().revision;
    await key("z","KeyZ","ctrlKey:true");
    await until(()=>getBoard().revision>old,"undo "+label);
  };
  const settled=()=>until(()=>evaluate("!q('.board-viewport').classList.contains('is-navigating')"),"motion ended");
  const camera=()=>evaluate("q('.board-layer').style.transform");
  const count=()=>evaluate("document.querySelectorAll('.board-sticky').length");
  const fixture = {name:"Motion",revision:1,groups:[],lockedIds:["c"],strokes:[],connections:[],
    cards:[{id:"a",x:0,y:0,text:"Alpha",color:"mint",shape:"sticky"},
      {id:"b",x:380,y:0,text:"Beta",color:"blue",shape:"diamond",rotation:15},
      {id:"c",x:380,y:224,text:"Locked",color:"yellow",shape:"sticky"}],
    frames:[{id:"f",x:-50,y:-40,width:700,height:510,title:"Focus"}]};
  try {
    await command("Emulation.setDeviceMetricsOverride",{width:1380,height:940,deviceScaleFactor:1,mobile:false});
    await motion("no-preference");
    setFixture(fixture,{cx:300,cy:180,zoom:1,grid:true});
    await evaluate("location.reload();true"); await ready();await helpers();
    await until(()=>evaluate("q('[data-card=a] textarea').value==='Alpha'"),"motion fixture loaded");
    await key("1","Digit1","altKey:true"); await settled();
    await evaluate("handle('c').click()");
    assert.equal(await evaluate("q('.board-ports').hidden"),true);
    await evaluate("handle('a').click()");
    const top=await center(".board-port[data-side=top]");
    await mouse("mouseMoved",top,"none");
    await until(()=>evaluate("!q('.board-link-ghost').hidden"),"hover reveals the placement preview");
    assert.equal(await count(),3);
    await mouse("mousePressed",top);
    await mouse("mouseReleased",top);
    assert.equal(await count(),4);
    assert.equal(await evaluate("document.activeElement.matches('.board-note-text')"),true);
    await until(()=>getBoard().cards.length===4,"create linked note");
    const created = getBoard().cards.at(-1);
    assert.equal(created.text,"");
    assert.equal(created.color,"mint");
    assert.ok(created.y<0 && created.x===0);
    assert.deepEqual(getBoard().connections,[{from:"a",to:created.id,directed:true}]);
    await command("Input.dispatchKeyEvent",{type:"rawKeyDown",key:"z",code:"KeyZ",modifiers:2,windowsVirtualKeyCode:90});
    await command("Input.dispatchKeyEvent",{type:"keyUp",key:"z",code:"KeyZ",modifiers:2,windowsVirtualKeyCode:90});
    await until(()=>getBoard().cards.length===3,"undo from the empty editor");
    assert.equal(getBoard().cards.length,3);
    assert.equal(getBoard().connections.length,0);

    await evaluate("handle('a').click()");
    const port=await center(".board-port[data-side=right]"), target=await center("[data-card=b]");
    await mouse("mousePressed",port);
    await mouse("mouseMoved",target);
    assert.equal(await evaluate("q('[data-card=b]').classList.contains('is-link-target')"),true);
    await key("Escape","Escape");
    await mouse("mouseReleased",target);
    assert.equal(await evaluate("q('.board-link-preview').style.display"),"none");
    assert.equal(await evaluate("!!q('.is-link-target')"),false);
    const drag = async (start,end,button="left",mods=0) => {
      await mouse("mousePressed",start,button,mods);
      await mouse("mouseMoved",end,button,mods);
      await mouse("mouseReleased",end,button,mods);
    };
    await drag(port,await center("[data-card=c]"));
    await sleep(400);
    assert.equal(getBoard().connections.length,0,"cancel and lock prevent edits");
    await drag(port,target);
    await until(()=>getBoard().connections.length===1,"connect to existing shape");
    assert.equal(getBoard().connections[0].to,"b");
    assert.equal(getBoard().cards.length,3);
    await evaluate("handle('a').click()");
    await drag(port,target);
    await sleep(400);
    assert.equal(getBoard().connections.length,1,"repeated drag never toggles a link");
    const selectPair=async()=>{
      await evaluate("handle('a').click()");
      const b=await center("[data-card=b]");
      await mouse("mousePressed",b,"left",2);
      await mouse("mouseReleased",b,"left",2);
      assert.equal(await evaluate("document.querySelectorAll('.board-sticky.is-selected').length"),2);
      assert.equal(await evaluate("q('.board-ports').hidden"),true);
    };
    await selectPair();
    assert.equal(await evaluate("change('.board-arrange','top');!!q('[data-card=a]').style.translate"),true);
    await until(()=>getBoard().cards[0].y!==0,"alignment saved");
    assert.equal(await evaluate("q('[data-card=a]').style.translate"),"");
    await undo("animated alignment");
    await evaluate("q('.board-viewport').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
    await selectPair();
    const origin=await center("[data-card=a]");
    await drag(origin,{x:origin.x,y:origin.y+130},"left",1);
    await until(()=>getBoard().cards.length===5,"copy pair");
    assert.equal(getBoard().connections.length,2);
    assert.equal(getBoard().connections[1].from,getBoard().cards[3].id);
    assert.equal(getBoard().connections[1].to,getBoard().cards[4].id);
    await undo("copy pair and connector");
    await evaluate("handle('b').click()");
    await key("ArrowDown","ArrowDown","altKey:true");
    await until(()=>getBoard().cards.length===4,"keyboard duplicate");
    assert.equal(getBoard().cards.at(-1).rotation,15);
    await undo("keyboard duplicate");
    await settled();
    const a=await center("[data-card=a] textarea");
    await drag(a,{x:a.x,y:a.y+190},"left",1);
    await until(()=>getBoard().cards.length===4,"Alt drag");
    assert.equal(getBoard().cards.find(c=>c.id==="a").y,0);
    assert.equal(getBoard().cards.at(-1).text,"Alpha");
    await undo("Alt drag");
    await drag(a,{x:a.x+42,y:a.y+50});
    await until(()=>getBoard().cards[0].x!==0,"drag card by body");
    await undo("drag note");
    for (const clickCount of [1,2]) for (const type of ["mousePressed","mouseReleased"])
      await command("Input.dispatchMouseEvent",{type,...a,button:"left",buttons:type==="mousePressed"?1:0,clickCount});
    assert.equal(await evaluate("document.activeElement.matches('[data-card=a] textarea')"),true,"double click edits");
    await evaluate("document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}))");
    assert.equal(await evaluate("document.activeElement===q('.board-viewport')"),true);
    const start=await camera();
    await evaluate("change('.board-frame-picker','f')");
    await until(async()=>await camera()!==start,"frame moves");
    assert.equal(await evaluate("q('.board-viewport').classList.contains('is-navigating')"),true);
    await mouse("mousePressed",a,"right");
    await mouse("mouseMoved",{x:a.x+40,y:a.y+40},"right");
    await mouse("mouseReleased",{x:a.x+40,y:a.y+40},"right");
    const stopped=await camera();
    await sleep(370);
    assert.equal(await camera(),stopped,"right drag interrupts navigation");
    assert.equal(await evaluate("!!q('.board-command-menu:not([hidden])')"),false);
    await motion("reduce");
    await key("1","Digit1","altKey:true");
    assert.equal(await evaluate("q('.board-viewport').classList.contains('is-navigating')"),false);
    assert.equal(await evaluate("q('.board-ports').getAnimations({subtree:true}).length"),0);
    console.log("OK Chrome: link preview, quick create, Escape, locked targets, drag links, Alt copies, body drag, undo, camera interruption and reduced motion");
  } finally {
    await motion("no-preference");
    await command("Emulation.setDeviceMetricsOverride",metrics);
  }
}
