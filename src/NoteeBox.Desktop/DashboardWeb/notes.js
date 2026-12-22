"use strict";

// Compact, text-only labels for the calendar, graph and two-line list.
function noteCaption(text, count = 1) {
  const lines = text.split(/\r?\n/).filter(line => line.trim() && !/^\s*```/.test(line));
  return lines.slice(0, count).map(line => line.trim()
    .replace(/^(?:#{1,6}|>|[-+*]|\d+\.)\s+/, "")
    .replace(/!\[([^\]]*)\]\([^)]+\)|\[([^\]]+)\]\([^)]+\)/g, "$1$2")
    .replace(/(\*\*|__|~~|`|\*)(.+?)\1/g, "$2")).join("\n") || text;
}

function createMarkdownEditor({byId, request, t}) {
  const body = byId("note-body"), preview = byId("md-preview"), toggle = byId("md-toggle");
  const controls = [...byId("note-form").querySelectorAll("[data-format]")];
  const code = String.fromCharCode(96);
  const formats = { bold: ["**", "**"], italic: ["*", "*"], heading: ["## ", ""],
    list: ["- ", ""], code: [code, code] };
  let generation = 0;

  function format(key) {
    let [prefix, suffix] = formats[key];
    let start = body.selectionStart, end = body.selectionEnd;
    if (!suffix) start = body.value.lastIndexOf("\n", start - 1) + 1;
    const selection = body.value.slice(start, end);
    const value = suffix ? prefix + selection + suffix : selection.replace(/^/gm, prefix);
    if (body.value.length - selection.length + value.length > body.maxLength) return;
    body.focus();
    body.setRangeText(value, start, end, "end");
    body.setSelectionRange(start + prefix.length, start + value.length - suffix.length);
    body.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function lineElement(line) {
    const row = document.createElement(line.heading ? "h" + line.heading : "p");
    row.classList.toggle("md-quote", line.quote);
    if (line.indent || line.marker) row.append("    ".repeat(line.indent) + (line.marker ? line.marker + "  " : ""));
    for (const part of line.parts) {
      let node = document.createTextNode(part.text);
      for (const [flag, tag] of [[part.bold,"strong"], [part.italic,"em"], [part.code,"code"], [part.strike,"s"]]) {
        if (!flag) continue;
        const wrap = document.createElement(tag);
        wrap.append(node);
        node = wrap;
      }
      if (/^https?:\/\//i.test(part.link)) {
        const link = document.createElement("a");
        link.href = part.link;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.append(node);
        node = link;
      }
      row.append(node);
    }
    return row;
  }
  function edit() {
    generation++;
    preview.hidden = true;
    body.hidden = false;
    toggle.textContent = t.preview;
    toggle.setAttribute("aria-pressed", "false");
    for (const control of controls) control.disabled = false;
  }
  async function switchMode() {
    if (!preview.hidden) {
      edit();
      body.focus();
      return;
    }
    if (!body.value.trim()) { body.focus(); return; }
    const token = ++generation;
    body.hidden = true;
    preview.hidden = false;
    preview.textContent = "…";
    toggle.textContent = t.write;
    toggle.setAttribute("aria-pressed", "true");
    for (const control of controls) control.disabled = true;
    try {
      const lines = await request("markdown", "POST", { text: body.value });
      if (token !== generation) return;
      preview.replaceChildren(...lines.map(lineElement));
      preview.scrollTop = 0;
    } catch {
      if (token === generation) preview.textContent = t.unavailable;
    }
  }
  toggle.addEventListener("click", switchMode);
  controls.forEach(control => control.addEventListener("click", () => format(control.dataset.format)));
  body.addEventListener("keydown", event => {
    if (!event.ctrlKey && !event.metaKey) return;
    const key = {KeyB: "bold", KeyI: "italic"}[event.code];
    if (key) { event.preventDefault(); format(key); }
  });
  return {edit};
}
