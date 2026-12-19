/* Local code documents. Highlighting is lexical, read-only and never evaluation. */
(() => {
  "use strict";
  const languages = Object.freeze(["plain","javascript","typescript","json","python","java","sql","bash","powershell","html","css","yaml","markdown","rust","go","c","cpp","csharp"]);
  const names = Object.freeze({javascript:"JavaScript",typescript:"TypeScript",json:"JSON",python:"Python",java:"Java",sql:"SQL",bash:"Bash",powershell:"PowerShell",html:"HTML",css:"CSS",yaml:"YAML",markdown:"Markdown",rust:"Rust",go:"Go",c:"C",cpp:"C++",csharp:"C#"});
  const strings = {
    en:{title:"Code blocks", add:"New block", close:"Close", list:"Saved code blocks", empty:"No code blocks yet. Create one to save a snippet on this board.", name:"Name", language:"Language", code:"Source code", preview:"Preview", edit:"Edit", wrap:"Wrap long lines", save:"Save", remove:"Delete",
      copy:"Copy", download:"Download as text", copied:"Code copied.", copyFailed:"Clipboard is unavailable. You can still select and copy the text.", failed:"Could not save this block.", total:"Board limit: 150,000 characters in code blocks.", limit:"A board can store up to 30 code blocks.", required:"Enter a name for the block.", saved:"Code block saved.", deleted:"Code block deleted.", confirmDelete:"Delete this code block?", discard:"Discard unsaved changes?", plain:"Plain text", editing:"Editing", lexer:"Syntax preview", count:"characters"},
    ru:{title:"Блоки кода", add:"Новый блок", close:"Закрыть", list:"Сохранённые блоки", empty:"Блоков пока нет. Создай блок, чтобы сохранить фрагмент кода на этой доске.", name:"Название", language:"Язык", code:"Исходный код", preview:"Предпросмотр", edit:"Редактировать", wrap:"Переносить длинные строки", save:"Сохранить", remove:"Удалить",
      copy:"Копировать", download:"Скачать как текст", copied:"Код скопирован.", copyFailed:"Буфер обмена недоступен. Код можно выделить и скопировать вручную.", failed:"Не удалось сохранить блок.", total:"Лимит доски: 150 000 символов во всех блоках кода.", limit:"На одной доске можно сохранить до 30 блоков кода.", required:"Укажи название блока.", saved:"Блок сохранён.", deleted:"Блок удалён.", confirmDelete:"Удалить этот блок кода?", discard:"Отменить несохранённые изменения?", plain:"Обычный текст", editing:"Редактирование", lexer:"Предпросмотр синтаксиса", count:"символов"},
  };
  const maxItems=30, maxTitle=80, maxCode=10_000, maxTotal=150_000;
  const jsWords="as async await break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch this throw try typeof var void while with yield";
  const cWords="auto break case char const continue default do double else enum extern float for goto if inline int long register return short signed sizeof static struct switch typedef union unsigned void volatile while";
  const words={
    javascript:jsWords,
    typescript:jsWords+" abstract any boolean declare enum implements infer interface keyof module namespace never number object private protected public readonly satisfies string symbol type unknown",
    json:"",python:"and as assert async await break class continue def del elif else except finally for from global if import in is lambda match case nonlocal not or pass raise return try while with yield",java:"abstract assert boolean break byte case catch char class continue default do double else enum extends final finally float for if implements import instanceof int interface long module native new package private protected public record return sealed short static super switch synchronized this throw throws transient try var void volatile while",
    sql:"add all alter and as asc begin between by case check column commit constraint create database default delete desc distinct drop else end except exists foreign from full group having in index inner insert into is join key left like limit not on or order outer primary references returning right rollback select set table then union unique update values view when where with",
    bash:"case do done elif else esac export fi for function if in local readonly return select then time until while",
    powershell:"begin break catch class continue data do dynamicparam else elseif end enum exit filter finally for foreach from function if in param process return switch throw trap try until using var while workflow",
    css:"important inherit initial revert unset",
    rust:"as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait type unsafe use where while",
    go:"break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var",
    c:cWords,cpp:cWords+" alignas bool class concept constexpr consteval delete explicit export friend namespace new noexcept nullptr operator private protected public requires template this throw try typename using virtual",csharp:"abstract as base bool break byte case catch checked class const continue decimal default delegate do double else enum event explicit extern finally fixed float for foreach get if implicit in int interface internal is lock long namespace new object operator out override params private protected public readonly record ref return sbyte sealed set short sizeof stackalloc static string struct switch this throw try typeof uint ulong unchecked unsafe ushort using var virtual void while async await yield",
  };
  const keywordSets=Object.fromEntries(Object.entries(words).map(([id,w])=>[id,new Set(w.split(" ").filter(Boolean))]));
  const literalWords=new Set("true false null none nil undefined nan infinity nullptr".split(" "));
  const slashLanguages=new Set(["javascript","typescript","java","css","rust","go","c","cpp","csharp"]);
  const hashLanguages=new Set(["python","bash","powershell","yaml"]);
  const hashVariable=new Set(["bash","powershell","javascript","typescript"]);
  const identifier=/[A-Za-z_$][\w$]*/y, dashedIdentifier=/[A-Za-z_$][\w$-]*/y;
  const number=/(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d[\d_]*)?)/y;
  const plainPart=(source,start,end,type)=>({s:source.slice(start,end),type});
  let serial=0;

  // Single-pass bounded tokenizer. Unsupported constructs remain plain text.
  function tokenize(source,language) {
    source=String(source).slice(0,maxCode);
    if (language==="plain") return [plainPart(source,0,source.length,"")];
    const parts=[];
    function append(start,end,type) {
      if(end>start) parts.push(plainPart(source,start,end,type));
    }
    function untilLine(i) {
      const end=source.indexOf("\n",i);
      return end===-1?source.length:end;
    }
    let i=0, plain=0;
    while (i<source.length) {
      let e=i+1,type="";
      const c=source[i],next=source[i+1];
      if ((slashLanguages.has(language)&&c==="/"&&next==="/"&&language!=="css")||(hashLanguages.has(language)&&c==="#")||(language==="sql"&&c==="-"&&next==="-")) {
        e=untilLine(i);type="comment";
      } else {
        const close=(slashLanguages.has(language)||language==="sql")&&c==="/"&&next==="*" ? "*/" :
          language==="powershell"&&c==="<"&&next==="#" ? "#>" :
          (language==="html"||language==="markdown")&&source.startsWith("<!--",i) ? "-->" : "";
        if(close){const at=source.indexOf(close,i+2);e=at<0?source.length:at+close.length;type="comment";}
        else if((language==="html"&&c==="<"&&/[a-zA-Z/!?]/.test(next??""))||(language==="markdown"&&c==="#"&&(i===0||source[i-1]==="\n"))){
          if(language==="markdown"){e=untilLine(i);type="keyword";}
          else { e=i+1;let q="";
            while(e<source.length){const ch=source[e++];if(q){if(ch===q)q="";}else if(ch==="'"||ch==='"')q=ch;else if(ch===">")break;else if(ch==="<"){e--;break;}}
            type="tag";
          }
        } else if(c==='"'||c==="'"||(c.charCodeAt(0)===96&&["javascript","typescript","go","markdown","powershell"].includes(language))){
          const triple=language==="python"&&source.startsWith(c.repeat(3),i), delimiter=triple?c.repeat(3):c;
          e=i+delimiter.length;
          while(e<source.length){
            if(source.startsWith(delimiter,e)){
              e+=delimiter.length;
              if(language==="sql"&&source[e]===c){e++;continue;}
              break;
            }
            if(source[e]==="\\"&&e+1<source.length&&language!=="sql"){e+=2;continue;}
            if(source[e]==="\n"&&!triple&&c.charCodeAt(0)!==96&&language!=="sql")break;
            e++;
          }
          type="string";
          if(language==="json"&&c==='"'){
            let j=e;while(j<source.length&&/\s/.test(source[j]))j++;
            if(source[j]===":")type="key";
          }
        } else if (/[0-9]/.test(c)) {
          number.lastIndex=i;
          const match=number.exec(source);if(match){e=number.lastIndex;type="number";}
        } else if (/[A-Za-z_$]/.test(c)) {
          // Hyphens occur in PowerShell/CSS names; elsewhere they separate expressions.
          const pattern=language==="powershell"||language==="css"||language==="yaml"?dashedIdentifier:identifier;
          pattern.lastIndex=i;
          const match=pattern.exec(source);
          if(match){
            const word=match[0];e=pattern.lastIndex;
            const key=language==="sql"||language==="powershell"||language==="bash"?word.toLowerCase():word;
            if(keywordSets[language]?.has(key))type="keyword";
            else if(literalWords.has(word.toLowerCase()))type="literal";
            else if(c==="$"&&hashVariable.has(language))type="key";
            else if(language==="yaml"){
              let j=e;while(j<source.length&&/[ \t]/.test(source[j]))j++;
              if(source[j]===":")type="key";
            }
          }
        }
      }
      if(type) {append(plain,i,"");append(i,e,type);plain=e;}
      i=e;
    }
    append(plain,source.length,"");
    return parts;
  }

  function element(tag,cls,body) {
    const node=document.createElement(tag);if(cls)node.className=cls;if(body!==undefined)node.textContent=body;return node;
  }
  function button(label,fn,primary=false) {
    const node=element("button","nb-code-button"+(primary?" nb-code-primary":""),label);
    node.type="button";node.addEventListener("click",fn);return node;
  }
  function control(label,node) {
    const wrapper=element("label","nb-code-field");wrapper.append(element("span","",label),node);return wrapper;
  }
  function makeLines(pre,source,language) {
    // Split already-classified tokens by newline so comments/strings spanning lines keep their colors.
    const frag=document.createDocumentFragment();
    let number=0,code;
    const start=()=>{
      const row=element("span","nb-code-line");
      const gutter=element("span","nb-code-line-number");gutter.dataset.line=String(++number);gutter.setAttribute("aria-hidden","true");
      code=element("span","nb-code-line-text");row.append(gutter,code);frag.append(row);
    };
    start();
    function add(s,type){if(s)code.append(type?element("span","nb-code-token-"+type,s):document.createTextNode(s));}
    for(const entry of tokenize(source,language)){
      const lines=entry.s.split("\n");
      for(let i=0;i<lines.length;i++){
        if(i){code.append(document.createTextNode("\n"));start();}
        add(lines[i],entry.type);
      }
    }
    pre.replaceChildren(frag);
  }

  function mount(host,{getData,commit,lang=document.documentElement.lang}={}) {
    const t=strings[lang==="ru"?"ru":"en"], dialog=element("dialog","nb-code-dialog");
    const header=element("header","nb-code-header"),heading=element("h2","",t.title);
    heading.id="nb-code-title-"+(++serial);dialog.setAttribute("aria-labelledby",heading.id);
    const closeButton=button(t.close,()=>close());header.append(heading,closeButton);
    const workspace=element("div","nb-code-workspace"),sidebar=element("aside","nb-code-sidebar");
    const add=button(t.add,()=>newItem());
    const list=element("div","nb-code-items");list.setAttribute("aria-label",t.list);list.setAttribute("role","group");
    sidebar.append(add,list);
    const empty=element("p","nb-code-empty",t.empty), editor=element("form","nb-code-editor");
    const fields=element("div","nb-code-fields");
    const name=element("input","nb-code-control");name.type="text";name.maxLength=maxTitle;name.autocomplete="off";
    name.required=true;
    const langSelect=element("select","nb-code-control");
    for(const language of languages){const o=element("option","",names[language]??t.plain);o.value=language;langSelect.append(o);}
    fields.append(control(t.name,name),control(t.language,langSelect));
    const modes=element("div","nb-code-modes");
    const editButton=button(t.edit,()=>showMode(false)),previewButton=button(t.preview,()=>showMode(true));
    const wrap=element("input");wrap.type="checkbox";
    const wrapLabel=element("label","nb-code-wrap");wrapLabel.append(wrap,document.createTextNode(t.wrap));
    modes.append(editButton,previewButton,wrapLabel);
    const textarea=element("textarea","nb-code-control nb-code-source");textarea.maxLength=maxCode;
    textarea.setAttribute("aria-label",t.code);textarea.spellcheck=false;textarea.wrap="off";textarea.autocapitalize="off";
    const pre=element("pre","nb-code-preview");pre.setAttribute("aria-label",t.lexer);pre.tabIndex=0;
    const actions=element("div","nb-code-actions");
    const save=element("button","nb-code-button nb-code-primary",t.save);save.type="submit";
    const del=button(t.remove,()=>void deleteItem());
    const counter=element("output","nb-code-count");
    const copy=button(t.copy,()=>void copySource());
    const download=button(t.download,downloadSource);actions.append(save,del,copy,download,counter);
    editor.append(fields,modes,textarea,pre,actions);workspace.append(sidebar,editor,empty);
    const status=element("p","nb-code-message");status.setAttribute("role","status");
    dialog.append(header,workspace,status);host.append(dialog);
    let active=null,baseline=null,preview=false,busy=false,generation=0;

    function items() {
      const result=getData?.()?.items;
      return Array.isArray(result)?result:[];
    }
    function capture() {return {id:active,title:name.value,language:langSelect.value,code:textarea.value};}
    function dirty() {return !!active && (!!baseline && (capture().title!==baseline.title||capture().language!==baseline.language||capture().code!==baseline.code));}
    function allowed() {return !busy&&(!dirty()||window.confirm(t.discard));}
    function msg(value) {status.textContent=value;}
    function setDisabled() {
      for(const field of [closeButton,save,name,langSelect,textarea])field.disabled=busy;
      add.disabled=busy||items().length>=maxItems;
      del.disabled=busy||!items().some(x=>x.id===active);
      copy.disabled=download.disabled=busy||!textarea.value;
      counter.value=textarea.value.length.toLocaleString(lang==="ru"?"ru":"en")+"/"+maxCode.toLocaleString(lang==="ru"?"ru":"en")+" "+t.count;
      for(const b of list.querySelectorAll("button"))b.disabled=busy;
    }
    function renderList() {
      list.replaceChildren();
      for(const item of items()) {
        const row=button(item.title,()=>{if(item.id===active||!allowed())return;assign(item);msg("");});
        row.classList.add("nb-code-item");row.setAttribute("aria-pressed",String(item.id===active));row.title=item.title;
        const hint=element("small","nb-code-item-language",names[item.language]??t.plain);row.append(hint);
        list.append(row);
      }
    }
    function showMode(value) {
      preview=value;
      editButton.setAttribute("aria-pressed",String(!preview));previewButton.setAttribute("aria-pressed",String(preview));
      textarea.hidden=preview;pre.hidden=!preview;pre.classList.toggle("nb-code-wrapped",wrap.checked);
      textarea.wrap=wrap.checked?"soft":"off";
      if(preview) makeLines(pre,textarea.value,langSelect.value);
    }
    function assign(item) {
      active=item?.id??null;baseline=item?{...item}:null;
      name.value=item?.title??"";langSelect.value=languages.includes(item?.language)?item.language:"plain";
      textarea.value=item?.code??"";
      editor.hidden=!active;empty.hidden=!!active;
      renderList();showMode(false);setDisabled();
    }
    function open() {
      if (dialog.open) return;
      generation++;busy=false;assign(items()[0]??null);msg("");
      dialog.showModal();
      (list.firstElementChild??add).focus();
    }
    function close(options={}) {
      if(!dialog.open || !(options?.force===true||allowed()))return false;
      generation++;busy=false;dialog.close();return true;
    }
    function newItem() {
      if(!allowed())return;
      if(items().length>=maxItems){msg(t.limit);return;}
      assign({id:crypto.randomUUID(),title:"",language:"plain",code:""});
      msg("");name.focus();
    }
    async function apply(entries,continuation) {
      busy=true;setDisabled();msg("");const ticket=generation;
      try {
        if(await commit({items:entries})===false){if(generation===ticket)msg(t.failed);return false;}
        if(generation===ticket)continuation();return true;
      } catch {if(generation===ticket)msg(t.failed);return false;}
      finally {if(generation===ticket){busy=false;setDisabled();}}
    }
    async function saveItem(event) {
      event.preventDefault();
      if(busy||!active)return;
      const item=capture();
      item.title=item.title.trim();
      if(!item.title){msg(t.required);name.focus();return;}
      const before=items(), at=before.findIndex(x=>x.id===active);
      if(at<0&&before.length>=maxItems){msg(t.limit);return;}
      const next=[...before];if(at<0)next.push(item);else next[at]=item;
      if(next.reduce((n,x)=>n+x.code.length,0)>maxTotal){msg(t.total);return;}
      await apply(next,()=>{const wasPreview=preview;assign(item);showMode(wasPreview);msg(t.saved);});
    }
    async function deleteItem() {
      if (busy||!active||!items().some(x=>x.id===active)||!window.confirm(t.confirmDelete)) return;
      const next=items().filter(x=>x.id!==active);
      await apply(next,()=>{assign(next[0]??null);msg(t.deleted);(list.firstElementChild??add).focus();});
    }
    async function copySource() {
      try {await navigator.clipboard.writeText(textarea.value);msg(t.copied);}
      catch {msg(t.copyFailed);}
    }
    function downloadSource() {
      const title=name.value.trim().replace(/[^\p{L}\p{N}\p{M} _-]/gu," ").replace(/ +/g," ").trim().slice(0,60);
      const url=URL.createObjectURL(new Blob([textarea.value],{type:"text/plain;charset=utf-8"}));
      const a=element("a");a.href=url;a.download=(title?"NoteeBox - "+title:"NoteeBox code")+".txt";dialog.append(a);
      try{a.click();}finally{a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),30_000);}
    }
    dialog.addEventListener("cancel",e=>{e.preventDefault();close();});
    editor.addEventListener("submit",event=>void saveItem(event));
    editor.addEventListener("keydown",event=>{
      if(!((event.ctrlKey||event.metaKey)&&event.code==="KeyS"))return;
      event.preventDefault();event.stopPropagation();editor.requestSubmit();
    });
    textarea.addEventListener("input",setDisabled);
    langSelect.addEventListener("change",()=>{if(preview)showMode(true);});
    wrap.addEventListener("change",()=>showMode(preview));
    return {open,close};
  }

  window.NoteeBoxCodeTools=Object.freeze({mount,languages});
})();
