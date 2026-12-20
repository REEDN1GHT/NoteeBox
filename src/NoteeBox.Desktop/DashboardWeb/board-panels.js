/* One canvas object per grid, and up to three projections of the same task collection. */
(() => {
  "use strict";
  const sizes = {tables:[820,462], kanban:[940,528], table:[962,488], timeline:[962,500]};
  const keyOf = panel => panel.kind === "tables" ? "grid/" + panel.tableId : panel.kind;
  const bound = (n,low,high) => Math.min(high,Math.max(low,Math.round(n)));
  const coordinate = n => bound(n,-100000,100000);
  const gap = 40;

  function place(kind, tableId, center, boxes) {
    const [width,height] = sizes[kind];
    const start = {x:center.x-width/2, y:center.y-height/2};
    const locations = [start];
    for (const box of boxes) {
      locations.push({x:box.x+box.width+gap,y:box.y}, {x:box.x,y:box.y+box.height+gap},
        {x:box.x-width-gap,y:box.y}, {x:box.x,y:box.y-height-gap});
    }
    // Prefer a compact group at the current pointer scale, without masking existing cards.
    const distance = p => ((p.x-start.x)/width)**2 + ((p.y-start.y)/height)**2;
    const free = p => boxes.every(b => p.x+width+gap<=b.x || p.x>=b.x+b.width+gap ||
      p.y+height+gap<=b.y || p.y>=b.y+b.height+gap);
    const pos = locations.map(p=>({x:coordinate(p.x),y:coordinate(p.y)}))
      .sort((a,b)=>distance(a)-distance(b)).find(free);
    return {kind,tableId,width,height,...(pos ?? {x:coordinate(start.x),y:coordinate(start.y)})};
  }

  // Layout for pre-panel boards is deterministic and does not dirty the document on open.
  function initial(model) {
    const result = [];
    const boxes = model.cards.map(c=>({x:c.x,y:c.y,width:c.width??220,height:c.height??160}));
    function append(kind,id) {
      const panel = place(kind,id,{x:0,y:0},boxes);
      result.push(panel);
      boxes.push(panel);
    }
    if(model.kanban) append("kanban");
    for(const table of model.tables?.items ?? []) append("tables",table.id);
    return result;
  }

  function node(tag,cls) {
    const el = document.createElement(tag);
    el.className = cls;
    return el;
  }
  function icon(path) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns,"svg"), shape = document.createElementNS(ns,"path");
    svg.setAttribute("viewBox","0 0 24 24");
    svg.setAttribute("aria-hidden","true");
    shape.setAttribute("d",path);
    svg.append(shape);
    return svg;
  }
  function action(label,path,fn) {
    const b=node("button","bp-button");
    b.type="button";
    b.title=label;
    b.setAttribute("aria-label",label);
    b.append(icon(path));
    b.addEventListener("click",fn);
    return b;
  }
  function layout(el,panel) {
    Object.assign(el.style,{left:panel.x+"px",top:panel.y+"px",width:panel.width+"px",height:panel.height+"px"});
  }

  function mount(options,labels) {
    const {layer,getData,commit,lang,viewport} = options;
    const tr = (en,ru)=>lang==="ru" ? ru : en;
    const surface=node("div","bp-surface");
    layer.append(surface);
    const entries = new Map();
    const panels = ()=>getData("panels") ?? [];
    let gesture=null, writing=null, top=0;

    function locate(kind,tableId,placed=panels()) {
      const boxes=options.getCards().map(c=>({x:c.x,y:c.y,width:c.width??220,height:c.height??160}));
      return place(kind,tableId,options.getPoint(),[...placed,...boxes]);
    }
    function focus(entry,inserted=false) {
      entry.el.style.zIndex=String(++top);
      entry.header.focus({preventScroll:true});
      options.revealPanel(entry.panel,inserted);
    }
    function updateTables(next) {
      const ids = new Set(next.items.map(t=>t.id));
      const placed = panels().filter(p=>p.kind!=="tables" || ids.has(p.tableId));
      let added;
      for(const t of next.items) {
        if(placed.some(p=>p.tableId===t.id)) continue;
        added=locate("tables",t.id,placed);
        placed.push(added);
      }
      const accepted=commit("tables",next,{panels:placed});
      if(accepted && added) focus(entries.get(keyOf(added)),true);
      return accepted;
    }
    function open(kind) {
      options.preparePanel();
      if(kind==="tables") {
        const items=getData("tables")?.items ?? [];
        const table=window.NoteeBoxTables.create(lang,items);
        if(!table) {options.panelLimit(); return;}
        if(updateTables({items:[...items,table]})) return entries.get("grid/"+table.id);
        return;
      }
      const inserted=!entries.has(kind);
      if(inserted) {
        const placed=[...panels(),locate(kind)];
        const ok=getData("kanban") ? commit("panels",placed)
          : commit("kanban",window.NoteeBoxKanban.initialModel(lang),{panels:placed});
        if(!ok) return;
      }
      const entry=entries.get(kind);
      focus(entry,inserted);
      return entry;
    }
    function hide(entry) {
      if(commit("panels",panels().filter(p=>keyOf(p)!==entry.key))) viewport.focus({preventScroll:true});
    }

    // Only the preview moves during a drag. A completed gesture is a single undo step.
    function bindDrag(entry,handle,resize) {
      handle.addEventListener("pointerdown",event=>{
        if(event.button!==0 || gesture || event.target.closest("button")) return;
        event.preventDefault();
        event.stopPropagation();
        handle.focus({preventScroll:true});
        handle.setPointerCapture(event.pointerId);
        gesture={entry,handle,id:event.pointerId,x:event.clientX,y:event.clientY,zoom:options.getZoom(),next:entry.panel};
        entry.el.classList.add("bp-moving");
      });
      handle.addEventListener("pointermove",event=>{
        if(gesture?.handle!==handle || event.pointerId!==gesture.id) return;
        const p=entry.panel, dx=(event.clientX-gesture.x)/gesture.zoom, dy=(event.clientY-gesture.y)/gesture.zoom;
        gesture.next=resize ? {...p,width:bound(p.width+dx,480,3200),height:bound(p.height+dy,300,2400)}
          : {...p,x:coordinate(p.x+dx),y:coordinate(p.y+dy)};
        layout(entry.el,gesture.next);
      });
      for(const type of ["pointerup","pointercancel","lostpointercapture"]) {
        handle.addEventListener(type,event=>{
          if(gesture?.handle===handle && gesture.id===event.pointerId) finish(type==="pointerup");
        });
      }
      handle.addEventListener("keydown",event=>{
        if(event.target!==handle || gesture) return;
        const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
        if(!step) return;
        event.preventDefault();
        const scale=event.shiftKey ? 40 : 8;
        const p=entry.panel,dx=scale*step[0],dy=scale*step[1];
        change(entry,resize ? {...p,width:bound(p.width+dx,480,3200),height:bound(p.height+dy,300,2400)}
          : {...p,x:coordinate(p.x+dx),y:coordinate(p.y+dy)});
      });
    }
    function change(entry,next) {
      const p=entry.panel;
      if(p.x===next.x && p.y===next.y && p.width===next.width && p.height===next.height) return;
      commit("panels",panels().map(item=>keyOf(item)===entry.key ? next : item));
    }
    function finish(save) {
      if(!gesture) return;
      const {entry,handle,id,next}=gesture;
      gesture=null;
      entry.el.classList.remove("bp-moving");
      if(handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
      if(save) change(entry,next);
      layout(entry.el,entry.panel);
    }

    function create(panel) {
      const {kind,tableId}=panel, key=keyOf(panel);
      const el=node("section","board-panel"), header=node("header","bp-header"), title=node("span","bp-title");
      const body=node("div","bp-body"), grip=node("div","bp-resize");
      const entry={el,header,title,body,panel,key};
      el.dataset.panel=kind;
      if(tableId) el.dataset.tableId=tableId;
      grip.tabIndex=header.tabIndex=0;
      grip.setAttribute("role","group");
      grip.setAttribute("aria-label",tr("Resize with arrow keys","Изменить размер стрелками"));
      grip.append(icon("M8 19 19 8M14 19l5-5"));
      header.append(icon("M9 6h.1M15 6h.1M9 12h.1M15 12h.1M9 18h.1M15 18h.1"),title);
      const filters=action(tr("Filters and options","Фильтры и настройки"),"M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z",()=>{
        filters.setAttribute("aria-pressed",String(el.classList.toggle("bp-options")));
      });
      filters.setAttribute("aria-pressed","false");
      header.append(filters,action(tr("Zoom to object","Приблизить объект"),"M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5",()=>focus(entry)));
      if(tableId) header.append(action(tr("Delete table","Удалить таблицу"),"M3 6h18M9 6V3h6v3m-9 0 1 15h10l1-15m-8 4v7m4-7v7",()=>entry.api.remove()));
      else header.append(action(tr("Hide from canvas, keep tasks","Убрать с холста, сохранив задачи"),"m6 6 12 12M6 18 18 6",()=>hide(entry)));
      header.addEventListener("dblclick",e=>{if(!e.target.closest("button")) focus(entry);});
      el.addEventListener("pointerdown",event=>{
        if(event.target.closest("dialog")) return;
        el.style.zIndex=String(++top);
        options.clearSelection();
      },true);
      bindDrag(entry,header,false);
      bindDrag(entry,grip,true);
      el.append(header,body,grip);
      layout(el,panel);
      surface.append(el);
      const cfg={
        lang,mode:kind,tableId,embedded:true,openKanban:()=>open("kanban"),
        getData:()=>getData(tableId?"tables":"kanban"),
        commit(value,metadata) {
          if(!el.isConnected) return false;
          writing=key;
          try { return tableId ? updateTables(value) : commit("kanban",value,metadata); }
          finally { writing=null; }
        },
        insert:options.insertRows,insertKinds:["sticky"]
      };
      const module=tableId ? window.NoteeBoxTables : kind==="kanban" ? window.NoteeBoxKanban : window.NoteeBoxTaskViews;
      entry.api=module.mount(body,cfg);
      if(tableId) entry.api.open(tableId);
      return entry;
    }

    function dispose(entry) {
      if(gesture?.entry===entry) finish(false);
      entry.api.close?.();
      entry.api.destroy?.();
      entry.el.remove();
      entries.delete(entry.key);
    }
    function refresh(model) {
      if(!model.panels.length && !entries.size) return;
      const keep=new Set(model.panels.map(keyOf));
      for(const entry of entries.values()) if(!keep.has(entry.key)) dispose(entry);
      for(const p of model.panels) {
        const key=keyOf(p), prev=entries.get(key);
        const entry=prev ?? create(p);
        entries.set(key,entry);
        const data=p.tableId ? model.tables.items.find(t=>t.id===p.tableId) : model.kanban;
        const label=p.tableId ? data.name : labels[p.kind];
        if(entry.title.textContent!==label) {
          entry.title.textContent=label;
          entry.el.setAttribute("aria-label",label);
          entry.header.setAttribute("aria-label",label+tr(" · Move with arrow keys"," · Переместить стрелками"));
        }
        if(entry.panel!==p && gesture?.entry!==entry) layout(entry.el,p);
        entry.panel=p;
        if(prev && writing!==key && entry.data!==data) entry.api.refresh();
        entry.data=data;
      }
    }
    function forExport() {
      return [...entries.values()].map(({api,title,panel})=>({...panel,title:title.textContent,...api.forExport()}));
    }
    return {open,refresh,forExport,reset(){for(const entry of entries.values()) dispose(entry);},
      get dragging(){return Boolean(gesture);}, cancel:()=>finish(false)};
  }
  window.NoteeBoxPanels=Object.freeze({mount,initial});
})();
