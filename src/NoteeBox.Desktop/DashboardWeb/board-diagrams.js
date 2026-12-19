/* Independent, board-local editor: diagram text always remains text. */
(() => {
  "use strict";
  const kinds = Object.freeze(["flowchart","activity","uml","erd","mindmap","orgchart","bpmn","uml-sequence","uml-state","uml-usecase"]);
  const bpmnEvents=["bpmn-start","bpmn-intermediate","bpmn-end","bpmn-timer","bpmn-message-event","bpmn-error","bpmn-signal"];
  const bpmnTasks=["bpmn-task","bpmn-user","bpmn-service","bpmn-manual","bpmn-script","bpmn-send","bpmn-receive","bpmn-rule","bpmn-subprocess","bpmn-call"];
  const bpmnGates=["bpmn-exclusive","bpmn-parallel","bpmn-inclusive","bpmn-complex","bpmn-event-gateway"];
  const bpmnArtifacts=["bpmn-data","bpmn-store","bpmn-annotation"];
  const bpmnNodes=[...bpmnTasks,...bpmnEvents,...bpmnGates,...bpmnArtifacts];
  const sequenceNodes=["sequence-participant","sequence-actor"], sequenceEdges=["sequence-sync","sequence-async","sequence-return"];
  const stateNodes=["state","state-initial","state-final","state-choice","state-fork","state-join"], stateEdges=["state-transition"];
  const usecaseNodes=["usecase","usecase-actor","usecase-system"], usecaseEdges=["usecase-association","usecase-include","usecase-extend","usecase-generalization"];
  const erdEdges=["one-many","many-many","one-one","many-one","zero-one","zero-many"];
  const bpmnEdges=["bpmn-sequence","bpmn-message","bpmn-association"];
  const isBpmnArtifact=k=>bpmnArtifacts.includes(k);
  const directions = Object.freeze(["TB","LR","BT","RL"]);
  const nodeTypes = Object.freeze({
    flowchart:["process","decision","start","end"], activity:["process","decision","start","end"],
    uml:["class"], erd:["entity"], mindmap:["topic"], orgchart:["person"], bpmn:bpmnNodes, "uml-sequence":sequenceNodes, "uml-state":stateNodes, "uml-usecase":usecaseNodes
  });
  const edgeTypes = Object.freeze({
    flowchart:["flow"], activity:["flow"], uml:["association","inheritance","composition","dependency"],
    erd:erdEdges, mindmap:["parent","association"], orgchart:["parent"], bpmn:bpmnEdges, "uml-sequence":sequenceEdges, "uml-state":stateEdges, "uml-usecase":usecaseEdges
  });
  const limits = Object.freeze({nodes:100,edges:200,title:120,body:1400,label:80,coordinate:20000});
  const uuid = () => globalThis.crypto.randomUUID().replaceAll("-","");
  const graph = (kind="flowchart", direction="TB") => ({kind,direction,nodes:[],edges:[]});
  const coord = n => Math.round(Math.max(-limits.coordinate, Math.min(limits.coordinate, n)));
  const hierarchy = kind => kind==="mindmap" || kind==="orgchart";
  const rows = body => body.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const cap = (v, max) => String(v ?? "").trim().slice(0,max);
  function boxWidth(n){return n.kind==="usecase-system"?590:n.kind==="usecase-actor"?112:nodeWidth;}
  function nodeHeight(node) {
    if(node.kind==="usecase-system")return 343;
    if(node.kind==="state-choice"||node.kind==="usecase-actor")return 105;
    if(node.kind==="state-fork"||node.kind==="state-join")return 53;
    if(bpmnEvents.includes(node.kind))return 78;
    if(bpmnGates.includes(node.kind))return 128;
    if(["start","end","decision"].includes(node.kind))return node.kind==="decision"?124:72;
    if(node.kind==="class"||node.kind==="entity") return 51+Math.min(5,rows(node.body).length)*17+(rows(node.body).length>5?17:0);
    return node.kind==="person"?100:86;
  }
  function canAddEdge(data,edge,replace="") {
    if ((edge.from===edge.to&&!["uml-sequence","uml-state"].includes(data.kind)) || !edgeTypes[data.kind].includes(edge.kind) ||
        !data.nodes.some(n=>n.id===edge.from) || !data.nodes.some(n=>n.id===edge.to)) return false;
    if (data.kind==="bpmn" && edge.kind!=="bpmn-association") {
      const from=data.nodes.find(n=>n.id===edge.from),to=data.nodes.find(n=>n.id===edge.to);
      if (isBpmnArtifact(from.kind)||isBpmnArtifact(to.kind)) return false;
      if (edge.kind==="bpmn-sequence" && (from.kind==="bpmn-end"||to.kind==="bpmn-start")) return false;
    }
    const existing = data.edges.filter(e=>e.id!==replace);
    if (data.kind==="uml-state"&&(data.nodes.find(n=>n.id===edge.from)?.kind==="state-final"||data.nodes.find(n=>n.id===edge.to)?.kind==="state-initial"))return false;
    if(data.kind==="uml-usecase"){
      const a=data.nodes.find(n=>n.id===edge.from)?.kind,b=data.nodes.find(n=>n.id===edge.to)?.kind;
      if([a,b].includes("usecase-system")||(["usecase-include","usecase-extend"].includes(edge.kind)&&(a!=="usecase"||b!=="usecase")))return false;
    }
    if (data.kind!=="uml-sequence"&&existing.some(e=>e.from===edge.from&&e.to===edge.to&&e.kind===edge.kind&&(data.kind!=="uml-state"||e.label===edge.label)))return false;
    if(edge.kind!=="parent")return true;
    if(existing.some(e=>e.to===edge.to&&e.kind==="parent"))return false;
    const children=new Map();
    for(const e of existing)if(e.kind==="parent"){if(!children.has(e.from))children.set(e.from,[]);children.get(e.from).push(e.to);}
    const todo=[edge.to],seen=new Set();
    while(todo.length){const id=todo.pop();if(id===edge.from)return false;
      if(!seen.has(id)){seen.add(id);todo.push(...(children.get(id)??[]));}}
    return true;
  }
  function layout(data) {
    if(data.kind==="uml-sequence"){
      const ordered=[...data.nodes].sort((a,b)=>a.x-b.x),left=-(ordered.length-1)*125;
      return {...data,direction:"LR",nodes:ordered.map((n,i)=>({...n,x:left+i*250,y:0}))};
    }
    if(data.kind==="uml-usecase"){
      const cases=data.nodes.filter(n=>n.kind==="usecase"),actors=data.nodes.filter(n=>n.kind==="usecase-actor"),frame=data.nodes.filter(n=>n.kind==="usecase-system");
      return {...data,nodes:[...frame.map((n,i)=>({...n,x:0,y:i*370})),...actors.map((n,i)=>({...n,x:-160,y:48+i*115})),...cases.map((n,i)=>({...n,x:46+(i%2)*265,y:48+Math.floor(i/2)*98}))]};
    }
    const ids=data.nodes.map(n=>n.id);
    const out=new Map(ids.map(id=>[id,[]])), incoming=new Map(ids.map(id=>[id,0]));
    for(const e of data.edges) {
      if((data.kind==="bpmn"&&e.kind!=="bpmn-sequence")||(hierarchy(data.kind)&&e.kind!=="parent")||!out.has(e.from)||!incoming.has(e.to))continue;
      out.get(e.from).push(e.to);incoming.set(e.to,incoming.get(e.to)+1);
    }
    const queue=ids.filter(id=>!incoming.get(id)), order=[], rank=new Map(queue.map(id=>[id,0]));
    while(order.length<ids.length){
      if(!queue.length){const seed=ids.find(id=>!order.includes(id));rank.set(seed,rank.get(seed)??0);queue.push(seed);}
      const id=queue.shift();if(order.includes(id))continue;
      order.push(id);
      for(const to of out.get(id)) {
        if(order.includes(to))continue;
        incoming.set(to,incoming.get(to)-1);
        rank.set(to,Math.max(rank.get(to)??0,(rank.get(id)??0)+1));
        if(incoming.get(to)<=0)queue.push(to);
      }
    }
    const groups=new Map();
    for(const id of order){const k=rank.get(id)??0;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(id);}
    const horizontal=data.direction==="LR"||data.direction==="RL", flip=data.direction==="RL"||data.direction==="BT";
    const positions = new Map(), length = Math.max(0,...groups.keys());
    for(const [k,g] of groups){
      const cross=horizontal?200:250, along=horizontal?250:200;
      for(const [i,id] of g.entries()){
        const a=coord((flip?length/2-k:k-length/2)*along),b=coord((i-(g.length-1)/2)*cross);
        positions.set(id,horizontal?{x:a,y:b}:{x:b,y:a});
      }
    }
    return {...data,nodes:data.nodes.map(n=>({...n,...positions.get(n.id)}))};
  }
  const compact = str => str.replace(/\s+/g," ").trim();
  const localLabel = str => str.replace(/&/g,"&#38;").replace(/"/g,"&#34;").replace(/\n/g,"&#10;")
    .replace(/[<>|\[\]{}():;%]/g,c=>"&#"+c.charCodeAt(0)+";");
  const decoded = str => str.replace(/&#(10|34|37|38|40|41|58|59|60|62|91|93|123|124|125);/g,(_,n)=>String.fromCharCode(Number(n)));
  const symbols = {association:"--",inheritance:"<|--",composition:"*--",dependency:"<..",flow:"-->",parent:"-->", "one-many":"||--o{","many-many":"}o--o{","one-one":"||--||","many-one":"}o--||","zero-one":"||--o|","zero-many":"o|--o{"};
  const mermaidError = line => {const e=new Error("Unsupported or invalid Mermaid syntax");e.line=line;throw e;};
  function importUmlText(kind,lines) {
    const data=graph(kind,kind==="uml-sequence"?"LR":"TB"),lookup=new Map();
    const id="[A-Za-z_][A-Za-z0-9_]{0,80}";
    const ensure=(key,label,type,line)=>{
      if(lookup.has(key)){
        const n=lookup.get(key);if(label!==undefined)n.title=cap(label,limits.title);if(type)n.kind=type;return n;
      }
      if(data.nodes.length>=limits.nodes)mermaidError(line);
      const n={id:uuid(),kind:type??nodeTypes[kind][0],title:cap(label??key,limits.title),body:"",x:0,y:0};
      lookup.set(key,n);data.nodes.push(n);return n;
    };
    const newEdge=(from,to,type,label,line)=>{
      const edge={id:uuid(),from:from.id,to:to.id,kind:type,label:cap(decoded(label??""),limits.label)};
      if(data.edges.length>=limits.edges||!canAddEdge(data,edge))mermaidError(line);data.edges.push(edge);
    };
    const participant=new RegExp("^(participant|actor)\\s+("+id+")(?:\\s+as\\s+(.+))?$");
    const message=new RegExp("^("+id+")\\s*(-->>|->>|-->|-\\)|--\\))([+-]?)\\s*("+id+")\\s*:\\s*(.*)$");
    const alias=new RegExp('^state "([^"]*)" as ('+id+")$");
    const stateType=new RegExp("^state ("+id+")\\s+(<<choice>>|<<fork>>|<<join>>)$");
    const stateName=new RegExp("^state ("+id+")$");
    const stateDesc=new RegExp("^("+id+")\\s*:\\s*(.+)$");
    const stateEdge=new RegExp("^("+id+"|\\[\\*\\])\\s*-->\\s*("+id+"|\\[\\*\\])(?:\\s*:\\s*(.*))?$");
    for(const {text,number} of lines){
      if(text.startsWith("%%{"))mermaidError(number);
      if(text.startsWith("%%")){
        const note=new RegExp("^%% NoteeBox body ("+id+") (.+)$").exec(text);
        if(note&&lookup.has(note[1]))lookup.get(note[1]).body=cap(decoded(note[2]),limits.body);
        const title=new RegExp("^%% NoteeBox title ("+id+") (.+)$").exec(text);
        if(title&&lookup.has(title[1]))lookup.get(title[1]).title=cap(decoded(title[2]),limits.title);
        const sentinel=/^%% NoteeBox sentinel (initial|final) (.+)$/.exec(text);
        if(sentinel&&kind==="uml-state")ensure("!"+sentinel[1],decoded(sentinel[2]),"state-"+sentinel[1],number);
        continue;
      }
      if(kind==="uml-sequence"){
        const p=participant.exec(text);
        if(p){ensure(p[2],p[3]===undefined?p[2]:decoded(p[3]),p[1]==="actor"?"sequence-actor":"sequence-participant",number);continue;}
        const m=message.exec(text);
        if(m){const k=m[2]==="-->>"||m[2]==="-->"?"sequence-return":m[2].endsWith(")")?"sequence-async":"sequence-sync";
          newEdge(ensure(m[1],undefined,undefined,number),ensure(m[4],undefined,undefined,number),k,m[5],number);continue;}
        if(/^autonumber$/.test(text))continue;
        mermaidError(number);
      }
      const dr=/^direction (TB|LR|BT|RL)$/.exec(text);if(dr){data.direction=dr[1];continue;}
      const a=alias.exec(text);if(a){ensure(a[2],decoded(a[1]),undefined,number);continue;}
      const special=stateType.exec(text);
      if(special){ensure(special[1],undefined,"state-"+special[2].slice(2,-2),number);continue;}
      const decl=stateName.exec(text);if(decl){ensure(decl[1],undefined,undefined,number);continue;}
      const e=stateEdge.exec(text);
      if(e){
        const from=e[1]==="[*]"?ensure("!initial",undefined,"state-initial",number):ensure(e[1],undefined,undefined,number);
        const to=e[2]==="[*]"?ensure("!final",undefined,"state-final",number):ensure(e[2],undefined,undefined,number);
        newEdge(from,to,"state-transition",e[3],number);continue;
      }
      const q=stateDesc.exec(text);if(q){ensure(q[1],undefined,undefined,number).body=cap(decoded(q[2]),limits.body);continue;}
      mermaidError(number);
    }
    for(const edge of data.edges)if(!canAddEdge(data,edge,edge.id))mermaidError(lines.at(-1)?.number??1);
    return layout(data);
  }
  function exportUmlText(data,ids) {
    const sequence=data.kind==="uml-sequence",lines=[sequence?"sequenceDiagram":"stateDiagram-v2"];
    if(!sequence)lines.push("  direction "+data.direction);
    for(const n of data.nodes) {
      const id=ids.get(n.id),title=n.title||id;
      if(sequence)lines.push("  "+(n.kind==="sequence-actor"?"actor":"participant")+" "+id+" as "+localLabel(title));
      else if(n.kind==="state-initial"||n.kind==="state-final"){
        lines.push("  %% NoteeBox sentinel "+n.kind.slice(6)+" "+localLabel(title));continue;
      }else if(n.kind==="state")lines.push('  state "'+localLabel(title)+'" as '+id);
      else {
        lines.push("  state "+id+" <<"+n.kind.slice(6)+">>");
        lines.push("  %% NoteeBox title "+id+" "+localLabel(title));
      }
      if(n.body)lines.push("  %% NoteeBox body "+id+" "+localLabel(n.body));
    }
    for(const e of data.edges){
      const a=data.nodes.find(n=>n.id===e.from),b=data.nodes.find(n=>n.id===e.to);if(!a||!b)continue;
      const symbol=sequence?({"sequence-sync":"->>","sequence-async":"-)","sequence-return":"-->>"}[e.kind]):"-->";
      const start=!sequence&&a.kind==="state-initial"?"[*]":ids.get(a.id),end=!sequence&&b.kind==="state-final"?"[*]":ids.get(b.id);
      lines.push("  "+start+" "+symbol+" "+end+(e.label||sequence?" : "+localLabel(e.label):""));
    }
    return lines.join("\n");
  }
  function exportMermaid(data) {
    const ids=new Map(data.nodes.map((n,i)=>[n.id,"n"+(i+1)]));
    if(data.kind==="uml-sequence"||data.kind==="uml-state")return exportUmlText(data,ids);
    if(data.kind==="uml"||data.kind==="erd"){
      const uml=data.kind==="uml", out=[uml?"classDiagram":"erDiagram", "  direction "+data.direction];
      for(const n of data.nodes) {
        const id=ids.get(n.id), heading=localLabel(compact(n.title)||id), members=rows(n.body);
        out.push((uml?"  class ":"  ")+id+'["'+heading+'"] {');
        for(const m of members) {
          if(uml){out.push("    "+localLabel(m));continue;}
          const a=/^([A-Za-z_]\w*)\s+([A-Za-z_]\w*)(?:\s+(PK|FK|UK)(?:\s*[, ]\s*(PK|FK|UK))?)?$/i.exec(m);
          if(a){out.push("    "+a[1]+" "+a[2]+(a[3]?" "+a[3].toUpperCase()+(a[4]?", "+a[4].toUpperCase():""):""));continue;}
          out.push('    string field_'+(out.length+1)+' "'+localLabel(m)+'"');
        }
        out.push("  }");
      }
      for(const e of data.edges){
        const from=ids.get(e.from),to=ids.get(e.to);if(!from||!to)continue;
        out.push("  "+from+" "+(symbols[e.kind]??symbols[edgeTypes[data.kind][0]])+" "+to+
          (uml?(e.label?" : "+localLabel(e.label):""):' : "'+localLabel(e.label)+'"'));
      }
      return out.join("\n");
    }
    const out=["flowchart "+data.direction, "  %% NoteeBox kind "+data.kind];
    for(const n of data.nodes){
      const id=ids.get(n.id),label='"'+localLabel((n.title||id)+(n.body?"\n"+n.body:""))+'"';
      out.push("  "+id+(n.kind==="decision"||bpmnGates.includes(n.kind)?"{"+label+"}":["start","end"].includes(n.kind)||bpmnEvents.includes(n.kind)?"(["+label+"])":"["+label+"]"));
      if(["start","end"].includes(n.kind)||data.kind==="bpmn"||data.kind==="uml-usecase")out.push("  %% NoteeBox node "+id+" "+n.kind);
    }
    for(const e of data.edges){
      const f=ids.get(e.from),t=ids.get(e.to);if(!f||!t)continue;
      if(data.kind==="bpmn"||data.kind==="uml-usecase")out.push("  %% NoteeBox edge "+e.kind);
      const line=e.kind==="bpmn-message"||["usecase-include","usecase-extend"].includes(e.kind)?"-.->":e.kind==="bpmn-association"||e.kind==="association"||e.kind==="usecase-association"?"---":"-->";
      out.push("  "+f+" "+line+(e.label?"|"+localLabel(e.label)+"|":"")+" "+t);
    }
    return out.join("\n");
  }
  function importMindmap(lines) {
    const data=graph("mindmap","LR"), stack=[];
    for(const {text,raw,number} of lines){
      if(text.startsWith("%%")&&!text.startsWith("%%{"))continue;
      if(text.includes("::") || /[<>]/.test(text))mermaidError(number);
      const indent=raw.match(/^[ \t]*/)[0].replace(/\t/g,"    ").length;
      const wrapped=/^[A-Za-z_][\w-]*\s*(?:\(\((.+)\)\)|\{\{(.+)\}\}|\[(.+)\]|\((.+)\))$/.exec(text);
      const title=cap(decoded((wrapped?.[1]??wrapped?.[2]??wrapped?.[3]??wrapped?.[4]??text).replace(/^"|"$/g,"")),limits.title);
      if(!title||data.nodes.length>=limits.nodes)mermaidError(number);
      while(stack.length&&stack.at(-1).indent>=indent)stack.pop();
      if(data.nodes.length&&!stack.length)mermaidError(number);
      const n={id:uuid(),title,body:"",kind:"topic",x:0,y:0};
      if(stack.length)data.edges.push({id:uuid(),from:stack.at(-1).id,to:n.id,label:"",kind:"parent"});
      data.nodes.push(n);stack.push({indent,id:n.id});
    }
    return layout(data);
  }
  function importMermaid(source) {
    if(typeof source!=="string"||source.length>100000)mermaidError(1);
    const lines=source.split(/\r?\n/).map((text,index)=>({text:text.trim(),raw:text,number:index+1})).filter(l=>l.text);
    while(lines[0]?.text.startsWith("%%")&&!lines[0].text.startsWith("%%{"))lines.shift();
    const first=lines.shift(), flow=/^(?:flowchart|graph)\s+(TB|LR|BT|RL|TD)$/i.exec(first?.text??"");
    const uml=/^classDiagram$/i.test(first?.text??""), erd=/^erDiagram$/i.test(first?.text??"");
    if(first?.text==="mindmap")return importMindmap(lines);
    if(first?.text==="sequenceDiagram")return importUmlText("uml-sequence",lines);
    if(["stateDiagram","stateDiagram-v2"].includes(first?.text))return importUmlText("uml-state",lines);
    if(!flow&&!uml&&!erd)mermaidError(first?.number??1);
    const kind=uml?"uml":erd?"erd":"flowchart", d=flow?.[1]?.toUpperCase();
    const data=graph(kind,d==="TD"?"TB":d||"TB"), idMap=new Map(), types=new Map();
    let member,nextType;
    const update=(name,title,shape,line)=>{
      if(idMap.has(name)){const n=idMap.get(name);if(title!==undefined)n.title=cap(title,limits.title);if(shape)n.kind=shape;return n;}
      if(data.nodes.length>=limits.nodes)mermaidError(line);
      const n={id:uuid(),title:cap(title??name,limits.title),body:"",kind:shape??nodeTypes[data.kind][0],x:0,y:0};
      data.nodes.push(n);idMap.set(name,n);return n;
    };
    const add=(a,b,k,l,line)=>{
      if(data.edges.length>=limits.edges)mermaidError(line);
      const e={id:uuid(),from:update(a,undefined,undefined,line).id,to:update(b,undefined,undefined,line).id,kind:k,label:cap(decoded(l??""),limits.label)};
      if(!canAddEdge(data,e))mermaidError(line);data.edges.push(e);
    };
    const id="([A-Za-z_][A-Za-z0-9_]{0,80})", alias='(?:\\["([^"\\\\]*?)"\\])?';
    const named=new RegExp("^"+(uml?"class\\s+":"")+id+alias+"\\s*(\\{)?$");
    const diagramEdge=new RegExp("^"+id+"\\s+("+ (uml?"<\\|--|\\*--|<\\.\\.|--\\|>|--\\*|\\.\\.>|--|-->":""+erdEdges.map(k=>symbols[k].split("").map(ch=>(/[|{}]/.test(ch)?String.fromCharCode(92)+ch:ch)).join("")).join("|"))+")\\s+"+id+'(?:\\s*:\\s*"?([^"]*?)"?)?$');
    const flowNode=new RegExp("^"+id+'(?:\\["([^"\\\\]*)"\\]|\\{"([^"\\\\]*)"\\}|\\(\\["([^"\\\\]*)"\\]\\)|\\[([^\\[\\]<>]+)\\]|\\{([^{}<>]+)\\})?$');
    const flowEdge=new RegExp("^(.+?)\\s*(-->|---|-\\.->)(?:\\|([^|<>]*)\\|)?\\s*(.+)$");
    function flowParse(text,line){
      const m=flowNode.exec(text.trim());if(!m)mermaidError(line);
      if(/^(click|classDef|class|style|linkStyle|subgraph|end)$/i.test(m[1]))mermaidError(line);
      const label=m[2]??m[3]??m[4]??m[5]??m[6], arr=label===undefined?undefined:decoded(label).split("\n");
      const type=hierarchy(data.kind)?nodeTypes[data.kind][0]:data.kind==="uml-usecase"?(types.get(m[1])??(label!==undefined?"usecase":undefined)):data.kind==="bpmn"?types.get(m[1])??(label!==undefined?(m[3]!==undefined||m[6]!==undefined?"bpmn-exclusive":m[4]!==undefined?"bpmn-intermediate":"bpmn-task"):undefined):(m[3]!==undefined||m[6]!==undefined)?"decision":
        m[4]!==undefined?(types.get(m[1])??"start"):arr?"process":undefined;
      const n=update(m[1],arr?.shift(),type,line);
      if(arr)n.body=cap(arr.join("\n"),limits.body);return m[1];
    }
    for(const {text,number} of lines){
      if(text.startsWith("%%{"))mermaidError(number);
      if(text.startsWith("%%")){
        if(flow){
          const k=/^%% NoteeBox kind (flowchart|activity|mindmap|orgchart|bpmn|uml-usecase)$/.exec(text);
          if(k && !data.nodes.length)data.kind=k[1];
          const n=/^%% NoteeBox node ([A-Za-z_]\w*) ([a-z-]+)$/.exec(text);
          if(n&&nodeTypes[data.kind].includes(n[2])){types.set(n[1],n[2]);if(idMap.has(n[1]))idMap.get(n[1]).kind=n[2];}
          const m=/^%% NoteeBox edge ([a-z-]+)$/.exec(text);
          if(m&&["bpmn","uml-usecase"].includes(data.kind)&&edgeTypes[data.kind].includes(m[1]))nextType=m[1];
        }
        continue;
      }
      if(flow){
        const edge=flowEdge.exec(text);
        if(edge){const a=flowParse(edge[1],number),b=flowParse(edge[4],number),k=data.kind==="uml-usecase"?(nextType??"usecase-association"):data.kind==="bpmn"?(nextType??(edge[2]==="-.->"?"bpmn-message":edge[2]==="---"?"bpmn-association":"bpmn-sequence")):data.kind==="mindmap"&&edge[2]==="---"?"association":hierarchy(data.kind)?"parent":"flow";nextType=undefined;add(a,b,k,edge[3],number);}
        else flowParse(text.replace(/;$/,""),number);
        continue;
      }
      if(member){
        if(text==="}"){member=undefined;continue;}
        if(/[{}<>"\x60]/.test(text)&&!(erd&&/^string field_\d+ "[^"]*"$/.test(text)))mermaidError(number);
        const row=erd&&/^string field_\d+ "/.test(text)?text.replace(/^string field_\d+ "|"$|^$/g,""):text;
        if(member.body.length+row.length+1>limits.body)mermaidError(number);
        member.body+=(member.body?"\n":"")+decoded(row);continue;
      }
      const dr=/^direction (TB|LR|BT|RL)$/.exec(text);if(dr){data.direction=dr[1];continue;}
      const e=diagramEdge.exec(text);
      if(e){
        let [,a,sign,b,label]=e;
        const rel=Object.keys(symbols).find(k=>edgeTypes[data.kind].includes(k)&&symbols[k]===sign);
        let k=rel??(sign==="--|>"?"inheritance":sign==="--*"?"composition":sign==="..>"?"dependency":sign==="}o--||"?"one-many":"association");
        if(["--|>","--*","..>"].includes(sign))[a,b]=[b,a];
        add(a,b,k,label,number);continue;
      }
      const n=named.exec(text);
      if(n){const obj=update(n[1],n[2]&&decoded(n[2]),undefined,number);if(n[3])member=obj;continue;}
      mermaidError(number);
    }
    if(member)mermaidError(lines.at(-1)?.number??1);
    for(const e of data.edges)if(!canAddEdge(data,e,e.id))mermaidError(lines.at(-1)?.number??1);
    return layout(data);
  }
  const copy = {
    en: {heading:"Diagram editor",close:"Close",kind:"Diagram type",direction:"Direction",arrange:"Auto layout",addNode:"Add node",addChild:"Add child",addEdge:"Add connection",code:"Mermaid code",mermaid:"Supported syntax: flowchart, classDiagram, erDiagram, mindmap, sequenceDiagram and stateDiagram-v2. BPMN, mind maps and org charts export as flowcharts.",apply:"Apply code",generate:"Generate from diagram",copy:"Copy code",markdown:"Diagram source",details:"Properties",items:"Nodes and connections",empty:"Add a node or import Mermaid code to start.",nothing:"Select a node or connection to edit it.",node:"Node",edge:"Connection",title:"Name",body:"Description",classBody:"Members, one per line",entityBody:"Columns (type name PK/FK/UK), one per line",personBody:"Role, department and contacts",nodeKind:"Node style",relation:"Relation",from:"From",to:"To",label:"Label",save:"Save",remove:"Delete",count:"items",badEdge:"Invalid connection: check endpoints, duplicates and the parent hierarchy.",badCode:"Unsupported or invalid Mermaid syntax near line",limit:"Diagram limit reached.",replace:"Replace the current diagram?",delNode:"Delete this node and its connections?",delEdge:"Delete this connection?",drag:"Drag a node to move it. Select it to edit its properties.",diagramKind:["Flowchart","UML Activity","UML Class","ER diagram","Mind map","Org chart","BPMN 2.0","UML Sequence","UML State","UML Use Case"],direct:["Top → bottom","Left → right","Bottom → top","Right → left"],nodes:["Process","Decision","Start","End","Class","Entity","Topic","Person"],edges:["Arrow","Association","Inheritance","Composition","Dependency","One to many","Many to many","One to one","Parent → child"]},
    ru: {heading:"Редактор диаграмм",close:"Закрыть",kind:"Тип диаграммы",direction:"Направление",arrange:"Автокомпоновка",addNode:"Добавить узел",addChild:"Добавить дочерний узел",addEdge:"Добавить связь",code:"Код Mermaid",mermaid:"Поддерживаются flowchart, classDiagram, erDiagram, mindmap, sequenceDiagram и stateDiagram-v2. BPMN, интеллект-карты и оргсхемы экспортируются как flowchart.",apply:"Применить код",generate:"Получить код из диаграммы",copy:"Копировать код",markdown:"Исходный код диаграммы",details:"Свойства",items:"Узлы и связи",empty:"Добавь узел или импортируй код Mermaid.",nothing:"Выбери узел или связь для редактирования.",node:"Узел",edge:"Связь",title:"Название",body:"Описание",classBody:"Члены класса, по одному в строке",entityBody:"Столбцы (тип имя PK/FK/UK), по одному в строке",personBody:"Должность, отдел и контакты",nodeKind:"Вид узла",relation:"Тип связи",from:"Откуда",to:"Куда",label:"Подпись",save:"Сохранить",remove:"Удалить",count:"элементов",badEdge:"Проверь концы связи, дубликаты и иерархию родителей.",badCode:"Ошибка или неподдерживаемый синтаксис Mermaid, строка",limit:"Достигнут лимит диаграммы.",replace:"Заменить текущую диаграмму?",delNode:"Удалить узел и его связи?",delEdge:"Удалить эту связь?",drag:"Перетаскивай узлы мышью. Нажми на узел, чтобы открыть его свойства.",diagramKind:["Блок-схема","UML Activity","UML Class","ER-диаграмма","Интеллект-карта","Оргструктура","BPMN 2.0","UML Sequence","UML State","UML Use Case"],direct:["Сверху вниз","Слева направо","Снизу вверх","Справа налево"],nodes:["Процесс","Решение","Начало","Конец","Класс","Сущность","Тема","Сотрудник"],edges:["Стрелка","Ассоциация","Наследование","Композиция","Зависимость","Один ко многим","Многие ко многим","Один к одному","Родитель → ребёнок"]}
  };
  const labelsFor=(keys,labels)=>Object.fromEntries(keys.map((k,i)=>[k,labels[i]]));
  const html=(tag,cls="",value="")=>{const el=document.createElement(tag);el.className=cls;if(value)el.textContent=value;return el;};
  const svg=(tag,attributes={},value="")=>{
    const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
    for(const [k,v] of Object.entries(attributes))el.setAttribute(k,String(v));if(value)el.textContent=value;return el;
  };
  const cut=(s,n)=>s.length>n?s.slice(0,n-1)+"…":s;
  function button(label,fn,cls="nbd-button") {
    const b=html("button",cls,label);b.type="button";b.addEventListener("click",fn);return b;
  }
  function select(options,value) {
    const s=html("select","nbd-input");
    for(const [id,label] of options){const o=html("option","",label);o.value=id;s.append(o);}s.value=value;return s;
  }
  function field(text,control) {
    const l=html("label","nbd-field");l.append(html("span","",text),control);return l;
  }
  const nodeWidth=212, markerCache={};
  function mounts() { markerCache.counter=(markerCache.counter??0)+1; return "nbd"+markerCache.counter+"-"; }
  function defsFor(prefix) {
    const d=svg("defs");
    for(const [kind,path] of [["head","M0 0 L10 5 0 10Z"],["circle","M5 1a4 4 0 1 0 0 8 4 4 0 1 0 0-8"],["open","M1 1 9 5 1 9"],["triangle","M0 0 L10 5 0 10Z"],["diamond","M0 5 5 0 10 5 5 10Z"],["one","M3 0v10m3-10v10"],["many","M0 5H6 M6 5L10 0M6 5l4 5m-4-5h4"],["may-many","M0 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M4 5H7m0 0 3-5m-3 5 3 5m-3-5h3"],["may-one","M0 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M4 5H9M9 0V10"]]){
      const m=svg("marker",{id:prefix+kind,viewBox:"0 0 10 10",refX:9,refY:5,markerWidth:8,markerHeight:8,orient:"auto-start-reverse"});
      m.append(svg("path",{d:path,class:"nbd-mark nbd-mark-"+kind}));d.append(m);
    }
    return d;
  }
  function nodePos(n) { return {x:n.x+boxWidth(n)/2,y:n.y+nodeHeight(n)/2}; }
  function anchor(n, dx, dy) {
    const c=nodePos(n),event=bpmnEvents.includes(n.kind),gateway=bpmnGates.includes(n.kind)||n.kind==="state-choice";
    if(event)c.y-=10;if(bpmnGates.includes(n.kind))c.y-=9;
    if(["state-initial","state-final"].includes(n.kind))c.y-=9;
    if(n.kind==="usecase-actor")c.y-=18;
    const gw=n.kind==="state-choice"?33:47;
    const hw=gateway?gw:boxWidth(n)/2,hh=gateway?gw:nodeHeight(n)/2;
    const a=Math.abs(dx)/hw,b=Math.abs(dy)/hh;
    const f=event?(20/Math.hypot(dx,dy)||0):n.kind==="state-initial"||n.kind==="state-final"?16/Math.hypot(dx,dy):
      n.kind==="usecase"?1/Math.hypot(a,b):1/(gateway||n.kind==="decision"?a+b:Math.max(a,b))||0;
    return {x:c.x+dx*f,y:c.y+dy*f};
  }
  function renderEdge(e, byId, direction,prefix,selected) {
    const a=byId.get(e.from),b=byId.get(e.to);if(!a||!b)return null;
    const origin=nodePos(a), target=nodePos(b), dx=target.x-origin.x,dy=target.y-origin.y;
    if(!dx&&!dy&&!(e.kind==="state-transition"&&e.from===e.to))return null;
    const horizontal=direction==="LR"||direction==="RL";
    const orthogonal=e.kind==="parent"||e.kind==="flow"||e.kind==="bpmn-sequence"||e.kind==="bpmn-message";
    const wide=horizontal&&Math.abs(dx)>nodeWidth+10, tall=!horizontal&&Math.abs(dy)>Math.max(nodeHeight(a),nodeHeight(b))+10;
    const axis=orthogonal&&(wide||tall);
    const x=axis?(wide?dx:0):dx,y=axis?(tall?dy:0):dy;
    const self=e.from===e.to&&e.kind==="state-transition";
    const start=self?{x:a.x+nodeWidth-18,y:a.y+19}:anchor(a,x,y),end=self?{x:a.x+nodeWidth-18,y:a.y+53}:anchor(b,-x,-y);
    const mx=(start.x+end.x)/2,my=(start.y+end.y)/2;
    const d="M"+start.x+" "+start.y+(self?" c90 -24 90 55 0 34":axis?(wide?" H"+mx+" V"+end.y+" H"+end.x:" V"+my+" H"+end.x+" V"+end.y):" L"+end.x+" "+end.y);
    const g=svg("g",{class:"nbd-edge"+(selected?" nbd-selected":""),"data-nbd-edge":e.id});
    g.append(svg("path",{d,class:"nbd-edge-hit"}));
    const stroke=svg("path",{d,class:"nbd-edge-line", "data-relation":e.kind});
    const marks={flow:["","head"],"state-transition":["","open"],"usecase-include":["","open"],"usecase-extend":["","open"],"usecase-generalization":["","triangle"],"bpmn-sequence":["","head"],"bpmn-message":["circle","open"],inheritance:["triangle",""],composition:["diamond",""],dependency:["open",""],"one-many":["one","many"],"many-many":["many","many"],"one-one":["one","one"],"many-one":["many","one"],"zero-one":["one","may-one"],"zero-many":["may-one","may-many"]}[e.kind];
    if(marks){
      if(marks[0])stroke.setAttribute("marker-start","url(#"+prefix+marks[0]+")");
      if(marks[1])stroke.setAttribute("marker-end","url(#"+prefix+marks[1]+")");
    }
    g.append(stroke);
    const tag=e.kind==="usecase-include"?"«include»":e.kind==="usecase-extend"?"«extend»":"";
    const label=[tag,e.label].filter(Boolean).join(" ");
    if(label)g.append(svg("text",{x:self?start.x+56:mx,y:self?start.y-4:my-7,"text-anchor":"middle",class:"nbd-edge-caption"},cut(label,45)));
    return g;
  }
  function renderBpmn(g,n) {
    const w=nodeWidth,h=nodeHeight(n),cx=w/2,cy=h/2;
    const event=bpmnEvents.includes(n.kind), gate=bpmnGates.includes(n.kind), task=bpmnTasks.includes(n.kind);
    const icon=(path,x,y)=>g.append(svg("path",{d:path,transform:"translate("+x+" "+y+")",class:"nbd-bpmn-icon"}));
    if(event){
      const center=cy-10, ring=svg("circle",{cx,cy:center,r:20,class:"nbd-face nbd-bpmn-event"});
      if(n.kind==="bpmn-end")ring.classList.add("nbd-bpmn-end");
      g.append(ring);
      if(!["bpmn-start","bpmn-end"].includes(n.kind))g.append(svg("circle",{cx,cy:center,r:16,class:"nbd-bpmn-ring"}));
      if(n.kind==="bpmn-timer"){g.append(svg("circle",{cx,cy:center,r:11,class:"nbd-bpmn-ring"}));icon("M0 -7V0L5 4M0 -9v2M9 0H7M0 9V7M-9 0h2",cx,center);}
      if(n.kind==="bpmn-message-event")icon("M-9 -6H9V6H-9zM-9 -6 0 1 9 -6",cx,center);
      if(n.kind==="bpmn-error")icon("M-9 8-2 -8 2 0 9 -8 2 8-2 0z",cx,center);
      if(n.kind==="bpmn-signal")icon("M0 -9 10 8H-10z",cx,center);
      g.append(svg("text",{x:cx,y:h-3,"text-anchor":"middle",class:"nbd-node-title"},cut(n.title||"—",28)));
      return;
    }
    if(gate){
      const gy=cy-9, r=47;
      g.append(svg("polygon",{points:[cx+","+(gy-r),(cx+r)+","+gy,cx+","+(gy+r),(cx-r)+","+gy].join(" "),class:"nbd-face"}));
      const d={
        "bpmn-exclusive":"M-10 -10 10 10M10 -10-10 10","bpmn-parallel":"M-14 0h28M0 -14v28",
        "bpmn-inclusive":"M-12 0a12 12 0 1 0 24 0 12 12 0 1 0-24 0",
        "bpmn-complex":"M-13 0h26M0 -13v26M-9 -9 9 9M-9 9 9-9",
        "bpmn-event-gateway":"M-17 0a17 17 0 1 0 34 0 17 17 0 1 0-34 0M-13 0a13 13 0 1 0 26 0 13 13 0 1 0-26 0M0 -8 8 -2 5 7H-5L-8-2z"
      }[n.kind];
      icon(d,cx,gy);
      g.append(svg("text",{x:cx,y:h-5,"text-anchor":"middle",class:"nbd-node-title"},cut(n.title||"—",27)));
      return;
    }
    if(task) {
      const cls="nbd-face"+(n.kind==="bpmn-call"?" nbd-bpmn-end":"");
      g.append(svg("rect",{width:w,height:h,rx:11,class:cls}));
      const taskGlyphs={
        "bpmn-user":"M0 -9a3 3 0 1 0 0 6 3 3 0 1 0 0-6M-6 7V3a6 6 0 0 1 12 0v4z",
        "bpmn-service":"M0 -8V-5M0 5V8M-8 0h3m10 0h3M-6-6l2 2m8 8 2 2m0-12-2 2m-8 8-2 2M0-5a5 5 0 1 0 0 10 5 5 0 1 0 0-10",
        "bpmn-manual":"M-8 1l4 4 2 3h7l4-7V-3H6V0h-2v-5H1v5H-1v-5h-3v7L-6 0z",
        "bpmn-script":"M-6 -8H6v16H-6zM-3 -4H3M-3 0H3M-3 4H1",
        "bpmn-send":"M-8 -5H8V5H-8zM-8 -5 0 1 8 -5","bpmn-receive":"M-8 -5H8V5H-8zM-8 -5 0 1 8 -5",
        "bpmn-rule":"M-8 -6H8V7H-8zM-8 -2H8M0 -2V7M-8 2H8"
      };
      if(taskGlyphs[n.kind])icon(taskGlyphs[n.kind],16,16);
      if(["bpmn-subprocess","bpmn-call"].includes(n.kind))icon("M-7 -7H7V7H-7zM0 -5V5M-5 0H5",cx,h-11);
    }else if(n.kind==="bpmn-data"){
      g.append(svg("path",{d:"M4 3H190l18 18v61H4zM190 3v18h18",class:"nbd-face"}));
    }else if(n.kind==="bpmn-store"){
      g.append(svg("path",{d:"M2 12C2-2 210-2 210 12V73C210 87 2 87 2 73zM2 12c0 14 208 14 208 0M2 24c0 14 208 14 208 0",class:"nbd-face"}));
    }else {
      g.append(svg("path",{d:"M24 2H4v82h20",class:"nbd-face nbd-bpmn-annotation"}));
    }
    g.append(svg("text",{x:w/2,y:37,"text-anchor":"middle",class:"nbd-node-title"},cut(n.title||"—",23)));
    if(n.body)g.append(svg("text",{x:w/2,y:56,"text-anchor":"middle",class:"nbd-node-body"},cut(rows(n.body)[0]??"",29)));
  }
  function renderActor(g,cx,y) {
    g.append(svg("circle",{cx,cy:y+8,r:7,class:"nbd-face"}));
    g.append(svg("path",{d:"M"+cx+" "+(y+15)+" v20m-14-13h28m-14 13-10 13m10-13 10 13",class:"nbd-uml-line"}));
  }
  function renderUmlNode(g,n) {
    const w=boxWidth(n),h=nodeHeight(n),cx=w/2,cy=h/2;
    if(n.kind==="usecase-actor"){renderActor(g,cx,9);g.append(svg("text",{x:cx,y:76,"text-anchor":"middle",class:"nbd-node-title"},cut(n.title||"—",15)));return;}
    if(n.kind==="usecase-system"){
      g.append(svg("rect",{width:w,height:h,rx:4,class:"nbd-face nbd-usecase-boundary"}));
      g.append(svg("text",{x:14,y:25,class:"nbd-node-title"},cut(n.title||"—",62)));return;
    }
    if(n.kind==="usecase"){
      g.append(svg("ellipse",{cx,cy,rx:w/2,ry:h/2,class:"nbd-face"}));
    }else if(n.kind==="state"||n.kind==="state-choice"){
      if(n.kind==="state-choice")g.append(svg("polygon",{points:[cx+","+(cy-33),(cx+33)+","+cy,cx+","+(cy+33),(cx-33)+","+cy].join(" "),class:"nbd-face"}));
      else g.append(svg("rect",{width:w,height:h,rx:15,class:"nbd-face"}));
    }else if(n.kind==="state-initial"||n.kind==="state-final"){
      if(n.kind==="state-final")g.append(svg("circle",{cx,cy:cy-9,r:16,class:"nbd-face"}));
      g.append(svg("circle",{cx,cy:cy-9,r:10,class:"nbd-activity-dot"}));
    }else if(n.kind==="state-fork"||n.kind==="state-join"){
      g.append(svg("rect",{x:cx-62,y:cy-7,width:124,height:10,rx:2,class:"nbd-activity-dot"}));
    }
    const labelY=n.kind==="usecase"||n.kind==="state"?(n.body?31:cy+4):h-3;
    g.append(svg("text",{x:cx,y:labelY,"text-anchor":"middle",class:"nbd-node-title"},cut(n.title||"—",24)));
    if(n.body&&["usecase","state"].includes(n.kind))g.append(svg("text",{x:cx,y:55,"text-anchor":"middle",class:"nbd-node-body"},cut(rows(n.body)[0]??"",30)));
  }
  function sequenceY(i){return 105+i*52;}
  function sequencePaint(target,data,prefix,selected) {
    const anchor=new Map(data.nodes.map(n=>[n.id,n.x+nodeWidth/2])), h=sequenceY(data.edges.length)+24, head=74;
    for(const n of data.nodes)target.append(svg("path",{d:"M"+anchor.get(n.id)+" "+head+" V"+h,class:"nbd-lifeline","data-lifeline":n.id}));
    // Synchronous calls open activation bars; a return to the original caller closes the most recent matching call.
    const active=new Map(), bars=[];
    for(const [i,e] of data.edges.entries()){
      const y=sequenceY(i);
      if(e.kind==="sequence-sync"){
        const stack=active.get(e.to)??[];active.set(e.to,stack);
        const bar={id:e.to,from:e.from,y,depth:Math.min(stack.length,4),end:h};stack.push(bar);bars.push(bar);
      }
      if(e.kind==="sequence-return"){
        const stack=active.get(e.from),index=stack?.findLastIndex(x=>x.from===e.to)??-1;
        if(index>=0){stack[index].end=y;stack.splice(index,1);}
      }
    }
    for(const b of bars){
      const x=anchor.get(b.id); if(x!==undefined)target.append(svg("rect",{x:x-5+b.depth*5,y:b.y,width:10,height:Math.max(3,b.end-b.y),class:"nbd-sequence-activation"}));
    }
    for(const [i,e] of data.edges.entries()){
      const a=anchor.get(e.from),b=anchor.get(e.to), y=sequenceY(i);
      if(a===undefined||b===undefined)continue;
      const self=e.from===e.to;
      const cls="nbd-edge"+(selected?.type==="edges"&&selected.id===e.id?" nbd-selected":"");
      const g=svg("g",{class:cls,"data-nbd-edge":e.id});
      const dx=Math.sign(b-a)*7;
      const d=self?"M"+(a+7)+" "+y+" h65 v18 H"+(a+7):"M"+(a+dx)+" "+y+" H"+(b-dx);
      g.append(svg("path",{d,class:"nbd-edge-hit"}),svg("path",{d,class:"nbd-edge-line","data-relation":e.kind,"marker-end":"url(#"+prefix+(e.kind==="sequence-sync"?"head":"open")+")"}));
      if(e.label)g.append(svg("text",{x:self?a+38:(a+b)/2,y:y-8,"text-anchor":"middle",class:"nbd-edge-caption"},cut(e.label,45)));
      target.append(g);
    }
    for(const n of data.nodes){
      const g=svg("g",{transform:"translate("+n.x+" 0)",class:"nbd-node"+(selected?.type==="nodes"&&selected.id===n.id?" nbd-selected":""),"data-nbd-node":n.id,"data-node-kind":n.kind});
      g.append(svg("title",{},n.title||n.kind));
      if(n.kind==="sequence-actor"){
        renderActor(g,nodeWidth/2,4);
        g.append(svg("text",{x:nodeWidth/2,y:69,"text-anchor":"middle",class:"nbd-node-title"},cut(n.title||"—",27)));
      }else{
        g.append(svg("rect",{x:10,y:14,width:nodeWidth-20,height:55,rx:7,class:"nbd-face"}));
        g.append(svg("text",{x:nodeWidth/2,y:n.body?37:47,"text-anchor":"middle",class:"nbd-node-title"},cut(n.title||"—",25)));
        if(n.body)g.append(svg("text",{x:nodeWidth/2,y:55,"text-anchor":"middle",class:"nbd-node-body"},cut(rows(n.body)[0]??"",28)));
      }
      target.append(g);
    }
  }
  function paintContents(target,data,prefix,selected) {
    target.replaceChildren(defsFor(prefix));
    if(data.kind==="uml-sequence"){sequencePaint(target,data,prefix,selected);return;}
    const highlight=(kind,id)=>selected?.type===kind&&selected.id===id;
    const byId=new Map(data.nodes.map(n=>[n.id,n]));
    for(const n of data.nodes.filter(n=>n.kind==="usecase-system"))target.append(renderNode(n,data,highlight("nodes",n.id)));
    for(const e of data.edges){const g=renderEdge(e,byId,data.direction,prefix,highlight("edges",e.id));if(g)target.append(g);}
    for(const n of data.nodes.filter(n=>n.kind!=="usecase-system"))target.append(renderNode(n,data,highlight("nodes",n.id)));
  }
  function renderNode(n,data,selected) {
    const h=nodeHeight(n), w=nodeWidth, g=svg("g",{transform:"translate("+n.x+" "+n.y+")",class:"nbd-node"+(selected?" nbd-selected":""),"data-nbd-node":n.id, "data-node-kind":n.kind});
    const activity=data.kind==="activity"&&["start","end"].includes(n.kind);
    const title=cap(n.title,limits.title);
    g.append(svg("title",{},title||n.kind));
    if(data.kind==="bpmn"){renderBpmn(g,n);return g;}
    if(["uml-state","uml-usecase"].includes(data.kind)){renderUmlNode(g,n);return g;}
    if(n.kind==="decision")g.append(svg("polygon",{points:w/2+",0 "+w+","+(h/2)+" "+w/2+","+h+" 0,"+h,class:"nbd-face"}));
    else if(activity){
      g.append(svg("circle",{cx:w/2,cy:h/2-9,r:16,class:"nbd-face"}));
      g.append(svg("circle",{cx:w/2,cy:h/2-9,r:n.kind==="end"?10:15,class:"nbd-activity-dot"}));
    }
    else g.append(svg("rect",{width:w,height:h,rx:["start","end"].includes(n.kind)?h/2:n.kind==="topic"?20:n.kind==="person"?8:6,class:"nbd-face"}));
    const table=n.kind==="class"||n.kind==="entity";
    const labelY=activity?h-6:n.kind==="decision"?h/2+4:table?25:32;
    g.append(svg("text",{x:w/2,y:labelY,"text-anchor":"middle",class:"nbd-node-title"},cut(title||"—",n.kind==="decision"?20:26)));
    if(table) {
      g.append(svg("path",{d:"M0 37 H"+w,class:"nbd-separator"}));
      const lines=rows(n.body);
      if(n.kind==="class"){
        const separation=lines.findIndex(x=>x.includes("("));
        if(separation>0&&separation<5)g.append(svg("path",{d:"M0 "+(42+separation*17)+" H"+w,class:"nbd-separator"}));
      }
      for(const [i,s] of lines.slice(0,5).entries()){
        const key=n.kind==="entity"&&/\b(PK|FK|UK)\b/.test(s);
        g.append(svg("text",{x:12,y:55+i*17,class:"nbd-node-body"+(key?" nbd-data-key":"")},cut(s,31)));
      }
      if(lines.length>5)g.append(svg("text",{x:12,y:140,class:"nbd-node-body"},"+"+(lines.length-5)));
    } else if(n.body&&!activity&&n.kind!=="decision"){
      for(const [i,s] of rows(n.body).slice(0,n.kind==="person"?3:2).entries())
        g.append(svg("text",{x:w/2,y:53+15*i,"text-anchor":"middle",class:"nbd-node-body"},cut(s,29)));
    }
    return g;
  }
  function sceneBounds(nodes,kind,edges) {
    if(!nodes.length)return [0,0,500,350];
    const sequences=kind==="uml-sequence", left=Math.min(...nodes.map(n=>n.x)),top=sequences?0:Math.min(...nodes.map(n=>n.y));
    const right=Math.max(...nodes.map(n=>n.x+boxWidth(n)+(kind==="uml-state"&&edges?.some(e=>e.from===n.id&&e.to===n.id)?68:0))),bottom=sequences?sequenceY(edges?.length??0)+24:Math.max(...nodes.map(n=>n.y+nodeHeight(n)));
    return [left-28,top-28,right-left+56,bottom-top+56];
  }
  function thumbnail(data,prefix,alt) {
    const box=sceneBounds(data.nodes,data.kind,data.edges);
    const pic=svg("svg",{viewBox:box.join(" "),role:"img","aria-label":alt,class:"nbd-code-preview-art"});
    paintContents(pic,data,prefix,null);
    return pic;
  }
  function diagramImage(data,prefix,alt) {
    const pic=thumbnail(data,prefix,alt), box=sceneBounds(data.nodes,data.kind,data.edges);
    const scale=Math.min(1,2400/Math.max(box[2],box[3]));
    const width=Math.max(1,Math.round(box[2]*scale)),height=Math.max(1,Math.round(box[3]*scale));
    pic.setAttribute("width",width);pic.setAttribute("height",height);
    pic.prepend(svg("rect",{x:box[0],y:box[1],width:box[2],height:box[3],fill:"#f4f6fb"}));
    const style={
      "text":{"font-family":"Arial,sans-serif"}, ".nbd-face":{fill:"#fff",stroke:"#49566d","stroke-width":1.55},
      ".nbd-node-title":{fill:"#25354b","font-size":15,"font-weight":"bold"}, ".nbd-node-body":{fill:"#55627b","font-size":12},
      ".nbd-data-key":{fill:"#315ae6"}, ".nbd-separator":{stroke:"#bbc2d2"}, ".nbd-edge-hit":{display:"none"},
      ".nbd-edge-line":{fill:"none",stroke:"#52627b","stroke-width":1.6},
      ".nbd-edge-line[data-relation=bpmn-message],.nbd-edge-line[data-relation=dependency]":{"stroke-dasharray":"7 4"},
      ".nbd-edge-line[data-relation=bpmn-association]":{"stroke-dasharray":"2 4"},
      ".nbd-edge-caption":{fill:"#25354b","font-size":12,stroke:"#f4f6fb","stroke-width":4,"paint-order":"stroke"},
      ".nbd-mark":{fill:"none",stroke:"#55627b"}, ".nbd-mark-head,.nbd-mark-diamond":{fill:"#55627b"}, ".nbd-mark-triangle,.nbd-mark-circle":{fill:"#fff"},
      ".nbd-bpmn-icon,.nbd-bpmn-ring":{fill:"none",stroke:"#49566d","stroke-width":1.75,"stroke-linejoin":"round","stroke-linecap":"round"},
      ".nbd-lifeline":{fill:"none",stroke:"#8290a6","stroke-dasharray":"6 5"}, ".nbd-uml-line":{fill:"none",stroke:"#49566d","stroke-width":2}, ".nbd-sequence-activation":{fill:"#e2e8fa",stroke:"#55627b"}, ".nbd-usecase-boundary":{fill:"none"}, ".nbd-edge-line[data-relation=sequence-return],.nbd-edge-line[data-relation=usecase-include],.nbd-edge-line[data-relation=usecase-extend]":{"stroke-dasharray":"7 4"},
      ".nbd-bpmn-end":{"stroke-width":3.3}, ".nbd-bpmn-annotation":{fill:"none"}, ".nbd-activity-dot":{fill:"#25354b"}
    };for(const [selector,attrs] of Object.entries(style))for(const el of pic.querySelectorAll(selector))for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
    return {blob:new Blob([new XMLSerializer().serializeToString(pic)],{type:"image/svg+xml;charset=utf-8"}),width,height};
  }
  function downloadImage(file,name) {
    const url=URL.createObjectURL(file),a=html("a");
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  function mount(host,{getData,commit,lang=document.documentElement.lang}={}) {
    const t=copy[lang==="ru"?"ru":"en"], prefix=mounts();
    const locKind=labelsFor(kinds,t.diagramKind), locDir=labelsFor(directions,t.direct);
    const locNode=labelsFor(["process","decision","start","end","class","entity","topic","person"],t.nodes);
    const ru=lang==="ru";
    for(const [keys,labels] of [[bpmnTasks,ru?["Задача","Пользовательская задача","Сервисная задача","Ручная задача","Скриптовая задача","Отправка","Получение","Бизнес-правило","Подпроцесс","Вызов процесса"]:["Task","User task","Service task","Manual task","Script task","Send task","Receive task","Business rule task","Subprocess","Call activity"]],[bpmnEvents,ru?["Начальное событие","Промежуточное событие","Конечное событие","Таймер","Событие сообщения","Ошибка","Сигнал"]:["Start event","Intermediate event","End event","Timer event","Message event","Error event","Signal event"]],[bpmnGates,ru?["Исключающий шлюз","Параллельный шлюз","Включающий шлюз","Сложный шлюз","Событийный шлюз"]:["Exclusive gateway","Parallel gateway","Inclusive gateway","Complex gateway","Event-based gateway"]],[bpmnArtifacts,ru?["Объект данных","Хранилище","Текстовая аннотация"]:["Data object","Data store","Text annotation"]]])Object.assign(locNode,labelsFor(keys,labels));
    for(const [keys,labels] of [[sequenceNodes,ru?["Участник","Актор"]:["Participant","Actor"]],[stateNodes,ru?["Состояние","Начальное состояние","Конечное состояние","Выбор","Разветвление","Слияние"]:["State","Initial state","Final state","Choice","Fork","Join"]],[usecaseNodes,ru?["Вариант использования","Актор","Граница системы"]:["Use case","Actor","System boundary"]]])Object.assign(locNode,labelsFor(keys,labels));
    const locEdge=labelsFor(["flow","association","inheritance","composition","dependency","one-many","many-many","one-one","parent"],t.edges);
    Object.assign(locEdge,labelsFor(bpmnEdges,ru?["Поток управления","Поток сообщений","Ассоциация"]:["Sequence flow","Message flow","Association"]));
    for(const [keys,labels] of [[sequenceEdges,ru?["Синхронное сообщение","Асинхронное сообщение","Возврат"]:["Synchronous message","Asynchronous message","Return"]],[stateEdges,ru?["Переход"]:["Transition"]],[usecaseEdges,ru?["Ассоциация","Включение","Расширение","Обобщение"]:["Association","Include","Extend","Generalization"]],[["many-one","zero-one","zero-many"],ru?["Многие к одному","Ноль или один","Ноль или много"]:["Many to one","Zero or one","Zero or many"]]])Object.assign(locEdge,labelsFor(keys,labels));
    const dialog=html("dialog","nbd-dialog");
    dialog.setAttribute("aria-label",t.heading);
    const header=html("header","nbd-header"), heading=html("h2","",t.heading), actions=html("div","nbd-actions");
    const kind=select(Object.entries(locKind),"flowchart"), direction=select(Object.entries(locDir),"TB");
    kind.classList.add("nbd-kind"); direction.classList.add("nbd-direction");
    const arrange=button(t.arrange,()=>apply(layout(data)),"nbd-button nbd-layout");
    const closeBtn=button(t.close,()=>dialog.close(),"nbd-button nbd-close");
    header.append(heading,closeBtn);
    const body=html("div","nbd-workspace"), surface=html("div","nbd-surface"), inspector=html("aside","nbd-inspector");
    const canvas=svg("svg",{class:"nbd-canvas",role:"img","aria-label":t.heading});
    const empty=html("p","nbd-empty",t.empty), hint=html("p","nbd-hint",t.drag);
    surface.append(canvas,empty,hint);
    const list=html("div","nbd-list"), form=html("form","nbd-form"), msg=html("p","nbd-message");
    list.setAttribute("aria-label",t.items);msg.setAttribute("role","status");
    inspector.append(list,form,msg);body.append(surface,inspector);
    const codePanel=html("section","nbd-code"), source=html("textarea","nbd-input nbd-source");
    source.maxLength=100000;source.spellcheck=false;source.setAttribute("aria-label",t.markdown);
    const preview=html("div","nbd-code-preview");
    const editor=html("div","nbd-code-editor");editor.append(source,preview);
    codePanel.append(html("p","nbd-hint",t.mermaid),editor);
    const codeActions=html("div","nbd-actions"), codeMessage=html("p","nbd-message");
    codeMessage.setAttribute("role","status");codePanel.append(codeActions,codeMessage);codePanel.hidden=true;
    let previewTimer;
    function syncCodePreview(){
      clearTimeout(previewTimer);
      try{const parsed=importMermaid(source.value);preview.replaceChildren(thumbnail(parsed,prefix+"code-",ru?"Предпросмотр Mermaid":"Mermaid preview"));codeMessage.textContent="";applyCode.disabled=false;}
      catch(error){preview.replaceChildren();codeMessage.textContent=t.badCode+" "+(error.line??1);applyCode.disabled=true;}
    }
    source.addEventListener("input",()=>{clearTimeout(previewTimer);previewTimer=setTimeout(syncCodePreview,160);});
    const generate=button(t.generate,()=>{source.value=exportMermaid(data);syncCodePreview();source.focus();});
    const applyCode=button(t.apply,()=>{
      try{
        const next=importMermaid(source.value);
        if(data.nodes.length&&!window.confirm(t.replace))return;
        selection=null;apply(next);codeMessage.textContent="";
      }catch(e){codeMessage.textContent=t.badCode+" "+(e.line??1);}
    },"nbd-button nbd-primary nbd-apply-code");
    codeActions.append(generate,applyCode);
    const codeToggle=button(t.code,()=>{
      codePanel.hidden=!codePanel.hidden;
      codeToggle.setAttribute("aria-expanded",String(!codePanel.hidden));
      if(!codePanel.hidden){source.value=exportMermaid(data);syncCodePreview();source.focus();}
    },"nbd-button nbd-code-toggle");
    codeToggle.setAttribute("aria-expanded","false");
    let data=graph(),selection=null,drag=null,validBox;
    const has=(type,id)=>data[type]?.some(item=>item.id===id);
    const getSelected=type=>selection?.type===type?data[type].find(item=>item.id===selection.id):null;
    const selectItem=(type,id)=>{selection={type,id};refresh();};
    function apply(next) {
      // The board owns the committed snapshot. Never mutate the caller's data.
      if(JSON.stringify(data)===JSON.stringify(next))return;
      commit?.(structuredClone(next));
      data=next;msg.textContent="";
      if(selection&&!has(selection.type,selection.id))selection=null;
      refresh();
    }
    function addNewNode(parent) {
      if(data.nodes.length>=limits.nodes){msg.textContent=t.limit;return;}
      if(parent&&data.edges.length>=limits.edges){msg.textContent=t.limit;return;}
      let x=0,y=0;
      for(let i=0;i<limits.nodes;i++){x=(i%4)*238;y=Math.floor(i/4)*176;
        if(!data.nodes.some(n=>Math.abs(n.x-x)<210&&Math.abs(n.y-y)<155))break;}
      if(data.kind==="uml-sequence"){x=data.nodes.length?coord(Math.max(...data.nodes.map(n=>n.x))+250):0;y=0;}
      const n={id:uuid(),kind:nodeTypes[data.kind][0],title:locNode[nodeTypes[data.kind][0]]+" "+(data.nodes.length+1),body:"",x,y};
      const next={...data,nodes:[...data.nodes,n]};
      if(parent) next.edges=[...data.edges,{id:uuid(),from:parent.id,to:n.id,label:"",kind:"parent"}];
      selection={type:"nodes",id:n.id};apply(parent?layout(next):next);form.querySelector("input")?.select();
    }
    function newEdge() {
      if(data.edges.length>=limits.edges){msg.textContent=t.limit;return;}
      if(data.nodes.length<(["uml-sequence","uml-state"].includes(data.kind)?1:2))return;
      const from=getSelected("nodes")?.id??data.nodes[0].id;
      selection={type:"draft",id:"",from};
      refresh();form.querySelector("select")?.focus();
    }
    const addN=button(t.addNode,()=>addNewNode(null),"nbd-button nbd-primary nbd-add-node");
    const addC=button(t.addChild,()=>addNewNode(getSelected("nodes")),"nbd-button nbd-add-child");
    const addE=button(t.addEdge,newEdge,"nbd-button nbd-add-edge");
    const saveSvg=button("SVG",()=>downloadImage(diagramImage(data,prefix+"export-",t.heading).blob,"noteebox-"+data.kind+".svg"),"nbd-button nbd-export-svg");
    saveSvg.title=ru?"Скачать диаграмму SVG":"Download diagram as SVG";saveSvg.setAttribute("aria-label",saveSvg.title);
    const savePng=button("PNG",()=>{
      const {blob,width,height}=diagramImage(data,prefix+"export-",t.heading),image=new Image(),reader=new FileReader(),name="noteebox-"+data.kind+".png";
      image.onload=()=>{const target=html("canvas");target.width=width;target.height=height;target.getContext("2d").drawImage(image,0,0);target.toBlob(bytes=>{if(bytes)downloadImage(bytes,name);},"image/png");};
      reader.onload=()=>{image.src=reader.result;};reader.readAsDataURL(blob);
    },"nbd-button nbd-export-png");
    savePng.title=ru?"Скачать диаграмму PNG":"Download diagram as PNG";savePng.setAttribute("aria-label",savePng.title);
    actions.append(field(t.kind,kind),field(t.direction,direction),arrange,addN,addC,addE,codeToggle,saveSvg,savePng);
    dialog.append(header,actions,body,codePanel);
    host.append(dialog);
    kind.addEventListener("change",()=>{
      const next=kind.value;if(data.nodes.length&&!window.confirm(t.replace)){kind.value=data.kind;return;}
      selection=null;apply(graph(next,data.direction));
    });
    direction.addEventListener("change",()=>apply(layout({...data,direction:direction.value})));
    const optionRows=data=>data.nodes.map(n=>[n.id,n.title||locNode[n.kind]]);
    function entryFor(type,id,label) {
      const current=selection?.type===type&&selection.id===id;
      const b=button(label,()=>{selectItem(type,id);list.querySelector('[data-item-id="'+id+'"]')?.focus();},"nbd-item");
      b.dataset.itemId=id;b.setAttribute("aria-pressed",String(current));return b;
    }
    function rebuildInspector(){
      list.replaceChildren(html("h3","",t.items));
      if(data.nodes.length)for(const n of data.nodes)list.append(entryFor("nodes",n.id,n.title||locNode[n.kind]));
      if(data.edges.length){
        const names=new Map(optionRows(data));
        for(const e of data.edges)list.append(entryFor("edges",e.id,(names.get(e.from)||"")+" → "+(names.get(e.to)||"")+(e.label?" · "+e.label:"")));
      }
      form.replaceChildren(html("h3","",t.details));form.onsubmit=null;
      const n=getSelected("nodes"), edge=getSelected("edges"), opts=optionRows(data);
      if(!n&&!edge&&selection?.type!=="draft"){ form.append(html("p","nbd-hint",t.nothing));return; }
      const foot=html("div","nbd-actions");
      const save=html("button","nbd-button nbd-primary nbd-save",t.save);save.type="submit";foot.append(save);
      if(n){
        const shape=select(nodeTypes[data.kind].map(n=>[n,locNode[n]]),n.kind), title=html("input","nbd-input nbd-title"), desc=html("textarea","nbd-input nbd-body");
        title.value=n.title;title.maxLength=limits.title;desc.value=n.body;desc.maxLength=limits.body;desc.rows=5;
        const descLabel=n.kind==="class"?t.classBody:n.kind==="entity"?t.entityBody:n.kind==="person"?t.personBody:t.body;
        if(nodeTypes[data.kind].length>1)form.append(field(t.nodeKind,shape));
        form.append(field(t.title,title),field(descLabel,desc));
        foot.append(button(t.remove,()=>{if(!window.confirm(t.delNode))return;
          apply({...data,nodes:data.nodes.filter(x=>x.id!==n.id),edges:data.edges.filter(e=>e.from!==n.id&&e.to!==n.id)});},"nbd-button nbd-delete"));
        form.onsubmit=e=>{
          e.preventDefault();const next={...data,nodes:data.nodes.map(x=>x.id===n.id?{...n,kind:shape.value,title:cap(title.value,limits.title),body:cap(desc.value,limits.body)}:x)};
          if(next.edges.some(e=>!canAddEdge(next,e,e.id))){msg.textContent=t.badEdge;return;}
          apply(next);
        };
      }else{
        const from=select(opts,edge?.from??selection.from??opts[0]?.[0]), to=select(opts,edge?.to??opts.find(([id])=>id!==from.value)?.[0]??from.value);
        const rel=select(edgeTypes[data.kind].map(e=>[e,locEdge[e]]),edge?.kind??edgeTypes[data.kind][0]);
        const label=html("input","nbd-input nbd-label");label.maxLength=limits.label;label.value=edge?.label??"";
        from.classList.add("nbd-from");to.classList.add("nbd-to");rel.classList.add("nbd-relation");
        form.append(field(t.from,from),field(t.to,to),field(t.relation,rel),field(t.label,label));
        if(edge)foot.append(button(t.remove,()=>{if(window.confirm(t.delEdge))apply({...data,edges:data.edges.filter(e=>e.id!==edge.id)});},"nbd-button nbd-delete"));
        form.onsubmit=e=>{
          e.preventDefault();
          const item={id:edge?.id??uuid(),from:from.value,to:to.value,kind:rel.value,label:cap(label.value,limits.label)};
          if(!canAddEdge(data,item,edge?.id)){msg.textContent=t.badEdge;return;}
          selection={type:"edges",id:item.id};
          const next={...data,edges:edge?data.edges.map(e=>e.id===item.id?item:e):[...data.edges,item]};
          apply(hierarchy(data.kind)&&item.kind==="parent"?layout(next):next);
        };
      }
      form.append(foot);
    }
    function renderScene(view=undefined, nodes=data.nodes) {
      const fit=sceneBounds(nodes,data.kind,data.edges);
      validBox=view??fit;
      canvas.setAttribute("viewBox",validBox.join(" "));
      canvas.style.width=Math.max(500,Math.min(3600,validBox[2]*.94))+"px";
      canvas.style.height=Math.max(400,Math.min(3200,validBox[3]*.94))+"px";
      paintContents(canvas,{...data,nodes},prefix,selection);
      empty.hidden=nodes.length>0;
    }
    function refresh(){
      kind.value=data.kind; direction.value=data.direction;
      addN.disabled=data.nodes.length>=limits.nodes;
      direction.disabled=data.kind==="uml-sequence";
      addE.disabled=data.nodes.length<(["uml-sequence","uml-state"].includes(data.kind)?1:2)||data.edges.length>=limits.edges;
      addC.hidden=!hierarchy(data.kind);
      addC.disabled=addN.disabled||!getSelected("nodes")||data.edges.length>=limits.edges;
      arrange.disabled=saveSvg.disabled=savePng.disabled=!data.nodes.length;
      rebuildInspector();renderScene();
    }
    function point(e) {
      const matrix=canvas.getScreenCTM();return matrix?new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse()):null;
    }
    canvas.addEventListener("pointerdown",e=>{
      const id=e.target.closest?.("[data-nbd-node]")?.dataset.nbdNode, n=data.nodes.find(a=>a.id===id);
      if(e.button!==0||!n||drag)return;
      const start=point(e);if(!start)return;
      e.preventDefault();drag={id:e.pointerId,node:n,start,view:[...validBox],moved:false};canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove",e=>{
      if(!drag||drag.id!==e.pointerId)return;const p=point(e);if(!p)return;
      if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)<3&&!drag.moved)return;
      drag.moved=true;drag.next={...drag.node,x:coord(drag.node.x+p.x-drag.start.x),y:data.kind==="uml-sequence"?0:coord(drag.node.y+p.y-drag.start.y)};
      renderScene(drag.view,data.nodes.map(n=>n.id===drag.node.id?drag.next:n));
    });
    function stop(e,commitDrag) {
      if(!drag||drag.id!==e.pointerId)return;
      const prev=drag;drag=null;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
      selection={type:"nodes",id:prev.node.id};
      if(commitDrag&&prev.moved&&prev.next&&(prev.next.x!==prev.node.x||prev.next.y!==prev.node.y))
        apply({...data,nodes:data.nodes.map(n=>n.id===prev.node.id?prev.next:n)});
      else refresh();
    }
    canvas.addEventListener("pointerup",e=>stop(e,true));
    for(const n of ["pointercancel","lostpointercapture"])canvas.addEventListener(n,e=>stop(e,false));
    canvas.addEventListener("click",e=>{const id=e.target.closest?.("[data-nbd-edge]")?.dataset.nbdEdge;if(id)selectItem("edges",id);});
    dialog.addEventListener("close",()=>{drag=null;});
    return {
      open(){if(dialog.open)return;data=structuredClone(getData?.()??graph());selection=null;msg.textContent="";codePanel.hidden=true;
        codeToggle.setAttribute("aria-expanded","false");refresh();dialog.showModal();kind.focus();},
      close(){if(dialog.open)dialog.close();}
    };
  }
  globalThis.NoteeBoxDiagrams=Object.freeze({mount,graph,layout,canAddEdge,exportMermaid,importMermaid,kinds,directions,nodeTypes,edgeTypes,limits});
})();
