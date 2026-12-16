(() => {
  "use strict";

  const host = document.getElementById("board-page");
  if (!host) return;

  const copy = {
    en: {
      add: "Add sticky note", board: "Whiteboard", canvas: "Whiteboard canvas", color: "Sticky note color",
      yellow: "Yellow", rose: "Rose", mint: "Mint", lavender: "Lavender", blue: "Blue", paper: "Paper",
      note: "Sticky note", move: "Move sticky note", moveHint: "Use the arrow keys to move the sticky note.",
      write: "Write a sticky note…", remove: "Delete sticky note", confirm: "Delete this sticky note?",
      link: "Connect", selectTarget: "Choose a second sticky note. Select the same pair again to remove the line.",
      fit: "Fit", fitTitle: "Fit notes to canvas", zoomIn: "Zoom in", zoomOut: "Zoom out",
      empty: "Double-click the canvas to add a sticky note.", loading: "Loading board…", saving: "Saving…", saved: "Saved",
      loadFailed: "The board could not be loaded.", saveFailed: "The board could not be saved.",
      conflict: "The board changed in another tab. Reload to see that version.", retry: "Retry", reload: "Reload board",
      reloadConfirm: "Discard your unsaved edits and reload the board?", limit: "This board has reached its sticky note limit.",
    },
    ru: {
      add: "Добавить стикер", board: "Доска", canvas: "Полотно доски", color: "Цвет стикера",
      yellow: "Жёлтый", rose: "Розовый", mint: "Мятный", lavender: "Лавандовый", blue: "Голубой", paper: "Нейтральный",
      note: "Стикер", move: "Переместить стикер", moveHint: "Перетащите стикер или используйте стрелки на клавиатуре.",
      write: "Текст стикера…", remove: "Удалить стикер", confirm: "Удалить этот стикер?",
      link: "Связать", selectTarget: "Выберите второй стикер. Чтобы убрать линию, свяжите ту же пару ещё раз.",
      fit: "Уместить", fitTitle: "Уместить стикеры на полотне", zoomIn: "Приблизить", zoomOut: "Отдалить",
      empty: "Дважды нажмите на полотно, чтобы добавить стикер.", loading: "Загрузка доски…", saving: "Сохранение…", saved: "Сохранено",
      loadFailed: "Не удалось загрузить доску.", saveFailed: "Не удалось сохранить доску.",
      conflict: "Доску изменили в другой вкладке. Перезагрузите её, чтобы увидеть новую версию.", retry: "Повторить", reload: "Перезагрузить доску",
      reloadConfirm: "Сбросить несохранённые правки и перезагрузить доску?", limit: "Достигнут лимит стикеров на доске.",
    },
  };
  const colors = ["yellow", "rose", "mint", "lavender", "blue", "paper"];
  const arrowSteps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const cardWidth = 212;
  const cardHeight = 154;
  const cardLimit = 200;
  const coordinateLimit = 100000;
  const minZoom = .18;
  const maxZoom = 1.75;
  const models = new Map();
  const cardElements = new Map();
  const camera = { x: 0, y: 0, zoom: 1 };
  let state;
  let strings;
  let ui;
  let selected;
  let linking;
  let move;
  let pan;
  let shown = false;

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
    strings = copy[document.documentElement.lang === "ru" ? "ru" : "en"];
    const status = element("div", "board-status");
    status.setAttribute("role", "status");
    const stateLabel = element("span");
    const retry = button(strings.retry, recover, "board-button board-retry");
    retry.hidden = true;
    status.append(stateLabel, retry);

    const add = button(strings.add, () => addCard(), "board-button board-primary");
    const toolbar = element("div", "board-toolbar");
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
      if (!note) return;
      note.color = color.value;
      cardElements.get(note.id).dataset.color = note.color;
      changed();
    });
    const link = button(strings.link, () => {
      linking = linking ? undefined : selected;
      updateSelection();
    });
    link.setAttribute("aria-pressed", "false");
    const remove = iconButton(strings.remove, "M4 7h16M9 7V4h6v3m2 0-1 13H8L7 7m3 4v5m4-5v5", removeCard);
    selection.append(color, link, remove);
    const zoomOut = iconButton(strings.zoomOut, "M6 12h12", () => zoomAt(camera.zoom / 1.2));
    const scale = element("output", "board-scale");
    const zoomIn = iconButton(strings.zoomIn, "M6 12h12m-6-6v12", () => zoomAt(camera.zoom * 1.2));
    const fit = button(strings.fit, fitCards);
    fit.title = strings.fitTitle;
    const tools = element("div", "board-tools");
    tools.append(zoomOut, scale, zoomIn, fit);
    toolbar.append(add, selection, tools);

    const viewport = element("div", "board-viewport");
    viewport.tabIndex = 0;
    viewport.setAttribute("role", "region");
    viewport.setAttribute("aria-label", strings.canvas);
    const grid = element("div", "board-grid");
    const layer = element("div", "board-layer");
    const lines = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    lines.setAttribute("class", "board-lines");
    lines.setAttribute("aria-hidden", "true");
    layer.append(lines);
    const empty = element("p", "board-empty");
    viewport.append(grid, layer, empty);

    const tip = element("p", "board-tip", strings.selectTarget);
    tip.hidden = true;
    tip.setAttribute("role", "status");
    grid.addEventListener("pointerdown", startPan);
    grid.addEventListener("dblclick", event => {
      const bounds = viewport.getBoundingClientRect();
      addCard({ x: event.clientX - bounds.left, y: event.clientY - bounds.top });
    });
    grid.addEventListener("pointermove", event => {
      if (pan?.pointerId !== event.pointerId) return;
      camera.x = pan.x + event.clientX - pan.left;
      camera.y = pan.y + event.clientY - pan.top;
      paintCamera();
    });
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
      grid.addEventListener(name, () => { pan = undefined; grid.classList.remove("is-panning"); });
    viewport.addEventListener("wheel", event => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const box = viewport.getBoundingClientRect();
      zoomAt(camera.zoom * Math.exp(-event.deltaY * .003), event.clientX - box.left, event.clientY - box.top);
    }, { passive: false });
    viewport.addEventListener("keydown", event => {
      if (event.key === "Escape" && linking) { linking = undefined; updateSelection(); }
      const step = event.target === viewport && arrowSteps[event.key];
      if (!step) return;
      event.preventDefault();
      camera.x -= step[0] * 36;
      camera.y -= step[1] * 36;
      paintCamera();
    });

    host.append(toolbar, tip, viewport, status);
    host.setAttribute("aria-label", strings.board);
    ui = { stateLabel, retry, add, selection, color, link, remove, zoomOut, scale, zoomIn, viewport, grid, layer, lines, empty, tip };
  }

  function endpoint(model) { return `api/boards/${encodeURIComponent(model.id)}`; }
  function fresh(id) { return { id, cards: [], connections: [], revision: 0, edit: 0, sent: 0, ready: false }; }

  function show(id) {
    if (!ui) build();
    const sameBoard = shown && state?.id === id;
    shown = true;
    if (sameBoard) return;
    const previous = state;
    if (previous?.timer) void save(previous);
    state = models.get(id) ?? fresh(id);
    models.set(id, state);
    selected = linking = move = pan = undefined;
    drawCards();
    fitCards();
    if (!state.ready || (state.sent === state.edit && !state.error)) void load(state);
  }

  function hide() {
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
      model.revision = result.revision;
      model.sent = model.edit;
      model.ready = true;
      model.name = result.name;
      model.day = result.day;
      if (model === state) {
        selected = linking = undefined;
        drawCards();
        fitCards();
      }
    } catch { model.error = "loadFailed"; }
    finally { model.loading = false; sync(model); }
  }

  function changed() {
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
      const body = JSON.stringify({ cards: model.cards, connections: model.connections, revision: model.revision });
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
    const editable = Boolean(model.ready && !model.loading && !model.saving && !model.error && model.edit === model.sent);
    host.dispatchEvent(new CustomEvent("board-state", { detail: {
      id: model.id, revision: model.revision, name: model.name, day: model.day, editable
    } }));
    ui.add.disabled = !model.ready || model.loading || model.cards.length >= cardLimit;
    ui.add.title = model.cards.length >= cardLimit ? strings.limit : "";
    ui.retry.hidden = !model.error;
    ui.retry.textContent = model.error === "conflict" ? strings.reload : strings.retry;
    ui.stateLabel.textContent = model.error ? strings[model.error]
      : model.edit !== model.sent ? strings.saving : model.sent ? strings.saved : "";
    ui.stateLabel.classList.toggle("is-error", Boolean(model.error));
    ui.viewport.setAttribute("aria-busy", String(Boolean(model.loading)));
    ui.viewport.inert = Boolean(model.loading);
    ui.color.disabled = ui.remove.disabled = !selected || model.loading;
    ui.link.disabled = !selected || model.cards.length < 2 || model.loading;
    ui.empty.hidden = model.cards.length > 0 || Boolean(model.error);
    ui.empty.textContent = model.loading || !model.ready ? strings.loading : strings.empty;
  }

  function drawCards() {
    for (const node of cardElements.values()) node.remove();
    cardElements.clear();
    for (const card of state.cards) insertCard(card);
    updateSelection();
    drawLines();
    sync(state);
  }

  function insertCard(card) {
    const container = element("article", "board-sticky");
    container.dataset.color = card.color;
    container.dataset.card = card.id;
    const handle = iconButton(strings.move, "M6 8h12M6 12h12m-12 4h12", () => pickCard(card.id), "board-handle");
    handle.title = strings.moveHint;
    const field = element("textarea", "board-note-text");
    field.value = card.text;
    field.maxLength = 2000;
    field.placeholder = strings.write;
    field.setAttribute("aria-label", strings.note);
    field.addEventListener("input", () => { card.text = field.value; changed(); });
    container.addEventListener("focusin", () => { if (!linking) selectCard(card.id); });
    container.addEventListener("click", event => { if (linking && event.target !== handle && !handle.contains(event.target)) pickCard(card.id); });
    handle.addEventListener("pointerdown", event => {
      if (event.button !== 0 || linking) return;
      selectCard(card.id);
      move = { id: card.id, pointerId: event.pointerId, x: card.x, y: card.y, left: event.clientX, top: event.clientY };
      handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener("pointermove", event => {
      if (move?.id !== card.id || move.pointerId !== event.pointerId) return;
      setPosition(card, move.x + (event.clientX - move.left) / camera.zoom, move.y + (event.clientY - move.top) / camera.zoom);
    });
    const finish = event => {
      if (move?.id !== card.id || move.pointerId !== event.pointerId) return;
      if (move.x !== card.x || move.y !== card.y) changed();
      move = undefined;
    };
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) handle.addEventListener(name, finish);
    handle.addEventListener("keydown", event => {
      const step = arrowSteps[event.key];
      if (!step) return;
      event.preventDefault();
      const interval = event.shiftKey ? 30 : 8;
      setPosition(card, card.x + step[0] * interval, card.y + step[1] * interval);
      changed();
    });
    container.append(handle, field);
    cardElements.set(card.id, container);
    paintPosition(card);
    ui.layer.append(container);
    return field;
  }

  function addCard(point) {
    if (!state.ready || state.loading || state.cards.length >= cardLimit) return;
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
      id: crypto.randomUUID(), text: "", color: "yellow",
      x: coordinate(x), y: coordinate(y),
    };
    state.cards.push(card);
    const field = insertCard(card);
    linking = undefined;
    selectCard(card.id);
    field.focus({ preventScroll: true });
    changed();
  }

  function removeCard() {
    if (!selected || !window.confirm(strings.confirm)) return;
    state.cards = state.cards.filter(card => card.id !== selected);
    state.connections = state.connections.filter(edge => edge.from !== selected && edge.to !== selected);
    cardElements.get(selected)?.remove();
    cardElements.delete(selected);
    selected = linking = undefined;
    updateSelection();
    drawLines();
    ui.add.focus();
    changed();
  }

  function selectCard(id) { selected = id; updateSelection(); }

  function pickCard(id) {
    if (linking && linking !== id) {
      const index = state.connections.findIndex(edge =>
        (edge.from === linking && edge.to === id) || (edge.to === linking && edge.from === id));
      if (index >= 0) state.connections.splice(index, 1);
      else if (state.connections.length < 600) state.connections.push({ from: linking, to: id });
      linking = undefined;
      drawLines();
      changed();
    }
    selectCard(id);
  }

  function updateSelection() {
    for (const [id, container] of cardElements) container.classList.toggle("is-selected", id === selected);
    const card = state.cards.find(item => item.id === selected);
    ui.selection.hidden = !card;
    ui.color.disabled = !card;
    ui.color.value = card?.color ?? "";
    ui.remove.disabled = !card;
    ui.link.disabled = !card || state.cards.length < 2;
    ui.link.setAttribute("aria-pressed", String(Boolean(linking)));
    ui.tip.hidden = !linking;
    host.classList.toggle("is-linking", Boolean(linking));
  }

  function coordinate(value) { return Math.min(coordinateLimit, Math.max(-coordinateLimit, Math.round(value))); }

  function setPosition(card, x, y) {
    card.x = coordinate(x);
    card.y = coordinate(y);
    paintPosition(card);
    drawLines();
  }

  function paintPosition(card) {
    cardElements.get(card.id).style.transform = `translate(${card.x}px, ${card.y}px)`;
  }

  function drawLines() {
    const nodes = new Map(state.cards.map(card => [card.id, card]));
    const paths = [];
    for (const edge of state.connections) {
      const from = nodes.get(edge.from), to = nodes.get(edge.to);
      if (!from || !to) continue;
      const path = document.createElementNS("http://www.w3.org/2000/svg", "line");
      path.setAttribute("x1", from.x + cardWidth / 2);
      path.setAttribute("y1", from.y + cardHeight / 2);
      path.setAttribute("x2", to.x + cardWidth / 2);
      path.setAttribute("y2", to.y + cardHeight / 2);
      paths.push(path);
    }
    ui.lines.replaceChildren(...paths);
  }

  function startPan(event) {
    if (event.button !== 0) return;
    selectCard(undefined);
    linking = undefined;
    updateSelection();
    pan = { pointerId: event.pointerId, x: camera.x, y: camera.y, left: event.clientX, top: event.clientY };
    ui.grid.classList.add("is-panning");
    ui.grid.setPointerCapture(event.pointerId);
    ui.viewport.focus({ preventScroll: true });
  }

  function zoomAt(value, x = ui.viewport.clientWidth / 2, y = ui.viewport.clientHeight / 2) {
    const zoom = Math.min(maxZoom, Math.max(minZoom, value));
    const ratio = zoom / camera.zoom;
    camera.x = x + (camera.x - x) * ratio;
    camera.y = y + (camera.y - y) * ratio;
    camera.zoom = zoom;
    paintCamera();
  }

  function fitCards() {
    const { clientWidth: width, clientHeight: height } = ui.viewport;
    const x = state.cards.map(card => card.x), y = state.cards.map(card => card.y);
    if (!x.length) Object.assign(camera, { x: width / 2, y: height / 2, zoom: 1 });
    else {
      const left = Math.min(...x), right = Math.max(...x) + cardWidth;
      const top = Math.min(...y), bottom = Math.max(...y) + cardHeight;
      const zoom = Math.max(minZoom, Math.min(1, (width - 48) / (right - left), (height - 48) / (bottom - top)));
      Object.assign(camera, { x: (width - (left + right) * zoom) / 2, y: (height - (top + bottom) * zoom) / 2, zoom });
    }
    paintCamera();
  }

  function paintCamera() {
    ui.layer.style.transform = `translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`;
    ui.grid.style.backgroundSize = `${24 * camera.zoom}px ${24 * camera.zoom}px`;
    ui.grid.style.backgroundPosition = `${camera.x}px ${camera.y}px`;
    ui.scale.value = `${Math.round(camera.zoom * 100)}%`;
    ui.zoomOut.disabled = camera.zoom <= minZoom;
    ui.zoomIn.disabled = camera.zoom >= maxZoom;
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
  window.addEventListener("resize", () => { if (shown && ui && state?.cards.length === 0) fitCards(); });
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
