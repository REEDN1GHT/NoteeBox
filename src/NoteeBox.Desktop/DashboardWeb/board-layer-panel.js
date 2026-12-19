(() => {
  "use strict";
  window.NoteeBoxLayers = { mount };
  function mount(host, api) {
    const t = (en, ru) => api.lang === "ru" ? ru : en;
    const caption = t("Layers","Слои"), base = t("Base layer","Базовый слой");
    const dialog = document.createElement("dialog");
    dialog.className = "board-layer-panel";
    dialog.setAttribute("aria-label", caption);
    const heading = document.createElement("h2"); heading.textContent = caption;
    const rows = document.createElement("div"); rows.className = "board-layer-rows";
    const note = document.createElement("small");
    note.textContent = t("Layers apply to cards and groups only.","Слои применяются только к карточкам и группам.");
    const status = document.createElement("p"); status.role = "status";
    const controls = document.createElement("div");
    const button = (text, fn, disabled = false) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = text;
      b.disabled = disabled; b.onclick = fn; return b;
    };
    const close = () => dialog.close();
    const add = button(t("New layer","Новый слой"), () => {
      const current = snapshot();
      if (current.items.length >= 32) return;
      const name = askName(); if (!name) return;
      const id = crypto.randomUUID(); current.items.push({id,name,visible:true,locked:false});
      current.activeId = id; apply(current);
    });
    controls.append(add, button(t("Close","Закрыть"), close));
    dialog.append(heading,note,rows,status,controls); host.append(dialog);
    function snapshot() {
      const data = api.getData();
      return {items:(data?.items ?? []).map(i=>({...i})),activeId:data?.activeId ?? null,
        assignments:(data?.assignments ?? []).map(a=>({...a}))};
    }
    function askName(old = "") {
      const name = window.prompt(t("Layer name (up to 80 characters)","Имя слоя (до 80 символов)"), old)?.trim();
      if (!name || name.length > 80) return null;
      return name;
    }
    function apply(next) {
      const ok = api.commit(next);
      status.textContent = ok ? "" : t("Could not change layers.","Не удалось изменить слои.");
      refresh();
    }
    function refresh() {
      if (!dialog.open) return;
      const current = snapshot(), cards = api.getCards() ?? [], groups = api.getGroups() ?? [];
      const cardIds = new Set(cards.map(c=>c.id)), grouped = new Set(), objects = new Map();
      for (const group of groups) {
        const ids = group.members.filter(id=>cardIds.has(id));
        if (ids.length) { ids.forEach(id=>grouped.add(id)); objects.set(group.id,ids); }
      }
      for (const id of cardIds) if (!grouped.has(id)) objects.set(id,[id]);
      const selection = new Set(api.getSelection() ?? []);
      const chosen = [...objects].filter(([,ids])=>ids.some(id=>selection.has(id))).flatMap(([,ids])=>ids);
      const placements = new Map(current.assignments.map(a=>[a.objectId,a.layerId]));
      const all = [{id:null,name:base,visible:true,locked:false},...current.items];
      const focus = dialog.contains(document.activeElement) ? document.activeElement?.dataset.layerAction : null;
      rows.replaceChildren();
      for (const [index, layer] of all.entries()) {
        const members = [...objects].filter(([,ids])=>(placements.get(ids[0]) ?? null)===layer.id);
        const row = document.createElement("div"); row.className = "board-layer-row";
        const title = document.createElement("strong"); title.textContent = layer.name + " (" + members.length + ")";
        const actions = document.createElement("div");
        let position = 0;
        function action(label,fn,disabled) {
          const b = button(label,fn,disabled); b.dataset.layerAction = (layer.id ?? "") + ":" + position++;
          actions.append(b); return b;
        }
        const active = action(t("Active","Активный"),()=>{current.activeId=layer.id;apply(current);});
        active.setAttribute("aria-pressed",String(layer.id===current.activeId));
        action(t("Select","Выбрать"),()=>{api.select(members.flatMap(([,ids])=>ids));refresh();},!members.length||!layer.visible);
        const blocked = chosen.some(id => { const from=current.items.find(i=>i.id===placements.get(id)); return from?.locked || from?.visible===false; });
        action(t("Move selection here","Перенести выбранное сюда"),()=>{
          const ids = new Set(chosen);
          current.assignments = current.assignments.filter(a=>!ids.has(a.objectId));
          if (layer.id) current.assignments.push(...chosen.map(objectId=>({objectId,layerId:layer.id})));
          apply(current);
        },!chosen.length || blocked || layer.locked || !layer.visible || chosen.every(id=>(placements.get(id) ?? null)===layer.id));
        if (layer.id) {
          action(t("Rename","Переименовать"),()=>{const name=askName(layer.name);if(name&&name!==layer.name){layer.name=name;apply(current);}});
          action(layer.visible?t("Hide","Скрыть"):t("Show","Показать"),()=>{layer.visible=!layer.visible;apply(current);});
          action(layer.locked?t("Unlock","Разблокировать"):t("Lock","Заблокировать"),()=>{layer.locked=!layer.locked;apply(current);});
          const reorder = nextIndex => {const temp=current.items[nextIndex];current.items[nextIndex]=layer;current.items[index-1]=temp;apply(current);};
          action(t("Move up","Выше"),()=>reorder(index-2),index===1);
          action(t("Move down","Ниже"),()=>reorder(index),index===current.items.length);
          action(t("Delete","Удалить"),()=>{
            if (!window.confirm(t("Delete this layer? Its objects stay on the base layer.","Удалить слой? Его объекты останутся на базовом слое."))) return;
            current.items.splice(index-1,1);
            current.assignments=current.assignments.filter(a=>a.layerId!==layer.id);
            if(current.activeId===layer.id) current.activeId=null;
            apply(current);
          });
        }
        row.append(title,actions); rows.append(row);
      }
      if (focus) [...rows.querySelectorAll("button")].find(b=>b.dataset.layerAction===focus)?.focus();
      add.disabled=current.items.length>=32;
    }
    return { open() { if (!dialog.open) dialog.showModal(); status.textContent="";refresh(); }, close, refresh };
  }
})();