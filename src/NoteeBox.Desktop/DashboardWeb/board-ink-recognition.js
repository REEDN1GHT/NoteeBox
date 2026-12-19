/* Conservative single-stroke recognition. No model, time, or network dependencies. */
(() => {
  "use strict";
  const world=100000, maxSide=4000, TAU=2*Math.PI;
  const delta=(a,b)=>({x:b.x-a.x,y:b.y-a.y});
  const norm=p=>Math.hypot(p.x,p.y);
  const length=(a,b)=>norm(delta(a,b));
  const cross=(a,b)=>a.x*b.y-a.y*b.x;
  const dot=(a,b)=>a.x*b.x+a.y*b.y;
  const center=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const direction=p=>{const n=norm(p);return n?{x:p.x/n,y:p.y/n}:{x:1,y:0};};
  const angle=v=>Math.atan2(v.y,v.x);
  const avg=xs=>xs.reduce((a,x)=>a+x,0)/xs.length;
  const validPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=world&&Math.abs(p.y)<=world;
  const round=n=>Math.round(n*1000)/1000;

  function shape(kind,c,width,height,radians=0) {
    if(!validPoint(c)||!Number.isFinite(width)||!Number.isFinite(height)||width<50||height<35||width>maxSide||height>maxSide)return null;
    width=Math.max(64,Math.round(width));height=Math.max(44,Math.round(height));
    const x=round(c.x-width/2),y=round(c.y-height/2);
    if(Math.abs(x)>world||Math.abs(y)>world)return null;
    const rotation=((Math.round(radians*180/Math.PI)%360+540)%360)-180;
    return rotation?{shape:kind,x,y,width,height,rotation}:{shape:kind,x,y,width,height};
  }

  function resample(points,count=96) {
    const cumulative=[0];
    for(let i=1;i<points.length;i++)cumulative.push(cumulative[i-1]+length(points[i-1],points[i]));
    const total=cumulative.at(-1), result=[];
    let j=0;
    for(let i=0;i<count;i++) {
      const along=i*total/(count-1);
      while(j+2<cumulative.length&&cumulative[j+1]<along)j++;
      const a=points[j],b=points[j+1], t=(along-cumulative[j])/(cumulative[j+1]-cumulative[j]);
      result.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
    }
    return result;
  }

  function distanceTo(a,b,p) {
    const v=delta(a,b),w=delta(a,p),q=dot(v,v),t=q?Math.max(0,Math.min(1,dot(w,v)/q)):0;
    return Math.hypot(w.x-v.x*t,w.y-v.y*t);
  }
  function simplify(points,tolerance) {
    const end=points.length-1, a=points[0], b=points[end];
    let best=tolerance,cut=0;
    for(let i=1;i<end;i++){const d=distanceTo(a,b,points[i]);if(d>best){best=d;cut=i;}}
    if(!cut)return [a,b];
    return [...simplify(points.slice(0,cut+1),tolerance).slice(0,-1),...simplify(points.slice(cut),tolerance)];
  }
  function closedVertices(points,tolerance) {
    const p=points.slice(0,-1);
    const farthest=from=>p.reduce((best,item,index)=>length(p[from],item)>length(p[from],p[best])?index:best,0);
    const k=farthest(0),j=farthest(k),a=Math.min(j,k),b=Math.max(j,k);
    if(a===b)return [];
    return [...simplify(p.slice(a,b+1),tolerance).slice(0,-1),
      ...simplify([...p.slice(b),...p.slice(0,a+1)],tolerance).slice(0,-1)];
  }
  function hullTurns(vertices) {
    return vertices.map((p,i)=>cross(delta(vertices[(i+vertices.length-1)%vertices.length],p),delta(p,vertices[(i+1)%vertices.length])));
  }
  function matchTriangle(v) {
    let best=null, deviation=Infinity;
    for(let i=0;i<3;i++) {
      let a=v[i],b=v[(i+1)%3];const tip=v[(i+2)%3];
      if(cross(delta(a,b),delta(a,tip))>0)[a,b]=[b,a];
      const mid=center(a,b),w=length(a,b),u=direction(delta(a,b)),v2={x:-u.y,y:u.x},d=delta(mid,tip);
      const h=-dot(d,v2),score=Math.abs(dot(d,u))/w;
      if(w>0&&h/w>=.36&&h/w<=2.4&&score<.18&&score<deviation){
        const result=shape("triangle",{x:mid.x-v2.x*h/2,y:mid.y-v2.y*h/2},w,h,angle(u));
        if(result){best=result;deviation=score;}
      }
    }
    return best;
  }

  function matchQuad(v) {
    const sides=v.map((p,i)=>delta(p,v[(i+1)%4])), sizes=sides.map(norm);
    if(Math.min(...sizes)<23)return null;
    const a=delta(v[0],v[2]),b=delta(v[1],v[3]),la=norm(a),lb=norm(b);
    const first=center(v[0],v[2]),second=center(v[1],v[3]), c=center(first,second);
    if(length(first,second)>.13*Math.max(la,lb))return null;
    const av=direction(a),bv=direction(b), diamonds=
      Math.abs(dot(av,bv))<.25&&Math.min(la,lb)/Math.max(la,lb)>.40&&Math.max(...sizes)/Math.min(...sizes)<1.32;
    const skew=Math.max(...sides.map((s,i)=>Math.abs(dot(direction(s),direction(sides[(i+1)%4])))));
    const diagonalsAlignWithWorld=(Math.abs(av.x)>Math.abs(av.y)?Math.abs(av.y):Math.abs(av.x))<.24
      && (Math.abs(bv.x)>Math.abs(bv.y)?Math.abs(bv.y):Math.abs(bv.x))<.24;
    if(diamonds&&(skew>.22||diagonalsAlignWithWorld)) {
      let u=Math.abs(av.x)>=Math.abs(bv.x)?av:bv;
      if(u.x<0)u={x:-u.x,y:-u.y};
      const useA=Math.abs(dot(u,av))>Math.abs(dot(u,bv));
      return shape("diamond",c,useA?la:lb,useA?lb:la,angle(u));
    }
    if(skew>.24||Math.min(sizes[0],sizes[2])/Math.max(sizes[0],sizes[2])<.77||
      Math.min(sizes[1],sizes[3])/Math.max(sizes[1],sizes[3])<.77)return null;
    const u0=direction({x:sides[0].x-sides[2].x,y:sides[0].y-sides[2].y});
    const u1=direction({x:sides[1].x-sides[3].x,y:sides[1].y-sides[3].y});
    const firstAxis=Math.abs(u0.x)>=Math.abs(u1.x);
    let u=firstAxis?u0:u1;
    if(u.x<0)u={x:-u.x,y:-u.y};
    const w=avg(firstAxis?[sizes[0],sizes[2]]:[sizes[1],sizes[3]]);
    const h=avg(firstAxis?[sizes[1],sizes[3]]:[sizes[0],sizes[2]]);
    return shape("rectangle",c,w,h,angle(u));
  }

  function projected(points,u) {
    const origin=points[0], v={x:-u.y,y:u.x};
    const coords=points.map(p=>{const d=delta(origin,p);return {x:dot(u,d),y:dot(v,d)};});
    const xs=coords.map(p=>p.x),ys=coords.map(p=>p.y);
    const x=Math.min(...xs),y=Math.min(...ys),width=Math.max(...xs)-x,height=Math.max(...ys)-y;
    const cx=x+width/2,cy=y+height/2;
    return {coords,x,y,width,height,cx,cy,center:{x:origin.x+u.x*cx+v.x*cy,y:origin.y+u.y*cx+v.y*cy}};
  }

  function matchArrow(vertices) {
    // Match the explicit seven-corner closed arrow, not an ambiguous pen mark or open chevron.
    const expected=[[0,.30],[.63,.30],[.63,0],[1,.50],[.63,1],[.63,.70],[0,.70]];
    const turns=hullTurns(vertices),neg=turns.filter(n=>n<0).length;
    if(neg!==2&&neg!==5)return null;
    let best=null,score=.105;
    for(const dir of [-1,1])for(let i=0;i<7;i++) {
      const order=Array.from({length:7},(_,step)=>vertices[(i+step*dir+7)%7]);
      const u=direction(delta(center(order[0],order[6]),order[3])), fit=projected(order,u);
      if(fit.width<1.17*fit.height||fit.height<35)continue;
      const errors=fit.coords.map((p,k)=>Math.hypot((p.x-fit.x)/fit.width-expected[k][0],(p.y-fit.y)/fit.height-expected[k][1]));
      const error=avg(errors);if(error>score||Math.max(...errors)>.20)continue;
      const result=shape("arrow",fit.center,fit.width,fit.height,angle(u));
      if(result){best=result;score=error;}
    }
    return best;
  }

  function matchEllipse(points) {
    const cx=avg(points.map(p=>p.x)),cy=avg(points.map(p=>p.y)), vectors=points.map(p=>({x:p.x-cx,y:p.y-cy}));
    const theta=.5*Math.atan2(2*avg(vectors.map(p=>p.x*p.y)),avg(vectors.map(p=>p.x*p.x-p.y*p.y)));
    let fit=projected(points,{x:Math.cos(theta),y:Math.sin(theta)});
    const aspect=Math.min(fit.width,fit.height)/Math.max(fit.width,fit.height);
    if(aspect<.30||fit.height<43||fit.width<50)return null;
    const circle=aspect>.87;
    if(circle)fit=projected(points,{x:1,y:0});
    const unit=fit.coords.map(p=>({x:2*(p.x-fit.cx)/fit.width,y:2*(p.y-fit.cy)/fit.height}));
    const miss=unit.map(p=>Math.abs(norm(p)-1));
    if(avg(miss)>.086||Math.max(...miss)>.245)return null;
    let winding=0,travel=0;
    for(let i=1;i<unit.length;i++){
      const a=unit[i-1],b=unit[i],d=Math.atan2(cross(a,b),dot(a,b));
      winding+=d;travel+=Math.abs(d);
    }
    if(Math.abs(Math.abs(winding)-TAU)>.2||travel>TAU*1.16)return null;
    const w=circle?avg([fit.width,fit.height]):fit.width,h=circle?w:fit.height;
    return shape(circle?"circle":"ellipse",fit.center,w,h,circle?0:theta);
  }

  function recognize(value) {
    if(!Array.isArray(value)||value.length<2||value.length>4096||!value.every(validPoint))return null;
    const points=[];
    for(const p of value)if(!points.length||length(points.at(-1),p)>.4)points.push({x:p.x,y:p.y});
    if(points.length<2)return null;
    const first=points[0],last=points.at(-1),endGap=length(first,last);
    let travel=0,minX=first.x,minY=first.y,maxX=first.x,maxY=first.y;
    for(let i=1;i<points.length;i++){
      const p=points[i];travel+=length(points[i-1],p);
      minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);
    }
    if(endGap>=55&&endGap/travel>=.93&&points.every(p=>distanceTo(first,last,p)<=Math.max(2.5,Math.min(8,endGap*.025)))) {
      return shape("divider",center(first,last),endGap,44,angle(delta(first,last)));
    }
    const size=Math.max(maxX-minX,maxY-minY);
    if(points.length<4||size<48||size>maxSide*1.35||travel<size*2.15||travel>size*7||endGap>Math.max(5,Math.min(24,.115*size)))return null;
    let closed=points;
    if(endGap>.4)closed=[...points,first];
    const loop=resample(closed), v=closedVertices(loop,Math.max(2.5,size*.035)), turns=hullTurns(v);
    if(v.length===3&&turns.every(t=>t!==0))return matchTriangle(v);
    if(v.length===4&&(turns.every(t=>t>0)||turns.every(t=>t<0)))return matchQuad(v);
    if(v.length===7) {const arrow=matchArrow(v);if(arrow)return arrow;}
    if(v.length<6)return null;
    return matchEllipse(loop);
  }

  globalThis.NoteeBoxInkRecognition=Object.freeze({recognize});
})();
