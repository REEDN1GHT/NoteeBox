/* Mutable canvas geometry and replace-on-commit workspaces share one undo history. */
(() => {
  "use strict";
  const geometry=["cards","connections","strokes","frames","groups","lockedIds"];
  const workspaces=["kanban","diagrams","layers","code","images","docs","slides","tables","charts","widgets","comments","templates","panels"];
  const keys=[...geometry,...workspaces];
  const encoded=new WeakMap();

  // Workspace editors submit new objects. Reuse unchanged payloads (especially base64 images)
  // across keystrokes, undo snapshots and network saves.
  function encode(value) {
    if(value==null) return "null";
    if(!encoded.has(value)) encoded.set(value,JSON.stringify(value));
    return encoded.get(value);
  }
  function snapshot(model) {
    const data={};
    for(const key of geometry) data[key]=JSON.stringify(model[key]);
    for(const key of workspaces) data[key]=encode(model[key]);
    return data;
  }
  function read(result) {
    const data={};
    for(const key of geometry) data[key]=result[key]??[];
    for(const key of workspaces) data[key]=result[key]??null;
    data.panels ??= window.NoteeBoxPanels.initial(data);
    return data;
  }
  function restore(model,previous) {
    for(const key of keys) {
      if(previous[key]===model.baseline[key]) continue;
      const value=JSON.parse(model.baseline[key]);
      model[key]=value;
      if(value && workspaces.includes(key)) encoded.set(value,model.baseline[key]);
    }
  }
  function trim(history) {
    let size=0;
    const seen=new Set();
    for(let i=history.length-1;i>=0;i--) {
      for(const value of Object.values(history[i])) {
        if(!seen.has(value)){seen.add(value);size+=value.length;}
      }
      if(history.length-i>24 || (size>8_000_000 && i<history.length-1)) {
        history.splice(0,i+1);
        break;
      }
    }
  }
  function record(model,textKey) {
    const next=snapshot(model);
    if(model.baseline && keys.every(key=>next[key]===model.baseline[key])) return false;
    model.redo.length=0;
    if(model.baseline && (!textKey || model.textEdit!==textKey)) {
      model.undo.push(model.baseline);
      trim(model.undo);
    }
    model.textEdit=textKey;
    model.baseline=next;
    return true;
  }
  function step(model,redo) {
    const from=redo ? model.redo : model.undo;
    if(!from.length) return false;
    const previous=model.baseline;
    (redo ? model.undo : model.redo).push(previous);
    model.baseline=from.pop();
    model.textEdit=undefined;
    restore(model,previous);
    return true;
  }
  function body(model) {
    // All values here are produced by JSON.stringify in snapshot().
    const fields=keys.map(key=>JSON.stringify(key)+":"+model.baseline[key]);
    fields.push('"geometryVersion":1','"workspaceVersion":3','"revision":'+JSON.stringify(model.revision));
    return "{"+fields.join(",")+"}";
  }
  window.NoteeBoxBoardDocument=Object.freeze({read,snapshot,record,step,body,isWorkspace:key=>workspaces.includes(key)});
})();
