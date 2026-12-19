/* Local figure styling: normalized values only, no user-authored CSS or SVG markup. */
(() => {
  "use strict";
  const ns="http://www.w3.org/2000/svg";
  const standard=Object.freeze({
    fill:"#e4eefb",fill2:"#eee8fa",fillMode:"solid",fillOpacity:100,
    stroke:"#586f90",strokeWidth:2,strokeOpacity:100,strokeStyle:"solid",corner:0,
    shadow:false,flipX:false,flipY:false
  });
  const modes=["solid","gradient","none"],strokes=["solid","dash","dot"];
  const colors={yellow:"#fff3cc",rose:"#fae4e9",mint:"#e2f1e7",lavender:"#eee8fa",blue:"#e4eefb",paper:"#f7f8fb"};
  const source=new WeakMap(); let paintId=0;
  const trans={
    en:{title:"Shape style",preview:"Shape preview",fill:"Fill",solid:"Solid",gradient:"Gradient",none:"No fill",first:"Fill color",second:"Gradient end",
      opacity:"Fill opacity (%)",stroke:"Border",strokeColor:"Border color",strokeOpacity:"Border opacity (%)",strokeWidth:"Border width",strokeStyle:"Border style",
      dash:"Dashed",dot:"Dotted",corner:"Corner rounding",shadow:"Shadow",flipX:"Flip horizontally",flipY:"Flip vertically",cancel:"Cancel",reset:"Reset style",save:"Apply",
      help:"Enter HEX or RGB, for example #7aa4ff or rgb(122,164,255).", styleError:"Use a HEX or RGB color.",notSaved:"This object cannot be edited."},
    ru:{title:"Оформление фигуры",preview:"Предпросмотр фигуры",fill:"Заливка",solid:"Сплошная",gradient:"Градиент",none:"Без заливки",first:"Цвет заливки",second:"Конец градиента",
      opacity:"Непрозрачность заливки (%)",stroke:"Граница",strokeColor:"Цвет границы",strokeOpacity:"Непрозрачность границы (%)",strokeWidth:"Толщина границы",strokeStyle:"Вид границы",
      dash:"Пунктирная",dot:"Точечная",corner:"Скругление углов",shadow:"Тень",flipX:"Отразить по горизонтали",flipY:"Отразить по вертикали",cancel:"Отмена",reset:"Сбросить стиль",save:"Применить",
      help:"Введи HEX или RGB, например #7aa4ff или rgb(122,164,255).",styleError:"Введи цвет в HEX или RGB.",notSaved:"Этот объект нельзя изменить."}
  };
  function color(raw) {
    if(typeof raw!=="string")return null;
    const value=raw.trim();
    if(/^#[\da-f]{6}$/i.test(value))return value.toLowerCase();
    if(/^#[\da-f]{3}$/i.test(value))return "#"+Array.from(value.slice(1),x=>x.repeat(2)).join("").toLowerCase();
    const m=/^rgb\(\s*(\d{1,3}%?)\s*(?:,\s*|\s+)(\d{1,3}%?)\s*(?:,\s*|\s+)(\d{1,3}%?)\s*\)$/i.exec(value);
    if(!m)return null;
    const components=m.slice(1).map(x=>{
      const n=parseInt(x,10);
      return x.endsWith("%")?(n<=100?Math.round(n*255/100):NaN):n;
    });
    if(!components.every(x=>Number.isFinite(x)&&x>=0&&x<=255))return null;
    return "#"+components.map(n=>n.toString(16).padStart(2,"0")).join("");
  }
  const int=(v,lo,hi,fallback)=>typeof v==="number"&&Number.isFinite(v)?Math.max(lo,Math.min(hi,Math.round(v))):fallback;
  function normalize(s) {
    if(!s||typeof s!=="object"||Array.isArray(s))return null;
    return {
      fill:color(s.fill)||standard.fill,fill2:color(s.fill2)||standard.fill2,fillMode:modes.includes(s.fillMode)?s.fillMode:standard.fillMode,
      fillOpacity:int(s.fillOpacity,0,100,standard.fillOpacity),stroke:color(s.stroke)||standard.stroke,strokeWidth:int(s.strokeWidth,0,20,standard.strokeWidth),
      strokeOpacity:int(s.strokeOpacity,0,100,standard.strokeOpacity),strokeStyle:strokes.includes(s.strokeStyle)?s.strokeStyle:standard.strokeStyle,
      corner:int(s.corner,0,80,0),shadow:s.shadow===true,flipX:s.flipX===true,flipY:s.flipY===true
    };
  }
  const text=(tag,body,cls)=>{const n=document.createElement(tag);if(body!=null)n.textContent=body;if(cls)n.className=cls;return n;};
  const svg=(tag,attrs={})=>{const el=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))el.setAttribute(k,String(v));return el;};
  const outerOf=face=>[...face.children].find(el=>el.matches("path,polygon,rect,ellipse,circle,line,polyline,g"));
  function roundedPolygon(d,radius) {
    return d.split("Z").map(part=>{
      const fragment=part.trim();if(!fragment)return "";
      if(!/^M[\da-e+\-.,\sL]+$/i.test(fragment))return fragment+"Z";
      const vertices=fragment.slice(1).split("L").map(part=>part.split(",").map(Number));
      if(vertices.length<3||vertices.length>100||vertices.some(v=>v.length!==2||!v.every(Number.isFinite)))return fragment+"Z";
      const coords=(x,y)=>x.toFixed(3)+" "+y.toFixed(3);
      const approach=(v,t)=>{
        const dx=t[0]-v[0],dy=t[1]-v[1],len=Math.hypot(dx,dy),k=len?Math.min(radius/len,.43):0;
        return coords(v[0]+k*dx,v[1]+k*dy);
      };
      return vertices.map((v,i)=>{
        const prev=vertices[(i+vertices.length-1)%vertices.length],next=vertices[(i+1)%vertices.length];
        return (i===0?"M":"L")+approach(v,prev)+"Q"+coords(...v)+" "+approach(v,next);
      }).join("")+"Z";
    }).join("");
  }
  function roundRect(r) {
    r=Math.min(49,r);const y=100-r;
    return "M"+r+" 0H"+y+"Q100 0 100 "+r+"V"+y+"Q100 100 "+y+" 100H"+r+"Q0 100 0 "+y+"V"+r+"Q0 0 "+r+" 0Z";
  }
  function foreground(hex){
    const n=[hex.slice(1,3),hex.slice(3,5),hex.slice(5,7)].map(x=>{
      const c=parseInt(x,16)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
    });
    const l=n[0]*.2126+n[1]*.7152+n[2]*.0722;
    return l>.2?"#151d2b":"#f3f6ff";
  }
  function paint(container,raw) {
    if(!container?.classList)return;
    const face=container.matches("svg.board-shape-face")?container:container.querySelector("svg.board-shape-face");
    if(!face)return;
    const outer=outerOf(face);if(!outer)return;
    const style=normalize(raw);
    const props=["fill","fill-opacity","stroke","stroke-opacity","stroke-width","stroke-linejoin","stroke-dasharray","stroke-linecap"];
    let meta=source.get(face);
    if(!meta){meta={paths:new Map(),originalD:outer.getAttribute("d"),originalRx:outer.getAttribute("rx"),id:"noteebox-shape-fill-"+(++paintId)};source.set(face,meta);}
    const restore=(prop,el,value)=>{if(value==null)el.removeAttribute(prop);else el.setAttribute(prop,value);};
    for(const node of [...face.children].filter(x=>x!==meta.defs)) {
      if(!meta.paths.has(node))meta.paths.set(node,Object.fromEntries(props.map(k=>[k,node.style.getPropertyValue(k)])));
      const previous=meta.paths.get(node);
      for(const k of props){if(previous[k])node.style.setProperty(k,previous[k]);else node.style.removeProperty(k);}
    }
    meta.defs?.remove();meta.defs=null;
    restore("d",outer,meta.originalD);restore("rx",outer,meta.originalRx);
    face.classList.remove("nb-shape-flip-x","nb-shape-flip-y","nb-shape-shadow");
    container.removeAttribute("data-shape-styled");
    container.style.removeProperty("--nb-shape-ink");
    if(!style)return;
    container.setAttribute("data-shape-styled","");
    if(style.fillMode!=="none"&&style.fillOpacity>=60)container.style.setProperty("--nb-shape-ink",foreground(style.fill));
    let fill=style.fillMode==="none"?"none":style.fill;
    if(style.fillMode==="gradient"){
      const gradient=svg("linearGradient",{id:meta.id,x1:"0%",y1:"0%",x2:"100%",y2:"100%"});
      gradient.append(svg("stop",{offset:"0%","stop-color":style.fill}),svg("stop",{offset:"100%","stop-color":style.fill2}));
      const defs=svg("defs");defs.append(gradient);face.prepend(defs);meta.defs=defs;
      fill="url(#"+meta.id+")";
    }
    const parts=[...face.children].filter(x=>x!==meta.defs);
    const dash=style.strokeStyle==="dash"?Math.max(4,style.strokeWidth*3)+" "+Math.max(3,style.strokeWidth*2):
      style.strokeStyle==="dot"?".1 "+Math.max(3,style.strokeWidth*2.7):"none";
    for(const p of parts){
      p.style.fill=p===outer?fill:"none";p.style.fillOpacity=String(style.fillOpacity/100);
      p.style.stroke=style.stroke;p.style.strokeWidth=style.strokeWidth+"px";p.style.strokeOpacity=String(style.strokeOpacity/100);
      p.style.strokeDasharray=dash;p.style.strokeLinecap=style.strokeStyle==="dot"?"round":"butt";
      p.style.strokeLinejoin=style.corner?"round":"miter";
    }
    if(style.corner&&meta.originalD){
      const shape=container.dataset.shape;
      if(["rectangle","process","square","rounded","container"].includes(shape))outer.setAttribute("d",roundRect(style.corner*.6));
      else outer.setAttribute("d",roundedPolygon(meta.originalD,style.corner*.45));
    }else if(style.corner&&outer.localName==="rect")outer.setAttribute("rx",String(style.corner*.6));
    face.classList.toggle("nb-shape-shadow",style.shadow);
    face.classList.toggle("nb-shape-flip-x",style.flipX);
    face.classList.toggle("nb-shape-flip-y",style.flipY);
  }

  function mount(host,{lang,commit}) {
    const t=trans[String(lang||document.documentElement.lang).toLowerCase().startsWith("ru")?"ru":"en"];
    const dialog=text("dialog",null,"nb-shape-dialog");dialog.setAttribute("aria-label",t.title);host.append(dialog);
    let modalCard;
    function close(){if(dialog.open)dialog.close();modalCard=null;}
    function chooser(values,value){
      const el=text("select");for(const v of values)el.append(new Option(t[v],v));el.value=value;return el;
    }
    function field(name,node) {
      const row=text("label",null,"nb-shape-field");row.append(text("span",name),node);return row;
    }
    function button(title,fn,cls) {
      const el=text("button",title,"nb-shape-button "+(cls||""));el.type="button"; el.addEventListener("click",fn);return el;
    }
    function numeric(value,min,max) {
      const input=text("input");input.type="number";input.min=String(min);input.max=String(max);input.step="1";input.required=true;
      input.value=String(value);return input;
    }
    function checkbox(initial) {const el=text("input");el.type="checkbox";el.checked=initial;return el;}
    function colorsFor(label,initial) {
      const block=text("div",null,"nb-shape-colors");
      const hex=text("input");hex.type="text";hex.value=initial;hex.maxLength=32;hex.required=true;hex.spellcheck=false;hex.placeholder="#7aa4ff";
      const palette=text("input");palette.type="color";palette.value=initial;palette.setAttribute("aria-label",label+" (HEX)");
      const line=field(label,hex);
      function validate(){
        const c=color(hex.value);hex.setCustomValidity(!hex.disabled&&!c?t.styleError:"");
        if(c)palette.value=c;
      }
      hex.addEventListener("input",validate);
      palette.addEventListener("input",()=>{hex.value=palette.value;validate();});
      block.append(line,palette);
      return {block,hex,palette,validate,enabled(v){block.hidden=!v;hex.disabled=palette.disabled=!v;validate();}};
    }
    function open(card) {
      if(!card||typeof card.id!=="string"||!card.shape||["sticky","text","image","symbol"].includes(card.shape))return false;
      close();modalCard=card.id;
      const base=normalize(card.shapeStyle??card.style)??{...standard,fill:color(card.color)||colors[card.color]||standard.fill};
      const kind=chooser(modes,base.fillMode), style=chooser(strokes,base.strokeStyle);
      const first=colorsFor(t.first,base.fill), second=colorsFor(t.second,base.fill2), borderColor=colorsFor(t.strokeColor,base.stroke);
      const opacity=numeric(base.fillOpacity,0,100), strokeOpacity=numeric(base.strokeOpacity,0,100), width=numeric(base.strokeWidth,0,20), corner=numeric(base.corner,0,80);
      const shadow=checkbox(base.shadow), flipX=checkbox(base.flipX),flipY=checkbox(base.flipY);
      const f=text("form",null,"nb-shape-form"), title=text("h3",t.title), body=text("div",null,"nb-shape-body"), tools=text("div",null,"nb-shape-tooling");
      const pane=text("figure",null,"nb-shape-preview"), preview=text("div",null,"nb-shape-art");
      preview.dataset.shape=card.shape;preview.setAttribute("role","img");preview.setAttribute("aria-label",t.preview);
      const face=window.NoteeBoxGeometry?.shapeFace(card.shape)??svg("svg",{class:"board-shape-face",viewBox:"0 0 100 100",preserveAspectRatio:"none"});
      if(!face.childNodes.length)face.append(svg("path",{d:"M0,0L100,0L100,100L0,100Z"}));preview.append(face);pane.append(preview);
      const fillGroup=text("fieldset",null,"nb-shape-fields"), strokeGroup=text("fieldset",null,"nb-shape-fields"), spread=text("div",null,"nb-shape-switches");
      fillGroup.append(text("legend",t.fill),field(t.fill,kind),first.block,second.block,field(t.opacity,opacity));
      strokeGroup.append(text("legend",t.stroke),borderColor.block,field(t.strokeStyle,style),field(t.strokeWidth,width),field(t.strokeOpacity,strokeOpacity),field(t.corner,corner));
      spread.append(field(t.shadow,shadow),field(t.flipX,flipX),field(t.flipY,flipY));
      tools.append(fillGroup,strokeGroup,spread,text("p",t.help,"nb-shape-help"));
      body.append(pane,tools);
      const error=text("p",null,"nb-shape-error");error.hidden=true;error.setAttribute("role","alert");
      const footer=text("footer",null,"nb-shape-footer"), save=text("button",t.save,"nb-shape-button nb-shape-primary");save.type="submit";
      function persist(payload){
        if(!modalCard||commit(modalCard,payload)===false){error.textContent=t.notSaved;error.hidden=false;return;}
        close();
      }
      footer.append(button(t.reset,()=>persist(null),"nb-shape-reset"),button(t.cancel,close),save);
      function read(){
        return normalize({fill:color(first.hex.value)||base.fill,fill2:color(second.hex.value)||base.fill2,fillMode:kind.value,
          fillOpacity:opacity.valueAsNumber,stroke:color(borderColor.hex.value)||base.stroke,strokeWidth:width.valueAsNumber,
          strokeOpacity:strokeOpacity.valueAsNumber,strokeStyle:style.value,corner:corner.valueAsNumber,shadow:shadow.checked,flipX:flipX.checked,flipY:flipY.checked});
      }
      function draw(){
        first.enabled(kind.value!=="none");second.enabled(kind.value==="gradient");
        opacity.disabled=kind.value==="none";opacity.closest("label").hidden=opacity.disabled;
        error.hidden=true;paint(preview,read());
      }
      f.addEventListener("input",draw);f.addEventListener("change",draw);
      f.addEventListener("submit",event=>{
        event.preventDefault();
        [first,second,borderColor].forEach(c=>c.validate());
        if(!f.reportValidity())return;
        persist(read());
      });
      f.append(title,body,error,footer);dialog.replaceChildren(f);
      draw();dialog.showModal();kind.focus();return true;
    }
    dialog.addEventListener("cancel",()=>{modalCard=null;});
    return {open,close};
  }
  window.NoteeBoxShapeStyle=Object.freeze({mount,normalize,paint});
})();
