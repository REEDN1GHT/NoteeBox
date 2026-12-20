
/* Local structured and visual tables. No dependencies or network. */
(() => {
  "use strict";
  const limits={tables:12,columns:16,rows:200,cells:6000,text:400000,value:1000,bytes:2500000};
  const types=["text","number","date","time","percent","currency","checkbox","select","multi","status","priority","link","attachment","progress","tags","formula"];
  const numeric=new Set(["number","percent","currency","progress","formula"]);
  const copy = {
    ru:{tables:"Таблицы",table:"Таблица",title:"Название",newTable:"Новая таблица",editTable:"Настройки таблицы",removeTable:"Удалить таблицу",confirmTable:"Удалить таблицу вместе с данными?",
      grid:"Сетка",data:"Данные",addRow:"Строка",addColumn:"Столбец",empty:"Создай таблицу или импортируй CSV / XLSX.",notFound:"Нет строк по этому фильтру.",cell:"Ячейка",
      find:"Поиск по таблице…",findColumn:"Столбец фильтра",all:"Все столбцы",sort:"Сортировка",group:"Группировка",noGroup:"Без группировки",defaults:"По порядку",
      asc:"По возрастанию",desc:"По убыванию",row:"Строка",column:"Столбец",editColumn:"Настроить столбец",editRow:"Настроить строку",
      earlier:"Раньше",later:"Позже",remove:"Удалить",newCell:"Изменить ячейку", merge:"Объединить",split:"Разделить",
      mergeHint:"Выдели прямоугольник с Shift. Для объединения переключись на сетку без скрытых столбцов.",moveHint:"Раздели это объединение перед перемещением.",
      width:"Ширина (px)",height:"Высота (px)",type:"Тип",options:"Варианты (по одному на строку)",hidden:"Скрыть столбец",pin:"Закрепить столбец",shown:"Видимый",
      color:"Цвет ячейки",colored:"Задать цвет",align:"Выравнивание",start:"Слева",center:"По центру",end:"Справа",bold:"Полужирный",border:"Граница",
      save:"Сохранить",cancel:"Отмена",stats:"Итоги",sum:"Сумма",average:"Среднее",min:"Минимум",max:"Максимум",count:"Количество",blank:"Пусто",
      conditions:"Подсветить значения",greater:"Больше или равно",lower:"Меньше или равно",clear:"Сбросить",threshold:"Числовой порог",
      import:"Импорт CSV / XLSX",csv:"Скачать CSV",xlsx:"Скачать XLSX",file:"Локальный файл",badFile:"Не удалось прочитать файл. Поддерживаются CSV и обычные листы XLSX.",
      invalid:"Значение не соответствует типу столбца.",formula:"Формула: =A1+B1*2, =SUM(A1:A5), =AVERAGE(), =MIN(), =MAX(), =COUNT().",
      formulaError:"Ошибка формулы",attachment:"Локальный файл: сохраняется имя, не содержимое",rowsToNotes:"Строки в стикеры",rowsToTasks:"Строки в задачи",
      tooLarge:"Превышен размер таблицы или лимит доски.",readOnly:"Доска не принимает изменения.",filterHint:"Фильтры и сортировка не меняют порядок строк на диске.",
      kinds:["Текст","Число","Дата","Время","Процент","Валюта","Флажок","Список","Множественный выбор","Статус","Приоритет","Ссылка","Вложение","Прогресс","Теги","Формула"]},
    en:{tables:"Tables",table:"Table",title:"Name",newTable:"New table",editTable:"Table settings",removeTable:"Delete table",confirmTable:"Delete this table and its data?",
      grid:"Grid",data:"Data",addRow:"Row",addColumn:"Column",empty:"Create a table or import CSV / XLSX.",notFound:"No matching rows.",cell:"Cell",
      find:"Search this table…",findColumn:"Filter column",all:"All columns",sort:"Sort by",group:"Group by",noGroup:"No grouping",defaults:"Original order",
      asc:"Ascending",desc:"Descending",row:"Row",column:"Column",editColumn:"Column settings",editRow:"Row settings",
      earlier:"Move earlier",later:"Move later",remove:"Delete",newCell:"Edit cell",merge:"Merge cells",split:"Split cells",
      mergeHint:"Shift-select a rectangle. Switch to Grid with no hidden columns to merge.",moveHint:"Split the merge before moving this row or column.",
      width:"Width (px)",height:"Height (px)",type:"Type",options:"Choices (one per line)",hidden:"Hide column",pin:"Pin column",shown:"Visible",
      color:"Cell color",colored:"Set cell color",align:"Alignment",start:"Left",center:"Centered",end:"Right",bold:"Bold",border:"Border",
      save:"Save",cancel:"Cancel",stats:"Totals",sum:"Sum",average:"Average",min:"Minimum",max:"Maximum",count:"Count",blank:"Blank",
      conditions:"Highlight values",greater:"Greater than or equal to",lower:"Less than or equal to",clear:"Reset",threshold:"Threshold",
      import:"Import CSV / XLSX",csv:"Download CSV",xlsx:"Download XLSX",file:"Local file",badFile:"Could not read the file. CSV and standard XLSX worksheets are supported.",
      invalid:"The value does not fit the column type.",formula:"Formula: =A1+B1*2, =SUM(A1:A5), =AVERAGE(), =MIN(), =MAX(), =COUNT().",
      formulaError:"Formula error",attachment:"Local file: stores its name, not its contents",rowsToNotes:"Rows to sticky notes",rowsToTasks:"Rows to tasks",
      tooLarge:"The table or board limit was reached.",readOnly:"This board cannot accept changes.",filterHint:"Sorting and filters do not change the stored row order.",
      kinds:["Text","Number","Date","Time","Percent","Currency","Checkbox","Dropdown","Multi-select","Status","Priority","Link","Attachment","Progress","Tags","Formula"]}
  };
  const id=()=>crypto.randomUUID();
  const cell=(value="")=>({value,color:null,align:"start",border:true,bold:false});
  const column=(name)=>({id:id(),name,type:"text",width:144,hidden:false,pinned:false,options:[]});
  const freshRow=(cols)=>({id:id(),height:38,cells:cols.map(()=>cell())});
  const text=(tag,value,cls)=>{const el=document.createElement(tag);if(value!=null)el.textContent=value;if(cls)el.className=cls;return el;};
  const button=(label,action,cls)=>{const b=text("button",label,"nt-btn "+(cls||""));b.type="button";b.addEventListener("click",action);return b;};
  const select=(pairs,value,label)=>{const s=text("select");s.setAttribute("aria-label",label);for(const [v,n]of pairs)s.append(new Option(n,v));s.value=value;return s;};
  const input=(value,type="text",max=limits.value)=>{const e=text("input");e.type=type;if(type==="text")e.maxLength=max;e.value=value??"";return e;};
  const label=(title,e,hint)=>{const wrapper=text("label",null,"nt-field");wrapper.append(text("span",title),e);if(hint)wrapper.append(text("small",hint));return wrapper;};
  const point=key=>{const m=/^([A-Z]+)(\d+)$/i.exec(key);if(!m)return null;return [Number(m[2])-1,[...m[1].toUpperCase()].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1];};
  const letter=i=>String.fromCharCode(65+i);
  function number(s){const v=String(s).trim();return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(v)&&Number.isFinite(+v)?+v:null;}
  function normalize(value,type,options) {
    value=String(value??"").slice(0,limits.value);
    const v=value.trim();if(!v)return "";
    if(["number","currency","percent","progress"].includes(type)){
      const n=number(v);return n===null||(["percent","progress"].includes(type)&&(n<0||n>100))?null:String(n);
    }
    if(type==="time")return /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(v)?v:null;
    if(type==="date"){
      if(!/^\d{4}-\d\d-\d\d$/.test(v)||v.startsWith("0000"))return null;
      const d=new Date(v+"T00:00:00Z");
      return Number.isNaN(+d)||d.toISOString().slice(0,10)!==v?null:v;
    }
    if(type==="checkbox")return /^(true|1|yes|да)$/i.test(v)?"true":/^(false|0|no|нет)$/i.test(v)?"false":null;
    if(type==="link")return /^https?:\/\/[^\s]+$/i.test(v)?v:null;
    if(["select","status","priority"].includes(type))return options.length&&!options.includes(v)?null:v;
    if(type==="multi"||type==="tags"){
      const tags=[...new Set(v.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean))];
      return type==="multi"&&options.length&&tags.some(t=>!options.includes(t))?null:tags.join(", ");
    }
    if(type==="formula")return /^=/.test(v)?v:null;
    return value;
  }
  function calculate(table){
    const memo=new Map(), stack=new Set();
    function value(r,c) {
      const row=table.rows[r], col=table.columns[c];
      if(!row||!col)throw Error("cell");
      const key=r+":"+c;
      if(stack.has(key)||stack.size>64)throw Error("cycle");
      if(memo.has(key))return memo.get(key);
      const raw=row.cells[c].value;
      if(col.type!=="formula"||!raw.startsWith("="))return raw;
      stack.add(key);
      try {
        const input=raw.slice(1).trim();
        if(input.length>300)throw Error("length");
        const tokens=input.match(/[A-Za-z]+\d*|\d+(?:\.\d+)?|[()+*/:,\-]|\S/g)||[];
        let p=0,steps=0;
        const cleanTokens=tokens.map(x=>x.toUpperCase());
        const peek=()=>cleanTokens[p], take=()=>cleanTokens[p++];
        const parseNum=(v)=>{if(v==="")return 0;const n=number(v);if(n===null)throw Error("number");return n;};
        const readRef=(a)=>{const ref=point(a);if(!ref)throw Error("ref");return value(...ref);};
        const expr=()=>{let n=mul();while(peek()==="+"||peek()==="-"){const t=take(),x=mul();n=t==="+"?n+x:n-x;}return n;};
        const mul=()=>{let n=unit();while(peek()==="*"||peek()==="/"){const t=take(),x=unit();n=t==="*"?n*x:n/x;}return n;};
        function unit(){
          if(++steps>240)throw Error("length");
          const a=take();if(a==="-")return -unit();if(a==="+")return unit();
          if(a==="("){const n=expr();if(take()!==")")throw Error("syntax");return n;}
          if(["SUM","AVERAGE","MIN","MAX","COUNT"].includes(a)&&take()==="("){
            const args=[];
            if(peek()!==")")do{
              if(point(peek())&&cleanTokens[p+1]===":"){
                const [r1,c1]=point(take());take();const end=point(take());if(!end)throw Error("range");
                const [r2,c2]=end;
                if(Math.min(r1,r2,c1,c2)<0||Math.max(r1,r2)>=table.rows.length||Math.max(c1,c2)>=table.columns.length)throw Error("range");
                for(let r=Math.min(r1,r2);r<=Math.max(r1,r2);r++)for(let c=Math.min(c1,c2);c<=Math.max(c1,c2);c++){
                  const x=number(value(r,c));if(x!==null)args.push(x);
                }
              } else args.push(expr());
              if(peek()!==",")break;take();
            }while(true);
            if(take()!==")")throw Error("syntax");
            const sum=args.reduce((a,b)=>a+b,0);
            return a==="COUNT"?args.length:a==="SUM"?sum:!args.length?0:a==="AVERAGE"?sum/args.length:a==="MIN"?Math.min(...args):Math.max(...args);
          }
          if(point(a))return parseNum(readRef(a));
          return parseNum(a);
        }
        const result=expr();
        if(p!==tokens.length||!Number.isFinite(result))throw Error("syntax");
        const normalized=String(Number(result.toPrecision(14)));
        memo.set(key,normalized);return normalized;
      } finally {stack.delete(key);}
    }
    return (r,c)=>{try{return value(r,c);}catch{return "#ERR";}};
  }
  function readCSV(source) {
    source=source.replace(/^\uFEFF/,"");
    if(!source.trim())throw Error("empty");
    let commas=0,semis=0,tabs=0,quoted=false;
    for(const c of source){if(c==='"')quoted=!quoted;else if(!quoted){if(c==="\n")break;if(c===",")commas++;if(c===";")semis++;if(c==="\t")tabs++;}}
    const separator=tabs>commas&&tabs>semis?"\t":semis>commas?";":",";
    const rows=[];let row=[],v="",after=false;quoted=false;
    function put(){if(v.length>limits.value)throw Error("cell limit");row.push(v);v="";after=false;if(row.length>limits.columns)throw Error("columns");}
    function end(){put();rows.push(row);row=[];if(rows.length>limits.rows+1)throw Error("rows");}
    for(let i=0;i<source.length;i++){
      const c=source[i];
      if(quoted){if(c==='"'){if(source[i+1]==='"'){v+='"';i++;}else{quoted=false;after=true;}}else v+=c;}
      else if(c===separator)put();
      else if(c==="\n"||c==="\r"){if(c==="\r"&&source[i+1]==="\n")i++;end();}
      else if(c==='"'&&!v&&!after)quoted=true;
      else if(!after)v+=c;
      else if(!/\s/.test(c))throw Error("CSV");
    }
    if(quoted)throw Error("CSV");if(row.length||v||after)end();
    return rows;
  }
  function csv(rows) {
    return "\uFEFF"+rows.map(row=>row.map((raw)=>{
      let v=String(raw);
      // Spreadsheet programs may execute formula-looking CSV cells. Export as literal text.
      if(/^(?:[\t\r\n]|[\x00-\x20]*[=+@-])/.test(v)&&number(v)===null)v="'"+v;
      return '"'+v.replace(/"/g,'""')+'"';
    }).join(",")).join("\r\n");
  }


  function create(lang,items) {
    const t=copy[lang==="ru"?"ru":"en"];
    const cells=items.reduce((n,x)=>n+x.rows.length*x.columns.length,0);
    const chars=items.reduce((n,x)=>n+x.columns.reduce((v,c)=>v+c.name.length+c.options.join("").length,0)
      +x.rows.reduce((v,row)=>v+row.cells.reduce((sum,c)=>sum+c.value.length,0),0),0);
    const columns=Array.from({length:5},(_,i)=>column(letter(i)));
    if(items.length>=limits.tables || cells+30>limits.cells || chars+5>limits.text) return null;
    let n=1;
    while(items.some(item=>item.name===t.table+" "+n)) n++;
    return {id:id(),name:t.table+" "+n,columns,rows:Array.from({length:6},()=>freshRow(columns)),merges:[]};
  }

  function mount(host,{getData,commit,lang,insert,insertKinds=["sticky"],tableId}) {
    const language=String(lang||document.documentElement.lang).startsWith("ru")?"ru":"en",t=copy[language];
    const empty={items:[]};
    const model=()=>getData()||empty;
    let active="",mode="grid",query="",filter="",sort="",descending=false,group="",selected=null,anchor=null,condition;
    const rowsSelected=new Set();
    const shell=text("section",null,"nt-shell"), toolbar=text("header",null,"nt-tools"), filters=text("div",null,"nt-filters"), actions=text("div",null,"nt-actions");
    const scroll=text("div",null,"nt-scroll"), status=text("p",null,"nt-status");status.setAttribute("role","status");status.hidden=true;
    const dialog=text("dialog",null,"nt-dialog");
    shell.append(toolbar,filters,actions,status,scroll,dialog);
    host.classList.add("nt-host");host.append(shell);
    const file=input("","file");file.accept=".csv,.tsv,.xlsx,text/csv";file.hidden=true;toolbar.append(file);
    function current(source=model()){return source.items.find(x=>x.id===active);}
    function feedback(s){status.textContent=s;status.hidden=!s;}
    function commitData(next) {
      let n=0,bytes=0;
      for(const table of next.items){n+=table.rows.length*table.columns.length;
        for(const c of table.columns)bytes+=c.name.length+c.options.reduce((n,x)=>n+x.length,0);
        for(const row of table.rows)for(const e of row.cells)bytes+=e.value.length;
        if((table.merges||[]).length>1000){feedback(t.tooLarge);return false;}}
      if(next.items.length>limits.tables||n>limits.cells||bytes>limits.text){feedback(t.tooLarge);return false;}
      if(commit(next)===false){feedback(t.readOnly);return false;}
      return true;
    }
    function mutate(fn,focus) {
      const next={items:model().items.map(item=>item.id===active ? structuredClone(item) : item)};
      const table=current(next);
      if(table)table.merges??=[];
      if(fn(table,next)===false || !commitData(next))return false;
      if(dialog.open)dialog.close();
      render(focus);return true;
    }
    function dialogForm(title,build) {
      if(dialog.open)dialog.close();
      dialog.setAttribute("aria-label",title);dialog.replaceChildren();
      const f=text("form"), header=text("header",null,"nt-dialog-head"), body=text("div",null,"nt-dialog-body"), footer=text("footer",null,"nt-dialog-foot");
      const heading=text("h3",title), error=text("p",null,"nt-error");error.setAttribute("role","alert");error.hidden=true;
      const report=msg=>{error.hidden=!msg;error.textContent=msg;};
      header.append(heading);footer.append(button(t.cancel,()=>dialog.close()),text("button",t.save,"nt-btn nt-primary"));
      footer.lastChild.type="submit";f.append(header,body,error,footer);dialog.append(f);
      const submit=build(body,report);
      f.addEventListener("submit",e=>{e.preventDefault();report("");submit();});
      dialog.showModal();
      body.querySelector("input:not([type=checkbox]),textarea,select")?.focus();
    }
    function matches(table,calc){
      const ids=table.rows.map((row,i)=>i).filter(i=>{
        if(!query.trim())return true;
        const q=query.trim().toLocaleLowerCase(language);
        const cols=filter?[table.columns.findIndex(c=>c.id===filter)]:table.columns.map((_,c)=>c);
        return cols.some(c=>c>=0&&calc(i,c).toLocaleLowerCase(language).includes(q));
      });
      const sorter=table.columns.findIndex(c=>c.id===sort);
      if(mode==="data"&&sorter>=0)ids.sort((a,b)=>{
        const av=calc(a,sorter),bv=calc(b,sorter),x=number(av),y=number(bv);
        return (x!==null&&y!==null&&numeric.has(table.columns[sorter].type)?x-y:av.localeCompare(bv,language,{numeric:true}))*(descending?-1:1);
      });
      return ids;
    }
    function render(focus) {
      if(host.hidden)return;
      const m=model();
      if(tableId) active=tableId;
      if(tableId && !current(m)) return;
      if(!current(m)){active=m.items[0]?.id||"";selected=anchor=null;rowsSelected.clear();}
      const table=current(m);
      toolbar.replaceChildren(file);
      const chooser=select(m.items.map(x=>[x.id,x.name]),active,t.tables);chooser.hidden=!m.items.length;
      chooser.addEventListener("change",()=>{active=chooser.value;resetFilters();render();});
      toolbar.append(text("h2",t.tables),chooser,button(t.newTable,()=>editTable(), "nt-primary"),button(t.import,()=>file.click()));
      toolbar.children[3].disabled=m.items.length>=limits.tables;
      if(tableId) toolbar.replaceChildren(file,toolbar.lastElementChild);
      filters.replaceChildren();actions.replaceChildren();filters.hidden=actions.hidden=!table;
      if(!table){scroll.replaceChildren(text("p",t.empty,"nt-empty"));return;}
      toolbar.append(button(t.editTable,()=>editTable(table.id)),button(t.csv,()=>exportFile(false)),button(t.xlsx,()=>exportFile(true)));
      for(const key of ["grid","data"]){
        const b=button(t[key],()=>{mode=key;query=filter=sort=group="";selected=anchor=null;rowsSelected.clear();render();});
        b.setAttribute("aria-pressed",String(mode===key));filters.append(b);
      }
      const search=input(query,"search");search.placeholder=t.find;search.setAttribute("aria-label",t.find);
      search.addEventListener("input",()=>{query=search.value;paintTable();});
      const pairs=table.columns.map(c=>[c.id,c.name]);
      const filterSelect=select([["",t.all],...pairs],filter,t.findColumn);
      filterSelect.addEventListener("change",()=>{filter=filterSelect.value;paintTable();});
      filters.append(search,filterSelect);
      if(mode==="data"){
        for(const [name,current,callback,off] of [[t.sort,sort,v=>sort=v,t.defaults],[t.group,group,v=>group=v,t.noGroup]]){
          const el=select([["",off],...pairs],current,name);el.title=name;
          el.addEventListener("change",()=>{callback(el.value);paintTable();});filters.append(el);
        }
        const orderButton=button(descending?t.desc:t.asc,()=>{descending=!descending;orderButton.textContent=descending?t.desc:t.asc;paintTable();});
        filters.append(orderButton,button(t.conditions,()=>conditional()));
      }
      const ar=button("+ "+t.addRow,()=>mutate(x=>{if(x.rows.length>=limits.rows)return false;x.rows.push(freshRow(x.columns));}));
      ar.disabled=table.rows.length>=limits.rows;
      const ac=button("+ "+t.addColumn,()=>mutate(x=>{if(x.columns.length>=limits.columns)return false;x.columns.push(column(t.column+" "+(x.columns.length+1)));for(const row of x.rows)row.cells.push(cell());}));
      ac.disabled=table.columns.length>=limits.columns;
      const config=select([["",t.editColumn],...table.columns.map((c,i)=>[String(i),c.name+(c.hidden?" · "+t.hidden.toLocaleLowerCase(language):"")])],"",t.editColumn);
      config.addEventListener("change",()=>{const v=config.value;config.value="";if(v!=="")editColumn(Number(v));});
      const configRow=button(t.editRow,()=>{if(selected)editRow(selected.r);else if(table.rows.length)editRow(0);});configRow.disabled=!table.rows.length;
      actions.append(ar,ac);
      if(tableId) actions.append(button(t.newCell,()=>{if(selected) editCell(selected.r,selected.c);else if(table.rows.length)editCell(0,0);}));
      actions.append(config,configRow);
      if(mode==="grid"){
        actions.append(button(t.merge,()=>combine()),button(t.split,()=>split()));
      }
      if(insert&&insertKinds.includes("sticky"))actions.append(button(t.rowsToNotes,()=>transfer("sticky")));
      if(insert&&insertKinds.includes("task"))actions.append(button(t.rowsToTasks,()=>transfer("task")));
      paintTable(focus);
    }
    function selectCell(r,c,extend,focus=true){
      selected={r,c};if(!extend||!anchor)anchor=selected;
      paintSelection();
      if(focus)scroll.querySelector('[data-r="'+r+'"][data-c="'+c+'"]')?.focus({preventScroll:true});
    }
    function box(){
      return selected&&anchor&&{row:Math.min(selected.r,anchor.r),col:Math.min(selected.c,anchor.c),rows:Math.abs(selected.r-anchor.r)+1,cols:Math.abs(selected.c-anchor.c)+1};
    }
    const contains=(s,r,c)=>!!s&&r>=s.row&&r<s.row+s.rows&&c>=s.col&&c<s.col+s.cols;
    function paintSelection(){
      const range=box();
      for(const item of scroll.querySelectorAll("[data-r][data-c]")){
        const r=+item.dataset.r,c=+item.dataset.c,activeCell=selected?.r===r&&selected?.c===c;
        const inRange=String(contains(range,r,c));item.dataset.selected=inRange;item.closest("td").setAttribute("aria-selected",inRange);
        item.tabIndex=activeCell||!selected&&item===scroll.querySelector("[data-r][data-c]")?0:-1;
      }
    }
    function paintTable(focus) {
      const m=current();if(!m)return;
      const oldX=scroll.scrollLeft, oldY=scroll.scrollTop, calc=calculate(m), visibleRows=matches(m,calc);
      const visibleCols=m.columns.map((col,i)=>i).filter(i=>!m.columns[i].hidden);
      const pairs=mode==="data"?[...visibleCols.filter(c=>m.columns[c].pinned),...visibleCols.filter(c=>!m.columns[c].pinned)]:visibleCols;
      const merges=mode==="grid"&&!query&&visibleCols.length===m.columns.length?(m.merges||[]):[];
      const tbl=text("table",null,"nt-table"), colgroup=text("colgroup"), thead=text("thead"), tr=text("tr"), body=text("tbody"), foot=text("tfoot");
      const rowControl=text("col");rowControl.style.width="52px";colgroup.append(rowControl);
      const first=text("th","#");first.scope="col";tr.append(first);
      const offsets=new Map();let pin=52;
      for(const c of pairs){
        const col=m.columns[c], rule=text("col");rule.style.width=col.width+"px";colgroup.append(rule);
        const th=text("th");th.scope="col";th.append(button(col.name,()=>editColumn(c)));
        if(mode==="data"&&col.pinned){offsets.set(c,pin);pin+=col.width;th.classList.add("nt-pinned");th.style.left=offsets.get(c)+"px";}
        tr.append(th);
      }
      tbl.setAttribute("role","grid");
      tbl.style.width=(52+pairs.reduce((sum,c)=>sum+m.columns[c].width,0))+"px";
      thead.append(tr);tbl.append(colgroup,thead,body,foot);scroll.replaceChildren(tbl);
      const orderRows=[];
      if(mode==="data"&&group&&m.columns.some(c=>c.id===group)){
        const key=m.columns.findIndex(c=>c.id===group),groups=new Map();
        for(const r of visibleRows){const v=calc(r,key);if(!groups.has(v))groups.set(v,[]);groups.get(v).push(r);}
        for(const [v,rows]of groups)orderRows.push({label:v||t.blank,rows});
      }else orderRows.push({label:null,rows:visibleRows});
      for(const block of orderRows) {
        if(block.label!==null){const row=text("tr",null,"nt-band"),title=text("th",block.label+" · "+block.rows.length);title.colSpan=pairs.length+1;row.append(title);body.append(row);}
        for(const r of block.rows){
          const row=text("tr");row.style.height=m.rows[r].height+"px";row.dataset.row=r;
          const th=text("th",null,"nt-row-index"), pick=input("","checkbox");pick.checked=rowsSelected.has(m.rows[r].id);
          pick.setAttribute("aria-label",t.row+" "+(r+1));
          pick.addEventListener("change",()=>{const key=m.rows[r].id;if(pick.checked)rowsSelected.add(key);else rowsSelected.delete(key);});
          th.scope="row";th.append(pick,button(String(r+1),()=>editRow(r)));row.append(th);
          for(const c of pairs){
            const merge=merges.find(s=>contains(s,r,c));
            if(merge&&(merge.row!==r||merge.col!==c))continue;
            const data=m.rows[r].cells[c], type=m.columns[c].type, result=calc(r,c), holder=text("td");
            const display=type==="checkbox"?result==="true"?"✓":result==="false"?"○":"":type==="percent"||type==="progress"?result&&result+"%":result;
            const b=text("button",display,"nt-cell");b.type="button";b.dataset.r=r;b.dataset.c=c;b.title=result==="#ERR"?t.formulaError:result;
            b.setAttribute("aria-label",letter(c)+(r+1)+": "+(display||t.blank));b.tabIndex=-1;
            holder.dataset.align=data.align;holder.classList.toggle("nt-bold",data.bold);holder.classList.toggle("nt-no-border",!data.border);
            if(data.color) holder.style.setProperty("--nt-cell-color",data.color);
            if(condition&&condition.col===m.columns[c].id&&number(result)!==null&&
              (condition.op==="greater"?number(result)>=condition.value:number(result)<=condition.value))holder.classList.add("nt-match");
            if(offsets.has(c)){holder.classList.add("nt-pinned");holder.style.left=offsets.get(c)+"px";}
            if(merge){holder.rowSpan=merge.rows;holder.colSpan=merge.cols;}
            b.addEventListener("click",e=>selectCell(r,c,e.shiftKey,false));
            b.addEventListener("dblclick",()=>tableId ? inlineCell(b,r,c) : editCell(r,c));
            b.addEventListener("keydown",e=>{
              if(e.isComposing)return;
              if(e.key==="Enter"||e.key==="F2"){
                e.preventDefault();
                if(tableId && !e.ctrlKey && !e.metaKey) inlineCell(b,r,c); else editCell(r,c);
                return;
              }
              if(tableId && !e.ctrlKey && !e.altKey && !e.metaKey && (e.key.length===1 || e.key==="Delete" || e.key==="Backspace")){
                e.preventDefault();inlineCell(b,r,c,e.key.length===1?e.key:"");return;
              }
              const step={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key];if(!step)return;
              const order=orderRows.flatMap(v=>v.rows);
              let ir=order.indexOf(r),ic=pairs.indexOf(c), target;
              while(!target){
                ir+=step[0];ic+=step[1];
                if(ir<0||ir>=order.length||ic<0||ic>=pairs.length)return;
                target=scroll.querySelector('[data-r="'+order[ir]+'"][data-c="'+pairs[ic]+'"]');
              }
              e.preventDefault();selectCell(order[ir],pairs[ic],e.shiftKey);target.scrollIntoView({block:"nearest",inline:"nearest"});
            });
            holder.append(b);row.append(holder);
          }
          body.append(row);
        }
      }
      if(!visibleRows.length){const rr=text("tr"),td=text("td",t.notFound,"nt-empty");td.colSpan=pairs.length+1;rr.append(td);body.append(rr);}
      if(mode==="data"){
        const rr=text("tr"),tt=text("th",t.stats);tt.scope="row";rr.append(tt);
        for(const c of pairs){
          const o=text("td"), values=visibleRows.map(r=>calc(r,c)), nums=values.map(number).filter(v=>v!==null);
          const parts=[[t.count,values.filter(Boolean).length]];
          if(numeric.has(m.columns[c].type)&&nums.length){
            const sum=nums.reduce((a,b)=>a+b,0);parts.push([t.sum,sum],[t.average,sum/nums.length],[t.min,Math.min(...nums)],[t.max,Math.max(...nums)]);
          }
          o.append(...parts.map(([k,v])=>text("small",k+": "+Number(v.toPrecision(10)))));rr.append(o);
        }
        foot.append(rr);
      }
      paintSelection();scroll.scrollLeft=oldX;scroll.scrollTop=oldY;
      if(focus&&selected)scroll.querySelector('[data-r="'+selected.r+'"][data-c="'+selected.c+'"]')?.focus({preventScroll:true});
    }


    function remove() {
      const table=current();
      if(!table || !confirm(t.confirmTable))return;
      mutate((x,m)=>{m.items=m.items.filter(q=>q.id!==table.id);active="";resetFilters();});
    }
    function editTable(existing) {
      const table=model().items.find(x=>x.id===existing);
      dialogForm(table?t.editTable:t.newTable,(body,report)=>{
        const name=input(table?.name||t.table+" "+(model().items.length+1),"text",80);name.required=true;
        body.append(label(t.title,name));
        if(table)body.append(button(t.removeTable,remove,"nt-danger"));
        return ()=>{
          if(!name.value.trim()){report(t.title);return;}
          if(table)mutate(x=>{x.name=name.value.trim();});
          else mutate((x,m)=>{
            if(m.items.length>=limits.tables)return false;
            const cols=[column(t.column+" A"),column(t.column+" B")], fresh={id:id(),name:name.value.trim(),columns:cols,rows:[freshRow(cols),freshRow(cols)],merges:[]};
            m.items.push(fresh);active=fresh.id;resetFilters();
          });
        };
      });
    }
    function inlineCell(b,r,c,seed) {
      const table=current(), col=table.columns[c], data=table.rows[r].cells[c];
      if(["attachment","multi"].includes(col.type)) return editCell(r,c);
      if(col.type==="checkbox") {
        mutate(x=>{x.rows[r].cells[c].value=data.value==="true"?"false":"true";},true);
        return;
      }
      const choice=["select","priority","status"].includes(col.type) && col.options.length;
      const field=choice ? select([["",t.blank],...col.options.map(v=>[v,v])],data.value,t.cell)
        : input(seed??data.value,["date","time"].includes(col.type)?col.type:"text");
      field.classList.add("nt-inline");
      field.setAttribute("aria-label",t.cell+" "+letter(c)+(r+1));
      selectCell(r,c,false,false);
      b.hidden=true;
      b.after(field);
      field.focus({preventScroll:true});
      if(seed===undefined && field.type==="text") field.select();
      let done=false;
      function finish(save,focus,tab=0) {
        if(done || !field.isConnected)return;
        const val=normalize(field.value,col.type,col.options);
        if(save && val===null) {
          feedback(t.invalid);
          if(focus){field.setAttribute("aria-invalid","true");return;}
          save=false;
        }else feedback("");
        done=true;
        const cells=[...scroll.querySelectorAll(".nt-cell")], next=cells[cells.indexOf(b)+tab]??b;
        const row=Number(next.dataset.r),column=Number(next.dataset.c);
        if(save && val!==data.value) {
          const latest=model(), item=current(latest);
          if(item.rows[r]?.id!==table.rows[r].id || item.columns[c]?.id!==col.id) return render();
          const updated=structuredClone(item);
          updated.rows[r].cells[c].value=val;
          if(!commitData({items:latest.items.map(x=>x===item?updated:x)})) {
            done=false;
            return;
          }
          paintTable();
        }else {field.remove();b.hidden=false;}
        selectCell(row,column,false,focus);
        if(tab) document.activeElement?.scrollIntoView({block:"nearest",inline:"nearest"});
      }
      field.addEventListener("keydown",event=>{
        if(event.isComposing || !["Escape","Enter","Tab"].includes(event.key)) return;
        event.preventDefault();
        finish(event.key!=="Escape",true,event.key==="Tab"?(event.shiftKey?-1:1):0);
      });
      field.addEventListener("blur",()=>finish(true,false));
      if(choice)field.addEventListener("change",()=>finish(true,true));
    }

    function editCell(r,c) {
      const table=current(), col=table?.columns[c], data=table?.rows[r]?.cells[c];if(!data||!col)return;
      selectCell(r,c,false,false);
      dialogForm(t.newCell+" "+letter(c)+(r+1),(body,report)=>{
        let value, chosenFile;
        if(col.type==="checkbox")value=select([["",t.blank],["true","✓"],["false","○"]],data.value,t.cell);
        else if(["select","priority","status","multi"].includes(col.type)&&col.options.length){
          value=select(col.type==="multi"?col.options.map(v=>[v,v]):[["",t.blank],...col.options.map(v=>[v,v])],data.value,t.cell);
          if(col.type==="multi"){
            value.multiple=true;value.size=Math.min(6,col.options.length);
            for(const opt of value.options)opt.selected=data.value.split(", ").includes(opt.value);
          }
        }else if(col.type==="text"){
          value=text("textarea");value.value=data.value;value.maxLength=limits.value;value.rows=4;
        }else value=input(data.value,col.type==="date"?"date":col.type==="time"?"time":"text");
        const shouldColor=input("","checkbox");shouldColor.checked=!!data.color;
        const tint=input(data.color||"#dbeafe","color");
        const align=select([["start",t.start],["center",t.center],["end",t.end]],data.align,t.align);
        const bold=input("","checkbox");bold.checked=data.bold;
        const border=input("","checkbox");border.checked=data.border;
        body.append(label(t.cell,value,col.type==="formula"?t.formula:col.type==="attachment"?t.attachment:undefined));
        if(col.type==="attachment"){
          chosenFile=input("","file");chosenFile.addEventListener("change",()=>{value.value=(chosenFile.files?.[0]?.name||"").slice(0,limits.value);});
          body.append(label(t.file,chosenFile));
        }
        const appearance=text("div",null,"nt-form-row");
        appearance.append(label(t.colored,shouldColor),label(t.color,tint),label(t.align,align),label(t.bold,bold),label(t.border,border));body.append(appearance);
        return ()=>{
          const external=value.multiple?[...value.selectedOptions].map(o=>o.value).join(", "):value.value;
          const val=normalize(external,col.type,col.options);
          if(val===null){report(t.invalid);return;}
          const success=mutate(x=>{
            if(!x.rows[r]||!x.columns[c])return false;
            x.rows[r].cells[c]={value:val,color:shouldColor.checked?tint.value:null,align:align.value,border:border.checked,bold:bold.checked};
          },true);
          if(!success)report(status.textContent||t.readOnly);
        };
      });
    }
    function editColumn(i) {
      const col=current()?.columns[i];if(!col)return;
      dialogForm(t.editColumn,(body,report)=>{
        const name=input(col.name,"text",80);name.required=true;
        const kind=select(types.map((v,k)=>[v,t.kinds[k]]),col.type,t.type);
        const width=input(col.width,"number");width.min="80";width.max="480";width.required=true;
        const options=text("textarea");options.rows=3;options.maxLength=1600;options.value=col.options.join("\n");
        const hide=input("","checkbox");hide.checked=col.hidden;
        const pin=input("","checkbox");pin.checked=col.pinned;
        body.append(label(t.title,name),label(t.type,kind),label(t.width,width),label(t.options,options),label(t.hidden,hide),label(t.pin,pin));
        const nav=text("div",null,"nt-dialog-nav");
        const prev=button(t.earlier,()=>moveLine("col",i,-1,report));prev.disabled=i===0;
        const next=button(t.later,()=>moveLine("col",i,1,report));next.disabled=i===current().columns.length-1;
        const del=button(t.remove,()=>removeLine("col",i),"nt-danger");del.disabled=current().columns.length<=1;
        nav.append(prev,next,del);body.append(nav);
        return ()=>{
          const newName=name.value.trim();
          if(!newName){report(t.title);return;}
          const opts=[...new Set(options.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean))].slice(0,24).map(x=>x.slice(0,64));
          mutate(x=>{
            if(kind.value!==col.type||["select","status","priority","multi"].includes(kind.value)){
              const normalized=x.rows.map(r=>normalize(r.cells[i].value,kind.value,opts));
              if(normalized.includes(null)){report(t.invalid);return false;}
              x.rows.forEach((r,j)=>r.cells[i].value=normalized[j]);
            }
            x.columns[i]={...x.columns[i],name:newName,type:kind.value,width:Number(width.value),hidden:hide.checked,pinned:pin.checked,options:opts};
          });
        };
      });
    }
    function editRow(r) {
      const data=current()?.rows[r];if(!data)return;
      dialogForm(t.editRow+" "+(r+1),(body)=>{
        const height=input(data.height,"number");height.min="32";height.max="240";height.required=true;
        const nav=text("div",null,"nt-dialog-nav");
        const prev=button(t.earlier,()=>moveLine("row",r,-1));prev.disabled=r===0;
        const next=button(t.later,()=>moveLine("row",r,1));next.disabled=r===current().rows.length-1;
        nav.append(prev,next,button(t.remove,()=>removeLine("row",r),"nt-danger"));
        body.append(label(t.height,height),nav);
        return ()=>mutate(x=>{x.rows[r].height=Number(height.value);});
      });
    }
    function moveLine(axis,i,delta,report=feedback) {
      const size=axis==="row"?"rows":"cols";
      const success=mutate(x=>{
        const to=i+delta,count=axis==="row"?x.rows.length:x.columns.length;if(to<0||to>=count)return false;
        for(const m of x.merges){
          const old=m[axis], length=m[size],indexes=[];
          for(let index=old;index<old+length;index++)indexes.push(index===i?to:index===to?i:index);
          if(Math.max(...indexes)-Math.min(...indexes)!==length-1){report(t.moveHint);return false;}
          m[axis]=Math.min(...indexes);
        }
        if(axis==="row")[x.rows[to],x.rows[i]]=[x.rows[i],x.rows[to]];
        else {
          [x.columns[to],x.columns[i]]=[x.columns[i],x.columns[to]];
          for(const row of x.rows)[row.cells[to],row.cells[i]]=[row.cells[i],row.cells[to]];
        }
        selected=anchor=null;
      });
      return success;
    }
    function removeLine(axis,i) {
      const size=axis==="row"?"rows":"cols";
      mutate(x=>{
        if(axis==="row"){rowsSelected.delete(x.rows[i].id);x.rows.splice(i,1);}
        else {x.columns.splice(i,1);for(const r of x.rows)r.cells.splice(i,1);}
        for(const m of x.merges){if(i<m[axis])m[axis]--;else if(i<m[axis]+m[size])m[size]--;}
        x.merges=x.merges.filter(m=>m.rows>=1&&m.cols>=1&&m.rows*m.cols>1);
        selected=anchor=null;
      });
    }
    function combine() {
      const b=box();
      if(!b||b.rows*b.cols===1||query||current()?.columns.some(c=>c.hidden)){feedback(t.mergeHint);return;}
      mutate(x=>{
        for(const m of x.merges){
          if(b.row<m.row+m.rows&&b.row+b.rows>m.row&&b.col<m.col+m.cols&&b.col+b.cols>m.col){feedback(t.mergeHint);return false;}
        }
        x.merges.push(b);selected=anchor={r:b.row,c:b.col};
      },true);
    }
    function split(){if(selected)mutate(x=>{const next=x.merges.filter(m=>!contains(m,selected.r,selected.c));if(next.length===x.merges.length)return false;x.merges=next;},true);}
    function conditional(){
      const table=current();if(!table)return;
      dialogForm(t.conditions,body=>{
        const col=select([["",t.clear],...table.columns.map(c=>[c.id,c.name])],condition?.col??"",t.column);
        const op=select([["greater",t.greater],["lower",t.lower]],condition?.op??"greater",t.conditions);
        const v=input(condition?.value??0,"number");v.step="any";v.required=true;
        body.append(label(t.column,col),label(t.conditions,op),label(t.threshold,v));
        return ()=>{condition=col.value?{col:col.value,op:op.value,value:Number(v.value)}:undefined;dialog.close();paintTable();};
      });
    }
    function resetFilters(){
      query=filter=sort=group="";descending=false;selected=anchor=null;rowsSelected.clear();condition=undefined;feedback("");
    }
    function rowsFor(table,all=false,headers=false){
      const calc=calculate(table);
      const indexes=all?table.rows.map((_,r)=>r):matches(table,calc).filter(r=>!rowsSelected.size||rowsSelected.has(table.rows[r].id));
      const rows=indexes.map(r=>table.columns.map((_,c)=>calc(r,c)));
      return headers?[table.columns.map(c=>c.name),...rows]:rows;
    }
    function transfer(kind) {
      const table=current();if(!table||!insert)return;
      const rows=rowsFor(table).filter(row=>row.some(v=>v.trim()));if(!rows.length){feedback(t.notFound);return;}
      const result=insert({kind,rows});if(result===false)feedback(t.readOnly);
    }
    function exportFile(asXlsx){
      const table=current();if(!table)return;
      const rows=rowsFor(table,true,true);
      const payload=asXlsx?writeXlsx(rows):csv(rows);
      const url=URL.createObjectURL(new Blob([payload],{type:asXlsx?"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":"text/csv;charset=utf-8"}));
      const a=text("a");a.href=url;a.download=table.name.replace(/[\\/:*?"<>|]/g,"_")+(asXlsx?".xlsx":".csv");a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
    }
    file.addEventListener("change",async()=>{
      const upload=file.files?.[0];file.value="";
      try {
        if(!upload)return;
        if(upload.size>limits.bytes){feedback(t.tooLarge);return;}
        const rows=/\.xlsx$/i.test(upload.name)?await readXlsx(await upload.arrayBuffer()):readCSV(await upload.text());
        if(!rows.length)throw Error("rows");
        const max=Math.max(...rows.map(x=>x.length));if(max>limits.columns||rows.length>limits.rows+1)throw Error("limit");
        const head=rows.shift(), cols=Array.from({length:max},(_,i)=>column(head[i]?.trim().replace(/[\r\n]/g," ").slice(0,80)||t.column+" "+letter(i)));
        mutate((_,m)=>{
          if(m.items.length>=limits.tables){feedback(t.tooLarge);return false;}
          const table={id:id(),name:upload.name.replace(/\.[^.]+$/,"").slice(0,80)||t.table,columns:cols,
            rows:rows.map(values=>({id:id(),height:38,cells:cols.map((_,c)=>cell(values[c]||""))})),merges:[]};
          m.items.push(table);active=table.id;resetFilters();
        });
      } catch {feedback(t.badFile);}
    });
    function open(tableId) {
      if(typeof tableId==="string"&&tableId!==active){active=tableId;resetFilters();}
      render();
    }
    function close() {if(dialog.open)dialog.close();resetFilters();active="";}
    function forExport() {
      const table=current(),calc=calculate(table);
      const columns=table.columns.map((col,i)=>i).filter(i=>!table.columns[i].hidden);
      if(mode==="data")columns.sort((a,b)=>Number(table.columns[b].pinned)-Number(table.columns[a].pinned));
      return {headers:columns.map(i=>table.columns[i].name),rows:matches(table,calc).map(r=>columns.map(c=>calc(r,c)))};
    }
    return {open,close,remove,refresh:render,forExport};
  }


  const utf8=new TextEncoder(), decode=new TextDecoder();
  const xml=s=>String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"\uFFFD").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  const header='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const ns="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const rel="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const packageRel="http://schemas.openxmlformats.org/package/2006/relationships";
  function crc32(bytes){
    let crc=-1;
    for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
    return (crc^-1)>>>0;
  }
  function zip(files){
    const locals=[],center=[];let offset=0,cs=0;
    for(const [name,body] of Object.entries(files)){
      const path=utf8.encode(name),data=utf8.encode(body),crc=crc32(data);
      const local=new Uint8Array(30+path.length),ld=new DataView(local.buffer);
      ld.setUint32(0,0x04034b50,true);ld.setUint16(4,20,true);ld.setUint16(6,0x0800,true);
      ld.setUint32(14,crc,true);ld.setUint32(18,data.length,true);ld.setUint32(22,data.length,true);ld.setUint16(26,path.length,true);
      local.set(path,30);
      const entry=new Uint8Array(46+path.length), ed=new DataView(entry.buffer);
      ed.setUint32(0,0x02014b50,true);ed.setUint16(4,20,true);ed.setUint16(6,20,true);ed.setUint16(8,0x0800,true);
      ed.setUint32(16,crc,true);ed.setUint32(20,data.length,true);ed.setUint32(24,data.length,true);ed.setUint16(28,path.length,true);ed.setUint32(42,offset,true);
      entry.set(path,46);locals.push(local,data);center.push(entry);offset+=local.length+data.length;cs+=entry.length;
    }
    const e=new Uint8Array(22),d=new DataView(e.buffer);
    d.setUint32(0,0x06054b50,true);d.setUint16(8,center.length,true);d.setUint16(10,center.length,true);d.setUint32(12,cs,true);d.setUint32(16,offset,true);
    const out=new Uint8Array(offset+cs+22);let p=0;for(const part of [...locals,...center,e]){out.set(part,p);p+=part.length;}return out;
  }
  function writeXlsx(rows) {
    return zip({
      "[Content_Types].xml":header+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      "_rels/.rels":header+'<Relationships xmlns="'+packageRel+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      "xl/workbook.xml":header+'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Table" sheetId="1" r:id="rId1"/></sheets></workbook>',
      "xl/_rels/workbook.xml.rels":header+'<Relationships xmlns="'+packageRel+'"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
      "xl/worksheets/sheet1.xml":header+'<worksheet xmlns="'+ns+'"><sheetData>'+
        rows.map((row,r)=>'<row r="'+(r+1)+'">'+row.map((v,c)=>'<c r="'+letter(c)+(r+1)+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>').join("")+'</row>').join("")+"</sheetData></worksheet>"
    });
  }
  async function readXlsx(buffer) {
    const data=new Uint8Array(buffer), view=new DataView(buffer);
    const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
    let at=data.length-22;
    for(;at>=Math.max(0,data.length-65557);at--)if(u32(at)===0x06054b50&&at+22+u16(at+20)===data.length)break;
    if(at<0||u32(at)!==0x06054b50||u16(at+4)||u16(at+6)||u16(at+10)>128)throw Error("zip");
    const count=u16(at+10), end=at, entries=new Map();let total=0;at=u32(at+16);
    for(let i=0;i<count;i++){
      if(at+46>end||u32(at)!==0x02014b50)throw Error("zip");
      const size=u32(at+24),packed=u32(at+20),n=u16(at+28),method=u16(at+10),flag=u16(at+8),offset=u32(at+42),crc=u32(at+16);
      if(at+46+n>end||(total+=size)>6_000_000)throw Error("zip size");
      const name=decode.decode(data.subarray(at+46,at+46+n));
      if(entries.has(name))throw Error("duplicate path");
      entries.set(name,{size,packed,method,flag,offset,crc});
      at+=46+n+u16(at+30)+u16(at+32);
    }
    async function documentFor(name){
      const e=entries.get(name);if(!e||e.flag&1||e.offset+30>data.length||u32(e.offset)!==0x04034b50)throw Error("zip entry");
      const start=e.offset+30+u16(e.offset+26)+u16(e.offset+28);
      if(start+e.packed>data.length)throw Error("zip entry");
      let bytes=data.subarray(start,start+e.packed);
      if(e.method===8){
        if(!window.DecompressionStream)throw Error("deflate unsupported");
        const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
        bytes=new Uint8Array(e.size);let used=0;
        try{
          while(true){const {done,value}=await reader.read();if(done)break;if(used+value.length>e.size)throw Error("zip bomb");bytes.set(value,used);used+=value.length;}
        }finally{await reader.cancel().catch(()=>{});}
        if(used!==e.size)throw Error("zip entry");
      }else if(e.method!==0||bytes.length!==e.size)throw Error("zip method");
      if(crc32(bytes)!==e.crc)throw Error("zip CRC");
      const source=decode.decode(bytes);
      if(/<!\s*(?:DOCTYPE|ENTITY)/i.test(source))throw Error("DTD");
      const doc=new DOMParser().parseFromString(source,"application/xml");
      if(doc.getElementsByTagNameNS("*","parsererror").length)throw Error("XML");
      return doc;
    }
    const elements=(root,key)=>[...root.getElementsByTagNameNS("*",key)];
    const aggregate=node=>elements(node,"t").map(x=>x.textContent).join("");
    const book=await documentFor("xl/workbook.xml");
    const first=elements(book,"sheet")[0];if(!first)throw Error("sheet");
    const links=await documentFor("xl/_rels/workbook.xml.rels");
    const relation=elements(links,"Relationship").find(e=>e.getAttribute("Id")===first.getAttributeNS(rel,"id"));
    if(!relation||relation.getAttribute("TargetMode")==="External")throw Error("external");
    const uri=new URL(relation.getAttribute("Target"),"https://xlsx.invalid/xl/workbook.xml");
    if(uri.origin!=="https://xlsx.invalid"||!uri.pathname.startsWith("/xl/worksheets/"))throw Error("path");
    const sheet=await documentFor(uri.pathname.slice(1));
    const shared=entries.has("xl/sharedStrings.xml")?elements(await documentFor("xl/sharedStrings.xml"),"si").map(aggregate):[];
    const rows=[];
    for(const row of elements(sheet,"row")){
      const r=Number(row.getAttribute("r"))-1;
      if(r<0||r>=limits.rows+1)throw Error("rows");
      while(rows.length<=r)rows.push([]);
      for(const field of elements(row,"c")){
        const pos=point(field.getAttribute("r")),kind=field.getAttribute("t");if(!pos||pos[0]!==r||pos[1]>=limits.columns)throw Error("cells");
        const raw=elements(field,"v")[0]?.textContent??"";
        const value=kind==="inlineStr"?aggregate(field):kind==="s"?shared[Number(raw)]??"":kind==="b"?raw==="1"?"true":"false":raw;
        if(value.length>limits.value)throw Error("cell limit");
        while(rows[r].length<=pos[1])rows[r].push("");
        rows[r][pos[1]]=value;
      }
    }
    return rows;
  }
  window.NoteeBoxTables=Object.freeze({mount,create,readCSV,csv,calculate,writeXlsx,readXlsx});
})();
