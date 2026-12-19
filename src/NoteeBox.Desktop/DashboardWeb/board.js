(() => {
  "use strict";

  const host = document.getElementById("board-page");
  if (!host) return;

  const copy = {
    en: {
      creationTools: "Board tools", undo: "Undo (Ctrl+Z)", viewTools: "Board view", selectionTools: "Selection", drawingTools: "Drawing", selectShort: "Select", drawShort: "Draw",
      lock: "Lock", unlock: "Unlock", locked: "Locked", layers: "Stacking order", front: "Bring to front", back: "Send to back",
      forward: "Bring forward one step", backward: "Send backward one step", frameList: "Go to frame", prevFrame: "Previous frame", nextFrame: "Next frame",
      penMode: "Drawing tool", marker: "Marker", erase: "Eraser: whole strokes", erasePart:"Eraser: parts", smartPen:"Shape recognition", elbow: "Right-angle arrow",
      shape: "Add a shape…", process: "Process", decision: "Decision", terminal: "Start/end", pencil: "Pencil",
      ink: "Pencil color", width: "Pencil width", undoInk: "Remove last stroke", edgeLabel: "Arrow label (optional)",
      drawingFull: "Drawing limit reached. Remove a stroke to continue.", caption: "Shape label",
      add: "Add sticky note", board: "Whiteboard", canvas: "Whiteboard canvas", color: "Sticky note color",
      yellow: "Yellow", rose: "Rose", mint: "Mint", lavender: "Lavender", blue: "Blue", paper: "Paper",
      note: "Sticky note", move: "Move sticky note", moveHint: "Use the arrow keys to move the sticky note.",
      write: "Write a sticky note…", remove: "Delete sticky note", confirm: "Delete this sticky note?",
      link: "Connect", selectTarget: "Select the destination. Connect the same pair in the same direction again to remove the arrow.",
      fit: "Fit", fitTitle: "Fit notes to canvas", zoomIn: "Zoom in", zoomOut: "Zoom out",
      marquee: "Select area", marqueeHint: "Drag over items to select them. You can also hold Shift while dragging.", selectionSize: "Selected",
      group: "Group", ungroup: "Ungroup", groupSize: "Group",
      arrange: "Align and distribute…", arrangeHint: "Each group is treated as one object.",
      left: "Align left", center: "Align horizontal centers", right: "Align right",
      top: "Align top", middle: "Align vertical centers", bottom: "Align bottom",
      distributeX: "Space evenly horizontally", distributeY: "Space evenly vertically",
      spacingShort: "Move the outer objects farther apart to leave room for equal spacing.",
      frame: "Frame", frameName: "Frame name", moveFrame: "Move frame with contents",
      resizeFrame: "Resize frame", removeFrame: "Remove frame", frameLimit: "This board has reached its frame limit.",
      frameKeyboard: "Drag or use the arrow keys.",
      addText: "Text", text: "Canvas text", writeText: "Write on the canvas…", removeText: "Delete text", confirmText: "Delete this text?",
      moveText: "Move text", moveTextHint: "Drag the text or use the arrow keys to move it.",
      empty: "Double-click the canvas to add a sticky note.", loading: "Loading board…", saving: "Saving…", saved: "Saved",
      loadFailed: "The board could not be loaded.", saveFailed: "The board could not be saved.",
      conflict: "The board changed in another tab. Reload to see that version.", retry: "Retry", reload: "Reload board",
      reloadConfirm: "Discard your unsaved edits and reload the board?", limit: "This board has reached its sticky note limit.",
    },
    ru: {
      creationTools: "Инструменты доски", undo: "Отменить действие (Ctrl+Z)", viewTools: "Вид доски", selectionTools: "Выделение", drawingTools: "Рисование", selectShort: "Выделить", drawShort: "Перо",
      lock: "Заблокировать", unlock: "Разблокировать", locked: "Заблокировано", layers: "Порядок слоёв", front: "На передний план", back: "На задний план",
      forward: "На слой выше", backward: "На слой ниже", frameList: "Перейти к фрейму", prevFrame: "Предыдущий фрейм", nextFrame: "Следующий фрейм",
      penMode: "Инструмент рисования", marker: "Маркер", erase: "Ластик: весь штрих", erasePart:"Ластик: часть штриха", smartPen:"Распознавание фигур", elbow: "Стрелка под прямым углом",
      shape: "Добавить фигуру…", process: "Процесс", decision: "Решение", terminal: "Начало/конец", pencil: "Карандаш",
      ink: "Цвет карандаша", width: "Толщина карандаша", undoInk: "Убрать последний штрих", edgeLabel: "Подпись стрелки (необязательно)",
      drawingFull: "Достигнут лимит рисунка. Удалите штрих, чтобы продолжить.", caption: "Подпись фигуры",
      add: "Добавить стикер", board: "Доска", canvas: "Полотно доски", color: "Цвет стикера",
      yellow: "Жёлтый", rose: "Розовый", mint: "Мятный", lavender: "Лавандовый", blue: "Голубой", paper: "Нейтральный",
      note: "Стикер", move: "Переместить стикер", moveHint: "Перетащите стикер или используйте стрелки на клавиатуре.",
      write: "Текст стикера…", remove: "Удалить стикер", confirm: "Удалить этот стикер?",
      link: "Связать", selectTarget: "Выберите, куда ведёт стрелка. Чтобы убрать её, соедините те же объекты в том же порядке.",
      fit: "Уместить", fitTitle: "Уместить стикеры на полотне", zoomIn: "Приблизить", zoomOut: "Отдалить",
      marquee: "Выделить рамкой", marqueeHint: "Обведите нужные объекты. Можно также перетащить мышь с зажатым Shift.", selectionSize: "Выделено",
      group: "Группировать", ungroup: "Разгруппировать", groupSize: "Группа",
      arrange: "Выровнять и распределить…", arrangeHint: "Каждая группа считается одним объектом.",
      left: "Выровнять по левому краю", center: "Выровнять по центрам горизонтали", right: "Выровнять по правому краю",
      top: "Выровнять по верхнему краю", middle: "Выровнять по центрам вертикали", bottom: "Выровнять по нижнему краю",
      distributeX: "Распределить по горизонтали", distributeY: "Распределить по вертикали",
      spacingShort: "Раздвиньте крайние объекты, чтобы поместились равные интервалы.",
      frame: "Фрейм", frameName: "Название фрейма", moveFrame: "Переместить фрейм с содержимым",
      resizeFrame: "Изменить размер фрейма", removeFrame: "Удалить фрейм", frameLimit: "Достигнут лимит фреймов на доске.",
      frameKeyboard: "Перетащите или используйте стрелки на клавиатуре.",
      addText: "Текст", text: "Текст на холсте", writeText: "Напишите на холсте…", removeText: "Удалить текст", confirmText: "Удалить этот текст?",
      moveText: "Переместить текст", moveTextHint: "Перетащите текст или используйте стрелки на клавиатуре.",
      empty: "Дважды нажмите на полотно, чтобы добавить стикер.", loading: "Загрузка доски…", saving: "Сохранение…", saved: "Сохранено",
      loadFailed: "Не удалось загрузить доску.", saveFailed: "Не удалось сохранить доску.",
      conflict: "Доску изменили в другой вкладке. Перезагрузите её, чтобы увидеть новую версию.", retry: "Повторить", reload: "Перезагрузить доску",
      reloadConfirm: "Сбросить несохранённые правки и перезагрузить доску?", limit: "Достигнут лимит стикеров на доске.",
    },
  };
  const colors = ["yellow", "rose", "mint", "lavender", "blue", "paper"];
  const arrowSteps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const geo = window.NoteeBoxGeometry;
  const cardWidth = 212;
  const cardHeight = 154;
  const cardLimit = 200;
  const edgeLimit = 600;
  const clipboardType = "application/x-noteebox-cards+json";
  const boardClipboard = window.NoteeBoxMenu.clipboard(clipboardType);
  let boardContextMenu;
  const contentKeys = ["cards", "connections", "strokes", "frames", "groups", "lockedIds", "kanban", "diagrams", "layers", "code", "images", "docs", "slides", "tables", "charts", "widgets", "comments", "templates"];
  const coordinateLimit = 100000;
  const minZoom = .01;
  const maxZoom = 40;
  const navCopy = {
    en: {lasso:"Lasso", lassoHint:"Lasso · drag a freehand outline; Shift adds or removes", snap:"Snap to grid", hand:"Hand", pin:"Pin toolbar", views:"View options", center:"Zoom to selection", reset:"Actual size", grid:"Show grid", full:"Full screen", close:"Close", map:"Minimap", shortcuts:"Keyboard shortcuts", redo:"Redo", all:"All tools", search:"Find a tool", previous:"Move up", next:"Move down", favorite:"Favorite", prefs:"Toolbar settings", actions:"Editing", navigation:"Navigation", tools:"Tools", none:"No matches", pan:"Pan canvas", zoom:"Zoom at pointer"},
    ru: {lasso:"Лассо", lassoHint:"Лассо · обведите объекты, Shift добавляет или исключает", snap:"Привязка к сетке", hand:"Рука", pin:"Закрепить панель", views:"Настройки вида", center:"Приблизить выделенное", reset:"Масштаб 100%", grid:"Показать сетку", full:"Полный экран", close:"Закрыть", map:"Мини-карта", shortcuts:"Горячие клавиши", redo:"Повторить действие", all:"Все инструменты", search:"Найти инструмент", previous:"Переместить выше", next:"Переместить ниже", favorite:"Избранное", prefs:"Настройки панели", actions:"Редактирование", navigation:"Навигация", tools:"Инструменты", none:"Ничего не найдено", pan:"Переместить холст", zoom:"Масштаб к курсору"}
  };
  const views = new Map(), pendingViews = new Map();
  let hand = false, spacePan = false, gridVisible = true, viewSerial = 0, minimapFrame = 0;
  let previousSize, mapCache;
  function preference(key, fallback) {
    try { return JSON.parse(localStorage.getItem("noteebox.board." + key)) ?? fallback; } catch { return fallback; }
  }
  function savePreference(key, value) {
    try { localStorage.setItem("noteebox.board." + key, JSON.stringify(value)); } catch {}
  }
  const models = new Map();
  const cardElements = new Map();
  const frameElements = new Map();
  const frameLimit = 40, minFrameWidth = 160, minFrameHeight = 120, maxFrameSize = 4000;
  const camera = { x: 0, y: 0, zoom: 1 };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let flight, layoutMotion;
  let state;
  let strings;
  let ui;
  let selected, selectedIds = new Set();
  let marqueeMode = false, marqueeDrag;
  let lassoMode = false, lassoDrag;
  let linking;
  let move;
  let pan;
  let shown = false;
  let pencil = false, drawing;
  const strokeLimit = 256, pointLimit = 40000, perStroke = 4096;
  function svg(tag, attributes = {}) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k,v] of Object.entries(attributes)) node.setAttribute(k, v);
    return node;
  }

  function element(tag, className, label) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (label) node.textContent = label;
    return node;
  }

  function button(label, action, className = "board-button") {
    const node = element("button", className, label);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  }

  function iconButton(label, path, action, className = "board-icon") {
    const node = button("", action, className);
    node.setAttribute("aria-label", label);
    node.title = label;
    node.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
    return node;
  }

  function build() {
    const lang = document.documentElement.lang === "ru" ? "ru" : "en";
    strings = {...copy[lang], ...navCopy[lang]};
    const status = element("div", "board-status");
    status.setAttribute("role", "status");
    const stateLabel = element("span");
    const retry = button(strings.retry, recover, "board-button board-retry");
    retry.hidden = true;
    status.append(stateLabel, retry);

    const dock = element("div", "board-dock");
    const creation = element("div", "board-creation");
    const toggle = iconButton(strings.creationTools, "M5 6h14M5 12h14M5 18h14", () => expandDock(creation.inert), "board-icon board-dock-toggle");
    toggle.setAttribute("aria-controls", "board-creation");
    creation.id = "board-creation";
    creation.setAttribute("role", "group");
    creation.setAttribute("aria-label", strings.creationTools);
    let pinned = preference("pinned", false) === true;
    function expandDock(open) {
      open = open || pinned;
      if (!open) ui?.workspaces.closeTools();
      creation.inert = !open;
      dock.classList.toggle("is-collapsed", !open);
      toggle.setAttribute("aria-expanded", String(open));
    }
    const hover = matchMedia("(hover: hover)");
    dock.addEventListener("pointerenter", event => { if (hover.matches && event.pointerType === "mouse") expandDock(true); });
    toggle.addEventListener("pointerenter", event => { if (hover.matches && event.pointerType === "mouse") expandDock(true); });
    dock.addEventListener("pointerleave", event => {
      if (hover.matches && event.pointerType === "mouse" && !creation.contains(document.activeElement) && !ui?.workspaces.toolsOpen()) expandDock(false);
    });
    dock.addEventListener("focusout", event => { if (!dock.contains(event.relatedTarget) && !dock.matches(":hover")) expandDock(false); });
    dock.addEventListener("keydown", event => {
      if (event.key === "Escape" && !event.defaultPrevented && !creation.inert) { event.stopPropagation(); expandDock(false); toggle.focus(); }
    });
    function toolButton(label, path, action, primary = false) {
      const node = iconButton(label, path, () => {
        if (hand && ui?.handTool !== node) setHand(false);
        if (lassoMode && ui?.lassoButton !== node) setLassoMode(false);
        action();
        if (dock.contains(document.activeElement)) ui.viewport.focus({preventScroll: true});
        expandDock(false);
      }, "board-button board-tool" + (primary ? " board-primary" : ""));
      node.removeAttribute("title");
      node.append(element("span", "board-tool-hint", label));
      node.lastElementChild.setAttribute("aria-hidden", "true");
      return node;
    }
    const add = toolButton(strings.add, "M12 5v14M5 12h14", () => addCard(), true);
    const addText = toolButton(strings.addText, "M5 7V5h14v2M12 5v14m-3 0h6", () => addCard(undefined, "text"));
    const addFrameButton = toolButton(strings.frame, "M5 9V5h4m6 0h4v4m0 6v4h-4m-6 0H5v-4", addFrame);
    const marqueeButton = toolButton(strings.marquee, "M5 9V5h4m6 0h4v4m0 6v4h-4m-6 0H5v-4m5-5 5 2-3 1-1 3z", () => setMarqueeMode(!marqueeMode), false, strings.selectShort);
    marqueeButton.setAttribute("aria-pressed", "false");
    const lassoButton = toolButton(strings.lasso, "M15 17c5-1 7-5 5-9s-8-4-12-2c-5 2-6 7-3 10s8 1 7-1c-1-2-4 0-5 3-1 2 0 3 2 3h4", () => setLassoMode(!lassoMode));
    lassoButton.setAttribute("aria-pressed","false");
    lassoButton.lastElementChild.textContent = strings.lassoHint;
    const selectionCount = element("output", "board-selection-count");
    selectionCount.hidden = true;
    const groupButton = button(strings.group, groupSelection);
    const ungroupButton = button(strings.ungroup, ungroupSelection);
    groupButton.hidden = ungroupButton.hidden = true;
    const lockButton = button(strings.lock, () => {
      if (!state?.ready || state.loading || !selectedIds.size) return;
      toggleLocks([...selectedIds]); focusSelectedHandle();
    });
    const layers = element("select", "board-color board-stack");
    layers.setAttribute("aria-label", strings.layers);
    for (const action of ["", "front", "forward", "backward", "back"]) {
      const o = element("option", "", strings[action || "layers"]); o.value = action; layers.append(o);
    }
    layers.addEventListener("change", () => { const action = layers.value; layers.value = ""; if (action) reorderCards(action); });
    const arrange = element("select", "board-color board-arrange");
    arrange.hidden = true;
    arrange.title = strings.arrangeHint;
    arrange.setAttribute("aria-label", strings.arrange);
    const distributeOptions = [];
    for (const action of ["", "left", "center", "right", "top", "middle", "bottom", "distributeX", "distributeY"]) {
      const o = element("option", "", strings[action || "arrange"]);
      o.value = action;
      if (action.startsWith("distribute")) distributeOptions.push(o);
      arrange.append(o);
    }
    arrange.addEventListener("change", () => {
      const action = arrange.value;
      arrange.value = "";
      if (action) arrangeSelection(action);
    });
    const arrangeHint = element("p", "board-tip");
    arrangeHint.hidden = true;
    arrangeHint.setAttribute("role", "status");
    const shapeButtons = Object.entries({process: "M4 6h16v12H4z", decision: "m12 4 8 8-8 8-8-8z", terminal: "M8 7h8a5 5 0 0 1 0 10H8A5 5 0 0 1 8 7Z"})
      .map(([kind, path]) => toolButton(strings[kind], path, () => addCard(undefined, kind)));
    const ru = document.documentElement.lang === "ru";
    const chooseShape = geo.shapePicker(host, kind => addCard(undefined, kind));
    const shapeLibrary = toolButton(ru ? "Фигуры" : "Shapes", "M3 5h8v8H3zm9 10 5-7 5 7z", chooseShape);
    const geometryReadout = element("output", "board-geometry-readout");
    const stickyDialog=buildStickyDialog(host,ru);
    const geometryDialog=buildGeometryDialog(host,ru);
    const bulkDialog=buildBulkDialog(host,ru);
    const frameDialog=buildFrameDialog(host,ru);
    const geometryEdit=button(ru?"Координаты":"Position",()=>geometryDialog.open(state.cards.find(c=>c.id===selected)));
    const shapeType = element("select","board-color board-shape-type");
    shapeType.setAttribute("aria-label", ru ? "Тип фигуры" : "Shape type");
    const stickyOption = element("option","",strings.note);
    stickyOption.value="sticky";
    shapeType.append(stickyOption);
    for (const kind of geo.shapeKinds) { const opt=element("option","",geo.shapeName(kind,ru?"ru":"en")); opt.value=kind; shapeType.append(opt); }
    shapeType.addEventListener("change",()=>{
      const card=state.cards.find(c=>c.id===selected); if(!card||isLocked(card.id)||!["sticky",...geo.shapeKinds].includes(shapeType.value)||card.shape==="image"||card.shape==="symbol")return;
      card.shape=shapeType.value;
      if(card.shape==="circle"||card.shape==="square"){ const b=geo.box(card);card.width=card.height=Math.max(b.width,b.height); }
      drawCards(); changed(); focusSelectedHandle();
    });
    const pen = toolButton(strings.pencil, "m5 16 10-10 3 3L8 19H5zm8-8 3 3", () => setPencil(!pencil), false, strings.drawShort);
    const ink = element("input", "board-ink"); ink.type = "color"; ink.value = "#6757db";
    ink.setAttribute("aria-label", strings.ink); ink.title = strings.ink;
    const width = element("select", "board-color"); width.setAttribute("aria-label", strings.width);
    for (const n of [2,4,8,12]) { const o=element("option", "", n+" px"); o.value=n; width.append(o); }
    width.value = "4";
    const undoInk = button(strings.undoInk, () => {
      if (!state?.ready || state.loading || drawing || !state.strokes.length) return;
      state.strokes.pop(); drawInk(); changed();
    });
    const penMode = element("select", "board-color");
    penMode.setAttribute("aria-label", strings.penMode);
    const eraseIndicator=element("span","board-erase-preview");eraseIndicator.hidden=true;
    for (const kind of ["pencil", "marker", "erase", "erasePart", ...(window.NoteeBoxInkRecognition?["smartPen"]:[])]) {
      const o = element("option", "", strings[kind]); o.value = kind; penMode.append(o);
    }
    penMode.addEventListener("change", () => {
      cancelInk();
      width.value = penMode.value === "marker" ? "12" : "4";
      sync(state);
    });
    const eraseSize=element("select","board-color");eraseSize.setAttribute("aria-label",ru?"Диаметр ластика":"Eraser diameter");
    for(const n of [12,24,40,64]){const opt=element("option","",n+" px");opt.value=n;eraseSize.append(opt);}
    eraseSize.value="24";
    const penTools = element("div", "board-pencil-tools board-context");
    penTools.setAttribute("role", "group");
    penTools.setAttribute("aria-label", strings.drawingTools);
    penTools.hidden = true;
    penTools.append(element("span", "board-context-label", strings.drawingTools), penMode, ink, width, eraseSize, undoInk);
    const selection = element("div", "board-selection");
    const color = element("select", "board-color");
    color.setAttribute("aria-label", strings.color);
    for (const name of colors) {
      const option = element("option", "", strings[name]);
      option.value = name;
      color.append(option);
    }
    color.addEventListener("change", () => {
      const note = state.cards.find(item => item.id === selected);
      if (!note || isLocked(note.id)) return;
      note.color = color.value;
      cardElements.get(note.id).dataset.color = note.color;
      changed();
    });
    const link = button(strings.link, () => {
      if (isLocked(selected)) return;
      linking = linking ? undefined : selected;
      updateSelection();
    });
    link.setAttribute("aria-pressed", "false");
    const remove = iconButton(strings.remove, "M4 7h16M9 7V4h6v3m2 0-1 13H8L7 7m3 4v5m4-5v5", removeCard);
    const edgeLabel = element("input", "board-color"); edgeLabel.maxLength = 80;
    edgeLabel.placeholder = strings.edgeLabel; edgeLabel.setAttribute("aria-label", strings.edgeLabel);
    const elbow = element("label", "board-elbow");
    const elbowCheck = element("input"); elbowCheck.type = "checkbox";
    elbow.append(elbowCheck, document.createTextNode(strings.elbow));
    selection.append(geometryReadout, geometryEdit, shapeType, color, link, edgeLabel, elbow, remove);
    const zoomOut = iconButton(strings.zoomOut, "M6 12h12", () => zoomStep(1 / 1.2));
    const scale = element("output", "board-scale");
    const zoomIn = iconButton(strings.zoomIn, "M6 12h12m-6-6v12", () => zoomStep(1.2));
    const fit = button(strings.fit, fitCards);
    fit.title = strings.fitTitle;
    const tools = element("div", "board-tools");
    const frameNav = element("div", "board-frame-nav");
    const framePicker = element("select", "board-color board-frame-picker");
    framePicker.setAttribute("aria-label", strings.frameList);
    const prevFrame = iconButton(strings.prevFrame, "m14 6-6 6 6 6", () => stepFrame(-1));
    const nextFrame = iconButton(strings.nextFrame, "m10 6 6 6-6 6", () => stepFrame(1));
    framePicker.addEventListener("change", () => visitFrame(framePicker.value));
    frameNav.append(prevFrame, framePicker, nextFrame);
    const handTool = toolButton(strings.hand, "M8 13V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v6c0 4-2 7-6 7h-1c-2 0-3.5-1-5-3l-3.8-5a1.5 1.5 0 0 1 2.2-2z", () => setHand(!hand));
    handTool.setAttribute("aria-pressed", "false");
    const undo = toolButton(strings.undo, "M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-2", undoBoard);
    const redo = toolButton(strings.redo, "m15 5 5 5-5 5m5-5H10a5 5 0 0 0 0 10h2", () => undoBoard(true));
    const keyHints = new Map([[marqueeButton,"V"],[handTool,"H"],[add,"N"],[addText,"T"],[shapeButtons[0],"R"],[shapeLibrary,"S"],[addFrameButton,"F"],[pen,"P"],[undo,"Ctrl+Z"],[redo,"Ctrl+Shift+Z"]]);
    const mainTools = [marqueeButton, handTool, add, addText, ...shapeButtons, addFrameButton, pen, undo, redo, shapeLibrary, lassoButton];
    for (const [tool, key] of keyHints) tool.lastElementChild.textContent = tool.getAttribute("aria-label") + " · " + key;
    creation.append(undo, redo);
    dock.append(toggle, creation);
    expandDock(true);
    const zoom = element("div", "board-zoom");
    const mapButton = iconButton(strings.map, "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15m6-12v15", toggleMap, "board-icon board-toggle-map");
    mapButton.title = strings.map + " · M";
    mapButton.setAttribute("aria-controls","board-minimap");
    zoom.append(zoomOut, scale, zoomIn, fit, mapButton);
    tools.setAttribute("role", "group");
    tools.setAttribute("aria-label", strings.viewTools);
    const viewButton = iconButton(strings.views, "M4 7h8m4 0h4M4 17h3m4 0h9M12 4v6m-5 4v6", () => { refreshMenu(); viewDialog.showModal(); });
    tools.append(frameNav, zoom, viewButton);
    const pin = button(strings.pin, () => {
      pinned = !pinned; savePreference("pinned", pinned); pin.setAttribute("aria-pressed", String(pinned)); expandDock(true);
    });
    pin.setAttribute("aria-pressed", String(pinned));
    const contextual = element("div", "board-context board-object-tools");
    contextual.setAttribute("role", "group");
    contextual.setAttribute("aria-label", strings.selectionTools);
    contextual.hidden = true;
    contextual.append(element("span", "board-context-label", strings.selectionTools),
      selectionCount, selection, groupButton, ungroupButton, arrange, lockButton, layers);

    const viewport = element("div", "board-viewport");
    viewport.tabIndex = 0;
    viewport.setAttribute("role", "region");
    viewport.setAttribute("aria-label", strings.canvas);
    const grid = element("div", "board-grid");
    const layer = element("div", "board-layer");
    const lines = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    lines.setAttribute("class", "board-lines");
    lines.setAttribute("aria-hidden", "true");
    const framesLayer = element("div", "board-frames");
    const inkLayer = svg("svg", {class:"board-ink-layer", "aria-hidden":"true"});
    const hit = element("div", "board-draw-surface");
    hit.append(eraseIndicator);
    hit.addEventListener("pointerdown", beginInk); hit.addEventListener("pointermove", moveInk);
    hit.addEventListener("pointerleave",()=>eraseIndicator.hidden=true);
    hit.addEventListener("pointerup", e => endInk(e, true));
    for (const name of ["pointercancel","lostpointercapture"]) hit.addEventListener(name, e => endInk(e, false));
    const cardsLayer = element("div", "board-cards-layer");
    const commentLayer=element("div","board-comment-pins");
    const snapGuides=element("div","board-snap-guides");
    layer.append(framesLayer, lines, cardsLayer, inkLayer,commentLayer,snapGuides);
    const empty = element("div", "board-empty");
    const emptyText = element("p");
    const emptyIcon = svg("svg", {class: "board-empty-icon", viewBox: "0 0 24 24", "aria-hidden": "true"});
    emptyIcon.append(svg("path", {d: "M5 9V5h4m6 0h4v4m0 6v4h-4m-6 0H5v-4m7-6v6m-3-3h6"}));
    empty.append(emptyIcon, emptyText);
    const marqueeBox = element("div", "board-marquee-box");
    marqueeBox.hidden = true;
    marqueeBox.setAttribute("aria-hidden", "true");
    const lassoOverlay = svg("svg",{class:"board-lasso-overlay","aria-hidden":"true",hidden:""});
    lassoOverlay.append(svg("path",{"fill-rule":"evenodd"}));
    viewport.append(grid, layer, empty, hit, marqueeBox, lassoOverlay);

    const tip = element("p", "board-tip", strings.selectTarget);
    tip.hidden = true;
    tip.setAttribute("role", "status");
    grid.addEventListener("pointerdown", event => {
      if (event.shiftKey || marqueeMode) startMarquee(event);
      else startPan(event);
    });
    grid.addEventListener("dblclick", event => {
      if (event.shiftKey || marqueeMode || lassoMode || hand || spacePan) return;
      const bounds = viewport.getBoundingClientRect();
      addCard({ x: event.clientX - bounds.left, y: event.clientY - bounds.top });
    });
    let rightPress, suppressMenu = false;
    viewport.addEventListener("pointerdown", event => {
      stopFlight();
      finishLayout();
      suppressMenu = false;
      if (drawing || move || marqueeDrag || lassoDrag || pan || ui.quick.active) return;
      if (event.button === 2 && event.pointerType === "mouse") {
        rightPress = {id:event.pointerId, x:event.clientX, y:event.clientY};
        return;
      }
      const panOver = event.button === 1 || event.button === 0 && (spacePan || hand);
      if (!panOver && !(lassoMode && event.button===0)) return;
      event.preventDefault();
      event.stopPropagation();
      if (panOver) startPan(event, true); else startLasso(event);
    }, true);
    for (const type of ["mousedown", "auxclick"])
      viewport.addEventListener(type, event => { if (event.button === 1) event.preventDefault(); });
    viewport.addEventListener("pointermove", event => {
      if (rightPress?.id === event.pointerId) {
        if (!(event.buttons & 2)) { rightPress = undefined; return; }
        if (Math.hypot(event.clientX-rightPress.x, event.clientY-rightPress.y) < 5) return;
        boardContextMenu.close(false);
        suppressMenu = true;
        startPan(event, true);
        pan.left = rightPress.x;
        pan.top = rightPress.y;
        rightPress = undefined;
      }
      if (lassoDrag?.pointerId === event.pointerId) { traceLasso(event); return; }
      if (marqueeDrag?.pointerId === event.pointerId) { updateMarquee(event); return; }
      if (pan?.pointerId !== event.pointerId) return;
      camera.x = pan.x + event.clientX - pan.left;
      camera.y = pan.y + event.clientY - pan.top;
      paintCamera();
    });
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
      viewport.addEventListener(name, event => {
        if (rightPress?.id === event.pointerId) rightPress = undefined;
        if (lassoDrag?.pointerId === event.pointerId) {
          if (name === "pointerup") traceLasso(event,true);
          stopLasso(name === "pointerup");
        }
        if (marqueeDrag?.pointerId === event.pointerId) {
          if (name === "pointerup") updateMarquee(event);
          stopMarquee(name === "pointerup");
        }
        if (pan?.pointerId === event.pointerId) { pan = undefined; viewport.classList.remove("is-panning"); }
      });
    viewport.addEventListener("wheel", event => {
      if (!event.deltaY) return;
      event.preventDefault();
      if (pan || drawing || move || marqueeDrag || lassoDrag || ui.quick.active || viewport.inert) return;
      ui.quick.clear();
      const box = viewport.getBoundingClientRect();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientHeight : 1;
      const delta = Math.min(200, Math.max(-200, event.deltaY * unit));
      zoomAt(camera.zoom * Math.exp(-delta * .003), event.clientX - box.left, event.clientY - box.top);
    }, { passive: false });
    viewport.addEventListener("keydown", event => {
      const step = !lassoDrag && event.target === viewport && !event.ctrlKey && !event.metaKey && arrowSteps[event.key];
      if (!step) return;
      event.preventDefault();
      camera.x -= step[0] * 36;
      camera.y -= step[1] * 36;
      paintCamera();
    });

    viewport.addEventListener("contextmenu", event => {
      if (suppressMenu && (event.clientX || event.clientY)) {
        suppressMenu = false;
        event.preventDefault();
      }
    });
    boardContextMenu = window.NoteeBoxMenu.attach(viewport, {resolve:boardCommands});
    host.addEventListener("copy", copySelection);
    host.addEventListener("cut", e=>{ if (canEditBoard() && !selectionLocked() && copySelection(e)) deleteSelected(false); });
    host.addEventListener("paste", pasteSelection);
    host.addEventListener("keydown", event => {
      if (event.defaultPrevented) return;
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && (event.code === "KeyZ" || event.key.toLowerCase() === "z") && !textEntry(event.target)) {
        event.preventDefault();
        if (!event.repeat) undoBoard();
        return;
      }
      if (event.key === "Escape" && lassoMode) {
        event.preventDefault();
        if (lassoDrag) stopLasso(false); else setLassoMode(false);
        return;
      }
      if (event.key !== "Escape" || !(selectedIds.size || marqueeDrag || marqueeMode || linking || pencil)) return;
      event.preventDefault();
      stopMarquee(false);
      setLassoMode(false);
      if (pencil) setPencil(false);
      linking = undefined;
      selectCard(undefined);
    });
    const workspace = element("div", "board-workspace");
    const {viewDialog, helpDialog, catalogDialog, map, showCatalog, showHelp, refreshMenu} = buildNavigation(workspace, pin, mainTools, keyHints);
    mapButton.setAttribute("aria-pressed",String(!map.hidden));
    const controls = element("div", "board-overlays");
    const navigation = element("div", "board-bottom");
    navigation.append(status, tools);
    controls.append(tip, arrangeHint, contextual, penTools, navigation);
    controls.prepend(map);
    workspace.append(viewport, dock, controls, viewDialog, helpDialog, catalogDialog);
    host.append(workspace);
    host.setAttribute("aria-label", strings.board);
    const find = window.NoteeBoxNavigation.attach({controls:tools, workspace, viewport, getModel:()=>state, isVisible:card=>!isLayerHidden(card.id), getCamera:()=>camera,
      center(x,y){flyTo({x:viewport.clientWidth/2-x*camera.zoom,y:viewport.clientHeight/2-y*camera.zoom,zoom:camera.zoom});},
      choose:(kind,id)=>{
        if(kind==="card"||kind==="stickyTag") selectCard(id);
        else if(kind==="task") ui.workspaces.openTask(id);
        else if(kind==="comment"||kind==="commentFile")ui.workspaces.openTool("comments");
        else if(kind==="imageFile")ui.workspaces.openTool("images");
        else selectCard(undefined);
      }, replace: replaceSearchText});
    sizeObserver.observe(viewport);
    ui = { find, stickyDialog, snapGuides, commentLayer, bulkDialog, frameDialog, geometryReadout, geometryDialog, geometryEdit, shapeType, shapeLibrary, chooseShape, handTool, redo, workspace, map, mapButton, lassoButton, lassoOverlay, showCatalog, showHelp, refreshMenu, contextual, emptyText, lockButton, layers, frameNav, framePicker, prevFrame, nextFrame, cardsLayer, elbow, elbowCheck, shapeButtons, undo, expandDock, pen, penMode, penTools, ink, width, undoInk, eraseSize, eraseIndicator, hit, inkLayer, edgeLabel, stateLabel, retry, add, addText, addFrameButton, framesLayer, marqueeBox, marqueeButton, selectionCount, groupButton, ungroupButton, arrange, arrangeHint, distributeOptions, selection, color, link, remove, zoomOut, scale, zoomIn, viewport, grid, layer, lines, empty, tip };
    ui.quick = buildQuickLinks(layer,ru);
    ui.workspaces = window.NoteeBoxWorkspaces.mount(host,{canvas:workspace, viewport, controls, creation, lang:document.documentElement.lang,
      folderButton:(label,path)=>{
        const node=iconButton(label,path,()=>{},"board-button board-tool board-folder");
        node.removeAttribute("title");
        node.append(element("span","board-tool-hint",label));
        node.lastElementChild.setAttribute("aria-hidden","true");return node;
      }, collapse:()=>expandDock(false),
      drawing:kind=>{penMode.value=kind;penMode.dispatchEvent(new Event("change"));setPencil(true);},
      selectTools:[marqueeButton,lassoButton,handTool], stickyTool:add, textTool:addText, shapeTools:[shapeLibrary,...shapeButtons], frameTool:addFrameButton,
      drawingModes:[...penMode.options].map(o=>[o.value,o.textContent]), showCatalog, showHelp, showView:()=>viewButton.click(), minimap:mapButton, searchBoard:()=>ui.find.search(), linkTool:link,
      getData:key=>state?.[key]??null, commit:commitWorkspace, getCards:()=>state?.cards??[], getGroups:()=>state?.groups??[],
      getSelection:()=>selectedIds, select:ids=>selectCards(new Set(ids)), getCanvas:visibleCanvas, insertTemplate, insertImage, insertSymbol, insertRows, getSelectionTemplate, bulk:bulkDialog, framePresets:frameDialog, getPoint:canvasCenter, cameraOptions:cameraSettings(), editTextStyle, editShapeStyle, editConnector,
      retry:recover,retryText:strings.retry, leaveCanvas(){stopFlight();ui.quick.clear();ui.find.close();boardContextMenu?.close(false);stopMarquee(false);setLassoMode(false);setPencil(false);setHand(false);}
    });
  }


  let customGrid=null, cameraBookmarks=[], snapToObjects=preference("snap-to-objects",false)===true;
  let snapToGrid = preference("snap-to-grid", false) === true;
  // Integral world units keep geometry, camera and the rendered dot lattice in agreement.
  function gridStep(zoom) {
    let step = customGrid?.step ?? 24;
    while (step * zoom < 8) step *= 4;
    while (step * zoom > 64 && step > 1) step = Math.max(1, Math.round(step / 4));
    return step;
  }
  function snapOffset(start, delta, step) {
    return Math.round((start + delta) / step) * step - start;
  }

  function updateHand() {
    ui.handTool.setAttribute("aria-pressed", String(hand));
    ui.viewport.classList.toggle("using-hand", hand || spacePan);
  }

  function setHand(value) {
    if (value) {
      stopMarquee(false);
      if (pencil) setPencil(false);
      linking = undefined;
    }
    hand = value;
    updateHand();
  }

  function validView(v) {
    return v && [v.cx, v.cy, v.zoom].every(Number.isFinite) && Math.abs(v.cx) <= 1e9 && Math.abs(v.cy) <= 1e9 && v.zoom >= minZoom && v.zoom <= maxZoom;
  }

  function applyView(v) {
    customGrid=v.gridStyle??null;cameraBookmarks=v.bookmarks??[];
    gridVisible = v.grid !== false && customGrid?.mode!=="none";
    ui.grid.classList.toggle("no-grid", !gridVisible);
    Object.assign(camera, {zoom:v.zoom, x:ui.viewport.clientWidth/2 - v.cx*v.zoom, y:ui.viewport.clientHeight/2 - v.cy*v.zoom});
    paintCamera(false);
  }

  function initialView(model, remote = false) {
    const saved = views.get(model.id) ?? preference("view."+model.id, null);
    if (validView(saved)) applyView(saved);
    else {
      gridVisible = true;customGrid=null;cameraBookmarks=[];
      ui.grid.classList.remove("no-grid");
      fitCards(false);
    }
    if (!remote || pendingViews.has(model.id)) return;
    const generation = viewSerial;
    void fetch(endpoint(model)+"/view", {cache:"no-store"}).then(async response => {
      if (!response.ok) return;
      const view = await response.json();
      if (!shown || state !== model || generation !== viewSerial || !validView(view)) return;
      views.set(model.id, view);
      savePreference("view."+model.id, view);
      applyView(view);
    }).catch(() => {});
  }

  function rememberView() {
    if (!shown || !state?.ready || state.loading || !previousSize?.w || !previousSize.h) return;
    ++viewSerial;
    const id = state.id, zoom = camera.zoom;
    const view = {cx:(previousSize.w/2 - camera.x)/zoom, cy:(previousSize.h/2-camera.y)/zoom, zoom, grid:gridVisible,gridStyle:customGrid,bookmarks:cameraBookmarks.length?cameraBookmarks:null};
    if (!validView(view)) return;
    views.set(id, view);
    const entry = pendingViews.get(id) ?? {busy:false};
    clearTimeout(entry.timer);
    entry.value = view;
    entry.timer = setTimeout(() => flushView(id), 280);
    pendingViews.set(id, entry);
  }

  async function flushView(id) {
    const entry = pendingViews.get(id);
    if (!entry || entry.busy || !entry.value) return;
    clearTimeout(entry.timer);
    const view = entry.value;
    entry.busy = true; entry.value = undefined;
    savePreference("view."+id, view);
    try {
      await fetch(endpoint({id}) + "/view", {method:"PUT",keepalive:true,
        headers:{"Content-Type":"application/json","X-Notes-Request":"1"}, body:JSON.stringify(view)});
    } catch { /* The same-origin fallback remains usable without the desktop endpoint. */ }
    finally {
      entry.busy = false;
      if (entry.value) void flushView(id); else pendingViews.delete(id);
    }
  }

  function centerSelection() {
    const cards = state.cards.filter(card => selectedIds.has(card.id));
    if (!cards.length) return;
    const [left,top,right,bottom] = extent(cards.map(card=>{const b=geo.bounds(card);return [b.x,b.y,b.right,b.bottom];}));
    const {clientWidth:w,clientHeight:h} = ui.viewport;
    const zoom = Math.max(minZoom, Math.min(maxZoom,(w-40)/(right-left || 1),(h-40)/(bottom-top || 1)));
    flyTo({zoom,x:w/2 - (left+right)*zoom/2,y:h/2 - (top+bottom)*zoom/2});
  }

  function extent(items) {
    let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
    for (const [x0,y0,x1,y1] of items) {l=Math.min(l,x0);t=Math.min(t,y0);r=Math.max(r,x1);b=Math.max(b,y1);}
    return [l,t,r,b];
  }

  function toggleGrid() {
    gridVisible = !gridVisible;
    if(gridVisible && customGrid?.mode==="none")customGrid={...customGrid,mode:"dots"};
    paintCamera();
  }
  function cameraSettings() {
    return {getGrid:()=>customGrid,getBookmarks:()=>cameraBookmarks,
      setGrid(style){if(!canEditBoard())return false;customGrid=style;gridVisible=style?.mode!=="none";paintCamera();return true;},
      setBookmarks(items){if(!canEditBoard())return false;cameraBookmarks=items;rememberView();return true;},
      getCamera:()=>({cx:(ui.viewport.clientWidth/2-camera.x)/camera.zoom,cy:(ui.viewport.clientHeight/2-camera.y)/camera.zoom,zoom:camera.zoom}),
      go(view){if(!validView(view))return false;
        flyTo({zoom:view.zoom,x:ui.viewport.clientWidth/2-view.cx*view.zoom,y:ui.viewport.clientHeight/2-view.cy*view.zoom});return true;}
    };
  }

  function queueMap() {
    if (!shown || !ui?.map || ui.map.hidden || minimapFrame) return;
    minimapFrame = requestAnimationFrame(() => {minimapFrame = 0; drawMap();});
  }

  function drawMap() {
    if (!shown || ui.map.hidden || !state?.ready) return;
    if (!mapCache || mapCache.model !== state || mapCache.edit !== state.edit || mapCache.rev !== state.revision) {
      const boxes = state.frames.map(f=>[f.x,f.y,f.x+f.width,f.y+f.height,"frame"]);
      for (const c of state.cards) { if(isLayerHidden(c.id)) continue; const b=geo.bounds(c);boxes.push([b.x,b.y,b.right,b.bottom,"card"]); }
      for (const s of state.strokes) {
        const points = s.points;
        if (!points?.length) continue;
        boxes.push([...extent(points.map(p=>[p.x,p.y,p.x+1,p.y+1])), "ink"]);
      }
      mapCache = {model:state, edit:state.edit, rev:state.revision, boxes, bounds:extent(boxes)};
    }
    const {map, viewport} = ui, el=map.querySelector("svg");
    const a=-camera.x/camera.zoom,b=-camera.y/camera.zoom,c=a+viewport.clientWidth/camera.zoom,d=b+viewport.clientHeight/camera.zoom;
    const [l,t,r,bot]=extent([[a,b,c,d],mapCache.bounds]);
    const k=Math.min(164/Math.max(1,r-l),92/Math.max(1,bot-t));
    const ox=(176-(r-l)*k)/2-l*k, oy=(104-(bot-t)*k)/2-t*k;
    const rect=(x,y,x2,y2,kind)=>svg("rect",{x:x*k+ox,y:y*k+oy,width:Math.max(1,(x2-x)*k),height:Math.max(1,(y2-y)*k),class:"map-"+kind});
    el.replaceChildren(...mapCache.boxes.map(box=>rect(...box)),rect(a,b,c,d,"camera"));
    map.mapTransform = {k,ox,oy};
  }

  function toggleMap() {
    ui.map.hidden = !ui.map.hidden;
    ui.mapButton.setAttribute("aria-pressed",String(!ui.map.hidden));
    savePreference("map", !ui.map.hidden);
    queueMap();
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (ui.workspace.requestFullscreen) await ui.workspace.requestFullscreen();
    } catch { /* Fullscreen can be denied by the browser or a parent frame. */ }
  }

  function buildNavigation(workspace, pin, mainTools, keyHints) {
    function dialog(name) {
      const d=element("dialog","board-nav-dialog");
      d.setAttribute("aria-label",name);
      const h=element("div","nav-dialog-header");
      h.append(element("h2","",name),iconButton(strings.close,"m6 6 12 12M6 18 18 6",()=>d.close()));
      d.append(h);
      d.addEventListener("click", e=>{if(e.target===d) {const r=d.getBoundingClientRect(); if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});
      return d;
    }
    const helpDialog=dialog(strings.shortcuts), catalogDialog=dialog(strings.all), viewDialog=dialog(strings.views);
    const mod=navigator.platform?.startsWith("Mac")?"⌘":"Ctrl";
    const helpRows = [
      ["V",strings.marquee],["H",strings.hand],["N",strings.add],["T",strings.addText],["R",strings.process],
      ["P / E",strings.pencil+" / "+strings.erase],["F",strings.frame],["L",strings.link],
      [mod+" + C / V",document.documentElement.lang==="ru"?"Копировать / вставить":"Copy / paste"],
      [mod+" + Z",strings.undo.split(" (")[0]],[mod+" + Shift + Z / "+mod+" + Y",strings.redo],
      [mod+" + A",document.documentElement.lang==="ru"?"Выделить все карточки":"Select all cards"],
      ["Alt + "+(document.documentElement.lang==="ru"?"перетаскивание":"drag"),document.documentElement.lang==="ru"?"Перетащить копию":"Drag a copy"],
      ["Alt + ← ↑ ↓ →",document.documentElement.lang==="ru"?"Дублировать рядом":"Duplicate beside selection"],
      ["Enter",document.documentElement.lang==="ru"?"Редактировать текст карточки":"Edit card text"],
      [mod+" + G / "+mod+" + Shift + G",strings.group+" / "+strings.ungroup],
      [mod+" + Shift + L",strings.lock+" / "+strings.unlock],
      [document.documentElement.lang==="ru"?"ПКМ + движение":"Right drag",strings.pan],
      [document.documentElement.lang==="ru"?"Синие точки":"Blue dots",document.documentElement.lang==="ru"?"Нажмите для создания карточки или тяните к другой, чтобы связать":"Click to add a card or drag to connect"],
      ["Space + 🖱",strings.pan],["Alt + 1",strings.fitTitle],["Alt + 2",strings.center],
      [mod+" + 0 / + / −",strings.reset+" / "+strings.zoomIn+" / "+strings.zoomOut],
      ["M / G",strings.map+" / "+strings.grid],[mod+" + K",strings.all],["F1",strings.shortcuts]
    ];
    const help=element("dl","nav-keys"); for(const [k,v] of helpRows)help.append(element("dt","",k),element("dd","",v));
    helpDialog.append(help);
    const showHelp=()=>{if(!helpDialog.open)helpDialog.showModal();};
    const map=element("div","board-minimap");
    map.id="board-minimap";
    map.hidden=preference("map",false)!==true;
    const mini=svg("svg",{viewBox:"0 0 176 104",role:"img","aria-label":strings.map});
    mini.setAttribute("tabindex","0"); map.append(mini);
    let drag;
    function navigate(e, transform) {
      if(!transform)return;
      const r=mini.getBoundingClientRect();
      const cx=((e.clientX-r.left)*176/r.width-transform.ox)/transform.k;
      const cy=((e.clientY-r.top)*104/r.height-transform.oy)/transform.k;
      camera.x=ui.viewport.clientWidth/2 - cx*camera.zoom; camera.y=ui.viewport.clientHeight/2 - cy*camera.zoom;
      paintCamera();
    }
    mini.addEventListener("pointerdown",e=>{if(e.button!==0 || !map.mapTransform)return; e.preventDefault(); drag={id:e.pointerId,transform:map.mapTransform}; mini.setPointerCapture(e.pointerId); navigate(e,drag.transform);});
    mini.addEventListener("pointermove",e=>{if(drag?.id===e.pointerId)navigate(e,drag.transform);});
    for(const n of ["pointerup","pointercancel","lostpointercapture"])mini.addEventListener(n,()=>{drag=undefined;});
    mini.addEventListener("wheel",e=>{e.preventDefault(); zoomAt(camera.zoom*Math.exp(-Math.sign(e.deltaY)*.18));},{passive:false});
    mini.addEventListener("keydown",e=>{const step=arrowSteps[e.key];if(step){e.preventDefault();camera.x-=step[0]*80;camera.y-=step[1]*80;paintCamera();}});
    const showCatalog=()=>{renderCatalog(); if(!catalogDialog.open)catalogDialog.showModal(); search.focus();};
    const search=element("input","board-color board-tool-search");
    search.type="search";search.placeholder=strings.search;search.setAttribute("aria-label",strings.search);
    const list=element("div","board-tool-list");
    catalogDialog.append(search,list);
    const base=mainTools.map((node,id)=>({id,node,label:node.getAttribute("aria-label")}));
    function renderCatalog() {
      const input=search.value.toLocaleLowerCase().trim();
      list.replaceChildren();
      for(const {node,label} of base){
        if(input && !(label+" "+(keyHints.get(node)??"")).toLocaleLowerCase().includes(input))continue;
        const row=element("div","board-tool-row");
        const act=button(label,()=>{catalogDialog.close(); if(!node.disabled)node.click();}); act.disabled=node.disabled;
        row.append(act); list.append(row);
      }
      if(!list.children.length)list.append(element("p","",strings.none));
    }
    search.addEventListener("input",renderCatalog);
    const actions=element("div","board-view-actions");
    const action=(label,fn)=>button(label,()=>{viewDialog.close();fn();});
    const snap=action(strings.snap,()=>{snapToGrid=!snapToGrid;savePreference("snap-to-grid",snapToGrid);});
    const snapObjects=action(document.documentElement.lang==="ru"?"Привязка к объектам":"Snap to objects",()=>{snapToObjects=!snapToObjects;savePreference("snap-to-objects",snapToObjects);});
    const grid=action(strings.grid,toggleGrid), overview=action(strings.map,toggleMap), center=action(strings.center,centerSelection);
    const full=action(strings.full,toggleFullscreen);full.disabled=!document.fullscreenEnabled;
    actions.append(action(strings.reset,()=>zoomAt(1)),center,grid,snap,snapObjects,overview,full,pin,action(strings.all,showCatalog),action(strings.shortcuts,showHelp));
    viewDialog.append(actions);
    const refreshMenu=()=>{snapObjects.setAttribute("aria-pressed",String(snapToObjects));snap.disabled=!gridVisible;snap.setAttribute("aria-pressed",String(snapToGrid));grid.setAttribute("aria-pressed",String(gridVisible));overview.setAttribute("aria-pressed",String(!map.hidden));center.disabled=!selectedIds.size;full.setAttribute("aria-pressed",String(!!document.fullscreenElement));};
    return {viewDialog,helpDialog,catalogDialog,map,showCatalog,showHelp,refreshMenu};
  }

  window.addEventListener("pagehide",()=>{if(state)void flushView(state.id);});
  window.addEventListener("blur",()=>{spacePan=false;if(ui){finishCardMove(false);updateHand();ui.quick.clear();}});
  document.addEventListener("keyup", e=>{if(e.code==="Space"){spacePan=false;if(ui)updateHand();}});
  document.addEventListener("keydown", e=>{
    if (move) {
      if (e.key==="Escape") finishCardMove(false);
      if (e.key!=="Alt") e.preventDefault();
      return;
    }
    if (ui?.quick.active) {
      if (e.key === "Escape") ui.quick.clear();
      e.preventDefault();
      return;
    }
    if(shown && ui?.workspaces.isCanvas() && !e.defaultPrevented && !e.isComposing && (e.ctrlKey||e.metaKey) && !e.altKey
        && ["KeyB","KeyI","KeyU"].includes(e.code) && !document.querySelector("dialog[open]") && host.contains(e.target)
        && (!textEntry(e.target) || e.target.matches(".board-note-text"))){
      const card=state?.cards.find(c=>c.id===selected);
      if(card&&!isLocked(card.id)){e.preventDefault();if(!e.repeat){const key={KeyB:"bold",KeyI:"italic",KeyU:"underline"}[e.code];
        const style={font:"system",size:null,textColor:null,background:null,bold:false,italic:false,underline:false,strike:false,align:"auto",lineHeight:null,letterSpacing:null,...card.format};
        style[key]=!style[key];editTextStyle(card.id,style);}}
    }
    if (!shown || !ui || !state?.ready || state.loading || e.defaultPrevented || e.isComposing || textEntry(e.target) || e.target.closest?.("[role=menu]")
      || document.querySelector("dialog[open]") || !(host.contains(e.target) || e.target === document.body || e.target === document.getElementById("board-back"))) return;
    if (lassoDrag && e.key !== "Escape") {e.preventDefault();return;}
    const ctrl=e.ctrlKey||e.metaKey, code=e.code;
    const handle=fn=>{e.preventDefault();if(!e.repeat)fn();};
    if(ctrl&&!e.altKey){
      if((code==="KeyZ"&&e.shiftKey)||code==="KeyY")return handle(()=>undoBoard(true));
      if(code==="KeyZ")return handle(undoBoard);
      if(code==="KeyS")return handle(()=>void save(state));
      if(!ui.workspaces.isCanvas()) return;
      if(code==="Digit0"||code==="Numpad0")return handle(()=>zoomAt(1));
      if(code==="Equal"||code==="NumpadAdd")return handle(()=>zoomStep(1.2));
      if(code==="Minus"||code==="NumpadSubtract")return handle(()=>zoomStep(1/1.2));
      if(code==="KeyA")return handle(()=>{selectCards(new Set(state.cards.map(c=>c.id)));ui.viewport.focus();});
      if(code==="KeyD" && !e.shiftKey && selectedIds.size)return handle(duplicateSelection);
      if(code==="KeyG")return handle(e.shiftKey?ungroupSelection:groupSelection);
      if(code==="KeyL"&&e.shiftKey)return handle(()=>toggleLocks([...selectedIds]));
      if(code==="KeyK")return handle(ui.showCatalog);
      if(code==="KeyF")return handle(ui.find.search);
      return;
    }
    if(!ui.workspaces.isCanvas()) return;
    if(e.altKey&&!ctrl){
      if (selectedIds.size && arrowSteps[code]) {
        return handle(()=>{
          const [dx,dy] = arrowSteps[code], boxes=selectionPayload().cards.map(geo.bounds);
          const [l,t,r,b] = extent(boxes.map(o=>[o.x,o.y,o.right,o.bottom]));
          duplicateSelection({dx:dx*(r-l+32),dy:dy*(b-t+32),reveal:true});
        });
      }
      if(code==="Digit1")return handle(fitCards);
      if(code==="Digit2")return handle(centerSelection);
      return;
    }
    if(e.altKey||ctrl)return;
    if(code==="Enter" && selected && !isLocked(selected) && (e.target===ui.viewport || e.target.closest?.(".board-handle")))
      return handle(()=>editCardText(cardElements.get(selected)));
    if(code==="Delete" && selectedIds.size)return handle(()=>deleteSelected());
    if(code==="Space" && (e.target===ui.viewport || e.target===document.body || e.target.closest?.(".board-sticky,.board-frame,.board-grid,.board-draw-surface"))){
      e.preventDefault();spacePan=true;updateHand();return;
    }
    if(code==="Escape" && hand)return handle(()=>setHand(false));
    const keys={
      KeyH:()=>setHand(true), KeyV:()=>{setHand(false);setMarqueeMode(true);},
      KeyN:()=>{setHand(false);ui.add.click();}, KeyT:()=>{setHand(false);ui.addText.click();}, KeyF:()=>{setHand(false);ui.addFrameButton.click();},
      KeyR:()=>{setHand(false);ui.shapeButtons[0].click();}, KeyS:()=>{setHand(false);ui.shapeLibrary.click();},
      KeyO:()=>{setHand(false);addCard(undefined,"ellipse");},KeyC:()=>ui.workspaces.openTool("comments"),KeyD:()=>ui.workspaces.newTask(),
      KeyL:()=>{if(selected)ui.link.click();},KeyP:()=>{ui.penMode.value="pencil";setPencil(true);},
      KeyE:()=>{ui.penMode.value="erase";setPencil(true);}, KeyG:toggleGrid,KeyM:toggleMap,F1:ui.showHelp,
      PageUp:()=>reorderCards(e.shiftKey?"forward":"front"),PageDown:()=>reorderCards(e.shiftKey?"backward":"back")
    };
    if(keys[code])handle(keys[code]);
  },true);

  function endpoint(model) { return `api/boards/${encodeURIComponent(model.id)}`; }
  function fresh(id) { return { id, cards: [], connections: [], strokes: [], frames: [], groups: [], lockedIds: [], kanban: null, diagrams: null, layers: null, code: null, images: null, docs:null, slides:null, tables:null, charts:null, widgets:null, comments:null, templates:null, revision: 0, edit: 0, sent: 0, ready: false, undo: [], redo: [] }; }

  function show(id) {
    if (!ui) build();
    const sameBoard = shown && state?.id === id;
    if (!sameBoard) {finishCardMove(false);stopFlight();ui.quick.clear();}
    if (shown && !sameBoard && state) flushView(state.id);
    shown = true;
    if (sameBoard) return;
    boardContextMenu?.close(false);
    cancelInk(); pencil = false; hand = spacePan = false; updateHand();
    setLassoMode(false);
    stopMarquee(false);
    const previous = state;
    if (previous?.timer) void save(previous);
    ui.find.reset();
    ui.workspaces.reset();ui.stickyDialog.close();ui.geometryDialog.close();ui.bulkDialog.close();ui.frameDialog.close();
    state = models.get(id) ?? fresh(id);
    models.set(id, state);
    selected = linking = move = pan = undefined;
    ui.viewport.classList.remove("is-panning");
    ui.expandDock(true);
    selectedIds = new Set();
    drawCards();
    previousSize = undefined;
    initialView(state);
    if (!state.ready || (state.sent === state.edit && !state.error)) void load(state);
  }

  function hide() {
    finishLayout();
    finishCardMove(false);
    stopFlight();
    ui?.quick.clear();
    ui?.find.reset();
    ui?.workspaces.reset();
    boardContextMenu?.close(false);
    if (state) flushView(state.id);
    spacePan = hand = false; if (ui) updateHand();
    cancelInk();
    if (ui) { setLassoMode(false); stopMarquee(false); ui.viewport.classList.remove("is-panning"); }
    pan = undefined;
    shown = false;
    if (state?.timer) void save(state);
    if (state?.ready && state.edit === state.sent) models.delete(state.id);
  }

  async function load(model) {
    if (model.loading) return;
    model.loading = true;
    model.error = undefined;
    sync(model);
    try {
      const response = await fetch(endpoint(model), { cache: "no-store" });
      if (!response.ok) throw new Error(String(response.status));
      const result = await response.json();
      model.cards = result.cards;
      model.connections = result.connections;
      model.strokes = result.strokes ?? [];
      model.frames = result.frames ?? [];
      model.groups = result.groups ?? [];
      model.lockedIds = result.lockedIds ?? [];
      model.kanban = result.kanban ?? null;
      model.diagrams = result.diagrams ?? null;
      model.layers = result.layers ?? null;
      model.code = result.code ?? null;
      model.images = result.images ?? null;
      for(const key of ["docs","slides","tables","charts","widgets","comments","templates"]) model[key]=result[key]??null;
      model.revision = result.revision;
      model.baseline = boardContent(model);
      model.undo = []; model.redo = [];
      model.textEdit = undefined;
      model.sent = model.edit;
      model.ready = true;
      model.name = result.name;
      model.day = result.day;
      if (model === state) {
        selected = linking = undefined;
        selectedIds = new Set();
        drawCards();
        initialView(model, true);
      }
    } catch { model.error = "loadFailed"; }
    finally { model.loading = false; sync(model); }
  }

  function boardContent(model) {
    return JSON.stringify(Object.fromEntries(contentKeys.map(key => [key, model[key]])));
  }

  function commitWorkspace(key, value, metadata) {
    if (!canEditBoard() || state.error === "conflict" || !["kanban","diagrams","layers","code","images","docs","slides","tables","charts","widgets","comments","templates"].includes(key)) return false;
    if(key==="images" && state.cards.some(card=>card.imageId && !value?.items?.some(item=>item.id===card.imageId))) return false;
    const sticky = metadata?.sourceStickyId;
    if(sticky && (key!=="kanban" || !state.cards.some(c=>c.id===sticky && (!c.shape || c.shape==="sticky") && c.text.trim()) || isLayerHidden(sticky) || isLocked(sticky) || groupOf(sticky))) return false;
    state[key] = value == null ? null : structuredClone(value);
    if(sticky) {
      removeCards(new Set([sticky]));
      drawCards();
    }
    if(key==="images") drawCards();
    if(key==="comments") paintComments();
    if(key==="layers") {
      if(linking && (isLayerHidden(linking) || isLocked(linking))) linking=undefined;
      paintStack();selectCards(new Set(selectedIds));drawLines();queueMap();
    }
    changed();
    return true;
  }

  function visibleCanvas() {
    if (!state) return {cards:[],connections:[],strokes:[],frames:[]};
    return {name:state.name,cards:state.cards.filter(c=>!isLayerHidden(c.id)),connections:state.connections.filter(e=>!isLayerHidden(e.from)&&!isLayerHidden(e.to)),strokes:state.strokes,frames:state.frames,images:state.images};
  }

  function canvasCenter(){
    return {x:coordinate((ui.viewport.clientWidth/2-camera.x)/camera.zoom),y:coordinate((ui.viewport.clientHeight/2-camera.y)/camera.zoom)};
  }
  function getSelectionTemplate(){
    const cards=state.cards.filter(c=>selectedIds.has(c.id)&&c.shape!=="image");
    if(!cards.length)return null;
    const ids=new Set(cards.map(c=>c.id));
    return {cards:cards.map(c=>({...c,width:geo.box(c).width,height:geo.box(c).height})),frames:[],
      connections:state.connections.filter(e=>ids.has(e.from)&&ids.has(e.to)),groups:state.groups.filter(g=>g.members.every(id=>ids.has(id)))};
  }
  function insertRows(payload){
    if(payload?.kind!=="sticky" || !Array.isArray(payload.rows) || !payload.rows.length)return false;
    const cards=payload.rows.map((row,i)=>({id:"row-"+i,shape:"sticky",color:"yellow",
      x:(i%4)*232,y:Math.floor(i/4)*176,width:212,height:154,text:row.filter(value=>value!=="").join("\n").slice(0,2000)}));
    return insertTemplate({cards,frames:[],connections:[],groups:[]});
  }
  function insertSymbol(symbol){
    if(!symbol || typeof symbol.text!=="string" || !symbol.text.trim())return false;
    const builtin=/^(?:icon|emoji|sticker)-[a-z0-9-]+$/.test(symbol.id)&&!symbol.svg;
    return insertTemplate({cards:[{id:"symbol",shape:builtin?"symbol":symbol.kind==="sticker"?"sticky":"text",
      symbolId:builtin?symbol.id:null,color:symbol.kind==="sticker"?"mint":"paper",x:0,y:0,width:175,height:110,
      text:(builtin?symbol.label:symbol.text).slice(0,2000)}],frames:[],connections:[],groups:[]});
  }
  function editTextStyle(id,format){
    if(!canEditBoard() || state.error || isLocked(id))return false;
    const card=state.cards.find(c=>c.id===id);if(!card)return false;
    card.format=format;
    window.NoteeBoxTextStyle?.paint(cardElements.get(id)?.querySelector("textarea"),format);
    changed();return true;
  }
  function editShapeStyle(id,style){
    if(!canEditBoard() || state.error || isLocked(id))return false;
    const card=state.cards.find(c=>c.id===id);if(!card||card.shape==="image"||card.shape==="text")return false;
    card.shapeStyle=style;
    window.NoteeBoxShapeStyle?.paint(cardElements.get(id),style);
    changed();return true;
  }
  function editConnector(from,to,patch){
    if(!canEditBoard() || state.error || isLocked(from) || isLocked(to))return false;
    const edge=state.connections.find(conn=>conn.from===from&&conn.to===to);if(!edge)return false;
    edge.label=patch.label;edge.style=structuredClone(patch.style);drawLines();changed();return true;
  }
  function paintComments(preview){
    const body=ui.commentLayer;if(!body)return;body.replaceChildren();
    for(const entry of state?.comments?.items??[]){
      if(entry.resolved || !entry.text.trim() || entry.objectId&&isLayerHidden(entry.objectId))continue;
      const card=entry.objectId&&(preview?.get(entry.objectId) ?? state.cards.find(c=>c.id===entry.objectId));
      const b=card?geo.bounds(card):null;
      const x=b?.right??entry.x,y=b?.y??entry.y;if(!Number.isFinite(x)||!Number.isFinite(y)) continue;
      const pin=button("●",()=>ui.workspaces.openTool("comments"),"board-comment-pin");
      pin.title=entry.text.slice(0,100);pin.setAttribute("aria-label",pin.title);
      pin.style.left=x+"px";pin.style.top=y+"px";pin.style.setProperty("--comment-dot",entry.color);
      body.append(pin);
    }
  }

  function insertImage(item) {
    if(!canEditBoard() || state.error || state.cards.length>=cardLimit || !state.images?.items.some(i=>i.id===item?.id))return false;
    const w=ui.viewport.clientWidth,h=ui.viewport.clientHeight;
    const width=Math.max(100,Math.min(520,item.width));
    const height=Math.max(110,Math.min(500,Math.round(item.height*width/item.width)+42));
    const card={id:crypto.randomUUID(),shape:"image",color:"paper",imageId:item.id,text:item.alt || item.name,
      x:coordinate((w/2-camera.x)/camera.zoom-width/2),y:coordinate((h/2-camera.y)/camera.zoom-height/2),width,height};
    state.cards.push(card);
    assignActiveLayer([card.id]);
    drawCards();selectCard(card.id);changed();
    if(width*camera.zoom>w-40 || height*camera.zoom>h-40) centerSelection();
    return true;
  }

  function insertTemplate(payload) {
    if(!canEditBoard() || state.error || !payload || !payload.cards?.length) return false;
    const {cards,frames,connections,groups}=payload;
    if(state.cards.length+cards.length>cardLimit || state.frames.length+frames.length>frameLimit ||
      state.connections.length+connections.length>edgeLimit || state.groups.length+groups.length>100) return false;
    const items=[...cards,...frames], [l,t,r,b]=extent(items.map(item=>[item.x,item.y,item.x+item.width,item.y+item.height]));
    if(![l,t,r,b].every(Number.isFinite) || r-l>2*coordinateLimit || b-t>2*coordinateLimit) return false;
    const {clientWidth:w,clientHeight:h}=ui.viewport;
    const fit=Math.round(centerOffset((w/2-camera.x)/camera.zoom,l,r));
    const top=Math.round(centerOffset((h/2-camera.y)/camera.zoom,t,b));
    function centerOffset(at,first,last){return Math.max(-coordinateLimit-first,Math.min(coordinateLimit-last,at-(first+last)/2));}
    const ids=new Map(cards.map(c=>[c.id,crypto.randomUUID()]));
    if(ids.size!==cards.length || connections.some(e=>!ids.has(e.from)||!ids.has(e.to)) ||
      groups.some(g=>g.members.some(id=>!ids.has(id)))) return false;
    const remap=(item,id)=>({...item,id,x:item.x+fit,y:item.y+top});
    state.cards.push(...cards.map(c=>remap(c,ids.get(c.id))));
    state.frames.push(...frames.map(fr=>remap(fr,crypto.randomUUID())));
    state.connections.push(...connections.map(e=>({...e,from:ids.get(e.from),to:ids.get(e.to)})));
    state.groups.push(...groups.map(g=>({id:crypto.randomUUID(),members:g.members.map(id=>ids.get(id))})));
    assignActiveLayer([...ids.values()]);
    drawCards();selectCards(new Set(ids.values()));changed();centerSelection();
    return true;
  }

  function canEditBoard() {
    return shown && state?.ready && !state.loading && !drawing && !move && !marqueeDrag && !lassoDrag && !pan;
  }

  function undoBoard(redo = false) {
    const source = redo === true ? state?.redo : state?.undo;
    if (!canEditBoard() || !source?.length) return;
    const dest = redo === true ? state.undo : state.redo;
    dest.push(state.baseline);
    state.baseline = source.pop();
    state.textEdit = undefined;
    Object.assign(state, JSON.parse(state.baseline));
    linking = undefined;
    const ids = new Set(state.cards.map(card => card.id));
    selectCards(new Set([...selectedIds].filter(id => ids.has(id))));
    drawCards();
    if(ui.workspaces.isCanvas()) ui.viewport.focus({preventScroll: true});
    markDirty();
  }

  function textEntry(node) {
    return node instanceof Element && Boolean(node.closest("textarea, input, select, [contenteditable]:not([contenteditable=false])"));
  }

  function selectionPayload() {
    const cards = state.cards.filter(card => selectedIds.has(card.id));
    const connections = state.connections.filter(edge => selectedIds.has(edge.from) && selectedIds.has(edge.to));
    const groups = selectedGroups().filter(group => group.members.every(id => selectedIds.has(id)));
    return {cards,connections,groups};
  }

  function copySelection(event) {
    if (!shown || !ui.workspaces.isCanvas() || !state?.ready || !selectedIds.size || textEntry(event.target) || !event.clipboardData
        || !window.getSelection()?.isCollapsed) return false;
    const payload = selectionPayload();
    boardClipboard.copyNative(event.clipboardData, JSON.stringify(payload), payload.cards.map(c=>c.text).join("\n\n"));
    event.preventDefault();
    return true;
  }

  function duplicateSelection(offset) {
    if (!canEditBoard() || !selectedIds.size) return;
    const payload = selectionPayload();
    if (state.cards.length + payload.cards.length > cardLimit ||
        state.connections.length + payload.connections.length > edgeLimit || state.groups.length + payload.groups.length > 100) return;
    // Internal copies retain the full style, including connector control points.
    const {cards,connections,groups} = structuredClone(payload);
    const ids = new Map(cards.map(c=>[c.id,crypto.randomUUID()]));
    function delta(axis) {
      const values = cards.map(c=>c[axis]);
      return Math.max(-coordinateLimit-Math.min(...values),Math.min(coordinateLimit-Math.max(...values),
        Math.round(offset?.["d"+axis] ?? 24/camera.zoom)));
    }
    const dx = delta("x"), dy = delta("y");
    for (const card of cards) {
      const {width,height,rotation} = geo.box(card);
      Object.assign(card,{width,height,rotation});
      card.id=ids.get(card.id);
      card.x+=dx;
      card.y+=dy;
    }
    for (const edge of connections) {
      edge.from=ids.get(edge.from);
      edge.to=ids.get(edge.to);
      for (const p of edge.style?.points ?? []) {p.x=coordinate(p.x+dx);p.y=coordinate(p.y+dy);}
    }
    for (const group of groups) {
      group.id=crypto.randomUUID();
      group.members=group.members.map(id=>ids.get(id));
    }
    state.cards.push(...cards);
    state.groups.push(...groups);
    state.connections.push(...connections);
    assignActiveLayer([...ids.values()]);
    linking=undefined;
    for (const card of cards) insertCard(card);
    selectCards(new Set(ids.values()));
    drawLines();
    ui.viewport.focus({preventScroll:true});
    changed();
    if (offset?.reveal) revealCard(cards[0]);
  }

  function deleteSelected(confirmDelete = true) {
    if (!canEditBoard() || !selectedIds.size || selectionLocked()) return;
    const ids = new Set(selectedIds);
    const single = ids.size === 1 && state.cards.find(c=>ids.has(c.id));
    const ru = document.documentElement.lang === "ru";
    if (confirmDelete && !window.confirm(single ? single.shape === "text" ? strings.confirmText : strings.confirm :
        (ru ? "Удалить выделенные объекты: " : "Delete selected objects: ") + ids.size + "?")) return;
    removeCards(ids);
    paintStack(); selectCard(undefined); drawLines();
    ui.viewport.focus({preventScroll:true}); changed();
  }

  function removeCards(ids) {
    state.cards = state.cards.filter(c=>!ids.has(c.id));
    if(state.layers) state.layers={...state.layers,assignments:state.layers.assignments.filter(m=>!ids.has(m.objectId))};
    state.connections = state.connections.filter(edge=>!ids.has(edge.from) && !ids.has(edge.to));
    state.groups = state.groups.map(group=>({...group,members:group.members.filter(id=>!ids.has(id))})).filter(group=>group.members.length>=2);
    for (const id of ids) {cardElements.get(id)?.remove(); cardElements.delete(id);}
    linking = undefined;
  }

  function clipboardNotice(key) {
    const ru = document.documentElement.lang === "ru";
    ui.stateLabel.textContent = key==="empty" ? (ru ? "В буфере обмена нет объектов доски или текста." : "No board objects or text in the clipboard.") :
      (ru ? "Браузер не разрешил доступ к буферу. Используйте " : "Clipboard access was denied. Use ") + key + ".";
    ui.stateLabel.dataset.state = "error";
  }

  async function copyFromMenu(cut = false) {
    if (!canEditBoard() || !selectedIds.size || (cut && selectionLocked())) return;
    const payload = selectionPayload(), model = state, edit = state.edit, originalIds = [...selectedIds];
    const json = JSON.stringify(payload), plain = payload.cards.map(c=>c.text).join("\n\n");
    try {
      await boardClipboard.write(json,plain);
    } catch { if (shown && model===state) clipboardNotice(cut ? "Ctrl+X" : "Ctrl+C"); return; }
    // Never delete a selection that changed during an OS clipboard permission prompt.
    if (cut && shown && model===state && model.edit===edit && selectedIds.size===originalIds.length &&
      originalIds.every(id=>selectedIds.has(id))) deleteSelected(false);
  }

  async function pasteFromMenu(where) {
    const model = state;
    let data;
    try { data = await boardClipboard.read(); }
    catch { if (shown && state===model) clipboardNotice("Ctrl+V"); return; }
    if (!shown || state!==model || !canEditBoard()) return;
    if (!data.getData(clipboardType) && !data.getData("text/plain").trim()) { clipboardNotice("empty"); return; }
    pasteSelection({target:ui.viewport, clipboardData:data, preventDefault(){}},where);
  }

  function selectField(field) {
    field.focus({preventScroll:true});
    try {field.showPicker?.();} catch { /* Still reachable through native keyboard controls. */ }
  }

  let copiedColor, copiedShapeStyle;
  function boardCommands(target,point) {
    if (!canEditBoard() || state.error || document.querySelector("dialog[open]")) return null;
    const card = target.closest("[data-card]"), frame = target.closest("[data-frame]");
    const actions = {};
    const shortcuts = {copy:"Ctrl+C",cut:"Ctrl+X",paste:"Ctrl+V",duplicate:"Ctrl+D",remove:"Delete",group:"Ctrl+G",
      ungroup:"Ctrl+Shift+G",lock:"Ctrl+Shift+L",unlock:"Ctrl+Shift+L",selectAll:"Ctrl+A",undo:"Ctrl+Z",redo:"Ctrl+Y"};
    const pasteAt = pointOf(point);
    let focus = ui.viewport;
    if (frame && !card) {
      const id = frame.dataset.frame, locked = isLocked(id);
      actions[locked?"unlock":"lock"] = ()=>toggleLocks([id]);
      if (!locked) {
        actions.edit = ()=>frame.querySelector(".board-frame-title").focus({preventScroll:true});
        const existing=state.frames.find(f=>f.id===id);
        actions.framePreset=()=>ui.frameDialog.open(existing);
        if(state.frames.length<frameLimit) actions.duplicate=()=>duplicateFrame(existing);
        if(state.frames.indexOf(existing)<state.frames.length-1) actions.frameOrder=()=>{const i=state.frames.indexOf(existing);[state.frames[i],state.frames[i+1]]=[state.frames[i+1],state.frames[i]];drawCards();changed();};
        actions.remove = ()=>frame.querySelector(".board-frame-bar > button:last-child").click();
      }
      return {focus,actions};
    }
    const selectedFromKeyboard = point.keyboard && target===ui.viewport && selectedIds.size;
    if (card || selectedFromKeyboard) {
      if (card && !selectedIds.has(card.dataset.card)) selectCard(card.dataset.card);
      const locked = selectionLocked(), allLocked = [...selectedIds].every(isLocked);
      const cards = state.cards.filter(c=>selectedIds.has(c.id));
      if (!cards.length) return null;
      focus = cardElements.get(cards[0].id)?.querySelector(".board-handle") || focus;
      if (cards.length===1 && !locked) {
        const c = cards[0];
        if(window.NoteeBoxShapeStyle && c.shape && !["text","image","sticky","symbol"].includes(c.shape))actions.shapeStyle=()=>ui.workspaces.openShapeStyle(c);
        if(!c.shape||c.shape==="sticky"){
          actions.stickyDetails=()=>ui.stickyDialog.open(c);
          if(!groupOf(c.id)) actions.asText=()=>{c.shape="text";c.shapeStyle=null;drawCards();selectCard(c.id);changed();};
        }
        actions.position=()=>ui.geometryDialog.open(c);
        if(window.NoteeBoxTextStyle)actions.textStyle=()=>ui.workspaces.openTextStyle(c);
        if((!c.shape || c.shape==="sticky") && c.text.trim() && !groupOf(c.id)) actions.toTask=()=>ui.workspaces.createFromSticky(c);
        actions.edit = ()=>cardElements.get(c.id)?.querySelector("textarea").focus({preventScroll:true});
        if (!ui.color.hidden && !ui.color.disabled) actions.color = ()=>selectField(ui.color);
        if (!ui.shapeType.hidden && !ui.shapeType.disabled) actions.convert = ()=>selectField(ui.shapeType);
      }
      if(cards.length===1 && cards[0].shape!=="text" && cards[0].shape!=="image") actions.copyStyle=()=>{copiedColor=cards[0].color;copiedShapeStyle=cards[0].shapeStyle??null;};
      if(copiedColor && !locked && cards.some(c=>c.shape!=="text" && c.shape!=="image" && (c.color!==copiedColor || JSON.stringify(c.shapeStyle??null)!==JSON.stringify(copiedShapeStyle)))) actions.pasteStyle=()=>{
        for(const c of cards) if(c.shape!=="text" && c.shape!=="image"){c.color=copiedColor;c.shapeStyle=copiedShapeStyle;const box=cardElements.get(c.id);box.dataset.color=c.color;window.NoteeBoxShapeStyle?.paint(box,c.shapeStyle);}
        updateSelection();changed();
      };
      if(card&&!point.keyboard){
        const p=pointOf(point),front=card.dataset.card;
        const candidates=state.cards.filter(c=>!isLayerHidden(c.id)&&geo.intersects(c,{x:p.x,y:p.y,right:p.x+1,bottom:p.y+1})).sort((a,b)=>Number(cardElements.get(b.id).style.zIndex)-Number(cardElements.get(a.id).style.zIndex));
        if(candidates.length>1)actions.behind=()=>{const index=candidates.findIndex(c=>c.id===front);selectCards(new Set([candidates[(index+1)%candidates.length].id]),false);};
      }
      if(!locked && cards.length>=2 && cards.every(c=>(!c.shape||c.shape==="sticky")&&!groupOf(c.id)))actions.stickyGrid=()=>sortStickies(cards);
      if(state.frames.length<frameLimit) actions.frameSelection=frameAroundSelection;
      actions.copy = ()=>copyFromMenu();
      if (!locked) actions.cut = ()=>copyFromMenu(true);
      const internal = selectionPayload();
      if (state.cards.length+cards.length<=cardLimit && state.connections.length+internal.connections.length<=edgeLimit
          && state.groups.length+internal.groups.length<=100) actions.duplicate = duplicateSelection;
      if(![...selectedIds].some(id=>layerOf(id)?.locked)) actions[allLocked?"unlock":"lock"] = ()=>toggleLocks([...selectedIds]);
      if (!locked) {
        actions.remove = deleteSelected;
        if (!ui.groupButton.hidden) actions.group = groupSelection;
        if (!ui.ungroupButton.hidden) actions.ungroup = ungroupSelection;
        const chosen = c=>selectedIds.has(c.id);
        const first=state.cards.findIndex(chosen), last=state.cards.findLastIndex(chosen);
        if (state.cards.slice(first+1).some(c=>!chosen(c))) {actions.front=()=>reorderCards("front");actions.forward=()=>reorderCards("forward");}
        if (state.cards.slice(0,last).some(c=>!chosen(c))) {actions.back=()=>reorderCards("back");actions.backward=()=>reorderCards("backward");}
      }
    } else {
      selectCard(undefined);
      if (state.cards.length) actions.selectAll = ()=>selectCards(new Set(state.cards.map(c=>c.id)));
      if (state.cards.length || state.frames.length || state.strokes.length) actions.fit = fitCards;
    }
    if (state.cards.length<cardLimit) actions.paste = ()=>pasteFromMenu(pasteAt);
    if (state.undo.length) actions.undo = ()=>undoBoard();
    if (state.redo.length) actions.redo = ()=>undoBoard(true);
    return {focus,actions,shortcuts};
  }

  function pasteSelection(event, placement) {
    if (!canEditBoard() || !ui.workspaces.isCanvas() || state.cards.length >= cardLimit || textEntry(event.target) || !event.clipboardData) return;
    const room = cardLimit - state.cards.length;
    const custom = event.clipboardData.getData(clipboardType);
    let incoming;
    if (custom && custom.length < 1_500_000) {
      try { incoming = JSON.parse(custom); } catch { /* Fall back to plain text. */ }
    }
    const ids = new Map(), cards = [];
    if (Array.isArray(incoming?.cards)) {
      for (const card of incoming.cards.slice(0, cardLimit)) {
        if (cards.length >= room) break;
        if (!card || typeof card.id !== "string" || ids.has(card.id) || !Number.isFinite(card.x) || !Number.isFinite(card.y)) continue;
        const id = crypto.randomUUID();
        const symbolId=card.shape==="symbol" && /^(?:icon|emoji|sticker)-[a-z0-9-]+$/.test(card.symbolId)?card.symbolId:null;
        const imageId=card.shape==="image" && state.images?.items.some(i=>i.id===card.imageId)?card.imageId:null;
        if(card.shape==="image" && !imageId)continue;
        ids.set(card.id, id);
        cards.push({id, imageId, symbolId, x: coordinate(card.x), y: coordinate(card.y),
          text: typeof card.text === "string" ? card.text.slice(0, 2000) : "",
          color: colors.includes(card.color) || /^#[0-9a-f]{6}$/i.test(card.color) ? card.color : "yellow",
          format: window.NoteeBoxTextStyle?.normalize?.(card.format)??null,
          shapeStyle:window.NoteeBoxShapeStyle?.normalize?.(card.shapeStyle)??null,
          tags:Array.isArray(card.tags)?card.tags.filter(t=>typeof t==="string"&&t.trim()&&t.length<=36&&!/[\r\n]/.test(t)).slice(0,12):null,
          reaction: ["👍","✅","❤️","⭐","❓","💡"].includes(card.reaction)?card.reaction:null,
          width: geo.box(card).width, height: geo.box(card).height, rotation: geo.box(card).rotation,
          shape: imageId?"image":symbolId?"symbol":["text", "process", "decision", "terminal", ...geo.shapeKinds].includes(card.shape) ? card.shape : "sticky"});
      }
    }
    if (!cards.length) {
      const plain = event.clipboardData.getData("text/plain");
      if (!plain.trim()) return;
      cards.push({id: crypto.randomUUID(), x: 0, y: 0, text: plain.slice(0, 2000), shape: "text", color: "paper"});
    }
    event.preventDefault();
    const cx = placement?.x ?? (ui.viewport.clientWidth / 2 - camera.x) / camera.zoom;
    const cy = placement?.y ?? (ui.viewport.clientHeight / 2 - camera.y) / camera.zoom;
    for (const [axis, endKey, center] of [["x", "right", cx], ["y", "bottom", cy]]) {
      const values = cards.map(card => card[axis]), min = Math.min(...values), max = Math.max(...values);
      const boxes=cards.map(geo.bounds), mid=(Math.min(...boxes.map(b=>b[axis]))+Math.max(...boxes.map(b=>b[endKey])))/2;
      const offset = Math.min(coordinateLimit - max, Math.max(-coordinateLimit - min, Math.round(center - mid + (placement ? 0 : 20))));
      for (const card of cards) card[axis] += offset;
    }
    if (Array.isArray(incoming?.connections)) {
      const pairs = new Set();
      for (const edge of incoming.connections.slice(0, edgeLimit)) {
        if (state.connections.length >= edgeLimit) break;
        const from = ids.get(edge?.from), to = ids.get(edge?.to);
        if (!from || !to || from === to || pairs.has(from + to)) continue;
        pairs.add(from + to);
        const directed = edge.directed === true;
        state.connections.push({from, to, directed, elbow: directed && edge.elbow === true,
          label: typeof edge.label === "string" ? edge.label.slice(0, 80) : null});
      }
    }
    if (Array.isArray(incoming?.groups)) {
      const grouped = new Set();
      for (const group of incoming.groups.slice(0, 100)) {
        if (state.groups.length >= 100) break;
        if (!Array.isArray(group?.members) || group.members.length > cardLimit) continue;
        const members = group.members.map(id => ids.get(id));
        if (members.length < 2 || new Set(members).size !== members.length || members.some(id => !id || grouped.has(id))) continue;
        members.forEach(id => grouped.add(id));
        state.groups.push({id: crypto.randomUUID(), members});
      }
    }
    if (pencil) setPencil(false);
    linking = undefined;
    state.cards.push(...cards);
    assignActiveLayer(cards.map(card=>card.id));
    for (const card of cards) insertCard(card);
    selectCards(new Set(cards.map(card => card.id)));
    drawLines();
    ui.viewport.focus({preventScroll: true});
    changed();
  }

  function replaceSearchText(kind,id,prior,replacement) {
    if (!canEditBoard() || state.error === "conflict") return false;
    if (kind==="card") {
      const card=state.cards.find(item=>item.id===id);
      if (!card || isLocked(id) || card.text!==prior || replacement.length>2000) return false;
      card.text=replacement; cardElements.get(id).querySelector("textarea").value=replacement;
    } else if (kind==="frame") {
      const frame=state.frames.find(item=>item.id===id);
      if (!frame || isLocked(id) || frame.title!==prior || replacement.length>120 || /[\r\n]/.test(replacement)) return false;
      frame.title=replacement; frameElements.get(id).querySelector(".board-frame-title").value=replacement;
      refreshFrameNav();
    } else if (kind==="connection") {
      const edge=state.connections.find(item=>JSON.stringify([item.from,item.to])===id);
      if (!edge || isLocked(edge.from) || isLocked(edge.to) || edge.label!==prior || replacement.length>80) return false;
      edge.label=replacement || null; drawLines();
    } else return false;
    changed();
    return true;
  }

  function changed(textKey) {
    const next = boardContent(state);
    if (next === state.baseline) return;
    state.redo.length = 0;
    if (state.baseline && (!textKey || state.textEdit !== textKey)) {
      state.undo.push(state.baseline);
      while (state.undo.length > 24 || (state.undo.length > 1 && state.undo.reduce((n,item)=>n+item.length,0)>8_000_000)) state.undo.shift();
    }
    state.textEdit = textKey;
    state.baseline = next;
    markDirty();
  }

  function markDirty() {
    state.edit++;
    if (state.error === "saveFailed") state.error = undefined;
    if (!state.error && !state.saving) schedule(state);
    sync(state);
  }

  function schedule(model) {
    clearTimeout(model.timer);
    model.timer = setTimeout(() => { void save(model); }, 320);
  }

  async function save(model) {
    clearTimeout(model.timer);
    model.timer = undefined;
    if (model.saving || model.error || model.edit === model.sent) return;
    const edit = model.edit;
    model.saving = true;
    sync(model);
    try {
      const body = JSON.stringify({ ...Object.fromEntries(contentKeys.map(key=>[key,model[key]])), geometryVersion: 1, workspaceVersion: 2, revision: model.revision });
      const response = await fetch(endpoint(model), {
        method: "PUT", headers: { "Content-Type": "application/json", "X-Notes-Request": "1" }, body,
      });
      if (response.status === 409) { model.error = "conflict"; return; }
      if (!response.ok) throw new Error(String(response.status));
      const result = await response.json();
      model.revision = result.revision;
      model.sent = edit;
      host.dispatchEvent(new Event("boards-changed"));
    } catch { model.error = "saveFailed"; }
    finally {
      model.saving = false;
      if (!model.error && model.edit !== model.sent) schedule(model);
      sync(model);
    }
  }

  function recover() {
    if (state.error === "conflict") {
      if (state.edit !== state.sent && !window.confirm(strings.reloadConfirm)) return;
      void load(state);
    } else if (state.error === "loadFailed") void load(state);
    else {
      state.error = undefined;
      void save(state);
    }
  }

  function sync(model) {
    if (model !== state) return;
    ui.find.refresh();
    const editable = Boolean(model.ready && !model.loading && !model.saving && !model.error && model.edit === model.sent);
    host.dispatchEvent(new CustomEvent("board-state", { detail: {
      id: model.id, revision: model.revision, name: model.name, day: model.day, editable
    } }));
    ui.add.disabled = !model.ready || model.loading || model.cards.length >= cardLimit;
    ui.shapeLibrary.disabled = ui.add.disabled;
    for (const shape of ui.shapeButtons) shape.disabled = ui.add.disabled;
    ui.addText.disabled = ui.add.disabled;
    ui.undo.disabled = !model.ready || model.loading || !model.undo.length;
    ui.redo.disabled = !model.ready || model.loading || !model.redo.length;
    ui.handTool.disabled = !model.ready || model.loading;
    queueMap();
    ui.addFrameButton.disabled = !model.ready || model.loading || model.frames.length >= frameLimit;
    ui.addFrameButton.lastElementChild.textContent = model.frames.length >= frameLimit ? strings.frameLimit : strings.frame + " · F";
    ui.pen.disabled = ui.lassoButton.disabled = ui.marqueeButton.disabled = ui.groupButton.disabled = ui.ungroupButton.disabled = ui.arrange.disabled = !model.ready || model.loading;
    ui.pen.setAttribute("aria-pressed", String(pencil));
    ui.penTools.hidden = ui.hit.hidden = !pencil;
    const erasing = ["erase","erasePart"].includes(ui.penMode.value);
    ui.ink.hidden = ui.width.hidden = erasing;
    ui.eraseSize.hidden=!erasing;
    if(!erasing || !pencil) ui.eraseIndicator.hidden=true;
    ui.hit.classList.toggle("is-erasing", erasing);
    ui.undoInk.disabled = !model.strokes.length;
    ui.add.lastElementChild.textContent = model.cards.length >= cardLimit ? strings.limit : strings.add + " · N";
    ui.retry.hidden = !model.error;
    ui.retry.textContent = model.error === "conflict" ? strings.reload : strings.retry;
    ui.stateLabel.textContent = model.error ? strings[model.error]
      : model.edit !== model.sent ? strings.saving : model.sent ? strings.saved : "";
    ui.workspaces.refresh(model,ui.stateLabel.textContent,Boolean(model.error),ui.retry.textContent);
    ui.stateLabel.dataset.state = model.error ? "error" : model.edit !== model.sent ? "saving" : model.sent ? "saved" : "";
    ui.viewport.setAttribute("aria-busy", String(Boolean(model.loading)));
    ui.viewport.inert = Boolean(model.loading);
    ui.color.disabled = !selected || isLocked(selected) || model.loading || model.cards.find(card => card.id === selected)?.shape === "text";
    ui.remove.disabled = !selected || isLocked(selected) || model.loading;
    ui.link.disabled = !selected || isLocked(selected) || model.cards.length < 2 || model.loading;
    ui.empty.hidden = model.cards.length > 0 || model.strokes.length > 0 || model.frames.length > 0 || pencil || Boolean(model.error);
    ui.emptyText.textContent = model.loading || !model.ready ? strings.loading : strings.empty;
  }

  function drawCards() {
    finishLayout();
    for (const node of cardElements.values()) node.remove();
    cardElements.clear();
    frameElements.clear();
    ui.framesLayer.replaceChildren();
    for (const frame of state.frames) insertFrame(frame);
    drawInk();
    for (const card of state.cards) insertCard(card);
    paintStack(); refreshFrameNav(true);
    updateSelection();
    drawLines();
    sync(state);
  }

  function insertCard(card) {
    const container = element("article", "board-sticky");
    container.dataset.color = card.color;
    if(/^#[a-f0-9]{6}$/i.test(card.color)){
      container.style.setProperty("--sticky-paper",card.color);
      const n=parseInt(card.color.slice(1),16),l=.2126*(n>>16)+.7152*((n>>8)&255)+.0722*(n&255);
      container.style.setProperty("--sticky-ink",l<125?"#ffffff":"#172030");
    }
    container.dataset.card = card.id;
    container.dataset.shape = card.shape || "sticky";
    const face = geo.shapeFace(card.shape);
    if(card.shape==="symbol"){
      const glyph=window.NoteeBoxSymbols?.render(card.symbolId);
      if(glyph){const figure=element("span","board-symbol-face");figure.setAttribute("aria-hidden","true");figure.append(glyph);container.append(figure);}
    }
    if(card.shape==="image"){
      const image=state.images?.items.find(i=>i.id===card.imageId);
      if(image){const picture=element("img","board-image-picture");picture.src="data:"+image.mime+";base64,"+image.data;picture.alt=image.alt || image.name;picture.draggable=false;container.append(picture);}
    }
    if(face) container.append(face);
    if(window.NoteeBoxShapeStyle)window.NoteeBoxShapeStyle.paint(container,card.shapeStyle);
    const isText = card.shape === "text";
    const handle = iconButton(isText ? strings.moveText : strings.move, "M6 8h12M6 12h12m-12 4h12", event => {
      if ((!event.detail || linking) && !event.shiftKey && !event.ctrlKey && !event.metaKey) pickCard(card.id);
    }, "board-handle");
    handle.title = isText ? strings.moveTextHint : strings.moveHint;
    const field = element("textarea", "board-note-text");
    field.value = card.text;
    field.maxLength = 2000;
    field.placeholder = isText ? strings.writeText : card.shape && card.shape !== "sticky" ? strings.caption : strings.write;
    field.setAttribute("aria-label", strings[card.shape] || geo.shapeName(card.shape,document.documentElement.lang) || strings.note);
    field.readOnly = isLocked(card.id);
    window.NoteeBoxTextStyle?.paint(field,card.format);
    field.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        ui.viewport.focus({preventScroll:true});
      }
    });
    field.addEventListener("input", () => { if (!isLocked(card.id)) { card.text = field.value; changed(card.id); } });
    field.addEventListener("blur", () => { if (state.textEdit === card.id) state.textEdit = undefined; });
    container.addEventListener("focusin", () => { if (!linking && !selectedIds.has(card.id)) selectCard(card.id); });
    container.addEventListener("click", event => { if (linking && event.target !== handle && !handle.contains(event.target)) pickCard(card.id); });
    container.addEventListener("dblclick", event => {
      if (event.button || linking || event.target.closest("button") || isLocked(card.id) || document.activeElement===field) return;
      event.preventDefault();
      editCardText(container);
    });
    container.addEventListener("pointerdown", event => {
      if (event.button || linking || !canEditBoard() || event.target.closest(".board-transform-grip")) return;
      if (event.target===field && document.activeElement===field && !event.altKey) return;
      event.preventDefault();
      ui.viewport.focus({preventScroll:true});
      if (event.shiftKey || event.ctrlKey || event.metaKey) {
        const next = new Set(selectedIds);
        const members = groupOf(card.id)?.members ?? [card.id];
        if (next.has(card.id)) for (const id of members) next.delete(id);
        else for (const id of members) next.add(id);
        selectCards(next);
        return;
      }
      if (!selectedIds.has(card.id)) selectCard(card.id);
      if (selectionLocked()) return;
      move = { id:card.id, pointerId:event.pointerId, container, copy:event.altKey, apply:cardMovement(card.id),
        left:event.clientX, top:event.clientY, nodes:[...selectedIds].map(id=>cardElements.get(id)) };
      container.setPointerCapture(event.pointerId);
    });
    container.addEventListener("pointermove", event => {
      if (move?.id !== card.id || move.pointerId !== event.pointerId) return;
      const dx = event.clientX-move.left, dy = event.clientY-move.top;
      if (!move.started) {
        if (Math.hypot(dx,dy)<4) return;
        move.started = true;
        ui.viewport.classList.add("moving-card");
        if (move.copy) move.preview = copyPreview(move.nodes);
        else for (const node of move.nodes) node.classList.add("is-moving");
      }
      move.dx = dx/camera.zoom;
      move.dy = dy/camera.zoom;
      if (move.copy) move.preview.style.translate = move.dx+"px "+move.dy+"px";
      else move.apply(move.dx,move.dy,event.altKey);
    });
    const finish = event => {
      if (move?.id !== card.id || move.pointerId !== event.pointerId) return;
      finishCardMove(event.type==="pointerup");
    };
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) container.addEventListener(name, finish);
    handle.addEventListener("keydown", event => {
      const step = arrowSteps[event.key];
      if (!step || event.defaultPrevented) return;
      event.preventDefault();
      const interval = event.shiftKey ? 30 : 8;
      if (!selectedIds.has(card.id)) selectCard(card.id);
      if (cardMovement()(step[0] * interval, step[1] * interval)) changed();
    });
    container.append(handle, field);
    if(card.reaction || card.tags?.length){
      const info=element("span","board-sticky-metadata",[(card.reaction??""),...(card.tags??[]).map(t=>"#"+t)].filter(Boolean).join(" "));
      info.title=info.textContent;container.append(info);
    }
    geo.attach(container,card,{
      point: pointOf,
      canEdit:()=>shown && state.ready && !state.loading && !isLocked(card.id) && selectedIds.size===1 && selectedIds.has(card.id) && !pencil && !linking && !hand && !spacePan,
      onPaint:()=>{paintPosition(card);drawLines();},onCommit:()=>changed()
    });
    cardElements.set(card.id, container);
    paintPosition(card);
    container.style.zIndex = String(state.cards.indexOf(card));
    ui.cardsLayer.append(container);
    return field;
  }

  function editCardText(container) {
    const field = container.querySelector("textarea");
    field.focus({preventScroll:true});
    field.select();
  }

  function copyPreview(nodes) {
    const preview = element("div","board-copy-preview");
    preview.inert = true;
    for (const node of nodes) {
      const clone = node.cloneNode(true);
      clone.removeAttribute("data-card");
      clone.classList.remove("can-transform","is-selected");
      preview.append(clone);
    }
    ui.layer.append(preview);
    return preview;
  }

  function finishCardMove(commit) {
    if (!move) return;
    const drag = move;
    move = undefined;
    if (drag.container.hasPointerCapture(drag.pointerId)) drag.container.releasePointerCapture(drag.pointerId);
    ui.viewport.classList.remove("moving-card");
    for (const node of drag.nodes) node.classList.remove("is-moving");
    ui.snapGuides.replaceChildren();
    drag.preview?.remove();
    if (!drag.started) {
      if (commit && drag.copy) selectCards(new Set([drag.id]),false);
    } else if (drag.copy) {
      if (commit) duplicateSelection({dx:drag.dx,dy:drag.dy});
    } else if (commit) changed();
    else drag.apply(0,0,true);
  }

  function addCard(point, shape) {
    if (!state.ready || state.loading || state.cards.length >= cardLimit) return;
    if (pencil) setPencil(false);
    const box = ui.viewport.getBoundingClientRect();
    const center = point ?? { x: box.width / 2, y: box.height / 2 };
    let x = (center.x - camera.x) / camera.zoom - cardWidth / 2;
    let y = (center.y - camera.y) / camera.zoom - cardHeight / 2;
    if (!point) {
      // Try the closest visible unoccupied slot before stacking cards on a small screen.
      const positions = [[0,0], [1,0], [-1,0], [0,1], [0,-1], [1,1], [-1,1], [1,-1], [-1,-1]];
      const slot = positions.map(([dx, dy]) => [x + dx * (cardWidth + 32), y + dy * (cardHeight + 32)])
        .find(([left, top]) => left * camera.zoom + camera.x >= 0 && top * camera.zoom + camera.y >= 0
          && (left + cardWidth) * camera.zoom + camera.x <= box.width
          && (top + cardHeight) * camera.zoom + camera.y <= box.height
          && !state.cards.some(card => Math.abs(card.x - left) < cardWidth + 8 && Math.abs(card.y - top) < cardHeight + 8));
      const offset = (state.cards.length % 4) * 16;
      [x, y] = slot ?? [x + offset, y + offset];
    }
    const card = {
      id: crypto.randomUUID(), text: "", color: shape === "text" ? "paper" : shape ? "blue" : "yellow", shape,
      x: coordinate(x), y: coordinate(y),
    };
    if(shape==="square"||shape==="circle"){card.width=card.height=cardHeight;card.x=coordinate(card.x+(cardWidth-cardHeight)/2);}
    state.cards.push(card);
    assignActiveLayer([card.id]);
    const field = insertCard(card);
    linking = undefined;
    selectCard(card.id);
    appear(cardElements.get(card.id));
    field.focus({ preventScroll: true });
    changed();
  }

  function removeCard() { deleteSelected(); }

  const layerIndexes=new WeakMap();
  function layerIndex(){
    const data=state?.layers;if(!data) return null;
    let mapped=layerIndexes.get(data);
    if(!mapped){let items=new Map(data.items.map((item,index)=>[item.id,{...item,rank:data.items.length-index}]));
      mapped={items,assignments:new Map(data.assignments.map(m=>[m.objectId,m.layerId]))};layerIndexes.set(data,mapped);}
    return mapped;
  }
  function layerOf(id) { const data=layerIndex();return data?.items.get(data.assignments.get(id)); }
  function isLayerHidden(id) { return layerOf(id)?.visible===false; }
  function isLocked(id) { return state.lockedIds.includes(id) || layerOf(id)?.locked===true; }
  function assignActiveLayer(ids){
    const active=state.layers?.activeId, layer=layerIndex()?.items.get(active);
    if(!layer || !layer.visible || layer.locked) return;
    state.layers={...state.layers, assignments:[...state.layers.assignments,...ids.map(objectId=>({objectId,layerId:active}))]};
  }
  function mixedLayers(ids){return new Set([...ids].map(id=>layerOf(id)?.id??null)).size>1;}
  function selectionLocked() { return [...selectedIds].some(isLocked); }

  function toggleLocks(ids) {
    if(ids.some(id=>layerOf(id)?.locked)) return;
    if (!state?.ready || state.loading || !ids.length) return;
    const locks = new Set(state.lockedIds);
    const unlocking = ids.every(id => locks.has(id));
    for (const id of ids) { if (unlocking) locks.delete(id); else locks.add(id); }
    state.lockedIds = [...locks];
    linking = move = undefined;
    for (const id of ids) if (frameElements.has(id)) paintFrameLock(id);
    updateSelection(); changed();
  }

  function paintStack() {
    state.cards.forEach((card,index)=>{
      const node=cardElements.get(card.id);if(node)node.style.zIndex=String((layerOf(card.id)?.rank??0)*(cardLimit+1)+index);
    });
  }

  function reorderCards(action) {
    if (!state?.ready || state.loading || !selectedIds.size || selectionLocked()) return;
    const has = card => selectedIds.has(card.id);
    let next = [...state.cards];
    if (action === "front" || action === "back") {
      const chosen = next.filter(has), rest = next.filter(c => !has(c));
      next = action === "front" ? [...rest, ...chosen] : [...chosen, ...rest];
    } else if (action === "forward") {
      for (let i = next.length - 2; i >= 0; i--)
        if (has(next[i]) && !has(next[i + 1])) [next[i], next[i + 1]] = [next[i + 1], next[i]];
    } else if (action === "backward") {
      for (let i = 1; i < next.length; i++)
        if (has(next[i]) && !has(next[i - 1])) [next[i], next[i - 1]] = [next[i - 1], next[i]];
    } else return;
    if (next.every((card, i) => card === state.cards[i])) return;
    state.cards = next;
    paintStack(); changed();
  }

  function groupOf(id) { return state.groups.find(group => group.members.includes(id)); }

  function selectedGroups() { return state.groups.filter(group => group.members.some(id => selectedIds.has(id))); }

  function groupSelection() {
    if (selectedIds.size < 2 || selectionLocked() || mixedLayers(selectedIds) || selectedGroups().length || !state.ready || state.loading) return;
    state.groups.push({ id: crypto.randomUUID(), members: [...selectedIds] });
    updateSelection();
    focusSelectedHandle();
    changed();
  }

  function ungroupSelection() {
    if (!state.ready || state.loading || selectionLocked()) return;
    const groups = selectedGroups();
    if (!groups.length) return;
    state.groups = state.groups.filter(group => !groups.includes(group));
    updateSelection();
    focusSelectedHandle();
    changed();
  }

  function focusSelectedHandle() {
    cardElements.get(selectedIds.values().next().value)?.querySelector(".board-handle")?.focus({preventScroll:true});
  }

  function selectCards(ids,includeGroup=true) {
    if(includeGroup)for (const group of state.groups) if (group.members.some(id => ids.has(id)))
      for (const id of group.members) ids.add(id);
    ids=new Set([...ids].filter(id=>!isLayerHidden(id)));
    selectedIds = ids;
    selected = ids.size === 1 ? ids.values().next().value : undefined;
    updateSelection();
  }

  function selectCard(id) { selectCards(new Set(id ? [id] : [])); }

  // Stay clear of occupied lanes, including the rotated outline of each card.
  function adjacentCard(source, dx, dy) {
    if (state.cards.length >= cardLimit) return;
    const b = geo.bounds(source);
    const stepX = Math.ceil(b.right - b.x) + 72;
    const stepY = Math.ceil(b.bottom - b.y) + 72;
    const occupied = state.cards.filter(c => !isLayerHidden(c.id)).map(geo.bounds);
    for (let i=0; i<=occupied.length; i++) {
      const row = Math.ceil(i/2) * (i%2 ? 1 : -1);
      const x = Math.round(source.x + (dx + row*Math.abs(dy))*stepX);
      const y = Math.round(source.y + (dy + row*Math.abs(dx))*stepY);
      if (Math.abs(x)>coordinateLimit || Math.abs(y)>coordinateLimit) continue;
      const card = {x, y, text:"", color:source.color, shape:source.shape,
        width:source.width, height:source.height, rotation:source.rotation,
        shapeStyle:structuredClone(source.shapeStyle), format:structuredClone(source.format)};
      const box = geo.bounds(card);
      if (occupied.every(o => o.right+8<=box.x || o.x>=box.right+8 || o.bottom+8<=box.y || o.y>=box.bottom+8)) return card;
    }
  }

  function buildQuickLinks(layer, ru) {
    const ports = element("div","board-ports");
    const ghost = element("div","board-link-ghost");
    ghost.setAttribute("aria-hidden","true");
    const wire = svg("svg",{class:"board-link-preview","aria-hidden":"true"});
    const line = svg("line",{"vector-effect":"non-scaling-stroke"});
    const head = svg("path",{d:"M0 0 L-10 -5 L-10 5 Z"});
    wire.append(line,head);
    layer.append(wire,ghost,ports);
    let source, drag, target, hoverTimer;
    ports.hidden = ghost.hidden = true;
    wire.style.display = "none";

    function clear() {
      clearTimeout(hoverTimer);
      const old = drag;
      drag = undefined;
      if (old?.node.hasPointerCapture(old.id)) old.node.releasePointerCapture(old.id);
      target?.classList.remove("is-link-target");
      target = undefined;
      wire.style.display = "none";
      ghost.hidden = true;
      ports.classList.remove("is-connecting");
    }
    function position(card) {
      const b = geo.bounds(card);
      Object.assign(ports.style,{left:b.x+"px", top:b.y+"px", width:(b.right-b.x)+"px", height:(b.bottom-b.y)+"px"});
    }
    function select(card) {
      clear();
      source = card && !isLocked(card.id) && !linking && !["text","symbol","image"].includes(card.shape)
        && state.connections.length < edgeLimit ? card : undefined;
      ports.hidden = !source;
      if (source) position(source);
    }
    function preview(other, point) {
      let route;
      if (other) route = geo.route(source,other);
      else {
        const {cx,cy} = geo.box(source);
        const a = geo.anchor(source,point.x-cx,point.y-cy);
        route = {x1:a.x, y1:a.y, x2:point.x, y2:point.y};
      }
      wire.style.display = route ? "" : "none";
      if (!route) return;
      const {x1,y1,x2,y2} = route;
      for (const [key,value] of Object.entries({x1,y1,x2,y2})) line.setAttribute(key,value);
      const angle = Math.atan2(y2-y1,x2-x1)*180/Math.PI;
      head.setAttribute("transform","translate("+x2+" "+y2+") rotate("+angle+") scale("+(1/camera.zoom)+")");
    }
    function suggest(dx,dy) {
      if (!source || drag || !canEditBoard() || flight) return;
      const next = adjacentCard(source,dx,dy);
      if (!next) return;
      const face = geo.shapeFace(next.shape);
      ghost.replaceChildren(...(face ? [face] : []));
      geo.paint(ghost,next);
      ghost.hidden = false;
      preview(next);
    }
    function connect(other, create) {
      if (!source || !other || !canEditBoard() || isLocked(source.id) || state.connections.length >= edgeLimit) return;
      if (create) {
        other.id = crypto.randomUUID();
        state.cards.push(other);
        assignActiveLayer([other.id]);
        insertCard(other);
      }
      const edge = {from:source.id,to:other.id,directed:true};
      state.connections.push(edge);
      selectCard(other.id);
      drawLines(edge);
      changed();
      if (create) {
        const node = cardElements.get(other.id);
        appear(node);
        const field = node.querySelector("textarea");
        // Until the first edit, Ctrl+Z should undo the combined card and connector.
        const pending = new AbortController();
        for (const type of ["input","blur"]) field.addEventListener(type,()=>pending.abort(),{signal:pending.signal});
        field.addEventListener("keydown",event=>{
          if ((event.ctrlKey||event.metaKey) && !event.shiftKey && event.code==="KeyZ" && !event.repeat) {
            event.preventDefault();
            pending.abort();
            undoBoard();
          }
        },{signal:pending.signal});
        field.focus({preventScroll:true});
        revealCard(other);
      } else ui.viewport.focus({preventScroll:true});
    }
    function dragTo(event) {
      if (!drag || drag.id !== event.pointerId) return;
      if (!drag.moved && Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<5) return;
      drag.moved = true;
      ghost.hidden = true;
      ports.classList.add("is-connecting");
      const node = document.elementFromPoint(event.clientX,event.clientY)?.closest(".board-sticky");
      const id = node?.dataset.card;
      const valid = id && id !== source.id && !isLocked(id) && !isLayerHidden(id)
        && !state.connections.some(e=>e.from===source.id && e.to===id || !e.directed && e.to===source.id && e.from===id);
      drag.other = valid ? state.cards.find(c=>c.id===id) : undefined;
      if (target !== node) target?.classList.remove("is-link-target");
      target = drag.other ? node : undefined;
      target?.classList.add("is-link-target");
      preview(drag.other,pointOf(event));
    }
    const names = ru ? ["слева","справа","сверху","снизу"] : ["left","right","above","below"];
    Object.values(arrowSteps).forEach(([dx,dy],i)=>{
      const node = element("button","board-port");
      node.type = "button";
      node.dataset.side = ["left","right","top","bottom"][i];
      node.title = ru ? "Добавить "+names[i]+" или потянуть к другой карточке" : "Add "+names[i]+" or drag to another card";
      node.setAttribute("aria-label",node.title);
      node.style.left = (dx+1)*50+"%";
      node.style.top = (dy+1)*50+"%";
      node.style.setProperty("--port-x",dx*14+"px");
      node.style.setProperty("--port-y",dy*14+"px");
      ports.append(node);
      node.addEventListener("pointerenter",e=>{
        clearTimeout(hoverTimer);
        if (!e.buttons && e.pointerType!=="touch") hoverTimer=setTimeout(()=>suggest(dx,dy),100);
      });
      node.addEventListener("focus",()=>suggest(dx,dy));
      for (const type of ["pointerleave","blur"]) node.addEventListener(type,()=>{
        clearTimeout(hoverTimer);
        if (!drag) clear();
      });
      node.addEventListener("pointerdown",e=>{
        if (e.button!==0 || !source || drag || !canEditBoard()) return;
        e.preventDefault();
        clearTimeout(hoverTimer);
        drag = {node,id:e.pointerId,x:e.clientX,y:e.clientY};
        node.setPointerCapture(e.pointerId);
      });
      node.addEventListener("pointermove",dragTo);
      node.addEventListener("pointerup",e=>{
        if (!drag || e.pointerId!==drag.id) return;
        dragTo(e);
        const {moved,other} = drag;
        clear();
        connect(moved ? other : adjacentCard(source,dx,dy),!moved);
      });
      for (const type of ["pointercancel","lostpointercapture"]) node.addEventListener(type,e=>{
        if (drag?.id===e.pointerId) clear();
      });
      node.addEventListener("click",e=>{if (!e.detail && source && !e.pointerType) connect(adjacentCard(source,dx,dy),true);});
    });
    return {select,position,clear,get active(){return Boolean(drag);}};
  }

  function revealCard(card) {
    const b = geo.bounds(card), z = camera.zoom;
    const w = ui.viewport.clientWidth, h = ui.viewport.clientHeight;
    const shift = (lo,hi,min,max) => hi-lo>max-min ? (min+max-lo-hi)/2 : Math.max(0,min-lo)+Math.min(0,max-hi);
    const dx = shift(b.x*z+camera.x,b.right*z+camera.x,76,w-32);
    const dy = shift(b.y*z+camera.y,b.bottom*z+camera.y,36,h-ui.contextual.offsetHeight-82);
    if (dx || dy) flyTo({x:camera.x+dx,y:camera.y+dy,zoom:z},230);
  }

  function appear(node) {
    if (!reducedMotion.matches) node.animate([{opacity:.3,translate:"0 7px"},{opacity:1,translate:"0 0"}],
      {duration:210,easing:"cubic-bezier(.16,1,.3,1)"});
  }

  function pickCard(id) {
    if (!linking && selectedIds.size > 1 && selectedIds.has(id)) return;
    if (linking && (isLocked(linking) || isLocked(id))) { linking = undefined; selectCard(id); return; }
    if (linking && linking !== id) {
      const index = state.connections.findIndex(edge =>
        (edge.from === linking && edge.to === id) || (!edge.directed && edge.to === linking && edge.from === id));
      if (index >= 0) state.connections.splice(index, 1);
      else if (state.connections.length < edgeLimit) state.connections.push({ from: linking, to: id, directed: true, label: ui.edgeLabel.value.trim() || null, elbow: ui.elbowCheck.checked });
      ui.edgeLabel.value = "";
      linking = undefined;
      drawLines();
      changed();
    }
    selectCard(id);
  }

  function updateSelection() {
    for (const [id, container] of cardElements) {
      container.hidden=isLayerHidden(id);
      container.classList.toggle("is-selected", selectedIds.has(id));
      const locked = isLocked(id);
      container.classList.toggle("can-transform", selectedIds.size===1 && selectedIds.has(id) && !locked);
      container.classList.toggle("is-locked", locked);
      container.querySelector("textarea").readOnly = locked;
      const handle = container.querySelector(".board-handle");
      handle.title = locked ? strings.locked : container.dataset.shape === "text" ? strings.moveTextHint : strings.moveHint;
    }
    const blocked = selectionLocked();
    ui.lockButton.hidden = !selectedIds.size || [...selectedIds].some(id=>layerOf(id)?.locked);
    ui.lockButton.textContent = [...selectedIds].every(isLocked) ? strings.unlock : strings.lock;
    ui.layers.hidden = !selectedIds.size || blocked || selectedIds.size >= state.cards.length;
    const card = state.cards.find(item => item.id === selected);
    ui.contextual.hidden = !selectedIds.size;
    ui.selection.hidden = !card;
    ui.selectionCount.hidden = selectedIds.size < 2;
    const groups = selectedGroups();
    const oneGroup = groups.length === 1 && groups[0].members.length === selectedIds.size;
    ui.selectionCount.value = `${oneGroup ? strings.groupSize : strings.selectionSize}: ${selectedIds.size}`;
    ui.groupButton.hidden = blocked || mixedLayers(selectedIds) || selectedIds.size < 2 || groups.length > 0;
    ui.ungroupButton.hidden = blocked || !groups.length;
    const units = selectedIds.size - groups.reduce((count, group) => count + group.members.length - 1, 0);
    ui.arrange.hidden = blocked || units < 2;
    ui.distributeOptions.forEach(option => { option.disabled = units < 3; });
    ui.arrangeHint.hidden = true;
    const isText = card?.shape === "text";
    ui.color.hidden = isText;
    ui.color.disabled = blocked || !card || isText;
    ui.color.value = card?.color ?? "";
    ui.shapeType.hidden = !card || isText || (card.shape==="image"||card.shape==="symbol");ui.shapeType.disabled=blocked;
    ui.shapeType.value=({process:"rectangle",decision:"diamond",terminal:"rounded"})[card?.shape] ?? card?.shape ?? "sticky";
    ui.geometryEdit.hidden=!card || blocked;
    updateGeometryReadout(card);
    const removeLabel = isText ? strings.removeText : strings.remove;
    ui.remove.setAttribute("aria-label", removeLabel);
    ui.remove.title = removeLabel;
    ui.remove.disabled = blocked || !card;
    ui.link.disabled = blocked || !card || state.cards.length < 2;
    ui.link.setAttribute("aria-pressed", String(Boolean(linking)));
    ui.elbow.hidden = ui.edgeLabel.hidden = ui.tip.hidden = !linking;
    host.classList.toggle("is-linking", Boolean(linking));
    ui.quick.select(card);
  }

  function coordinate(value) { return Math.min(coordinateLimit, Math.max(-coordinateLimit, Math.round(value))); }

  function selectionUnits() {
    const byId = new Map(state.cards.map(card => [card.id, card]));
    const assigned = new Set();
    const units = [];
    for (const id of selectedIds) {
      if (assigned.has(id)) continue;
      const cards = (groupOf(id)?.members ?? [id]).map(member => byId.get(member)).filter(Boolean);
      if (!cards.length) continue;
      for (const card of cards) assigned.add(card.id);
      const bs=cards.map(geo.bounds);
      units.push({cards,x:Math.min(...bs.map(b=>b.x)),y:Math.min(...bs.map(b=>b.y)),right:Math.max(...bs.map(b=>b.right)),bottom:Math.max(...bs.map(b=>b.bottom))});
    }
    return units;
  }

  // Commit one final layout, then animate only the display coordinates. Undo and
  // autosave never see intermediate positions. Keep large diagrams interactive.
  function finishLayout() {
    if (!layoutMotion) return;
    cancelAnimationFrame(layoutMotion.frame);
    for (const {node} of layoutMotion.items) node.style.translate = "";
    layoutMotion = undefined;
    drawLines();
  }

  function animateLayout(before) {
    changed();
    const items = before.filter(({card,x,y})=>x!==card.x || y!==card.y);
    if (reducedMotion.matches || !items.length || state.connections.length>100) return drawLines();
    const start = performance.now();
    layoutMotion = {items};
    function tick(now) {
      const progress = Math.max(0,(now-start)/240);
      if (progress>=1 || reducedMotion.matches) return finishLayout();
      const remaining = (1-progress) ** 4;
      const preview = new Map();
      for (const {card,node,x,y} of items) {
        const dx = (x-card.x)*remaining, dy = (y-card.y)*remaining;
        node.style.translate = dx+"px "+dy+"px";
        preview.set(card.id,{...card,x:card.x+dx,y:card.y+dy});
      }
      if (state.connections.length || state.comments) drawLines(undefined,preview);
      layoutMotion.frame = requestAnimationFrame(tick);
    }
    tick(start);
  }

  function startLayout(cards) {
    finishLayout();
    return cards.map(card=>({card,node:cardElements.get(card.id),x:card.x,y:card.y}));
  }

  function arrangeSelection(action) {
    if (!state?.ready || state.loading || selectionLocked()) return;
    ui.arrangeHint.hidden = true;
    const units = selectionUnits();
    const distributing = action === "distributeX" || action === "distributeY";
    if (units.length < (distributing ? 3 : 2)) return;
    const horizontal = ["left", "center", "right", "distributeX"].includes(action);
    const axis = horizontal ? "x" : "y", end = horizontal ? "right" : "bottom";
    const destinations = new Map();
    if (distributing) {
      units.sort((a,b) => a[axis] - b[axis] || a[end] - b[end]);
      const first = units[0][axis], last = units[units.length - 1][end];
      const width = units.reduce((sum, unit) => sum + unit[end] - unit[axis], 0);
      const gap = (last - first - width) / (units.length - 1);
      if (gap < -1e-6) {
        ui.arrangeHint.textContent = strings.spacingShort;
        ui.arrangeHint.hidden = false;
        return;
      }
      let start = first;
      for (const unit of units) {
        destinations.set(unit, start);
        start += unit[end] - unit[axis] + Math.max(0, gap);
      }
    } else {
      const leading = action === "left" || action === "top";
      const trailing = action === "right" || action === "bottom";
      const first = Math.min(...units.map(unit => unit[axis]));
      const last = Math.max(...units.map(unit => unit[end]));
      for (const unit of units) {
        const size = unit[end] - unit[axis];
        destinations.set(unit, leading ? first : trailing ? last - size : (first + last - size) / 2);
      }
    }
    const before = startLayout(units.flatMap(unit=>unit.cards));
    for (const [unit, destination] of destinations) {
      const delta = Math.max(-coordinateLimit - Math.min(...unit.cards.map(c=>c[axis])),
        Math.min(coordinateLimit - Math.max(...unit.cards.map(c=>c[axis])), destination - unit[axis]));
      if (Math.abs(delta) < 1e-6) continue;
      for (const card of unit.cards) {
        card[axis] += delta;
        paintPosition(card);
      }
    }
    animateLayout(before);
  }

  function cardMovement(pointerAnchorId) {
    if (selectionLocked()) return () => false;
    const cards = state.cards.filter(card => selectedIds.has(card.id)).map(card => ({card, x:card.x, y:card.y}));
    const anchor = pointerAnchorId && gridVisible && snapToGrid && cards.find(c => c.card.id === pointerAnchorId);
    const step = gridStep(camera.zoom);
    const minX = Math.ceil(-coordinateLimit - Math.min(...cards.map(c => c.x)));
    const minY = Math.ceil(-coordinateLimit - Math.min(...cards.map(c => c.y)));
    const maxX = Math.floor(coordinateLimit - Math.max(...cards.map(c => c.x)));
    const maxY = Math.floor(coordinateLimit - Math.max(...cards.map(c => c.y)));
    const base=pointerAnchorId?cards.find(c=>c.card.id===pointerAnchorId):null;
    return (offsetX, offsetY, temporaryOff=false) => {
      if (!cards.length) return false;
      // A click without a drag must never shift an off-grid object.
      const moved = Math.abs(offsetX) + Math.abs(offsetY) > 0;
      const snap=base&&moved&&!temporaryOff&&snapToObjects?findObjectSnap(base.card,base.x+offsetX,base.y+offsetY):{};
      const x = Math.max(minX, Math.min(maxX,snap.x?offsetX+snap.x.delta:anchor&&moved&&!temporaryOff?snapOffset(anchor.x,offsetX,step):Math.round(offsetX)));
      const y = Math.max(minY, Math.min(maxY,snap.y?offsetY+snap.y.delta:anchor&&moved&&!temporaryOff?snapOffset(anchor.y,offsetY,step):Math.round(offsetY)));
      ui.snapGuides.replaceChildren();
      for(const axis of ["x","y"]) if(snap[axis]){const guide=element("span","board-snap-guide "+axis);
        guide.style[axis==="x"?"left":"top"]=snap[axis].position+"px";
        guide.style[axis==="x"?"top":"left"]=snap[axis].from+"px";
        guide.style[axis==="x"?"height":"width"]=Math.max(1,snap[axis].to-snap[axis].from)+"px";ui.snapGuides.append(guide);
      }
      for (const item of cards) {
        item.card.x = item.x + x;
        item.card.y = item.y + y;
        paintPosition(item.card);
      }
      drawLines();
      return x !== 0 || y !== 0;
    };
  }

  function findObjectSnap(card,x,y){
    const moving=geo.bounds({...card,x,y}), result={}, pixel=7/camera.zoom;
    const values=(b,axis)=>axis==="x"?[b.x,(b.x+b.right)/2,b.right]:[b.y,(b.y+b.bottom)/2,b.bottom];
    for(const fixed of state.cards){
      if(selectedIds.has(fixed.id)||isLayerHidden(fixed.id))continue;
      const target=geo.bounds(fixed);
      for(const axis of ["x","y"]){
        const [low,,high]=values(moving,axis==="x"?"y":"x"), [otherLow,,otherHigh]=values(target,axis==="x"?"y":"x");
        if(Math.max(low,otherLow)-Math.min(high,otherHigh)>80/camera.zoom)continue;
        for(const a of values(moving,axis))for(const b of values(target,axis)){
          const delta=b-a;
          if(Math.abs(delta)>pixel || result[axis]&&Math.abs(delta)>=Math.abs(result[axis].delta))continue;
          result[axis]={delta,position:b,from:Math.min(low,otherLow)-6/camera.zoom,to:Math.max(high,otherHigh)+6/camera.zoom};
        }
      }
    }
    return result;
  }

  function sortStickies(cards){
    if(!canEditBoard()||state.error||cards.some(c=>isLocked(c.id)))return;
    const before = startLayout(cards);
    const maxW=Math.max(...cards.map(c=>geo.box(c).width))+18,maxH=Math.max(...cards.map(c=>geo.box(c).height))+18;
    const sorted=[...cards].sort((a,b)=>a.color.localeCompare(b.color)||(a.tags?.[0]??"").localeCompare(b.tags?.[0]??"")||a.text.localeCompare(b.text));
    const cols=Math.ceil(Math.sqrt(cards.length)),rows=Math.ceil(cards.length/cols);
    const x=Math.max(-coordinateLimit,Math.min(coordinateLimit-cols*maxW,Math.min(...cards.map(c=>c.x))));
    const y=Math.max(-coordinateLimit,Math.min(coordinateLimit-rows*maxH,Math.min(...cards.map(c=>c.y))));
    sorted.forEach((card,i)=>{card.x=coordinate(x+(i%cols)*maxW);card.y=coordinate(y+Math.floor(i/cols)*maxH);paintPosition(card);});
    animateLayout(before);
  }
  function buildStickyDialog(host,ru){
    const t=(a,b)=>ru?b:a;
    const dialog=element("dialog","board-modal local-export"), form=element("form","local-export-form");
    const head=element("h2","",t("Sticky note settings","Настройки стикера"));head.id="board-sticky-settings";
    dialog.setAttribute("aria-labelledby",head.id);form.append(head);
    function control(text,tag){const row=element("label","local-export-field");const input=element(tag,"board-color");row.append(element("span","",text),input);form.append(row);return input;}
    const size=control(t("Size preset","Размер"),"select");
    for(const [key,label] of [["keep",t("Keep current size","Текущий размер")],["square",t("Square","Квадрат")],["wide",t("Wide","Широкий")],["small",t("Small","Компактный")]]){
      const o=element("option","",label);o.value=key;size.append(o);
    }
    const palette=control(t("Color","Цвет"),"select");
    for(const key of [...colors,"custom"]){const o=element("option","",key==="custom"?t("Custom HEX","Свой цвет HEX"):strings[key]);o.value=key;palette.append(o);}
    const color=control(t("Custom color","Свой цвет"),"input");color.type="color";
    const tags=control(t("Tags separated by commas","Теги через запятую"),"input");tags.maxLength=450;
    const reaction=control(t("Reaction","Реакция"),"select");
    for(const emoji of ["","👍","✅","❤️","⭐","❓","💡"]){const o=element("option","",emoji||t("None","Нет"));o.value=emoji;reaction.append(o);}
    const actions=element("div","local-export-actions"),submit=element("button","board-button",t("Apply","Применить"));submit.type="submit";
    actions.append(button(t("Cancel","Отмена"),()=>dialog.close()),submit);form.append(actions);dialog.append(form);host.append(dialog);
    let id,model;
    palette.addEventListener("change",()=>color.disabled=palette.value!=="custom");
    form.addEventListener("submit",event=>{
      event.preventDefault();const card=state?.cards.find(c=>c.id===id);
      if(!canEditBoard()||state!==model||state.error||!card||isLocked(id))return;
      card.tags=[...new Set(tags.value.split(",").map(v=>v.trim().slice(0,36)).filter(Boolean))].slice(0,12);
      card.reaction=reaction.value||null;card.color=palette.value==="custom"?color.value:palette.value;
      const dimensions={square:[200,200],wide:[280,155],small:[150,112]}[size.value];
      if(dimensions)[card.width,card.height]=dimensions;
      drawCards();selectCard(card.id);changed();dialog.close();
    });
    return {open(card){model=state;id=card.id;size.value="keep";palette.value=colors.includes(card.color)?card.color:"custom";
      color.value=/^#[a-f0-9]{6}$/i.test(card.color)?card.color:"#fff3cc";color.disabled=palette.value!=="custom";
      tags.value=(card.tags??[]).join(", ");reaction.value=card.reaction??"";dialog.showModal();},
      close(){if(dialog.open)dialog.close();}};
  }

  function buildBulkDialog(host,ru){
    const t=(a,b)=>ru?b:a;
    const dialog=element("dialog","board-modal local-export");
    const form=element("form","local-export-form");
    const head=element("h2","",t("Create sticky notes","Массовое создание стикеров"));
    head.id="board-bulk-title";dialog.setAttribute("aria-labelledby",head.id);
    const input=element("textarea","board-color");
    input.rows=8;input.maxLength=40000;input.required=true;
    input.setAttribute("aria-label",t("One sticky note per line","Один стикер на строку"));
    input.placeholder=input.getAttribute("aria-label");
    const note=element("p","local-export-message");note.setAttribute("role","status");
    const actions=element("div","local-export-actions");
    const add=element("button","board-button",t("Create","Создать"));add.type="submit";
    actions.append(button(t("Cancel","Отмена"),()=>dialog.close()),add);form.append(head,input,note,actions);dialog.append(form);host.append(dialog);
    form.addEventListener("submit",event=>{
      event.preventDefault();
      const lines=input.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
      if(!lines.length || lines.length>75 || lines.some(x=>x.length>2000) || !insertRows({kind:"sticky",rows:lines.map(value=>[value])})){
        note.textContent=t("Use up to 75 lines, 2,000 characters each, and keep the board under its object limit.",
          "Не больше 75 строк по 2 000 символов. На доске должно хватать места для новых объектов.");return;
      }
      dialog.close();
    });
    return {open(){input.value="";note.textContent="";dialog.showModal();},close(){if(dialog.open)dialog.close();}};
  }
  function frameAroundSelection(){
    const items=state.cards.filter(c=>selectedIds.has(c.id)&&!isLayerHidden(c.id));
    if(!canEditBoard()||!items.length||state.frames.length>=frameLimit)return false;
    const [l,t,r,b]=extent(items.map(c=>{const box=geo.bounds(c);return[box.x,box.y,box.right,box.bottom];}));
    const w=Math.max(minFrameWidth,Math.ceil(r-l+64)),h=Math.max(minFrameHeight,Math.ceil(b-t+88));
    if(w>maxFrameSize||h>maxFrameSize)return false;
    const frame={id:crypto.randomUUID(),title:"",width:w,height:h,x:Math.max(-coordinateLimit,Math.min(coordinateLimit-w,Math.floor(l-32))),
      y:Math.max(-coordinateLimit,Math.min(coordinateLimit-h,Math.floor(t-56)))};
    state.frames.push(frame);insertFrame(frame);refreshFrameNav();changed();return true;
  }
  function duplicateFrame(frame){
    if(!frame||!canEditBoard()||state.frames.length>=frameLimit||isLocked(frame.id)) return false;
    const cards=state.cards.filter(c=>{let b=geo.bounds(c);return !isLayerHidden(c.id)&&b.x>=frame.x&&b.y>=frame.y&&b.right<=frame.x+frame.width&&b.bottom<=frame.y+frame.height})
      .map(c=>({...c,width:geo.box(c).width,height:geo.box(c).height}));
    if(!cards.length){
      const offset=30;const copy={...frame,id:crypto.randomUUID(),x:Math.min(coordinateLimit-frame.width,frame.x+offset),y:Math.min(coordinateLimit-frame.height,frame.y+offset)};
      state.frames.push(copy);insertFrame(copy);refreshFrameNav();changed();return true;
    }
    const ids=new Set(cards.map(c=>c.id));
    return insertTemplate({cards,frames:[frame],connections:state.connections.filter(e=>ids.has(e.from)&&ids.has(e.to)),
      groups:state.groups.filter(g=>g.members.every(id=>ids.has(id)))});
  }
  function buildFrameDialog(host,ru){
    const t=(a,b)=>ru?b:a;
    const dialog=element("dialog","board-modal local-export"),form=element("form","local-export-form");
    const head=element("h2","",t("Frame size","Формат фрейма"));head.id="board-frame-format";dialog.setAttribute("aria-labelledby",head.id);
    const sel=element("select","board-color");sel.setAttribute("aria-label",head.textContent);
    const choices=[["Custom",0,0],["16:9",960,540],["4:3",960,720],["1:1",640,640],["A3",1123,794],["A4",794,1123],["A5",559,794],
      ["Desktop",1440,900],["Tablet",768,1024],["Mobile",390,844]];
    choices.forEach(([label,w,h],i)=>{const o=element("option","",i?(label+" · "+w+" × "+h):t("Custom","Свой размер"));o.value=String(i);sel.append(o);});
    const make=(key,label,min)=>{const row=element("label","local-export-field"),i=element("input","board-color");i.type="number";i.min=String(min);i.max=String(maxFrameSize);i.step="1";i.required=true;i.name=key;row.append(element("span","",label),i);return [row,i];};
    const [wr,w]=make("width",t("Width","Ширина"),minFrameWidth),[hr,h]=make("height",t("Height","Высота"),minFrameHeight);
    sel.addEventListener("change",()=>{const q=choices[Number(sel.value)];if(q?.[1]){w.value=q[1];h.value=q[2];}});
    for(const input of [w,h])input.addEventListener("input",()=>sel.value="0");
    const buttons=element("div","local-export-actions"),apply=element("button","board-button",t("Apply","Применить"));apply.type="submit";
    buttons.append(button(t("Cancel","Отмена"),()=>dialog.close()),apply);
    form.append(head,sel,wr,hr,buttons);dialog.append(form);host.append(dialog);
    let id,model;
    form.addEventListener("submit",event=>{
      event.preventDefault();if(!canEditBoard()||model!==state||state.error)return;
      const frame=id?state.frames.find(f=>f.id===id):null;
      if(id&&(!frame||isLocked(id))||!id&&state.frames.length>=frameLimit)return;
      const wd=w.valueAsNumber,ht=h.valueAsNumber,c=canvasCenter();
      const x=Math.max(-coordinateLimit,Math.min(coordinateLimit-wd,frame?.x??Math.round(c.x-wd/2)));
      const y=Math.max(-coordinateLimit,Math.min(coordinateLimit-ht,frame?.y??Math.round(c.y-ht/2)));
      if(frame) Object.assign(frame,{x,y,width:wd,height:ht});
      else state.frames.push({id:crypto.randomUUID(),title:"",x,y,width:wd,height:ht});
      drawCards();changed();dialog.close();
    });
    return {open(frame){if(dialog.open)return;id=frame?.id;model=state;sel.value="0";w.value=frame?.width??960;h.value=frame?.height??540;dialog.showModal();},
      close(){if(dialog.open)dialog.close();}};
  }
  function buildGeometryDialog(host,ru) {
    const tr=(en,local)=>ru?local:en;
    const dialog=element("dialog","board-modal local-export");
    const form=element("form","local-export-form");
    const label=element("h2","",tr("Position and size","Координаты и размеры"));
    label.id="board-exact-position";dialog.setAttribute("aria-labelledby",label.id);
    form.append(label);
    const data={};let cardId,model;
    for(const [key,title,minimum,maximum,step] of [
      ["x","X",-coordinateLimit,coordinateLimit,"any"],["y","Y",-coordinateLimit,coordinateLimit,"any"],
      ["width",tr("Width","Ширина"),64,4000,"1"],["height",tr("Height","Высота"),44,4000,"1"],
      ["rotation",tr("Angle","Угол"),-180,180,"any"]
    ]){
      const row=element("label","local-export-field");
      const input=element("input","board-color");
      input.type="number";input.required=true;input.min=String(minimum);input.max=String(maximum);input.step=step;input.name=key;
      row.append(element("span","",title),input);data[key]=input;form.append(row);
    }
    const actions=element("div","local-export-actions");
    const submit=element("button","board-button",tr("Apply","Применить"));submit.type="submit";
    actions.append(button(tr("Cancel","Отмена"),()=>dialog.close()),submit);form.append(actions);dialog.append(form);host.append(dialog);
    form.addEventListener("submit",event=>{
      event.preventDefault();
      const card=state?.cards.find(c=>c.id===cardId);
      if(!card || model!==state || !canEditBoard() || state.error || isLocked(card.id)) return;
      const fields=Object.fromEntries(Object.entries(data).map(([k,input])=>[k,input.valueAsNumber]));
      Object.assign(card,fields);paintPosition(card);drawLines();changed();dialog.close();
    });
    return {open(card){if(!card || isLocked(card.id) || dialog.open)return;
      cardId=card.id;model=state;const box=geo.box(card);
      for(const [k,input] of Object.entries(data)) input.value=String(Number(box[k].toFixed(3)));
      dialog.showModal();
    },close(){if(dialog.open)dialog.close();}};
  }

  function updateGeometryReadout(card) {
    if(!card){ui.geometryReadout.value="";return;}
    const b=geo.box(card);ui.geometryReadout.value="X "+Math.round(b.x)+" · Y "+Math.round(b.y)+" | "+b.width+" × "+b.height+" | "+b.rotation+"°";
  }
  function paintPosition(card) {
    geo.paint(cardElements.get(card.id),card);
    if(selected===card.id){updateGeometryReadout(card);ui.quick.position(card);}
  }

  function drawLines(newEdge,preview) {
    const nodes = new Map(state.cards.map(card => [card.id, preview?.get(card.id) ?? card]));
    const marker = svg("marker",{id:"board-edge-head",viewBox:"0 0 10 10",refX:9,refY:5,markerWidth:6,markerHeight:6,orient:"auto"});
    marker.append(svg("path",{d:"M0 0 L10 5 L0 10 z",class:"board-arrowhead"}));
    const defs = svg("defs"); defs.append(marker);
    const paths = [defs];
    for (const edge of state.connections) {
      if(isLayerHidden(edge.from)||isLayerHidden(edge.to)) continue;
      const from = nodes.get(edge.from), to = nodes.get(edge.to);
      if (!from || !to) continue;
      const route=geo.route(from,to,edge.elbow); if(!route)continue;
      const {x1,y1,x2,y2,d,labelX,labelY}=route;
      const style=edge.style, renderer=window.NoteeBoxConnectorTools;
      const styledPath=style && renderer?.path(route,style);
      const line=styledPath ? svg("path",{d:styledPath,class:"board-elbow-line"}) : d ? svg("path",{d,class:"board-elbow-line"}) : svg("line",{x1,y1,x2,y2});
      if(style && renderer){
        Object.assign(line.style,{stroke:style.color,strokeWidth:String(style.width),opacity:String(style.opacity),fill:"none",strokeDasharray:style.dash==="dash"?"7 5":style.dash==="dot"?"1 4":"none",strokeLinecap:"round"});
        for(const [which,kind] of [["start",style.start],["end",style.end]]) if(kind!=="none"){
          const headId="board-style-head-"+kind;
          if(!Array.from(defs.children).some(c=>c.id===headId)){
            const head=svg("marker",{id:headId,viewBox:"0 0 10 10",refX:9,refY:5,markerWidth:6,markerHeight:6,orient:"auto-start-reverse"});
            for(const spec of renderer.marker(kind))head.append(svg(spec.tag,spec.attrs)); defs.append(head);
          }
          line.setAttribute("marker-"+which,"url(#"+headId+")");
        }
      } else if (edge.directed) line.setAttribute("marker-end","url(#board-edge-head)");
      paths.push(line);
      if (edge === newEdge && !reducedMotion.matches) {
        line.setAttribute("pathLength","1");
        line.animate([{strokeDasharray:"1 1",strokeDashoffset:1},{strokeDasharray:"1 1",strokeDashoffset:0}],
          {duration:230,easing:"cubic-bezier(.22,.8,.36,1)"});
      }
      let lx=labelX,ly=labelY;
      if(styledPath){try{const p=line.getPointAtLength(line.getTotalLength()*style.labelPosition);if(Number.isFinite(p.x)&&Number.isFinite(p.y)){lx=p.x;ly=p.y;}}catch{}}
      if(renderer && !isLocked(edge.from) && !isLocked(edge.to)){
        const hit=(styledPath||d)?svg("path",{d:styledPath||d}):svg("line",{x1,y1,x2,y2});
        hit.setAttribute("class","board-edge-interaction");hit.setAttribute("tabindex","0");hit.setAttribute("role","button");
        hit.setAttribute("aria-label",edge.label || (document.documentElement.lang==="ru"?"Настроить соединение":"Edit connection"));
        hit.addEventListener("dblclick",e=>{e.stopPropagation();ui.workspaces.openConnector(edge);});
        hit.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.stopPropagation();e.preventDefault();ui.workspaces.openConnector(edge);}});
        paths.push(hit);
      }
      if (edge.label) {
        const label = svg("text",{x:lx,y:ly-6,class:"board-edge-label","text-anchor":"middle"});
        label.textContent=edge.label; paths.push(label);
      }
    }
    ui.lines.replaceChildren(...paths);
    if(state.comments)paintComments(preview);
  }

  function cancelInk() {
    if (!drawing) return;
    if(drawing.erase){state.strokes=drawing.original;drawInk();}else drawing.node.remove();
    drawing = undefined;
  }
  function setPencil(value) {
    cancelInk();
    if (value) { setHand(false); setLassoMode(false); stopMarquee(false); }
    pencil = value; linking = undefined; selectCard(undefined); sync(state);
    if (pencil) ui.viewport.focus({preventScroll:true});
  }
  function pointOf(event) {
    const r = ui.viewport.getBoundingClientRect();
    return {x:coordinate((event.clientX-r.left-ui.viewport.clientLeft-camera.x)/camera.zoom),
      y:coordinate((event.clientY-r.top-ui.viewport.clientTop-camera.y)/camera.zoom)};
  }
  function inkPath(points) {
    const first = points[0];
    return "M"+first.x+" "+first.y + (points.length === 1 ? "l0.01 0" :
      points.slice(1).map(p=>"L"+p.x+" "+p.y).join(""));
  }
  function strokeNode(stroke) {
    return svg("path",{d:inkPath(stroke.points),fill:"none",stroke:stroke.color,"stroke-width":stroke.width,
      "stroke-linecap":"round","stroke-linejoin":"round",opacity:stroke.marker ? .35 : 1});
  }
  function insertFrame(frame) {
    const node = element("section", "board-frame");
    node.dataset.frame = frame.id;
    const bar = element("div", "board-frame-bar");
    const handle = iconButton(strings.moveFrame, "M6 8h12M6 12h12m-12 4h12", () => {}, "board-frame-grip");
    handle.title = strings.moveFrame + ". " + strings.frameKeyboard;
    const title = element("input", "board-frame-title");
    title.type = "text";
    title.maxLength = 120;
    title.value = frame.title;
    title.placeholder = strings.frameName;
    title.setAttribute("aria-label", strings.frameName);
    title.addEventListener("input", () => {
      if (isLocked(frame.id)) return;
      frame.title = title.value; refreshFrameNav(); changed(frame.id);
    });
    title.addEventListener("blur", () => { if (state.textEdit === frame.id) state.textEdit = undefined; });
    const frameLock = iconButton(strings.lock, "M6 10h12v10H6zm2 0V7a4 4 0 0 1 8 0v3", () => toggleLocks([frame.id]), "board-frame-grip board-frame-lock");
    const del = iconButton(strings.removeFrame, "M4 7h16M9 7V4h6v3m2 0-1 13H8L7 7m3 4v5m4-5v5", () => {
      if (isLocked(frame.id)) return;
      state.frames = state.frames.filter(item => item !== frame);
      frameElements.delete(frame.id);
      node.remove(); refreshFrameNav();
      ui.addFrameButton.focus();
      changed();
    }, "board-frame-grip");
    const resize = iconButton(strings.resizeFrame, "M6 18h12V6m-7 12 7-7", () => {}, "board-frame-grip board-frame-resize");
    resize.title = strings.resizeFrame + ". " + strings.frameKeyboard;
    bar.append(handle, title, frameLock, del);
    node.append(bar, resize);
    frameElements.set(frame.id, node);
    paintFrame(frame); paintFrameLock(frame.id);
    ui.framesLayer.append(node);
    frameGesture(handle, pointer => relocateFrame(frame, pointer));
    frameGesture(resize, () => {
      const {x, y, width, height} = frame;
      return (dx, dy) => {
        frame.width = Math.max(minFrameWidth, Math.min(maxFrameSize, coordinateLimit - x, width + dx));
        frame.height = Math.max(minFrameHeight, Math.min(maxFrameSize, coordinateLimit - y, height + dy));
        paintFrame(frame);
        return frame.width !== width || frame.height !== height;
      };
    });
    return title;
  }

  function paintFrameLock(id) {
    const node = frameElements.get(id), locked = isLocked(id);
    node.classList.toggle("is-locked", locked);
    node.querySelector(".board-frame-title").readOnly = locked;
    for (const btn of node.querySelectorAll("button:not(.board-frame-lock)")) btn.disabled = locked;
    const button = node.querySelector(".board-frame-lock"), label = locked ? strings.unlock : strings.lock;
    button.title = label; button.setAttribute("aria-label", label);
    button.setAttribute("aria-pressed", String(locked));
  }

  // Navigating changes the local camera only; it never creates a board revision.
  function refreshFrameNav(reset = false) {
    const id = reset ? "" : ui.framePicker.value;
    const first = element("option", "", strings.frameList); first.value = ""; first.disabled = true;
    const options = state.frames.map((frame, i) => {
      const option = element("option", "", (i + 1) + ". " + (frame.title.trim() || strings.frame));
      option.value = frame.id; return option;
    });
    ui.framePicker.replaceChildren(first, ...options);
    ui.framePicker.value = state.frames.some(frame => frame.id === id) ? id : "";
    ui.frameNav.hidden = !state.frames.length;
    refreshFrameArrows();
  }

  function refreshFrameArrows() {
    const index = state.frames.findIndex(frame => frame.id === ui.framePicker.value);
    ui.prevFrame.disabled = !state.frames.length || index === 0;
    ui.nextFrame.disabled = !state.frames.length || (index >= 0 && index === state.frames.length - 1);
  }

  function stepFrame(direction) {
    const index = state.frames.findIndex(frame => frame.id === ui.framePicker.value);
    const target = index < 0 ? (direction > 0 ? 0 : state.frames.length - 1) : index + direction;
    if (state.frames[target]) visitFrame(state.frames[target].id);
  }

  function visitFrame(id) {
    const frame = state.frames.find(item => item.id === id);
    if (!frame) return;
    if (!ui.viewport.clientWidth || !ui.viewport.clientHeight) return;
    flyTo(fittedView(frame.x,frame.y,frame.x+frame.width,frame.y+frame.height,maxZoom));
    ui.framePicker.value = id; refreshFrameArrows();
  }

  function paintFrame(frame) {
    const node = frameElements.get(frame.id);
    node.style.transform = `translate(${frame.x}px, ${frame.y}px)`;
    node.style.width = `${frame.width}px`;
    node.style.height = `${frame.height}px`;
  }

  function addFrame() {
    if (!state?.ready || state.loading || state.frames.length >= frameLimit) return;
    if (pencil) setPencil(false);
    linking = undefined;
    selectCard(undefined);
    const { clientWidth, clientHeight } = ui.viewport;
    const width = Math.min(540, Math.max(minFrameWidth, Math.round(clientWidth * .72 / camera.zoom)));
    const height = Math.min(390, Math.max(minFrameHeight, Math.round(clientHeight * .74 / camera.zoom)));
    const shift = (state.frames.length % 5) * 12;
    const frame = {
      id: crypto.randomUUID(), title: "", width, height,
      x: Math.min(coordinateLimit - width, coordinate((clientWidth / 2 - camera.x) / camera.zoom - width / 2 + shift)),
      y: Math.min(coordinateLimit - height, coordinate((clientHeight / 2 - camera.y) / camera.zoom - height / 2 + shift))
    };
    state.frames.push(frame);
    insertFrame(frame).focus({preventScroll:true}); refreshFrameNav();
    changed();
  }

  function frameGesture(element, begin) {
    let drag;
    element.addEventListener("pointerdown", event => {
      if (event.button !== 0 || drag || element.disabled) return;
      const {pointerId, clientX, clientY} = event;
      drag = {pointerId, clientX, clientY, apply: begin(true), moved: false};
      element.setPointerCapture(pointerId);
    });
    element.addEventListener("pointermove", event => {
      if (drag?.pointerId !== event.pointerId) return;
      drag.moved = drag.apply(Math.round((event.clientX - drag.clientX) / camera.zoom),
        Math.round((event.clientY - drag.clientY) / camera.zoom));
    });
    const finish = event => {
      if (drag?.pointerId !== event.pointerId) return;
      if (drag.moved) changed();
      drag = undefined;
    };
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) element.addEventListener(name, finish);
    element.addEventListener("keydown", event => {
      const step = arrowSteps[event.key];
      if (!step || drag || element.disabled) return;
      event.preventDefault();
      const interval = event.shiftKey ? 30 : 8;
      if (begin()(step[0] * interval, step[1] * interval)) changed();
    });
  }

  function relocateFrame(frame, pointer = false) {
    const {x, y, width, height} = frame;
    const snapping = pointer && gridVisible && snapToGrid, step = gridStep(camera.zoom);
    const contains = (left, top, right, bottom) =>
      left >= x && top >= y && right <= x + width && bottom <= y + height;
    const inside = new Set(state.cards.filter(card => {const b=geo.bounds(card);return !isLayerHidden(card.id) && !isLocked(card.id) && contains(b.x,b.y,b.right,b.bottom);}).map(card => card.id));
    for (const group of state.groups) if (!group.members.every(id => inside.has(id)))
      for (const id of group.members) inside.delete(id);
    const cards = state.cards.filter(card => inside.has(card.id)).map(card => ({card, x:card.x, y:card.y}));
    // Equal overlapping frames are independent; only strictly smaller, fully enclosed frames travel.
    const frames = state.frames.filter(other => other !== frame && !isLocked(other.id) && (other.width < width || other.height < height)
      && contains(other.x, other.y, other.x + other.width, other.y + other.height));
    const pieces = [frame, ...frames].map(item => ({item, x:item.x, y:item.y}));
    const strokes = state.strokes.filter(stroke => stroke.points.every(p =>
      contains(p.x - stroke.width / 2, p.y - stroke.width / 2, p.x + stroke.width / 2, p.y + stroke.width / 2)))
      .map(stroke => ({stroke, points:stroke.points}));
    return (offsetX, offsetY) => {
      if (snapping && (offsetX || offsetY)) {
        offsetX = snapOffset(x,offsetX,step); offsetY = snapOffset(y,offsetY,step);
      }
      const dx = Math.max(-coordinateLimit - x, Math.min(coordinateLimit - x - width, offsetX));
      const dy = Math.max(-coordinateLimit - y, Math.min(coordinateLimit - y - height, offsetY));
      for (const entry of pieces) {
        entry.item.x = entry.x + dx; entry.item.y = entry.y + dy; paintFrame(entry.item);
      }
      for (const entry of cards) {
        entry.card.x = entry.x + dx; entry.card.y = entry.y + dy; paintPosition(entry.card);
      }
      for (const entry of strokes) entry.stroke.points = entry.points.map(p => ({x:p.x + dx, y:p.y + dy}));
      if (cards.length) drawLines();
      if (strokes.length) drawInk();
      return dx !== 0 || dy !== 0;
    };
  }

  function drawInk() { ui.inkLayer.replaceChildren(...state.strokes.map(strokeNode)); }
  function inkPieces(points, point, reach) {
    const inside=p=>(p.x-point.x)**2+(p.y-point.y)**2 < reach*reach;
    if(points.length<=1)return inside(points[0])?[]:null;
    const runs=[];let run=null, changed=false;
    const same=(a,b)=>a?.x===b?.x && a?.y===b?.y;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,px=a.x-point.x,py=a.y-point.y;
      const aa=dx*dx+dy*dy, bb=2*(px*dx+py*dy), cc=px*px+py*py-reach*reach;
      const det=bb*bb-4*aa*cc, intervals=[];
      if(!aa){if(inside(a)){changed=true;run=null;continue;} intervals.push([0,1]);}
      else if(det<=0) intervals.push([0,1]);
      else{
        const enter=Math.max(0,(-bb-Math.sqrt(det))/(2*aa)),leave=Math.min(1,(-bb+Math.sqrt(det))/(2*aa));
        if(enter>=leave) intervals.push([0,1]);
        else {changed=true;if(enter>0)intervals.push([0,enter]);if(leave<1)intervals.push([leave,1]);}
      }
      const at=t=>t===0?a:t===1?b:{x:Math.round(a.x+t*dx),y:Math.round(a.y+t*dy)};
      if(!intervals.length) run=null;
      for(const [left,right] of intervals){
        const p=at(left),q=at(right);
        if(!run || left>0 || !same(run[run.length-1],p)){run=[p];runs.push(run);}
        if(!same(q,run[run.length-1]))run.push(q);
        if(right<1)run=null;
      }
    }
    return changed?runs:null;
  }

  function eraseInk(point, radius, partial) {
    const before=state.strokes, after=[];let change=false;
    for(const stroke of before){
      const pieces=inkPieces(stroke.points,point,radius+stroke.width/2);
      if(!pieces){after.push(stroke);continue;}
      change=true;
      if(partial)pieces.forEach((points,i)=>after.push({...stroke,id:i===0?stroke.id:crypto.randomUUID(),points}));
    }
    if(!change || after.length>strokeLimit || after.reduce((n,s)=>n+s.points.length,0)>pointLimit || after.some(s=>s.points.length>perStroke))return false;
    state.strokes=after;return true;
  }
  function eraserPreview(event){
    if(!pencil || !["erase","erasePart"].includes(ui.penMode.value))return;
    const rect=ui.hit.getBoundingClientRect(),size=Number(ui.eraseSize.value);
    const mark=ui.eraseIndicator;mark.hidden=false;
    mark.style.left=(event.clientX-rect.left)+"px";mark.style.top=(event.clientY-rect.top)+"px";
    mark.style.width=mark.style.height=size+"px";
  }
  function beginInk(event) {
    if (!pencil || !state.ready || state.loading || event.button!==0 || drawing) return;
    if (["erase","erasePart"].includes(ui.penMode.value)) {
      event.preventDefault();
      const p=pointOf(event);drawing={id:event.pointerId,erase:true,original:state.strokes,last:p,partial:ui.penMode.value==="erasePart"};
      eraserPreview(event);ui.hit.setPointerCapture(event.pointerId);
      if(eraseInk(p,Number(ui.eraseSize.value)/(2*camera.zoom),drawing.partial))drawInk();return;
    }
    const remaining = pointLimit - state.strokes.reduce((n,s)=>n+s.points.length,0);
    if (state.strokes.length>=strokeLimit || remaining<=0) { ui.stateLabel.textContent=strings.drawingFull; return; }
    event.preventDefault();
    const stroke={id:crypto.randomUUID(),color:ui.ink.value,width:Number(ui.width.value),marker:ui.penMode.value === "marker",points:[pointOf(event)]};
    const node=strokeNode(stroke);
    drawing={id:event.pointerId,stroke,node,remaining:Math.min(perStroke,remaining)};
    ui.hit.setPointerCapture(event.pointerId); ui.inkLayer.append(node);
  }
  function moveInk(event) {
    eraserPreview(event);
    if (!drawing || drawing.id!==event.pointerId) return;
    if(drawing.erase){
      const p=pointOf(event),a=drawing.last, radius=Number(ui.eraseSize.value)/(2*camera.zoom),len=Math.hypot(p.x-a.x,p.y-a.y);
      if(!len)return;let changed=false;const n=Math.min(24,Math.max(1,Math.ceil(len/Math.max(1,radius*.7))));
      for(let i=1;i<=n;i++) changed=eraseInk({x:a.x+(p.x-a.x)*i/n,y:a.y+(p.y-a.y)*i/n},radius,drawing.partial)||changed;
      drawing.last=p;if(changed)drawInk();return;
    }
    const {stroke,node,remaining}=drawing, points=stroke.points;
    const p=pointOf(event), last=points[points.length-1];
    if (points.length >= remaining || (last.x===p.x && last.y===p.y)) return;
    points.push(p); node.setAttribute("d",inkPath(points));
  }
  function endInk(event, commit) {
    if (!drawing || drawing.id!==event.pointerId) return;
    if (!commit) { cancelInk(); return; }
    moveInk(event);
    const stroke=drawing.stroke, node=drawing.node, wasEraser=drawing.erase; drawing=undefined;
    if(!wasEraser){
      const shape=ui.penMode.value==="smartPen" && state.cards.length<cardLimit && window.NoteeBoxInkRecognition?.recognize(stroke.points);
      if(shape && geo.shapeKinds.includes(shape.shape)){
        const card={...shape,id:crypto.randomUUID(),text:"",color:stroke.color};
        node.remove();state.cards.push(card);assignActiveLayer([card.id]);insertCard(card);drawLines();
      }else state.strokes.push(stroke);
    }
    changed();
  }

  function setMarqueeMode(value) {
    if (value) { setHand(false); setLassoMode(false); }
    if (value && pencil) setPencil(false);
    if (value && linking) { linking = undefined; updateSelection(); }
    marqueeMode = value;
    ui.marqueeButton.setAttribute("aria-pressed", String(value));
    ui.grid.classList.toggle("is-marquee", value || Boolean(marqueeDrag));
  }


  function setLassoMode(value) {
    if (value) {
      setHand(false);
      if (pencil) setPencil(false);
      if (linking) { linking = undefined; updateSelection(); }
    } else stopLasso(false);
    lassoMode = value;
    ui.lassoButton.setAttribute("aria-pressed", String(value));
    ui.viewport.classList.toggle("using-lasso",value);
  }

  function startLasso(event) {
    if (!state?.ready || state.loading || lassoDrag || pan || move || drawing || marqueeDrag) return;
    const rect = ui.viewport.getBoundingClientRect();
    lassoDrag = {pointerId:event.pointerId, left:rect.left+ui.viewport.clientLeft, top:rect.top+ui.viewport.clientTop,
      original:new Set(selectedIds), toggle:event.shiftKey, points:[]};
    ui.viewport.setPointerCapture(event.pointerId);
    ui.viewport.focus({preventScroll:true});
    traceLasso(event);
  }

  function traceLasso(event, final = false) {
    const d = lassoDrag, {clientWidth:w,clientHeight:h} = ui.viewport;
    const p = {x:Math.min(w,Math.max(0,event.clientX-d.left)),y:Math.min(h,Math.max(0,event.clientY-d.top))};
    const last = d.points.at(-1);
    const distance = last ? Math.hypot(p.x-last.x,p.y-last.y) : Infinity;
    if (distance < (final ? .01 : 2)) return;
    if (d.points.length >= 1024) d.points = d.points.filter((_,i)=>!(i % 2));
    d.points.push(p);
    ui.lassoOverlay.toggleAttribute("hidden",d.points.length < 2);
    ui.lassoOverlay.firstElementChild.setAttribute("d","M"+d.points.map(q=>q.x.toFixed(1)+" "+q.y.toFixed(1)).join(" L")+(d.points.length>2 ? " Z" : ""));
  }

  function stopLasso(commit) {
    if (!lassoDrag) return;
    const d = lassoDrag;
    lassoDrag = undefined;
    if (ui.viewport.hasPointerCapture(d.pointerId)) ui.viewport.releasePointerCapture(d.pointerId);
    ui.lassoOverlay.setAttribute("hidden","");
    if (!commit) return;
    const [a,b] = d.points;
    const polygon = d.points;
    if (!b || !polygon.some(p=>Math.abs(lassoSide(a,b,p))>2)) return;
    const scope = lassoExtent(polygon);
    const screenCorners = card=>geo.corners(card).map(p=>({x:p.x*camera.zoom+camera.x,y:p.y*camera.zoom+camera.y}));
    const hits = new Set(state.cards.filter(card=>!isLayerHidden(card.id)&&lassoIntersects(polygon,scope,screenCorners(card))).map(card=>card.id));
    if (!d.toggle) {
      selectCards(hits);
      return;
    }
    const next = new Set(d.original);
    for (const group of state.groups) {
      if (!group.members.some(id=>hits.has(id))) continue;
      const remove = group.members.some(id=>d.original.has(id));
      for (const id of group.members) {
        hits.delete(id);
        if (remove) next.delete(id); else next.add(id);
      }
    }
    for (const id of hits) {
      if (d.original.has(id)) next.delete(id); else next.add(id);
    }
    selectCards(next);
  }

  function lassoSide(a,b,p) {
    return (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
  }
  function lassoOnEdge(a,b,p) {
    return Math.abs(lassoSide(a,b,p))<.0001 && p.x>=Math.min(a.x,b.x)-.0001 && p.x<=Math.max(a.x,b.x)+.0001
      && p.y>=Math.min(a.y,b.y)-.0001 && p.y<=Math.max(a.y,b.y)+.0001;
  }
  function lassoCrosses(a,b,c,d) {
    const of = (u,v)=>u>0&&v<0 || u<0&&v>0;
    return lassoOnEdge(a,b,c)||lassoOnEdge(a,b,d)||lassoOnEdge(c,d,a)||lassoOnEdge(c,d,b)
      || of(lassoSide(a,b,c),lassoSide(a,b,d)) && of(lassoSide(c,d,a),lassoSide(c,d,b));
  }
  function lassoContains(vertices,p) {
    let inside=false;
    for (let i=0,j=vertices.length-1;i<vertices.length;j=i++) {
      const a=vertices[j], b=vertices[i];
      if (lassoOnEdge(a,b,p)) return true;
      if ((a.y>p.y)!==(b.y>p.y) && p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x) inside=!inside;
    }
    return inside;
  }
  function lassoExtent(vertices) {
    return extent(vertices.map(p=>[p.x,p.y,p.x,p.y]));
  }
  function lassoIntersects(polygon,scope,corners) {
    const [left,top,right,bottom]=lassoExtent(corners), [x,y,x2,y2]=scope;
    if (left>x2 || top>y2 || right<x || bottom<y) return false;
    if (corners.some(p=>lassoContains(polygon,p)) || polygon.some(p=>lassoContains(corners,p))) return true;
    return corners.some((a,i)=>polygon.some((p,j)=>lassoCrosses(
      a,corners[(i+1)%corners.length],p,polygon[(j+1)%polygon.length])));
  }


  function startMarquee(event) {
    if (event.button !== 0 || !state?.ready || state.loading || pan || marqueeDrag) return;
    if (linking) { linking = undefined; updateSelection(); }
    const bounds = ui.viewport.getBoundingClientRect();
    const left = bounds.left + ui.viewport.clientLeft, top = bounds.top + ui.viewport.clientTop;
    marqueeDrag = { pointerId: event.pointerId, original: selectedIds, additive: event.shiftKey && !marqueeMode,
      left, top, startX: event.clientX - left, startY: event.clientY - top };
    ui.grid.classList.add("is-marquee");
    ui.grid.setPointerCapture(event.pointerId);
    ui.viewport.focus({preventScroll:true});
  }

  function updateMarquee(event) {
    const {left, top, startX, startY, original, additive} = marqueeDrag;
    const endX = Math.max(0, Math.min(ui.viewport.clientWidth, event.clientX - left));
    const endY = Math.max(0, Math.min(ui.viewport.clientHeight, event.clientY - top));
    const x = Math.min(startX, endX), y = Math.min(startY, endY);
    const width = Math.abs(startX - endX), height = Math.abs(startY - endY);
    const show = width >= 3 && height >= 3;
    ui.marqueeBox.hidden = !show;
    const next = new Set(additive ? original : []);
    if (show) {
      Object.assign(ui.marqueeBox.style, {left:`${x}px`, top:`${y}px`, width:`${width}px`, height:`${height}px`});
      const minX = (x - camera.x) / camera.zoom, maxX = (x + width - camera.x) / camera.zoom;
      const minY = (y - camera.y) / camera.zoom, maxY = (y + height - camera.y) / camera.zoom;
      for (const card of state.cards) if (!isLayerHidden(card.id)&&geo.intersects(card,{x:minX,y:minY,right:maxX,bottom:maxY})) next.add(card.id);
    }
    selectCards(next);
  }

  function stopMarquee(keep) {
    if (marqueeDrag) {
      const {pointerId, original} = marqueeDrag;
      marqueeDrag = undefined;
      if (ui.grid.hasPointerCapture(pointerId)) ui.grid.releasePointerCapture(pointerId);
      ui.marqueeBox.hidden = true;
      if (!keep) selectCards(original);
    }
    setMarqueeMode(false);
  }

  function startPan(event, overObjects = false) {
    if (pan || (!overObjects && event.button !== 0)) return;
    if (!overObjects) {
      linking = undefined;
      selectCard(undefined);
      ui.viewport.focus({preventScroll: true});
    }
    pan = { pointerId: event.pointerId, x: camera.x, y: camera.y, left: event.clientX, top: event.clientY };
    ui.viewport.classList.add("is-panning");
    (overObjects ? ui.viewport : ui.grid).setPointerCapture(event.pointerId);
  }

  // Only commanded navigation glides. A gesture always starts at the displayed world position.
  function stopFlight(save = true) {
    if (!flight) return;
    cancelAnimationFrame(flight.frame);
    flight = undefined;
    ui.viewport.classList.remove("is-navigating");
    if (save) rememberView();
  }

  function flyTo(target, duration = 300) {
    stopFlight(false);
    const from = {...camera};
    const logScale = Math.log(target.zoom / from.zoom);
    const distance = Math.hypot(target.x-from.x, target.y-from.y);
    if (reducedMotion.matches || document.hidden || !duration || (distance < 1 && Math.abs(logScale) < .001)) {
      Object.assign(camera, target);
      paintCamera();
      return;
    }
    ++viewSerial;
    const start = performance.now();
    ui.viewport.classList.add("is-navigating");
    flight = {target};
    function tick(now) {
      const progress = Math.max(0, (now-start)/duration);
      if (progress >= 1 || reducedMotion.matches) {
        Object.assign(camera, target);
        paintCamera();
        return;
      }
      const t = 1 - (1-progress) ** 4;
      const zoom = from.zoom * Math.exp(logScale * t);
      // Interpolate translation with scale to keep the pivot fixed while zooming.
      const k = Math.abs(logScale) < .00001 ? t : (zoom-from.zoom)/(target.zoom-from.zoom);
      camera.x = from.x + k * (target.x-from.x);
      camera.y = from.y + k * (target.y-from.y);
      camera.zoom = zoom;
      paintCamera(false);
      flight.frame = requestAnimationFrame(tick);
    }
    flight.frame = requestAnimationFrame(tick);
  }

  function zoomStep(factor) {
    zoomAt((flight?.target.zoom ?? camera.zoom) * factor, undefined, undefined, true);
  }

  function zoomAt(value, x = ui.viewport.clientWidth / 2, y = ui.viewport.clientHeight / 2, smooth = false) {
    const zoom = Math.min(maxZoom, Math.max(minZoom, value));
    const ratio = zoom / camera.zoom;
    flyTo({x:x + (camera.x-x)*ratio, y:y + (camera.y-y)*ratio, zoom}, smooth ? 180 : 0);
  }

  // Keep the frame clear of the dock and the bottom controls, also when the dock reopens.
  function fittedView(left,top,right,bottom,limit) {
    const w=ui.viewport.clientWidth, h=ui.viewport.clientHeight;
    const inset=Math.min(74,w*.23);
    const footer=Math.min(h*.4,ui.workspace.querySelector(".board-bottom").offsetHeight+ui.contextual.offsetHeight+28);
    const width=Math.max(1,w-inset-18), height=Math.max(1,h-footer-18);
    const zoom=Math.max(minZoom, Math.min(limit,width/Math.max(1,right-left),height/Math.max(1,bottom-top)));
    return {x:inset+(width-(left+right)*zoom)/2, y:18+(height-(top+bottom)*zoom)/2, zoom};
  }

  function fitCards(remember = true) {
    const { clientWidth: width, clientHeight: height } = ui.viewport;
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    function include(x,y) { left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y); }
    for (const c of state.cards) { if(isLayerHidden(c.id)) continue; const b=geo.bounds(c);include(b.x,b.y);include(b.right,b.bottom); }
    for (const f of state.frames) { include(f.x,f.y);include(f.x+f.width,f.y+f.height); }
    for (const stroke of state.strokes) for (const p of stroke.points) {
      include(p.x-stroke.width/2,p.y-stroke.width/2);include(p.x+stroke.width/2,p.y+stroke.width/2);
    }
    let target = { x:width/2, y:height/2, zoom:1 };
    if (Number.isFinite(left)) target=fittedView(left,top,right,bottom,1);
    if (remember !== false) return flyTo(target);
    Object.assign(camera,target);
    paintCamera(false);
  }

  function paintCamera(remember = true) {
    if (remember) stopFlight(false);
    ui.layer.style.transform = `translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`;
    ui.layer.style.setProperty("--board-handle-inverse",String(Math.min(5,1/camera.zoom)));
    const dots = gridStep(camera.zoom) * camera.zoom;
    ui.grid.style.backgroundSize = dots + "px " + dots + "px";
    ui.grid.style.backgroundColor=customGrid?.background??"";
    ui.grid.classList.toggle("no-grid",!gridVisible);
    if(gridVisible && customGrid){
      const color=customGrid.color+Math.round(customGrid.opacity*2.55).toString(16).padStart(2,"0");
      ui.grid.style.backgroundImage=customGrid.mode==="lines"?"linear-gradient(90deg, "+color+" 1px, transparent 1px),linear-gradient("+color+" 1px, transparent 1px)":"radial-gradient(circle, "+color+" .8px, transparent 1px)";
    }else ui.grid.style.backgroundImage="";
    const gap=customGrid?.mode==="lines"?0:dots/2;
    ui.grid.style.backgroundPosition = `${camera.x - gap}px ${camera.y - gap}px`;
    ui.scale.value = `${Math.round(camera.zoom * 100)}%`;
    ui.zoomOut.disabled = camera.zoom <= minZoom;
    ui.zoomIn.disabled = camera.zoom >= maxZoom;
    previousSize = {w:ui.viewport.clientWidth, h:ui.viewport.clientHeight};
    queueMap();
    ui.find.refresh();
    if (remember) rememberView();
  }

  window.addEventListener("beforeunload", event => {
    if ([...models.values()].some(model => model.edit !== model.sent)) {
      event.preventDefault();
      event.returnValue = "";
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden")
      for (const model of models.values()) if (model.timer) void save(model);
  });
  const sizeObserver = new ResizeObserver(() => {
    if (!shown || !ui || !previousSize || !ui.viewport.clientWidth || !ui.viewport.clientHeight) return;
    if (previousSize.w === ui.viewport.clientWidth && previousSize.h === ui.viewport.clientHeight) return;
    stopFlight();
    camera.x += (ui.viewport.clientWidth - previousSize.w) / 2;
    camera.y += (ui.viewport.clientHeight - previousSize.h) / 2;
    paintCamera(false);
  });
  function updateDetails(board) {
    const model = models.get(board.id);
    if (!model) return;
    model.revision = board.revision;
    model.name = board.name;
    model.day = board.day;
    sync(model);
  }

  window.NoteeBoxBoard = { show, hide, updateDetails };
})();
