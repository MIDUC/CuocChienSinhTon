import {test,expect} from "vitest";
import { MONSTERS, roleText } from "../src/clan/monsters.js";
import { newClan } from "../src/clan/clan.js";
import { decode, encode } from "../src/clan/codec.js";
import { STAGES, foesOf } from "../src/clan/stages.js";
import { parseAction } from "../src/clan/service.js";
import { perform } from "../src/clan/play.js";
import { startReport } from "../src/clan/report.js";

function village(){
  const t=newClan(57),s={clan:t,report:startReport(t),name:"Thử",lastYearAt:0,version:1};
  return {t,s,use:(pool:number,times=1)=>perform(s,parseAction({type:"summon",pool,times})).prizes!.flat()};
}
test("Đủ 100 loài có vai trò và xuất hiện trong 50 ải đầu",()=>{
  const all=new Set<string>();
  for(let i=0;i<Math.min(50,STAGES);i++){
    const team=foesOf(i);
    for(const f of team) if(f.beast) all.add(f.name);
    for(const id of [i*2,i*2+1]){
      expect(team.some(f=>f.name===MONSTERS[id] && f.beast && f.hp>0 && f.atk>0)).toBe(true);
      expect(roleText(id)).toBeTruthy();
    }
  }
  expect(new Set(MONSTERS).size).toBe(100);
  expect(MONSTERS.every(n=>all.has(n))).toBe(true);
});
test("Mỗi đài miễn phí đúng một lần, không đủ vàng không mất tài nguyên",()=>{
  const {t,s,use}=village(), n=t.people.length;
  use(0);use(1);
  expect(t.people.length).toBe(n+1);
  expect(t.gear.reduce((a,b)=>a+b,0)).toBe(4);
  const snapshot=encode(t,s.report);
  for(const args of [[0,1],[1,1],[2,1],[1,3]] as const) expect(()=>use(args[0],args[1])).toThrow();
  expect(encode(t,s.report)).toEqual(snapshot);
  expect(decode(snapshot).clan.extra).toEqual(t.extra);
});
test("Gọi năm người tính 4 lượt lần đầu, giữ mốc riêng khi đổi đài",()=>{
  const {t,use}=village();
  t.gold=10000;
  t.extra.dry=[9,4];
  expect(use(0,5)[0]).toMatchObject({kind:"hero",grade:expect.any(Number)});
  expect(t.people.at(-5)!.hero).toBeGreaterThanOrEqual(3);
  expect(t.gold).toBe(9520);
  expect(t.extra.dry[1]).toBe(4);
  const prize=use(1,5)[0]!;
  expect(prize.kind==="gear" && prize.code%2===0).toBe(true);
  expect(t.gold).toBe(9360);
  expect(t.extra.draws).toEqual([5,5]);
});
test("Triệu hồi cùng hạt giống cho kết quả giống hệt",()=>{
  const a=village(), b=village();
  a.t.gold=b.t.gold=20000;
  for(let k=0;k<15;k++)expect(a.use(k%2,5)).toEqual(b.use(k%2,5));
  expect(encode(a.t,a.s.report)).toEqual(encode(b.t,b.s.report));
});
