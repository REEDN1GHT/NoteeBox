/* Per-board navigation controls. The parent owns persistence and the board transform. */
(() => {
  "use strict";
  const values = ["none","dots","lines"];
  const fallback={mode:"dots",step:24,color:"#8195b5",opacity:34,background:null};
  const maximum=16;
  const copy = {
    en:{title:"Grid and camera",grid:"Grid",camera:"Camera bookmarks",close:"Close",apply:"Apply grid",reset:"Use theme defaults",
      mode:"Grid style",none:"No grid",dots:"Dots",lines:"Lines",step:"Grid step (px)",color:"Grid color",opacity:"Grid opacity",
      background:"Custom background",backColor:"Background color",preview:"Grid preview",name:"Bookmark name",nameHint:"Example: Weekly planning",
      add:"Save current position",edit:"Rename",remove:"Delete",confirm:"Delete this bookmark?",goto:"Go to",cancel:"Cancel",
      empty:"No camera bookmarks yet.",full:"This board already has 16 bookmarks.",nameInvalid:"Enter a name of 1–64 characters.",
      limit:"Maximum 16 bookmarks per board.",invalid:"Grid size must be an integer from 8 to 256.",saved:"Saved.",
      failed:"Could not save this change.",missing:"That bookmark no longer exists.",notReady:"The board camera is not ready yet."},
    ru:{title:"Сетка и камера",grid:"Сетка",camera:"Закладки камеры",close:"Закрыть",apply:"Применить сетку",reset:"Вернуть настройки темы",
      mode:"Вид сетки",none:"Без сетки",dots:"Точки",lines:"Линии",step:"Шаг сетки (px)",color:"Цвет сетки",opacity:"Непрозрачность сетки",
      background:"Свой цвет фона",backColor:"Цвет фона",preview:"Предпросмотр сетки",name:"Название закладки",nameHint:"Например, План недели",
      add:"Запомнить текущий вид",edit:"Переименовать",remove:"Удалить",confirm:"Удалить эту закладку?",goto:"Перейти",cancel:"Отмена",
      empty:"У этой доски пока нет закладок.",full:"На доске уже 16 закладок.",nameInvalid:"Введи название от 1 до 64 символов.",
      limit:"До 16 закладок на доску.",invalid:"Шаг сетки должен быть целым числом от 8 до 256.",saved:"Сохранено.",
      failed:"Не удалось сохранить изменение.",missing:"Этой закладки больше нет.",notReady:"Камера ещё не готова."}
  };
  const mk=(tag,cls,label)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(label!=null)a.textContent=label;return a;};
  const button=(label,fn,cls="nb-camera-button")=>{const a=mk("button",cls,label);a.type="button";a.addEventListener("click",fn);return a;};
  const field=(title,a)=>{const p=mk("label","nb-camera-field");p.append(mk("span","",title),a);return p;};
  const hex=v=>typeof v==="string"&&/^#[a-f0-9]{6}$/i.test(v)?v.toLowerCase():null;
  const bounded=(a,b,x)=>Number.isInteger(x)&&x>=a&&x<=b;
  function normalizeGrid(grid) {
    if(!grid||!values.includes(grid.mode)||!bounded(8,256,grid.step)||!hex(grid.color)||!bounded(0,100,grid.opacity))return null;
    if(grid.background!=null&&!hex(grid.background))return null;
    return {mode:grid.mode,step:grid.step,color:hex(grid.color),opacity:grid.opacity,background:hex(grid.background)};
  }
  function position(v) {
    if(!v||![v.cx,v.cy,v.zoom].every(Number.isFinite)||Math.abs(v.cx)>1e9||Math.abs(v.cy)>1e9||v.zoom<.01||v.zoom>40)return null;
    return {cx:v.cx,cy:v.cy,zoom:v.zoom};
  }
  function normalizeBookmark(v) {
    const p=position(v), id=typeof v?.id==="string"&&/^[\w-]{1,120}$/.test(v.id)?v.id:null;
    const name=typeof v?.name==="string"?v.name.trim():"";
    return id&&name&&name.length<=64&&p?{id,name,...p}:null;
  }
  function bookmarkList(v) {
    if(!Array.isArray(v))return [];
    const result=[],ids=new Set();
    for(const entry of v.slice(0,maximum)){
      const bookmark=normalizeBookmark(entry);if(!bookmark||ids.has(bookmark.id))continue;
      result.push(bookmark);ids.add(bookmark.id);
    }
    return result;
  }

  function mount(host,{lang="en",getGrid,setGrid,getBookmarks,setBookmarks,getCamera,go}={}) {
    const local=lang==="ru"?"ru":"en", l=copy[local];
    const dialog=mk("dialog","nb-camera-dialog"),header=mk("header","nb-camera-header"),title=mk("h2","",l.title);
    const id="nb-camera-"+crypto.randomUUID();
    title.id=id+"-title";dialog.setAttribute("aria-labelledby",title.id);
    header.append(title,button(l.close,()=>dialog.close()));
    const tabs=mk("div","nb-camera-tabs");tabs.setAttribute("role","tablist");tabs.setAttribute("aria-label",l.title);
    const grid=mk("form","nb-camera-grid"), bookmarks=mk("section","nb-camera-bookmarks");
    const keys=["grid","camera"], groups={grid,camera:bookmarks},controls={};
    for(const key of keys){
      const tab=button(l[key],()=>switchTab(key,true));
      tab.id=id+"-"+key+"-tab";tab.setAttribute("role","tab");
      const pane=groups[key];pane.id=id+"-"+key;pane.setAttribute("role","tabpanel");pane.setAttribute("aria-labelledby",tab.id);
      tab.setAttribute("aria-controls",pane.id);tabs.append(tab);controls[key]=tab;
    }
    tabs.addEventListener("keydown",event=>{
      if(!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;
      event.preventDefault();
      switchTab(event.key==="Home"?"grid":event.key==="End"?"camera":active==="grid"?"camera":"grid",true);
    });
    const input=(type,cls="nb-camera-control")=>{const a=mk("input",cls);a.type=type;return a;};
    const mode=mk("select","nb-camera-control");for(const v of values){const o=mk("option","",l[v]);o.value=v;mode.append(o);}
    const step=input("number");step.min="8";step.max="256";step.step="1";step.required=true;
    const color=input("color"),opacity=input("range");
    opacity.min="0";opacity.max="100";opacity.step="1";
    const opacityValue=mk("output","");
    const opacityWrap=mk("span","nb-camera-opacity");opacityWrap.append(opacity,opacityValue);
    const override=input("checkbox","");const back=input("color");
    const gridFields=mk("div","nb-camera-fields");
    const overrideField=field(l.background,override);overrideField.classList.add("nb-camera-override");
    gridFields.append(field(l.mode,mode),field(l.step,step),field(l.color,color),field(l.opacity,opacityWrap),
      overrideField,field(l.backColor,back));
    opacity.setAttribute("aria-label",l.opacity);
    const preview=mk("div","nb-camera-preview");preview.setAttribute("role","img");preview.setAttribute("aria-label",l.preview);
    const gridTools=mk("div","nb-camera-actions");
    const saveGrid=button(l.apply,()=>{},"nb-camera-button nb-camera-primary");saveGrid.type="submit";
    const resetGrid=button(l.reset,()=>{void storeGrid(null);});
    gridTools.append(saveGrid,resetGrid);grid.append(gridFields,preview,gridTools);
    const create=mk("form","nb-camera-new"), newName=input("text");
    newName.required=true;newName.maxLength=64;newName.placeholder=l.nameHint;
    const add=button(l.add,()=>{},"nb-camera-button nb-camera-primary");add.type="submit";
    create.append(field(l.name,newName),add);
    const list=mk("ul","nb-camera-list"), notice=mk("p","nb-camera-muted",l.limit);
    bookmarks.append(create,notice,list);
    const status=mk("p","nb-camera-status");status.setAttribute("role","status");status.setAttribute("aria-live","polite");
    dialog.append(header,tabs,grid,bookmarks,status);host.append(dialog);
    let active="grid", editing=null, busy=false, version=0;

    function switchTab(key,focus=false) {
      active=keys.includes(key)?key:"grid";
      for(const row of keys){const current=row===active;groups[row].hidden=!current;controls[row].tabIndex=current?0:-1;controls[row].setAttribute("aria-selected",String(current));}
      if(focus)controls[active].focus();
    }
    function currentGrid() {
      return normalizeGrid({mode:mode.value,step:step.valueAsNumber,color:color.value,opacity:opacity.valueAsNumber,background:override.checked?back.value:null});
    }
    function updatePreview() {
      opacityValue.value=opacity.value+"%";
      const none=mode.value==="none";
      step.disabled=color.disabled=opacity.disabled=none;back.disabled=!override.checked;
      const data=currentGrid()??fallback, fraction=data.opacity/100;
      preview.dataset.mode=mode.value;
      preview.style.setProperty("--nb-preview-step",clampPreviewStep(data.step)+"px");
      const c=data.color.slice(1).match(/[a-f0-9]{2}/g).map(a=>parseInt(a,16));
      preview.style.setProperty("--nb-preview-ink","rgb("+c.join(" ")+" / "+fraction+")");
      if(data.background)preview.style.setProperty("--nb-preview-bg",data.background);
      else preview.style.removeProperty("--nb-preview-bg");
      saveGrid.disabled=busy||!currentGrid()||typeof setGrid!=="function";
      resetGrid.disabled=busy||typeof setGrid!=="function";
    }
    const clampPreviewStep=step=>Math.max(6,Math.round(step*.55));
    function setForm(value) {
      const current=normalizeGrid(value)??fallback;
      mode.value=current.mode;step.value=String(current.step);color.value=current.color;opacity.value=String(current.opacity);
      override.checked=Boolean(current.background);back.value=current.background??"#f5f7fb";updatePreview();
    }
    grid.addEventListener("input",updatePreview);
    grid.addEventListener("change",updatePreview);
    grid.addEventListener("submit",event=>{
      event.preventDefault();
      const value=currentGrid();
      if(!value){status.textContent=l.invalid;return;}
      void storeGrid(value);
    });
    const currentBookmarks=()=>bookmarkList(getBookmarks?.());
    const fmt=new Intl.NumberFormat(local,{maximumFractionDigits:2});
    const metadata=b=>"X "+fmt.format(b.cx)+" · Y "+fmt.format(b.cy)+" · "+fmt.format(b.zoom*100)+"%";
    function drawBookmarks() {
      const known=currentBookmarks();
      list.replaceChildren();
      add.disabled=busy||known.length>=maximum||typeof setBookmarks!=="function";
      notice.textContent=known.length>=maximum?l.full:l.limit;
      if(!known.length)list.append(mk("li","nb-camera-muted",l.empty));
      for(const b of known){
        const row=mk("li","nb-camera-row");row.dataset.bookmarkId=b.id;
        const buttons=mk("div","nb-camera-row-actions");
        if(editing===b.id){
          const name=input("text");name.maxLength=64;name.required=true;name.value=b.name;
          name.setAttribute("aria-label",l.name);
          const editor=mk("form","nb-camera-rename"), save=button(l.apply,()=>{},"nb-camera-button nb-camera-primary");
          save.textContent=local==="ru"?"Сохранить":"Save";save.type="submit";
          editor.addEventListener("submit",event=>{event.preventDefault();void rename(b.id,name.value);});
          editor.append(name,save,button(l.cancel,()=>{editing=null;drawBookmarks();}));
          row.append(editor);
        } else {
          const label=mk("div","nb-camera-bookmark-label");label.append(mk("strong","",b.name),mk("span","nb-camera-muted",metadata(b)));
          const jump=button(l.goto,()=>void jumpTo(b.id)),edit=button(l.edit,()=>{
            editing=b.id;drawBookmarks();list.querySelector("input")?.focus();
          }),remove=button(l.remove,()=>void removeBookmark(b.id));
          jump.setAttribute("aria-label",l.goto+": "+b.name);edit.setAttribute("aria-label",l.edit+": "+b.name);remove.setAttribute("aria-label",l.remove+": "+b.name);
          jump.disabled=busy||typeof go!=="function";edit.disabled=remove.disabled=busy||typeof setBookmarks!=="function";
          buttons.append(jump,edit,remove);row.append(label,buttons);
        }
        list.append(row);
      }
    }
    async function runCommit(callback,apply) {
      if(busy||typeof callback!=="function")return;
      const token=version;
      busy=true;updatePreview();
      try{
        const value=await callback();
        if(value===false)throw Error();
        if(token!==version)return;
        apply?.(value);
        status.textContent=l.saved;
      }catch{if(token===version)status.textContent=l.failed;}
      finally{busy=false;if(dialog.open){updatePreview();drawBookmarks();}}
    }
    async function storeGrid(next) {
      if(typeof setGrid==="function")await runCommit(()=>setGrid(next),()=>setForm(next));
    }
    async function storeBookmarks(next,success) {
      if(typeof setBookmarks==="function")await runCommit(()=>setBookmarks(next),success);
    }
    async function rename(target,name) {
      name=name.trim();
      if(!name||name.length>64){status.textContent=l.nameInvalid;return;}
      const known=currentBookmarks();if(!known.some(b=>b.id===target)){status.textContent=l.missing;return;}
      await storeBookmarks(known.map(b=>b.id===target?{...b,name}:b),()=>{editing=null;});
    }
    async function removeBookmark(target) {
      const current=currentBookmarks();if(!current.some(b=>b.id===target)){status.textContent=l.missing;return;}
      if(!globalThis.confirm(l.confirm))return;
      await storeBookmarks(current.filter(b=>b.id!==target),()=>{editing=null;});
    }
    async function jumpTo(target) {
      const known=currentBookmarks().find(b=>b.id===target);
      if(!known){status.textContent=l.missing;return;}
      try{if(await go(position(known))===false)throw Error();dialog.close();}catch{status.textContent=l.failed;}
    }
    create.addEventListener("submit",event=>{
      event.preventDefault();
      const name=newName.value.trim(), cam=position(getCamera?.()), known=currentBookmarks();
      if(!name||name.length>64){status.textContent=l.nameInvalid;return;}
      if(!cam){status.textContent=l.notReady;return;}
      if(known.length>=maximum){status.textContent=l.full;return;}
      void storeBookmarks([...known,{id:crypto.randomUUID(),name,...cam}],()=>{newName.value="";editing=null;});
    });
    dialog.addEventListener("close",()=>{if(!dialog.open){version++;editing=null;}});
    return {
      open(which="grid"){if(!dialog.open){version++;editing=null;newName.value="";status.textContent="";setForm(getGrid?.());drawBookmarks();dialog.showModal();}
        switchTab(which,true);},
      close(){if(dialog.open)dialog.close();},
      refresh(){if(dialog.open){setForm(getGrid?.());drawBookmarks();}}
    };
  }
  window.NoteeBoxCameraTools=Object.freeze({mount,normalizeGrid,normalizeBookmark});
})();
