/* Local board views share the same autosaved document; no external service. */
(() => {
  "use strict";
  const text = {
    en:{canvas:"Canvas", kanban:"Kanban", table:"Task table", timeline:"Gantt", diagrams:"Diagrams", layers:"Layers", views:"Board views", more:"More tools", docs:"Documents", slides:"Slides", tables:"Tables", charts:"Charts", widgets:"Widgets", comments:"Comments", symbols:"Icons and emoji", bulk:"Create sticky notes", framePresets:"Frame presets", gridOptions:"Grid and background", bookmarks:"Camera bookmarks", templates:"Templates", code:"Code blocks", images:"Images",
      export:"Export canvas", format:"Format", scope:"Scope", all:"Entire canvas", selection:"Selected objects", frame:"Frame", transparent:"Transparent background", cancel:"Close", download:"Download", working:"Exporting…", failed:"Could not export this canvas.", empty:"Select at least one visible object.", invalidFrame:"Choose an existing frame.", limit:"This image is too large. Export a smaller part of the canvas."},
    ru:{canvas:"Холст", kanban:"Канбан", table:"Таблица задач", timeline:"Гант", diagrams:"Диаграммы", layers:"Слои", views:"Представления доски", more:"Другие инструменты", docs:"Документы", slides:"Презентации", tables:"Таблицы", charts:"Графики", widgets:"Виджеты", comments:"Комментарии", symbols:"Иконки и эмодзи", bulk:"Создать стикеры списком", framePresets:"Форматы фреймов", gridOptions:"Сетка и фон", bookmarks:"Закладки камеры", templates:"Шаблоны", code:"Блоки кода", images:"Изображения",
      export:"Экспорт холста", format:"Формат", scope:"Область", all:"Весь холст", selection:"Выделенные объекты", frame:"Фрейм", transparent:"Прозрачный фон", cancel:"Закрыть", download:"Скачать", working:"Подготовка файла…", failed:"Не удалось экспортировать холст.", empty:"Выдели хотя бы один видимый объект.", invalidFrame:"Выбери существующий фрейм.", limit:"Изображение слишком большое. Экспортируй часть холста."}
  };
  function element(tag, cls, label) {
    const node=document.createElement(tag); if(cls)node.className=cls; if(label!=null)node.textContent=label;return node;
  }
  function button(label, fn) {
    const node=element("button","board-button",label);node.type="button";node.addEventListener("click",fn);return node;
  }
  function mount(host, options) {
    const t=text[options.lang==="ru"?"ru":"en"];
    const ru=options.lang==="ru", tr=(en,ruText)=>ru?ruText:en;
    const {canvas,viewport,creation}=options;
    const auxiliary=element("div","local-board-aux");
    const panels=window.NoteeBoxPanels.mount(options,t);
    let available=false;
    const panelButtons=Object.fromEntries(["canvas","kanban","table","timeline","tables"].map(kind=>{
      const label=kind==="canvas"?tr("Fit board","Показать всю доску"):kind==="tables"?tr("New table","Новая таблица"):t[kind];
      const b=button(label,()=>{if(available) kind==="canvas"?options.fitBoard():panels.open(kind);});
      b.dataset.localBoardView=kind;
      return [kind,b];
    }));
    const launch=button(t.diagrams,()=>diagrams?.open());
    launch.dataset.localBoardAction="diagrams";
    const layer=button(t.layers,()=>layers?.open());layer.dataset.localBoardAction="layers";
    const exportButton=button(t.export,showExport);exportButton.dataset.localBoardAction="export";
    canvas.append(auxiliary);
    const common=(key)=>({lang:options.lang,getData:()=>options.getData(key),commit:(value,metadata)=>options.commit(key,value,metadata)});
    const diagrams=window.NoteeBoxDiagrams?.mount(auxiliary,common("diagrams"));
    const layers=window.NoteeBoxLayers?.mount(auxiliary,{...common("layers"),getCards:options.getCards,getSelection:options.getSelection,getGroups:options.getGroups,select:options.select});
    const extra=[];
    function register(key,api) {
      if(!api)return;
      const item=button(t[key],()=>api.open());
      item.dataset.localBoardAction=key; extra.push({key,item,api});
    }
    const camera=window.NoteeBoxCameraTools?.mount(auxiliary,{lang:options.lang,...options.cameraOptions});
    if(camera){register("gridOptions",{open:()=>camera.open("grid"),close:()=>camera.close()});
      register("bookmarks",{open:()=>camera.open("camera"),close:()=>camera.close()});}
    register("bulk",options.bulk);register("framePresets",options.framePresets);
    register("templates",window.NoteeBoxTemplates?.mount(auxiliary,{lang:options.lang,insert:options.insertTemplate,getSelectionTemplate:options.getSelectionTemplate,
      getCustom:()=>options.getData("templates")??[],setCustom:next=>options.commit("templates",next)}),true);
    register("code",window.NoteeBoxCodeTools?.mount(auxiliary,common("code")));
    register("images",window.NoteeBoxImageTools?.mount(auxiliary,{...common("images"),insert:options.insertImage}));
    register("docs",window.NoteeBoxDocs?.mount(auxiliary,{...common("docs"),mode:"docs"}));
    register("slides",window.NoteeBoxDocs?.mount(auxiliary,{...common("slides"),mode:"slides"}));
    register("charts",window.NoteeBoxCharts?.mount(auxiliary,{...common("charts"),getTables:()=>
      (options.getData("tables")?.items??[]).map(t=>({id:t.id,title:t.name,headers:t.columns.map(c=>c.name),
        rows:t.rows.map(r=>r.cells.map(c=>c.value))}))}));
    register("widgets",window.NoteeBoxLocalTools?.mount(auxiliary,{...common("widgets"),mode:"widgets"}));
    register("comments",window.NoteeBoxLocalTools?.mount(auxiliary,{...common("comments"),mode:"comments",getSelection:options.getSelection,getCards:options.getCards,getPoint:options.getPoint}));
    register("symbols",window.NoteeBoxSymbols?.mount(auxiliary,{lang:options.lang,insert:options.insertSymbol}));
    const textStyle=window.NoteeBoxTextStyle?.mount(auxiliary,{lang:options.lang,commit:options.editTextStyle});
    const shapeStyle=window.NoteeBoxShapeStyle?.mount(auxiliary,{lang:options.lang,commit:options.editShapeStyle});
    const connector=window.NoteeBoxConnectorTools?.mount(auxiliary,{lang:options.lang,commit:options.editConnector});
    launch.hidden=!diagrams;layer.hidden=!layers;exportButton.hidden=!window.NoteeBoxExport;
    if(!window.NoteeBoxKanban)panelButtons.kanban.hidden=true;
    if(!window.NoteeBoxTables)panelButtons.tables.hidden=true;
    if(!window.NoteeBoxTaskViews)panelButtons.table.hidden=panelButtons.timeline.hidden=true;
    const dialog=element("dialog","board-modal local-export");
    const form=element("form","local-export-form");
    const header=element("h2","",t.export);header.id="local-export-title";dialog.setAttribute("aria-labelledby",header.id);
    function choice(label, options) {
      const field=element("label","local-export-field");
      const select=element("select","board-color");field.append(element("span","",label),select);
      for(const [id,title] of options){const item=element("option","",title);item.value=id;select.append(item);}
      return [field,select];
    }
    const [formatField,format]=choice(t.format,[["svg","SVG"],["png","PNG"]]);
    const [scopeField,scope]=choice(t.scope,[["all",t.all],["selection",t.selection],["frame",t.frame]]);
    const [frameField,frame]=choice(t.frame,[]);
    const check=element("input");check.type="checkbox";
    const checkLabel=element("label","local-export-check");checkLabel.append(check,document.createTextNode(t.transparent));
    const msg=element("p","local-export-message");msg.setAttribute("role","status");
    const actions=element("div","local-export-actions");
    const download=button(t.download,()=>void downloadFile());
    actions.append(button(t.cancel,()=>dialog.close()),download);
    form.append(header,formatField,scopeField,frameField,checkLabel,msg,actions);
    form.addEventListener("submit",event=>event.preventDefault());dialog.append(form);auxiliary.append(dialog);
    scope.addEventListener("change",()=>{frameField.hidden=scope.value!=="frame";});
    function showExport() {
      if(!window.NoteeBoxExport || !available) return;
      const model=options.getCanvas(), frames=model.frames??[], selection=options.getSelection();
      frame.replaceChildren();for(const item of frames){const o=element("option","",item.title||t.frame);o.value=item.id;frame.append(o);}
      scope.options[1].disabled=!selection.size;scope.options[2].disabled=!frames.length;
      scope.value=selection.size?"selection":"all";frameField.hidden=true;msg.textContent="";
      dialog.showModal();
    }
    async function downloadFile() {
      download.disabled=true;msg.textContent=t.working;
      try {
        await window.NoteeBoxExport.exportBoard(options.getCanvas(),{format:format.value,scope:scope.value,selectedIds:[...options.getSelection()],frameId:frame.value,transparent:check.checked});
        dialog.close();
      } catch(error) {
        msg.textContent=t[({EMPTY_SELECTION:"empty",INVALID_FRAME:"invalidFrame",CANVAS_LIMIT:"limit"})[error?.code]]??t.failed;
      } finally {download.disabled=false;}
    }
    function openAux(key) {
      const tool=extra.find(row=>row.key===key);
      if(!tool) return;
      tool.api.open();
    }
    function buildFolders() {
      const dock=creation.parentElement;
      const popup=element("div","board-folder-popup");
      const primary=element("div","board-folder-panel");
      const secondary=element("div","board-folder-panel board-folder-sub");
      popup.hidden=true; popup.append(primary,secondary); dock.append(popup);
      const menuLabel=tr("Board tools","Инструменты доски");
      primary.id="board-tool-folder"; primary.setAttribute("role","menu"); secondary.setAttribute("role","menu");
      const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
      const hoverActions=new WeakMap();
      let trigger, branch, hoverOnly=false, pending, dismiss, exit;
      function cancelDismiss(){
        clearTimeout(dismiss);
        if(exit){exit.onfinish=null;exit.cancel();exit=null;}
      }
      function reveal(panel){
        for(const animation of panel.getAnimations()) animation.cancel();
        if(reducedMotion.matches)return;
        panel.animate([{opacity:.25,transform:"translateX(-7px) scale(.985)"},{opacity:1,transform:"none"}],
          {duration:165,easing:"cubic-bezier(.16,1,.3,1)"});
      }
      // Only a deliberate hover opens a menu. Crossing the toolbar while dragging
      // or using a touchscreen must never change the active tool or keyboard focus.
      function scheduleHover(node,event){
        if(event.pointerType!=="mouse" || event.buttons || !hoverActions.has(node))return;
        cancelDismiss();
        clearTimeout(pending);
        const {clientX,clientY}=event;
        pending=setTimeout(()=>{
          if(!node.disabled && !creation.inert &&
              (node.matches(":hover") || node.contains(document.elementFromPoint(clientX,clientY))))hoverActions.get(node)();
        },100);
      }
      function onHover(node,action){
        hoverActions.set(node,action);
        node.addEventListener("pointerenter",event=>scheduleHover(node,event));
        node.addEventListener("pointerleave",()=>clearTimeout(pending));
      }
      function leave(){
        if(!hoverOnly || !trigger)return;
        const done=()=>{
          close();
          if(!dock.contains(document.activeElement))options.collapse();
        };
        if(reducedMotion.matches){done();return;}
        exit=popup.animate([{opacity:1},{opacity:0,translate:"-4px 0"}],{duration:100,easing:"ease-in"});
        exit.onfinish=done;
      }
      const proxy=source=>({source});
      const ext=key=>{const row=extra.find(row=>row.key===key);return row?proxy(row.item):null;};
      const act=(label,fn)=>({label,fn});
      const nested=(label,rows)=>({label,rows});
      const drawing=options.drawingModes.map(([kind,label])=>act(label,()=>{options.drawing(kind);}));
      const entries=[
        ["select",tr("Cursor and selection","Курсор и выделение"),"M4 3l15 9-7 1-3 7z",options.selectTools.map(b=>proxy(b))],
        ["sticky",tr("Sticky notes","Стикеры"),"M5 4h14v11l-5 5H5zm9 16v-5h5",[proxy(options.stickyTool),ext("bulk"),ext("templates")]],
        ["text",tr("Text and documents","Текст и документы"),"M4 7V5h16v2M12 5v14m-4 0h8",[proxy(options.textTool),ext("docs"),ext("slides"),ext("code")]],
        ["shapes",tr("Shapes and diagrams","Фигуры и диаграммы"),"M3 4h7v7H3zm11 15 4-7 4 7z M18 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6",[
          proxy(options.shapeTools[0]),nested(tr("Basic shapes","Базовые фигуры"),options.shapeTools.slice(1).map(b=>proxy(b))),proxy(launch),proxy(options.linkTool),ext("symbols")]],
        ["draw",tr("Drawing","Рисование"),"m4 17 10-10 3 3L7 20H4zm9-9 3 3m-5 9h9",drawing],
        ["frames",tr("Frames","Фреймы"),"M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",[proxy(options.frameTool),ext("framePresets"),proxy(exportButton)]],
        ["content",tr("Insert and plan","Вставка и планирование"),"M5 12h14m-7-7v14",[
          nested(t.tables,[proxy(panelButtons.tables),proxy(panelButtons.table),ext("charts")]),
          nested(tr("Planning","Планирование"),[proxy(panelButtons.kanban),proxy(panelButtons.timeline),ext("templates")]),
          ext("images"),ext("widgets"),ext("comments"),act(tr("Tool search","Поиск инструментов"),()=>{options.showCatalog();})]],
        ["board",tr("Board and navigation","Доска и навигация"),"M4 5h16v14H4zm5 0v14",[
          proxy(panelButtons.canvas),proxy(layer),ext("gridOptions"),ext("bookmarks"),proxy(options.minimap),
          act(tr("Search board","Поиск по доске"),()=>{options.searchBoard();}),
          act(tr("View options","Настройки вида"),()=>{options.showView();}),act(tr("Keyboard shortcuts","Горячие клавиши"),options.showHelp)]]
      ];
      function close(refocus=false) {
        clearTimeout(pending);
        cancelDismiss();
        if(!trigger)return;
        const previous=trigger; trigger=branch=null; hoverOnly=false;
        previous.setAttribute("aria-expanded","false");
        if(refocus&&!creation.inert)previous.focus({preventScroll:true});
        popup.hidden=true;
      }
      function position(){
        if(!trigger)return;
        const area=canvas.getBoundingClientRect(), r=trigger.getBoundingClientRect(), d=dock.getBoundingClientRect();
        popup.style.left=(r.right-d.left+8)+"px";
        popup.style.maxWidth=Math.max(0,Math.floor(area.right-r.right-16))+"px";
        const upper=Math.max(8,area.top+8), lower=Math.min(window.innerHeight-8, area.bottom-8);
        popup.style.maxHeight=Math.max(1,lower-upper)+"px";
        const offset=branch && !primary.hidden ? branch.item.offsetTop-primary.scrollTop-6 : 0;
        secondary.style.marginTop=Math.max(0,Math.min(offset,primary.offsetHeight-secondary.offsetHeight))+"px";
        popup.style.top=(Math.max(upper, Math.min(r.top,lower-popup.offsetHeight))-d.top)+"px";
      }
      const labelOf=row=>row.label || row.source?.getAttribute("aria-label") || row.source?.textContent;
      function render(panel,rows){
        panel.replaceChildren();
        for(const row of rows.filter(row=>row && !row.source?.hidden)){
          const item=button(labelOf(row),()=>{
            clearTimeout(pending);
            if(row.rows){
              hoverOnly=false;
              if(branch?.item===item && !branch.hover){hideBranch(true);return;}
              openBranch(row,item); return;
            }
            close(true);
            if(row.source)row.source.click();else row.fn();
            if(dock.contains(document.activeElement)){
              viewport.focus({preventScroll:true});
            }
            options.collapse();
          });
          item.tabIndex=-1;item.setAttribute("role","menuitem");
          if(row.source){
            for(const k of ["localBoardView","localBoardAction"]) if(row.source.dataset[k]) item.dataset[k]=row.source.dataset[k];
            item.disabled=row.source.disabled;
            if(row.source.hasAttribute("aria-current"))item.setAttribute("aria-current",row.source.getAttribute("aria-current"));
          }
          if(row.rows){
            item.setAttribute("aria-haspopup","menu");item.setAttribute("aria-expanded","false");
            const arrow=element("span","board-folder-arrow","›");arrow.setAttribute("aria-hidden","true");item.append(arrow);
          }
          if(panel===primary)onHover(item,()=>{
            if(!trigger || primary.hidden || branch?.item===item)return;
            if(row.rows)openBranch(row,item,true);
            else if(branch)hideBranch();
          });
          panel.append(item);
        }
      }
      function hideBranch(refocus=false){
        clearTimeout(pending);
        const prev=branch;branch=null;
        if(prev)prev.item.setAttribute("aria-expanded","false");
        primary.hidden=false;
        if(refocus)prev?.item.focus({preventScroll:true});
        secondary.hidden=true;
        position();
      }
      function openBranch(row,item,hover=false){
        if(branch)hideBranch();
        branch={row,item,hover};
        item.setAttribute("aria-expanded","true");
        render(secondary,row.rows);
        secondary.setAttribute("aria-label",row.label); secondary.hidden=false;
        if(parseFloat(popup.style.maxWidth)<425){
          const back=button(tr("‹ Back","‹ Назад"),()=>hideBranch(true));
          back.classList.add("board-folder-back");back.setAttribute("role","menuitem");secondary.prepend(back);
        }
        if(!hover)secondary.querySelector("button:not(:disabled)")?.focus({preventScroll:true});
        if(secondary.firstElementChild?.classList.contains("board-folder-back")) primary.hidden=true;
        position();
        reveal(secondary);
      }
      const anchors=[];
      const history=creation.firstChild;
      for(const [key,label,path,rows] of entries){
        const node=options.folderButton(label,path);node.dataset.toolFolder=key;
        if(key==="sticky")node.classList.add("board-primary");
        node.setAttribute("aria-haspopup","menu");node.setAttribute("aria-expanded","false");node.setAttribute("aria-controls",primary.id);
        function openFolder(hover){
          if(trigger===node){
            if(hover)return;
            if(!hoverOnly){close(true);return;}
            hoverOnly=false;
            primary.querySelector("button:not(:disabled)")?.focus({preventScroll:true});
            return;
          }
          close();trigger=node;hoverOnly=hover;node.setAttribute("aria-expanded","true");
          primary.setAttribute("aria-label",label||menuLabel);
          primary.hidden=false;secondary.hidden=true;
          render(primary,rows);
          popup.hidden=false;position();
          reveal(primary);
          if(!hover)primary.querySelector("button:not(:disabled)")?.focus({preventScroll:true});
        }
        onHover(node,()=>openFolder(true));
        node.addEventListener("click",()=>openFolder(false));
        creation.insertBefore(node,history); if(key!=="board")anchors.push(node);
      }
      popup.addEventListener("keydown",event=>{
        clearTimeout(pending);
        hoverOnly=false;
        const item=event.target.closest('button');
        const panel=item?.closest(".board-folder-panel");
        if(!panel)return;
        function consume(){event.preventDefault();event.stopPropagation();}
        if(event.key==="Escape"||event.key==="ArrowLeft"){
          consume();if(branch)hideBranch(true);else close(true);return;
        }
        if(event.key==="Tab"){close(true);return;}
        if(event.key==="ArrowRight" && item.hasAttribute("aria-haspopup")){consume();item.click();return;}
        const items=[...panel.querySelectorAll("button:not(:disabled)")], n=items.indexOf(item);
        const index={ArrowUp:n-1,ArrowDown:n+1,Home:0,End:items.length-1}[event.key];
        if(index!==undefined && items.length){consume();items[(index+items.length)%items.length].focus({preventScroll:true});}
      });
      dock.addEventListener("pointerenter",event=>{
        cancelDismiss();
        // Expanding a collapsed dock under a stationary mouse may not emit a second pointerenter.
        scheduleHover(document.elementFromPoint(event.clientX,event.clientY)?.closest(".board-folder"),event);
      });
      dock.addEventListener("pointerleave",event=>{
        clearTimeout(pending);
        if(event.pointerType==="mouse" && hoverOnly) dismiss=setTimeout(leave,160);
      });
      document.addEventListener("pointerdown",e=>{
        clearTimeout(pending);
        if(trigger&&!dock.contains(e.target))close();
      },true);
      document.addEventListener("keydown",event=>{
        clearTimeout(pending);
        if(hoverOnly && event.key==="Escape" && !popup.contains(event.target)){
          event.preventDefault();event.stopPropagation();close();
        }
      },true);
      window.addEventListener("blur",()=>close());
      dock.addEventListener("focusout",e=>{if(trigger&&e.relatedTarget&&!dock.contains(e.relatedTarget))close();});
      creation.addEventListener("scroll",()=>position(),{passive:true});
      window.addEventListener("resize",()=>{
        if(!trigger)return;
        position();
        if(branch && primary.hidden!==(parseFloat(popup.style.maxWidth)<425))openBranch(branch.row,branch.item,branch.hover);
      });
      return {close,open:()=>Boolean(trigger),state(){for(const node of anchors)node.disabled=!available;}};
    }
    const menus=buildFolders();
    function closeTools(refocus=false){menus.close(refocus);}
    return {
      closeTools, toolsOpen:menus.open, panels,
      openTask(id){panels.open("kanban")?.api.openTask(id);},
      newTask(){panels.open("kanban")?.api.newTask();},
      openTool:key=>openAux(key),
      openTextStyle:card=>textStyle?.open(card),
      openShapeStyle:card=>shapeStyle?.open(card),
      openConnector:edge=>connector?.open(edge),
      createFromSticky(sticky) {
        return available && Boolean(panels.open("kanban")?.api.createFromSticky(sticky));
      },
      refresh(model) {
        available=Boolean(model?.ready && !model.loading);
        menus.state();
        for(const button of [panelButtons.kanban,panelButtons.table,panelButtons.timeline,panelButtons.tables,launch,layer,exportButton])button.disabled=!available;
        for(const {item} of extra)item.disabled=!available;
        if(available) panels.refresh(model);
        layers?.refresh();
      },
      reset(){
        if(dialog.open)dialog.close();
        diagrams?.close();layers?.close();closeTools();for(const {api} of extra)api.close({force:true});textStyle?.close();shapeStyle?.close();connector?.close();
        panels.reset();
      }
    };
  }
  window.NoteeBoxWorkspaces=Object.freeze({mount});
})();
