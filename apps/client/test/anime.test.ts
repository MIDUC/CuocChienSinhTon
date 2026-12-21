import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { BODY_PLANS, COLOR_PALETTE, composeVisual, effectiveGenes, gene, type VisualDef } from "@gameque/shared";
import { config } from "../../server/src/config.js";
import data from "../../../config/visuals.json";
import samples from "../../../design/hinh-anh/mau.json";
import { SPECIMENS } from "../src/specimens.js";
import { stickmanSvg } from "../src/render/svg.js";
import { faceGroup } from "../src/render/illustratedFace.js";
import { buildRig } from "../src/render/rig.js";
import { stance, insectLeg } from "../src/render/stance.js";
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
  it("26 mẫu và tổ hợp tất cả gene trong mau.json đạt ngân sách với ba biểu cảm",()=>{
    expect(SPECIMENS).toHaveLength(26);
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

describe("Anime ngầu",()=>{
  const draw=(codes:string[],species=1,seed=1)=>render(codes,[],visuals,"minhhoa",species,seed)("high","happy");
  it("26 mẫu × ba biểu cảm đạt giới hạn và giữ nguyên từng nét khi dựng lại",()=>{
    for(const level of ["low","mid","high"] as const){
      let max=0,count=0;
      SPECIMENS.forEach(({codes,equip},i)=>{
        const paint=render(codes,equip,visuals,"minhhoa",i+1,i+17);
        for(const mood of ["happy","fight","sad"] as const){
          const svg=paint(level,mood);
          expect(svg).toBe(paint(level,mood));
          max=Math.max(max,check(svg,level,true));
          if(level==="low")expect(svg.match(/<[a-z]/g)!.length).toBeLessThanOrEqual(40);
          count=Math.max(count,svg.match(/<[a-z]/g)!.length);
        }
      });
      console.log("Anime ngầu",level,max,"byte",count,"phần tử");
    }
  });
  it("sói ghép cánh, nọc và vuốt độc lập theo gene ở mọi cỡ",()=>{
    const codes=SPECIMENS.find(s=>s.name==="Lang vĩ độc")!.codes;
    for(const size of ["low","mid","high"] as const){
      const paint=(list:string[])=>render(list,[],visuals,"minhhoa")(size,"happy");
      const full=paint(codes);
      expect(full).toContain("#925329");
      expect(full).toContain("#d9f0f384");
      expect(full).not.toContain("#30244330");
      for(const code of ["CB016","CB045","CB037","CB007","PT007","HT057"]){
        const other=paint(codes.filter(c=>c!==code));
        expect(other,code).not.toBe(full);
        if(code==="CB016"||code==="CB045")expect(other).not.toContain("#925329");
        if(code==="CB007")expect(other).not.toContain("#d9f0f384");
      }
    }
  });
  it("đầu hổ và thân rồng thay độc lập trên tám xúc tu",()=>{
    const codes=["HT054","HT057","NH016","PT006","NH003"];
    const full=draw(codes);
    expect(full).toContain("#ed882c");
    expect(full).toContain("#f7d596");
    const noScales=draw(codes.filter(c=>c!=="PT006"));
    expect(noScales).toContain("#ed882c");
    expect(noScales).toContain('data-tentacles="8"');
    expect(noScales).not.toContain("#f7d596");
    expect(draw(codes.filter(c=>c!=="NH016"))).not.toContain("#ed882c");
  });
  it("chiến binh có mắt góc cạnh, giữ biến thể cá thể trong tám nhóm",()=>{
    expect(draw(["HT039"])).toContain("M-11 -3L0 0");
    expect(draw(["HT039"],1,1)).not.toBe(draw(["HT039"],2,1));
    expect(draw(["HT039"],1,1)).not.toBe(draw(["HT039"],1,2));
    expect(new Set(Array.from({length:512},(_,i)=>faceGroup(i))).size).toBe(8);
  });
  it("túi thân bạch tuộc và tám xúc tu đều uốn cong",()=>{
    const octopus=draw(["HT054"]);
    const arms=octopus.split('data-tentacles="8"')[1]!.split("data-soft")[0]!;
    expect(arms.match(/d="M[^"]+C[^"]+"/g)).toHaveLength(8);
    expect(octopus).toContain('data-soft="octopus"');
  });
  it("thân mềm không có góc nhọn hay mày chiến binh",()=>{
    for(const code of ["HT053","PT026","HT054"]){
      const svg=draw([code]);
      const edge=svg.match(/data-soft="[^"]+"><path [^>]* d="([^"]+)"/)![1]!;
      expect(edge).toContain("C");
      expect(edge).not.toMatch(/[LHV]/);
      expect(svg).not.toContain("M-11 -3L0 0");
      if(code!=="HT054")expect(svg).toContain("data-bubbles");
      expect(svg).toContain("#eaffff");
    }
  });
});

describe("Điểm tựa khi đổi tư thế",()=>{
  function pose(codes:string[],mood:"happy"|"fight"|"sad",length=100){
    const v=composeVisual(codes.map(code=>({code,rarity:gene(config,code).rarity})),visuals,[4,length,100,0],[]);
    const rig=buildRig(v,"#457755",mood==="fight"?"fight":"rest");
    stance(v,rig,mood);
    return rig;
  }
  it("thú, người và nhân mã có các bàn chân tách nhau trên hai hàng",()=>{
    for(const mood of ["happy","fight","sad"] as const)for(const length of [85,100,115]){
      for(const code of ["HT038","HT039","HT052"]){
        const {j}=pose([code],mood,length);
        expect(j.footL[1]).toBe(0);
        expect(j.footR[1]).toBe(-2);
        expect(Math.abs(j.footL[0]-j.footR[0])).toBeGreaterThan(8);
        if(code==="HT038"){
          expect(j.handL[1]).toBe(0);
          expect(j.handR[1]).toBe(-2);
          expect(j.wingBase[1]).toBeLessThan(j.chest[1]);
        }
      }
    }
  });
  it("lúc nghỉ thả tay, lúc đánh vươn tới và mở rộng chân",()=>{
    const a=pose(["HT039"],"happy").j,b=pose(["HT039"],"fight").j;
    expect(a.handL[1]).toBeGreaterThan(a.elbowL[1]);
    expect(b.handR[0]).toBeGreaterThan(a.handR[0]);
    expect(b.footR[0]-b.footL[0]).toBeGreaterThan(a.footR[0]-a.footL[0]);
    expect(pose(["HT038","HT057","NH017"],"happy").j.head[1])
      .toBeGreaterThan(pose(["HT038","HT057","CB021"],"happy").j.head[1]);
  });
  it("nhện và kiến giữ gốc chân, tách hai hàng khi lao tới",()=>{
    for(const code of ["HT051","HT055"])for(const leg of pose([code],"fight").legs){
      const near=insectLeg(leg,false,true),far=insectLeg(leg,true,true);
      expect(near[0]).toEqual(leg[0]);
      expect(far[0]).toEqual(leg[0]);
      expect(near.at(-1)![1]).toBe(0);
      expect(far.at(-1)![1]).toBe(-2);
    }
  });
});
