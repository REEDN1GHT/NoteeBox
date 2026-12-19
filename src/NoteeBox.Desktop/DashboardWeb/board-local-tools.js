(() => {
"use strict";
window.NoteeBoxLocalTools={mount};
function mount(host,api){
const ru=api.lang==="ru", widgets=api.mode==="widgets", t=(en,r)=>ru?r:en;
const labels={timer:t("Timer","Таймер"),stopwatch:t("Stopwatch","Секундомер"),counter:t("Counter","Счётчик"),
checklist:t("Checklist","Чек-лист"),calendar:t("Calendar","Календарь"),bar:t("Progress bar","Полоса прогресса"),
circle:t("Progress circle","Круговой прогресс"),wheel:t("Spinner wheel","Колесо выбора"),dice:t("Dice","Кости"),
flip:t("Flip card","Двусторонняя карточка"),stack:t("Sticky stack","Стопка стикеров"),dots:t("Dot voting","Точки голосования"),
poll:t("Poll","Опрос"),scale:t("Alignment scale","Шкала оценок"),slider:t("Slider","Ползунок"),rating:t("Rating","Рейтинг"),
tshirt:t("T-shirt sizing","Размер сложности"),points:t("Story points","Стори-пойнты"),calculator:t("Calculator","Калькулятор"),
clock:t("Clock","Часы"),countdown:t("Date countdown","Отсчёт до даты"),palette:t("Color palette","Палитра"),
matrix:t("Decision matrix","Матрица решений")};
const make=(tag,label="")=>{const el=document.createElement(tag);el.textContent=label;return el;};
const btn=(label,fn)=>{const b=make("button",label);b.type="button";b.onclick=fn;return b;};
const dialog=make("dialog"), list=make("div"), top=make("div"), status=make("p");
const title=widgets?t("Local widgets","Локальные виджеты"):t("Private comments","Личные комментарии");
dialog.className="board-local-tools";dialog.setAttribute("aria-label",title);status.role="status";
dialog.append(make("h2",title),top,list,status);host.append(dialog);
let state,tick,filter="all",visible=true;
const live=[];
function mutate(fn,redraw=true){
 const next=structuredClone(state);fn(next);
 if(api.commit(next)===false){status.textContent=t("Could not save","Не удалось сохранить");if(redraw)render();return false;}
 state=next;status.textContent="";if(redraw)render();return true;
}
const current=id=>state.items.find(i=>i.id===id);
const update=(id,changes,redraw=true)=>mutate(next=>{const i=next.items.find(i=>i.id===id);if(i)Object.assign(i,changes);},redraw);
const remove=id=>{if(window.confirm(t("Delete this item?","Удалить этот элемент?")))mutate(d=>{d.items=d.items.filter(i=>i.id!==id);});};
const option=(v,label)=>{const o=make("option",label);o.value=v;return o;};
function control(tag,label,value,onChange,attrs={}){
 const el=make(tag);el.setAttribute("aria-label",label);Object.assign(el,attrs);el.value=value??"";
 el.onchange=()=>onChange(el.value,el);
 const field=make("label",label);field.append(el);return field;
}
const kinds=()=>Object.entries(labels);
function open(){
 if(dialog.open)return;
 state=structuredClone(api.getData()??{items:[]});status.textContent="";dialog.showModal();render();
 tick=setInterval(()=>live.forEach(fn=>fn()),250);
}
const close=()=>dialog.close();
dialog.addEventListener("close",()=>{clearInterval(tick);live.length=0;});
function render(){
 live.length=0;top.replaceChildren();list.replaceChildren();
 if(widgets){
  const picker=make("select");picker.setAttribute("aria-label",t("Widget type","Тип виджета"));for(const [v,name] of kinds())picker.append(option(v,name));
  const add=btn(t("Add widget","Добавить виджет"),()=>{
   const kind=picker.value;
   mutate(d=>d.items.push({id:crypto.randomUUID(),kind,title:labels[kind],value:kind==="timer"?60:kind==="dice"?6:0,text:"",stamp:null}));
  });
  add.disabled=state.items.length>=30;top.append(picker,add);
  for(const item of state.items) list.append(widget(item));
 }else{
  const filters=make("select");filters.setAttribute("aria-label",t("Filter comments","Фильтр комментариев"));
  for(const [v,label] of [["all",t("All","Все")],["open",t("Open","Открытые")],["resolved",t("Resolved","Решённые")]])filters.append(option(v,label));
  filters.value=filter;filters.onchange=()=>{filter=filters.value;render();};
  const add=btn(t("Add comment","Добавить комментарий"),()=>{
   const point=api.getPoint?.(), objectId=[...(api.getSelection?.()??[])][0]??null;
   const safe=n=>Number.isFinite(n)&&Math.abs(n)<=100000?n:null;
   visible=true;filter="all";
   mutate(d=>d.items.push({id:crypto.randomUUID(),text:"",color:"#ffd860",resolved:false,objectId,x:safe(point?.x),y:safe(point?.y),attachment:null}));
  });
  add.disabled=state.items.length>=40;
  top.append(add,filters,btn(visible?t("Hide comments","Скрыть комментарии"):t("Show comments","Показать комментарии"),()=>{visible=!visible;render();}));
  if(visible)for(const item of state.items)if(filter==="all"||(filter==="resolved")===item.resolved)list.append(comment(item));
 }
 top.append(btn(t("Close","Закрыть"),close));
}
function widget(i){
 const item=make("article"), id=i.id, kind=i.kind;
 item.append(make("strong",labels[kind]));
 item.append(control("input",t("Name","Имя"),i.title,v=>update(id,{title:v},false),{maxLength:80}));
 const output=make("output");item.append(output);
 const text=(label=t("Entries (one per line)","Записи (по одной на строку)"))=>control("textarea",label,i.text,v=>update(id,{text:v}),{maxLength:1500,rows:3});
 const value=(label=t("Value","Значение"),min=-1e12,max=1e12,step=1,type="number")=>control("input",label,i.value,v=>{
   const n=Number(v);if(Number.isFinite(n))update(id,{value:Math.max(min,Math.min(max,n))});
 },{type,min,max,step});
 const lines=i.text.split(/\r?\n/).filter(Boolean);
 const result=v=>{output.textContent=String(v);};
 const random=n=>Math.floor(Math.random()*n);
 const duration=seconds=>{const s=Math.max(0,Math.floor(seconds));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");};
 function timed(fn){const run=()=>result(fn(current(id)??i));run();live.push(run);}
 function numericButtons(){item.append(btn("+",()=>update(id,{value:Math.min(1e12,i.value+1)})),btn("−",()=>update(id,{value:Math.max(-1e12,i.value-1)})));}
 switch(kind){
 case "timer":
 case "stopwatch":{
  const timer=kind==="timer";
  const elapsed=obj=>obj.stamp==null?obj.value:timer?Math.max(0,obj.value-(Date.now()-obj.stamp)/1000):obj.value+(Date.now()-obj.stamp)/1000;
  timed(obj=>duration(elapsed(obj)));
  if(timer&&i.stamp==null)item.append(value(t("Seconds","Секунды"),0,604800));
  item.append(btn(i.stamp==null?t("Start","Старт"):t("Pause","Пауза"),()=>update(id,i.stamp==null?{stamp:Date.now()}:{stamp:null,value:elapsed(i)})),
    btn(t("Reset","Сброс"),()=>update(id,{stamp:null,value:timer?60:0})));break;}
 case "clock":timed(()=>new Date().toLocaleTimeString(ru?"ru":"en"));break;
 case "countdown":{
   const field=control("input",t("Target date and time","Дата и время окончания"),i.text,v=>update(id,{text:v,stamp:Number.isFinite(Date.parse(v))?Date.parse(v):null}),{type:"datetime-local"});
   item.append(field);timed(obj=>obj.stamp==null?"—":Math.max(0,Math.floor((obj.stamp-Date.now())/86400000))+t(" d "," д ")+duration(Math.max(0,((obj.stamp-Date.now())/1000)%86400)));break;}
 case "calendar":item.append(control("input",t("Date","Дата"),i.text,v=>update(id,{text:v}),{type:"date"}));result(i.text);break;
 case "counter":result(i.value);numericButtons();break;
 case "dots":{
   item.append(text(t("Option | dots; one row per option","Вариант | точки; по строке на вариант")));
   const votes=lines.map(line=>{const [key,count]=line.split("|");return {key:key.trim(),count:Math.max(0,Math.min(999,Number.parseInt(count,10)||0))};});
   for(const vote of votes){
    const row=make("p",vote.key+"  "+"●".repeat(Math.min(vote.count,10))+" "+vote.count+" ");
    const set=delta=>{
      vote.count=Math.max(0,Math.min(999,vote.count+delta));
      const next=votes.map(v=>v.key+" | "+v.count).join("\n");if(next.length<=1500)update(id,{text:next});
    };
    row.append(btn("+",()=>set(1)),btn("−",()=>set(-1)));item.append(row);
   }break;}
 case "checklist":{
   item.append(text(t("Tasks; [x] means complete","Задачи; [x] означает выполнено")));
   for(const [index,line] of i.text.split("\n").entries())if(line.trim()){
    const check=make("input");check.type="checkbox";check.checked=line.startsWith("[x] ");
    const row=make("label",line.replace(/^\[x\] /,""));row.prepend(check);item.append(row);
    check.onchange=()=>{const entries=i.text.split("\n");entries[index]=(check.checked?"[x] ":"")+line.replace(/^\[x\] /,"");
       const value=entries.join("\n");if(value.length<=1500)update(id,{text:value});else render();};
   }break;}
 case "bar":case "circle":{
   item.append(value(t("Percent","Процент"),0,100,1,"range"));const p=make(kind==="bar"?"progress":"meter");p.max=100;p.value=i.value;
   if(kind==="circle"){p.className="local-circle";p.style.setProperty("--progress",Math.round(i.value)+"%");}
   item.append(p);result(i.value+"%");break;}
 case "wheel":case "stack":{
  const index=Math.max(0,Math.min(lines.length-1,Math.floor(i.value)));
  item.append(text(),btn(kind==="wheel"?t("Spin","Крутить"):t("Next sticky","Следующий стикер"),()=>{
    if(lines.length)update(id,{value:kind==="wheel"?random(lines.length):(index+1)%lines.length});
  }));result(lines[index]??"—");break;}
 case "dice":item.append(value(t("Sides","Грани"),2,100),btn(t("Roll","Бросить"),()=>update(id,{stamp:random(Math.max(2,Math.floor(i.value)))+1})));result(i.stamp??"—");break;
 case "flip":item.append(text(t("Front and back, one line each","Лицевая и обратная сторона, по строке")),btn(t("Flip","Перевернуть"),()=>update(id,{value:i.value?0:1})));result(i.text.split("\n")[i.value?1:0]??"—");break;
 case "poll":case "matrix":{
   const matrix=kind==="matrix";
   item.append(text(matrix?t("Option | score | score; one row per option","Вариант | оценка | оценка; по строке на вариант"):t("Option | votes; one row per option","Вариант | голоса; по строке на вариант")));
   const table=make("ol");
   const rows=lines.map(line=>{const [key,...vals]=line.split("|").map(p=>p.trim());return {key,score:vals.reduce((s,n)=>s+(Number.isFinite(Number(n))?Number(n):0),0)};});
   for(const row of rows.sort((a,b)=>b.score-a.score))table.append(make("li",row.key+": "+row.score));item.append(table);break;}
 case "scale":case "slider":case "rating":item.append(value(t("Score","Оценка"),kind==="scale"?-5:0,kind==="slider"?100:5,1,"range"));result(i.value);break;
 case "tshirt":case "points":{
  const options=kind==="tshirt"?["XS","S","M","L","XL","XXL"]:["0","1","2","3","5","8","13","21"];
  const picker=make("select");picker.setAttribute("aria-label",labels[kind]);for(const [n,s] of options.entries())picker.append(option(n,s));picker.value=i.value;
  picker.onchange=()=>update(id,{value:Number(picker.value)});item.append(picker);result(options[i.value]);break;}
 case "calculator":{
   item.append(text(t("Two numbers separated by a space","Два числа через пробел")));
   const [a,b]=i.text.trim().split(/\s+/).map(Number);
   for(const [operator,calculate] of [["+",()=>a+b],["−",()=>a-b],["×",()=>a*b],["÷",()=>a/b]])item.append(btn(operator,()=>{const n=calculate();if(Number.isFinite(n)&&Math.abs(n)<=1e12)update(id,{value:n});else result(t("Invalid result","Некорректный результат"));}));
   result(i.value);break;}
 case "palette":{
   item.append(text(t("HEX colors, one per line","Цвета HEX, по одному на строку")));
   for(const color of lines)if(/^#[0-9a-f]{6}$/i.test(color.trim())){
    const swatch=make("span",color.trim());swatch.className="local-swatch";swatch.style.borderColor=color.trim();item.append(swatch);
   }break;}
 }
 item.append(btn(t("Delete","Удалить"),()=>remove(id)));return item;
}
function comment(i){
 const row=make("article"),id=i.id;
 const selected=[...(api.getSelection?.()??[])][0];
 const cards=api.getCards?.()??[], card=cards.find(c=>c.id===i.objectId);
 row.append(make("small",i.objectId?(card?(card.text?.slice(0,70)||t("Linked card","Связанная карточка")):t("Card removed","Карточка удалена")):t("Unlinked","Без привязки")));
 row.append(control("textarea",t("Comment","Комментарий"),i.text,v=>update(id,{text:v},false),{rows:3,maxLength:1000}));
 row.append(control("input",t("Color","Цвет"),i.color,v=>update(id,{color:v},false),{type:"color"}));
 for(const axis of ["x","y"])row.append(control("input",axis.toUpperCase(),i[axis],v=>update(id,{[axis]:v===""?null:Math.max(-100000,Math.min(100000,Number(v)))},false),{type:"number",min:-100000,max:100000,step:"any"}));
 if(selected)row.append(btn(t("Link to selection","Привязать к выделению"),()=>update(id,{objectId:selected})));
 if(i.objectId)row.append(btn(t("Unlink","Отвязать"),()=>update(id,{objectId:null})));
 row.append(btn(i.resolved?t("Reopen","Открыть снова"):t("Resolve","Решено"),()=>update(id,{resolved:!i.resolved})));
 const file=make("input");file.type="file";file.setAttribute("aria-label",t("Local attachment","Локальное вложение"));
 file.onchange=async()=>{
  const f=file.files[0];if(!f)return;if(f.size>33000){status.textContent=t("Attachment too large (33 KB)","Вложение слишком большое (33 КБ)");return;}
  try{const bytes=new Uint8Array(await f.arrayBuffer());if(dialog.open&&current(id))
   update(id,{attachment:{name:f.name.slice(0,100)||"attachment",data:btoa(String.fromCharCode(...bytes))}});}
  catch{status.textContent=t("Could not read the file","Не удалось прочитать файл");}
 };
 row.append(file);
 if(i.attachment){
  row.append(btn(i.attachment.name,()=>{
    const bytes=Uint8Array.from(atob(i.attachment.data),c=>c.charCodeAt(0));
    const a=make("a");a.href=URL.createObjectURL(new Blob([bytes],{type:"application/octet-stream"}));a.download=i.attachment.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }),btn(t("Remove attachment","Убрать вложение"),()=>update(id,{attachment:null})));
 }
 row.append(btn(t("Delete","Удалить"),()=>remove(id)));return row;
}
return {open,close};
}
})();