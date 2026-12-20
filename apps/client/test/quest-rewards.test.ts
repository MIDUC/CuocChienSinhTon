import { describe, expect, it } from "vitest";
import type { Snapshot } from "../src/api.js";
import { pendingRewards } from "../src/quests-panel.js";

function quests(){
  // Dữ liệu hiển thị tối thiểu của một ngày có cả phần thưởng đã nhận và đang chờ.
  return {
    daily:[{index:0,done:true,claimed:true},{index:1,done:true,claimed:false},{index:2,done:false,claimed:false}],
    checkin:{today:false},bonus:{done:false,claimed:false},forgeBonus:{done:true,claimed:true},
    story:{progress:4,target:5}
  } as Snapshot["quests"];
}

describe("Nhận thưởng từ bảng nhiệm vụ",()=>{
  it("chỉ gửi lệnh cho thưởng đủ điều kiện, giữ chỉ số nhiệm vụ của máy chủ",()=>{
    expect(pendingRewards(quests())).toEqual([
      {type:"quest",action:"checkin"},
      {type:"quest",action:"daily",index:1}
    ]);
  });
  it("đọc lại trạng thái để mở quà ngày và cốt truyện",()=>{
    const q=quests();
    q.checkin.today=true;
    q.daily[1]!.claimed=true;
    expect(pendingRewards(q)).toEqual([]);
    q.daily[2]!.done=q.daily[2]!.claimed=true;
    q.bonus.done=true;
    q.story!.progress=6;
    q.forgeBonus.claimed=false;
    expect(pendingRewards(q).map(c=>c.action)).toEqual(["bonus","forgeBonus","story"]);
  });
});
