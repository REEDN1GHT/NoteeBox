// Invoke from tests/board-browser-smoke.mjs after fixture and evaluate/saved helpers are ready.
import assert from "node:assert/strict";
export async function testBoardMenu({evaluate,saved,until,getBoard}) {
  await evaluate(`Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
    async read(){if(window.deny)throw Error('denied'); return window.items||[];},
    async write(items){if(window.deny)throw Error('denied'); window.items=items;}
  }});
  window.openFor = id => (id ? handle(id) : q('.board-grid')).dispatchEvent(new MouseEvent('contextmenu',
    {button:2,clientX:340,clientY:120,bubbles:true,cancelable:true}));
  window.act = name => {
    const b=q('.board-command-menu [data-command="'+name+'"]');
    if(!b)throw Error('unavailable command: '+name);
    b.click();
  };
  window.viewportKey = (code,extra={})=>q('.board-viewport').dispatchEvent(new KeyboardEvent('keydown',
      {code,key:code.replace('Key','').toLowerCase(),bubbles:true,cancelable:true,...extra}));
  true`);
  try {
    await saved(`handle('a').click();
      q('[data-card=b]').dispatchEvent(new PointerEvent('pointerdown',{button:0,shiftKey:true,bubbles:true}));
      openFor('a'); act('group')`,"context group");
    await saved("openFor('b');act('duplicate')","context duplicate");
    let board=getBoard(), ids=board.cards.slice(3).map(c=>c.id);
    assert.deepEqual(board.groups.at(-1).members,ids);
    assert.ok(board.connections.some(e=>e.from===ids[0]&&e.to===ids[1]));
    assert.ok(board.cards.at(-2).x > board.cards[0].x);
    assert.equal(board.cards.at(-1).x-board.cards.at(-2).x,board.cards[1].x-board.cards[0].x);
    assert.equal(board.cards.at(-2).width,212);
    assert.equal(board.cards.at(-2).height,154);
    await saved("openFor(null);act('undo')","context undo");
    assert.equal(getBoard().cards.length,3);
    await evaluate("openFor('a');act('copy')");
    await until(()=>evaluate("window.items?.length===1"),"menu copy to isolated mock clipboard");
    await saved("openFor(null);act('paste')","context paste");
    board=getBoard(); assert.equal(board.cards.length,5); assert.equal(board.groups.length,2);
    const source=board.connections[0].style,offsetX=board.cards[3].x-board.cards[0].x,offsetY=board.cards[3].y-board.cards[0].y;
    assert.deepEqual(board.connections.at(-1).style,{...source,points:source.points.map(p=>({x:p.x+offsetX,y:p.y+offsetY}))});
    await saved("viewportKey('KeyZ',{ctrlKey:true})","undo context paste");
    await evaluate("window.deny=true;openFor('a');act('cut')");
    await until(()=>evaluate("q('.board-status').textContent.includes('Ctrl+X')"),"clipboard denial");
    assert.equal(getBoard().cards.length,3);
    await saved("window.deny=false; openFor('a');act('cut')","context cut");
    assert.deepEqual(getBoard().cards.map(c=>c.id),['c']); assert.deepEqual(getBoard().connections,[]);
    assert.deepEqual(getBoard().groups,[]);
    await saved("viewportKey('KeyZ',{ctrlKey:true})","undo group cut");
    await saved("openFor('b');act('lock')","context lock");
    assert.deepEqual(getBoard().lockedIds.slice().sort(),['a','b']);
    await evaluate("openFor('b')");
    assert.equal(await evaluate("Boolean(q('.board-command-menu [data-command=copy]')) && !q('.board-command-menu [data-command=remove]') && !q('.board-command-menu [data-command=cut]')"),true);
    await saved("act('unlock')","context unlock");
    await saved(`window.confirmOriginal=window.confirm;window.confirm=()=>true;
      openFor('a');act('remove');window.confirm=window.confirmOriginal`,"context group delete");
    assert.deepEqual(getBoard().cards.map(c=>c.id),['c']);
    assert.equal(getBoard().groups.length,0);
    await saved("viewportKey('KeyZ',{ctrlKey:true})","undo group delete");
    await saved("openFor('a');act('ungroup')","context ungroup");
    assert.deepEqual(getBoard().cards.map(c=>c.id),['a','b','c']); assert.equal(getBoard().connections.length,1);
    console.log("OK Chrome: board context duplicate/copy/paste groups with geometry and edges, atomic cut/delete+undo, locks, clipboard denial");
  } finally {await evaluate("delete navigator.clipboard; if(window.confirmOriginal)window.confirm=window.confirmOriginal; true");}
}
