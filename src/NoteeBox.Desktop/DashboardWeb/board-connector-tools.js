(() => {
"use strict";
const pathKinds=["line","elbow","curve","bezier","polyline"];
const markerPaths={
 arrow:["M1 1L9 5 1 9",false],solidArrow:["M0 1L9 5 0 9 2 5Z",true],
 triangle:["M1 1L9 5 1 9Z",false],solidTriangle:["M1 1L9 5 1 9Z",true],
 circle:["M9 5a4 4 0 1 0-8 0 4 4 0 1 0 8 0Z",false],
 square:["M1 1H9V9H1Z",false],diamond:["M1 5L5 1 9 5 5 9Z",false],
 solidDiamond:["M1 5L5 1 9 5 5 9Z",true],bar:["M8 1V9",false],
 uml:["M1 1L9 5 1 9Z M1 5H0",false],crow:["M9 1L2 5 9 9 M2 5H9 M1 1V9",false]
};
const defaults={kind:"line",color:"#63718b",width:2,opacity:1,dash:"solid",start:"none",end:"none",bend:0,labelPosition:.5,points:[]};
const inRange=(n,min,max)=>typeof n==="number"&&Number.isFinite(n)&&n>=min&&n<=max;
const point=p=>p&&inRange(p.x,-102000,102000)&&inRange(p.y,-102000,102000)?{x:p.x,y:p.y}:null;
const controlPoint=p=>p&&inRange(p.x,-100000,100000)&&inRange(p.y,-100000,100000);
const pair=p=>p.x+" "+p.y;
function marker(kind) {
 if(!Object.hasOwn(markerPaths,kind))return [];
 const [d,filled]=markerPaths[kind];
 return [{tag:"path",attrs:{d,fill:filled?"context-stroke":"none",stroke:"context-stroke","stroke-width":1,"stroke-linejoin":"round"}}];
}
function rounded(points,bend) {
 if(!points.length)return null;
 let d="M"+pair(points[0]);
 for(let i=1;i<points.length-1;i++){
  const a=points[i-1],b=points[i],c=points[i+1];
  const l=Math.hypot(a.x-b.x,a.y-b.y),r=Math.hypot(c.x-b.x,c.y-b.y);
  if(!bend||!l||!r){d+=" L"+pair(b);continue;}
  const radius=Math.min(bend,l/2,r/2);
  const towards=(p,len)=>({x:b.x+(p.x-b.x)*radius/len,y:b.y+(p.y-b.y)*radius/len});
  d+=" L"+pair(towards(a,l))+" Q"+pair(b)+" "+pair(towards(c,r));
 }
 return d+" L"+pair(points.at(-1));
}
function path(route,style={}) {
 if(!route||!style||!pathKinds.includes(style.kind??"line"))return null;
 const a=point(route.start??{x:route.x1,y:route.y1});
 const b=point(route.end??{x:route.x2,y:route.y2});
 const points=style.points??[];
 if(!a||!b||!Array.isArray(points)||points.length>32||!points.every(controlPoint))return null;
 const bend=inRange(style.bend,0,40)?style.bend:0, kind=style.kind??"line";
 const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
 if(kind==="line")return "M"+pair(a)+" L"+pair(b);
 if(kind==="polyline")return rounded([a,...points,b],bend);
 if(kind==="elbow"){
  let line=[a];
  if(!points.length){
   line.push(...(Math.abs(b.x-a.x)>=Math.abs(b.y-a.y)?[{x,y:a.y},{x,y:b.y}]:[{x:a.x,y},{x:b.x,y}]),b);
  }else{
   for(const to of [...points,b]){
    const from=line.at(-1);
    if(from.x!==to.x&&from.y!==to.y)line.push({x:to.x,y:from.y});
    line.push(to);
   }
  }
  return rounded(line.filter((p,i)=>!i||p.x!==line[i-1].x||p.y!==line[i-1].y),bend);
 }
 if(kind==="curve"){
  const c=points[0]??{x:x-(b.y-a.y)*.18,y:y+(b.x-a.x)*.18};
  return "M"+pair(a)+" Q"+pair(c)+" "+pair(b);
 }
 const c=points[0]??{x,y:a.y},e=points[1]??{x,y:b.y};
 return "M"+pair(a)+" C"+pair(c)+" "+pair(e)+" "+pair(b);
}
function mount(host,api){
 const t=(en,ru)=>api.lang==="ru"?ru:en;
 const s=(tag,label="")=>{const el=document.createElement(tag);el.textContent=label;return el;};
 const button=(label,fn)=>{const b=s("button",label);b.type="button";b.onclick=fn;return b;};
 const dialog=s("dialog"), form=s("div"),status=s("p"), caption=t("Connector style","Стиль соединения");
 dialog.className="board-connector-tools";dialog.setAttribute("aria-label",caption);status.role="status";
 const close=()=>dialog.close();
 let edge;
 const f={};
 function field(key,label,tag="input",attrs={},options=[]){
  const row=s("label",label),el=s(tag);Object.assign(el,attrs);el.setAttribute("aria-label",label);
  for(const [v,title] of options){const o=s("option",title);o.value=v;el.append(o);}
  row.append(el);form.append(row);f[key]=el;
 }
 const opts=(ids,names)=>ids.map((k,i)=>[k,names[i]]);
 field("kind",t("Route","Маршрут"),"select",{},opts(pathKinds,[t("Straight","Прямая"),t("Right angle","Ортогональная"),t("Curve","Кривая"),t("Bézier","Безье"),t("Polyline","Ломаная")]));
 field("color",t("Color","Цвет"),"input",{type:"color"});
 for(const [key,label,max,step,min] of [["width",t("Width","Толщина"),20,1,1],["opacity",t("Opacity","Непрозрачность"),1,.05,0],["bend",t("Corner radius","Радиус углов"),40,1,0],["labelPosition",t("Label position (0–1)","Положение подписи (0–1)"),1,.05,0]])field(key,label,"input",{type:"number",min,max,step});
 field("dash",t("Stroke pattern","Стиль штриха"),"select",{},opts(["solid","dash","dot"],[t("Solid","Сплошной"),t("Dashed","Пунктир"),t("Dotted","Точечный")]));
 const endings=["none",...Object.keys(markerPaths)];
 const ends=opts(endings,[t("None","Нет"),t("Open arrow","Открытая стрелка"),t("Filled arrow","Закрашенная стрелка"),t("Open triangle","Треугольник"),t("Filled triangle","Закрашенный треугольник"),t("Circle","Круг"),t("Square","Квадрат"),t("Diamond","Ромб"),t("Filled diamond","Закрашенный ромб"),t("Bar","Черта"),"UML","ERD Crow’s Foot"]);
 field("start",t("Start","Начало"),"select",{},ends);
 field("end",t("End","Окончание"),"select",{},ends);
 field("label",t("Label","Подпись"),"input",{maxLength:80});
 field("points",t("Control points (X Y, one pair per line)","Точки (X Y, одна пара на строку)"),"textarea",{rows:4,maxLength:900});
 const hint=s("small",t("Curve uses the first point, Bézier the first two; polyline and right angle use all points.","Кривая использует первую точку, Безье первые две; ломаная и ортогональная линии используют все точки."));
 const tools=s("div");tools.append(button(t("Save","Сохранить"),()=>{
  if(!edge)return;
  const raw=f.points.value.trim();
  const points=raw?raw.split(/\r?\n/).map(line=>{
   const tokens=line.trim().split(/[ ,;]+/);
   if(tokens.length!==2||tokens.some(x=>x===""))return null;
   return {x:Number(tokens[0]),y:Number(tokens[1])};
  }):[];
  const style={kind:f.kind.value,color:f.color.value,width:Number(f.width.value),opacity:Number(f.opacity.value),dash:f.dash.value,start:f.start.value,end:f.end.value,
   bend:Number(f.bend.value),labelPosition:Number(f.labelPosition.value),points};
  const numerical=f.width.value&&f.opacity.value&&f.bend.value&&f.labelPosition.value;
  if(!numerical||points.length>32||!points.every(controlPoint)||!inRange(style.width,1,20)||!inRange(style.opacity,0,1)||!inRange(style.bend,0,40)||!inRange(style.labelPosition,0,1)){
    status.textContent=t("Check number ranges and point format.","Проверьте диапазоны чисел и формат точек.");return;
  }
  if(api.commit(edge.from,edge.to,{label:f.label.value.trim()||null,style})===false){
   status.textContent=t("Could not save this connector.","Не удалось сохранить соединение.");return;
  }
  close();
 }),button(t("Close","Закрыть"),close));
 dialog.append(s("h2",caption),form,hint,status,tools);host.append(dialog);
 return {open(item){
  edge=item;const legacy={...defaults,kind:item.elbow?"elbow":"line",end:item.directed?"solidArrow":"none"},style={...legacy,...item.style};
  for(const key of Object.keys(defaults))if(key!=="points") f[key].value=style[key];
  f.points.value=(style.points??[]).map(pair).join("\n");f.label.value=item.label??"";
  status.textContent="";if(!dialog.open)dialog.showModal();
 },close};
}
// Clipboard JSON is untrusted. Keep only the fields accepted by the board store.
function copyStyle(style,offset) {
  const end=value=>value==="none" || typeof value==="string" && Object.hasOwn(markerPaths,value);
  if(!style || !pathKinds.includes(style.kind) || typeof style.color!=="string" || !/^#[0-9a-f]{6}$/i.test(style.color)
    || !inRange(style.width,1,20) || !inRange(style.opacity,0,1) || !["solid","dash","dot"].includes(style.dash)
    || !end(style.start) || !end(style.end) || !inRange(style.bend,0,40) || !inRange(style.labelPosition,0,1)
    || !Array.isArray(style.points) || style.points.length>32 || !style.points.every(controlPoint)) return null;
  const clamp=value=>Math.max(-100000,Math.min(100000,value));
  const {kind,color,width,opacity,dash,start,end:tip,bend,labelPosition}=style;
  const points=style.points.map(p=>({x:clamp(p.x+offset.x),y:clamp(p.y+offset.y)}));
  return {kind,color,width,opacity,dash,start,end:tip,bend,labelPosition,points};
}

// Cache by edge identity and endpoint geometry, including the temporary drag preview.
// Replacing a style or restoring history invalidates just the affected SVG groups.
function createRenderer(surface,{svg,route,isLocked,isLayerHidden,open}) {
  const head=svg("marker",{id:"board-edge-head",viewBox:"0 0 10 10",refX:9,refY:5,markerWidth:6,markerHeight:6,orient:"auto"});
  head.append(svg("path",{d:"M0 0 L10 5 L0 10 z",class:"board-arrowhead"}));
  const defs=svg("defs");
  defs.append(head);
  surface.append(defs);
  const cache=new Map();
  const geometry=c=>[c.x,c.y,c.width,c.height,c.rotation,c.shape].join(",");
  function paint(group,edge,route,editable,animate) {
    const {x1,y1,x2,y2,d,labelX,labelY}=route;
    const style=edge.style;
    const styledPath=style && path(route,style);
    const line=styledPath ? svg("path",{d:styledPath,class:"board-elbow-line"}) : d ? svg("path",{d,class:"board-elbow-line"}) : svg("line",{x1,y1,x2,y2});
    if(style){
      Object.assign(line.style,{stroke:style.color,strokeWidth:String(style.width),opacity:String(style.opacity),fill:"none",strokeDasharray:style.dash==="dash"?"7 5":style.dash==="dot"?"1 4":"none",strokeLinecap:"round"});
      for(const [which,kind] of [["start",style.start],["end",style.end]]) if(kind!=="none"){
        const headId="board-style-head-"+kind;
        if(!defs.querySelector("#"+headId)){
          const head=svg("marker",{id:headId,viewBox:"0 0 10 10",refX:9,refY:5,markerWidth:6,markerHeight:6,orient:"auto-start-reverse"});
          for(const spec of marker(kind))head.append(svg(spec.tag,spec.attrs)); defs.append(head);
        }
        line.setAttribute("marker-"+which,"url(#"+headId+")");
      }
    } else if (edge.directed) line.setAttribute("marker-end","url(#board-edge-head)");
    group.append(line);
    if (animate) {
      line.setAttribute("pathLength","1");
      line.animate([{strokeDasharray:"1 1",strokeDashoffset:1},{strokeDasharray:"1 1",strokeDashoffset:0}],
        {duration:230,easing:"cubic-bezier(.22,.8,.36,1)"});
    }
    let lx=labelX,ly=labelY;
    if(styledPath && edge.label){try{const p=line.getPointAtLength(line.getTotalLength()*style.labelPosition);if(Number.isFinite(p.x)&&Number.isFinite(p.y)){lx=p.x;ly=p.y;}}catch{}}
    if(editable){
      const hit=(styledPath||d)?svg("path",{d:styledPath||d}):svg("line",{x1,y1,x2,y2});
      hit.setAttribute("class","board-edge-interaction");hit.setAttribute("tabindex","0");hit.setAttribute("role","button");
      hit.setAttribute("aria-label",edge.label || (document.documentElement.lang==="ru"?"Настроить соединение":"Edit connection"));
      hit.addEventListener("dblclick",e=>{e.stopPropagation();open(edge);});
      hit.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.stopPropagation();e.preventDefault();open(edge);}});
      group.append(hit);
    }
    if (edge.label) {
      const label = svg("text",{x:lx,y:ly-6,class:"board-edge-label","text-anchor":"middle"});
      label.textContent=edge.label; group.append(label);
    }
  }
  return (cards,connections,preview,newEdge)=>{
    const nodes=new Map(cards.map(c=>[c.id,preview?.get(c.id)??c]));
    const keep=new Set();
    for(const edge of connections) {
      const from=nodes.get(edge.from),to=nodes.get(edge.to);
      if(!from || !to || isLayerHidden(edge.from) || isLayerHidden(edge.to)) continue;
      const editable=!isLocked(edge.from) && !isLocked(edge.to);
      const signature=[geometry(from),geometry(to),edge.elbow,edge.directed,editable,edge.label].join("|");
      const previous=cache.get(edge);
      if(previous?.signature===signature && previous.style===edge.style) {
        keep.add(edge);
        continue;
      }
      const line=route(from,to,edge.elbow);
      if(!line) continue;
      const group=svg("g");
      paint(group,edge,line,editable,edge===newEdge);
      if(previous) previous.group.replaceWith(group);
      else surface.append(group);
      keep.add(edge);
      cache.set(edge,{signature,style:edge.style,group});
    }
    for(const [edge,entry] of cache) if(!keep.has(edge)){
      entry.group.remove();
      cache.delete(edge);
    }
  };
}
window.NoteeBoxConnectorTools={mount,path,marker,copyStyle,createRenderer};
})();