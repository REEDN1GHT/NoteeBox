"use strict";

// First lines are note titles. Never guess which note an ambiguous title means.
// Connect each shared tag as a chain, avoiding a quadratic clique on popular tags.
function graphData({ spaces, notes }) {
  const clean = text => text.trim().normalize("NFC").toLowerCase();
  const hubs = spaces.map(space => ({space, label:space.name, children:[]}));
  const bySpace = new Map(hubs.map(hub => [hub.space.id, hub]));
  const titles = new Map(), tags = new Map(), links = [];
  const leaves = [];
  for (const note of notes) {
    const hub = bySpace.get(note.spaceId);
    if (!hub) continue;
    const label = noteCaption(note.text), key = clean(label);
    const leaf = {note, label, space:hub.space, hub};
    titles.set(key, titles.has(key) ? null : leaf);
    hub.children.push(leaf);
    leaves.push(leaf);
  }
  for (const leaf of leaves) {
    let fenced = false;
    const seen = new Set();
    for (const line of leaf.note.text.split("\n")) {
      if (/^\s*(?:\x60{3,}|~~~)/.test(line)) { fenced = !fenced; continue; }
      if (fenced) continue;
      const text = line.replace(/\x60[^\x60]*\x60/g, "");
      for (const match of text.matchAll(/\[\[([^\]\n]+)\]\]|(?:^|\s)#([\p{L}\p{N}_-]+)/gu)) {
        const key = clean(match[0]);
        if (seen.has(key)) continue;
        seen.add(key);
        const other = match[1] ? titles.get(clean(match[1])) : tags.get(key);
        if (!match[1]) tags.set(key, leaf);
        if (other && other !== leaf) links.push({from:other, to:leaf, label:key});
      }
    }
  }
  return {hubs, leaves, links};
}

