/** Nguồn mẫu cho toàn bộ gene Hình ảnh còn lại; không sửa config/visuals.json bằng tay. */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { validateVisual, type VisualDef, type Part, type Joint, type Shape, type GeneDef, type FxOp } from "../packages/shared/src/index.js";
const root=join(import.meta.dirname,".."),dir=join(root,"design/hinh-anh/gene"),file="bieu-hien.json";
const genes:GeneDef[]=JSON.parse(readFileSync(join(root,"config/genes.json"),"utf8"));
const existing=new Set<string>();for(const f of readdirSync(dir).filter((f)=>f.endsWith(".json")&&f!==file))for(const v of JSON.parse(readFileSync(join(dir,f),"utf8")))existing.add(v.code);
const poly=(...p:number[]):Shape=>({t:"poly",p,closed:true});
const curve=(...p:[number,number,number,number,number,number]):Shape=>({t:"curve",p});
const part=(anchor:Joint,shapes:Shape[],more:Partial<Part>={}):Part=>({id:"bieu_hien",anchor,layer:"front",stroke:"line",fill:"none",width:45,shapes,...more});
const fx=(kind:FxOp["kind"],color:string,at:FxOp["at"]="all",size=15):Omit<VisualDef,"code">=>({fx:[{kind,color,at,size,density:3}]});
const crown=():Omit<VisualDef,"code">=>({parts:[part("head",[poly(-8,-8,-10,-19,-3,-14,1,-22,5,-14,12,-18,10,-7)],{fill:"#c4b071",layer:"head"})],face:{mood:"proud"}});
const authored:Record<string,Omit<VisualDef,"code">>={
 HT028:{style:{alpha:42}},HT043:{skeleton:[{op:"scale",target:"head",x:125,y:125},{op:"scale",target:"legs",y:78}]},
 DC023:{pose:{armsSpread:15,lean:8},anim:[{on:"walk",kind:"hop",amp:5,speed:75}]},
 TC020:{face:{mood:"angry"},style:{accent:"#b7604d"}},TC021:{face:{mood:"angry"},...fx("aura","#bb6a48")},
 TC032:{face:{mouth:"open"},...fx("smoke","#a99a69","mouth",10)},TC033:{face:{mouth:"open"},...fx("smoke","#a99a69","mouth",15)},
 PT022:{style:{line:"#7c956b",pattern:"spots",alpha:85}},PT023:{style:{line:"#829875",pattern:"spots",alpha:60}},PT024:{style:{line:"#819969",accent:"#bfaa65",pattern:"stripes"}},PT025:{style:{line:"#d09a3f",accent:"#694730",pattern:"stripes"}},
 VK013:fx("smoke","#3a3540","mouth",10),VK016:fx("smoke","#83915b","back",9),VK017:fx("smoke","#6b7851","back",14),VK021:fx("sparkle","#e5dba6","head",15),MD013:{face:{mood:"angry"},style:{accent:"#c18266"}},
 TN032:{style:{line:"#b5bba7",cover:{kind:"fur",length:2,density:2}}},TN035:{face:{eyes:"big",eyeColor:"#b7c187"}},TT035:{skeleton:[{op:"scale",target:"head",x:140,y:140}]},TT044:{parts:[part("head",[poly(-7,-7,-11,-16,-2,-13)],{fill:"#bdaa6b",layer:"head"})]},
 XH004:crown(),XH005:{...crown(),...fx("aura","#b8a668", "head",15)},XH023:{face:{mouth:"open"},...fx("sparkle","#b8b98c","head",11)},XH024:{pose:{armsSpread:32,lean:8}},
 PP012:{style:{alpha:40}},PP013:{style:{alpha:22}},PP026:fx("shadow","#6b5f7b"),PP027:fx("aura","#ded49e"),
 NH019:{style:{width:150}},NH020:{style:{width:65}},NH021:{style:{jitter:2},parts:[part("chest",[curve(-1,2,2,13,-1,23)],{alpha:40,width:30})]},NH022:{style:{dash:[3,2]}},
 NH023:{face:{headShape:"square"}},NH024:{face:{headShape:"triangle"}},NH025:{face:{headShape:"star"}},NH026:{face:{eyes:"squint",mood:"happy"}},NH027:{face:{eyes:"cross"}},NH028:{face:{eyes:"big"}},NH029:{face:{mouth:"zigzag"}},NH030:{face:{mouth:"none"}},
 NH031:{parts:[part("head",[curve(-4,-8,-7,-17,-10,-18),curve(0,-9,0,-20,3,-19),curve(4,-8,10,-17,12,-14)],{layer:"head"})]},
 NH032:{parts:[part("head",[curve(-5,-8,-14,4,-11,22),curve(-3,-10,-11,4,-6,24),curve(0,-9,-7,1,-3,20)],{layer:"back",width:70})]},
 NH033:{parts:[part("mouth",[curve(-1,0,-9,-4,-11,-1),curve(0,0,5,-4,8,-1)],{width:65})]},NH034:crown(),
 NH036:{parts:[part("tailBase",[curve(0,0,-18,13,-27,2),curve(-27,2,-29,-12,-18,-11),curve(-18,-11,-12,-3,-20,-2)],{layer:"back",width:110})]},
 NH038:fx("sparkle","#c8d8ae","back",16),NH039:fx("aura","#b9d0b5"),NH041:{style:{alpha:48},...fx("ghost","#acb7b9")},NH042:{style:{pattern:"tattoo"}},
 NH043:{parts:[part("chest",[poly(-2,2,3,10,-1,8),poly(-1,15,2,22,0,20)],{fill:"#916c5a",stroke:"#916c5a",alpha:65})]},
 NH044:{parts:[part("head",[{t:"ellipse",c:[-6,-17],rx:3,ry:12},{t:"ellipse",c:[3,-18],rx:3,ry:13}],{fill:"line",layer:"back"})]},
 NH045:{parts:[part("head",[poly(-8,-5,-10,-17,-1,-9),poly(2,-9,9,-17,10,-5)],{fill:"line",layer:"back"})]},NH046:{parts:[part("mouth",[{t:"circle",c:[1,-2],r:1.8}],{fill:"#5b4a3f"})]},
 NH047:{pose:{armsSpread:12,lean:6},skeleton:[{op:"scale",target:"arms",y:115}]},NH048:{pose:{stance:"proud",armsSpread:8}},NH050:{style:{line:"#ece8dc",eye:"#a85956"},face:{eyeColor:"#a85956"}},
 BD026:{face:{mood:"angry",eyes:"slit"},...fx("aura","#ba7e55")},BD041:{style:{pattern:"spots",alpha:80}},
 GL001:{face:{eyes:"none"}},GL008:{pose:{lean:12},anim:[{on:"idle",kind:"tremble",amp:2,speed:120}]},GL012:{style:{line:"#e0ddd0"},face:{eyeColor:"#ad7773"}},GL019:{skeleton:[{op:"scale",target:"arms",x:70},{op:"scale",target:"body",x:75}]},GL020:{skeleton:[{op:"scale",target:"arms",x:50},{op:"scale",target:"legs",x:60},{op:"scale",target:"body",x:60}]},
 GL029:{style:{cover:{kind:"hide",length:1,density:1}}},GL031:{face:{eyes:"squint",eyeColor:"#c7c8bc"}},GL041:{style:{cover:{kind:"scales",length:1,density:2,color:"#d4c5b1"}}},GL046:{pose:{armsSpread:20,lean:12},anim:[{on:"idle",kind:"bob",amp:2,speed:120}]},
 HY008:crown(),HY009:{face:{eyes:"glow",eyeColor:"#c2ad6e"},...fx("shadow","#51465c")},HY017:{style:{pattern:"glyphs",patternColor:"#86565a"},...fx("ghost","#98636a")},HY019:{style:{line:"#dcd6a3"},...fx("aura","#ded4a0")},HY020:{style:{alpha:20},...fx("ghost","#b4babb")},HY024:{style:{width:110},face:{mood:"calm"}},HY029:{...crown(),face:{mood:"angry"}},HY032:{style:{accent:"#a86565"},...fx("aura","#9b5965","head",14)},HY033:{style:{line:"#504a5e"},...fx("shadow","#7b7190")},HY035:fx("fire","#c5844c"),HY038:{...fx("aura","#c9b878","head",14),face:{mood:"proud"}},HY045:fx("lightning","#9caeaa"),
 HT047:{style:{cover:{kind:"fur",length:1,density:3}}},DC044:{pose:{stance:"oneLeg"}},VK050:{face:{mouth:"open"},...fx("smoke","#a8b29a","mouth",12)},XH042:{pose:{headTilt:-8}},XH048:{pose:{headTilt:12,armsSpread:10}},BD043:{style:{accent:"#b8a686",pattern:"veins"}},BD047:{style:{line:"#a9a77e",cover:{kind:"leaves",length:2,density:2}}},
};
const output:VisualDef[]=[];
for(const g of genes.filter((g)=>g.kind==="Hình ảnh"&&!existing.has(g.code))){
  if(!authored[g.code])throw new Error(`Thiếu mẫu ${g.code}: ${g.name}`);
  const v:VisualDef={code:g.code,...authored[g.code],note:`${g.name}: biểu hiện mặc định trong texture; hoạt ảnh chỉ ở mức chi tiết gần.`};
  const errors=validateVisual(v,new Set(genes.map((g)=>g.code)));if(errors.length)throw new Error(errors.join("\n"));output.push(v);
}
writeFileSync(join(dir,file),JSON.stringify(output,null,1)+"\n");console.log(`Đã sinh ${output.length} mẫu biểu hiện.`);
