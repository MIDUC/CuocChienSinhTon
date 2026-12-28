import { expect, test } from "vitest";
import { newClan, stepYear } from "../src/clan/clan.js";
import { perform, clanView } from "../src/clan/play.js";
import { encode, decode } from "../src/clan/codec.js";
import { startReport } from "../src/clan/report.js";
import { ground, spin, WHEELS } from "../src/clan/adventure.js";
import { parseAction } from "../src/clan/service.js";
function village() {
  const t=newClan(7), s={name:"Thử",clan:t,report:startReport(t),lastYearAt:0,version:1};
  const use=(a:unknown)=>perform(s,parseAction(a));
  const plot=(cell:number,mode:number)=>use({type:"plot",cell,mode});
  const find=(kind:number)=>t.cells.findIndex((x,i)=>!x && ground(t,i)===kind);
  return {t,s,use,plot,find};
}
test("Cầu chỉ ở trên nước, san đất không ảnh hưởng làng cùng hạt giống",()=>{
  const {t,s,plot,find}=village(), river=find(1), hill=find(2);
  expect(()=>plot(hill,1)).toThrow();
  plot(river,1); plot(river,2);
  expect(()=>plot(river,6)).toThrow();
  plot(river,0);
  expect(()=>plot(hill,6)).toThrow();
  spin(t,2,1); plot(river,6); plot(hill,6);
  expect(t.extra.items[3]).toBe(0);
  expect(clanView(s,0).land.parcels[0]!.terrain[river]).toBe(0);
  expect(ground(newClan(7),river)).toBe(1);
  expect(ground(decode(encode(t,s.report)).clan,hill)).toBe(0);
});
test("Thu hoạch ba loại vườn, chế thuốc, thu hồi không nhân đôi",()=>{
  const {t,s,plot,find,use}=village();
  t.extra.items[5]=t.extra.items[6]=1;
  const sites=[3,4,5].map(mode=>{const at=findEmpty();plot(at,mode);return at;});
  function findEmpty(){return t.cells.findIndex((x,i)=>!x && !ground(t,i) && !t.extra.plots.has(i));}
  expect(()=>plot(find(1),3)).toThrow();
  expect(decode(encode(t,s.report)).clan.extra.plots).toEqual(t.extra.plots);
  stepYear(t);
  expect(t.extra.items.slice(7)).toEqual([1,1,1]);
  const before=t.goods[14]!;
  use({type:"processHerb",herb:0});expect(t.goods[14]).toBe(before+400);
  expect(()=>use({type:"processHerb",herb:0})).toThrow();
  sites.forEach(at=>plot(at,0));
  expect(t.extra.items.slice(4,7)).toEqual([1,1,1]);
  expect(()=>plot(sites[0]!,0)).toThrow();
});
test("Vòng quay dùng đúng chìa, không phát chìa Tử Kim ngoài sự kiện",()=>{
  const {t,use}=village();
  for(const wheel of WHEELS) expect(wheel.some(([i])=>i===2)).toBe(false);
  expect(use({type:"pull",times:1}).prizes).toEqual([expect.any(Array)]);
  for (const tier of [1,2,3]) {
    t.extra.items[tier-1]=0;
    expect(()=>use({type:"chest",tier})).toThrow();
    if(tier<3) spin(t,tier-1,0);
    else {expect(()=>use({type:"festival"})).toThrow();t.stage=1;use({type:"festival"});expect(()=>use({type:"festival"})).toThrow();}
    expect(use({type:"chest",tier}).sectors).toHaveLength(1);
    expect(t.extra.items[tier-1]).toBe(0);
  }
  expect(()=>use({type:"chest",tier:0})).toThrow();
});
