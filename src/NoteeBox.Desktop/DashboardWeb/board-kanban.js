/* A board's Kanban, table and timeline are projections of the same tasks. */
(() => {
  "use strict";
  const palette = ["slate","blue","teal","green","amber","rose","lavender"];
  const priorities = ["none","low","medium","high","urgent"];
  const limits = {columns:24,cards:400,col:60,title:120,body:4000,person:80,tag:40,tags:20,check:160,checks:30,deps:30};
  const dayMs = 864e5;
  const text = {
    en: {board:"Tasks", boardView:"Kanban", table:"Table", timeline:"Timeline", add:"New task", column:"New column", query:"Find tasks…", priority:"Priority",
      any:"All priorities", order:"Sort by", manual:"Board order", due:"Due date", title:"Title", labels:"Tags", group:"Group by", noGroup:"No grouping",
      swimlane:"Swimlane", assignee:"Assignee", noLane:"No swimlane", unassigned:"Unassigned", archive:"Archive", active:"Active", total:"Tasks", filtered:"Showing",
      init:"No tasks yet", empty:"No tasks here", noResults:"No tasks match the filters.", status:"Status", name:"Name", limit:"WIP limit (0 = none)", complete:"Done status",
      color:"Column color", over:"Over WIP limit", save:"Save", cancel:"Cancel", earlier:"Move earlier", later:"Move later", up:"Move card up", down:"Move card down",
      remove:"Delete empty column",removeTask:"Delete task",confirmTaskDelete:"Delete this task and remove references to it?",budget:"There is too much text on this task board.", desc:"Description", author:"Author", created:"Created", start:"Start date", point:"Story points", checks:"Checklist", check:"Checklist item",
      newCheck:"Add item", removeCheck:"Remove item", tagHelp:"Separate tags with commas or line breaks.", editCol:"Edit column", editTask:"Edit task",
      copy:"Duplicate", restore:"Restore", archiveTask:"Archive task", archiveDone:"Archive completed tasks", archived:"Archived", blockedDates:"Due date cannot precede the start date.",
      dependencies:"Blocked by", clearDeps:"Dependencies are not dates and do not reschedule tasks.", cycle:"This would create a circular dependency.",
      tooManyDeps:"Select no more than 30 dependencies.", draftGone:"This task or column no longer exists.", noDate:"No dates", axis:"Timeline date range",
      compact:"Compact cards", detailed:"Detailed cards", reject:"Could not save this change.", promptDelete:"Delete this empty column?", count:"Task count",
      pointsShort:"SP", confirmArchive:"Archive all active tasks from done columns?", childLabel:"Completed checklist items", toggle:"Views"},
    ru: {board:"Задачи", boardView:"Канбан", table:"Таблица", timeline:"Таймлайн", add:"Новая задача", column:"Новая колонка", query:"Найти задачу…", priority:"Приоритет",
      any:"Все приоритеты", order:"Сортировка", manual:"Порядок на доске", due:"Срок", title:"Название", labels:"Теги", group:"Группировка", noGroup:"Без группировки",
      swimlane:"Дорожка", assignee:"Исполнитель", noLane:"Без дорожки", unassigned:"Не назначен", archive:"Архив", active:"Активные", total:"Задачи", filtered:"Показано",
      init:"Задач пока нет", empty:"Задач нет", noResults:"По фильтрам ничего не найдено.", status:"Статус", name:"Название", limit:"Лимит WIP (0 — без лимита)", complete:"Статус завершения",
      color:"Цвет колонки", over:"Превышен лимит WIP", save:"Сохранить", cancel:"Отмена", earlier:"Переместить левее", later:"Переместить правее", up:"Поднять карточку", down:"Опустить карточку",
      remove:"Удалить пустую колонку",removeTask:"Удалить задачу",confirmTaskDelete:"Удалить задачу и ссылки на неё?",budget:"На доске задач слишком много текста.", desc:"Описание", author:"Автор", created:"Создано", start:"Дата начала", point:"Story Points", checks:"Чек-лист", check:"Пункт чек-листа",
      newCheck:"Добавить пункт", removeCheck:"Удалить пункт", tagHelp:"Разделяй теги запятыми или переносами строк.", editCol:"Настроить колонку", editTask:"Редактировать задачу",
      copy:"Дублировать", restore:"Восстановить", archiveTask:"Архивировать задачу", archiveDone:"Архивировать завершённые", archived:"В архиве", blockedDates:"Срок не может быть раньше даты начала.",
      dependencies:"Зависит от", clearDeps:"Зависимости не меняют сроки задач автоматически.", cycle:"Такая связь образует цикл.",
      tooManyDeps:"Выбери не более 30 зависимостей.", draftGone:"Этой задачи или колонки больше нет.", noDate:"Без дат", axis:"Диапазон дат",
      compact:"Компактные карточки", detailed:"Подробные карточки", reject:"Не удалось сохранить изменение.", promptDelete:"Удалить пустую колонку?", count:"Задач в колонке",
      pointsShort:"SP", confirmArchive:"Архивировать все активные задачи в завершённых колонках?", childLabel:"Выполненные пункты чек-листа", toggle:"Представления"}
  };
  const display = {
    ru:{names:["К выполнению","В работе","Готово"],colors:["Серый","Синий","Бирюзовый","Зелёный","Янтарный","Розовый","Лиловый"],priorities:["Без приоритета","Низкий","Средний","Высокий","Срочный"]},
    en:{names:["To do","In progress","Done"],colors:["Slate","Blue","Teal","Green","Amber","Rose","Lavender"],priorities:["No priority","Low","Medium","High","Urgent"]}
  };
  const icons = {
    add:"M12 5v14M5 12h14", options:"M5 12h.01M12 12h.01M19 12h.01", search:"M16 16l4 4m-2.5-9a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z",
    board:"M4 5h16v14H4zM10 5v14m4-14v14", table:"M4 5h16v14H4zm0 5h16M4 15h16M10 5v14", timeline:"M5 6h9M9 12h10M6 18h6",
    close:"m6 6 12 12M18 6 6 18", left:"M18 12H6m5-5-5 5 5 5", right:"M6 12h12m-5-5 5 5-5 5", trash:"M4 7h16M9 7V5h6v2m3 0-1 13H7L6 7"
  };
  function id() {return crypto.randomUUID();}
  function make(tag, label, cls) {
    const node = document.createElement(tag);
    if (label != null) node.textContent = label;
    if (cls) node.className = cls;
    return node;
  }
  function glyph(name) {
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    const path=document.createElementNS(svg.namespaceURI,"path");
    svg.setAttribute("viewBox","0 0 24 24"); svg.setAttribute("aria-hidden","true"); path.setAttribute("d",icons[name]);
    svg.append(path); return svg;
  }
  function button(label, fn, {icon, cls="", iconOnly=false, key}={}) {
    const b=make("button",null,"kb-button "+cls); b.type="button";
    if(icon)b.append(glyph(icon));
    if(iconOnly){b.setAttribute("aria-label",label);b.title=label;}else b.append(make("span",label));
    if(key)b.dataset.kfocus=key;
    b.addEventListener("click",fn); return b;
  }
  function select(opts,val,label) {
    const s=make("select"); s.setAttribute("aria-label",label);
    for(const [key,name] of opts){const o=make("option",name);o.value=key;s.append(o);} s.value=val;return s;
  }
  function initialModel(lang) {
    const names=display[lang==="ru"?"ru":"en"].names;
    return {columns:names.map((name,i)=>({id:["todo","doing","done"][i],name,color:["slate","blue","green"][i],wip:0,done:i===2})),cards:[]};
  }
  function mount(host,{getData,commit,lang,embedded=false}) {
    const language = String(lang || document.documentElement.lang || "en").startsWith("ru") ? "ru" : "en", t=text[language], d=display[language];
    const formatDate=new Intl.DateTimeFormat(language,{dateStyle:"medium",timeZone:"UTC"});
    const dateText=date=>date ? formatDate.format(new Date(date+"T00:00:00Z")) : "—";
    const defaults=initialModel(language);
    let raw=getData(), archive=false, order="manual", by="all", priority="", query="", detailed=false, dragging=null, destroyed=false;
    const model=()=>getData() || defaults;
    const shell=make("section",null,"kb-shell"), toolbar=make("header",null,"kb-toolbar"), filters=make("div",null,"kb-filters");
    const title=make("h2",t.board), count=make("span",null,"kb-total"), titleGroup=make("div",null,"kb-title");
    titleGroup.append(title,count); toolbar.append(titleGroup);
    const actions=make("div",null,"kb-actions");
    const newCol=button(t.column,()=>editColumn(),{icon:"add",key:"new-column"}), newTask=button(t.add,()=>editTask(),{icon:"add",cls:"kb-primary",key:"new-task"});
    actions.append(newCol,newTask); toolbar.append(actions);
    const find=make("label",null,"kb-search"); find.append(glyph("search"));
    const search=make("input");search.type="search";search.placeholder=t.query; search.setAttribute("aria-label",t.query);
    search.addEventListener("input",()=>{query=search.value;render();});find.append(search);
    filters.append(find);
    const orderSelect=select([["manual",t.manual],["priority",t.priority],["due",t.due],["title",t.title]],order,t.order);
    const grouping=select([["all",t.noGroup],["lane",t.swimlane],["assignee",t.assignee],["priority",t.priority]],by,t.group);
    const prioritySelect=select([["",t.any],...priorities.map((p,i)=>[p,d.priorities[i]])],priority,t.priority);
    orderSelect.addEventListener("change",()=>{order=orderSelect.value;render();});
    grouping.addEventListener("change",()=>{by=grouping.value;render();});
    prioritySelect.addEventListener("change",()=>{priority=prioritySelect.value;render();});
    const detailBtn=button(t.detailed,()=>{detailed=!detailed;render();},{key:"details"});
    const archiveBtn=button(t.archive,()=>{archive=!archive;render();},{key:"archive"});
    const archiveDone=button(t.archiveDone,()=>{
      if (!confirm(t.confirmArchive)) return;
      const next = structuredClone(model());
      const done = new Set(next.columns.filter(c=>c.done).map(c=>c.id));
      for(const task of next.cards)if(done.has(task.columnId))task.archived=true;
      save(next,"archive");
    },{key:"archive-done"});
    filters.append(orderSelect,grouping,prioritySelect,detailBtn,archiveBtn,archiveDone);
    const status=make("p",null,"kb-sr");status.setAttribute("role","status");
    const content=make("div",null,"kb-content");
    const modal=make("dialog",null,"kb-dialog"); modal.setAttribute("aria-label",t.editTask);
    shell.append(toolbar,filters,status,content,modal);
    host.classList.add("kb-host");host.append(shell);
    function rejected(message) {
      status.textContent=message;
      if(modal.open) {
        const note=modal.querySelector(".kb-form-error");
        if(note){note.hidden=false;note.textContent=message;}
      }
      return false;
    }
    function save(next,key,metadata) {
      const units=next.cards.reduce((sum,c)=>sum+c.title.length+c.description.length+c.assignee.length+c.author.length+c.lane.length
        +c.tags.reduce((n,x)=>n+x.length,0)+c.checklist.reduce((n,x)=>n+x.text.length,0),0);
      if(units>520000)return rejected(t.budget);
      // The board model decides if editing is currently possible (for instance after a conflict).
      const result = commit(next,metadata);
      if (result === false) return rejected(t.reject);
      raw=getData();
      if(modal.open) modal.close();
      render(key);
      return true;
    }
    function closeAndRender(key) { if(modal.open)modal.close();render(key); }
    function columnBy(key) { return model().columns.find(c=>c.id===key); }
    function filtered(m) {
      const term=query.trim().toLocaleLowerCase(language);
      const cards=m.cards.filter(c=>c.archived===archive && (!priority || c.priority===priority) &&
        (!term || [c.title,c.description,c.assignee,c.author,c.lane,...c.tags,columnBy(c.columnId)?.name].some(s=>s?.toLocaleLowerCase(language).includes(term))));
      if(order==="priority")cards.sort((a,b)=>priorities.indexOf(b.priority)-priorities.indexOf(a.priority));
      if(order==="due")cards.sort((a,b)=>(a.due||"9999").localeCompare(b.due||"9999"));
      if(order==="title")cards.sort((a,b)=>a.title.localeCompare(b.title,language));
      return cards;
    }
    function render(key) {
      if(destroyed||host.hidden)return;
      const m=model(), cards=filtered(m);
      const previous = host.contains(document.activeElement) && document.activeElement?.dataset.kfocus;
      count.textContent=String(m.cards.filter(c=>!c.archived).length);
      count.setAttribute("aria-label",t.total+": "+count.textContent);
      if(embedded) titleGroup.setAttribute("aria-label",count.getAttribute("aria-label"));
      archiveBtn.setAttribute("aria-pressed",String(archive)); detailBtn.setAttribute("aria-pressed",String(detailed));
      detailBtn.querySelector("span").textContent=detailed?t.compact:t.detailed;
      newCol.disabled=m.columns.length>=limits.columns;newTask.disabled=m.cards.length>=limits.cards||!m.columns.length;
      archiveDone.hidden=archive||!m.cards.some(c=>!c.archived && columnBy(c.columnId)?.done);
      status.textContent=t.filtered+": "+cards.length;
      const sl=content.scrollLeft, st=content.scrollTop;
      content.replaceChildren();
      if ((query || priority) && !cards.length) content.append(make("p",t.noResults,"kb-filter-empty"));
      drawBoard(m,cards);
      content.scrollLeft=sl;content.scrollTop=st;
      if(key||previous){const wanted=[...shell.querySelectorAll("[data-kfocus]")].find(el=>el.dataset.kfocus===(key||previous)); wanted?.focus({preventScroll:true});}
    }
    function moveTask(id,columnId,before,lane) {
      const next=structuredClone(model()), ix=next.cards.findIndex(c=>c.id===id);
      if(ix<0||!next.columns.some(c=>c.id===columnId)||id===before)return;
      const [task]=next.cards.splice(ix,1);
      const at = before ? next.cards.findIndex(c=>c.id===before) : -1;
      if(task.archived && !next.columns.find(c=>c.id===columnId)?.done)return;
      task.columnId=columnId;
      if(lane!==undefined && by==="lane")task.lane=lane;
      if(lane!==undefined && by==="assignee")task.assignee=lane;
      next.cards.splice(at<0?next.cards.length:at,0,task);
      save(next,"task-"+id);
    }
    function bands(cards) {
      if(by==="all")return [[undefined,"",cards]];
      const keyOf=c=>by==="assignee"?c.assignee:by==="lane"?c.lane:c.priority;
      const groups=new Map();
      for(const card of cards){const key=keyOf(card);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(card);}
      return groups.size ? Array.from(groups,([key,items])=>[key,key ? by==="priority"?d.priorities[priorities.indexOf(key)]:key : by==="assignee"?t.unassigned:t.noLane,items])
        .sort((a,b)=>a[1].localeCompare(b[1],language)) : [["",by==="assignee"?t.unassigned:t.noLane,[]]];
    }
    function drawBoard(m,cards) {
      if(!m.columns.length){content.append(make("p",t.init,"kb-empty"));return;}
      const grid=make("div",null,"kb-grid");
      grid.style.setProperty("--kb-columns",m.columns.length);
      const heading=make("div",null,"kb-column-headers");
      for(const col of m.columns) {
        const colEl=make("div",null,"kb-column-head"); colEl.dataset.color=col.color;
        const n=m.cards.filter(c=>c.columnId===col.id&&!c.archived).length, shown=cards.filter(c=>c.columnId===col.id).length;
        const label=make("span",col.name,"kb-column-name"); const num=make("span",String(archive?shown:n)+(col.wip&&!archive?" / "+col.wip:""),"kb-badge");
        if(col.wip&&n>col.wip&&!archive) {num.classList.add("kb-over");num.title=t.over;num.setAttribute("aria-label",num.textContent+", "+t.over);}
        colEl.append(make("span",null,"kb-dot"),label,num,
          button(t.add,()=>embedded ? quickTask(col.id) : editTask(undefined,col.id),{icon:"add",iconOnly:true,key:"add-"+col.id}),
          button(t.editCol+": "+col.name,()=>editColumn(col.id),{icon:"options",iconOnly:true,key:"col-"+col.id}));
        colEl.querySelector("[data-kfocus^=add-]").disabled=archive||m.cards.length>=limits.cards;
        heading.append(colEl);
      }
      grid.append(heading);
      for(const [lane,label,items] of bands(cards)) {
        const row=make("div",null,"kb-lane");
        if(label) {
          const caption=make("h3",label,"kb-lane-title");caption.append(make("span",String(items.length),"kb-muted"));row.append(caption);
        }
        for(const col of m.columns) {
          const list=make("div",null,"kb-column-body");list.dataset.column=col.id;
          const matches=items.filter(c=>c.columnId===col.id);
          for(const card of matches) list.append(taskCard(card));
          if(embedded && !archive && by==="all" && m.cards.length<limits.cards) {
            const add=button(t.add,()=>quickTask(col.id),{icon:"add",cls:"kb-quick-add"});
            list.append(add);
          }else if(!matches.length) list.append(make("p",t.empty,"kb-column-empty"));
          if(!archive) {
            list.addEventListener("dragover",e=>{if(!dragging)return;e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect="move";list.classList.add("kb-drop");});
            list.addEventListener("dragleave",e=>{if(!e.relatedTarget || !list.contains(e.relatedTarget))list.classList.remove("kb-drop");});
            list.addEventListener("drop",e=>{
              if(!dragging)return;e.preventDefault();list.classList.remove("kb-drop");
              const card=e.target.closest("[data-task]");
              // Priority groups are only a view, not a way to rewrite priority during a status move.
              moveTask(dragging,col.id,order==="manual" ? card?.dataset.task : undefined,lane);dragging=null;
            });
          }
          row.append(list);
        }
        grid.append(row);
      }
      content.append(grid);
    }
    function quickTask(columnId,card) {
      const list=[...content.querySelectorAll(".kb-column-body")].find(el=>el.dataset.column===columnId);
      if(!list || by!=="all" || archive) return editTask(card?.id,columnId);
      const source=card ? [...list.querySelectorAll(".kb-card")].find(el=>el.dataset.task===card.id) : list.querySelector(".kb-quick-add");
      if(!source) return;
      const title=input(card?.title??"",limits.title);
      title.placeholder=t.title;
      title.classList.add("kb-quick-title");
      title.setAttribute("aria-label",t.title);
      source.hidden=true;
      source.before(title);
      title.focus({preventScroll:true});
      title.select();
      title.scrollIntoView({block:"nearest",inline:"nearest"});
      let done=false;
      function finish(submit,focus) {
        if(done || !title.isConnected) return;
        done=true;
        const name=title.value.trim();
        if(submit && name && name!==card?.title) {
          const next=structuredClone(model()), token=card?.id??id();
          if(card) {
            const task=next.cards.find(c=>c.id===card.id);
            if(!task) return render();
            task.title=name;
          }else {
            if(next.cards.length>=limits.cards) return render();
            next.cards.push({id:token,columnId,title:name,description:"",priority:"none",assignee:"",author:"",
              createdAt:new Date().toISOString().slice(0,10),start:null,due:null,tags:[],points:null,
              archived:false,checklist:[],dependencies:[],lane:""});
          }
          if(!save(next,focus?"task-"+token:null)) done=false;
        }else {
          title.remove();
          source.hidden=false;
          if(focus)source.focus({preventScroll:true});
        }
      }
      title.addEventListener("keydown",e=>{
        if(e.isComposing || !["Escape","Enter"].includes(e.key))return;
        e.preventDefault();
        finish(e.key==="Enter",true);
      });
      title.addEventListener("blur",()=>finish(true,false));
    }
    function taskCard(c) {
      const b=make("button",null,"kb-card"); b.type="button";b.dataset.task=c.id;b.dataset.kfocus="task-"+c.id;b.dataset.priority=c.priority;
      if(embedded) b.addEventListener("keydown",event=>{
        if(event.key==="F2"){event.preventDefault();quickTask(c.columnId,c);}
      });
      b.draggable=!archive;b.addEventListener("click",()=>editTask(c.id));
      b.addEventListener("dragstart",e=>{dragging=c.id;if(e.dataTransfer){e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",c.title);}});
      b.addEventListener("dragend",()=>{dragging=null;for(const x of content.querySelectorAll(".kb-drop"))x.classList.remove("kb-drop");});
      b.append(make("strong",c.title));
      if(detailed&&c.description)b.append(make("span",c.description,"kb-card-description"));
      if(c.tags.length){const tags=make("span",null,"kb-card-tags");for(const tag of c.tags.slice(0,detailed?20:3))tags.append(make("span",tag,"kb-badge"));b.append(tags);}
      const foot=make("span",null,"kb-card-meta");
      if(c.priority!=="none")foot.append(make("span",d.priorities[priorities.indexOf(c.priority)],"kb-priority"));
      if(c.assignee)foot.append(make("span",c.assignee));
      if(c.due)foot.append(make("time",dateText(c.due)));
      if(c.points!=null)foot.append(make("span",c.points+" "+t.pointsShort));
      if(c.checklist.length) {
        const prog=make("span",c.checklist.filter(x=>x.checked).length+"/"+c.checklist.length);
        prog.title=t.childLabel;foot.append(prog);
      }
      if(foot.childNodes.length)b.append(foot);
      return b;
    }


    function field(f,label,node,hint) {
      const row=make("label",null,"kb-field");row.append(make("span",label),node);
      if(hint)row.append(make("small",hint));f.append(row);return node;
    }
    function input(value,max,type="text") {
      const e=make("input"); e.type=type;if(max)e.maxLength=max; if(type==="date"){e.min="0001-01-01";e.max="9999-12-31";} e.value=value==null?"":String(value); return e;
    }
    function dialog(name,fallback) {
      if(modal.open)modal.close();
      modal.setAttribute("aria-label",name);
      modal.replaceChildren();
      const f=make("form",null,"kb-form");
      const heading=make("div",null,"kb-dialog-heading");
      heading.append(make("h3",name),button(t.cancel,()=>closeAndRender(fallback),{icon:"close",iconOnly:true}));
      const body=make("div",null,"kb-dialog-body"), note=make("p",null,"kb-form-error");
      note.setAttribute("role","alert");note.hidden=true;
      const foot=make("div",null,"kb-dialog-foot");
      foot.append(button(t.cancel,()=>closeAndRender(fallback)));
      const submit=make("button",t.save,"kb-button kb-primary");submit.type="submit";foot.append(submit);
      f.append(heading,body,note,foot);modal.append(f);
      return {form:f,body,foot,submit,note,show:()=>{modal.showModal();}};
    }
    function editColumn(key) {
      const m=model();
      const col=m.columns.find(c=>c.id===key);if(!col&&m.columns.length>=limits.columns)return;
      const fallback=col?"col-"+col.id:"new-column";
      const {form,body,note,show}=dialog(col?t.editCol:t.column,fallback);
      const name=field(body,t.name,input(col?.name||"",limits.col));name.required=true;
      field(body,t.color,select(palette.map((c,i)=>[c,d.colors[i]]),col?.color||"blue",t.color));
      const color=body.querySelector("select");
      const wip=field(body,t.limit,input(col?.wip||0,0,"number"));wip.min="0";wip.max=String(limits.cards);wip.step="1";wip.required=true;
      const done=input("",0,"checkbox");done.checked=Boolean(col?.done);field(body,t.complete,done);
      if(col && m.cards.some(c=>c.columnId===col.id&&c.archived)) {
        done.disabled=true; // Archived cards remain in a done column until individually restored.
        done.title=t.archived;
      }
      const movement=make("div",null,"kb-edit-actions");if(col) {
        const pos=m.columns.indexOf(col);
        const reorder=delta=>{
          const next=structuredClone(model()), ix=next.columns.findIndex(c=>c.id===col.id), to=ix+delta;
          if(ix<0||to<0||to>=next.columns.length)return;
          [next.columns[ix],next.columns[to]]=[next.columns[to],next.columns[ix]];
          save(next,"col-"+col.id);
        };
        const left=button(t.earlier,()=>reorder(-1),{icon:"left"});left.disabled=pos===0;
        const right=button(t.later,()=>reorder(1),{icon:"right"});right.disabled=pos===m.columns.length-1;
        movement.append(left,right);
        if(m.columns.length>1 && !m.cards.some(c=>c.columnId===col.id)){
          movement.append(button(t.remove,()=>{
            if(!confirm(t.promptDelete))return;
            const next=structuredClone(model());if(next.cards.some(c=>c.columnId===col.id)||next.columns.length<2)return;
            next.columns=next.columns.filter(c=>c.id!==col.id);save(next,"new-column");
          },{icon:"trash",cls:"kb-danger"}));
        }
      }
      if(movement.childNodes.length)body.append(movement);
      form.addEventListener("submit",e=>{
        e.preventDefault(); const next=structuredClone(model());
        const value={id:col?.id||id(),name:name.value.trim(),color:color.value,wip:Number(wip.value),done:done.checked};
        if(!value.name){name.setCustomValidity(t.name);name.reportValidity();return;}
        if(col) {
          const index=next.columns.findIndex(c=>c.id===col.id);if(index<0){note.hidden=false;note.textContent=t.draftGone;return;}
          next.columns[index]=value;
        }else{
          if(next.columns.length>=limits.columns)return;next.columns.push(value);
        }
        save(next,"col-"+value.id);
      });
      name.addEventListener("input",()=>name.setCustomValidity(""));show();name.focus();
    }
    function editTask(key,colHint,seed) {
      const m=model(), card=m.cards.find(c=>c.id===key);
      if(!m.columns.length||(!card&&m.cards.length>=limits.cards))return false;
      const fallback=card?"task-"+card.id:"new-task";
      const {form,body,note,show}=dialog(card?t.editTask:t.add,fallback);
      const top=make("div",null,"kb-form-grid");body.append(top);
      const taskTitle=field(top,t.title,input(card?.title||seed?.title||"",limits.title)); taskTitle.required=true; taskTitle.closest("label").classList.add("kb-wide");
      const desc=make("textarea"); desc.rows=4;desc.maxLength=limits.body;desc.value=card?.description||seed?.description||"";
      field(top,t.desc,desc).closest("label").classList.add("kb-wide");
      const column=field(top,t.status,select(m.columns.map(c=>[c.id,c.name]),card?.columnId||colHint||m.columns[0].id,t.status));
      if(card?.archived)column.disabled=true;
      const prio=field(top,t.priority,select(priorities.map((p,i)=>[p,d.priorities[i]]),card?.priority||"none",t.priority));
      const assignee=field(top,t.assignee,input(card?.assignee||"",limits.person));
      const author=field(top,t.author,input(card?.author||"",limits.person));
      const start=field(top,t.start,input(card?.start||"",0,"date"));
      const due=field(top,t.due,input(card?.due||"",0,"date"));
      const lane=field(top,t.swimlane,input(card?.lane||"",limits.person));
      const points=field(top,t.point,input(card?.points,0,"number"));points.min="0";points.max="999";points.step="1";
      const tags=make("textarea");tags.rows=2;tags.maxLength=limits.tags*(limits.tag+1);tags.value=(card?.tags||[]).join(", ");
      field(top,t.labels,tags,t.tagHelp).closest("label").classList.add("kb-wide");
      if(card) {
        const meta=make("p",t.created+": "+dateText(card.createdAt),"kb-muted");body.append(meta);
      }
      const checklist=make("fieldset",null,"kb-checklist"), checkRows=make("div",null,"kb-checklist-rows");
      checklist.append(make("legend",t.checks),checkRows);body.append(checklist);
      function addCheck(value){
        if(checkRows.children.length>=limits.checks)return;
        const row=make("div",null,"kb-check-row");row.dataset.id=value?.id||id();
        const tick=input("",0,"checkbox");tick.checked=Boolean(value?.checked);tick.setAttribute("aria-label",t.childLabel);
        const item=input(value?.text||"",limits.check);item.setAttribute("aria-label",t.check);
        row.append(tick,item,button(t.removeCheck,()=>row.remove(),{icon:"trash",iconOnly:true}));
        checkRows.append(row);if(!value)item.focus();
      }
      for(const check of card?.checklist||[])addCheck(check);
      checklist.append(button(t.newCheck,()=>addCheck(),{icon:"add"}));
      const candidates=m.cards.filter(c=>c.id!==card?.id);
      let deps;
      if(candidates.length) {
        deps=select(candidates.map(c=>[c.id,c.title]),"",t.dependencies);deps.multiple=true;deps.size=Math.min(5,candidates.length);
        for(const o of deps.options)o.selected=(card?.dependencies||[]).includes(o.value);
        field(body,t.dependencies,deps,t.clearDeps);
      }
      if(card) {
        const actions=make("div",null,"kb-edit-actions");
        if(card.archived) {
          actions.append(button(t.restore,()=>{
            const next=structuredClone(model()), existing=next.cards.find(c=>c.id===card.id);
            if(!existing)return;existing.archived=false;save(next,"archive");
          }));
        } else {
          const peers=m.cards.filter(c=>c.columnId===card.columnId&&!c.archived), at=peers.indexOf(card);
          if(order==="manual"&&at>0)actions.append(button(t.up,()=>moveTask(card.id,card.columnId,peers[at-1].id)));
          if(order==="manual"&&at<peers.length-1)actions.append(button(t.down,()=>moveTask(card.id,card.columnId,peers[at+2]?.id)));
          if(columnBy(card.columnId)?.done) actions.append(button(t.archiveTask,()=>{
            const next=structuredClone(model()), existing=next.cards.find(c=>c.id===card.id);
            if(!existing||!next.columns.find(c=>c.id===existing.columnId)?.done)return;
            existing.archived=true;save(next,"archive");
          }));
        }
        if(m.cards.length<limits.cards)actions.append(button(t.copy,()=>{
          const next=structuredClone(model()), existing=next.cards.find(c=>c.id===card.id);
          if(!existing||next.cards.length>=limits.cards)return;
          const copy={...existing,id:id(),createdAt:new Date().toISOString().slice(0,10),archived:false,
            checklist:existing.checklist.map(x=>({...x,id:id()}))};
          next.cards.splice(next.cards.indexOf(existing)+1,0,copy);save(next,"task-"+copy.id);
        }));
        actions.append(button(t.removeTask,()=>{
          if(!confirm(t.confirmTaskDelete))return;
          const next=structuredClone(model());
          if(!next.cards.some(c=>c.id===card.id))return;
          next.cards=next.cards.filter(c=>c.id!==card.id).map(c=>({...c,dependencies:c.dependencies.filter(key=>key!==card.id)}));
          save(next,card.archived?"archive":"new-task");
        },{icon:"trash",cls:"kb-danger"}));
        body.append(actions);
      }
      function error(message){note.textContent=message;note.hidden=false;}
      form.addEventListener("submit",e=>{
        e.preventDefault();note.hidden=true;
        const next=structuredClone(model()), latest=card&&next.cards.find(c=>c.id===card.id);
        if((card&&!latest)||!next.columns.some(c=>c.id===column.value)){error(t.draftGone);return;}
        if(!latest&&next.cards.length>=limits.cards)return;
        const cleanTitle=taskTitle.value.trim();if(!cleanTitle){taskTitle.setCustomValidity(t.title);taskTitle.reportValidity();return;}
        if(start.value&&due.value&&start.value>due.value){error(t.blockedDates);due.focus();return;}
        const token=latest?.id||id(), dependencies=deps?[...deps.selectedOptions].map(o=>o.value).filter(k=>next.cards.some(c=>c.id===k)):[];
        if(dependencies.length>limits.deps){error(t.tooManyDeps);deps?.focus();return;}
        const map=new Map(next.cards.map(c=>[c.id,c.dependencies])), seen=new Set(), pending=[...dependencies];
        while(pending.length){
          const k=pending.pop();if(k===token){error(t.cycle);deps?.focus();return;}
          if(!seen.has(k)){seen.add(k);pending.push(...(map.get(k)||[]));}
        }
        const value={id:token,columnId:column.value,title:cleanTitle,description:desc.value,priority:prio.value,assignee:assignee.value.trim(),author:author.value.trim(),
          createdAt:latest?.createdAt||new Date().toISOString().slice(0,10),start:start.value||null,due:due.value||null,
          tags:[...new Set(tags.value.split(/[,\n]/).map(s=>s.trim().slice(0,limits.tag)).filter(Boolean))].slice(0,limits.tags),
          points:points.value===""?null:Number(points.value),archived:Boolean(latest?.archived),
          checklist:[...checkRows.children].map(r=>({id:r.dataset.id,checked:r.firstChild.checked,text:r.children[1].value.trim()})).filter(c=>c.text),
          dependencies,lane:lane.value.trim()};
        if(latest)next.cards[next.cards.indexOf(latest)]=value;else next.cards.push(value);
        save(next,"task-"+token,seed?.sourceStickyId?{sourceStickyId:seed.sourceStickyId}:undefined);
      });
      taskTitle.addEventListener("input",()=>taskTitle.setCustomValidity(""));
      show();taskTitle.focus();return true;
    }
    function createFromSticky(sticky) {
      if(!sticky || typeof sticky.id!=="string" || host.hidden || typeof sticky.text!=="string")return false;
      const lines=sticky.text.trim().split(/\r?\n/);
      const first=lines.shift().trim();
      return editTask(undefined,undefined,{sourceStickyId:sticky.id,title:first.slice(0,limits.title),
        description:[first.slice(limits.title),...lines].join("\n").trim().slice(0,limits.body)});
    }


    function refresh() {
      if(destroyed)return;
      const next=getData();
      // Keep task fields untouched during the board's save acknowledgement and other redraws.
      if(next!==raw && modal.open)modal.close();
      raw=next;render();
    }
    function reset() {
      if(destroyed)return;
      if(modal.open)modal.close();
      raw=getData();archive=false;order="manual";by="all";priority=query="";detailed=false;dragging=null;
      search.value="";orderSelect.value=order;grouping.value=by;prioritySelect.value=priority;
      content.scrollTop=0;content.scrollLeft=0;render();
    }
    render();
    function forExport() {
      const data=model(),cards=filtered(data);
      return {columns:data.columns.map(col=>({name:col.name,cards:cards.filter(c=>c.columnId===col.id).map(c=>c.title)}))};
    }
    return {refresh,reset,forExport,newTask:()=>editTask(),createFromSticky,openTask(id){return editTask(id);},destroy(){destroyed=true;shell.remove();host.classList.remove("kb-host");}};
  }
  window.NoteeBoxKanban=Object.freeze({mount,initialModel});
})();