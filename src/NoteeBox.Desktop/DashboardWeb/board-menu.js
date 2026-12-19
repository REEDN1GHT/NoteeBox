/* Compact context menu for board objects. The board owns selection, command validation and persistence. */
(() => {
  "use strict";
  // A command only appears when the board supplies its callback.
  const groups = [
    {edit:["Edit","Редактировать"],color:["Change color","Изменить цвет"],style:["Change style","Изменить стиль"],convert:["Convert to…","Преобразовать в…"]},
    {copy:["Copy","Копировать"],cut:["Cut","Вырезать"],paste:["Paste","Вставить"],duplicate:["Duplicate","Дублировать"],position:["Position and size","Координаты и размеры"],textStyle:["Text style","Оформить текст"],shapeStyle:["Shape style","Оформить фигуру"],behind:["Select next object here","Выбрать следующий объект под курсором"],framePreset:["Frame size","Формат фрейма"],frameSelection:["Wrap selection in a frame","Фрейм вокруг выделения"],frameOrder:["Move frame forward","Передвинуть фрейм вперёд"],asText:["Convert to text","Преобразовать в текст"],stickyDetails:["Sticky note settings","Настроить стикер"],stickyGrid:["Arrange selected notes by color and tag","Стикеры сеткой по цвету и тегам"],toTask:["Convert sticky to task","Преобразовать стикер в задачу"],copyStyle:["Copy style","Скопировать стиль"],pasteStyle:["Paste style","Применить стиль"]},
    {group:["Group","Сгруппировать"],ungroup:["Ungroup","Разгруппировать"],lock:["Lock","Заблокировать"],unlock:["Unlock","Разблокировать"],frame:["Create frame","Создать фрейм"]},
    {front:["Bring to front","На передний план"],forward:["Bring forward","На уровень выше"],backward:["Send backward","На уровень ниже"],back:["Send to back","На задний план"],moveLayer:["Move to layer…","На другой слой…"],moveBoard:["Move to board…","На другую доску…"]},
    {link:["Add link","Добавить ссылку"],copyLink:["Copy link to object","Скопировать ссылку на объект"],comment:["Add comment","Добавить комментарий"],exportSelection:["Export selection","Экспортировать выделенное"]},
    {selectAll:["Select all","Выделить всё"],fit:["Fit board","Уместить доску"],undo:["Undo","Отменить действие"],redo:["Redo","Повторить действие"]},
    {remove:["Delete","Удалить"]}
  ];
  function editing(target) {
    // Preserve native word selection, clipboard, spell-check and IME actions in editable content.
    return Boolean(target?.closest("input:not([readonly]), textarea:not([readonly]), select, [contenteditable]:not([contenteditable=false])"));
  }

  function attach(viewport, {resolve}) {
    const doc = viewport.ownerDocument, win = doc.defaultView;
    const owner = new AbortController();
    let popup, panel, restore;
    function close(refocus = true) {
      if (!panel) return;
      const back = restore, ownedFocus = panel.contains(doc.activeElement);
      popup.abort();
      panel.remove();
      panel = restore = popup = null;
      if (refocus && ownedFocus) (back?.isConnected ? back : viewport).focus({preventScroll:true});
    }

    function show(event, target, keyboard) {
      if (editing(target) || !viewport.contains(target)) return false;
      const anchor = target.getBoundingClientRect();
      let clientX = event.clientX, clientY = event.clientY;
      if (keyboard) {
        clientX = anchor.left + (target === viewport ? anchor.width / 2 : Math.min(anchor.width / 2, 20));
        clientY = anchor.top + (target === viewport ? anchor.height / 2 : Math.min(anchor.height / 2, 20));
      }
      const context = resolve(target, {clientX, clientY, keyboard});
      if (!context?.actions || !groups.some(group => Object.keys(group).some(id => typeof context.actions[id] === "function"))) return false;
      close(false);
      event.preventDefault();
      event.stopPropagation();
      const ru = doc.documentElement.lang.toLowerCase().startsWith("ru");
      panel = doc.createElement("div");
      panel.className = "board-command-menu";
      panel.setAttribute("role","menu");
      panel.setAttribute("aria-label", context.label || (ru ? "Действия на доске" : "Board actions"));
      const previous = doc.activeElement;
      restore = context.focus || (keyboard && previous instanceof HTMLElement ? previous : viewport);
      popup = new AbortController();
      const opts = {signal:popup.signal};
      const commands = [];
      for (const group of groups) {
        const entries = Object.entries(group).filter(([id]) => typeof context.actions[id] === "function");
        if (!entries.length) continue;
        if (commands.length) {
          const divider = doc.createElement("div"); divider.className = "board-menu-divider";
          divider.setAttribute("role","separator"); panel.append(divider);
        }
        for (const [id,labels] of entries) {
          const button = doc.createElement("button");
          button.type = "button";
          button.className = "board-menu-command";
          button.tabIndex = -1;
          button.dataset.command = id;
          button.setAttribute("role","menuitem");
          button.textContent = labels[Number(ru)];
          const shortcut = context.shortcuts?.[id];
          if (shortcut) {
            const hint = doc.createElement("kbd");
            hint.textContent = shortcut;
            button.append(hint);
          }
          button.addEventListener("click", () => { close(); context.actions[id](); }, opts);
          commands.push(button);
          panel.append(button);
        }
      }
      const region = viewport.closest("#board-page") || viewport;
      const parent = doc.fullscreenElement && !doc.fullscreenElement.contains(region) ? viewport : region;
      parent.append(panel);
      const box = viewport.getBoundingClientRect();
      const pad = 4;
      const left = Math.max(0,box.left) + pad, top = Math.max(0,box.top) + pad;
      const right = Math.min(win.innerWidth,box.right) - pad, bottom = Math.min(win.innerHeight,box.bottom) - pad;
      panel.style.maxWidth = Math.max(1,right-left) + "px";
      panel.style.maxHeight = Math.max(1,bottom-top) + "px";
      panel.style.left = Math.max(left, Math.min(clientX, right-panel.offsetWidth)) + "px";
      panel.style.top = Math.max(top, Math.min(clientY, bottom-panel.offsetHeight)) + "px";

      let lastTyped = 0, prefix = "";
      function focusAt(index) {
        const item = commands[(index + commands.length) % commands.length];
        item.focus({preventScroll:true});
        // Only scroll the menu, not the board or the document.
        const b = item.getBoundingClientRect(), r = panel.getBoundingClientRect();
        if (b.top < r.top + pad) panel.scrollTop -= r.top + pad - b.top;
        else if (b.bottom > r.bottom - pad) panel.scrollTop += b.bottom - r.bottom + pad;
      }
      panel.addEventListener("keydown", e => {
        e.stopPropagation();
        const i = commands.indexOf(doc.activeElement);
        if (e.key === "Tab") { close(); return; }
        if (e.key === "Escape") { e.preventDefault(); close(); return; }
        const idx = {ArrowDown:i+1, ArrowUp:i-1, Home:0, End:commands.length-1}[e.key];
        if (idx !== undefined) { e.preventDefault(); focusAt(idx); return; }
        // Enter and Space go through the focused button's native activation.
        if (e.key.length !== 1 || e.key === " " || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
        const now = performance.now(), letter = e.key.toLocaleLowerCase();
        if (now - lastTyped > 650 || prefix === letter) prefix = "";
        prefix += letter; lastTyped = now;
        for (let n = 1; n <= commands.length; n++) {
          const ix = (i + n) % commands.length;
          if (commands[ix].firstChild.textContent.toLocaleLowerCase().startsWith(prefix)) { e.preventDefault(); focusAt(ix); break; }
        }
      }, opts);
      panel.addEventListener("contextmenu", e => e.preventDefault(), opts);
      doc.addEventListener("pointerdown", e => { if (!panel.contains(e.target)) close(false); }, {...opts, capture:true});
      doc.addEventListener("focusin", e => { if (!panel.contains(e.target)) close(false); }, opts);
      doc.addEventListener("scroll", e => { if (!panel.contains(e.target)) close(false); }, {...opts, capture:true});
      win.addEventListener("blur",()=>close(false),opts);
      win.addEventListener("resize",()=>close(),opts);
      doc.addEventListener("fullscreenchange",()=>close(),opts);
      focusAt(0);
      return true;
    }
    viewport.addEventListener("contextmenu", event => {
      if (event.defaultPrevented) return;
      const keyboard = !event.clientX && !event.clientY;
      show(event,event.target,keyboard);
    }, {signal:owner.signal});
    viewport.addEventListener("keydown", event => {
      if (event.defaultPrevented || event.repeat || !((event.shiftKey && event.key === "F10") || event.key === "ContextMenu")) return;
      show(event,event.target,true);
    }, {signal:owner.signal});
    return { close, destroy() { close(false); owner.abort(); } };
  }
  // Menu operations need the asynchronous Clipboard API; keyboard operations use the browser's
  // native copy/cut/paste DataTransfer. For platforms filtering private MIME types, an opaque
  // marker in HTML can restore this tab's most recent object copy without embedding board JSON.
  function clipboard(type) {
    let own;
    function remember(json, text) {
      own = {token:crypto.randomUUID(), json, text};
      const span = document.createElement("span");
      span.dataset.noteeboxClipboard = own.token;
      span.textContent = text;
      return span.outerHTML;
    }
    function fromHtml(html, plain) {
      if (!own || plain !== own.text || !html.includes(own.token)) return "";
      // Do not parse external HTML as a document: even detached content may load network assets.
      return html.includes('data-noteebox-clipboard="' + own.token + '"') ? own.json : "";
    }
    function data(json, text) {
      // Same interface as the read-only DataTransfer consumed by the board's paste logic.
      return {getData: format => format === type ? json : format === "text/plain" ? text : ""};
    }
    function copyNative(transfer,json,text) {
      transfer.setData(type,json);
      transfer.setData("text/plain",text);
      transfer.setData("text/html",remember(json,text));
    }
    async function write(json,text) {
      if (!navigator.clipboard?.write || !window.ClipboardItem) throw Error("Clipboard unavailable");
      const html = remember(json,text);
      const entry = {"text/plain":new Blob([text],{type:"text/plain"}),"text/html":new Blob([html],{type:"text/html"})};
      if (ClipboardItem.supports?.("web " + type)) entry["web " + type] = new Blob([json], {type});
      await navigator.clipboard.write([new ClipboardItem(entry)]);
    }
    async function read() {
      if (!navigator.clipboard?.read) {
        if (!navigator.clipboard?.readText) throw Error("Clipboard unavailable");
        return data("",await navigator.clipboard.readText());
      }
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const get = async (fmt,max) => {
          if (!item.types.includes(fmt)) return "";
          const blob = await item.getType(fmt);
          return blob.size > max ? "" : blob.text();
        };
        let json = await get("web " + type, 4_000_000) || await get(type, 4_000_000);
        const text = await get("text/plain", 4_000_000);
        if (!json && own) json = fromHtml(await get("text/html",4_000_000),text);
        if (json || text) return data(json,text);
      }
      return data("","");
    }
    return {copyNative,read,write,data};
  }

  window.NoteeBoxMenu = Object.freeze({attach,clipboard});
})();