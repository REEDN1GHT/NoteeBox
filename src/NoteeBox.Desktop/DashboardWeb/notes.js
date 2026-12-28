"use strict";

function noteSearchFilter(query) {
  const normalize = text => text.toLowerCase().replaceAll("ё", "е");
  const words = normalize(query).match(/\S+/g) ?? [];
  if (!words.length) return () => true;
  return text => {
    const normalized = normalize(text);
    return words.every(word => normalized.includes(word));
  };
}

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
  const tools = byId("note-form").querySelector(".md-tools");
  const bar = byId("md-url"), address = byId("md-address"), error = byId("md-error");
  let generation = 0;

  function message(text = "") {
    error.hidden = !text;
    error.textContent = text;
  }
  function dismiss() {
    bar.hidden = true;
    message();
    body.focus();
  }
  async function format(command, url = null) {
    if (command === "link" && url === null) {
      bar.hidden = false;
      address.value = "";
      address.focus();
      return;
    }
    const token = ++generation;
    const text = body.value, start = body.selectionStart, end = body.selectionEnd;
    try {
      const edit = await request("markdown/format", "POST", {text, start, end, command, url});
      // Discard a delayed response if the user moved the caret, typed or left this note.
      if (token !== generation || text !== body.value || start !== body.selectionStart ||
          end !== body.selectionEnd || !byId("note-dialog").open) return;
      dismiss();
      body.setSelectionRange(edit.start, edit.end);
      // insertText preserves the browser's native undo history when supported.
      if (!document.execCommand?.("insertText", false, edit.value)) {
        body.setRangeText(edit.value, edit.start, edit.end, "end");
        body.dispatchEvent(new Event("input", { bubbles: true }));
      }
      body.setSelectionRange(edit.anchor, edit.caret);
    } catch (failure) {
      if (token === generation)
        message(failure.status === 400 ? (command === "link" ? t.mdinvalid : t.mdlimit) : t.unavailable);
    }
  }
  function cancelLink() { generation++; dismiss(); }
  byId("md-insert").addEventListener("click", () => format("link", address.value));
  byId("md-cancel").addEventListener("click", cancelLink);
  address.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.preventDefault();
    if (event.key === "Escape") cancelLink();
    else format("link", address.value);
  });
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
    bar.hidden = true;
    message();
    preview.hidden = true;
    body.hidden = false;
    toggle.textContent = t.preview;
    toggle.setAttribute("aria-pressed", "false");
    tools.hidden = false;
  }
  async function switchMode() {
    if (!preview.hidden) {
      edit();
      body.focus();
      return;
    }
    if (!body.value.trim()) { body.focus(); return; }
    const token = ++generation;
    bar.hidden = true;
    message();
    body.hidden = true;
    preview.hidden = false;
    preview.textContent = "…";
    toggle.textContent = t.write;
    toggle.setAttribute("aria-pressed", "true");
    tools.hidden = true;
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
    const key = {KeyB: "bold", KeyI: "italic", KeyK: "link"}[event.code];
    if (key) { event.preventDefault(); format(key); }
  });
  return {edit};
}
