import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { BODY_PLANS, COLOR_PALETTE, composeVisual, effectiveGenes, gene, type VisualDef } from "@gameque/shared";
import { config } from "../../server/src/config.js";
import data from "../../../config/visuals.json";
import samples from "../../../design/hinh-anh/mau.json";
import { SPECIMENS } from "../src/specimens.js";
import { stickmanSvg } from "../src/render/svg.js";
import { unitMood } from "../src/render/appearance.js";

const visuals=new Map((data as VisualDef[]).map(v=>[v.code,v]));
const limits={low:6000,mid:12000,high:30000};
function render(codes:string[],equip:string[]=[],source=visuals){
  const active=effectiveGenes(config,["HT001","CB001","CB002","CB003",...codes].map(code=>({code,tier:1,hidden:false})));
  const v=composeVisual(active.map(g=>({code:g.code,rarity:gene(config,g.code).rarity})),source,[4,100,100,0],equip);
  const palette={line:COLOR_PALETTE[active.find(g=>COLOR_PALETTE[g.code])?.code??"NH001"]!};
  return (detail:keyof typeof limits,mood:"happy"|"fight"|"sad")=>stickmanSvg(v,{
    style:"anime",palette,detail,mood,action:mood==="fight"?"fight":"rest",portrait:detail==="high",
    size:detail==="high"?280:96,id:"specimen-23"
  });
}
function check(svg:string,level:keyof typeof limits){
  expect(svg).not.toMatch(/filter|<image|<text|font-|NaN|undefined|Infinity/i);
  expect(svg.match(/<(?:linear|radial)Gradient/g)?.length??0).toBeLessThanOrEqual(level==="high"?2:0);
  if(level==="low")expect(svg.match(/<[a-z]/g)!.length).toBeLessThanOrEqual(40);
  const bytes=Buffer.byteLength(svg);
  expect(bytes).toBeLessThanOrEqual(limits[level]);
  return bytes;
}
describe("hình anime",()=>{
  it("24 mẫu và tổ hợp tất cả gene trong mau.json đạt ngân sách với ba biểu cảm",()=>{
    expect(SPECIMENS).toHaveLength(24);
    const defs=samples as VisualDef[];
    const set=[...SPECIMENS.map(s=>render(s.codes,s.equip)),render(defs.map(d=>d.code),[],new Map([...visuals,...defs.map(d=>[d.code,d] as const)]))];
    const hash=(svg:string)=>createHash("sha256").update(svg).digest("hex");
    for(const level of ["low","mid","high"] as const){
      const sizes=set.map(draw=>Math.max(...(["happy","sad","fight"] as const).map(mood=>{
        const svg=draw(level,mood);
        expect(hash(draw(level,mood))).toBe(hash(svg));
        return check(svg,level);
      })));
      console.log(level,"tối đa Sổ loài",Math.max(...sizes.slice(0,-1)),"mẫu ghép",sizes.at(-1));
    }
  });
  it("dựng tất cả hình gene và trang bị riêng trên dáng tương thích",()=>{
    for(const code of visuals.keys()){
      const equip=code.startsWith("TB");
      const plan=code==="HT056"?"HT055":code==="HT058"?"HT051":code==="HT057"||code==="HT060"?"HT038":"HT039";
      const genes=BODY_PLANS[code]?[code]:equip?[plan]:[plan,code];
      check(render(genes,equip?[code]:[])("high","happy"),"high");
    }
  });
  it("áo giáp, mũ và vũ khí làm thay đổi hình ở cả ba mức",()=>{
    for(const level of ["low","mid","high"] as const){
      const plain=render(["HT039"])(level,"happy");
      for(const code of ["TB020","TB021","TB022","TB023","TB024","TB025","TB040","TB003"]){
        const svg=render(["HT039"],[code])(level,"happy");
        expect(svg,code).not.toBe(plain);
        check(svg,level);
      }
    }
  });
  it("đói hoặc thương tích thì buồn, hồi phục thì vui",()=>{
    expect(unitMood({hp:90,maxHp:100,hunger:0})).toBe("happy");
    expect(unitMood({hp:40,maxHp:100,hunger:0})).toBe("sad");
    expect(unitMood({hp:100,maxHp:100,hunger:1})).toBe("sad");
    expect(unitMood({hp:100,maxHp:100,hunger:0})).toBe("happy");
    const draw=render(["HT039"]);
    expect(new Set([draw("mid","fight"),draw("mid","sad"),draw("mid","happy")]).size).toBe(3);
  });
});
