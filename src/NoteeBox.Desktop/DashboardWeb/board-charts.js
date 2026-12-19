/* Offline chart editor. All labels are SVG text, never markup or remote resources. */
(() => {
  "use strict";
  const types = ["line","bar","horizontal","stacked","pie","donut","area","scatter","histogram","radar","funnel","bubble","progress","combo","heatmap"];
  const single = new Set(["pie","donut","histogram","funnel","progress"]);
  const palettes = {
    blue:["#2563eb","#1b8676","#9856c7","#ce602b","#a6446b","#6771bb","#155e76","#8a6224"],
    warm:["#b34824","#973445","#a86413","#6950b2","#167c75","#315aae","#86535e","#986242"],
    green:["#138268","#3b6b28","#1484a7","#7663bc","#ad7231","#5355a6","#b64660","#356389"],
    mono:["#23466d","#4f7194","#2c6679","#536475","#5069a7","#426963","#647b90","#536ba0"]
  };
  const maxCsv=45000,maxRows=220,maxSeries=12,maxCharts=24,maxTotal=400000;
  const numberLimit=1e12;
  const sample="Category,Plan,Actual\nJanuary,14,10\nFebruary,19,21\nMarch,20,16\nApril,25,24";
  const copy = {
    en: {heading:"Charts",new:"New chart",close:"Close",save:"Save",remove:"Delete",removeConfirm:"Delete this chart?",empty:"No saved charts",file:"Import CSV",source:"Data source",manual:"Manual data or CSV",title:"Title",type:"Type",units:"Units",palette:"Palette",scale:"Scale",csv:"Chart data",csvHint:"Use a header row. The first column holds labels; subsequent columns contain numbers. Scatter uses X/Y, bubble uses X/Y/size.",labels:"Value labels",legend:"Legend",axes:"Axes",grid:"Grid",series:"Data series",preview:"Live preview",chart:"Chart",insert:"Add to canvas",explicit:"Edit inline or import a CSV file.",linked:"Linked to a local table. The chart updates as the table changes.",noTable:"This chart’s linked table is missing.",invalid:"Use headers, then rows with labels and numeric values. Up to 220 rows and 12 series.",numeric:"Only finite numbers between −1 trillion and +1 trillion are allowed in data cells.",tooLarge:"The CSV file or saved charts exceed the local storage limit.",noData:"No visible data to plot.",saved:"Saved",failed:"Could not save chart.",begins:"Select or create a chart.",chartPlot:"Chart plot",left:"Chart controls",linear:"Linear",log:"Logarithmic",percent:"Percentage",blue:"Blue",warm:"Warm",green:"Green",mono:"Monochrome",sampleTitle:"Monthly plan",missing:"This chart was changed or removed elsewhere.",onlyPos:"This chart needs non-negative data with at least one positive value.",scatter:"Scatter"},
    ru: {heading:"Графики",new:"Новый график",close:"Закрыть",save:"Сохранить",remove:"Удалить",removeConfirm:"Удалить этот график?",empty:"Нет сохранённых графиков",file:"Импорт CSV",source:"Источник данных",manual:"Ручной ввод или CSV",title:"Заголовок",type:"Тип",units:"Единицы",palette:"Палитра",scale:"Шкала",csv:"Данные графика",csvHint:"Первая строка — заголовки. Первый столбец содержит метки, остальные — числа. Точечная: X/Y; пузырьковая: X/Y/размер.",labels:"Значения",legend:"Легенда",axes:"Оси",grid:"Сетка",series:"Ряды данных",preview:"Предпросмотр",chart:"График",insert:"Добавить на холст",explicit:"Введите данные или импортируйте локальный CSV.",linked:"График связан с локальной таблицей и обновляется при её изменении.",noTable:"Связанная с графиком таблица не найдена.",invalid:"Укажите заголовки, затем строки с метками и числами. До 220 строк и 12 рядов.",numeric:"Допустимы числа от −1 триллиона до +1 триллиона.",tooLarge:"Превышен размер файла CSV или объём локальных данных графиков.",noData:"Нет видимых данных.",saved:"Сохранено",failed:"Не удалось сохранить график.",begins:"Выберите или создайте график.",chartPlot:"Область графика",left:"Настройки графика",linear:"Линейная",log:"Логарифмическая",percent:"Процентная",blue:"Синяя",warm:"Тёплая",green:"Зелёная",mono:"Монохромная",sampleTitle:"План на месяц",missing:"График был изменён или удалён в другом месте.",onlyPos:"Для этого типа нужны неотрицательные данные, хотя бы одно положительное.",scatter:"Точечная"}
  };
  const names={
    en:["Line","Column","Bar","Stacked column","Pie","Doughnut","Area","Scatter","Histogram","Radar","Funnel","Bubble","Progress","Combo","Heatmap"],
    ru:["Линейный","Столбчатая","Горизонтальная","С накоплением","Круговая","Кольцевая","Областной","Точечная","Гистограмма","Радарная","Воронка","Пузырьковая","Прогресс","Комбинированный","Тепловая карта"]
  };
  const exampleRu="Месяц;План;Факт\nЯнварь;14;10\nФевраль;19;21\nМарт;20;16\nАпрель;25;24";
  const svgns="http://www.w3.org/2000/svg";
  const el=(tag,cls,label)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(label!=null)e.textContent=label;return e};
  const svg=(tag,attrs,text)=>{const e=document.createElementNS(svgns,tag);for(const [k,v] of Object.entries(attrs||{}))e.setAttribute(k,String(v));if(text!=null)e.textContent=text;return e};
  const action=(text,fn,cls="chart-button")=>{const e=el("button",cls,text);e.type="button";e.addEventListener("click",fn);return e};
  const label=(title,node,cls)=>{const div=el("label",cls||"chart-field");div.append(el("span","",title),node);return div};
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const len=(v,n)=>typeof v==="string"?v.slice(0,n):"";
  const err=type=>Object.assign(new Error(type),{kind:type});
  const csvEscape=value=>'"'+String(value??"").replaceAll('"','""')+'"';
  const matrixCsv=rows=>rows.map(row=>row.map(csvEscape).join(",")).join("\n");
  function delimiter(text) {
    const counts={",":0,";":0,"\t":0};
    let quote=false;
    for(const ch of text) {
      if(ch==='"')quote=!quote;
      else if(!quote && (ch==="\n"||ch==="\r"))break;
      else if(!quote && ch in counts)counts[ch]++;
    }
    return Object.keys(counts).reduce((a,b)=>counts[b]>counts[a]?b:a,",");
  }
  function csvRows(source) {
    if(typeof source!=="string"||source.length>maxCsv)throw err("tooLarge");
    const text=source.replace(/^\uFEFF/,""), sep=delimiter(text);
    const rows=[];let row=[],cell="",quoted=false,closed=false;
    function put() {
      row.push(cell.trim());cell="";closed=false;
      if(row.length>1+maxSeries)throw err("invalid");
    }
    function line() {
      put();
      if(row.some(Boolean))rows.push(row);
      if(rows.length>maxRows+1)throw err("invalid");
      row=[];
    }
    for(let i=0;i<text.length;i++) {
      const c=text[i];
      if(quoted){
        if(c==='"'&&text[i+1]==='"'){cell+='"';i++;}
        else if(c==='"'){quoted=false;closed=true;}
        else cell+=c;
      } else if(c===sep)put();
      else if(c==="\n"||c==="\r"){line();if(c==="\r"&&text[i+1]==="\n")i++;}
      else if(closed){if(c!==" "&&c!=="\t")throw err("invalid");}
      else if(c==='"'){if(cell.trim())throw err("invalid");cell="";quoted=true;}
      else cell+=c;
    }
    if(quoted)throw err("invalid");
    if(cell||row.length)line();
    return {rows,sep};
  }
  function parseCsv(text) {
    const {rows,sep}=csvRows(text);
    if(rows.length<2||rows[0].length<2||rows[0].slice(1).some(v=>!v))throw err("invalid");
    const [head,...records]=rows;
    if(records.some(r=>r.length!==head.length))throw err("invalid");
    const number=value=>{
      if(!value)return null;
      let clean=value.replace(/[ \u00A0\u202F]/g,"").replace(/\u2212/g,"-");
      if(sep!==",")clean=clean.replace(",",".");
      if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(clean))throw err("numeric");
      const n=Number(clean);if(!Number.isFinite(n)||Math.abs(n)>numberLimit)throw err("numeric");
      return n;
    };
    return {headers:head.slice(1).map(s=>len(s,100)),rows:records.map(([category,...values],i)=>({label:len(category,100)||String(i+1),values:values.map(number)}))};
  }
  function normalize(c) {
    return {id:len(c?.id,120),title:len(c?.title,120),type:types.includes(c?.type)?c.type:"bar",
      csv:typeof c?.csv==="string"?c.csv:"",sourceId:len(c?.sourceId,120)||null,units:len(c?.units,24),
      palette:Object.hasOwn(palettes,c?.palette)?c.palette:"blue",scale:["linear","log","percent"].includes(c?.scale)?c.scale:"linear",
      labels:c?.labels===true,legend:c?.legend!==false,axes:c?.axes!==false,grid:c?.grid!==false,
      hidden:[...new Set((Array.isArray(c?.hidden)?c.hidden:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<maxSeries))]};
  }
  function tableCsv(table) {
    if(!table)return null;
    if(typeof table.csv==="string")return table.csv;
    if(!Array.isArray(table.rows))return null;
    const values=table.rows.slice(0,maxRows+1).map(r=>Array.isArray(r)?r:Array.isArray(r?.cells)?r.cells:[]);
    return matrixCsv(Array.isArray(table.headers)?[table.headers,...values]:values);
  }
  const pt=(x,y)=>[x,y].map(n=>Number(n.toFixed(3))).join(" ");
  function draw(input,dataset,lang="en",dark=false) {
    const c=normalize(input),l=copy[lang==="ru"?"ru":"en"], w=680,h=390,plot={x:82,y:56,w:570,h:259};
    const palette=palettes[c.palette],color=i=>palette[i%palette.length];
    const ink=dark?"#e8eefc":"#18263c", muted=dark?"#a8b7cc":"#4e6079",grid=dark?"#3e4c63":"#dce4ef",surface=dark?"#1b2432":"#fff";
    const format=new Intl.NumberFormat(lang,{maximumFractionDigits:2}), qty=n=>format.format(n)+(c.units?" "+c.units:"");
    const shorten=(text,n)=>text.length>n?text.slice(0,n-1)+"…":text;
    const graph=svg("svg",{viewBox:"0 0 "+w+" "+h,role:"img","aria-label":c.title||l.chart,class:"chart-svg","font-family":"system-ui, sans-serif"});
    graph.append(svg("title",{},c.title||l.chart),svg("rect",{x:0,y:0,width:w,height:h,rx:14,fill:surface}));
    const txt=(x,y,value,opt={})=>graph.append(svg("text",{x,y,"font-size":opt.size??11,fill:opt.fill??muted,
      "text-anchor":opt.anchor??"middle",...(opt.bold?{"font-weight":600}:{})},value));
    const mark=(tag,attrs,summary)=>{const e=svg(tag,attrs);if(summary)e.append(svg("title",{},summary));graph.append(e);return e};
    const rect=(x,y,w2,h2,fill,title,extra)=>mark("rect",{x,y,width:Math.max(0,w2),height:Math.max(0,h2),fill,...extra},title);
    const line=(x,y,x2,y2,stroke=grid,attrs={})=>mark("line",{x1:x,y1:y,x2,y2,stroke,...attrs});
    const path=(p,stroke,fill="none",title,attrs={})=>mark("path",{d:p,fill,stroke,"stroke-width":2,"stroke-linejoin":"round",...attrs},title);
    const circle=(x,y,r,fill,title,attrs={})=>mark("circle",{cx:x,cy:y,r,fill,...attrs},title);
    const legend=items=>{
      if(!c.legend)return;
      const limit=Math.min(items.length,12),rows=Math.ceil(limit/4), step=156;
      items.slice(0,limit).forEach(([name,fill],i)=>{const x=28+(i%4)*step,y=364-(rows-1)*15+Math.floor(i/4)*15;
        rect(x,y-8,8,8,fill,name,{rx:2});txt(x+13,y,shorten(name,21),{anchor:"start"});});
    };
    if(c.title)txt(w/2,29,shorten(c.title,84),{fill:ink,size:17,bold:true});
    const indices=dataset.headers.map((_,i)=>i).filter(i=>!c.hidden.includes(i));
    if(!indices.length || !dataset.rows.some(r=>indices.some(i=>r.values[i]!=null)))throw err("noData");
    const r=dataset.rows,n=r.length,s=single.has(c.type)?indices.slice(0,1):indices;
    const serie=s.map(i=>[dataset.headers[i],color(i)]);
    const values=r.flatMap(row=>s.map(i=>row.values[i]).filter(x=>x!=null));
    const dim=(low,high,log=false)=>{
      if(log){low=Math.max(low,1e-12);high=Math.max(high,low*1.1);return {a:Math.log10(low),b:Math.log10(high),f:v=>Math.log10(Math.max(v,low)),v:v=>10**v};}
      if(low===high){const d=Math.abs(low)*.1||1;low-=d;high+=d;}
      return {a:low,b:high,f:v=>v,v:v=>v};
    };
    const scale=(space,a,b,v)=>a+(space.f(v)-space.a)/(space.b-space.a)*(b-a);
    const summary=(row,i,v)=>row.label+" · "+dataset.headers[i]+": "+qty(v);

    if(c.type==="pie"||c.type==="donut"||c.type==="funnel"||c.type==="progress"){
      const m=r.map((row,i)=>({name:row.label, val:row.values[s[0]]??0, fill:color(i)}));
      const total=m.reduce((sum,x)=>sum+x.val,0);
      if(m.some(p=>p.val<0)||total<=0)throw err("onlyPos");
      if(c.type==="pie"||c.type==="donut"){
        const x=340,y=183,out=115,inner=c.type==="donut"?64:0;
        const arc=(a,rad)=>[x+Math.cos(a)*rad,y+Math.sin(a)*rad];
        let angle=-Math.PI/2;
        for(const {name,val,fill} of m){
          if(!val)continue;
          const part=val/total, next=angle+(part===1?.9999999:part)*Math.PI*2;
          const a0=arc(angle,out),a1=arc(next,out),i0=arc(angle,inner),i1=arc(next,inner),large=part>.5?1:0;
          path("M"+pt(...a0)+" A"+out+" "+out+" 0 "+large+" 1 "+pt(...a1)+
            (inner?" L"+pt(...i1)+" A"+inner+" "+inner+" 0 "+large+" 0 "+pt(...i0):" L"+pt(x,y))+" Z",surface,fill,name+": "+qty(val));
          if(c.labels && part>=.045){const p=arc((angle+next)/2,out+15);txt(p[0],p[1]+4,c.scale==="percent"?format.format(part*100)+"%":qty(val));}
          angle=next;
        }
        if(inner&&c.labels)txt(x,y+5,qty(total),{fill:ink,size:16,bold:true});
        legend(m.filter(v=>v.val).map(v=>[v.name,v.fill]));
        return graph;
      }
      const shown=m.filter(p=>p.val>0), high=Math.max(...shown.map(row=>row.val)),mid=340;
      const dh=Math.min(34,245/shown.length);
      shown.forEach(({name,val,fill},i)=>{
        const y=65+i*dh, p=c.type==="progress"?clamp(val,0,100)/100:val/high;
        if(c.type==="progress"){
          if(dh>=12)txt(170,y+dh*.53,shorten(name,23),{anchor:"end"});
          rect(179,y,355,dh*.68,grid);
          rect(179,y,355*p,dh*.68,fill,name+": "+qty(val),{rx:2});
          if(c.labels&&dh>=12)txt(545,y+dh*.54,format.format(val)+"%",{anchor:"start"});
        }else{
          const next=(shown[i+1]?.val??val)/high,tw=430*p,bw=430*next;
          path("M"+pt(mid-tw/2,y)+" L"+pt(mid+tw/2,y)+" L"+pt(mid+bw/2,y+Math.max(.5,dh-2))+" L"+pt(mid-bw/2,y+Math.max(.5,dh-2))+" Z",surface,fill,name+": "+qty(val));
          if(dh>=15)txt(mid,y+dh*.66,shorten(name,28)+(c.labels?" · "+qty(val):""),{fill:"#fff",bold:true});
        }
      });
      return graph;
    }
    if(c.type==="heatmap"){
      const lo=Math.min(...values),hi=Math.max(...values),rw=plot.w/s.length,rh=plot.h/n;
      for(let j=0;j<s.length;j++)txt(plot.x+(j+.5)*rw,plot.y-10,shorten(dataset.headers[s[j]],Math.max(4,Math.floor(rw/7))));
      r.forEach((row,i)=>{
        if(rh>=10||i%Math.ceil(10/rh)===0)txt(plot.x-5,plot.y+(i+.73)*rh,shorten(row.label,11),{anchor:"end"});
        s.forEach((k,j)=>{const v=row.values[k];if(v==null)return;const strength=(v-lo)/(hi-lo||1);
          rect(plot.x+j*rw,plot.y+i*rh,rw-1,Math.max(.4,rh-1),color(0),summary(row,k,v),{"fill-opacity":(.14+.80*strength).toFixed(2)});
          if(c.labels && rh>16 && rw>35)txt(plot.x+(j+.5)*rw,plot.y+(i+.70)*rh,shorten(qty(v),12),{fill:strength>.57?"#fff":ink,bold:true});
        });
      });
      return graph;
    }
    if(c.type==="radar"){
      if(n<3)throw err("invalid");
      const cx=340,cy=186,R=110,low=Math.min(0,...values),high=Math.max(0,...values);
      const polar=(i,t)=>[cx+R*t*Math.cos((i/n-.25)*Math.PI*2),cy+R*t*Math.sin((i/n-.25)*Math.PI*2)];
      if(c.grid)for(const d of [.25,.5,.75,1])path("M"+r.map((_,i)=>pt(...polar(i,d))).join(" L")+" Z",grid);
      r.forEach((row,i)=>{
        const [x,y]=polar(i,1),[tx,ty]=polar(i,1.18);
        if(c.axes)line(cx,cy,x,y);
        if(i%Math.ceil(n/24)===0)txt(tx,ty,shorten(row.label,19));
      });
      for(const i of s){
        const points=r.map((row,j)=>row.values[i]==null?null:polar(j,(row.values[i]-low)/(high-low||1)));
        if(points.every(Boolean))path("M"+points.map(p=>pt(...p)).join(" L")+" Z",color(i),color(i),dataset.headers[i],{"fill-opacity":.11});
        points.forEach((p,j)=>{if(!p)return;circle(p[0],p[1],3,color(i),summary(r[j],i,r[j].values[i]));
          if(c.labels && n*s.length<=18)txt(p[0],p[1]-7,qty(r[j].values[i]));});
      }
      legend(serie);return graph;
    }
    if(c.type==="scatter"||c.type==="bubble"){
      if(s.length<(c.type==="bubble"?3:2))throw err("invalid");
      const kx=s[0],sy=c.type==="bubble"?s.slice(1,2):s.slice(1),kr=c.type==="bubble"?s[2]:null;
      const log=c.scale==="log";
      const all=r.flatMap(row=>sy.map(ky=>({row,ky,x:row.values[kx],y:row.values[ky],z:kr==null?null:row.values[kr]})))
        .filter(p=>p.x!=null&&p.y!=null&&(!log||(p.x>0&&p.y>0))&&(kr==null||p.z>0));
      if(!all.length)throw err("noData");
      const xs=all.map(p=>p.x),ys=all.map(p=>p.y),maxR=kr==null?1:Math.max(...all.map(p=>p.z));
      const sx=dim(Math.min(...xs),Math.max(...xs),log), dy=dim(Math.min(...ys),Math.max(...ys),log);
      const x=v=>scale(sx,plot.x+14,plot.x+plot.w-14,v), y=v=>scale(dy,plot.y+plot.h-14,plot.y+14,v);
      for(let i=0;i<5;i++){
        const a=sx.v(sx.a+(sx.b-sx.a)*i/4),b=dy.v(dy.a+(dy.b-dy.a)*i/4);
        if(c.grid){line(x(a),plot.y,x(a),plot.y+plot.h);line(plot.x,y(b),plot.x+plot.w,y(b));}
        if(c.axes){txt(x(a),plot.y+plot.h+17,format.format(a));txt(plot.x-8,y(b)+4,qty(b),{anchor:"end"});}
      }
      if(c.axes)txt(plot.x+plot.w/2,plot.y+plot.h+35,shorten(dataset.headers[kx],65));
      all.forEach(p=>{
        const x0=x(p.x),y0=y(p.y),radius=kr==null?4:3+15*Math.sqrt(p.z/maxR);
        circle(x0,y0,radius,color(p.ky),summary(p.row,p.ky,p.y)+(kr==null?"":" · "+qty(p.z)),{"fill-opacity":.72});
        if(c.labels&&all.length<=35)txt(x0,y0-radius-4,qty(p.y));
      });
      legend(sy.map(i=>[dataset.headers[i],color(i)]));return graph;
    }
    if(c.type==="histogram"){
      const a=s[0], entries=r.map(row=>row.values[a]).filter(v=>v!=null);
      const lo=Math.min(...entries),hi=Math.max(...entries),cnt=lo===hi?1:clamp(Math.ceil(Math.sqrt(entries.length)),4,16);
      const step=(hi-lo)/(cnt||1),freq=Array(cnt).fill(0);
      entries.forEach(v=>freq[step?clamp(Math.floor((v-lo)/step),0,cnt-1):0]++);
      return draw({...c,type:"bar",hidden:[],scale:"linear",units:"",title:c.title||dataset.headers[a]},
        {headers:[dataset.headers[a]],rows:freq.map((v,i)=>({label:step?format.format(lo+i*step)+"–"+format.format(lo+(i+1)*step):format.format(lo),values:[v]}))},lang,dark);
    }
    const stacked=c.type==="stacked",horizontal=c.type==="horizontal",area=c.type==="area";
    const scaleType=c.scale==="percent"?"percent":c.scale==="log"&&!stacked?"log":"linear";
    const isBar=["bar","horizontal","stacked","combo"].includes(c.type);
    const perRow=r.map(row=>{
      const total=s.reduce((sum,i)=>sum+Math.abs(row.values[i]??0),0);
      return s.map(i=>{const v=row.values[i];return v==null?null:scaleType==="percent"?(total?v*100/total:0):scaleType==="log"&&v<=0?null:v;});
    });
    let flat=perRow.flat().filter(v=>v!=null);
    if(!flat.length)throw err("noData");
    if(stacked)flat=perRow.flatMap(row=>[row.reduce((p,v)=>p+Math.max(0,v??0),0),row.reduce((p,v)=>p+Math.min(0,v??0),0)]);
    const baseline=scaleType==="log"?Math.min(...flat):0;
    const d=dim(Math.min(baseline,...flat),Math.max(baseline,...flat),scaleType==="log");
    const cx=i=>plot.x+(i+.5)*plot.w/n,cy=i=>plot.y+(i+.5)*plot.h/n;
    const x=v=>scale(d,plot.x,plot.x+plot.w,v), y=v=>scale(d,plot.y+plot.h,plot.y,v);
    const axisLabel=v=>scaleType==="percent"?format.format(v)+"%":qty(v);
    for(let i=0;i<6;i++){
      const v=d.v(d.a+(d.b-d.a)*i/5);
      if(horizontal){
        if(c.grid)line(x(v),plot.y,x(v),plot.y+plot.h);
        if(c.axes)txt(x(v),plot.y+plot.h+17,axisLabel(v));
      }else{
        if(c.grid)line(plot.x,y(v),plot.x+plot.w,y(v));
        if(c.axes)txt(plot.x-7,y(v)+4,shorten(axisLabel(v),13),{anchor:"end"});
      }
    }
    if(c.axes){
      if(horizontal)line(x(baseline),plot.y,x(baseline),plot.y+plot.h,muted);
      else line(plot.x,y(baseline),plot.x+plot.w,y(baseline),muted);
      const each=Math.ceil(n/(horizontal?19:8));
      r.forEach((row,j)=>{if(j%each)return;
        if(horizontal)txt(plot.x-7,cy(j)+4,shorten(row.label,12),{anchor:"end"});
        else txt(cx(j),plot.y+plot.h+19,shorten(row.label,n>6?10:17));});
    }
    let tops=Array(n).fill(0),bottoms=Array(n).fill(0);
    for(let j=0;j<s.length;j++){
      const i=s[j], vals=perRow.map(row=>row[j]);
      if(isBar&&(c.type!=="combo"||j===0)){
        const wr=(horizontal?plot.h:plot.w)/n, slots=stacked||c.type==="combo"?1:s.length, bar=wr*.77/slots;
        vals.forEach((v,idx)=>{
          if(v==null)return;
          const off=stacked?v>=0?tops[idx]:bottoms[idx]:baseline,end=stacked?off+v:v;
          if(stacked){if(v>=0)tops[idx]=end;else bottoms[idx]=end;}
          const shift=(j%slots)*bar-(slots-1)*bar/2;
          if(horizontal)rect(Math.min(x(end),x(off)),cy(idx)+shift-bar/2,Math.abs(x(end)-x(off)),bar,color(i),summary(r[idx],i,r[idx].values[i]),{rx:1});
          else rect(cx(idx)+shift-bar/2,Math.min(y(end),y(off)),bar,Math.abs(y(end)-y(off)),color(i),summary(r[idx],i,r[idx].values[i]),{rx:1});
          if(c.labels&&n*s.length<=28){
            if(horizontal)txt(x(end)+(end>=off?4:-4),cy(idx)+shift+4,axisLabel(v),{anchor:end>=off?"start":"end"});
            else txt(cx(idx)+shift,y(end)+(end>=off?-5:12),axisLabel(v));
          }
        });
        continue;
      }
      let pending=[];
      const render=()=>{
        if(!pending.length)return;
        const route="M"+pending.map(q=>pt(q.x,q.y)).join(" L");
        if(area)path(route+" L"+pt(pending.at(-1).x,y(baseline))+" L"+pt(pending[0].x,y(baseline))+" Z","none",color(i),null,{"fill-opacity":.25});
        if(pending.length>1)path(route,color(i));
        for(const q of pending){circle(q.x,q.y,n>120?2:3,color(i),summary(r[q.idx],i,r[q.idx].values[i]));
          if(c.labels&&n*s.length<=28)txt(q.x,q.y-7,axisLabel(q.val));}
        pending=[];
      };
      vals.forEach((v,idx)=>{if(v==null)render();else pending.push({idx,x:cx(idx),y:y(v),val:v});});
      render();
    }
    legend(serie);
    return graph;
  }

  function mount(host,{getData,commit,lang="en",getTables,insert}={}) {
    const locale=lang==="ru"?"ru":"en", l=copy[locale];
    const dialog=el("dialog","board-charts"), header=el("header","chart-header"), heading=el("h2","",l.heading);
    heading.id="board-charts-heading";
    dialog.setAttribute("aria-labelledby",heading.id);
    const closeButton=action(l.close,()=>dialog.close(),"chart-button chart-close");
    header.append(heading,closeButton);
    const body=el("div","chart-columns"), editor=el("form","chart-editor"), viewer=el("section","chart-view");
    editor.setAttribute("aria-label",l.left);
    const choices=el("nav","chart-list"), tabs=el("select","chart-control");
    choices.setAttribute("aria-label",l.heading);tabs.setAttribute("aria-label",l.heading);
    choices.append(tabs);
    const field=(tag,max)=>{const a=el(tag,"chart-control");if(max!=null)a.maxLength=max;return a;};
    const title=field("input",120),type=field("select"),units=field("input",24),palette=field("select"),scale=field("select"),source=field("select"),csv=field("textarea",maxCsv);
    csv.rows=7;csv.spellcheck=false;csv.wrap="off";
    const hint=el("p","chart-hint",l.csvHint),feedback=el("p","chart-status"),sourceHelp=el("p","chart-hint");
    feedback.setAttribute("role","status");
    const option=(value,text)=>{const a=el("option","",text);a.value=value;return a;};
    const settings=el("div","chart-settings");
    for(let i=0;i<types.length;i++)type.append(option(types[i],names[locale][i]));
    for(const k of Object.keys(palettes))palette.append(option(k,l[k]));
    for(const k of ["linear","log","percent"])scale.append(option(k,l[k]));
    const flag=(name)=>{const a=el("input");a.type="checkbox";a.name=name;const display=label(l[name],a,"chart-check");display.prepend(a);return {a,display};};
    const flags={};
    const checks=el("div","chart-options");
    for(const k of ["axes","grid","legend","labels"]){const {a,display}=flag(k);flags[k]=a;checks.append(display);}
    const series=el("fieldset","chart-series"), seriesList=el("div","chart-series-list");
    series.append(el("legend","",l.series),seriesList);
    const local=el("div","chart-data"), file=el("input","chart-control");file.type="file";file.accept=".csv,.tsv,text/csv,text/tab-separated-values,text/plain";
    local.append(label(l.csv,csv),hint,label(l.file,file));
    settings.append(label(l.type,type),label(l.palette,palette),label(l.units,units),label(l.scale,scale));
    const controls=el("div","chart-actions"), canvas=el("div","chart-plot"), state=el("p","chart-preview-message");
    canvas.setAttribute("aria-label",l.chartPlot);state.setAttribute("role","status");
    const save=action(l.save,()=>void persist(),"chart-button chart-save"), del=action(l.remove,()=>void remove(),"chart-button chart-delete");
    const download=action("SVG",()=>downloadFile(),"chart-button");
    download.setAttribute("aria-label",locale==="ru"?"Скачать график SVG":"Download chart SVG");
    const send=typeof insert==="function"?action(l.insert,()=>{if(currentSvg)insert({title:title.value.trim()||l.chart,svg:serialize(),type:type.value,id:draft?.id??null});}):null;
    const add=action(l.new,()=>choose(null),"chart-button chart-new");
    choices.append(add);
    controls.append(save,del,download);if(send)controls.append(send);
    editor.append(label(l.title,title),settings,label(l.source,source),sourceHelp,local,checks,series,controls,feedback);
    viewer.append(el("h3","",l.preview),state,canvas);
    body.append(editor,viewer);dialog.append(header,choices,body);host.append(dialog);
    let draft,original,seriesStamp="",currentSvg,epoch=0,busy=false;
    const darkQuery=matchMedia("(prefers-color-scheme: dark)");
    const list=()=>{const data=getData?.();return Array.isArray(data)?data.map(normalize):[];};
    function tables(){
      const entries=getTables?.();
      return Array.isArray(entries)?entries.filter(t=>typeof t?.id==="string"&&t.id.length<=120&&t.id).slice(0,200):[];
    }
    function collect() {
      if(!draft)return null;
      return normalize({...draft,title:title.value.trim(),type:type.value,units:units.value.trim(),palette:palette.value,scale:scale.value,
        sourceId:source.value||null,csv:csv.value,axes:flags.axes.checked,grid:flags.grid.checked,legend:flags.legend.checked,labels:flags.labels.checked});
    }
    function tableSources(current) {
      const t=tables(), target=t.find(t=>t.id===current);
      source.replaceChildren(option("",l.manual),...t.map(a=>option(a.id,len(a.title,120)||a.id)));
      if(current&&!target)source.append(option(current,l.noTable));
      source.value=current||"";
      local.hidden=Boolean(current);
      sourceHelp.textContent=current?(target?l.linked:l.noTable):l.explicit;
      return target;
    }
    function rawData(chart){
      if(!chart.sourceId)return chart.csv;
      const table=tables().find(t=>t.id===chart.sourceId);
      const csv=tableCsv(table);
      if(csv===null)throw err("noTable");
      return csv;
    }
    function options(dataset,chart) {
      const stamp=JSON.stringify(dataset.headers);
      if(stamp!==seriesStamp) {
        seriesStamp=stamp;seriesList.replaceChildren();
        dataset.headers.forEach((name,i)=>{
          const a=el("input");a.type="checkbox";
          a.addEventListener("change",()=>{
            const current=collect();if(!current)return;
            const hidden=new Set(current.hidden);if(a.checked)hidden.delete(i);else hidden.add(i);
            draft={...draft,hidden:[...hidden]};render();
          });
          const wrapper=label(name,a,"chart-check");
          wrapper.prepend(a);seriesList.append(wrapper);
        });
      }
      [...seriesList.querySelectorAll("input")].forEach((a,i)=>a.checked=!chart.hidden.includes(i));
      series.hidden=false;
    }
    function render() {
      currentSvg=null;canvas.replaceChildren();if(send)send.disabled=true;download.disabled=true;
      const chart=collect();
      if(!chart){series.hidden=true;state.textContent=l.begins;save.disabled=true;return;}
      local.hidden=Boolean(chart.sourceId);
      sourceHelp.textContent=chart.sourceId?tables().some(t=>t.id===chart.sourceId)?l.linked:l.noTable:l.explicit;
      let editable=false;
      try{
        const data=parseCsv(rawData(chart));
        options(data,chart);
        editable=true;
        const graph=draw(chart,data,locale,darkQuery.matches);
        canvas.append(graph);currentSvg=graph;state.textContent="";
        download.disabled=false;if(send)send.disabled=false;
      }catch(e){if(!editable)series.hidden=true;state.textContent=l[e.kind]||l.invalid;}
      save.disabled=busy||!editable;
      del.disabled=busy||!draft.id;
    }
    function choose(id) {
      epoch++;
      original=list().find(c=>c.id===id)||null;
      draft=original?normalize(original):normalize({title:l.sampleTitle,csv:locale==="ru"?exampleRu:sample,labels:true});
      title.value=draft.title;type.value=draft.type;units.value=draft.units;palette.value=draft.palette;scale.value=draft.scale;
      csv.value=draft.csv;
      tableSources(draft.sourceId);
      file.value="";
      for(const k of Object.keys(flags))flags[k].checked=draft[k];
      refreshChoices();
      feedback.textContent="";
      render();
    }
    function refreshChoices() {
      const charts=list(),id=draft?.id??"";
      tabs.replaceChildren(option("",charts.length?l.new:l.empty),...charts.map(c=>option(c.id,c.title||l.chart)));
      if(id&&!charts.some(c=>c.id===id))tabs.append(option(id,draft.title||l.chart));
      tabs.value=id;
      tabs.disabled=busy;add.disabled=busy||charts.length>=maxCharts;
    }
    async function apply(data,updatedId) {
      busy=true;refreshChoices();render();
      const seq=epoch;
      try{
        if(await commit(data)===false)throw err("failed");
        if(seq!==epoch)return;
        choose(updatedId);feedback.textContent=l.saved;
      }catch(e){if(seq===epoch)feedback.textContent=l[e.kind]||l.failed;}
      finally{busy=false;if(seq===epoch||dialog.open){refreshChoices();render();}}
    }
    async function persist() {
      if(busy||!draft)return;
      const next=collect(),charts=list(), prior=charts.find(c=>c.id===next.id);
      if(next.id&&(!prior||JSON.stringify(prior)!==JSON.stringify(original))){feedback.textContent=l.missing;return;}
      if(!next.id&&charts.length>=maxCharts){feedback.textContent=l.tooLarge;return;}
      try {parseCsv(rawData(next));}
      catch(e){feedback.textContent=l[e.kind]||l.invalid;return;}
      if(!next.id)next.id=crypto.randomUUID();
      if(next.sourceId)next.csv="";
      const fresh=prior?charts.map(c=>c.id===next.id?next:c):[...charts,next];
      if(fresh.reduce((sum,c)=>sum+c.csv.length,0)>maxTotal){feedback.textContent=l.tooLarge;return;}
      await apply(fresh,next.id);
    }
    async function remove() {
      if(busy||!draft?.id)return;
      const charts=list(), existing=charts.find(c=>c.id===draft.id);
      if(!existing||JSON.stringify(existing)!==JSON.stringify(original)){feedback.textContent=l.missing;return;}
      if(!globalThis.confirm(l.removeConfirm))return;
      const keep=charts.filter(c=>c.id!==draft.id);
      await apply(keep,keep[0]?.id??null);
    }
    function serialize() {
      return new XMLSerializer().serializeToString(currentSvg);
    }
    function downloadFile() {
      if(!currentSvg)return;
      const link=el("a"), href=URL.createObjectURL(new Blob([serialize()],{type:"image/svg+xml;charset=utf-8"}));
      link.href=href;link.download=(title.value.trim()||l.chart).replace(/[<>:"/\\|?*\u0000-\u001f]/g,"_").slice(0,80)+".svg";
      dialog.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(href),1000);
    }
    tabs.addEventListener("change",()=>choose(tabs.value||null));
    editor.addEventListener("submit",e=>{e.preventDefault();void persist();});
    editor.addEventListener("input",e=>{if(e.target!==file&&e.target!==source&&!seriesList.contains(e.target))render();});
    source.addEventListener("change",()=>{draft={...draft,sourceId:source.value||null,hidden:[]};render();});
    file.addEventListener("change",async()=>{
      const input=file.files?.[0],seq=epoch;if(!input)return;
      try{
        if(input.size>maxCsv*4)throw err("tooLarge");
        const contents=await input.text();
        if(seq!==epoch)return;
        parseCsv(contents);csv.value=contents;draft={...draft,hidden:[]};render();feedback.textContent="";
      }catch(e){if(seq===epoch)feedback.textContent=l[e.kind]||l.invalid;}
      finally{if(seq===epoch)file.value="";}
    });
    function refresh() {
      if(!dialog.open)return;
      const current=collect();
      if(current)tableSources(current.sourceId);
      refreshChoices();render();
    }
    darkQuery.addEventListener("change",refresh);
    dialog.addEventListener("close",()=>{if(!dialog.open){epoch++;currentSvg=null;}});
    return {
      open(id){if(!dialog.open){choose(id??list()[0]?.id??null);dialog.showModal();}else if(id)choose(id);},
      close(){epoch++;if(dialog.open)dialog.close();},
      reset(){epoch++;if(dialog.open)dialog.close();draft=original=null;currentSvg=null;},
      refresh
    };
  }
  globalThis.NoteeBoxCharts=Object.freeze({mount,draw,parseCsv,tableCsv,types:Object.freeze(types)});
})();
