/* Board-only search. All document changes belong to the editor adapter. */
(() => {
  "use strict";
  const labels = {
    en: { search:"Find on board", all:"All types", sticky:"Sticky note", shape:"Shape", text:"Text", frame:"Frame", connection:"Connection",
      tag:"Sticky tag",task:"Task or tag",comment:"Comment",attachment:"Attachment",query:"Find text or a title", close:"Close", type:"Object type", count:"Matches", none:"No matches", start:"Type to search this board.",
      prev:"Previous results", next:"Next results", replace:"Replace", replacement:"Replace with", denied:"Cannot replace: the object changed, is locked or exceeds its text limit.",
    },
    ru: { search:"Поиск по доске", all:"Все типы", sticky:"Стикер", shape:"Фигура", text:"Текст", frame:"Фрейм", connection:"Связь",
      tag:"Тег стикера",task:"Задача или тег",comment:"Комментарий",attachment:"Вложение",query:"Найти текст или название", close:"Закрыть", type:"Тип объекта", count:"Найдено", none:"Ничего не найдено", start:"Введите запрос для поиска по доске.",
      prev:"Предыдущие результаты", next:"Следующие результаты", replace:"Заменить", replacement:"Заменить на", denied:"Не удалось заменить: объект изменён, заблокирован или текст слишком длинный.",
    }
  };
  const names={search:"M15 15l5 5m-8-4a6 6 0 1 1 0-12 6 6 0 0 1 0 12Z",close:"m6 6 12 12M6 18 18 6"};
  const node=(t,cls,text)=>{const el=document.createElement(t);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;};
  function icon(label, key, fn) {
    const b=node("button","board-icon bn-icon");b.type="button";b.title=label;b.setAttribute("aria-label",label);b.addEventListener("click",fn);
    const s=document.createElementNS("http://www.w3.org/2000/svg","svg"),p=document.createElementNS(s.namespaceURI,"path");
    s.setAttribute("viewBox","0 0 24 24");s.setAttribute("aria-hidden","true");p.setAttribute("d",names[key]);s.append(p);b.append(s);return b;
  }
  const rect=(x,y,r,b)=>({x,y,right:r,bottom:b});
  function cardBounds(c) {
    if (window.NoteeBoxGeometry) return window.NoteeBoxGeometry.bounds(c);
    const w=c.width||212,h=c.height||154,a=(c.rotation||0)*Math.PI/180;
    const dx=(Math.abs(Math.cos(a))*w+Math.abs(Math.sin(a))*h)/2,dy=(Math.abs(Math.sin(a))*w+Math.abs(Math.cos(a))*h)/2;
    return rect(c.x+w/2-dx,c.y+h/2-dy,c.x+w/2+dx,c.y+h/2+dy);
  }
  const mx=b=>(b.x+b.right)/2, my=b=>(b.y+b.bottom)/2;
  function collect(model,isVisible) {
    const entries=[],byId=new Map();
    const put=(type,kind,id,text,box)=>{const entry={type,kind,id,text:text||"",box};entries.push(entry);return entry;};
    for(const f of model?.frames||[])put("frame","frame",f.id,f.title,rect(f.x,f.y,f.x+f.width,f.y+f.height));
    for(const c of model?.cards||[])if(!isVisible || isVisible(c))byId.set(c.id,put("card",c.shape==="text"?"text":!c.shape||c.shape==="sticky"?"sticky":"shape",c.id,c.text,cardBounds(c)));
    for(const e of model?.connections||[]) {
      const a=byId.get(e.from),b=byId.get(e.to);if(!a||!b||!e.label)continue;
      const x=(mx(a.box)+mx(b.box))/2,y=(my(a.box)+my(b.box))/2;
      put("connection","connection",JSON.stringify([e.from,e.to]),e.label,rect(x-12,y-12,x+12,y+12));
    }
    for(const c of model?.cards??[])if(byId.has(c.id)&&c.tags?.length)put("stickyTag","tag",c.id,c.tags.join(" · "),byId.get(c.id).box);
    for(const task of model?.kanban?.cards??[]) put("task","task",task.id,[task.title,task.description,...task.tags].join(" · "),null);
    for(const c of model?.comments?.items??[]){
      if(c.objectId && !byId.has(c.objectId) && model.cards?.some(card=>card.id===c.objectId))continue;
      const bounds=byId.get(c.objectId)?.box || (Number.isFinite(c.x)&&Number.isFinite(c.y)?rect(c.x-8,c.y-8,c.x+8,c.y+8):null);
      put("comment","comment",c.id,c.text,bounds);
      if(c.attachment)put("commentFile","attachment",c.id,c.attachment.name,bounds);
    }
    for(const media of model?.images?.items??[]){
      const c=model.cards?.find(c=>c.imageId===media.id && byId.has(c.id));
      put("imageFile","attachment",media.id,[media.name,media.alt].filter(Boolean).join(" · "),c?byId.get(c.id).box:null);
    }
    return entries;
  }
  const escapeRegex=v=>v.replace(/[.*+?^\x24{}()|[\]\\]/g,"\\$&");
  function attach(opts) {
    const {controls,workspace,viewport,getModel,getCamera,center,choose,replace}=opts;
    const l=labels[document.documentElement.lang==="ru"?"ru":"en"];
    const search=node("section","bn-search"), overlay=node("div","bn-match");
    const resultList=node("div","bn-results"), query=node("input","board-color"), filter=node("select","board-color");
    const announce=node("p","bn-status"),replaceBox=node("div","bn-replace"),repl=node("input","board-color"),apply=node("button","board-button",l.replace);
    let current=null, cache=null, priorModel, priorRev, priorEdit, selectedKey="", hits=[], raf=0, returnFocus;
    let lastSearchCache=null, chosen=null, page=0;
    const pageSize=40;
    const searchButton=icon(l.search+" (Ctrl+F)","search",()=>show(search.hidden?"search":""));
    controls.append(searchButton);
    function header(title){const h=node("div","bn-head");h.append(node("strong","",title),icon(l.close,"close",()=>show("")));return h;}
    query.type="search";query.maxLength=128;query.placeholder=l.query;query.setAttribute("aria-label",l.query);query.autocomplete="off";
    filter.setAttribute("aria-label",l.type);for(const kind of ["all","text","sticky","shape","frame","connection","tag","task","comment","attachment"]){const o=node("option","",l[kind]);o.value=kind;filter.append(o);}
    announce.setAttribute("role","status");announce.setAttribute("aria-live","polite");repl.type="text";repl.maxLength=2000;repl.placeholder=l.replacement;repl.setAttribute("aria-label",l.replacement);
    apply.type="button";replaceBox.append(repl,apply);search.setAttribute("aria-label",l.search);search.append(header(l.search),query,filter,announce,resultList);
    const pages=node("div","bn-pages");const prev=node("button","board-button","‹"),next=node("button","board-button","›"),range=node("span");
    for(const [b,label,step] of [[prev,l.prev,-1],[next,l.next,1]]){
      b.type="button";b.title=label;b.setAttribute("aria-label",label);b.addEventListener("click",()=>{page+=step;selectedKey="";renderResults();});
    }
    pages.append(prev,range,next);pages.hidden=true;search.append(pages);
    if(replace)search.append(replaceBox);
    workspace.append(search);viewport.append(overlay);search.hidden=overlay.hidden=true;
    searchButton.setAttribute("aria-expanded","false");
    function cached() {
      const model=getModel();
      if(!cache||priorModel!==model||model?.revision!==priorRev||model?.edit!==priorEdit){
        priorModel=model;priorRev=model?.revision;priorEdit=model?.edit;cache=collect(model,opts.isVisible);
      }
      return cache;
    }
    function show(mode) {
      if(!current&&mode)returnFocus=document.activeElement;
      const previous=current;current=mode;chosen=null;overlay.hidden=true;
      search.hidden=mode!=="search";
      searchButton.setAttribute("aria-expanded",String(!search.hidden));
      if(mode==="search"){renderResults();query.focus({preventScroll:true});query.select();}
      else if(previous)(returnFocus?.isConnected && !returnFocus.closest("[hidden]") ? returnFocus : viewport).focus({preventScroll:true});
    }
    const keyOf=e=>JSON.stringify([e.type,e.id]);
    const editable=e=>["card","frame","connection"].includes(e?.type);
    function selectHit(row,focus) {
      chosen=row;selectedKey=keyOf(row);if(row.box)center(mx(row.box),my(row.box));choose?.(row.type,row.id);
      for(const b of resultList.children)b.setAttribute("aria-current",String(b.dataset.key===selectedKey));
      if(focus)resultList.querySelector('[aria-current="true"]')?.focus({preventScroll:true});
      if(replace)apply.disabled=!editable(row);
      paintHighlight();
    }
    function paintHighlight() {
      if(!chosen?.box||search.hidden){overlay.hidden=true;return;}
      const {x,y,zoom}=getCamera(),b=chosen.box;
      Object.assign(overlay.style,{left:Math.round(b.x*zoom+x)-2+"px",top:Math.round(b.y*zoom+y)-2+"px",width:Math.max(8,(b.right-b.x)*zoom+4)+"px",height:Math.max(8,(b.bottom-b.y)*zoom+4)+"px"});
      overlay.hidden=false;
    }
    function renderResults() {
      const data=cached(),str=query.value.trim(),rx=str?new RegExp(escapeRegex(str),"iu"):null;
      lastSearchCache=data;resultList.replaceChildren();hits=[];let total=0;chosen=null;
      if(rx)for(const e of data){
        if(filter.value!=="all"&&filter.value!==e.kind)continue;
        const m=rx.exec(e.text);if(!m)continue;total++;if(total<=page*pageSize||hits.length>=pageSize)continue;
        hits.push(e);const b=node("button","bn-result");b.type="button";b.dataset.key=keyOf(e);
        const pos=m.index, start=Math.max(0,pos-35),end=Math.min(e.text.length,pos+m[0].length+55);
        const label=node("span","bn-snippet");
        label.append((start?"…":"")+e.text.slice(start,pos),node("mark","",m[0]),e.text.slice(pos+m[0].length,end)+(end<e.text.length?"…":""));
        b.append(node("small","",l[e.kind]),label);b.addEventListener("click",()=>selectHit(e,false));resultList.append(b);
        if(b.dataset.key===selectedKey){chosen=e;b.setAttribute("aria-current","true");}
      }
      if(!hits.length&&page>0){page=Math.max(0,Math.ceil(total/pageSize)-1);return renderResults();}
      pages.hidden=total<=pageSize;prev.disabled=page===0;next.disabled=(page+1)*pageSize>=total;
      range.textContent=(page*pageSize+1)+"–"+Math.min(total,(page+1)*pageSize)+" / "+total;
      if(!chosen)selectedKey="";
      announce.textContent=!rx?l.start:!total?l.none:l.count+": "+total;
      apply.disabled=!editable(chosen);paintHighlight();
    }
    query.addEventListener("input",()=>{page=0;selectedKey="";renderResults();});
    filter.addEventListener("change",()=>{page=0;selectedKey="";renderResults();});
    apply.addEventListener("click",()=>{
      if(!chosen||!replace||!query.value.trim())return;
      const e=chosen;const v=e.text.replace(new RegExp(escapeRegex(query.value.trim()),"iu"),()=>repl.value);
      if(v===e.text)return;
      if(!replace(e.type,e.id,e.text,v)){announce.textContent=l.denied;return;}
      cache=null;renderResults();
    });
    function keyboard(e) {
      if(e.key==="Escape"){e.preventDefault();e.stopPropagation();show("");return;}
      if(current==="search"&&hits.length&&(e.target===query||resultList.contains(e.target))) {
        const i=hits.findIndex(h=>keyOf(h)===selectedKey);let n;
        if(e.key==="ArrowDown")n=(i+1)%hits.length;
        else if(e.key==="ArrowUp")n=i<=0?hits.length-1:i-1;
        else if(e.key==="Enter"&&e.target===query)n=Math.max(i,0);else return;
        e.preventDefault();e.stopPropagation();selectHit(hits[n],e.target!==query);
        resultList.querySelector('[aria-current="true"]')?.scrollIntoView({block:"nearest"});
      }
    }
    search.addEventListener("keydown",keyboard);
    function refresh(){if(raf||!current)return;raf=requestAnimationFrame(()=>{raf=0;if(!search.hidden){if(lastSearchCache!==cached())renderResults();else paintHighlight();}});}
    const resize=new ResizeObserver(refresh);resize.observe(viewport);
    return {refresh,search:()=>show("search"),close:()=>show(""),reset(){current=null;page=0;query.value="";filter.value="all";repl.value="";selectedKey="";cache=null;show("");},
      destroy(){resize.disconnect();if(raf)cancelAnimationFrame(raf);for(const n of [search,overlay,searchButton])n.remove();}};
  }
  window.NoteeBoxNavigation=Object.freeze({attach});
})();
