import { describe, expect, it } from "vitest";
import { GRID } from "@gameque/shared";
import { newGame } from "../src/game/world.js";
import { applyCommand, grant } from "../src/game/economy.js";
import { openDatabase } from "../src/db.js";
import { loadGame, saveGame } from "../src/game/repository.js";
import { buildingLevel, hasBuilding, levelScale, migrateLegacyBuilding } from "../src/sim/plots.js";
import { BUILDING_SIZE } from "../src/config.js";
import { worldTick } from "../src/game/world.js";
import { NEST_RUIN_TICKS, updateNests } from "../src/sim/nests.js";
import { config as cfg } from "../src/config.js";
import { TICKS_PER_YEAR } from "@gameque/shared";

const now=1800000000000;
const rich=(seed:number)=>{const g=newGame("p","p","P",seed,now);grant(g,"WOOD",500);grant(g,"STONE",500);g.world.playerLevel=5;for(const c of ["CT001","CT004","CT011","CT014"])grant(g,c,2);return g;};
const grass=(g:ReturnType<typeof newGame>)=>g.world.tiles.find((t)=>t.terrain==="DONG_CO")!;

describe("công trình trên lưới ô nhỏ",()=>{
  it("cỡ theo hạng: đặc biệt 4×4, huyền thoại 5×5",()=>{
    expect(BUILDING_SIZE.CT004).toBe(4);expect(BUILDING_SIZE.CT001).toBe(5);expect(BUILDING_SIZE.CT014).toBe(5);
  });
  it("một ô chứa nhiều công trình, không cho đè, có hiệu lực như trước",()=>{
    const g=rich(21),tile=grass(g);
    applyCommand(g,{type:"build",tileId:tile.id,code:"CT001",cx:0,cy:0},now);
    expect(()=>applyCommand(g,{type:"build",tileId:tile.id,code:"CT004",cx:3,cy:3},now)).toThrow("đè");
    expect(()=>applyCommand(g,{type:"build",tileId:tile.id,code:"CT004",cx:7,cy:0},now)).toThrow();
    applyCommand(g,{type:"build",tileId:tile.id,code:"CT004",cx:5,cy:0},now);
    applyCommand(g,{type:"build",tileId:tile.id,code:"CT011"},now); // không chọn chỗ: tự tìm chỗ trống
    expect(tile.plots!.length).toBe(3);
    expect(hasBuilding(tile,"CT001")&&hasBuilding(tile,"CT004")&&hasBuilding(tile,"CT011")).toBe(true);
    expect(()=>applyCommand(g,{type:"build",tileId:tile.id,code:"CT001",cx:5,cy:5},now)).toThrow("đã có");
  });
  it("ô hồ không xây lên vùng nước",()=>{
    const g=rich(22),lake=g.world.tiles.find((t)=>t.terrain==="HO");
    if(!lake)return;
    expect(()=>applyCommand(g,{type:"build",tileId:lake.id,code:"CT004",cx:3,cy:3},now)).toThrow("chặn");
  });
  it("phá hoàn lại vật liệu, dời công trình kiểm tra chỗ mới",()=>{
    const g=rich(23),tile=grass(g);
    applyCommand(g,{type:"build",tileId:tile.id,code:"CT001",cx:0,cy:0},now);
    applyCommand(g,{type:"build",tileId:tile.id,code:"CT004",cx:6,cy:6},now);
    const [a,b]=tile.plots!;
    expect(()=>applyCommand(g,{type:"moveBuilding",tileId:tile.id,plotId:a!.id,cx:4,cy:4},now)).toThrow();
    applyCommand(g,{type:"moveBuilding",tileId:tile.id,plotId:a!.id,cx:0,cy:5},now);expect(a!.cy).toBe(5);
    const wood=g.world.stash.get("WOOD")!;
    applyCommand(g,{type:"demolish",tileId:tile.id,plotId:b!.id},now);
    expect(tile.plots!.length).toBe(1);expect(g.world.stash.get("WOOD")).toBe(wood+10);expect(hasBuilding(tile,"CT004")).toBe(false);
  });
  it("dữ liệu cũ chỉ có building được chuyển sang lưới",()=>{
    const g=rich(24),tile=grass(g);tile.plots=[];tile.building="CT014";
    migrateLegacyBuilding(tile,5);
    expect(tile.building).toBeUndefined();expect(tile.plots).toHaveLength(1);expect(tile.plots![0]!.size).toBe(5);expect(hasBuilding(tile,"CT014")).toBe(true);
    expect(tile.plots![0]!.cx+5).toBeLessThanOrEqual(GRID);
  });
  it("lưu và nạp giữ nguyên công trình",async()=>{
    const db=await openDatabase("",":memory:");
    try{
      const g=rich(25);g.id="00000000-0000-4000-8000-000000000025";
      await db.query("INSERT INTO game_accounts(id,username,display_name,password_hash,created_at) VALUES($1,$2,$3,$4,$5)",[g.id,"plots_db","P","x",now]);
      const tile=grass(g);applyCommand(g,{type:"build",tileId:tile.id,code:"CT001",cx:2,cy:3},now);
      await db.transaction((tx)=>saveGame(tx,g));
      const back=await db.transaction((tx)=>loadGame(tx,g.id));
      expect(back.world.tiles.find((t)=>t.id===tile.id)!.plots).toEqual(tile.plots);
    }finally{await db.close();}
  }, 30_000); // Bao gồm thời gian khởi động PostgreSQL nhúng trên máy chạy kiểm thử.
});

