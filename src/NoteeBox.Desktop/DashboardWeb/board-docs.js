(() => {
  "use strict";
  window.NoteeBoxDocs = {mount};
  function mount(host, api) {
    const ru=api.lang==="ru", slides=api.mode==="slides";
    const t=(en,ruText)=>ru?ruText:en;
    const caption=slides?t("Presentation","Презентация"):t("Documents","Документы");
    const text={text:t("Text","Текст"),heading:t("Heading","Заголовок"),bullet:t("List item","Пункт списка"),check:t("Checklist item","Пункт чек-листа"), number:t("Numbered item","Нумерованный пункт"), quote:t("Quote","Цитата"), divider:t("Divider","Разделитель"), code:t("Code / preformatted","Код / форматированный текст"), toc:t("Table of contents","Оглавление")};
    const unnamed=slides?t("Untitled slide","Слайд без названия"):t("Untitled document","Документ без названия");
    const make=(tag,label="")=>{const el=document.createElement(tag);el.textContent=label;return el;};
    const button=(label,fn)=>{const b=make("button",label);b.type="button";b.onclick=fn;return b;};
    const dialog=make("dialog"); dialog.className="board-docs"; dialog.setAttribute("aria-label",caption);
    const list=make("ol"), editor=make("section"), status=make("p"), player=make("section");
    const toolbar=make("div"), columns=make("div"), title=make("h2",caption);
    status.role="status"; player.className="board-docs-player"; player.hidden=true; columns.className="board-docs-columns";
    columns.append(list,editor); dialog.append(title,toolbar,columns,status,player); host.append(dialog);
    let data,index=0,dirty=false,frame=0;
    const selected=()=>data.items[index];
    const changed=()=>{dirty=true;status.textContent=t("Unsaved changes","Несохранённые изменения");};
    const titleOf=item=>item.title.trim()||unnamed;
    function open() {
      if(dialog.open)return;
      data=structuredClone(api.getData()??{items:[]}); index=0;dirty=false;
      status.textContent="";dialog.showModal();render();
    }
    function close() {
      if(!dialog.open)return;
      if(!dirty||window.confirm(t("Discard unsaved changes?","Отменить несохранённые изменения?")))dialog.close();
    }
    dialog.addEventListener("cancel",e=>{e.preventDefault(); if(!player.hidden) stop(); else close();});
    dialog.addEventListener("close",()=>{if(!player.hidden)stop();});
    function save() {
      if(api.commit(structuredClone(data))===false){status.textContent=t("Could not save. Your edits are still here.","Не удалось сохранить. Правки остались в редакторе.");return;}
      dirty=false;status.textContent=t("Saved","Сохранено");
    }
    function move(array,i,delta) {
      const j=i+delta;if(j<0||j>=array.length)return i;
      [array[i],array[j]]=[array[j],array[i]];changed();return j;
    }
    function render() {
      list.replaceChildren();editor.replaceChildren();
      add.disabled=data.items.length>=32; present.disabled=!data.items.length;
      for(const [i,item] of data.items.entries()) {
        const li=make("li"), pick=button(titleOf(item),()=>{index=i;render();});
        if(i===index)pick.setAttribute("aria-current","true");
        li.append(pick);list.append(li);
      }
      const item=selected();if(!item)return;
      const name=make("input");name.maxLength=100;name.value=item.title;
      name.setAttribute("aria-label",t("Title","Название"));
      name.oninput=()=>{item.title=name.value;list.children[index].firstElementChild.textContent=titleOf(item);changed();};
      const controls=make("div");
      const up=button(t("Move up","Выше"),()=>{index=move(data.items,index,-1);render();});up.disabled=index===0;
      const down=button(t("Move down","Ниже"),()=>{index=move(data.items,index,1);render();});down.disabled=index===data.items.length-1;
      controls.append(up,down,button(t("Delete","Удалить"),()=>{
        if(window.confirm(t("Delete this item?","Удалить этот элемент?"))){
          data.items.splice(index,1);index=Math.max(0,Math.min(index,data.items.length-1));changed();render();
        }
      }));
      if(slides)controls.append(button(t("Duplicate slide","Дублировать слайд"),()=>{
        if(data.items.length>=32)return;
        const copy=structuredClone(item);copy.id=crypto.randomUUID();
        for(const b of copy.blocks)b.id=crypto.randomUUID();
        data.items.splice(++index,0,copy);changed();render();
      }));
      editor.append(name,controls);
      if(slides){
        const note=make("textarea");note.value=item.notes??"";note.rows=3;note.maxLength=1000;
        note.setAttribute("aria-label",t("Speaker notes","Заметки докладчика"));
        note.placeholder=t("Speaker notes (not shown during presentation)","Заметки докладчика (не видны в показе)");
        note.oninput=()=>{item.notes=note.value;changed();};editor.append(note);
      }
      for(const [i,block] of item.blocks.entries()) {
        const row=make("div");row.className="board-docs-block";
        const field=make("textarea");field.value=block.text;field.maxLength=1000;
        field.rows=2;field.setAttribute("aria-label",text[block.kind]+ " "+(i+1));
        field.oninput=()=>{block.text=field.value;changed();};
                row.append(make("span",text[block.kind]));
        if(block.kind==="toc"){
          row.append(printBlock(block,item));
          for(const input of editor.querySelectorAll("textarea[data-heading]"))
            input.addEventListener("input",()=>row.querySelector("nav")?.replaceWith(printBlock(block,item)));
        }else if(block.kind==="divider")row.append(make("hr"));
        else {if(block.kind==="heading")field.dataset.heading="";row.append(field);}
        if(block.kind==="check") {
          const check=make("input");check.type="checkbox";check.checked=block.checked;
          check.setAttribute("aria-label",t("Completed","Выполнено")+" "+(i+1));
          check.onchange=()=>{block.checked=check.checked;changed();};row.append(check);
        }
        const up=button("↑",()=>{move(item.blocks,i,-1);render();});up.disabled=i===0;up.title=t("Move block up","Поднять блок");
        const down=button("↓",()=>{move(item.blocks,i,1);render();});down.disabled=i===item.blocks.length-1;down.title=t("Move block down","Опустить блок");
        row.append(up,down,button(t("Remove block","Удалить блок"),()=>{item.blocks.splice(i,1);changed();render();}));
        editor.append(row);
      }
      const options=make("select"); options.setAttribute("aria-label",t("Add block","Добавить блок"));
      const placeholder=make("option",t("Add block…","Добавить блок…"));placeholder.value="";options.append(placeholder);
      for(const [kind,label] of Object.entries(text)){const option=make("option",label);option.value=kind;options.append(option);}
      options.disabled=item.blocks.length>=60;
      options.onchange=()=>{if(options.value&&item.blocks.length<60){
        item.blocks.push({id:crypto.randomUUID(),kind:options.value,text:"",checked:false});changed();render();
        [...editor.querySelectorAll("textarea")].at(-1)?.focus();
      }};
      editor.append(options);
    }
    const headings=item=>item.blocks.filter(b=>b.kind==="heading" && b.text.trim());
    function printBlock(block,item,index=0) {
      switch(block.kind){
        case "divider":return make("hr");
        case "code":return make("pre",block.text);
        case "quote":return make("blockquote",block.text);
        case "toc":{
          const toc=make("nav"),list=make("ol");toc.setAttribute("aria-label",text.toc);
          for(const h of headings(item))list.append(make("li",h.text)); toc.append(list);return toc;
        }
        case "number":return make("p",index+". "+block.text);
        case "heading":return make("h3",block.text);
        default:return make("p",(block.kind==="bullet"?"• ":block.kind==="check"?(block.checked?"☑ ":"☐ "):"")+block.text);
      }
    }
    const escapeHtml=value=>value.replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
    const escapeMd=value=>value.replace(/[\\`*_{}\[\]()#+.!|<>-]/g,char=>"\\"+char);
    const headingId=(i,j)=>"guide-"+i+"-"+j;
    function renderExport(format) {
      return data.items.map((item,itemIndex)=>{
        let ordered=0, head=0;
        const lines=item.blocks.map(block=>{
          if(block.kind==="number")ordered++;else ordered=0;
          if(format==="txt")return printBlock(block,item,ordered).textContent;
          const raw=block.text,v=escapeHtml(raw), m=escapeMd(raw);
          switch(block.kind){
            case "heading": return format==="html"?"<h2 id=\""+headingId(itemIndex,head++)+"\">"+v+"</h2>":"## "+m;
            case "divider":return format==="html"?"<hr>":"---";
            case "quote":return format==="html"?"<blockquote>"+v+"</blockquote>":m.split("\n").map(line=>"> "+line).join("\n");
            case "code":{
              if(format==="html")return "<pre><code>"+v+"</code></pre>";
              const longest=Math.max(2,...Array.from(raw.matchAll(/`+/g),match=>match[0].length));
              const fence="`".repeat(longest+1);return fence+"\n"+raw+"\n"+fence;
            }
            case "toc":return format==="html"?"<nav><ol>"+headings(item).map((h,i)=>"<li><a href=\"#"+headingId(itemIndex,i)+"\">"+escapeHtml(h.text)+"</a></li>").join("")+"</ol></nav>":
              headings(item).map((h,i)=>(i+1)+". "+escapeMd(h.text)).join("\n");
            case "number":return format==="html"?"<ol start=\""+ordered+"\"><li>"+v+"</li></ol>":ordered+". "+m;
            case "bullet":return format==="html"?"<ul><li>"+v+"</li></ul>":"- "+m;
            case "check":return format==="html"?"<p>"+(block.checked?"☑ ":"☐ ")+v+"</p>":"- ["+(block.checked?"x":" ")+"] "+m;
            default:return format==="html"?"<p>"+v+"</p>":m;
          }
        });
        if(format==="html")return "<section><h1>"+escapeHtml(titleOf(item))+"</h1>"+lines.join("\n")+"</section>";
        return (format==="md"?"# ":slides?(itemIndex+1)+". ":"")+titleOf(item)+"\n"+lines.join(format==="md"?"\n\n":"\n");
      }).join("\n\n");
    }
    function slideAt(i) {
      frame=Math.max(0,Math.min(i,data.items.length-1));
      const item=data.items[frame];if(!item)return;
      const body=make("article");let ordered=0;body.append(make("h2",titleOf(item)),...item.blocks.map(b=>printBlock(b,item,ordered=b.kind==="number"?ordered+1:0)));
      const prev=button(t("Previous","Назад"),()=>slideAt(frame-1));prev.disabled=frame===0;
      const next=button(t("Next","Вперёд"),()=>slideAt(frame+1));next.disabled=frame===data.items.length-1;
      player.replaceChildren(body,prev,make("span",(frame+1)+" / "+data.items.length),next,
        button(t("Exit slideshow","Выйти из показа"),stop));
    }
    function stop(){player.hidden=true;if(document.fullscreenElement===player)void document.exitFullscreen().catch(()=>{});}
    player.tabIndex=0;
    player.onkeydown=e=>{
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();slideAt(frame+(e.key==="ArrowRight"?1:-1));}
      if(e.key==="Escape"){e.preventDefault();e.stopPropagation();stop();}
    };
    document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement&&!player.hidden)player.focus();});
    const add=button(slides?t("New slide","Новый слайд"):t("New document","Новый документ"),()=>{
      data.items.push({id:crypto.randomUUID(),title:"",blocks:[]});index=data.items.length-1;changed();render();editor.querySelector("input").focus();
    });
    const present=button(t("Present","Начать показ"),()=>{
      if(!data.items.length)return;
      player.hidden=false;slideAt(index);player.focus();
      const p=player.requestFullscreen?.(); if(p)p.catch(()=>{});
    });
    function download(format) {
      let content=renderExport(format);
      if(format==="html")content="<!doctype html><html><meta charset=\"utf-8\"><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; base-uri 'none'; form-action 'none'\"><title>NoteeBox</title><body>"+content+"</body></html>";
      const mime=format==="html"?"text/html":format==="md"?"text/markdown":"text/plain";
      const href=URL.createObjectURL(new Blob([content],{type:mime+";charset=utf-8"}));
      const a=make("a");a.href=href;a.download=(slides?"NoteeBox-slides.":"NoteeBox-documents.")+format;a.click();
      setTimeout(()=>URL.revokeObjectURL(href),1000);
    }
    toolbar.append(add,button(t("Save","Сохранить"),save),button(t("Export as text","Экспортировать в текст"),()=>download("txt")),
      button(t("Export Markdown","Экспорт Markdown"),()=>download("md")),button(t("Export HTML","Экспорт HTML"),()=>download("html")));
    if(slides)toolbar.append(present);
    toolbar.append(button(t("Close","Закрыть"),close));
    return {open,close};
  }
})();