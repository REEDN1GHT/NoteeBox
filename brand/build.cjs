// Run with Node and sharp installed. All assets use original geometric paths.
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const write = (target, value) => fs.writeFileSync(path.join(__dirname, target), value);
const concepts = [
  {
    key:"fold", name:"Сгиб", colors:"Кобальт и барвинок",
    description:"Буква N из сложенного листа. В маленькой иконке силуэт читается по диагонали, а на крупном знаке видны два отворота.",
    light:["#244EEB","#89A4FF","#111E45","#F1F4FF"], dark:["#91A9FF","#5272F2","#F0F4FF","#101831"],
    shape:(a,b) => `<path fill="${b}" d="M2 47 20 32v27zM43 4l19 12-19 12z"/>
      <path fill="${a}" d="M43 28 62 16v32L47 57 20 33 2 47V10L17 4z"/>
      <path fill="${b}" opacity=".36" d="M43 28 62 16v29z"/>`
  }
];
const sizes = [16,20,24,32,40,48,64,96,128,256];
function wordmark(symbol, ink) {
  // Letter shapes are paths so the lockup doesn't depend on installed fonts.
  const letters = {
    N: "M0 51V13h8l17 23V13h8v38h-8L8 28v23z",
    o: "M15 21a15.5 15.5 0 1 1 0 31 15.5 15.5 0 1 1 0-31Zm0 7.3a7.5 8.2 0 1 0 0 16.4 7.5 8.2 0 1 0 0-16.4Z",
    t: "M0 22h4V15l8-2v9h7v7h-7v11q0 4 4 4h3v7q-2 .6-5 .6Q4 51.6 4 41V29H0Z",
    e: "M29 39H8q1 6 8 6 4.5 0 7-3l5 4.5Q24 52 15.5 52 0 52 0 36.5 0 21 15 21 30 21 29 39ZM8 33.6H21q-1-6-6.3-6t-6.7 6Z",
    B: "M0 13h17q12 0 12 10 0 5-5 8 7 2 7 9 0 11-13 11H0ZM8 20v8h8q5 0 5-4t-5-4ZM8 35v9h9q5.5 0 5.5-4.5T17 35Z",
    x: "M0 22h9.5l6 8.8 6-8.8H31L20.4 36.3 31.5 51H22l-6.5-9.2L9 51H-.5l11-14.7Z"
  };
  const positions = [77,114,146,168,200,233,267,298];
  const paths = [..."NoteeBox"].map((letter,i)=>`<path transform="translate(${positions[i]} 0)" d="${letters[letter]}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1328" height="256" viewBox="0 0 332 64" role="img" aria-label="NoteeBox">${symbol}<g fill="${ink}" fill-rule="evenodd">${paths}</g></svg>`;
}
function ico(pngs) {
  const header = Buffer.alloc(6 + sizes.length * 16);
  header.writeUInt16LE(1,2);
  header.writeUInt16LE(sizes.length,4);
  let offset = header.length;
  for (const [i,png] of pngs.entries()) {
    const start = 6+16*i;
    header[start] = header[start+1] = sizes[i] % 256;
    header.writeUInt16LE(1,start+4);
    header.writeUInt16LE(32,start+6);
    header.writeUInt32LE(png.length,start+8);
    header.writeUInt32LE(offset,start+12);
    offset += png.length;
  }
  return Buffer.concat([header,...pngs]);
}
function luminance(hex) {
  return hex.match(/[a-f0-9]{2}/ig).map(component=>parseInt(component,16)/255)
    .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
    .reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0);
}
function contrast(a,b) {
  const values = [luminance(a),luminance(b)].sort((x,y)=>x-y);
  return (values[1]+.05)/(values[0]+.05);
}
(async()=>{
  const tokens = {};
  for (const concept of concepts) {
    const dir = path.join(__dirname,concept.key);
    fs.mkdirSync(dir,{recursive:true});
    tokens[concept.key]={};
    for (const mode of ["light","dark"]) {
      const [primary,accent,ink,surface] = concept[mode];
      const buttonText = mode === "dark" ? surface : "#FFFFFF";
      const ratios = [contrast(ink,surface), contrast(buttonText,primary),contrast(primary,surface)];
      if (Math.min(...ratios)<4.5) throw Error(concept.key+" "+mode+" contrast "+ratios);
      console.log(concept.key, mode, ratios.map(x=>x.toFixed(2)).join(" / "));
      tokens[concept.key][mode]={ primary,accent,ink,surface,buttonText };
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 64 64" role="img" aria-label="NoteeBox">${concept.shape(primary,accent)}</svg>`;
      const base = concept.key+"/NoteeBox-"+concept.key+"-"+mode;
      write(base+".svg",svg);
      const png = n=>sharp(Buffer.from(svg)).resize(n,n).png().toBuffer();
      write(base+".png",await png(512));
      const win = ico(await Promise.all(sizes.map(png)));
      write(base+".ico",win);
      const signature = wordmark(concept.shape(primary,accent),ink);
      write("NoteeBox-"+mode+".svg",signature);
      write("NoteeBox-"+mode+".png",await sharp(Buffer.from(signature)).png().toBuffer());
      concept[mode+"Logo"]="data:image/svg+xml;base64,"+Buffer.from(signature).toString("base64");
      if (process.argv.includes("--sync")) {
        const app = path.resolve(__dirname, "../src/NoteeBox.Desktop");
        fs.copyFileSync(path.join(__dirname,base+".svg"),path.join(app,"DashboardWeb/mark-"+mode+".svg"));
        fs.copyFileSync(path.join(__dirname,base+".png"),path.join(app,"Assets/Brand/mark-"+mode+".png"));
        fs.copyFileSync(path.join(__dirname,base+".ico"),path.join(app,"Assets/Brand/"+(mode==="light"?"mark.ico":"mark-dark.ico")));
      }
      concept[mode+"Svg"]="data:image/svg+xml;base64,"+Buffer.from(svg).toString("base64");
      concept[mode+"Ico"]="data:image/x-icon;base64,"+win.toString("base64");
    }
  }
  write("palette.json",JSON.stringify(tokens.fold,null,2));
  const template = fs.readFileSync(path.join(__dirname,"preview.template.html"),"utf8");
  write("NoteeBox.html",template
    .replaceAll('<img class="mark"', `<img class="mark" src="${concepts[0].lightSvg}"`)
    .replace('src="NoteeBox-light.svg"', `src="${concepts[0].lightLogo}"`)
    .replace("/*BRAND*/",()=>JSON.stringify(concepts[0])));
})().catch(err=>{console.error(err); process.exitCode=1;});
