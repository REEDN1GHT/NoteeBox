/* Built-in symbols are original generic pictograms. They do not reproduce vendor logos. */
(() => {
  "use strict";
  const NS="http://www.w3.org/2000/svg";
  const glyphs={
    person:"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8v-2a7 5 0 1 1 14 0v2Z",
    system:"M4 5h16v14H4zm0 4h16m-12 5h3m2 0h3m-8 2h3",
    container:"M4 7l8-4 8 4v10l-8 4-8-4Zm0 0 8 4 8-4m-8 4v10",
    component:"M3 4h18v16H3zm0 7h18m-11 0v9m4-13h4",
    flow:"M3 7h7v10H3zm11 0h7v10h-7zm-4 5h4",
    process:"M4 6h16v12H4zm4 4h8m-8 4h5",
    database:"M4 7c0-4 16-4 16 0v10c0 4-16 4-16 0Zm0 0c0 4 16 4 16 0M4 12c0 4 16 4 16 0",
    source:"M5 5h9v14H5zm9 7h7m-3-3 3 3-3 3",
    gap:"M3 5h18v14H3zm2 2 14 10m0-10-14 10",
    screen:"M3 4h18v13H3zm9 13v3m-4 0h8M3 8h18",
    input:"M3 8h18v8H3zm5 2v4m-2-4h4m-4 4h4",
    toggle:"M8 8h8a4 4 0 1 1 0 8H8a4 4 0 1 1 0-8Zm8 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z",
    menu:"M4 6h16M4 12h16M4 18h16",
    grid:"M4 4h16v16H4zm8 0v16M4 12h16",
    alert:"M12 3 2 21h20Zm0 6v5m0 3v1",
    router:"M3 9h18v8H3zm3 4h3m3 0h2m4 0h1m-2-4V5m-2 0q2-2 4 0",
    switch:"M3 8h18v8H3zm4 4h1m2 0h1m2 0h1m2 0h1m2 0h1",
    firewall:"M3 4h18v15H3zm0 5h18M3 14h18m-14-10v5m10-5v5m-5 0v5m-5 0v5m10-5v5",
    wireless:"M2 8q10-8 20 0M5 12q7-6 14 0m-11 4q4-3 8 0m-4 3v1",
    server:"M4 4h16v16H4zm0 5h16M4 15h16m-4-9h2m-2 6h2m-2 6h2",
    cloud:"M6 17a4 4 0 0 1-1-8 6 6 0 0 1 11-2 5 5 0 0 1 2 10Z",
    network:"M12 4v6m-7 5v-4h14v4M3 16h4v4H3zm14 0h4v4h-4zM10 3h4v4h-4z",
    stack:"M3 7l9-4 9 4-9 4Zm0 5 9 4 9-4m-18 5 9 4 9-4",
    storage:"M4 7h16l-2 12H6zm-1-3h18v3H3zm6 6h6",
    chip:"M6 6h12v12H6zm3 3h6v6H9zM3 9h3m-3 6h3m12-6h3m-3 6h3M9 3v3m6-3v3m-6 12v3m6-3v3",
    queue:"M3 7h4v10H3zm7 0h4v10h-4zm7 0h4v10h-4Z",
    globe:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18m-9-9c-5 2-5 16 0 18m0-18c5 2 5 16 0 18",
    hierarchy:"M9 3h6v5H9zm3 5v5m-7 3v-3h14v3M2 16h6v5H2zm14 0h6v5h-6z",
    service:"M4 8h16a4 4 0 0 1 0 8H4a4 4 0 1 1 0-8Zm5 4h6",
    resistor:"M2 12h4l2-4 3 8 3-8 3 8 2-4h3",
    capacitor:"M2 12h8m4 0h8m-12-5v10m4-10v10",
    circuit:"M4 4h16v16H4zm6 4v6h6m-6 0-3 3m9-3 3-3",
    gear:"M10 3h4l1 3 3 1 3 2v4l-3 1-1 3-2 3h-4l-1-3-3-1-3-2v-4l3-1 1-3Zm2 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
    ruler:"M3 17 17 3l4 4L7 21zm6-6 2 2m1-5 2 2m1-5 2 2",
    sensor:"M4 12h3m10 0h3m-8-8v3m0 10v3m0-13a5 5 0 1 0 0 10 5 5 0 1 0 0-10Z",
    clock:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2",
    truck:"M2 6h12v10H2zm12 4h5l3 4v2h-8M6 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm11 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
    fishbone:"M2 12h18m-4-4 4 4-4 4M5 5l5 7-5 7m6-14 5 7-5 7",
    decision:"M7 3h10v5H7zm5 5v3m-7 5v-5h14v5M2 16h6v5H2zm14 0h6v5h-6z",
    venn:"M9 5a7 7 0 1 0 0 14 7 7 0 1 0 0-14Zm6 0a7 7 0 1 0 0 14 7 7 0 1 0 0-14Z",
    brackets:"M8 6 3 12l5 6m8-12 5 6-5 6m-3-13-2 14",
    star:"m12 2 2.8 6 6.7.7-5 4.5 1.4 6.5-5.9-3.3L6 19.7l1.5-6.5-5-4.5 6.6-.7Z",
    heart:"M12 21C9 18 2 14 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 6-7 10-10 13Z",
    check:"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM7 12l3 3 6-7",
    flag:"M5 22V3h14l-2 4 2 4H5",
    sparkle:"M11 3l2.5 6.5L20 12l-6.5 2.5L11 21l-2.5-6.5L2 12l6.5-2.5ZM19 2v4m-2-2h4",
    note:"M4 4h16v12l-4 4H4zm12 16v-5h4M7 8h10m-10 4h5",
  };
  const labels={
    en:{title:"Icons, emojis and stickers",search:"Search symbols",all:"All symbols",favorite:"Favorites",recent:"Recent",process:"Processes",ui:"Interfaces",network:"Network",cloud:"Cloud and containers",architecture:"Architecture",engineering:"Engineering",templates:"Diagram symbols",emoji:"Emoji",sticker:"Decorative stickers",custom:"Custom SVG",close:"Close",empty:"No matching symbols.",select:"Insert",addFavorite:"Add to favorites",removeFavorite:"Remove from favorites",customAdd:"Import SVG or library",customExport:"Export custom library",customRemove:"Remove custom SVG",importError:"Unsupported or oversized library. Only plain SVG drawing primitives are allowed.",imported:"Library updated.",full:"The board could not add this symbol.",diagram:"Generic pictograms, not official vendor logos.",clean:"Remove this custom SVG from your library?"},
    ru:{title:"Иконки, эмодзи и стикеры",search:"Поиск по библиотеке",all:"Все значки",favorite:"Избранное",recent:"Недавние",process:"Процессы",ui:"Интерфейсы",network:"Сети",cloud:"Облака и контейнеры",architecture:"Архитектура",engineering:"Инженерные схемы",templates:"Значки диаграмм",emoji:"Эмодзи",sticker:"Декоративные стикеры",custom:"Собственные SVG",close:"Закрыть",empty:"Ничего не найдено.",select:"Вставить",addFavorite:"Добавить в избранное",removeFavorite:"Убрать из избранного",customAdd:"Импорт SVG или библиотеки",customExport:"Экспорт своей библиотеки",customRemove:"Удалить свой SVG",importError:"Неподдерживаемый или слишком большой файл. Принимаются только простые фигуры SVG.",imported:"Библиотека обновлена.",full:"Не удалось добавить значок на доску.",diagram:"Нейтральные пиктограммы, не официальные логотипы производителей.",clean:"Убрать этот SVG из библиотеки?"},
  };
  const row = (key,en,ru,category,fallback,keywords="",glyph=key)=>({id:"icon-"+key,en,ru,category,kind:"icon",fallback,keywords,glyph});
  const builtins=[
    row("person","Person","Пользователь","process","♙","C4 роль actor"),
    row("process","Process step","Шаг процесса","process","▣","BPMN DFD activity действие"),
    row("flow","Data flow","Поток данных","process","⇄","DFD связь маршрут"),
    row("database","Data store","Хранилище данных","process","▤","DFD ERD db БД database"),
    row("external","External entity","Внешний источник","process","↦","DFD получатель external system","source"),
    row("wait","Waiting","Ожидание","process","◷","Value Stream Mapping VSM очередь","clock"),
    row("movement","Transport","Перевозка","process","➜","Value Stream Mapping VSM shipping logistics","truck"),
    row("screen","App screen","Экран приложения","ui","▧","desktop mockup wireframe"),
    row("input","Text input","Поле ввода","ui","▭","form поле текст wireframe"),
    row("toggle","Toggle","Переключатель","ui","⟷","switch settings wireframe"),
    row("menu","Menu","Меню","ui","☰","navigation header wireframe"),
    row("grid","Grid","Сетка","ui","⊞","table dashboard wireframe"),
    row("alert","Alert","Предупреждение","ui","⚠","warning error wireframe"),
    row("router","Router","Маршрутизатор","network","⇆","Cisco network router IP сеть"),
    row("switch","Network switch","Сетевой коммутатор","network","▦","Cisco ethernet switch порт"),
    row("firewall","Firewall","Межсетевой экран","network","▩","Cisco Cloudflare WAF безопасность фильтр"),
    row("wireless","Access point","Точка доступа","network","◉","Cisco Wi-Fi LAN беспроводной"),
    row("server","Server","Сервер","network","▤","Cisco VMware hardware rack узел"),
    row("network","Network topology","Топология сети","network","⋔","Cisco LAN VLAN subnet подсеть DFD"),
    row("zone","Network zone","Сетевая зона","network","⛶","Cisco Cloudflare сегмент DMZ","gap"),
    row("cloud","Cloud","Облако","cloud","☁","AWS Azure GCP Google Cloud Cloudflare CDN"),
    row("bucket","Object storage","Объектное хранилище","cloud","▣","AWS S3 Azure Blob GCP Google Cloud bucket object","storage"),
    row("compute","Compute instance","Вычислительный инстанс","cloud","▦","AWS EC2 Azure VM GCE Google Cloud VMware виртуальная машина","chip"),
    row("queue","Message queue","Очередь сообщений","cloud","▥","AWS SQS Azure Bus PubSub Google Cloud broker"),
    row("container","Container","Контейнер","cloud","◇","Docker image runtime Kubernetes K8s C4"),
    row("workload","Workload / pods","Нагрузка / поды","cloud","▱","Kubernetes Docker K8s deployment pods","stack"),
    row("edge","Edge / CDN","Пограничная сеть / CDN","cloud","◎","Cloudflare AWS CloudFront Azure Google Cloud edge","globe"),
    row("service","Service / function","Сервис / функция","cloud","◈","AWS Lambda Azure Functions Google Cloud Kubernetes","service"),
    row("system","Software system","Программная система","architecture","▣","C4 Context ArchiMate system"),
    row("component","Application component","Компонент приложения","architecture","⊞","C4 Model ArchiMate software module"),
    row("app-service","Business service","Бизнес-сервис","architecture","◇","ArchiMate application enterprise","service"),
    row("business-actor","Business actor","Бизнес-актор","architecture","♙","ArchiMate role enterprise","person"),
    row("cluster","Infrastructure node","Инфраструктурный узел","architecture","▦","ArchiMate VMware cluster технология","hierarchy"),
    row("resistor","Resistor","Резистор","engineering","≋","electrical электрика circuit схема ом"),
    row("capacitor","Capacitor","Конденсатор","engineering","⊣","electrical электрика circuit схема фарад"),
    row("circuit","Circuit board","Печатная плата","engineering","▧","electrical engineering PCB электроника"),
    row("gear","Gear","Шестерня","engineering","⚙","mechanical mechanism механизм"),
    row("ruler","Dimension tool","Линейка","engineering","╱","engineering CAD длина размер"),
    row("sensor","Sensor","Датчик","engineering","⊙","engineering electronics signal сигнал"),
    row("fishbone","Fishbone diagram","Диаграмма Исикавы","templates","⋔","Ishikawa RCA причина effect анализ"),
    row("decision","Decision tree","Дерево решений","templates","⋔","decision tree ветки шаги"),
    row("venn","Venn diagram","Диаграмма Венна","templates","◍","Venn intersection пересечение множества"),
    row("technology","Generic technology mark","Условный знак технологии","templates","⌘","Tech Logos технологии логотип generic","brackets"),
  ];
  for (const [id,en,ru,fallback,color] of [
    ["star","Star","Звезда","★","#f8b942"],["heart","Heart","Сердце","♥","#ec8c9c"],["check","Done","Готово","✓","#88d3ac"],
    ["flag","Flag","Флажок","⚑","#84a9ee"],["sparkle","Shine","Сияние","✦","#b199ef"],["note","Memo","Памятка","▣","#f3c781"]
  ]) builtins.push({id:"sticker-"+id,en,ru,category:"sticker",kind:"sticker",fallback,glyph:id,color,keywords:"decoration sticker декор статус"});
  for(const [id,en,ru,fallback,keywords] of [
    ["smile","Smile","Улыбка","🙂","happy эмоция"],["laugh","Laugh","Смех","😂","fun lol"],["love","Heart eyes","Восторг","😍","heart нравится"],
    ["thinking","Thinking","Думаю","🤔","idea вопрос"],["cool","Cool","Круто","😎","good отлично"],["celebrate","Celebration","Праздник","🎉","done праздник"],
    ["rocket","Rocket","Ракета","🚀","launch запуск"],["idea","Light bulb","Идея","💡","brainstorm мозговой штурм"],["thumb","Thumbs up","Палец вверх","👍","like лайк"],
    ["handshake","Handshake","Рукопожатие","🤝","team agreement"],["check","Green check","Галочка","✅","готово success"],["warn","Warning","Внимание","⚠️","alarm warning"],
    ["target","Target","Цель","🎯","goal OKR"],["bug","Bug","Баг","🐛","QA error тест"],["eyes","Eyes","Глаза","👀","review смотрю"],
    ["pin","Pin","Булавка","📌","marker заметка"],["flame","Flame","Огонь","🔥","fire hot"],["coffee","Coffee","Кофе","☕","break перерыв"],
    ["clock","Time","Время","⏱️","таймер stopwatch"],["lock","Lock","Замок","🔒","blocked доступ"],["question","Question","Вопрос","❓","help помощь"]
  ]) builtins.push({id:"emoji-"+id,en,ru,category:"emoji",kind:"emoji",fallback,keywords});
  const baseById=new Map(builtins.map(item=>[item.id,item]));
  const categories=["all","favorite","recent","process","ui","network","cloud","architecture","engineering","templates","emoji","sticker","custom"];

  const key="NoteeBox.symbols.v1";
  const safeName=/^[\p{L}\p{N}\p{M} _().-]+$/u;
  const maxIcon=16_384,maxCatalog=256_000,maxCustom=24;
  let customById=new Map(), favorites=new Set(), recent=[];
  const shapes=new Set(["g","path","rect","circle","ellipse","line","polyline","polygon"]);
  const graphics=new Set(["d","points","x","y","x1","x2","y1","y2","cx","cy","width","height","r","rx","ry","fill","stroke","stroke-width","stroke-linecap","stroke-linejoin","fill-rule","clip-rule","opacity","fill-opacity","stroke-opacity","transform","vector-effect"]);
  const number=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  const numericList=/^[\d.eE+,\-\s]+$/;
  const pathData=/^[\d.eE+,\-\sMmZzLlHhVvCcSsQqTtAa]+$/;
  const transform=/^(?:\s*(?:translate|scale|rotate|skewX|skewY|matrix)\s*\([\d.eE+,\-\s]+\)\s*)+$/;
  const color=/^(?:none|currentColor|transparent|black|white|red|green|blue|gray|#[0-9a-f]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))$/i;
  const isNumber=value=>number.test(value)&&Number.isFinite(Number(value))&&Math.abs(Number(value))<=10000;
  const nsp=(tag,attrs={})=>{const el=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))el.setAttribute(k,v);return el;};
  function el(tag,cls,body) {const node=document.createElement(tag);if(cls)node.className=cls;if(body!==undefined)node.textContent=body;return node;}
  function btn(label,fn,cls="nb-symbol-button") {const b=el("button",cls,label);b.type="button";b.addEventListener("click",fn);return b;}
  function okAttribute(name,value) {
    if(name==="d")return value.length<=6000&&pathData.test(value);
    if(name==="points")return value.length<=3000&&numericList.test(value);
    if(name==="transform")return value.length<=140&&transform.test(value);
    if(name==="fill"||name==="stroke")return color.test(value);
    if(name==="stroke-linecap")return /^(butt|square|round)$/.test(value);
    if(name==="stroke-linejoin")return /^(miter|round|bevel)$/.test(value);
    if(name==="fill-rule"||name==="clip-rule")return /^(evenodd|nonzero)$/.test(value);
    if(name==="vector-effect")return value==="non-scaling-stroke"||value==="none";
    return isNumber(value);
  }
  function svgShape(value) {
    if(typeof value!=="string"||!value.length||value.length>maxIcon||/<!(?:DOCTYPE|ENTITY)/i.test(value))throw Error("svg");
    const src=new DOMParser().parseFromString(value,"image/svg+xml").documentElement;
    if(src.localName!=="svg"||src.namespaceURI&&src.namespaceURI!==NS)throw Error("svg");
    const measure=name=>Number(src.getAttribute(name)?.replace(/px$/,""));
    let view=src.getAttribute("viewBox")?.trim().split(/[\s,]+/);
    if(!view&&[measure("width"),measure("height")].every(x=>Number.isFinite(x)&&x>0&&x<=10000))view=["0","0",String(measure("width")),String(measure("height"))];
    if(!view||view.length!==4||!view.every(isNumber)||Number(view[2])<=0||Number(view[3])<=0)throw Error("view");
    const out=nsp("svg",{viewBox:view.map(Number).join(" ")});
    let count=0,length=0;
    function attrs(original,cooked,root=false) {
      for(const attr of original.attributes) {
        const {name,value}=attr;
        if(root&&(name==="xmlns"||name==="viewBox"||name==="width"||name==="height"||name==="version"))continue;
        if(!graphics.has(name)||!okAttribute(name,value)||attr.namespaceURI)throw Error("attribute");
        length+=value.length;
        if(length>13_000)throw Error("length");
        cooked.setAttribute(name,value);
      }
    }
    function visit(source,target,depth) {
      if(depth>6)throw Error("depth");
      for(const node of source.childNodes){
        if(node.nodeType===8 || (node.nodeType===3 && !node.textContent.trim()))continue;
        if(node.nodeType!==1||++count>72||node.namespaceURI&&node.namespaceURI!==NS)throw Error("element");
        if((node.localName==="title"||node.localName==="desc")&&!node.children.length)continue;
        if(!shapes.has(node.localName))throw Error("element");
        const part=nsp(node.localName);attrs(node,part);
        visit(node,part,depth+1);target.append(part);
      }
    }
    attrs(src,out,true);visit(src,out,0);
    if(!out.querySelector("path,rect,circle,ellipse,line,polyline,polygon"))throw Error("empty");
    out.setAttribute("aria-hidden","true");return out;
  }
  function normalizedSvg(value) {
    const node=svgShape(value);node.removeAttribute("aria-hidden");
    return new XMLSerializer().serializeToString(node);
  }
  function customItem(label,source,id) {
    const title=typeof label==="string"?label.trim().slice(0,70):"";
    if(!title||!safeName.test(title))throw Error("label");
    return {id:id??"custom-"+crypto.randomUUID(),en:title,ru:title,category:"custom",kind:"icon",fallback:"◇",source:normalizedSvg(source),keywords:"custom собственный SVG"};
  }
  function store() {
    try{localStorage.setItem(key,JSON.stringify({favorites:[...favorites],recent,items:[...customById.values()].map(item=>({id:item.id,title:item.en,svg:item.source}))}));}catch{/* optional */}
  }
  function restore() {
    try {
      const data=JSON.parse(localStorage.getItem(key))??{};
      const custom=Array.isArray(data.items)?data.items.slice(0,maxCustom):[];
      const next=new Map();
      for(const item of custom) {
        if(typeof item?.id!=="string"||!/^custom-[a-f0-9-]{36}$/.test(item.id))continue;
        try{next.set(item.id,customItem(item.title,item.svg,item.id));}catch{/* do not render malformed persisted data */}
      }
      customById=next;
      const isExisting=id=>baseById.has(id)||customById.has(id);
      favorites=new Set(Array.isArray(data.favorites)?data.favorites.filter(isExisting).slice(0,200):[]);
      recent=Array.isArray(data.recent)?data.recent.filter(isExisting).slice(0,24):[];
    } catch {}
  }
  restore();

  function render(id,{paint,opacity}={}) {
    const item=baseById.get(id)??customById.get(id);
    if(!item)return null;
    if(item.kind==="emoji") {const node=el("span","nb-symbol-emoji",item.fallback);node.setAttribute("aria-hidden","true");return node;}
    let figure;
    if(item.source) {
      try{figure=svgShape(item.source);}catch{return null;}
    } else {
      figure=nsp("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":1.55,
        "stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"});
      figure.append(nsp("path",{d:glyphs[item.glyph],...(item.color?{fill:item.color,stroke:"#3c4659"}:{})}));
    }
    if(typeof paint==="string"&&/^#[a-f\d]{6}$/i.test(paint)) {
      figure.setAttribute("stroke",paint);
      if(item.kind==="sticker")figure.firstChild.setAttribute("fill",paint);
    }
    if(Number.isFinite(opacity))figure.setAttribute("opacity",Math.max(0,Math.min(1,opacity)));
    return figure;
  }

  let serial=0;
  function mount(host,{lang=document.documentElement.lang,insert}={}) {
    if(typeof insert!=="function")return null;
    const language=lang==="ru"?"ru":"en", t=labels[language], dialog=el("dialog","nb-symbol-dialog");
    const heading=el("h2","",t.title);heading.id="nb-symbol-title-"+(++serial);
    dialog.setAttribute("aria-labelledby",heading.id);
    const header=el("header","nb-symbol-header");
    header.append(heading,btn(t.close,close));
    const filters=el("div","nb-symbol-filters"), search=el("input","nb-symbol-control");
    search.type="search";search.placeholder=t.search;search.setAttribute("aria-label",t.search);
    const category=el("select","nb-symbol-control");category.setAttribute("aria-label",t.title);
    for(const id of categories){const option=el("option","",t[id]);option.value=id;category.append(option);}
    filters.append(search,category);
    const items=el("div","nb-symbol-items");
    const footer=el("footer","nb-symbol-footer");
    const hint=el("p","nb-symbol-hint",t.diagram);
    const file=el("input");file.type="file";file.accept=".svg,.json,image/svg+xml,application/json";file.hidden=true;
    const load=btn(t.customAdd,()=>file.click()), download=btn(t.customExport,exportCustom), status=el("p","nb-symbol-status");
    status.setAttribute("role","status");
    footer.append(load,download,file,status);
    dialog.append(header,filters,hint,items,footer);
    host.append(dialog);
    let busy=false;
    function label(item) { return item[language]; }
    function close() {if(dialog.open)dialog.close();return true;}
    function open() {
      if(dialog.open)return;
      search.value="";category.value="all";status.textContent="";draw();
      dialog.showModal();search.focus();
    }
    function choose(item) {
      const title=label(item);
      const text=item.kind==="emoji" ? item.fallback : item.fallback+" "+title;
      const payload={id:item.id,label:title,kind:item.kind,text};
      if(item.source) payload.svg=item.source;
      Promise.resolve().then(()=>insert(payload)).then(success=>{
        if(success===false){status.textContent=t.full;return;}
        recent=[item.id,...recent.filter(id=>id!==item.id)].slice(0,24);store();close();
      },()=>{status.textContent=t.full;});
    }
    function draw() {
      const all=[...builtins,...customById.values()], query=search.value.normalize("NFKC").toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
      const byId=new Map(all.map(item=>[item.id,item]));
      let visible=category.value==="recent"?recent.map(id=>byId.get(id)).filter(Boolean):all;
      visible=visible.filter(item=>(["all","recent"].includes(category.value)||category.value==="favorite"&&favorites.has(item.id)||item.category===category.value)&&
        query.every(term=>[item.en,item.ru,item.keywords,item.fallback].join(" ").normalize("NFKC").toLocaleLowerCase().includes(term)));
      items.replaceChildren();
      for(const item of visible) {
        const title=label(item), card=el("div","nb-symbol-card");
        card.dataset.symbolId=item.id;
        const pick=btn("",()=>choose(item),"nb-symbol-pick");
        pick.setAttribute("aria-label",t.select+": "+title);pick.title=title;
        pick.append(render(item.id)??el("span","",item.fallback),el("span","nb-symbol-label",title));
        const active=favorites.has(item.id);
        const favorite=btn(active?"★":"☆",()=>{
          if(favorites.has(item.id))favorites.delete(item.id);else favorites.add(item.id);
          store();draw();items.querySelector('[data-symbol-id="'+item.id+'"] .nb-symbol-fav')?.focus();
        },"nb-symbol-fav");
        const action=(active?t.removeFavorite:t.addFavorite)+": "+title;
        favorite.setAttribute("aria-pressed",String(active));favorite.setAttribute("aria-label",action);favorite.title=action;
        card.append(pick,favorite);
        if(item.category==="custom") {
          const remove=btn("×",()=>{
            if(!window.confirm(t.clean))return;
            customById.delete(item.id);favorites.delete(item.id);recent=recent.filter(id=>id!==item.id);store();draw();
          },"nb-symbol-remove");
          remove.setAttribute("aria-label",t.customRemove+": "+title);remove.title=t.customRemove;card.append(remove);
        }
        items.append(card);
      }
      if(!visible.length)items.append(el("p","nb-symbol-empty",t.empty));
      download.disabled=busy||!customById.size;load.disabled=busy;
    }
    function downloadFile(name,body) {
      const url=URL.createObjectURL(new Blob([body],{type:"application/json;charset=utf-8"}));
      const link=el("a");link.download=name;link.href=url;dialog.append(link);
      try{link.click();}finally{link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),30_000);}
    }
    function exportCustom() {
      const items=[...customById.values()].map(item=>({title:item.en,svg:item.source}));
      if(items.length)downloadFile("NoteeBox-symbols.json",JSON.stringify({format:"NoteeBox.SymbolLibrary",version:1,items},null,2));
    }
    async function importCustom() {
      const chosen=file.files[0];file.value="";
      if(!chosen||busy)return;
      busy=true;draw();
      try {
        if(chosen.size>maxCatalog)throw Error("size");
        const raw=await chosen.text();let list;
        if(chosen.name.toLowerCase().endsWith(".json")) {
          const data=JSON.parse(raw);
          if(data?.format!=="NoteeBox.SymbolLibrary"||data.version!==1||!Array.isArray(data.items)||data.items.length>maxCustom)throw Error("format");
          list=data.items.map(item=>customItem(item?.title,item?.svg));
        } else list=[customItem(chosen.name.replace(/\.svg$/i,"").replace(/[^\p{L}\p{N}\p{M} _().-]/gu," "),raw)];
        const next=new Map(customById);
        for(const item of list) {
          if([...next.values()].some(entry=>entry.en===item.en&&entry.source===item.source))continue;
          next.set(item.id,item);
        }
        if(next.size>maxCustom||[...next.values()].reduce((sum,item)=>sum+item.source.length,0)>maxCatalog)throw Error("limit");
        customById=next;store();category.value="custom";search.value="";status.textContent=t.imported;
      } catch {status.textContent=t.importError;}
      finally {busy=false;draw();}
    }
    search.addEventListener("input",draw);category.addEventListener("change",draw);file.addEventListener("change",()=>void importCustom());
    return {open,close};
  }
  window.NoteeBoxSymbols=Object.freeze({mount,render});
})();
