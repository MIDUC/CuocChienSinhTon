import { describe, expect, it } from "vitest";
import { newGame } from "../src/game/world.js";
import { applyCommand } from "../src/game/economy.js";
import { dailyQuests, questView, syncQuestDay, STORY } from "../src/game/quests.js";
import { stageInfo, unlockedLore } from "../src/game/chapters.js";
import { openDatabase } from "../src/db.js";
import { loadGame, saveGame } from "../src/game/repository.js";

const now=1800000000000;
describe("nhiệm vụ",()=>{
  it("cốt truyện: đặt tên xong mới nhận được thưởng, nhận một lần",()=>{
    const g=newGame("q","q","Q",11,now);syncQuestDay(g,now);
    expect(()=>applyCommand(g,{type:"quest",action:"story"},now)).toThrow();
    applyCommand(g,{type:"rename",id:g.world.individuals[0]!.id,name:"Mầm"},now);
    const before=g.world.faith;applyCommand(g,{type:"quest",action:"story"},now);
    expect(g.world.faith-before).toBe(2000);expect(g.quest!.story).toBe(1);
    expect(questView(g,now).story!.title).toBe(STORY[1]!.title);
  });
  it("nhiệm vụ ngày tính theo hiệu trong ngày và đổi lúc sang ngày mới",()=>{
    const g=newGame("q","q","Q",12,now);syncQuestDay(g,now);
    const list=dailyQuests(g);expect(list).toHaveLength(3);expect(new Set(list.map((q)=>q.measure)).size).toBe(3);
    expect(()=>applyCommand(g,{type:"quest",action:"daily",index:0},now)).toThrow("chưa hoàn thành");
    expect(()=>applyCommand(g,{type:"quest",action:"bonus"},now)).toThrow();
    const tomorrow=now+86400000;expect(syncQuestDay(g,tomorrow)).toBe(true);expect(syncQuestDay(g,tomorrow)).toBe(false);
  });
  it("cùng seed cùng ngày cùng bộ nhiệm vụ",()=>{
    const a=newGame("a","a","A",99,now),b=newGame("b","b","B",99,now);syncQuestDay(a,now);syncQuestDay(b,now);
    expect(dailyQuests(a).map((q)=>q.id)).toEqual(dailyQuests(b).map((q)=>q.id));
  });
  it("điểm danh: mỗi ngày một lần, liên tiếp thì tăng chuỗi, bỏ ngày thì về 1",()=>{
    const g=newGame("q","q","Q",13,now);
    applyCommand(g,{type:"quest",action:"checkin"},now);expect(g.quest!.streak).toBe(1);
    expect(()=>applyCommand(g,{type:"quest",action:"checkin"},now)).toThrow();
    applyCommand(g,{type:"quest",action:"checkin"},now+86400000);expect(g.quest!.streak).toBe(2);
    applyCommand(g,{type:"quest",action:"checkin"},now+3*86400000);expect(g.quest!.streak).toBe(1);
  });
  it("lưu và nạp lại tiến độ nhiệm vụ qua cơ sở dữ liệu",async()=>{
    const db=await openDatabase("",":memory:");
    try{
      const g=newGame("00000000-0000-4000-8000-000000000001","quest_db","Q",14,now);
      await db.query("INSERT INTO game_accounts(id,username,display_name,password_hash,created_at) VALUES($1,$2,$3,$4,$5)",[g.id,"quest_db","Q","x",now]);
      syncQuestDay(g,now);applyCommand(g,{type:"quest",action:"checkin"},now);applyCommand(g,{type:"rename",id:g.world.individuals[0]!.id,name:"A"},now);
      await db.transaction((tx)=>saveGame(tx,g));
      const back=await db.transaction((tx)=>loadGame(tx,g.id));
      expect(back.quest).toEqual(g.quest);expect(back.progress).toEqual(g.progress);
    }finally{await db.close();}
  }, 30_000); // Bao gồm thời gian khởi động PostgreSQL nhúng trên máy chạy kiểm thử.
});
describe("chương PvE",()=>{
  it("6 ải một chương, ải 6 là trùm, có Bia Đá Cổ",()=>{
    expect(stageInfo(1)).toMatchObject({chapter:1,inChapter:1,boss:false});
    expect(stageInfo(6)).toMatchObject({chapter:1,boss:true,enemy:"Vua Bầy Gặm"});
    expect(stageInfo(12).enemy).toBe("Mẹ Nhớt");
    expect(stageInfo(37).deep).toBe(true);
    expect(unlockedLore(3)).toHaveLength(3);expect(unlockedLore(100)).toHaveLength(36);
  });
});
