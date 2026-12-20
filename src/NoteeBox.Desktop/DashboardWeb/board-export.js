/* Export an inert drawing from the board model, never a copy of the running page. */
(() => {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const INK = "#222c40", LINE = "#64748b", PAPER = "#ffffff";
  const FONT = "Segoe UI, Noto Sans, sans-serif";
  const pictureColors = new Map([
    ["paper", ["#ffffff", "#d7dce5"]], ["yellow", ["#fff3cc", "#d3be74"]], ["rose", ["#fae4e9", "#d5a5b1"]],
    ["mint", ["#e2f1e7", "#a4c5b0"]], ["lavender", ["#eee8fa", "#b7a9d8"]], ["blue", ["#e4eefb", "#a4b9d1"]],
  ]);
  const MAX_PNG_SIDE = 8192, MAX_PNG_PIXELS = 16_777_216;
  const fail = code => Object.assign(new Error(code), {code});
  const list = value => Array.isArray(value) ? value : [];
  const text = value => typeof value === "string" ? value.toWellFormed().replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "") : "";
  const hex = value => typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
  const number = value => Math.round(value * 1000) / 1000;
  const finite = value => Number.isFinite(value) && Math.abs(value) <= 1_000_000;
  const point = value => value && finite(value.x) && finite(value.y);
  let measure;
  let graphemes;

  function svg(name, attributes = {}, contents) {
    const node = document.createElementNS(NS, name);
    for (const [k,v] of Object.entries(attributes)) node.setAttribute(k, typeof v === "number" ? number(v) : v);
    if (contents !== undefined) node.textContent = text(contents);
    return node;
  }

  function contrastOn(color) {
    const rgb = color.slice(1).match(/../g).map(channel => {
      const c = parseInt(channel,16)/255;
      return c <= .04045 ? c / 12.92 : ((c+.055)/1.055)**2.4;
    });
    const luma = rgb[0]*.2126 + rgb[1]*.7152 + rgb[2]*.0722;
    return luma >= .32 ? "#171e2a" : "#ffffff";
  }

  function addText(parent, input, {x,y,width,height,fontSize = 14,align = "start",ink = INK, center = false, weight = 400, typography = null}) {
    const value = text(input);
    if (!value || width <= 0 || height <= 0) return;
    measure ??= document.createElement("canvas").getContext("2d");
    graphemes ??= typeof Intl.Segmenter === "function" ? new Intl.Segmenter(undefined,{granularity:"grapheme"}) : null;
    const glyphs = s => graphemes ? Array.from(graphemes.segment(s), item=>item.segment) : Array.from(s);
    const font=window.NoteeBoxTextStyle?.fontFamily?.[typography?.font] || FONT;
    if (measure) measure.font = (typography?.italic?"italic ":"")+weight+" "+fontSize+"px "+font;
    const fits = s => (measure?.measureText(s).width ?? s.length*fontSize*.62) <= width;
    const lineHeight = fontSize*(typography?.lineHeight??1.32), maxRows = Math.max(1,Math.floor(height/lineHeight));
    const lines = [];
    function push(s) { if (lines.length > maxRows) return false; lines.push(s); return true; }
    for (const paragraph of value.split(/\r\n|\r|\n/)) {
      if (lines.length > maxRows) break;
      let line = "";
      for (const word of paragraph.split(/\s+/).filter(Boolean)) {
        const joined = line ? line+" "+word : word;
        if (fits(joined)) { line = joined; continue; }
        if (line && !push(line)) break;
        line = "";
        if (fits(word)) { line = word; continue; }
        for (const glyph of glyphs(word)) {
          if (lines.length > maxRows) break;
          if (line && !fits(line+glyph)) { push(line); line = ""; }
          line += glyph;
        }
      }
      push(line);
    }
    const visible = lines.slice(0,maxRows);
    if (visible.length < lines.length) {
      let tail = glyphs(visible.at(-1));
      while (tail.length && !fits(tail.join("")+"…")) tail.pop();
      visible[visible.length-1] = tail.join("")+"…";
    }
    const top = y + fontSize + (center ? Math.max(0,(height - visible.length*lineHeight)/2) : 0);
    for (let i=0; i<visible.length; i++) {
      if (!visible[i]) continue;
      parent.append(svg("text",{x,y:top+i*lineHeight,fill:ink,"text-anchor":align,"font-size":fontSize,
        "font-weight":weight,"font-family":font,"font-style":typography?.italic?"italic":"normal",
        "text-decoration":[typography?.underline?"underline":"",typography?.strike?"line-through":""].filter(Boolean).join(" ")||"none",
        "letter-spacing":typography?.letterSpacing??0},visible[i]));
    }
  }

  // Export a bounded, inert projection. Editors provide filtered values, never live HTML.
  function drawPanel(content,panel) {
    const {x,y,width,height}=panel;
    const group=svg("g",{transform:"translate("+x+" "+y+")"});
    const rect=(x,y,width,height,fill="#fff",rx=0)=>group.append(svg("rect",{x,y,width,height,fill,rx,stroke:"#dae1ec"}));
    const label=(value,x,y,width,weight=400)=>addText(group,value,{x:x+8,y:y+6,width:width-16,height:18,fontSize:13,weight});
    const rows=(entries,limit)=>entries.length<=limit ? entries : [...entries.slice(0,limit-1),null];
    rect(0,0,width,height,"#f7f9fc",12);
    label(panel.title,6,6,width-12,700);
    const inner=width-24, capacity=Math.floor((height-84)/34);
    if(panel.kind==="kanban") {
      const colWidth=inner/panel.columns.length;
      panel.columns.forEach((column,i)=>{
        const x=12+i*colWidth;
        rect(x,44,colWidth-4,32,"#e7edf9",5);
        label(column.name,x,44,colWidth-4,650);
        rows(column.cards,capacity).forEach((value,row)=>{
          const y=80+34*row;
          rect(x,y,colWidth-4,31,"#fff",5);
          label(value??"+"+(column.cards.length-row),x,y,colWidth-4);
        });
      });
    }else if(panel.kind==="timeline") {
      const {start,end}=panel,split=Math.round(inner*.4),track=inner-split;
      const date=day=>new Date(day*86400000).toISOString().slice(0,10);
      label(date(start)+" – "+date(end-1),12+split,44,track,650);
      const tasks=panel.rows.filter(c=>!c.dates || (c.dates[0]<end && c.dates[1]>=start));
      rows(tasks,capacity).forEach((task,i)=>{
        const y=80+i*34;
        rect(12,y,inner,34);
        label(task?.name??"+"+(tasks.length-i),12,y,split);
        if(!task?.dates)return;
        const left=Math.max(0,(task.dates[0]-start)/(end-start));
        const right=Math.min(1,(task.dates[1]+1-start)/(end-start));
        rect(12+split+left*track,y+7,Math.max(1,(right-left)*track),20,"#5376de",5);
      });
    }else {
      const w=inner/panel.headers.length;
      const draw=(values,y,heading)=>values.forEach((value,c)=>{
        rect(12+c*w,y,w,34,heading?"#e7edf9":"#fff");
        label(value,12+c*w,y,w,heading?650:400);
      });
      draw(panel.headers,44,true);
      rows(panel.rows,capacity).forEach((row,i)=>draw(row??["+"+(panel.rows.length-i)],78+i*34,false));
    }
    content.append(group);
  }

  function makeBoardSvg(snapshot, {scope = "all", selectedIds = [], frameId, transparent = false} = {}) {
    const geo = window.NoteeBoxGeometry;
    if (!geo || !snapshot || typeof snapshot !== "object") throw fail("EXPORT_FAILED");
    if (!["all","selection","frame"].includes(scope)) throw fail("INVALID_SCOPE");
    const selected = scope === "selection" ? new Set(selectedIds) : null;
    const cards = list(snapshot.cards).filter(card => point(card) && (!selected || selected.has(card.id)));
    const frames = selected ? [] : list(snapshot.frames).filter(f => point(f) && finite(f.width) && f.width>0 && finite(f.height) && f.height>0);
    const strokes = selected ? [] : list(snapshot.strokes).filter(s => s && list(s.points).length && s.points.every(point));
    const panels=selected ? [] : list(snapshot.panels).filter(p=>point(p) && finite(p.width) && finite(p.height) && p.width>=480 && p.height>=300);
    const crop = scope === "frame" ? frames.find(frame=>frame.id===frameId) : null;
    if (scope === "frame" && !crop) throw fail("INVALID_FRAME");
    if (selected && !cards.length) throw fail("EMPTY_SELECTION");
    const lookup = new Map(cards.map(card=>[card.id,card]));
    const lines = list(snapshot.connections).flatMap(edge => {
      const a = lookup.get(edge?.from), b = lookup.get(edge?.to);
      if (!a || !b) return [];
      const route = geo.route(a,b,Boolean(edge.elbow));
      return route ? [{edge,route}] : [];
    });
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    function include(x,y,r=x,b=y) {
      left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,r);bottom=Math.max(bottom,b);
    }

    if (crop) include(crop.x,crop.y,crop.x+crop.width,crop.y+crop.height);
    else {
      for (const f of [...frames,...panels]) include(f.x,f.y,f.x+f.width,f.y+f.height);
      for (const card of cards) {
        const b=geo.bounds(card); include(b.x,b.y,b.right,b.bottom);
      }
      for (const stroke of strokes) {
        const radius = (finite(stroke.width) ? Math.min(20,Math.max(1,stroke.width)) : 4)/2;
        for (const p of stroke.points) include(p.x-radius,p.y-radius,p.x+radius,p.y+radius);
      }
      for (const {edge,route} of lines) {
        if (!edge.label) continue;
        // Allow for a label that is wider than its connector.
        const side = Math.min(180,text(edge.label).length * 5 + 2);
        include(route.labelX - side, route.labelY - 24, route.labelX + side, route.labelY);
      }
      if (!Number.isFinite(left)) include(0,0,320,220);
      else {
        const padding=24;
        left-=padding; top-=padding; right+=padding; bottom+=padding;
      }
    }
    left=Math.floor(left);top=Math.floor(top);
    const width=Math.max(1,Math.ceil(right-left)), height=Math.max(1,Math.ceil(bottom-top));
    const root=svg("svg",{width,height,viewBox:[left,top,width,height].join(" "),overflow:"hidden","font-family":FONT});
    const label=text(snapshot.name);
    if (label) root.append(svg("title",{},label));
    const clipId="export-region", markerId="export-arrow";
    const defs=svg("defs"), clip=svg("clipPath",{id:clipId,clipPathUnits:"userSpaceOnUse"});
    clip.append(svg("rect",{x:left,y:top,width,height}));
    const marker=svg("marker",{id:markerId,viewBox:"0 0 10 10",refX:9,refY:5,markerWidth:6,markerHeight:6,orient:"auto"});
    marker.append(svg("path",{d:"M0 0 L10 5 L0 10 Z",fill:LINE}));defs.append(clip,marker);
    root.append(defs);
    const content=svg("g",{"clip-path":"url(#"+clipId+")"});root.append(content);
    if (!transparent) content.append(svg("rect",{x:left,y:top,width,height,fill:PAPER}));

    for (const frame of frames) {
      if (crop && frame!==crop && !(frame.x<right && frame.y<bottom && frame.x+frame.width>left && frame.y+frame.height>top)) continue;
      const {x,y,width,height}=frame;
      content.append(svg("rect",{x,y,width,height,rx:10,fill:transparent?"none":"#f5f8fc",stroke:"#b3c2d6","stroke-width":2}));
      if (!crop || (x+14>=left && x+14<right && y+23>=top && y+23<bottom))
        addText(content,frame.title,{x:x+14,y:y+8,width:Math.min(width-28,right-x-14),height:22,fontSize:15,weight:650});
    }
    for (const {edge,route:r} of lines) {
      const style=edge.style,api=window.NoteeBoxConnectorTools,styled=style&&api?.path(r,style);
      const path=styled||r.d ? svg("path",{d:styled||r.d}) : svg("line",{x1:r.x1,y1:r.y1,x2:r.x2,y2:r.y2});
      path.setAttribute("fill","none");path.setAttribute("stroke",styled&&hex(style.color)?style.color:LINE);
      path.setAttribute("stroke-width",styled&&finite(style.width)?Math.max(1,Math.min(20,style.width)):2);
      if(styled){
        path.setAttribute("opacity",finite(style.opacity)?Math.max(0,Math.min(1,style.opacity)):1);
        if(style.dash==="dash"||style.dash==="dot")path.setAttribute("stroke-dasharray",style.dash==="dash"?"7 5":"1 4");
        for(const [which,kind] of [["start",style.start],["end",style.end]]){
          const parts=api.marker(kind);if(!parts?.length)continue;
          const id=markerId+"-"+kind;
          if(!Array.from(defs.children).some(c=>c.id===id)){const m=svg("marker",{id,viewBox:"0 0 10 10",refX:9,refY:5,markerWidth:6,markerHeight:6,orient:"auto-start-reverse"});
            for(const p of parts)m.append(svg(p.tag,p.attrs));defs.append(m);}
          path.setAttribute("marker-"+which,"url(#"+id+")");
        }
      } else if (edge.directed) path.setAttribute("marker-end","url(#"+markerId+")");
      content.append(path);
      const labelWidth=crop ? Math.min(360,2*(r.labelX-left),2*(right-r.labelX)) : 360;
      if (!crop || (r.labelY-10>=top && r.labelY-10<bottom))
        addText(content,edge.label,{x:r.labelX,y:r.labelY-22,width:labelWidth,height:17,fontSize:12,align:"middle",weight:650});
    }
    for(const panel of panels) drawPanel(content,panel);
    for (const [idx,card] of cards.entries()) {
      if (crop) {
        const b=geo.bounds(card);
        if (b.x>right || b.y>bottom || b.right<left || b.bottom<top) continue;
      }
      const {x,y,width,height,rotation}=geo.box(card);
      const group=svg("g",{transform:"translate("+number(x)+" "+number(y)+") rotate("+number(rotation)+" "+number(width/2)+" "+number(height/2)+")"});
      const custom=hex(card.color), palette=custom ? [card.color,"#8290a4"] : pictureColors.get(card.color) ?? pictureColors.get("paper");
      let [fill,stroke]=palette;
      const ss=window.NoteeBoxShapeStyle?.normalize(card.shapeStyle);
      if(ss){fill=ss.fillMode==="none"?"none":ss.fill;stroke=ss.stroke;
        if(ss.fillMode==="gradient"){const id="export-gradient-"+idx,gradient=svg("linearGradient",{id,x2:"100%",y2:"100%"});
          gradient.append(svg("stop",{offset:"0%","stop-color":ss.fill}),svg("stop",{offset:"100%","stop-color":ss.fill2}));defs.append(gradient);fill="url(#"+id+")";}}
      const foreground=hex(fill)?contrastOn(fill):INK;
      const border={"stroke-width":ss?.strokeWidth??2,"fill-opacity":(ss?.fillOpacity??100)/100,"stroke-opacity":(ss?.strokeOpacity??100)/100,
        "stroke-dasharray":ss?.strokeStyle==="dash"?"7 5":ss?.strokeStyle==="dot"?"1 4":"none"};
      const shape=geo.shapeFace(card.shape);
      const image=card.shape==="image"?snapshot.images?.items?.find(i=>i?.id===card.imageId):null;
      if(image && ["image/png","image/jpeg","image/webp"].includes(image.mime) && typeof image.data==="string" && image.data.length<=400000 && /^[A-Za-z0-9+/]+={0,2}$/.test(image.data)) {
        group.append(svg("rect",{width,height,rx:ss?.corner??8,fill,stroke,...border}));
        group.append(svg("image",{x:5,y:5,width:width-10,height:Math.max(1,height-32),href:"data:"+image.mime+";base64,"+image.data,preserveAspectRatio:"xMidYMid meet"}));
        addText(group,card.text,{x:10,y:height-27,width:width-20,height:22,fontSize:13});
        content.append(group);continue;
      }
      if (card.shape==="symbol" && /^(?:icon|emoji|sticker)-[a-z0-9-]+$/.test(card.symbolId)) {
        const glyph=window.NoteeBoxSymbols?.render(card.symbolId,{paint:"#244eeb"});
        if(glyph?.namespaceURI===NS){glyph.setAttribute("x",width*.26);glyph.setAttribute("y",5);glyph.setAttribute("width",width*.48);glyph.setAttribute("height",height-35);group.append(glyph);}
        else if(glyph) addText(group,glyph.textContent,{x:width/2,y:4,width:width-20,height:height-28,fontSize:Math.min(38,height*.38),align:"middle",center:true});
        addText(group,card.text,{x:width/2,y:height-27,width:width-20,height:21,fontSize:13,align:"middle"}); content.append(group);continue;
      }
      if (shape) {
        // Only built-in static paths. Ignore all live DOM, classes, URLs, and attributes.
        const face=svg("svg",{width,height,viewBox:"0 0 100 100",preserveAspectRatio:"none",overflow:"visible"});
        const flip=svg("g",{transform:"translate("+(ss?.flipX?100:0)+" "+(ss?.flipY?100:0)+") scale("+(ss?.flipX?-1:1)+" "+(ss?.flipY?-1:1)+")"});
        [...shape.children].forEach((line,i)=>{const path=line.getAttribute("d");if(path)flip.append(svg("path",{
          d:path,fill:i===0?fill:"none",stroke,...border,"fill-rule":line.getAttribute("fill-rule")??"nonzero","vector-effect":"non-scaling-stroke"
        }));});
        face.append(flip);group.append(face);
      } else if (card.shape!=="text") group.append(svg("rect",{width,height,rx:8,fill,stroke,"stroke-width":2}));
      const padding=shape ? Math.max(12,Math.min(width*.24,height*.16)) : 12;
      const clipId="export-card-"+idx, cardClip=svg("clipPath",{id:clipId});
      cardClip.append(svg("rect",{x:padding/2,y:4,width:width-padding,height:height-8}));defs.append(cardClip);
      const words=svg("g",{"clip-path":"url(#"+clipId+")"});
      const typography=window.NoteeBoxTextStyle?.normalize(card.format);
      if(hex(typography?.background))words.append(svg("rect",{x:padding/2,y:4,width:width-padding,height:height-8,fill:typography.background}));
      const align=typography?.align==="center"?"middle":typography?.align==="right"?"end":typography?.align==="left"?"start":shape?"middle":"start";
      addText(words,card.text,{x:align==="middle"?width/2:align==="end"?width-padding:padding,y:padding,width:width-padding*2,height:height-padding*2,
        fontSize:typography?.size??(card.shape==="text"?17:14),align,center:!!shape,ink:hex(typography?.textColor)?typography.textColor:card.shape==="text"?INK:foreground,
        weight:typography?.bold?700:400,typography});
      group.append(words);content.append(group);
    }
    for (const stroke of strokes) {
      const [p,...rest]=stroke.points;
      const d="M"+number(p.x)+" "+number(p.y)+(rest.length?rest.map(q=>"L"+number(q.x)+" "+number(q.y)).join(""):"l0.01 0");
      content.append(svg("path",{d,fill:"none",stroke:hex(stroke.color)?stroke.color:INK,
        "stroke-width":finite(stroke.width)?Math.min(20,Math.max(1,stroke.width)):4,
        "stroke-linecap":"round","stroke-linejoin":"round",opacity:stroke.marker ? .35 : 1}));
    }
    return {svg:new XMLSerializer().serializeToString(root),width,height};
  }

  async function rasterize(markup, width, height, pixelRatio) {
    const ratio = Math.max(.25,Math.min(4,Number.isFinite(pixelRatio)?pixelRatio:1));
    const resolution=Math.min(ratio,MAX_PNG_SIDE/width,MAX_PNG_SIDE/height,Math.sqrt(MAX_PNG_PIXELS/(width*height)));
    const sw=Math.max(1,Math.floor(width*resolution)),sh=Math.max(1,Math.floor(height*resolution));
    if (sw<1 || sh<1 || sw*sh>MAX_PNG_PIXELS || sw>MAX_PNG_SIDE || sh>MAX_PNG_SIDE) throw fail("CANVAS_LIMIT");
    // Bound the SVG's intrinsic pixels as well as the destination canvas. Keep its board-space viewBox.
    const drawing=new DOMParser().parseFromString(markup,"image/svg+xml").documentElement;
    if (drawing.localName!=="svg") throw fail("EXPORT_FAILED");
    drawing.setAttribute("width",sw); drawing.setAttribute("height",sh);
    const blob=new Blob([new XMLSerializer().serializeToString(drawing)],{type:"image/svg+xml;charset=utf-8"});
    // Production permits data: images but intentionally blocks blob: as an image source.
    const source=await new Promise((resolve,reject)=>{
      const reader=new FileReader(); reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(fail("EXPORT_FAILED")); reader.readAsDataURL(blob);
    });
    const image=new Image();
    try {
      await new Promise((resolve,reject)=>{
        image.onload=resolve;image.onerror=()=>reject(fail("EXPORT_FAILED"));image.src=source;
      });
      const canvas=document.createElement("canvas");
      canvas.width=sw;canvas.height=sh;
      const ctx=canvas.getContext("2d");
      if (!ctx) throw fail("EXPORT_FAILED");
      ctx.drawImage(image,0,0,sw,sh);
      const png=await new Promise((resolve,reject)=>canvas.toBlob(data=>data?resolve(data):reject(fail("CANVAS_LIMIT")),"image/png"));
      return {blob:png,width:sw,height:sh};
    } finally { image.removeAttribute("src"); }
  }

  function safeName(value) {
    return text(value).replace(/[^\p{L}\p{N}\p{M}_ -]/gu," ").replace(/ +/g," ").trim().slice(0,75);
  }

  async function exportBoard(snapshot, options={}) {
    const {format="svg",scope="all",frameId,pixelRatio=1}=options;
    if (format!=="svg" && format!=="png") throw fail("UNSUPPORTED_FORMAT");
    try {
      const result=makeBoardSvg(snapshot,options);
      let file={blob:new Blob([result.svg],{type:"image/svg+xml;charset=utf-8"}),width:result.width,height:result.height};
      if (format==="png") file=await rasterize(result.svg,file.width,file.height,pixelRatio);
      const frame=scope==="frame" ? list(snapshot.frames).find(f=>f.id===frameId) : null;
      const localized=document.documentElement.lang==="ru";
      const part=scope==="frame" ? safeName(frame?.title) || (localized?"Фрейм":"Frame") :
        scope==="selection" ? (localized?"Выделение":"Selection") : "";
      const filename=[safeName(snapshot.name)||"NoteeBox",part].filter(Boolean).join(" - ")+"."+format;
      const url=URL.createObjectURL(file.blob), anchor=document.createElement("a");
      anchor.href=url;anchor.download=filename;
      document.body.append(anchor);
      try { anchor.click(); }
      finally { anchor.remove();window.setTimeout(()=>URL.revokeObjectURL(url),30_000); }
      return {filename,width:file.width,height:file.height};
    } catch (error) { throw error?.code ? error : fail("EXPORT_FAILED"); }
  }

  window.NoteeBoxExport=Object.freeze({exportBoard,makeBoardSvg});
})();
