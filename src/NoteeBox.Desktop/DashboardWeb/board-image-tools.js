/* Local raster images only. Validate the container before invoking any image decoder. */
(() => {
  "use strict";
  const limits=Object.freeze({ inputBytes:12*1024*1024, inputAxis:8192, inputPixels:16_000_000, axis:1600, item:300_000, total:1_500_000, count:10 });
  const allowed=new Set(["image/png","image/jpeg","image/webp"]);
  const report=(code)=>Object.assign(new Error(code),{code});
  const u32="getUint32",u16="getUint16",four=(d,p)=>String.fromCharCode(d.getUint8(p),d.getUint8(p+1),d.getUint8(p+2),d.getUint8(p+3));
  function dimensions(width,height,mime) {
    if(!width||!height)throw report("invalid");
    if(width>limits.inputAxis||height>limits.inputAxis||width*height>limits.inputPixels)throw report("dimensions");
    return {width,height,mime};
  }

  function png(d) {
    let foundData=false,result;
    // The full bounded file is available. Walk chunks without handing arbitrary bytes to the decoder.
    for(let p=8;p+12<=d.byteLength;){
      const size=d[u32](p),type=four(d,p+4),start=p+8,end=start+size;
      if(end+4>d.byteLength)throw report("invalid");
      if(p===8){
        if(type!=="IHDR"||size!==13)throw report("invalid");
        result=dimensions(d[u32](start),d[u32](start+4),"image/png");
      }else if(type==="IHDR")throw report("invalid");
      if(type==="acTL"||type==="fcTL"||type==="fdAT")throw report("animation");
      if(type==="IDAT")foundData=true;
      if(type==="IEND"){
        if(!foundData||size!==0||end+4!==d.byteLength)throw report("invalid");
        return result;
      }
      p=end+4;
    }
    throw report("invalid");
  }
  const startsOfFrame=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
  function jpeg(d) {
    let result=null,p=2;
    while(p<d.byteLength){
      if(d.getUint8(p++)!==0xff)throw report("invalid");
      while(p<d.byteLength&&d.getUint8(p)===0xff)p++;
      if(p>=d.byteLength)break;
      const marker=d.getUint8(p++);
      if(marker===0xda){
        if(!result||p+2>d.byteLength||d[u16](p)<6||p+d[u16](p)>d.byteLength)throw report("invalid");
        return result;
      }
      if(marker===0||marker===0xd8||marker===0xd9||marker>=0xd0&&marker<=0xd7)throw report("invalid");
      if(marker===1)continue; // TEM is a marker with no payload.
      if(p+2>d.byteLength)break;
      const size=d[u16](p),end=p+size;
      if(size<2||end>d.byteLength)throw report("invalid");
      if(startsOfFrame.has(marker)){
        if(result||size<8)throw report("invalid");
        result=dimensions(d[u16](p+5),d[u16](p+3),"image/jpeg");
      }
      p=end;
    }
    throw report("invalid");
  }
  const little24=(d,p)=>d.getUint8(p)|(d.getUint8(p+1)<<8)|(d.getUint8(p+2)<<16);
  function webp(d) {
    if(d[u32](4,true)+8!==d.byteLength)throw report("invalid");
    let header=null,frame=null,p=12;
    for(;p+8<=d.byteLength;){
      const type=four(d,p),size=d[u32](p+4,true),at=p+8,end=at+size+(size&1);
      if(end>d.byteLength)throw report("invalid");
      if(type==="VP8X"){
        if(header||p!==12||size!==10)throw report("invalid");
        if(d.getUint8(at)&2)throw report("animation");
        header=dimensions(1+little24(d,at+4),1+little24(d,at+7),"image/webp");
      }else if(type==="VP8 "){
        if(frame||size<10||d.getUint8(at)&1||little24(d,at+3)!==0x2a019d)throw report("invalid");
        frame=dimensions(d[u16](at+6,true)&0x3fff,d[u16](at+8,true)&0x3fff,"image/webp");
      }else if(type==="VP8L"){
        if(frame||size<5||d.getUint8(at)!==0x2f)throw report("invalid");
        const bits=d[u32](at+1,true);
        if(bits>>>29)throw report("invalid");
        frame=dimensions(1+(bits&0x3fff),1+((bits>>>14)&0x3fff),"image/webp");
      }else if(type==="ANIM"||type==="ANMF")throw report("animation");
      p=end;
    }
    if(p!==d.byteLength||!frame||header&&(frame.width!==header.width||frame.height!==header.height))throw report("invalid");
    return frame;
  }
  function inspect(input) {
    const d=input instanceof DataView?input:new DataView(input.buffer??input,input.byteOffset??0,input.byteLength);
    if(d.byteLength>limits.inputBytes)throw report("input");
    if(d.byteLength>=33&&d[u32](0)===0x89504e47&&d[u32](4)===0x0d0a1a0a)return png(d);
    if(d.byteLength>=12&&d[u16](0)===0xffd8)return jpeg(d);
    if(d.byteLength>=20&&four(d,0)==="RIFF"&&four(d,8)==="WEBP")return webp(d);
    throw report("type");
  }
  function rawBytes(data) {
    return Math.floor(data.length*3/4)-(data.endsWith("==")?2:data.endsWith("=")?1:0);
  }
  function base64(bytes) {
    const parts=[];
    for(let p=0;p<bytes.length;p+=8192)parts.push(String.fromCharCode(...bytes.subarray(p,p+8192)));
    return btoa(parts.join(""));
  }
  async function encodeFile(file,maximum=limits.item) {
    maximum=Math.min(limits.item,Math.max(0,Number(maximum)||0));
    if(file.size>limits.inputBytes)throw report("input");
    if(maximum<256)throw report("total");
    const buffer=await file.arrayBuffer(),kind=inspect(buffer);
    let bitmap;
    try{bitmap=await createImageBitmap(new Blob([buffer],{type:kind.mime}));}
    catch{throw report("decode");}
    try {
      // Orientation metadata may swap width and height; still re-check the decoded dimensions.
      dimensions(bitmap.width,bitmap.height,kind.mime);
      const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
      if(!ctx)throw report("decode");
      let size=Math.min(1,limits.axis/Math.max(bitmap.width,bitmap.height));
      for(let step=0;step<7;step++){
        canvas.width=Math.max(1,Math.round(bitmap.width*size));canvas.height=Math.max(1,Math.round(bitmap.height*size));
        ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
        ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
        let last=null;
        for(const quality of [.91,.77,.61]){
          let blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",quality));
          if(blob?.type==="image/png"&&kind.mime==="image/jpeg"&&blob.size>maximum)
            blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",quality));
          if(!blob||!allowed.has(blob.type))throw report("decode");
          if(blob.size<=maximum){
            const encoded=await blob.arrayBuffer(),result=inspect(encoded);
            if(result.mime!==blob.type||result.width!==canvas.width||result.height!==canvas.height)throw report("decode");
            return {...result,data:base64(new Uint8Array(encoded))};
          }
          last=blob;
          if(blob.type==="image/png")break; // Quality is ignored for lossless PNG.
        }
        size*=Math.min(.80,Math.max(.35,Math.sqrt(maximum/last.size)*.94));
      }
      throw report("total");
    } finally {bitmap.close();}
  }

  const copy = {
    en: { title:"Board images", caption:"Files stay in this board. PNG, JPEG and WebP; up to 10 images.",
      add:"Choose images", drop:"Drop image files here", close:"Close", none:"No images on this board yet.",
      busy:"Preparing images…", uploaded:"Images added", updated:"Image updated", removed:"Image removed", edit:"Edit details", replace:"Replace file",
      remove:"Remove", addCanvas:"Add to canvas", failed:"Could not save this image. The board may have changed, or the image is in use.",
      failedAdd:"Could not place this image on the canvas.", name:"File name", alt:"Alt text", altHint:"Describe what the image shows.",
      save:"Save", cancel:"Cancel", type:"Choose a PNG, JPEG or WebP image.", input:"The source file exceeds 12 MB.",
      dimensions:"The source exceeds 8192 pixels on one side or 16 million pixels in total.", animation:"Animated images are not supported.",
      invalid:"This image file is damaged.", decode:"Could not decode this image.", total:"Not enough space: the gallery holds up to 1.5 MB.", count:"The gallery already has 10 images.",
      stale:"The image changed. Close the editor and reopen it.", fallback:"Image" },
    ru: { title:"Изображения доски", caption:"Файлы хранятся в этой доске. PNG, JPEG и WebP, до 10 изображений.",
      add:"Выбрать изображения", drop:"Сюда можно перетащить файлы", close:"Закрыть", none:"На этой доске пока нет изображений.",
      busy:"Подготавливаю изображения…", uploaded:"Изображения добавлены", updated:"Изображение обновлено", removed:"Изображение удалено", edit:"Редактировать", replace:"Заменить файл",
      remove:"Удалить", addCanvas:"На холст", failed:"Не удалось сохранить изменение. Доска могла измениться или картинка используется.",
      failedAdd:"Не удалось поместить изображение на холст.", name:"Имя файла", alt:"Описание изображения", altHint:"Коротко опиши, что на изображении.",
      save:"Сохранить", cancel:"Отмена", type:"Выбери изображение в формате PNG, JPEG или WebP.", input:"Исходный файл больше 12 МБ.",
      dimensions:"Исходное изображение больше 8192 пикселей по стороне или 16 миллионов пикселей всего.", animation:"Анимированные изображения не поддерживаются.",
      invalid:"Изображение повреждено.", decode:"Не удалось открыть изображение.", total:"Не хватает места: галерея вмещает до 1,5 МБ.", count:"В галерее уже 10 изображений.",
      stale:"Изображение изменилось. Закрой редактор и открой снова.", fallback:"Изображение" }
  };
  const make=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label!=null)n.textContent=label;return n;};
  const action=(label,fn,cls="bi-button")=>{const b=make("button",cls,label);b.type="button";b.addEventListener("click",fn);return b;};
  const field=(title,input)=>{const label=make("label","bi-field");label.append(make("span",null,title),input);return label;};
  const tidy=(string,max)=>String(string??"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,max);
  const bytesOf=items=>items.reduce((sum,item)=>sum+rawBytes(item.data),0);
  const accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp";
  function dataUrl(item) {
    if(!allowed.has(item?.mime)||typeof item.data!=="string"||!item.data.length||item.data.length%4||item.data.length>limits.item*4/3||
      /[^A-Za-z0-9+/=]/.test(item.data)||item.data.indexOf("=")>=0&&!/^[^=]+={1,2}$/.test(item.data)||rawBytes(item.data)>limits.item)return "";
    return "data:"+item.mime+";base64,"+item.data;
  }
  function mount(host,{getData,commit,lang,insert}) {
    const l=copy[lang==="ru"?"ru":"en"],modal=make("dialog","bi-dialog"),wrap=make("div","bi-wrap"),head=make("header","bi-head"),headerText=make("div");
    const title=make("h3",null,l.title),caption=make("p","bi-muted",l.caption);
    const ff=make("fieldset","bi-fieldset"),controls=make("div","bi-controls"),grid=make("div","bi-gallery"),status=make("p","bi-status");
    const form=make("form","bi-edit");
    const picker=make("input","bi-file");picker.type="file";picker.accept=accept;picker.multiple=true;picker.setAttribute("aria-label",l.add);
    let epoch=0,busy=false,editing=null,returnFocus,focusCard=null;
    const add=action(l.add,()=>picker.click(),"bi-button bi-primary");
    const shut=action(l.close,close);
    headerText.append(title,caption);head.append(headerText,shut);
    status.setAttribute("role","status");
    controls.append(add,picker,make("span","bi-muted",l.drop));
    ff.append(controls,grid,form);wrap.append(head,status,ff);modal.append(wrap);host.append(modal);
    modal.setAttribute("aria-label",l.title);
    const items=()=>getData()?.items??[];
    const message=(text,error=false)=>{status.textContent=text;status.classList.toggle("bi-error",error);};

    function open() {
      if(modal.open)return;
      epoch++;busy=false;editing=null;focusCard=null;dragDepth=0;wrap.classList.remove("bi-drag-over");returnFocus=document.activeElement;message("");render();
      modal.showModal();(add.disabled?shut:add).focus({preventScroll:true});
    }
    function close() {
      epoch++;busy=false;editing=null;focusCard=null;
      if(modal.open)modal.close();
    }
    modal.addEventListener("cancel",e=>{e.preventDefault();close();});
    modal.addEventListener("close",()=>{if(!modal.open&&returnFocus?.isConnected)returnFocus.focus({preventScroll:true});});
    function setBusy(value) {busy=value;ff.disabled=value;}
    function selectFiles(input,fn) {
      input.addEventListener("change",()=>{const files=Array.from(input.files??[]);input.value="";if(files.length)void fn(files);});
    }
    selectFiles(picker,upload);
    const dragFiles=e=>Array.from(e.dataTransfer?.types??[]).includes("Files");
    let dragDepth=0;
    for(const type of ["dragenter","dragover","dragleave","drop"])wrap.addEventListener(type,e=>{
      if(!dragFiles(e))return;e.preventDefault();
      if(type==="dragenter")dragDepth++;
      if(type==="dragleave")dragDepth=Math.max(0,dragDepth-1);
      if(type==="dragover"&&e.dataTransfer)e.dataTransfer.dropEffect=busy?"none":"copy";
      if(type==="drop"){dragDepth=0;if(!busy){const list=Array.from(e.dataTransfer.files??[]);if(list.length)void upload(list);}}
      wrap.classList.toggle("bi-drag-over",!!dragDepth);
    });
    async function change(next,token,ok) {
      try {
        if(token!==epoch||!modal.open)return false;
        const result=await commit({items:next});
        if(token!==epoch||!modal.open)return false;
        if(result===false){message(l.failed,true);return false;}
        if(ok)message(ok);
        return true;
      }catch{if(token===epoch)message(l.failed,true);return false;}
    }
    async function upload(files) {
      if(busy||!modal.open)return;
      const token=epoch,initial=items(),accepted=[],failures=[];
      if(initial.length>=limits.count){message(l.count,true);return;}
      setBusy(true);message(l.busy);
      let remaining=limits.total-bytesOf(initial);
      try {
        for(const file of files){
          if(epoch!==token)return;
          if(initial.length+accepted.length>=limits.count){failures.push(l.count);break;}
          if(remaining<256){failures.push(l.total);break;}
          try {
            const image=await encodeFile(file,remaining);
            const name=tidy(file.name,120)||l.fallback;
            accepted.push({...image,id:crypto.randomUUID(),name,alt:""});remaining-=rawBytes(image.data);
          }catch(e){failures.push((tidy(file.name,42)||l.fallback)+": "+(l[e.code]||l.decode));}
        }
        if(epoch!==token)return;
        if(accepted.length){
          const current=items();
          if(current.length+accepted.length>limits.count||bytesOf([...current,...accepted])>limits.total){message(l.failed,true);return;}
          if(!await change([...current,...accepted],token,null))return;
        }
        if(epoch===token){
          const summary=accepted.length?l.uploaded+": "+accepted.length+". ":"";
          message((summary+failures.slice(0,3).join(" ") +(failures.length>3?" …":"")).trim(),failures.length>0);
        }
      } finally {if(epoch===token){setBusy(false);render();}}
    }
    function card(item) {
      const row=make("article","bi-card"),name=make("h4","bi-name",item.name),figure=make("div","bi-thumb"),src=dataUrl(item);
      row.dataset.imageId=item.id;
      if(src){
        const image=make("img");image.loading="lazy";image.decoding="async";image.width=item.width;image.height=item.height;
        image.alt=item.alt||"";image.draggable=false;image.src=src;figure.append(image);
      }else figure.append(make("span","bi-muted",l.invalid));
      const text=make("div","bi-meta"),buttons=make("div","bi-actions");
      text.append(name,make("p","bi-muted",item.width+" × "+item.height));
      if(item.alt)text.append(make("p","bi-alt",item.alt));
      const edit=action(l.edit,()=>{editing={item,name:item.name,alt:item.alt};focusCard=item.id;render(true);});
      edit.dataset.editImage=item.id;
      const remove=action(l.remove,()=>void removeImage(item));remove.classList.add("bi-remove");
      if(insert){
        const place=action(l.addCanvas,()=>{try{if(insert(item)===true){close();return;}}catch{}message(l.failedAdd,true);});
        buttons.append(place);
      }
      buttons.append(edit,remove);row.append(figure,text,buttons);return row;
    }
    async function removeImage(item) {
      if(busy)return;
      const token=epoch;
      setBusy(true);
      try{
        const list=items();
        if(!list.some(row=>row.id===item.id)){message(l.stale,true);return;}
        if(await change(list.filter(row=>row.id!==item.id),token,l.removed))editing=null;
      } finally {if(epoch===token){setBusy(false);render();if(!add.disabled)add.focus({preventScroll:true});}}
    }
    let oldFocus;
    function buildEditor(focus) {
      form.hidden=!editing;if(!editing){form.replaceChildren();return;}
      const name=make("input","bi-input"),alt=make("textarea","bi-input"),file=make("input","bi-file"),buttons=make("div","bi-actions");
      name.maxLength=120;name.required=true;name.value=editing.name;
      alt.maxLength=400;alt.rows=2;alt.placeholder=l.altHint;alt.value=editing.alt;
      file.type="file";file.accept=accept;file.setAttribute("aria-label",l.replace);
      const save=make("button","bi-button bi-primary",l.save);save.type="submit";
      name.addEventListener("input",()=>{if(editing)editing.name=name.value;});
      alt.addEventListener("input",()=>{if(editing)editing.alt=alt.value;});
      selectFiles(file,files=>saveEdit(files[0]));
      buttons.append(save,action(l.replace,()=>file.click()),action(l.cancel,()=>{editing=null;render();oldFocus?.focus();}));
      form.replaceChildren(field(l.name,name),field(l.alt,alt),file,buttons);
      if(focus)name.focus({preventScroll:true});
    }
    form.addEventListener("submit",e=>{e.preventDefault();void saveEdit();});
    async function saveEdit(file) {
      if(!editing||busy)return;
      const token=epoch,draft=editing;
      const alt=tidy(draft.alt,400),name=tidy(file?.name??draft.name,120)||l.fallback;
      setBusy(true);if(file)message(l.busy);
      try {
        const old=items().find(row=>row.id===draft.item.id);
        if(!old||JSON.stringify(old)!==JSON.stringify(draft.item)){message(l.stale,true);return;}
        const capacity=limits.total-bytesOf(items())+rawBytes(old.data);
        const raster=file?await encodeFile(file,capacity):null;
        if(epoch!==token)return;
        const list=items(),index=list.findIndex(row=>row.id===draft.item.id);
        if(index<0||JSON.stringify(list[index])!==JSON.stringify(old)){message(l.stale,true);return;}
        const next=list.map((row,i)=>i===index?{...row,...raster,name,alt}:row);
        if(bytesOf(next)>limits.total){message(l.total,true);return;}
        if(await change(next,token,l.updated))editing=null;
      }catch(e){if(epoch===token)message(l[e.code]||l.decode,true);}
      finally{if(epoch===token){setBusy(false);render();if(!editing)oldFocus?.focus();}}
    }
    function render(focus=false) {
      const rows=items();
      add.disabled=rows.length>=limits.count||bytesOf(rows)>limits.total-256;
      add.title=add.disabled?(rows.length>=limits.count?l.count:l.total):"";
      grid.replaceChildren();
      if(!rows.length)grid.append(make("p","bi-empty",l.none));
      else for(const row of rows)grid.append(card(row));
      oldFocus=focusCard?grid.querySelector('[data-edit-image="'+CSS.escape(focusCard)+'"]'):null;
      buildEditor(focus);ff.disabled=busy;
    }
    return {open,close,refresh(){if(modal.open&&!busy&&!editing)render();}};
  }
  window.NoteeBoxImageTools=Object.freeze({mount,inspect,encodeFile,dataUrl,limits});
})();
