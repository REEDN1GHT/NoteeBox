import assert from "node:assert/strict";
await import("../src/NoteeBox.Desktop/DashboardWeb/board-ink-recognition.js");
const {recognize}=globalThis.NoteeBoxInkRecognition;
const P=(x,y)=>({x,y});
function polygon(vertices, noise=0, angle=0, offset=P(100,200)) {
  const phi=angle*Math.PI/180, n=vertices.length, p=[];
  for(let i=0;i<n;i++)for(let j=0;j<20;j++){
    const a=vertices[i],b=vertices[(i+1)%n],t=j/20;
    const x=a[0]+(b[0]-a[0])*t+Math.sin(j*.65)*noise,y=a[1]+(b[1]-a[1])*t+Math.cos(j*.8)*noise;
    p.push(P(x*Math.cos(phi)-y*Math.sin(phi)+offset.x,x*Math.sin(phi)+y*Math.cos(phi)+offset.y));
  }
  return [...p,p[0]];
}
function ellipse(rx,ry,angle=0,fraction=1,noise=0,reverse=false){
  const phi=angle*Math.PI/180;
  return Array.from({length:161},(_,i)=>{
    const t=(reverse?160-i:i)/160*2*Math.PI*fraction,
      x=(rx+Math.sin(i*.5)*noise)*Math.cos(t),y=(ry+Math.cos(i*.625)*noise)*Math.sin(t);
    return P(170+x*Math.cos(phi)-y*Math.sin(phi),235+x*Math.sin(phi)+y*Math.cos(phi));
  });
}
function test(label,points,kind) {
  const before=JSON.stringify(points), actual=recognize(points);
  assert.equal(actual?.shape??null,kind,label+JSON.stringify(actual));
  assert.equal(JSON.stringify(points),before,label+" does not mutate input");
  assert.deepEqual(recognize(points),actual,label+" is deterministic");
  return actual;
}
const upright=test("slightly noisy rectangle",polygon([[0,0],[180,0],[180,112],[0,112]],1.8),"rectangle");
assert.ok(Math.abs(upright.width-180)<=10&&Math.abs(upright.height-112)<=10);
const turned=test("rotated rectangle",polygon([[0,0],[180,0],[180,112],[0,112]],1.4,28),"rectangle");
assert.ok(Math.abs((turned.rotation??0)-28)<=4);
const diamond=test("rhombus aligned on axes",polygon([[0,-70],[112,0],[0,70],[-112,0]],1.5),"diamond");
assert.ok(Math.abs(diamond.width-224)<=11&&Math.abs(diamond.height-140)<=11);
test("square turned 45 degrees is an upright diamond",polygon([[-60,-60],[60,-60],[60,60],[-60,60]],.9,45),"diamond");
test("triangle",polygon([[0,0],[165,0],[82,-103]],1.2),"triangle");
test("point-down triangle is not flipped",polygon([[0,0],[165,0],[82,103]],1.2,0),"triangle");
test("not a supported scalene triangle",polygon([[0,0],[250,0],[28,22]],.3),null);
const circle=test("rough circle",ellipse(80,82,0,1,1.8),"circle");
assert.ok(circle.width===circle.height&&Math.abs(circle.width-162)<10);
const oval=test("rotated ellipse",ellipse(122,63,34,1,2.1,true),"ellipse");
assert.ok(Math.abs((oval.rotation??0)-34)<=5);
test("ellipse with missing final arc",ellipse(122,63,15,.80,2),null);
test("partial arc",ellipse(80,80,0,.60,0),null);
test("zig-zag", [P(0,0),P(60,40),P(90,-40),P(150,45),P(190,0)],null);
const line=test("slightly uneven line",Array.from({length:44},(_,i)=>P(12+i*4,24+i*2+Math.sin(i/2)*1.25)),"divider");
assert.ok(Math.abs((line.rotation??0)-27)<=2&&line.width>=180&&line.height===44);
test("backtracked straight stroke not automatically a line",[P(0,0),P(90,0),P(50,0),P(170,0)],null);
test("short line kept as ink",[P(0,0),P(30,0)],null);
test("scribbled cross",polygon([[0,0],[125,130],[0,130],[125,0]],1.5),null);
test("oversized", [P(-100000,0),P(100000,0)],null);
test("outside allowable coordinates",[P(0,0),P(100001,0)],null);
test("nonfinite",[P(0,0),P(Infinity,0)],null);
test("null",null,null);
const arrow=polygon([[0,30],[142,30],[142,0],[225,50],[142,100],[142,70],[0,70]],1.1,18);
test("closed filled arrow silhouette",arrow,"arrow");
test("reversed contour",arrow.slice().reverse(),"arrow");
const open=[P(0,0),P(170,0),P(140,-23),P(170,0),P(140,23)];
test("open arrow gesture deliberately falls back to native ink",open,null);
console.log("OK deterministic world-space recognition: 7 shape types, rotation, noisy and reversed contours, rejection and fallback");
