/* Whole-object formatting for text, notes and labels. No HTML or unmanaged font URLs. */
(() => {
  "use strict";
  const family=Object.freeze({
    system:"",
    sans:"Arial, Helvetica, sans-serif",
    serif:"Georgia, 'Times New Roman', serif",
    mono:"Consolas, 'Courier New', monospace"
  });
  const choices=Object.freeze({
    font:Object.freeze(Object.keys(family)),
    align:Object.freeze(["auto","left","center","right","justify"])
  });
  const base=Object.freeze({
    font:"system",size:null,textColor:null,background:null,bold:false,italic:false,underline:false,strike:false,
    align:"auto",lineHeight:null,letterSpacing:null
  });
  const hex=/^#[0-9a-f]{6}$/i;
  const number=(x,min,max,integer=false)=>typeof x==="number"&&Number.isFinite(x)&&x>=min&&x<=max&&(!integer||Number.isInteger(x))?x:null;
  function color(x){return typeof x==="string"&&hex.test(x)?x.toLowerCase():null;}
  function normalize(value) {
    if(!value||typeof value!=="object")return null;
    const result={
      font:choices.font.includes(value.font)?value.font:base.font,size:number(value.size,8,96,true),
      textColor:color(value.textColor),background:color(value.background),bold:value.bold===true,italic:value.italic===true,
      underline:value.underline===true,strike:value.strike===true,
      align:choices.align.includes(value.align)?value.align:base.align,lineHeight:number(value.lineHeight,.8,3),
      letterSpacing:number(value.letterSpacing,-2,12)
    };
    return Object.keys(base).some(key=>base[key]!==result[key])?result:null;
  }
  function paint(node,value) {
    if(!node?.style)return;
    const f=normalize(value)??base;
    node.style.fontFamily=family[f.font];
    node.style.fontSize=f.size===null?"":f.size+"px";
    node.style.color=f.textColor??"";
    node.style.backgroundColor=f.background??"";
    node.style.fontWeight=f.bold?"700":"";
    node.style.fontStyle=f.italic?"italic":"";
    node.style.textDecorationLine=[f.underline?"underline":"",f.strike?"line-through":""].filter(Boolean).join(" ");
    node.style.textAlign=f.align==="auto"?"":f.align;
    node.style.lineHeight=f.lineHeight===null?"":String(f.lineHeight);
    node.style.letterSpacing=f.letterSpacing===null?"":f.letterSpacing+"px";
  }
  const texts = {
    en: { title:"Text formatting", preview:"Preview", sample:"Text on the board", font:"Font", system:"Board default", sans:"Sans serif",
      serif:"Serif", mono:"Monospace", auto:"Board default", size:"Size, px", textColor:"Text color", background:"Text background",
      default:"Auto", lineHeight:"Line spacing", letterSpacing:"Letter spacing, px", bold:"Bold", italic:"Italic", underline:"Underline",
      strike:"Strikethrough", align:"Alignment", left:"Left", center:"Center", right:"Right", justify:"Justify",
      reset:"Reset", cancel:"Cancel", save:"Apply", invalidColor:"Use a HEX color in the form #RRGGBB.",
      error:"Could not change formatting. The object may be locked or changed.", hint:"Applies to the entire object. Text and geometry are kept." },
    ru: { title:"Формат текста", preview:"Предпросмотр", sample:"Текст на доске", font:"Шрифт", system:"По умолчанию", sans:"Без засечек",
      serif:"С засечками", mono:"Моноширинный", auto:"По умолчанию", size:"Размер, px", textColor:"Цвет текста", background:"Фон текста",
      default:"Авто", lineHeight:"Межстрочный интервал", letterSpacing:"Межсимвольный интервал, px", bold:"Жирный", italic:"Курсив", underline:"Подчёркнутый",
      strike:"Зачёркнутый", align:"Выравнивание", left:"Слева", center:"По центру", right:"Справа", justify:"По ширине",
      reset:"Сбросить", cancel:"Отмена", save:"Применить", invalidColor:"Укажи HEX-цвет в формате #RRGGBB.",
      error:"Не удалось сохранить формат. Объект мог быть заблокирован или изменён.", hint:"Формат относится ко всему объекту. Текст, размеры и положение сохранятся." }
  };
  const make=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label!=null)n.textContent=label;return n;};
  const action=(label,fn,cls="bt-button")=>{const b=make("button",cls,label);b.type="button";b.addEventListener("click",fn);return b;};
  const label=(title,input,cls="bt-label")=>{const n=make("label",cls);n.append(make("span",null,title),input);return n;};
  function mount(host,{lang="en",commit}) {
    const t=texts[lang==="ru"?"ru":"en"],modal=make("dialog","bt-dialog"),form=make("form","bt-form");
    const heading=make("h3",null,t.title),hint=make("p","bt-muted",t.hint),grid=make("div","bt-grid"),status=make("p","bt-status");
    const preview=make("textarea","bt-preview");preview.readOnly=true;preview.spellcheck=false;preview.rows=4;
    modal.setAttribute("aria-label",t.title);status.setAttribute("role","alert");
    const fields={},toggles={},swatches={};
    const select=(key,values)=>{
      const s=make("select","bt-control");
      s.name=key;
      for(const value of values){const o=make("option",null,t[value]);o.value=value;s.append(o);}
      s.addEventListener("change",refresh);fields[key]=s;grid.append(label(t[key],s));
    };
    const numeric=(key,min,max,step)=>{
      const input=make("input","bt-control");input.type="number";input.name=key;input.min=min;input.max=max;input.step=step;input.placeholder=t.default;
      input.addEventListener("input",refresh);fields[key]=input;grid.append(label(t[key],input));
    };
    const tone=(key,first)=>{
      const wrap=make("div","bt-color-row"),name=make("span","bt-field-label",t[key]),raw=make("input","bt-control"),picker=make("input","bt-color");
      raw.type="text";raw.name=key;raw.maxLength=7;raw.autocomplete="off";raw.spellcheck=false;raw.placeholder=t.default;raw.setAttribute("aria-label",t[key]);
      picker.type="color";picker.setAttribute("aria-label",t[key]);picker.value=first;
      const reset=action(t.default,()=>{raw.value="";refresh();},"bt-color-reset");
      raw.addEventListener("input",refresh);picker.addEventListener("input",()=>{raw.value=picker.value;refresh();});
      swatches[key]={picker,first,reset};
      fields[key]=raw;wrap.append(name,picker,raw,reset);grid.append(wrap);
    };
    select("font",choices.font);select("align",choices.align);
    numeric("size",8,96,1);numeric("lineHeight",.8,3,"any");numeric("letterSpacing",-2,12,"any");
    const styleFlags=make("div","bt-flags");styleFlags.setAttribute("role","group");styleFlags.setAttribute("aria-label",t.title);
    for(const [key,glyph] of [["bold","B"],["italic","I"],["underline","U"],["strike","S"]]){
      const button=action(glyph,()=>{setToggle(key,button.getAttribute("aria-pressed")!=="true");refresh();},"bt-button bt-flag bt-"+key);
      button.title=t[key];button.dataset.flag=key;button.setAttribute("aria-label",t[key]);toggles[key]=button;styleFlags.append(button);
    }
    grid.append(styleFlags);
    tone("textColor","#1b2535");tone("background","#fff3cc");
    const footer=make("div","bt-actions"),save=make("button","bt-button bt-primary",t.save);
    save.type="submit";
    footer.append(action(t.reset,()=>fill(null),"bt-button bt-reset"),action(t.cancel,close),save);
    form.append(heading,hint,grid,label(t.preview,preview),status,footer);modal.append(form);host.append(modal);
    let active=null,opener=null,token=0;

    function setToggle(key,pressed){toggles[key].setAttribute("aria-pressed",String(pressed));}
    function draft() {
      const current={};
      for(const [key,input]of Object.entries(fields)){
        if(swatches[key]){
          const v=input.value.trim();
          input.setCustomValidity(!v||hex.test(v)?"":t.invalidColor);
          swatches[key].picker.value=color(v)||swatches[key].first;swatches[key].reset.disabled=!v;
          current[key]=v||null;
        }else current[key]=input.type==="number"?(input.value===""?null:input.valueAsNumber):input.value;
      }
      for(const [key,button]of Object.entries(toggles))current[key]=button.getAttribute("aria-pressed")==="true";
      return normalize(current);
    }
    function refresh(){paint(preview,draft());status.textContent="";}
    function fill(value) {
      const f=normalize(value)??base;
      for(const [key,input]of Object.entries(fields))input.value=f[key]??"";
      for(const key of Object.keys(toggles))setToggle(key,f[key]);
      refresh();
    }
    function open(card) {
      if(!card?.id)return false;
      token++;if(!modal.open)opener=document.activeElement;
      active=card.id;save.disabled=false;status.textContent="";
      preview.dataset.shape=card.shape==="text"?"text":!card.shape||card.shape==="sticky"?"sticky":"shape";
      preview.dataset.color=card.color||"";
      preview.value=card.text||t.sample;
      fill(card.format);
      if(!modal.open)modal.showModal();
      fields.font.focus({preventScroll:true});
      return true;
    }
    function close(){token++;active=null;if(modal.open)modal.close();}
    modal.addEventListener("cancel",e=>{e.preventDefault();close();});
    modal.addEventListener("close",()=>{if(!modal.open&&opener?.isConnected)opener.focus({preventScroll:true});});
    form.addEventListener("submit",async e=>{
      e.preventDefault();if(!active||save.disabled)return;
      const value=draft();if(!form.reportValidity())return;
      const run=token,id=active;save.disabled=true;
      try{
        const result=await commit(id,value);
        if(run!==token)return;
        if(result===true){close();return;}
      }catch{ /* Present commit errors through the board's normal status. */ }
      if(run===token){status.textContent=t.error;save.disabled=false;}
    });
    return {open,close};
  }
  window.NoteeBoxTextStyle=Object.freeze({mount,paint,normalize,fontFamily:family});
})();