describe("tổ của sinh vật",()=>{
  const run=(seed:number,ticks:number)=>{const g=newGame("n","n","N",seed,now);for(let k=0;k<ticks;k++)worldTick(g,now);return g;};
  const nests=(g:ReturnType<typeof newGame>)=>g.world.tiles.flatMap((t)=>(t.plots??[]).filter((p)=>p.kind===1).map((p)=>({...p,tile:t.id})));
  it("đàn ở đủ lâu thì dựng tổ cấp 1 đúng loại, cùng seed cùng kết quả",()=>{
    const a=run(31,TICKS_PER_YEAR*2),b=run(31,TICKS_PER_YEAR*2);
    expect(nests(a).length).toBeGreaterThan(0);
    expect(nests(a)).toEqual(nests(b));
    for(const n of nests(a)){expect(n.size).toBe(n.level>1?2:1);expect(n.level).toBeGreaterThanOrEqual(1);expect(n.code).toMatch(/^TO00[1-6]$/);}
    // Thạch Tộc ăn khoáng ở hang đá.
    const stone=[...a.world.species.values()].find((s)=>s.name==="Thạch Tộc");
    if(stone)for(const n of nests(a).filter((n)=>n.owner===stone.id))expect(n.code).toBe("TO002");
  });
  it("đàn rời đi thì tổ bỏ hoang, sau một năm thì sập",()=>{
    const g=run(32,TICKS_PER_YEAR*2),tile=g.world.tiles.find((t)=>t.plots?.some((p)=>p.kind===1))!,nest=tile.plots!.find((p)=>p.kind===1)!;
    g.world.individuals=g.world.individuals.filter((i)=>!(i.tileId===tile.id&&i.speciesId===nest.owner));
    nest.level=1;updateNests(cfg,g.world);expect(nest.mark).toBe(g.world.tick);
    g.world.tick+=NEST_RUIN_TICKS;updateNests(cfg,g.world);
    expect(tile.plots!.includes(nest)).toBe(false);
  });
});
describe("cấp công trình theo hạng",()=>{
  it("nâng cấp cần bản thiết kế + tín ngưỡng, dừng ở cấp tối đa theo hạng, tác dụng tăng theo cấp",()=>{
    const g=rich(26),tile=grass(g);g.world.faith=10_000_000;grant(g,"CT004",10);grant(g,"CT001",10);
    applyCommand(g,{type:"build",tileId:tile.id,code:"CT004",cx:0,cy:0},now);
    const p=tile.plots![0]!;
    for(let k=0;k<3;k++)applyCommand(g,{type:"upgradeBuilding",tileId:tile.id,plotId:p.id},now);
    expect(p.level).toBe(4);
    expect(()=>applyCommand(g,{type:"upgradeBuilding",tileId:tile.id,plotId:p.id},now)).toThrow("tối đa");
    expect(buildingLevel(tile,"CT004")).toBe(4);expect(levelScale(4)).toBe(190);expect(levelScale(1)).toBe(100);
    applyCommand(g,{type:"build",tileId:tile.id,code:"CT001",cx:5,cy:5},now);
    const legend=tile.plots!.find((x)=>x.code==="CT001")!;for(let k=0;k<4;k++)applyCommand(g,{type:"upgradeBuilding",tileId:tile.id,plotId:legend.id},now);
    expect(legend.level).toBe(5);
  });
});
