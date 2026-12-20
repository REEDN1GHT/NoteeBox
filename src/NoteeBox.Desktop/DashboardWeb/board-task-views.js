(() => {
  "use strict";
  const copy = {
    en: { table:"Task table", timeline:"Timeline / Gantt", intro:"The same tasks, statuses and dates as Kanban.",
      title:"Task", status:"Status", desc:"Description", priority:"Priority", assignee:"Assignee", author:"Author", created:"Created",
      start:"Start", due:"Due", tags:"Tags", points:"Points", lane:"Swimlane", progress:"Progress", checklist:"Checklist", deps:"Dependencies",
      none:"None", low:"Low", medium:"Medium", high:"High", urgent:"Urgent", search:"Search tasks", allStatus:"All statuses",
      allPriority:"All priorities", archived:"Show archived", archive:"Archived", all:"All tasks", group:"Group by", noGroup:"No groups",
      fields:"Columns", earlier:"Move column left", later:"Move column right", csv:"Export CSV", untitled:"Untitled task", empty:"No tasks yet.", noMatches:"No tasks match the filters.",
      first:"Create a column in Kanban to get started.", open:"Open Kanban", add:"New task", edit:"Edit task", save:"Save", cancel:"Cancel",
      missing:"Enter a task title and choose a status.", range:"The due date must not be before the start date.", invalid:"Check the values and the field limits.",
      failed:"Could not save this change.", archiveOnly:"Only completed tasks can be archived.", stale:"This task changed. Close the editor and reopen it.", cycle:"Dependencies cannot form a cycle.",
      day:"Day", week:"Week", month:"Month", quarter:"Quarter", year:"Year", scale:"Scale", today:"Today", previous:"Previous period", next:"Next period",
      calendar:"Jump to date", schedule:"Unscheduled", outside:"No scheduled tasks in this period.", notScheduled:"Add a start or due date to show this task.",
      scheduled:"Timeline tasks", moveHint:"Drag to move dates; click to edit.", percent:"% done", addCheck:"Add checklist item",
      removeCheck:"Remove checklist item", done:"Completed", saved:"Changes saved.", choose:"Select dependencies", tagsHint:"Separate tags with commas" },
    ru: { table:"Таблица задач", timeline:"Таймлайн / Гант", intro:"Те же задачи, статусы и сроки, что в Канбане.",
      title:"Задача", status:"Статус", desc:"Описание", priority:"Приоритет", assignee:"Исполнитель", author:"Автор", created:"Создана",
      start:"Начало", due:"Срок", tags:"Теги", points:"Баллы", lane:"Дорожка", progress:"Прогресс", checklist:"Чек-лист", deps:"Зависимости",
      none:"Нет", low:"Низкий", medium:"Средний", high:"Высокий", urgent:"Срочный", search:"Поиск по задачам", allStatus:"Все статусы",
      allPriority:"Все приоритеты", archived:"Показывать архивные", archive:"В архиве", all:"Все задачи", group:"Группировать по", noGroup:"Без группировки",
      fields:"Столбцы", earlier:"Сдвинуть столбец влево", later:"Сдвинуть столбец вправо", csv:"Экспорт CSV", untitled:"Задача без названия", empty:"Задач пока нет.", noMatches:"Нет задач по выбранным фильтрам.",
      first:"Для начала создай колонку в Канбане.", open:"Открыть Канбан", add:"Новая задача", edit:"Редактировать задачу", save:"Сохранить", cancel:"Отмена",
      missing:"Укажи название задачи и статус.", range:"Срок не может быть раньше даты начала.", invalid:"Проверь значения и ограничения полей.",
      failed:"Не удалось сохранить изменение.", archiveOnly:"Архивировать можно только завершённую задачу.", stale:"Задача изменилась. Закрой редактор и открой снова.", cycle:"Зависимости не могут образовывать цикл.",
      day:"День", week:"Неделя", month:"Месяц", quarter:"Квартал", year:"Год", scale:"Масштаб", today:"Сегодня", previous:"Предыдущий период", next:"Следующий период",
      calendar:"Перейти к дате", schedule:"Без сроков", outside:"Нет запланированных задач в этом периоде.", notScheduled:"Укажи начало или срок, чтобы показать задачу.",
      scheduled:"Задачи на таймлайне", moveHint:"Перетащи, чтобы сдвинуть даты, или нажми для редактирования.", percent:"% выполнено", addCheck:"Добавить пункт",
      removeCheck:"Удалить пункт", done:"Выполнено", saved:"Изменения сохранены.", choose:"Выбрать зависимости", tagsHint:"Через запятую" }
  };
  const priorities=["none","low","medium","high","urgent"];
  const colors=new Set(["slate","blue","teal","green","amber","rose","lavender"]);
  const datePattern=/^\d{4}-\d{2}-\d{2}$/;
  const dayMs=86_400_000;
  function toDay(date) {
    if(typeof date!=="string"||!datePattern.test(date))return null;
    const time=Date.parse(date+"T00:00:00Z");
    return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===date?Math.round(time/dayMs):null;
  }
  const today=()=>Math.floor(Date.now()/dayMs);
  const iso=day=>new Date(day*dayMs).toISOString().slice(0,10);
  const monthDay=(y,m)=>{const d=new Date(0);d.setUTCFullYear(y,m,1);d.setUTCHours(0,0,0,0);return Math.round(d.getTime()/dayMs);};
  function period(day,scale) {
    const d=new Date(day*dayMs),m=d.getUTCMonth(),y=d.getUTCFullYear();
    if(scale==="day")return Array.from({length:22},(_,i)=>day-7+i);
    if(scale==="week"){const monday=day-(d.getUTCDay()+6)%7;return Array.from({length:13},(_,i)=>monday-7+i*7);}
    if(scale==="month")return Array.from({length:13},(_,i)=>monthDay(y,m-2+i));
    if(scale==="quarter")return Array.from({length:9},(_,i)=>monthDay(y,Math.floor(m/3)*3-3+i*3));
    return Array.from({length:6},(_,i)=>monthDay(y-1+i,0));
  }
  function periodStep(day,scale,direction) {
    if(scale==="day")return day+21*direction;
    if(scale==="week")return day+84*direction;
    const date=new Date(day*dayMs),months={month:12,quarter:24,year:60};
    return monthDay(date.getUTCFullYear(),date.getUTCMonth()+months[scale]*direction);
  }
  const el=(tag,cls,label)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(label!=null)node.textContent=label;return node;};
  const action=(label,fn,cls="tv-button")=>{const node=el("button",cls,label);node.type="button";node.addEventListener("click",fn);return node;};
  const local=(text,lang)=>String(text||"").toLocaleLowerCase(lang);
  const progress=card=>card.checklist?.length?Math.round(100*card.checklist.filter(item=>item.checked).length/card.checklist.length):0;
  const clone=data=>structuredClone(data);
  const dateLabel=(day,format)=>format.format(day*dayMs);
  const taskDates=card=>{const a=toDay(card.start),b=toDay(card.due);return a==null&&b==null?null:[Math.min(a??b,b??a),Math.max(a??b,b??a)];};
  const fieldKey=(card,key,cols)=>key==="columnId"?cols.get(card.columnId)?.name||"":key==="priority"?priorities.indexOf(card.priority):key==="progress"?progress(card):key==="tags"?(card.tags||[]).join(", "):card[key]??"";
  function withStatus(card,columnId) { return {...card,columnId}; }
  function checkCycle(tasks,id,dependencies) {
    const byId=new Map(tasks.map(c=>[c.id,c.dependencies??[]])),seen=new Set(),pending=[...dependencies];
    while(pending.length){const next=pending.pop();if(next===id)return true;if(!seen.has(next)){seen.add(next);pending.push(...(byId.get(next)||[]));}}
    return false;
  }
  function safeCsv(value) {
    let str=String(value??"");
    if(/^\s*[=+\-@\t\r]/.test(str))str="'"+str;
    return '"'+str.replaceAll('"','""')+'"';
  }

  function mount(host,{getData,commit,lang="en",mode="table",openKanban}) {
    const l=copy[lang==="ru"?"ru":"en"],lc=lang==="ru"?"ru":"en";
    const formatDay=new Intl.DateTimeFormat(lc,{day:"numeric",month:"short",timeZone:"UTC"});
    const formatMonth=new Intl.DateTimeFormat(lc,{month:"short",year:"2-digit",timeZone:"UTC"});
    const formatYear=new Intl.DateTimeFormat(lc,{year:"numeric",timeZone:"UTC"});
    const collator=new Intl.Collator(lc,{numeric:true,sensitivity:"base"});
    const root=el("section","tv-view"),header=el("div","tv-header"),title=el("div","tv-view-title");
    const toolbar=el("div","tv-toolbar"),body=el("div","tv-content"),statusText=el("p","tv-message");
    const filters={ search:el("input","tv-control"), status:el("select","tv-control"), priority:el("select","tv-control"), archived:el("input"), group:el("select","tv-control") };
    const fields=[
      ["title",l.title],["columnId",l.status],["priority",l.priority],["assignee",l.assignee],["start",l.start],["due",l.due],
      ["points",l.points],["progress",l.progress],["tags",l.tags],["lane",l.lane],["author",l.author],["createdAt",l.created],["description",l.desc]
    ];
    let order="title",direction=1,scale="week",anchor=null,openEditor=null,contentScroller=null,focusId=null;
    const visible=new Set(fields.slice(0,8).map(([k])=>k));
    const option=(value,label)=>{const o=el("option",null,label);o.value=value;return o;};
    const selectOptions=(node,values,value)=>{node.replaceChildren(...values.map(([id,text])=>option(id,text)));node.value=value;if(node.selectedIndex<0)node.selectedIndex=0;};
    const label=(title,control,cls="tv-label")=>{const box=el("label",cls);box.append(el("span",null,title),control);return box;};
    const filterValues=()=>({q:local(filters.search.value.trim(),lc),col:filters.status.value,priority:filters.priority.value,archived:filters.archived.checked,group:filters.group.value});
    const emptyData=()=>({columns:[],cards:[]});
    const read=()=>getData()||emptyData();
    const statusNames=data=>new Map(data.columns.map(c=>[c.id,c]));
    const msg=text=>{statusText.textContent=text;};
    const viewTitle=mode==="timeline"?l.timeline:l.table;
    root.setAttribute("aria-label",viewTitle);
    statusText.setAttribute("role","status");
    title.append(el("h3",null,viewTitle),el("p",null,l.intro));
    const newTask=action(l.add,()=>editor(null),"tv-button tv-primary");
    header.append(title,newTask);
    filters.search.type="search";filters.search.placeholder=l.search;filters.search.setAttribute("aria-label",l.search);
    filters.archived.type="checkbox";
    for(const [item,name] of [[filters.status,l.status],[filters.priority,l.priority],[filters.group,l.group]])item.setAttribute("aria-label",name);
    selectOptions(filters.priority,[["",l.allPriority],...priorities.map(p=>[p,l[p]])],"");
    selectOptions(filters.group,[["",l.noGroup],["columnId",l.status],["assignee",l.assignee],["lane",l.lane]],"");
    for(const item of Object.values(filters))item.addEventListener(item===filters.search?"input":"change",()=>{msg("");render();});
    toolbar.append(filters.search,filters.status,filters.priority,filters.group,label(l.archived,filters.archived,"tv-check"));
    if(mode==="table"){
      const choose=el("details","tv-fields");
      choose.append(el("summary","tv-button",l.fields));
      const options=el("div","tv-field-options");
      function renderFields() {
        options.replaceChildren();
        fields.slice(1).forEach(([key,name],at)=>{
          const item=el("div","tv-field-choice"),cb=el("input");cb.type="checkbox";cb.checked=visible.has(key);
          cb.addEventListener("change",()=>{if(cb.checked)visible.add(key);else visible.delete(key);render();});
          item.append(label(name,cb,"tv-check"));
          for(const [symbol,hint,step]of [["↑",l.earlier,-1],["↓",l.later,1]]){
            const move=action(symbol,()=>{
              const index=at+1,dest=index+step;
              [fields[index],fields[dest]]=[fields[dest],fields[index]];renderFields();render();
              const row=options.children[dest-1];(row.children[step===-1?1:2].disabled?row.querySelector("input"):row.children[step===-1?1:2]).focus();
            });
            move.title=hint;move.setAttribute("aria-label",hint+": "+name);move.disabled=at+step<0||at+step>=fields.length-1;
            item.append(move);
          }
          options.append(item);
        });
      }
      renderFields();
      choose.append(options);
      toolbar.append(choose,action(l.csv,exportCsv));
    }
    const scaleSelect=el("select","tv-control"),dateJump=el("input","tv-control"),timeTools=el("div","tv-toolbar tv-timeline-controls");
    if(mode==="timeline"){
      selectOptions(scaleSelect,["day","week","month","quarter","year"].map(id=>[id,l[id]]),scale);
      scaleSelect.setAttribute("aria-label",l.scale);scaleSelect.addEventListener("change",()=>{scale=scaleSelect.value;render();});
      dateJump.type="date";dateJump.setAttribute("aria-label",l.calendar);dateJump.addEventListener("change",()=>{const d=toDay(dateJump.value);if(d!=null){anchor=d;render();}});
      const prev=action("‹",()=>{anchor=periodStep(anchor??today(),scale,-1);render();});
      const next=action("›",()=>{anchor=periodStep(anchor??today(),scale,1);render();});
      prev.setAttribute("aria-label",l.previous);next.setAttribute("aria-label",l.next);
      timeTools.append(scaleSelect,prev,action(l.today,()=>{anchor=today();render();}),next,dateJump);
    }
    root.append(header,toolbar);
    if(mode==="timeline")root.append(timeTools);
    root.append(statusText,body);host.replaceChildren(root);

    function listed(data) {
      const col=statusNames(data),{q,col:columnId,priority,archived}=filterValues();
      const test=c=>(archived||!c.archived)&&(!columnId||c.columnId===columnId)&&(!priority||(c.priority||"none")===priority)&&
        (!q||local([c.title,c.description,c.assignee,c.author,c.lane,col.get(c.columnId)?.name,...(c.tags||[])].join(" "),lc).includes(q));
      return data.cards.filter(test).sort((a,b)=>{
        const x=fieldKey(a,order,col),y=fieldKey(b,order,col);
        return (typeof x==="number"&&typeof y==="number"?x-y:collator.compare(String(x),String(y)))*direction||collator.compare(a.title,b.title);
      });
    }
    function grouped(cards,cols) {
      const key=filters.group.value;if(!key)return [["",cards]];
      const groups=new Map();
      for(const c of cards){
        const id=c[key]||"",name=key==="columnId"?cols.get(id)?.name||l.none:id||l.none;
        if(!groups.has(id))groups.set(id,[name,[]]);groups.get(id)[1].push(c);
      }
      return [...groups.values()].sort(([a],[b])=>collator.compare(a,b));
    }
    function canMove(card,columnId,data) {
      return !!data.columns.find(c=>c.id===columnId) && !!card;
    }
    function findTitle(id, data) { return data.cards.find(c=>c.id===id)?.title || id; }
    async function apply(data,error=msg) {
      try {const success=await commit(data);if(success===false){error(l.failed);return false;}msg(l.saved);refresh();return true;}
      catch {error(l.failed);return false;}
    }
    async function changeStatus(card,columnId) {
      const data=clone(read()),pos=data.cards.findIndex(c=>c.id===card.id);
      if(pos<0||!canMove(data.cards[pos],columnId,data)){msg(l.failed);render();return;}
      if(data.cards[pos].columnId===columnId)return;
      if(data.cards[pos].archived&&!data.columns.find(c=>c.id===columnId)?.done){msg(l.archiveOnly);render();return;}
      data.cards[pos]=withStatus(data.cards[pos],columnId);
      if(!await apply(data))render();
    }
    function table(data,cards,cols) {
      const table=el("table","tv-table"),h=el("thead"),head=el("tr");
      const colsShown=fields.filter(([k])=>visible.has(k));
      for(const [key,labelText]of colsShown){
        const th=el("th");th.scope="col";th.setAttribute("aria-sort",key===order?(direction===1?"ascending":"descending"):"none");
        th.append(action(labelText+(key===order?(direction===1?" ↑":" ↓"):""),()=>{
          if(order===key)direction=-direction;else{order=key;direction=1;}render();
          body.querySelector("th[data-sort="+key+"] button")?.focus({preventScroll:true});
        },"tv-sort"));
        th.dataset.sort=key;head.append(th);
      }
      h.append(head);table.append(h);
      for(const [name,rows]of grouped(cards,cols)){
        const b=el("tbody");
        if(name){const tr=el("tr","tv-group"),th=el("th",null,name+" · "+rows.length);th.scope="rowgroup";th.colSpan=colsShown.length;tr.append(th);b.append(tr);}
        for(const row of rows){
          const tr=el("tr");tr.dataset.task=row.id;
          for(const [key]of colsShown){
            const td=el(key==="title"?"th":"td");if(key==="title")td.scope="row";
            const v=fieldKey(row,key,cols);
            if(key==="title")td.append(action(row.title||l.untitled,()=>editor(row.id),"tv-task-name"));
            else if(key==="columnId"){
              const sel=el("select","tv-control tv-status-select");
              sel.setAttribute("aria-label",l.status+": "+row.title);selectOptions(sel,data.columns.filter(c=>!row.archived||c.done||c.id===row.columnId).map(c=>[c.id,c.name]),row.columnId);
              sel.addEventListener("change",()=>{focusId=row.id;void changeStatus(row,sel.value);});td.append(sel);
            }else if(key==="priority"){td.append(el("span","tv-pill tv-priority-"+(priorities.includes(row.priority)?row.priority:"none"),l[row.priority]||l.none));}
            else if(key==="progress"){
              const p=el("progress");p.max=100;p.value=v;p.setAttribute("aria-label",l.progress+": "+row.title);td.append(p,el("span","tv-percent",v+"%"));
            }else td.append(el("span",key==="description"?"tv-description":"",String(v|| (v===0?"0":"—"))));
            tr.append(td);
          }
          b.append(tr);
        }
        table.append(b);
      }
      return table;
    }
    function exportCsv() {
      const data=read(),cols=statusNames(data),tasks=listed(data);
      const csv=fields.map(([,field])=>safeCsv(field)).join(",")+"\r\n"+tasks.map(c=>fields.map(([key])=>
        safeCsv(key==="priority"?(l[c.priority]||l.none):key==="progress"?progress(c)+"%":fieldKey(c,key,cols))).join(",")).join("\r\n");
      const link=el("a"),url=URL.createObjectURL(new Blob(["\ufeff",csv],{type:"text/csv;charset=utf-8"}));
      link.href=url;link.download="noteebox-tasks.csv";link.hidden=true;root.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
    }
    function refresh() {
      const data=read(),sel=filters.status.value;
      selectOptions(filters.status,[["",l.allStatus],...data.columns.map(c=>[c.id,c.name])],sel);
      newTask.disabled=!data.columns.length||data.cards.length>=400;
      render();
    }
    function render() {
      const data=read(),cols=statusNames(data),cards=listed(data),oldX=contentScroller?.scrollLeft??0,oldY=contentScroller?.scrollTop??0;
      body.replaceChildren();contentScroller=null;
      if(!data.cards.length||!cards.length){
        const e=el("div","tv-empty");
        e.append(el("p",null,!data.cards.length?l.empty:l.noMatches));
        if(!data.columns.length)e.append(el("p","tv-muted",l.first));
        if(!data.cards.length&&openKanban)e.append(action(l.open,openKanban));
        body.append(e);return;
      }
      if(mode==="timeline")timeline(data,cards,cols);
      else {
        contentScroller=el("div","tv-scroll");contentScroller.tabIndex=0;
        contentScroller.setAttribute("aria-label",l.table);contentScroller.append(table(data,cards,cols));body.append(contentScroller);
      }
      if(contentScroller){contentScroller.scrollLeft=oldX;contentScroller.scrollTop=oldY;}
      if(focusId){body.querySelector("tr[data-task="+CSS.escape(focusId)+"] select")?.focus({preventScroll:true});focusId=null;}
    }

    function timeline(data,cards,cols) {
      if(anchor===null)anchor=cards.map(taskDates).filter(Boolean).map(d=>d[0]).reduce((min,d)=>Math.min(min,d),Infinity);
      if(!Number.isFinite(anchor))anchor=today();
      const bounds=period(anchor,scale),first=bounds[0],last=bounds.at(-1),days=last-first;
      dateJump.value=iso(anchor);
      const left=d=>(d-first)/days*100,clamp=x=>Math.max(0,Math.min(100,x));
      const rows=el("div","tv-gantt-rows"),positions=new Map(),routeRequests=[];
      let rowNumber=0,shown=0;
      const unscheduled=cards.filter(c=>!taskDates(c));
      const svg=(tag,attrs={})=>{const s=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v]of Object.entries(attrs))s.setAttribute(k,v);return s;};
      for(const [name,batch]of grouped(cards,cols)){
        const dated=batch.filter(c=>{const date=taskDates(c);return date&&date[0]<last&&date[1]>=first;});if(!dated.length)continue;
        if(name){const row=el("div","tv-gantt-row tv-gantt-group");row.append(el("strong","tv-gantt-label",name+" · "+dated.length),el("div","tv-track"));rows.append(row);rowNumber++;}
        for(const c of dated){
          const dates=taskDates(c);const row=el("div","tv-gantt-row");row.dataset.task=c.id;
          const nameBox=el("div","tv-gantt-label"),track=el("div","tv-track");
          const nameButton=action(c.title,()=>editor(c.id),"tv-task-name");
          nameBox.append(nameButton,el("span","tv-gantt-meta",c.assignee||cols.get(c.columnId)?.name||""));
          const start=clamp(left(dates[0])),end=clamp(left(dates[1]+1)),bar=action("",()=>editor(c.id),"tv-bar");
          bar.style.left=start+"%";bar.style.width=Math.max(end-start,.45)+"%";
          bar.dataset.color=colors.has(cols.get(c.columnId)?.color)?cols.get(c.columnId).color:"blue";
          if(c.start&&c.due&&c.start===c.due)bar.classList.add("tv-same-day");
          const pct=progress(c);bar.append(el("span","tv-bar-fill"));bar.firstElementChild.style.width=pct+"%";
          if(end-start>=6)bar.append(el("span","tv-bar-progress",pct+"%"));
          const fmt=" · "+c.title+" · "+dateLabel(dates[0],formatDay)+(dates[1]===dates[0]?"":" – "+dateLabel(dates[1],formatDay))+" · "+pct+l.percent;
          const links=(c.dependencies||[]).map(id=>findTitle(id,data)).join(", ");
          bar.title=l.moveHint+fmt+(links?"\n"+l.deps+": "+links:"");
          bar.setAttribute("aria-label",l.edit+fmt);
          connectDrag(bar,track,c,days);
          positions.set(c.id,{start,end,row:rowNumber});
          for(const d of c.dependencies||[])routeRequests.push([d,c.id]);
          track.append(bar);row.append(nameBox,track);rows.append(row);rowNumber++;shown++;
        }
      }
      if(shown){
        const chart=el("div","tv-gantt"),heading=el("div","tv-gantt-row tv-axis"),axis=el("div","tv-track");
        heading.append(el("div","tv-gantt-label",l.title),axis);
        for(let i=0;i<bounds.length-1;i++){
          const start=bounds[i],section=el("span","tv-tick",dateLabel(start,scale==="year"?formatYear:scale==="month"||scale==="quarter"?formatMonth:formatDay));
          section.style.left=left(start)+"%";section.style.width=(left(bounds[i+1])-left(start))+"%";axis.append(section);
        }
        const grid=el("div","tv-gantt-grid");
        for(const day of bounds.slice(1,-1)){const line=el("span");line.style.left=left(day)+"%";grid.append(line);}
        if(today()>=first&&today()<last){const line=el("span","tv-today-line");line.style.left=left(today())+"%";line.title=l.today;grid.append(line);}
        const routes=svg("svg",{class:"tv-gantt-arrows",viewBox:"0 0 1000 "+rowNumber*43,preserveAspectRatio:"none","aria-hidden":"true"});
        for(const [source,target]of routeRequests){
          const a=positions.get(source),b=positions.get(target);if(!a||!b)continue;
          const x=a.end*10,x2=b.start*10,y=a.row*43+22,y2=b.row*43+22,mid=Math.min(993,Math.max(x,x2)+12);
          routes.append(svg("path",{d:"M "+x+" "+y+" H "+mid+" V "+y2+" H "+x2+" m 5 -3 -5 3 5 3"}));
        }
        rows.append(grid,routes);chart.append(heading,rows);
        const outer=el("div","tv-scroll");outer.tabIndex=0;outer.setAttribute("aria-label",l.scheduled);outer.append(chart);body.append(outer);contentScroller=outer;
      }else body.append(el("p","tv-empty",l.outside));
      if(unscheduled.length){
        const section=el("details","tv-unscheduled");section.open=!shown;
        section.append(el("summary",null,l.schedule+" · "+unscheduled.length),el("p","tv-muted",l.notScheduled));
        for(const card of unscheduled)section.append(action(card.title,()=>editor(card.id),"tv-task-name"));
        body.append(section);
      }
    }
    function connectDrag(bar,track,card,days) {
      let gesture,suppress=false;
      bar.addEventListener("click",event=>{if(suppress){event.stopImmediatePropagation();event.preventDefault();suppress=false;}},true);
      bar.addEventListener("pointerdown",event=>{
        if(event.button!==0||gesture)return;
        suppress=false;gesture={id:event.pointerId,x:event.clientX,delta:0,ratio:days/track.getBoundingClientRect().width};
        bar.setPointerCapture(event.pointerId);
      });
      bar.addEventListener("pointermove",event=>{
        if(gesture?.id!==event.pointerId)return;
        const diff=event.clientX-gesture.x;if(Math.abs(diff)<4&&!gesture.delta)return;
        gesture.delta=Math.round(diff*gesture.ratio);
        bar.style.transform="translateX("+Math.round(gesture.delta*track.clientWidth/days)+"px)";
        bar.classList.toggle("tv-dragging",!!gesture.delta);
      });
      function end(event,save){
        if(gesture?.id!==event.pointerId)return;
        const move=gesture.delta;gesture=null;
        if(!save||!move){bar.style.transform="";bar.classList.remove("tv-dragging");return;}
        suppress=true;void shiftDates(card,move).finally(()=>{bar.style.transform="";bar.classList.remove("tv-dragging");});
      }
      bar.addEventListener("pointerup",e=>end(e,true));bar.addEventListener("pointercancel",e=>end(e,false));bar.addEventListener("lostpointercapture",e=>end(e,false));
    }
    async function shiftDates(card,shift) {
      const data=clone(read()),pos=data.cards.findIndex(c=>c.id===card.id);
      if(pos<0||data.cards[pos].start!==card.start||data.cards[pos].due!==card.due){msg(l.stale);return false;}
      const start=toDay(card.start),due=toDay(card.due);
      const min=toDay("0001-01-01"),max=toDay("9999-12-31");
      for(const date of [start,due])if(date!=null&&(date+shift<min||date+shift>max)){msg(l.invalid);return false;}
      data.cards[pos].start=start==null?null:iso(start+shift);data.cards[pos].due=due==null?null:iso(due+shift);
      return apply(data);
    }

    function editor(id) {
      if(openEditor?.open)return;
      const data=read(),original=id?data.cards.find(c=>c.id===id):null;
      if((id&&!original)||(!original&&(!data.columns.length||data.cards.length>=400)))return;
      const draft=original?clone(original):{
        id:crypto.randomUUID(),columnId:filters.status.value||data.columns[0].id,title:"",description:"",priority:"none",assignee:"",author:"",
        createdAt:iso(today()),start:null,due:null,tags:[],points:null,archived:false,checklist:[],dependencies:[],lane:""
      };
      const restore=document.activeElement,modal=el("dialog","tv-dialog"),form=el("form","tv-form"),notice=el("p","tv-error");
      const heading=el("h3",null,original?l.edit:l.add);heading.id="tv-heading-"+draft.id;modal.setAttribute("aria-labelledby",heading.id);
      notice.setAttribute("role","alert");openEditor=modal;
      const inputs={};
      const make=(key,caption,max,type="text",value=draft[key])=>{
        const node=el(type==="textarea"?"textarea":"input","tv-control");
        if(type!=="textarea")node.type=type;if(max!=null)node.maxLength=max;
        node.value=value??"";node.name=key;inputs[key]=node;
        return label(caption,node);
      };
      const top=el("div","tv-editor-grid"),titleField=make("title",l.title,120),description=make("description",l.desc,4000,"textarea");
      inputs.title.required=true;inputs.description.rows=4;
      inputs.columnId=el("select","tv-control");inputs.priority=el("select","tv-control");
      inputs.columnId.name="columnId";inputs.priority.name="priority";
      selectOptions(inputs.columnId,data.columns.map(c=>[c.id,c.name]),draft.columnId);
      selectOptions(inputs.priority,priorities.map(p=>[p,l[p]]),draft.priority||"none");
      top.append(label(l.status,inputs.columnId),label(l.priority,inputs.priority),
        make("assignee",l.assignee,80),make("author",l.author,80),make("start",l.start,null,"date"),make("due",l.due,null,"date"),
        make("lane",l.lane,80),make("points",l.points,null,"number"),make("tags",l.tags,819,"text",(draft.tags||[]).join(", ")));
      inputs.points.min=0;inputs.points.max=999;inputs.points.step=1;inputs.tags.placeholder=l.tagsHint;
      inputs.archived=el("input");inputs.archived.type="checkbox";inputs.archived.checked=Boolean(draft.archived);
      function archiveControl(){
        inputs.archived.disabled=!inputs.archived.checked&&!data.columns.find(c=>c.id===inputs.columnId.value)?.done;
        inputs.archived.title=inputs.archived.disabled?l.archiveOnly:"";
      }
      inputs.columnId.addEventListener("change",archiveControl);inputs.archived.addEventListener("change",archiveControl);archiveControl();
      const checklist=el("details","tv-edit-extra"),items=el("div","tv-checklist"),depBox=el("details","tv-edit-extra");
      const draftChecks=(draft.checklist||[]).map(item=>({...item}));
      checklist.append(el("summary",null,l.checklist+" · "+draftChecks.length),items);
      const addCheck=action(l.addCheck,()=>{if(draftChecks.length>=30)return;draftChecks.push({id:crypto.randomUUID(),text:"",checked:false});renderChecks();items.lastElementChild?.querySelector("input[type=text]")?.focus();});
      checklist.append(addCheck);
      function renderChecks() {
        checklist.firstElementChild.textContent=l.checklist+" · "+draftChecks.length;items.replaceChildren();addCheck.disabled=draftChecks.length>=30;
        draftChecks.forEach((item,index)=>{
          const row=el("div","tv-checkline"),cb=el("input"),text=el("input","tv-control");cb.type="checkbox";cb.checked=Boolean(item.checked);text.type="text";
          text.maxLength=160;text.value=item.text;text.setAttribute("aria-label",l.checklist+" "+(index+1));cb.setAttribute("aria-label",l.done+" "+(index+1));
          cb.addEventListener("change",()=>{item.checked=cb.checked;});text.addEventListener("input",()=>{item.text=text.value;});
          const remove=action("×",()=>{draftChecks.splice(index,1);renderChecks();addCheck.focus();});remove.setAttribute("aria-label",l.removeCheck+" "+(index+1));row.append(cb,text,remove);items.append(row);
        });
      }
      renderChecks();
      const depItems=el("div","tv-dependency-list"),depControls=[];
      depBox.append(el("summary",null,l.deps+" · "+(draft.dependencies||[]).length),depItems);
      for(const task of data.cards.filter(item=>item.id!==draft.id)){
        const control=el("input");control.type="checkbox";control.checked=(draft.dependencies||[]).includes(task.id);
        depControls.push([task.id,control]);
        control.addEventListener("change",()=>{depBox.firstElementChild.textContent=l.deps+" · "+depControls.filter(([,a])=>a.checked).length;});
        depItems.append(label(task.title,control,"tv-check"));
      }
      if(!depControls.length)depItems.append(el("p","tv-muted",l.none));
      const footer=el("div","tv-editor-actions"),submit=el("button","tv-button tv-primary",l.save);
      submit.type="submit";footer.append(action(l.cancel,()=>modal.close()),submit);
      form.append(heading,titleField,description,top,label(l.archive,inputs.archived,"tv-check"),checklist,depBox,notice,footer);modal.append(form);root.append(modal);
      modal.addEventListener("close",()=>{if(openEditor===modal)openEditor=null;modal.remove();if(restore?.isConnected)restore.focus({preventScroll:true});});
      form.addEventListener("submit",async e=>{
        e.preventDefault();if(submit.disabled)return;
        const latest=clone(read()),pos=latest.cards.findIndex(c=>c.id===draft.id);
        if(original&&(pos<0||JSON.stringify(latest.cards[pos])!==JSON.stringify(original))){notice.textContent=l.stale;return;}
        if(!original&&(pos>=0||latest.cards.length>=400)){notice.textContent=l.failed;return;}
        const next={...draft};
        for(const key of ["title","description","priority","columnId","author","assignee","lane"])next[key]=inputs[key].value.trim();
        next.start=inputs.start.value||null;next.due=inputs.due.value||null;
        next.points=inputs.points.value===""?null:Number(inputs.points.value);next.archived=inputs.archived.checked;
        next.tags=[...new Set(inputs.tags.value.split(",").map(s=>s.trim()).filter(Boolean))];
        next.checklist=draftChecks.filter(item=>item.text.trim()).map(item=>({...item,text:item.text.trim()}));
        next.dependencies=depControls.filter(([,cb])=>cb.checked).map(([id])=>id);
        if(!next.title||!canMove(next,next.columnId,latest)){notice.textContent=l.missing;return;}
        if(next.archived&&(!original?.archived||next.columnId!==original.columnId)&&!latest.columns.find(c=>c.id===next.columnId)?.done){notice.textContent=l.archiveOnly;return;}
        if((next.start&&toDay(next.start)===null)||(next.due&&toDay(next.due)===null)||(next.start&&next.due&&next.start>next.due)){notice.textContent=l.range;return;}
        if(next.tags.length>20||next.tags.some(t=>t.length>40)||next.dependencies.length>30||
           (next.points!==null&&(!Number.isInteger(next.points)||next.points<0||next.points>999))){notice.textContent=l.invalid;return;}
        if(next.dependencies.some(id=>!latest.cards.some(card=>card.id===id))){notice.textContent=l.stale;return;}
        if(checkCycle(latest.cards,next.id,next.dependencies)){notice.textContent=l.cycle;return;}
        if(pos<0)latest.cards.push(next);else latest.cards[pos]=next;
        submit.disabled=true;
        const accepted=await apply(latest,text=>{notice.textContent=text;});if(accepted)modal.close();else submit.disabled=false;
      });
      modal.showModal();inputs.title.focus({preventScroll:true});
    }
    refresh();
    function forExport() {
      const data=read(), tasks=listed(data), cols=statusNames(data);
      if(mode==="timeline") {
        const bounds=period(anchor??today(),scale);
        return {start:bounds[0],end:bounds.at(-1),rows:tasks.map(c=>({name:c.title,dates:taskDates(c)}))};
      }
      const fieldsShown=fields.filter(([k])=>visible.has(k));
      return {headers:fieldsShown.map(([,label])=>label),rows:tasks.map(card=>fieldsShown.map(([key])=>
        key==="priority" ? l[card.priority]||l.none : key==="progress" ? progress(card)+"%" : String(fieldKey(card,key,cols))))};
    }
    return {refresh,forExport};
  }
  window.NoteeBoxTaskViews=Object.freeze({mount});
})();
