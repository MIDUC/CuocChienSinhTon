import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { BODY_PLANS, COLOR_PALETTE, composeVisual, effectiveGenes, gene, type VisualDef } from "@gameque/shared";
import { config } from "../../server/src/config.js";
import data from "../../../config/visuals.json";
import samples from "../../../design/hinh-anh/mau.json";
import { SPECIMENS } from "../src/specimens.js";
import { stickmanSvg } from "../src/render/svg.js";
import { MAX_BROW_DEGREES, faceGroup } from "../src/render/illustratedFace.js";
import { unitMood } from "../src/render/appearance.js";

const visuals=new Map((data as VisualDef[]).map(v=>[v.code,v]));
const limits={low:6000,mid:12000,high:30000};
function render(codes:string[],equip:string[]=[],source=visuals,style:"anime"|"minhhoa"="anime",speciesId=1,seed=1){
  const active=effectiveGenes(config,["HT001","CB001","CB002","CB003",...codes].map(code=>({code,tier:1,hidden:false})));
  const v=composeVisual(active.map(g=>({code:g.code,rarity:gene(config,g.code).rarity})),source,[4,100,100,0],equip);
  const palette={line:COLOR_PALETTE[active.find(g=>COLOR_PALETTE[g.code])?.code??"NH001"]!};
  return (detail:keyof typeof limits,mood:"happy"|"fight"|"sad")=>stickmanSvg(v,{
    style,speciesId,seed,palette,detail,mood,action:mood==="fight"?"fight":"rest",portrait:detail==="high",
    size:detail==="high"?280:96,id:"specimen-23"
  });
}
function check(svg:string,level:keyof typeof limits,illustrated=false){
  expect(svg).not.toMatch(/filter|<image|<text|font-|NaN|undefined|Infinity/i);
  expect(svg.match(/<(?:linear|radial)Gradient/g)?.length??0).toBeLessThanOrEqual(level==="high"?2:0);
  if(level==="low")expect(svg.match(/<[a-z]/g)!.length).toBeLessThanOrEqual(illustrated?50:40);
  const bytes=Buffer.byteLength(svg);
  expect(bytes).toBeLessThanOrEqual(illustrated?{low:7000,mid:14000,high:32000}[level]:limits[level]);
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

describe("Minh họa",()=>{
  const draw=(codes:string[],species=1,seed=1)=>render(codes,[],visuals,"minhhoa",species,seed)("high","happy");
  it("24 mẫu × ba biểu cảm đạt giới hạn và giữ nguyên từng nét khi dựng lại",()=>{
    for(const level of ["low","mid","high"] as const){
      let max=0,count=0;
      SPECIMENS.forEach(({codes,equip},i)=>{
        const paint=render(codes,equip,visuals,"minhhoa",i+1,i+17);
        for(const mood of ["happy","fight","sad"] as const){
          const svg=paint(level,mood);
          expect(svg).toBe(paint(level,mood));
          max=Math.max(max,check(svg,level,true));
          count=Math.max(count,svg.match(/<[a-z]/g)!.length);
          const angle=svg.match(/data-brow="(-?\d+)"/);
          expect(Math.abs(Number(angle?.[1]))).toBeLessThanOrEqual(MAX_BROW_DEGREES);
        }
      });
      console.log("Minh họa",level,max,"byte",count,"phần tử");
    }
  });
  it("loài quyết định dáng mắt, cá thể đổi nét trong tám nhóm",()=>{
    const face=(s:number,n:number)=>draw(["HT039"],s,n).split("data-eye=")[1]!;
    expect(face(1,1)).not.toBe(face(2,1));
    expect(face(1,1)).not.toBe(face(1,2));
    expect(face(1,1).split('"')[1]).toBe(face(1,2).split('"')[1]);
    expect(new Set(Array.from({length:512},(_,i)=>faceGroup(i))).size).toBe(8);
  });
  it("lọn lông cong, chỉ nhím có răng nhọn",()=>{
    for(const code of ["PT007","PT043","TN041","HT047","NH037","PT029"]){
      const edge=draw(code==="PT029"?["HT038","CB043",code]:["HT038",code]).match(/data-coat="([^"]+)"><path [^>]* d="([^"]+)"/);
      expect(edge?.[1],code).toBe(code==="PT029"?"quills":code==="NH037"?"shaggy":"fur");
      expect(edge![2]!.includes("L")).toBe(code==="PT029");
    }
  });
  it("nhớt có bọt và ánh phản chiếu, viền theo màu thân",()=>{
    for(const code of ["HT053","PT026"]){
      const svg=draw([code]);
      expect(svg).toContain("data-bubbles");
      expect(svg).toContain("#fffbea");
      expect(svg.match(/data-coat="slime".*?stroke="([^"]+)"/)?.[1]).not.toBe(svg.match(/stroke="([^"]+)"/)?.[1]);
    }
  });
});
