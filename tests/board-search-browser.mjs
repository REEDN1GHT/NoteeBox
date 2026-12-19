import assert from "node:assert/strict";

export async function testSearch({ evaluate, command, until, saved, getBoard }) {
  const panel = ".bn-search";
  const viewport = ".board-viewport";
  const literal = JSON.stringify;
  const before = structuredClone(getBoard());
  const frame = before.frames.find(item => item.title && !item.title.includes('"'));
  const card = before.cards.find(item => item.text.trim() && !(before.lockedIds ?? []).includes(item.id));
  assert.ok(frame && card, "search fixture must have a named frame and an unlocked card");

  const key = async (code, modifiers) => {
    const letter = code.substring(3).toLowerCase();
    for (const type of ["rawKeyDown", "keyUp"]) {
      const result = await command("Input.dispatchKeyEvent", {
        type, code, key: letter, modifiers, windowsVirtualKeyCode: letter.toUpperCase().charCodeAt(0)
      });
      assert.ok(!result.error, "Chrome accepted " + code);
    }
  };
  const search = async () => {
    await evaluate("document.querySelector(" + literal(viewport) + ").focus({preventScroll:true})");
    await key("KeyF", 2);
    await until(() => evaluate("document.activeElement?.type === 'search' && document.activeElement?.closest('.bn-search') !== null"), "Ctrl+F focuses board search");
  };
  const edit = (selector, value, event = "input") =>
    "(() => {const e=document.querySelector(" + literal(selector) + ");e.value=" + literal(value) + ";e.dispatchEvent(new Event(" + literal(event) + ",{bubbles:true}));})()";
  const seek = term => evaluate(edit(panel + " input[type=search]", term));
  const selectHit = async (type, id) => {
    const key = literal([type, id]);
    const button = "Array.from(document.querySelectorAll('.bn-result')).find(b => b.dataset.key === " + literal(key) + ")";
    await until(() => evaluate("Boolean(" + button + ")"), "result for " + type);
    await evaluate(button + ".click()");
    assert.equal(await evaluate("Boolean(" + button + "?.querySelector('mark'))"), true);
    assert.equal(await evaluate("!document.querySelector('.bn-match').hidden"), true);
  };
  const close = () => evaluate("document.querySelector('.bn-head button').click()");
  const apply = "document.querySelector('.bn-replace button').click()";
  const undo = "document.querySelector(" + literal(viewport) + ").dispatchEvent(new KeyboardEvent('keydown',{key:'z',code:'KeyZ',ctrlKey:true,cancelable:true,bubbles:true}))";

  await search();
  await evaluate(edit(panel + " select", "frame", "change"));
  const oldCamera = await evaluate("document.querySelector('.board-layer').style.transform");
  await seek(frame.title);
  await selectHit("frame", frame.id);
  await until(() => evaluate("!document.querySelector('.board-viewport').classList.contains('is-navigating')"), "search camera settles");
  const marker = await evaluate("document.querySelector('.bn-match').getBoundingClientRect().toJSON()");
  const canvas = await evaluate("document.querySelector(" + literal(viewport) + ").getBoundingClientRect().toJSON()");
  assert.ok(Math.abs((marker.left + marker.right - canvas.left - canvas.right) / 2) < 3 &&
    Math.abs((marker.top + marker.bottom - canvas.top - canvas.bottom) / 2) < 3, "frame search centers the match");
  assert.ok(oldCamera || await evaluate("Boolean(document.querySelector('.board-layer').style.transform)"));
  assert.equal(getBoard().revision, before.revision, "search navigation does not write board content");

  await evaluate(edit(panel + " select", "all", "change"));
  await seek(card.text);
  await selectHit("card", card.id);
  const newText = "qa_replaced_$1";
  await evaluate(edit(".bn-replace input", newText));
  await saved(apply, "search replacement saves board content");
  assert.equal(getBoard().cards.find(item => item.id === card.id).text, newText, "replacement treats $1 literally");
  await close();
  await saved(undo, "undo search replacement saves original text");
  assert.equal(getBoard().cards.find(item => item.id === card.id).text, card.text);

  await search();
  await seek(card.text);
  await selectHit("card", card.id);
  await close();
  await saved("document.querySelector(" + literal(viewport) + ").dispatchEvent(new KeyboardEvent('keydown',{key:'L',code:'KeyL',ctrlKey:true,shiftKey:true,cancelable:true,bubbles:true}))", "lock search target");
  assert.ok(getBoard().lockedIds.includes(card.id));
  await search();
  await seek(card.text);
  await selectHit("card", card.id);
  await evaluate(edit(".bn-replace input", newText));
  const lockRevision = getBoard().revision;
  await evaluate(apply);
  assert.match(await evaluate("document.querySelector('.bn-status').textContent"), /Не удалось заменить|Cannot replace/);
  await new Promise(resolve => setTimeout(resolve, 420));
  assert.equal(getBoard().revision, lockRevision, "locked content is not changed or saved");
  await close();
  await saved(undo, "undo temporary search test lock");
  assert.deepEqual(getBoard().lockedIds ?? [], before.lockedIds ?? []);
  assert.deepEqual(getBoard().cards, before.cards);
  assert.deepEqual(getBoard().connections, before.connections);
  assert.deepEqual(getBoard().frames, before.frames);
  await evaluate("document.querySelector(" + literal(viewport) + ").dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',cancelable:true,bubbles:true}))");
  console.log("OK Chrome: Ctrl+F on board, frame centering, literal replacement, undo and locked-target guard");
}
