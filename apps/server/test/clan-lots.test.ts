import { test,expect } from "vitest";
import { newClan, addCard } from "../src/clan/clan.js";
import { growLand, ground } from "../src/clan/adventure.js";
import { costOf, lotXY, openEdges, cellId } from "../src/clan/land.js";
import { B,BUILDINGS } from "../src/clan/catalog.js";
import { perform,clanView } from "../src/clan/play.js";
import { parseAction } from "../src/clan/service.js";
import { startReport } from "../src/clan/report.js";
import { encode,decode } from "../src/clan/codec.js";
function village(){
  const t=newClan(75), s={clan:t,report:startReport(t),name:"Trúc",version:1,lastYearAt:0};
  return {t,s,use:(a:unknown)=>perform(s,parseAction(a))};
}
test("Thẻ mở 25 ô liền cạnh, giữ chỉ mục khi lưu và lên cấp",()=>{
  const {t,s,use}=village();
  const expand=(x:number,y:number)=>use({type:"expand",x,y});
  expect(()=>expand(-1,0)).toThrow();
  t.extra.items[3]=3;
  for(const [x,y] of [[0,0],[-1,-1],[6,3]] as const)expect(()=>expand(x,y)).toThrow();
  expect(t.extra.items[3]).toBe(3);
  expand(-1,0); expect(()=>expand(-1,0)).toThrow(); expand(-2,0);
  expect(t.cells.length).toBe(150);
  expect(t.extra.items[3]).toBe(1);
  expect(lotXY(100,150,t.extra.lots)).toEqual([-5,0]);
  expect(openEdges(1,t.extra.lots)).toContainEqual([-3,0]);
  for(let i=100;i<150;i++)expect(ground(t,i)).toBe(0);
  addCard(t,B.house);t.goods[1]=t.goods[2]=0;
  use({type:"place",id:B.house,grade:0,cells:[149]});
  growLand(t,1);
  expect(t.cells.length).toBe(250);
  expect(cellId(t.cells[149]!)).toBe(B.house);
  expect(clanView(s,0).land.lots.length).toBe(6);
  expect(decode(encode(t,s.report)).clan).toEqual(t);
});
test("Đặt thẻ nào cũng chỉ trừ thẻ, dỡ không sinh gỗ đá; nâng cấp mới tính phí",()=>{
  const {t,use}=village();
  const at=t.cells.findIndex((x,k)=>!x&&!ground(t,k));
  addCard(t,B.house); const n=t.cards.get(B.house*8)!;
  t.goods[1]=t.goods[2]=0;
  use({type:"place",id:B.house,grade:0,cells:[at]});
  expect(t.cards.get(B.house*8)??0).toBe(n-1);
  use({type:"demolish",cells:[at]});
  expect(t.goods.slice(1,3)).toEqual([0,0]);
  expect(costOf(BUILDINGS.get(B.field)!,1).wood).toBe(0); expect(costOf(BUILDINGS.get(B.field)!,2).wood).toBeGreaterThan(0);
});
