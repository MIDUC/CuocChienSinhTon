import { describe,expect,it } from "vitest";
import { STAT_INDEX as S, type GeneRef } from "@gameque/shared";
import { config } from "../src/config.js";
import { newGame,worldTick } from "../src/game/world.js";
import { prepareSocial,finishSocial,socialEvent,SOCIAL_RULES } from "../src/sim/social.js";
import { emptySocial } from "../src/sim/socialTypes.js";
import { FLAG, type Individual } from "../src/sim/types.js";
import { activeCodes } from "../src/sim/effectiveCache.js";
const fresh=()=>newGame("test","test","Xã hội",72,0);
const force=(i:Individual,codes:string[])=>{i.genes=i.genes.filter((g)=>!g.code.startsWith("XH")).concat(codes.map((code)=>({code,tier:1,hidden:false})));};
describe("xã hội và chuỗi sinh thái",()=>{
  it("chia thức ăn cho con non và con đói nhưng tổng dự trữ không đổi",()=>{
    const g=fresh(),members=g.world.individuals.filter((i)=>i.speciesId===1);g.world.individuals=members;g.world.social=emptySocial();
    for(const i of members){force(i,["XH007","XH008"]);i.stats[S.FOOD]=100;i.store=0;}
    members[0]!.store=10000;members[1]!.age=0;const before=members.reduce((n,i)=>n+i.store,0);
    const frame=prepareSocial(config,g.world);expect(members[1]!.store).toBeGreaterThan(0);expect(members[0]!.store).toBeGreaterThanOrEqual(2400);expect(members.reduce((n,i)=>n+i.store,0)).toBe(before);expect(frame.groups[0]!.shared).toBeGreaterThan(0);
  });
  it("bầu thủ lĩnh theo gene và đổi thủ lĩnh khi con cũ mất",()=>{
    const g=fresh();g.world.individuals=g.world.individuals.filter((i)=>i.speciesId===1);for(const i of g.world.individuals){force(i,["XH002"]);i.stats[S.INT]=100;i.stats[S.SOC]=100;i.flags=FLAG.BREED;}
    const candidate=g.world.individuals[2]!;force(candidate,["XH002","XH005"]);let frame=prepareSocial(config,g.world);expect(frame.groups[0]!.leaderId).toBe(candidate.id);finishSocial(config,g.world,frame);g.world.individuals=g.world.individuals.filter((i)=>i!==candidate);frame=prepareSocial(config,g.world);expect(frame.groups[0]!.leaderId).not.toBe(candidate.id);
  });
  it("đơn độc và đàn không lãnh đạo không bị ép có thủ lĩnh",()=>{
    for(const code of ["XH001","XH031"]){const g=fresh();for(const i of g.world.individuals)force(i,[code]);const frame=prepareSocial(config,g.world);expect(frame.groups.every((x)=>x.leaderId===null)).toBe(true);}
  });
  it("nữ hoàng là cá thể trưởng thành có thể sinh con, không chọn con đực mang gene",()=>{
    const g=fresh();g.world.individuals=g.world.individuals.filter((i)=>i.speciesId===1);for(const i of g.world.individuals){force(i,["XH011","XH013"]);i.genes=i.genes.filter((r)=>!/^SS00[1-4]$/.test(r.code));i.genes.push({code:i.id===g.world.individuals[1]!.id?"SS002":"SS001",tier:1,hidden:false});i.age=100;}
    const f=prepareSocial(config,g.world);expect(f.groups[0]!.queenId).toBe(g.world.individuals[1]!.id);
  });
  it("quan hệ hợp tác tăng theo tiếp xúc, gene giao dịch tăng hiệu quả làm việc",()=>{
    const g=fresh();for(const i of g.world.individuals){i.tileId=1;force(i,["XH018","XH020","XH041"]);}g.world.social=emptySocial();g.world.social.migration=false;
    for(let n=0;n<40;n++){g.world.tick=n;prepareSocial(config,g.world);}
    expect([...g.world.social.relations.values()].some((r)=>r.bond>=200&&r.trade>0)).toBe(true);
    const frame=prepareSocial(config,g.world);expect(frame.groups.some((x)=>x.workBonus>0)).toBe(true);expect([...frame.contexts.values()].some((ctx)=>ctx.pairSafety.size>0)).toBe(true);
  });
  it("cạnh tranh cùng nguồn ăn và gene hung hăng làm tăng căng thẳng",()=>{
    const g=fresh();for(const i of g.world.individuals){i.tileId=1;i.hunger=4;force(i,["XH019"]);}g.world.social=emptySocial();
    for(let n=0;n<30;n++){g.world.tick=n;prepareSocial(config,g.world);}
    expect([...g.world.social.relations.values()].some((r)=>r.tension>=600&&r.bond<0)).toBe(true);
  });
  it("ký sinh lấy dự trữ của vật chủ, không tạo thêm năng lượng",()=>{
    const g=fresh();g.world.social=emptySocial();g.world.social.policy="wild";for(const i of g.world.individuals){i.tileId=1;force(i,[]);i.stats[S.FOOD]=100;i.stats[S.SOC]=0;i.store=i.speciesId===1?0:10000;}for(const i of g.world.individuals.filter((i)=>i.speciesId===1))force(i,["XH034"]);
    const before=g.world.individuals.reduce((n,i)=>n+i.store,0);prepareSocial(config,g.world);const after=g.world.individuals.reduce((n,i)=>n+i.store,0);
    const loss=g.world.social.events.filter(e=>e.kind==="parasite").reduce((sum,e)=>sum+e.amount-Math.floor(e.amount*4/5),0);
    expect(loss).toBeGreaterThan(0);
    expect(before-after).toBe(loss);
    expect(g.world.individuals.some((i)=>i.speciesId===1&&i.store>0)).toBe(true);expect(g.world.social.events.some((e)=>e.kind==="parasite")).toBe(true);
  });
  it("di cư bị giới hạn, chừa đàn giống và không di chuyển con được bảo vệ",()=>{
    const g=fresh(),members=g.world.individuals.filter((i)=>i.speciesId===1);g.world.individuals=members;g.world.social=emptySocial();g.world.tiles[0]!.capacity=1;members[0]!.flags|=FLAG.PROTECTED;members[1]!.flags|=FLAG.HERO;
    const frame=prepareSocial(config,g.world);finishSocial(config,g.world,frame);expect(members[0]!.tileId).toBe(1);expect(members[1]!.tileId).toBe(1);expect(members.filter((i)=>i.tileId===1).length).toBeGreaterThanOrEqual(SOCIAL_RULES.refuge);expect(g.world.social.events.some((e)=>e.kind==="migration")).toBe(true);
  });
  it("di cư chỉ dùng phần sức chứa còn trống ở ô đích",()=>{
    const {world}=fresh();
    world.individuals=world.individuals.filter(i=>i.speciesId===1);
    const target=world.tiles[1]!;
    for(const tile of world.tiles)tile.capacity=1;
    for(const i of world.individuals){i.stats[S.SIZ]=100;i.hunger=4;}
    world.individuals[0]!.tileId=target.id;
    target.capacity=199;
    const used=()=>world.individuals.filter(i=>i.tileId===target.id).reduce((n,i)=>n+i.stats[S.SIZ]!,0);
    finishSocial(config,world,prepareSocial(config,world));
    expect(used()).toBe(100);
    target.capacity=200;
    finishSocial(config,world,prepareSocial(config,world));
    expect(used()).toBe(200);
  });
  it("loại quan hệ và sự kiện cũ nhất khi vượt trần",()=>{
    const {world}=fresh(),s=world.social=emptySocial();
    for(const i of world.individuals)i.tileId=1;
    prepareSocial(config,world);
    const sample=[...s.relations.values()][0]!;
    s.relations.clear();
    for(let n=0;n<SOCIAL_RULES.maxRelations;n++)s.relations.set("old"+n,{...sample});
    prepareSocial(config,world);
    expect(s.relations.size).toBe(SOCIAL_RULES.maxRelations);
    expect(s.relations.has("old0")).toBe(false);
    const first=s.nextEvent;
    for(let n=0;n<=SOCIAL_RULES.maxEvents;n++)socialEvent(s,n,1,"birth",1,null,1);
    expect(s.events).toHaveLength(SOCIAL_RULES.maxEvents);
    expect(s.events[0]!.seq).toBe(first+1);
  });
  it("tắt di cư giữ các cá thể đúng ô",()=>{
    const g=fresh();g.world.social!.migration=false;g.world.tiles[0]!.capacity=1;const before=g.world.individuals.map((i)=>i.tileId);const f=prepareSocial(config,g.world);finishSocial(config,g.world,f);expect(g.world.individuals.map((i)=>i.tileId)).toEqual(before);
  });
  it("báo cáo vai trò chỉ đếm cá thể còn sống đúng ô sau nhịp",()=>{
    const g=fresh();g.world.individuals=g.world.individuals.filter((i)=>i.speciesId===1);g.world.social!.migration=false;
    for(const i of g.world.individuals){force(i,["XH009","XH008"]);i.stats[S.WRK]=100;}
    const f=prepareSocial(config,g.world);g.world.individuals.shift();g.world.individuals[0]!.tileId=2;finishSocial(config,g.world,f);
    for(const group of g.world.social!.groups){const count=g.world.individuals.filter((i)=>i.tileId===group.tileId&&i.speciesId===group.speciesId).length;expect(group.count).toBe(count);expect(group.workers).toBe(count);expect(group.guards).toBe(count);expect(group.carers).toBe(count);}
  });
  it("một cá thể không liên tục di cư qua lại trong thời gian nghỉ",()=>{
    const g=fresh();g.world.individuals=g.world.individuals.filter((i)=>i.speciesId===1);g.world.tiles[0]!.capacity=1;
    let f=prepareSocial(config,g.world);finishSocial(config,g.world,f);const moved=g.world.individuals.find((i)=>i.lastMigrationTick===g.world.tick)!;expect(moved).toBeTruthy();const tile=moved.tileId!;g.world.tiles.find((t)=>t.id===tile)!.capacity=1;moved.hunger=4;
    g.world.tick++;f=prepareSocial(config,g.world);finishSocial(config,g.world,f);expect(moved.tileId).toBe(tile);
  });
  it("cache nhận ra gene ẩn được kích hoạt tại chỗ",()=>{
    const genes:GeneRef[]=[{code:"XH007",tier:1,hidden:true}];expect(activeCodes(config,genes).has("XH007")).toBe(false);genes[0]!.hidden=false;expect(activeCodes(config,genes).has("XH007")).toBe(true);
  });
  it("cùng seed giữ toàn bộ quan hệ và nhật ký giống nhau sau nhiều nhịp",()=>{
    const a=fresh(),b=structuredClone(a);for(let n=0;n<100;n++){worldTick(a,n);worldTick(b,n);}expect(a).toEqual(b);expect(a.world.social!.events.length).toBeLessThanOrEqual(SOCIAL_RULES.maxEvents);expect(a.world.social!.relations.size).toBeLessThanOrEqual(SOCIAL_RULES.maxRelations);
  });
});