function createSpaceGraph({byId, toneFor, t, openNote, chooseSpace, openSpace}) {
  const map = byId("graph-map"), world = byId("graph-world"), search = byId("graph-search");
  const count = byId("graph-count"), empty = byId("graph-empty");
  const svg = (tag, attrs) => {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
    return element;
  };
  let data, nodes = [], edges = [], scale = 1, x = 0, y = 0, drag, focused, matches;
  const position = (node, cx, cy) => {
    node.x = cx;
    node.y = cy;
    node.el.setAttribute("transform", "translate(" + cx + " " + cy + ")");
  };
  function update() {
    world.setAttribute("transform", "translate(" + x + " " + y + ") scale(" + scale + ")");
    // Keep titles readable when fitting a large collection, reveal detail on zoom.
    world.classList.toggle("overview", scale < .72);
    world.style.setProperty("--hub-font", Math.min(28, Math.max(15, 12/scale)) + "px");
    world.classList.toggle("detail", scale >= 1.35);
  }
  function zoom(factor, px = map.clientWidth/2, py = map.clientHeight/2) {
    const next = Math.max(.035, Math.min(7, scale * factor));
    x = px - (px - x) * next / scale;
    y = py - (py - y) * next / scale;
    scale = next;
    update();
  }
  function frame(group) {
    if (!group.length || !map.clientWidth) return;
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const node of group) {
      left = Math.min(left, node.x - 92);
      right = Math.max(right, node.x + 92);
      top = Math.min(top, node.y - 44);
      bottom = Math.max(bottom, node.y + 68);
    }
    scale = Math.min(1.65, map.clientWidth/(right-left), map.clientHeight/(bottom-top));
    x = (map.clientWidth - (left+right)*scale)/2;
    y = (map.clientHeight - (top+bottom)*scale)/2;
    update();
  }
  function highlight(active) {
    for (const node of nodes) node.el.classList.toggle("dim", !!active && !active.has(node));
    for (const edge of edges)
      edge.el.classList.toggle("dim", !!active && !(active.has(edge.from) && active.has(edge.to)));
  }
  function filter() {
    const term = search.value.trim().toLowerCase();
    const active = new Set();
    for (const node of nodes) {
      if (focused && node.space.id !== focused) continue;
      if (term && ![node.space.name, node.note?.text ?? ""].some(text => text.toLowerCase().includes(term))) continue;
      active.add(node);
      if (node.hub) active.add(node.hub);
    }
    matches = focused || term ? active : null;
    const spaces = [...active].filter(n => !n.note).length;
    count.textContent = t.spaces + " " + spaces + " · " + t.notes + " " + (active.size - spaces);
    highlight(matches);
    frame([...active]);
  }
  function focus(id) {
    focused = id;
    search.value = "";
    filter();
  }
  function line(edge, linked) {
    const path = svg(linked ? "path" : "line", {class:linked ? "graph-link" : "graph-spoke"});
    if (linked) {
      const title = svg("title", {});
      title.textContent = edge.label;
      path.append(title);
    }
    edge.el = path;
    edge.from.edges.push(edge);
    edge.to.edges.push(edge);
    edges.push(edge);
    world.append(path);
    redraw(edge);
  }
  function redraw({from, to, el}) {
    if (el.localName === "path") {
      const cx = (from.x + to.x)/2 + (to.y - from.y)*.18;
      const cy = (from.y + to.y)/2 - (to.x - from.x)*.18;
      el.setAttribute("d", "M" + from.x + " " + from.y + " Q" + cx + " " + cy + " " + to.x + " " + to.y);
      return;
    }
    el.setAttribute("x1", from.x); el.setAttribute("y1", from.y);
    el.setAttribute("x2", to.x); el.setAttribute("y2", to.y);
  }
  function makeNode(node, index) {
    const hub = !node.note;
    const label = node.label + (hub ? " · " + node.children.length : "");
    const el = svg("g", {class:hub ? "graph-hub" : "graph-leaf", role:"button",
      "aria-label":label, tabindex:0, "data-tone":toneFor(node.space.id)});
    node.el = el;
    node.edges = [];
    const radius = hub ? Math.min(25, 16 + Math.sqrt(node.children.length)) : 6;
    const title = svg("title", {});
    title.textContent = label;
    const caption = svg("text", {y:radius + 18, "text-anchor":"middle"});
    caption.textContent = label.length > 21 ? label.slice(0, 19) + "…" : label;
    if (!hub && node.hub.children.length > 6 && index % 3 !== 0) caption.classList.add("minor");
    el.append(title, svg("circle", {r:radius + 8, class:"halo"}), svg("circle", {r:radius}), caption);
    if (hub) {
      const badge = svg("text", {y:5, "text-anchor":"middle", class:"graph-size"});
      badge.textContent = node.children.length;
      el.append(badge);
      caption.textContent = node.label.length > 22 ? node.label.slice(0,20) + "…" : node.label;
    }
    node.open = () => node.note ? openNote(node.note) : chooseSpace(focused === node.space.id ? null : node.space.id);
    el.addEventListener("focus", () => {
      const px = x + node.x * scale, py = y + node.y * scale;
      if (px < 20 || px > map.clientWidth - 20 || py < 20 || py > map.clientHeight - 20) frame([node]);
    });
    el.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); node.open(); }
    });
    el.addEventListener("click", event => { if (!event.detail) node.open(); });
    el.addEventListener("pointerenter", () => {
      if (!drag) highlight(new Set([node,...node.edges.flatMap(edge => [edge.from, edge.to])]));
    });
    el.addEventListener("pointerleave", () => { if (!drag) highlight(matches); });
    el.addEventListener("pointerdown", event => { if (!drag && !event.button) drag = {node}; });
  }
  function layout() {
    if (!data || !map.clientWidth) return;
    const hubs = data.hubs;
    const cols = Math.max(1, Math.min(hubs.length, Math.round(Math.sqrt(hubs.length * map.clientWidth / map.clientHeight * .8))));
    const rows = Math.ceil(hubs.length/cols);
    const radius = children => 92 + Math.max(0, Math.sqrt(children.length) - 2.45) * 32;
    const step = hubs.reduce((size, h) => Math.max(size, radius(h.children)*2 + 120), 250);
    hubs.forEach((hub, i) => {
      const row = Math.floor(i / cols), col = i % cols;
      const across = Math.min(cols, hubs.length - row * cols);
      position(hub, (col - (across - 1)/2)*step, (row - (rows - 1)/2)*step*.87 + (col % 2)*28);
      const n = hub.children.length;
      hub.children.forEach((leaf,j) => {
        const tilt = ((i * 3) % 7 - 3) * .12;
        const angle = n <= 6 ? -Math.PI/2 + tilt + j * 2*Math.PI/n : j*2.39996 - Math.PI/2;
        const r = n <= 6 ? 97 : 77 + (radius(hub.children)-77) * Math.sqrt(j/n);
        position(leaf, hub.x + Math.cos(angle)*r*1.14, hub.y + Math.sin(angle)*r);
      });
    });
    edges.forEach(redraw);
    filter();
  }
  function render(snapshot, selected) {
    data = graphData(snapshot);
    focused = selected;
    nodes = data.hubs.flatMap(hub => [hub, ...hub.children]);
    empty.hidden = nodes.length > 0;
    world.replaceChildren();
    edges = [];
    for (const hub of data.hubs) {
      makeNode(hub);
      hub.children.forEach(makeNode);
    }
    layout();
    for (const leaf of data.leaves) line({from:leaf.hub, to:leaf}, false);
    for (const link of data.links) line(link, true);
    for (const node of nodes) world.append(node.el);
    highlight(matches);
  }
  map.addEventListener("wheel", event => {
    event.preventDefault();
    const rect = map.getBoundingClientRect();
    zoom(Math.exp(-event.deltaY * .0016), event.clientX - rect.left, event.clientY - rect.top);
  }, {passive:false});
  map.addEventListener("pointerdown", event => {
    if (event.button || drag?.id != null) return;
    drag = {node:drag?.node, id:event.pointerId, x:event.clientX, y:event.clientY};
    map.setPointerCapture(event.pointerId);
  });
  map.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx,dy) < 4) return;
    drag.moved = true;
    drag.x = event.clientX; drag.y = event.clientY;
    if (!drag.node) { x += dx; y += dy; update(); return; }
    for (const node of [drag.node,...(drag.node.children ?? [])]) {
      position(node, node.x + dx / scale, node.y + dy / scale);
      node.edges.forEach(redraw);
    }
  });
  map.addEventListener("pointerup", event => {
    if (drag?.id !== event.pointerId) return;
    const item = drag;
    drag = null;
    highlight(matches);
    if (!item.moved) item.node?.open();
  });
  map.addEventListener("lostpointercapture", () => { drag = null; highlight(matches); });
  map.addEventListener("keydown", event => {
    if (event.key === "Escape") chooseSpace(null);
    if (event.key === "+" || event.key === "=") zoom(1.25);
    if (event.key === "-") zoom(.8);
  });
  search.addEventListener("input", filter);
  search.addEventListener("keydown", event => {
    if (event.key === "Enter") [...(matches ?? [])].find(n => n.note)?.open();
  });
  byId("graph-fit").addEventListener("click", () => chooseSpace(null));
  byId("graph-in").addEventListener("click", () => zoom(1.25));
  byId("graph-out").addEventListener("click", () => zoom(.8));
  empty.addEventListener("click", () => openSpace());
  new ResizeObserver(layout).observe(map);
  return {render, focus, reset() { focused = null; search.value = ""; }};
}
