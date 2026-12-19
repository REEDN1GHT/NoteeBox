/* Board-space geometry. Persistent mutations only happen when a gesture commits. */
(() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const defaults = { width: 212, height: 154 }, previews = new WeakMap(), outlines = new Map();
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const finite = (n, fallback) => Number.isFinite(n) ? n : fallback;
  const canonical = deg => ((Math.round(deg) % 360 + 540) % 360) - 180;
  const rotated = (x,y,deg) => {
    const t=deg*Math.PI/180, c=Math.cos(t), s=Math.sin(t);
    return {x:x*c-y*s,y:x*s+y*c};
  };
  const path = points => "M"+points.map(p=>p.join(",")).join("L")+"Z";
  const rect = [[0,0],[100,0],[100,100],[0,100]];
  const star = Array.from({length:10},(_,i) => {
    const t=(i*36-90)*Math.PI/180,r=i%2 ? 22 : 50;
    return [50+r*Math.cos(t),50+r*Math.sin(t)];
  });
  const ellipse = "M0 50A50 50 0 1 1 100 50A50 50 0 1 1 0 50Z";
  const pill = "M25 0H75C108 0 108 100 75 100H25C-8 100 -8 0 25 0Z";
  const cloud = "M17 86C-3 85 -5 59 10 54C5 36 17 24 31 28C38 5 63 7 70 27C90 19 103 34 95 51C110 70 94 89 79 86Z";
  const cylinder = "M1 17C1 -5 99 -5 99 17V83C99 105 1 105 1 83Z";
  const documentShape = "M1 2H99V84Q75 72 51 86Q24 103 1 91Z";
  const rightArrow = [[0,30],[63,30],[63,0],[100,50],[63,100],[63,70],[0,70]];
  const bracketLeft=[[4,2],[31,2],[31,12],[14,12],[14,88],[31,88],[31,98],[4,98]];
  const bracketRight=bracketLeft.map(([x,y])=>[100-x,y]);
  const ring=ellipse+" M24 50A26 26 0 1 1 76 50A26 26 0 1 1 24 50Z";
  // Names, silhouette and optional inner detailing. No user markup enters the drawing surface.
  const shapes = {
    rectangle:["Rectangle","Прямоугольник",rect],
    rounded:["Rounded rectangle","Скруглённый прямоугольник","M12 0H88Q100 0 100 12V88Q100 100 88 100H12Q0 100 0 88V12Q0 0 12 0Z"],
    square:["Square","Квадрат",rect],circle:["Circle","Круг",ellipse],ellipse:["Ellipse","Эллипс",ellipse],
    triangle:["Triangle","Треугольник",[[50,0],[100,100],[0,100]]],
    "equilateral-triangle":["Equilateral triangle","Равносторонний треугольник",[[50,0],[100,100],[0,100]]],
    "isosceles-triangle":["Isosceles triangle","Равнобедренный треугольник",[[50,0],[86,100],[14,100]]],
    "right-triangle":["Right triangle","Прямоугольный треугольник",[[0,0],[100,100],[0,100]]],
    diamond:["Diamond","Ромб",[[50,0],[100,50],[50,100],[0,50]]],
    trapezoid:["Trapezoid","Трапеция",[[22,0],[78,0],[100,100],[0,100]]],
    parallelogram:["Parallelogram","Параллелограмм",[[20,0],[100,0],[80,100],[0,100]]],
    pentagon:["Pentagon","Пятиугольник",[[50,0],[100,38],[81,100],[19,100],[0,38]]],
    hexagon:["Hexagon","Шестиугольник",[[23,0],[77,0],[100,50],[77,100],[23,100],[0,50]]],
    octagon:["Octagon","Восьмиугольник",[[27,0],[73,0],[100,27],[100,73],[73,100],[27,100],[0,73],[0,27]]],
    star:["Star","Звезда",star],
    cross:["Cross","Крест",[[33,0],[67,0],[67,33],[100,33],[100,67],[67,67],[67,100],[33,100],[33,67],[0,67],[0,33],[33,33]]],
    arrow:["Right arrow","Стрелка вправо",rightArrow],
    "left-arrow":["Left arrow","Стрелка влево",rightArrow.map(([x,y])=>[100-x,y])],
    "up-arrow":["Up arrow","Стрелка вверх",rightArrow.map(([x,y])=>[y,100-x])],
    "down-arrow":["Down arrow","Стрелка вниз",rightArrow.map(([x,y])=>[100-y,x])],
    "curved-arrow":["Curved arrow","Изогнутая стрелка","M3 62C20 39 42 27 68 27V11L98 43 68 75V57C43 56 24 68 11 89Z"],
    "circular-arrow":["Circular arrow","Круговая стрелка","M87 52A36 36 0 1 1 54 14V2L79 22 54 41V29A21 21 0 1 0 72 52Z"],
    "double-arrow":["Double arrow","Двунаправленная стрелка",[[0,50],[26,0],[26,28],[74,28],[74,0],[100,50],[74,100],[74,72],[26,72],[26,100]]],
    cloud:["Cloud","Облако",cloud],
    heart:["Heart","Сердце","M50 95C37 84 1 60 1 31C1 6 35 -7 50 19C65 -7 99 6 99 31C99 60 63 84 50 95Z"],
    cylinder:["Cylinder","Цилиндр",cylinder,"M1 17C1 39 99 39 99 17"],
    cone:["Cone","Конус","M50 4 97 82C97 103 3 103 3 82Z","M3 82C3 65 97 65 97 82"],
    cube:["Cube","Куб",[[1,21],[25,1],[99,1],[99,79],[75,99],[1,99]],"M1 21H75V99M75 21 99 1"],
    semicircle:["Semicircle","Полукруг","M1 95A49 90 0 0 1 99 95Z"],
    arc:["Arc","Дуга","M1 89C1 -17 99 -17 99 89L83 89C83 9 17 9 17 89Z"],
    ring:["Ring","Кольцо",ring],
    brackets:["Brackets","Скобки",path(bracketLeft)+path(bracketRight)],
    speech:["Speech bubble","Речевой пузырь","M10 1H90Q99 1 99 10V68Q99 78 90 78H45L22 99 26 78H10Q1 78 1 68V10Q1 1 10 1Z"],
    thought:["Thought bubble","Облако мыслей","M20 70C1 71 -2 52 9 44C5 29 18 18 32 21C40 2 62 2 71 17C89 12 101 27 94 39C109 54 93 71 81 69C74 83 54 84 43 75C32 81 22 77 20 70Z","M19 85a5 5 0 1 0 0 .1M9 96a3 3 0 1 0 0 .1"],
    callout:["Callout","Выноска","M5 8H95V69H49L18 95 26 69H5Z"],
    document:["Document","Документ",documentShape],
    folder:["Folder","Папка","M2 14H40L48 25H98V90H2Z","M2 34H98"],
    documents:["Multiple documents","Множество документов","M1 18H9V10H17V2H99V78Q94 76 90 76V85Q86 83 82 83V92Q64 82 43 92Q22 103 1 95Z","M1 18H82V92M9 10H90V85"],
    database:["Database","База данных",cylinder,"M1 17C1 39 99 39 99 17M1 41C1 63 99 63 99 41M1 65C1 87 99 87 99 65"],
    container:["Container","Контейнер",rect,"M0 21H100"],
    divider:["Divider","Разделитель",[[0,48],[100,48],[100,52],[0,52]]]
  };
  const shapeKinds=Object.freeze(Object.keys(shapes));
  const lookup = kind => kind === "process" ? shapes.rectangle : kind === "decision" ? shapes.diamond
    : kind === "terminal" ? ["Start/end","Начало/конец",pill] : Object.hasOwn(shapes,kind) ? shapes[kind] : null;
  const shapeName = (kind,lang) => lookup(kind)?.[lang==="ru" ? 1 : 0] ?? "";
  const dOf = raw => Array.isArray(raw) ? path(raw) : raw;
  function shapeFace(kind) {
    const shape=lookup(kind); if (!shape) return null;
    const face=document.createElementNS(NS,"svg");
    face.setAttribute("class","board-shape-face"); face.setAttribute("viewBox","0 0 100 100");
    face.setAttribute("preserveAspectRatio","none"); face.setAttribute("aria-hidden","true");
    const outer=document.createElementNS(NS,"path");
    outer.setAttribute("d",dOf(shape[2])); outer.setAttribute("fill-rule","evenodd");
    outer.setAttribute("vector-effect","non-scaling-stroke"); face.append(outer);
    if(shape[3]) {
      const detail=document.createElementNS(NS,"path");
      detail.setAttribute("d",shape[3]); detail.setAttribute("fill","none"); detail.setAttribute("vector-effect","non-scaling-stroke"); face.append(detail);
    }
    return face;
  }
  function box(card) {
    const raw=previews.get(card) ?? card;
    const preferredWidth=card.shape==="equilateral-triangle"?Math.round(defaults.height*2/Math.sqrt(3)):defaults.width;
    const width=clamp(finite(raw.width,preferredWidth),64,4000),height=clamp(finite(raw.height,defaults.height),44,4000);
    const x=finite(raw.x,0),y=finite(raw.y,0),rotation=canonical(finite(raw.rotation,0));
    return {x,y,width,height,rotation,cx:x+width/2,cy:y+height/2};
  }
  function corners(card) {
    const b=box(card);
    return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
      const v=rotated(i*b.width/2,j*b.height/2,b.rotation);
      return {x:b.cx+v.x,y:b.cy+v.y};
    });
  }
  function bounds(card) {
    const pts=corners(card),xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
    return {x:Math.min(...xs),y:Math.min(...ys),right:Math.max(...xs),bottom:Math.max(...ys)};
  }
  // Separating-axis test, so a marquee in the empty corner of a rotated AABB is not a hit.
  function intersects(card,rect) {
    const q=corners(card), r=[{x:rect.x,y:rect.y},{x:rect.right,y:rect.y},{x:rect.right,y:rect.bottom},{x:rect.x,y:rect.bottom}];
    const axes=[{x:1,y:0},{x:0,y:1},{x:q[1].x-q[0].x,y:q[1].y-q[0].y},{x:q[3].x-q[0].x,y:q[3].y-q[0].y}];
    return axes.every(a=>{
      const project=p=>a.x*p.x+a.y*p.y,l=q.map(project),h=r.map(project);
      return Math.max(...l)>=Math.min(...h) && Math.max(...h)>=Math.min(...l);
    });
  }
  function outline(kind) {
    const k=lookup(kind); if(!k) return rect;
    if(Array.isArray(k[2])) return k[2];
    if(outlines.has(kind)) return outlines.get(kind);
    // Flatten a trusted local catalog path once, not every pointermove.
    if(typeof document === "undefined") return rect;
    const node=shapeFace(kind).firstChild,len=node.getTotalLength(),pts=[];
    for(let i=0;i<96;i++) {const p=node.getPointAtLength(len*i/96);pts.push([p.x,p.y]);}
    if(!len) return rect;
    outlines.set(kind,pts);return pts;
  }
  function anchor(card,dx,dy) {
    const b=box(card),v=rotated(dx,dy,-b.rotation);
    if(!dx&&!dy) return {x:b.cx,y:b.cy};
    const ux=v.x*100/b.width*(card.shapeStyle?.flipX?-1:1),uy=v.y*100/b.height*(card.shapeStyle?.flipY?-1:1);
    let hit=Infinity;
    // A ring connects at the outside silhouette, not the inner cutout.
    if(card.shape==="ellipse"||card.shape==="circle"||card.shape==="ring") hit=50/Math.hypot(ux,uy);
    else {
      const compound=card.shape==="brackets", outlines=compound?[bracketLeft,bracketRight]:[outline(card.shape)];
      if(compound)hit=-Infinity;
      for(const pts of outlines)for(let i=0;i<pts.length;i++) {
        const [px,py]=pts[i],[qx,qy]=pts[(i+1)%pts.length],sx=qx-px,sy=qy-py;
        const cross=ux*sy-uy*sx;if(Math.abs(cross)<1e-10)continue;
        const ax=px-50,ay=py-50,t=(ax*sy-ay*sx)/cross,k=(ax*uy-ay*ux)/cross;
        if(t>1e-8 && k>=-1e-8 && k<=1+1e-8) hit=compound?Math.max(hit,t):Math.min(hit,t);
      }
    }
    if(!Number.isFinite(hit)) hit=50/Math.max(Math.abs(ux),Math.abs(uy));
    return {x:b.cx+dx*hit,y:b.cy+dy*hit};
  }
  function route(from,to,elbow=false) {
    const a=box(from), b=box(to),dx=b.cx-a.cx,dy=b.cy-a.cy;if(!dx&&!dy)return null;
    let start=anchor(from,dx,dy),end=anchor(to,-dx,-dy),d=null;
    if(elbow) {
      const l=bounds(from),r=bounds(to);
      const gapX=dx>=0 ? r.x-l.right : l.x-r.right,gapY=dy>=0 ? r.y-l.bottom : l.y-r.bottom;
      if(gapX>=gapY && gapX>0) {
        start=anchor(from,Math.sign(dx),0);end=anchor(to,-Math.sign(dx),0);
        const mid=(start.x+end.x)/2;
        d="M"+start.x+" "+start.y+" H"+mid+" V"+end.y+" H"+end.x;
      } else if(gapY>0) {
        start=anchor(from,0,Math.sign(dy));end=anchor(to,0,-Math.sign(dy));
        const mid=(start.y+end.y)/2;
        d="M"+start.x+" "+start.y+" V"+mid+" H"+end.x+" V"+end.y;
      }
    }
    return {x1:start.x,y1:start.y,x2:end.x,y2:end.y,d,labelX:(start.x+end.x)/2,labelY:(start.y+end.y)/2};
  }
  function paint(node,card) {
    const b=box(card);
    node.style.width=b.width+"px";node.style.height=b.height+"px";
    node.style.transform="translate("+b.x+"px,"+b.y+"px) rotate("+b.rotation+"deg)";
    node.style.transformOrigin="50% 50%";
    node.style.setProperty("--card-w",b.width+"px");node.style.setProperty("--card-h",b.height+"px");
  }
  function resize(start,dx,dy,proportional) {
    const delta=rotated(dx,dy,-start.rotation),w=start.width,h=start.height;
    let width,height;
    if(proportional) {
      const scale=clamp(1+(w*delta.x+h*delta.y)/(w*w+h*h),Math.max(64/w,44/h),Math.min(4000/w,4000/h));
      width=Math.round(w*scale);height=Math.round(h*scale);
    } else {
      width=clamp(Math.round(w+delta.x),64,4000);height=clamp(Math.round(h+delta.y),44,4000);
    }
    const half=rotated((width-w)/2,(height-h)/2,start.rotation);
    return {x:clamp(Math.round((start.cx+half.x-width/2)*1000)/1000,-100000,100000),
      y:clamp(Math.round((start.cy+half.y-height/2)*1000)/1000,-100000,100000),width,height,rotation:start.rotation};
  }
  const different=(a,b)=>a.x!==b.x||a.y!==b.y||a.width!==b.width||a.height!==b.height||a.rotation!==b.rotation;
  const arrowKeys={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  function attach(node,card,{canEdit,point,onPaint,onCommit}) {
    const ru=document.documentElement.lang==="ru";
    for(const mode of ["resize","rotate"]) {
      const grip=document.createElement("button"), rotation=mode==="rotate";
      grip.type="button";grip.className="board-transform-grip board-transform-"+mode;
      const hint=rotation
        ? (ru ? "Поворот. Стрелки: 1°, Shift: 15°." : "Rotate. Arrows: 1°, Shift: 15°.")
        : (ru ? "Размер. Стрелки: 1, Shift: 10. Удерживайте Shift при перетаскивании для сохранения пропорций." : "Resize. Arrows: 1, Shift: 10. Hold Shift while dragging to preserve proportions.");
      grip.title=hint;grip.setAttribute("aria-label",hint);
      const glyph=document.createElementNS(NS,"svg"),p=document.createElementNS(NS,"path");
      glyph.setAttribute("viewBox","0 0 16 16");glyph.setAttribute("aria-hidden","true");
      p.setAttribute("d",rotation?"M3 8a5 5 0 1 1 2 4M2 4v4h4":"M3 12 12 3M5 3h7v7");glyph.append(p);grip.append(glyph);node.append(grip);
      let drag;
      const constrained=()=>card.shape==="square"||card.shape==="circle";
      const apply=(s,next)=>{
        if(!different(s,next))return false;
        for(const key of ["x","y","width","height","rotation"])card[key]=next[key];
        return true;
      };
      const compute=e=>{
        const pt=point(e), base=drag.base,initial=drag.start;
        if(!rotation)return resize(base,pt.x-initial.x,pt.y-initial.y,e.shiftKey||constrained());
        // The hand starts on the handle, not on an assumed radial reference.
        const deg=Math.atan2(pt.y-base.cy,pt.x-base.cx)-Math.atan2(initial.y-base.cy,initial.x-base.cx);
        let angle=base.rotation+deg*180/Math.PI;if(e.shiftKey)angle=Math.round(angle/15)*15;
        return {...base,rotation:canonical(angle)};
      };
      grip.addEventListener("pointerdown",e=>{
        if(e.button!==0 || !canEdit() || drag)return;
        e.preventDefault();e.stopPropagation();grip.focus({preventScroll:true});
        drag={id:e.pointerId,base:box(card),start:point(e)};grip.setPointerCapture(e.pointerId);
      });
      grip.addEventListener("pointermove",e=>{
        if(drag?.id!==e.pointerId || !canEdit())return;
        previews.set(card,compute(e));onPaint();
      });
      const stop=(e,commit)=>{
        if(!drag || (e.pointerId!==undefined && drag.id!==e.pointerId))return;
        const current=drag, next=commit&&canEdit()?compute(e):null;
        drag=null;previews.delete(card);
        if(grip.hasPointerCapture(current.id))grip.releasePointerCapture(current.id);
        const edited=next&&apply(current.base,next);onPaint();if(edited)onCommit();
      };
      grip.addEventListener("pointerup",e=>stop(e,true));
      for(const type of ["pointercancel","lostpointercapture"])grip.addEventListener(type,e=>stop(e,false));
      grip.addEventListener("click",e=>e.stopPropagation());
      grip.addEventListener("keydown",e=>{
        if(e.key==="Escape"&&drag){e.preventDefault();e.stopPropagation();stop(e,false);return;}
        const step=arrowKeys[e.key];if(!step||!canEdit()||drag||e.ctrlKey||e.metaKey||e.altKey)return;
        e.preventDefault();e.stopPropagation();
        const b=box(card), n=e.shiftKey?10:1;
        const v=rotated(step[0]*n,step[1]*n,b.rotation);
        const next=rotation ? {...b,rotation:canonical(b.rotation+(step[0]+step[1])*(e.shiftKey?15:1))} :
          resize(b,v.x,v.y,constrained());
        if(apply(b,next)){onPaint();onCommit();}
      });
    }
  }
  function shapePicker(host,choose) {
    const ru=document.documentElement.lang==="ru",lang=ru?"ru":"en";
    const dialog=document.createElement("dialog");dialog.className="board-shape-picker";
    dialog.setAttribute("aria-label",ru?"Библиотека фигур":"Shape library");
    const header=document.createElement("header"),title=document.createElement("h2"),close=document.createElement("button");
    title.textContent=ru?"Фигуры":"Shapes";close.type="button";close.className="board-icon";close.textContent="×";
    close.setAttribute("aria-label",ru?"Закрыть":"Close");close.addEventListener("click",()=>dialog.close());
    header.append(title,close);
    const filters=document.createElement("div");filters.className="board-shape-filters";
    const query=document.createElement("input"),filter=document.createElement("select"),list=document.createElement("div");
    query.type="search";query.className="board-color";query.placeholder=ru?"Поиск фигур":"Search shapes";query.setAttribute("aria-label",query.placeholder);
    filter.className="board-color";filter.setAttribute("aria-label",ru?"Категория фигур":"Shape category");
    for(const [id,en,ruLabel] of [["all","All shapes","Все фигуры"],["favorites","Favorites","Избранное"],["basic","Geometry","Геометрия"],["symbols","Symbols and arrows","Символы и стрелки"],["diagram","Diagrams","Диаграммы"]]){
      const opt=document.createElement("option");opt.value=id;opt.textContent=ru?ruLabel:en;filter.append(opt);
    }
    const category=kind=>["cylinder","cone","cube","document","documents","folder","database","container","divider"].includes(kind)?"diagram":
      kind.includes("arrow") || ["star","cross","cloud","heart","speech","thought","brackets","callout"].includes(kind)?"symbols":"basic";
    let favorites=new Set();
    try {const stored=JSON.parse(localStorage.getItem("noteebox.shape-favorites.v1"));if(Array.isArray(stored))favorites=new Set(stored.filter(a=>shapeKinds.includes(a)));}catch{/* optional preference */}
    list.className="board-shape-results";filters.append(query,filter);dialog.append(header,filters,list);host.append(dialog);
    function render() {
      list.replaceChildren();const term=query.value.trim().toLocaleLowerCase();
      for(const kind of shapeKinds){
        if(filter.value==="favorites"&&!favorites.has(kind))continue;
        if(!["all","favorites",category(kind)].includes(filter.value))continue;
        if(term && ![shapeName(kind,"en"),shapeName(kind,"ru"),kind].join(" ").toLocaleLowerCase().replaceAll("ё","е").includes(term.replaceAll("ё","е")))continue;
        const row=document.createElement("div"),select=document.createElement("button"),fav=document.createElement("button");
        row.className="board-shape-option";select.type="button";select.dataset.shapeKind=kind;
        select.className="board-button";const preview=shapeFace(kind);
        preview.setAttribute("class","board-shape-thumb");preview.setAttribute("viewBox","-4 -4 108 108");
        select.append(preview,document.createTextNode(shapeName(kind,lang)));
        select.addEventListener("click",()=>{dialog.close();choose(kind);});
        fav.type="button";fav.className="board-icon";fav.textContent=favorites.has(kind)?"★":"☆";
        fav.setAttribute("aria-pressed",String(favorites.has(kind)));
        fav.setAttribute("aria-label",(ru?"Избранное: ":"Favorite: ")+shapeName(kind,lang));
        fav.addEventListener("click",()=>{
          if(favorites.has(kind))favorites.delete(kind);else favorites.add(kind);
          try{localStorage.setItem("noteebox.shape-favorites.v1",JSON.stringify([...favorites]));}catch{/* optional preference */}
          render();(list.querySelector('[data-shape-kind="'+kind+'"]')?.nextElementSibling??filter).focus();
        });
        row.append(select,fav);list.append(row);
      }
      if(!list.children.length){const p=document.createElement("p");p.textContent=ru?"Фигуры не найдены":"No matching shapes";list.append(p);}
    }
    query.addEventListener("input",render);filter.addEventListener("change",render);
    dialog.addEventListener("click",e=>{if(e.target!==dialog)return;const b=dialog.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();});
    return ()=>{query.value="";filter.value="all";render();if(!dialog.open)dialog.showModal();query.focus();};
  }
  globalThis.NoteeBoxGeometry=Object.freeze({box,corners,bounds,intersects,anchor,route,paint,resize,attach,shapePicker,shapeFace,shapeName,shapeKinds});
})();
