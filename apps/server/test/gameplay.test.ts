import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join, sep } from "node:path";
import { Rng, STAT_INDEX as S, TICK_MS } from "@gameque/shared";
import { openDatabase, type Database } from "../src/db.js";
import { TaskPool } from "../src/tasks/pool.js";
import { gameServer } from "../src/http.js";
import { newGame, worldTick, catchUpGame } from "../src/game/world.js";
import { applyCommand, roll } from "../src/game/economy.js";
import { captureTile } from "../src/game/combat.js";
import { loadGame, saveGame } from "../src/game/repository.js";
import { config } from "../src/config.js";
import { breed, FLAG } from "../src/sim/index.js";

const now=1800000000000;
describe("vòng chơi lưu thật",()=>{
  let db:Database,pool:TaskPool,app:ReturnType<typeof gameServer>,base:string;
  let a:any,b:any;
  const request=async(path:string,body?:unknown,session?:string,extra:Record<string,string>={})=>{
    const res=await fetch(base+path,{method:body===undefined?"GET":"POST",headers:{"Content-Type":"application/json",Origin:"http://127.0.0.1:5173",...(session?{Authorization:"Bearer "+session}:{}),...extra},body:body===undefined?undefined:JSON.stringify(body)});
    return{status:res.status,body:await res.json(),cookie:res.headers.get("set-cookie")};
  };
  beforeAll(async()=>{
    db=await openDatabase(process.env.TEST_DATABASE_URL??"",":memory:");pool=new TaskPool(2);app=gameServer(db,pool,{clock:()=>now});
    await new Promise<void>((r)=>app.server.listen(0,"127.0.0.1",r));const address=app.server.address() as {port:number};base=`http://127.0.0.1:${address.port}`;
    a=(await request("/api/auth/register",{world:true,username:"player_a",password:"test-local-123",name:"Mầm A"},undefined,{"X-Game-Native":"1"})).body;
    b=(await request("/api/auth/register",{world:true,username:"player_b",password:"test-local-123",name:"Mầm B"},undefined,{"X-Game-Native":"1"})).body;
  },60000);
  afterAll(async()=>{if(app)await new Promise<void>((r)=>app.server.close(()=>r()));await pool?.close();await db?.close();});
  it("đăng ký qua HTTP tạo lãnh thổ và typed arrays qua worker thật",()=>{
    expect(a.error).toBeUndefined();expect(b.error).toBeUndefined();expect(a.state.units).toHaveLength(16);expect(a.state.tiles).toHaveLength(9);expect(a.state.player.name).toBe("Mầm A");
  });
  it("thắng chương 5 mở ô Băng Nguyên và giữ mã khi nạp lại", async () => {
    const session = await app.service.register({username:"climate",password:"local-password",name:"Băng"},now);
    const g = newGame(session.id,"climate","Băng",7919,now);
    g.pveLevel = 24;
    for (const i of g.world.individuals) {
      i.stats[S.ATK] = i.hp = i.stats[S.HP] = 1000000;
    }
    await db.transaction(tx => saveGame(tx,g));
    const result = await app.service.pve(g.id, randomUUID(), undefined, now);
    expect(result.state.tiles).toHaveLength(10);
    const code = result.state.tiles.at(-1)!.terrain;
    expect(["BANG_GIA","NUI_CAO","BIEN_SAU"]).toContain(code);
    const back = await db.transaction(tx => loadGame(tx,g.id));
    expect(back.world.tiles.at(-1)!.terrain).toBe(code);
  });
  it("phiên sai, nguồn lạ và mật khẩu sai không truy cập được",async()=>{
    expect((await request("/api/state")).status).toBe(401);
    expect((await request("/api/state",undefined,a.token,{Origin:"https://unknown.invalid"})).status).toBe(403);
    expect((await request("/api/auth/login",{username:"player_a",password:"incorrect-123"})).status).toBe(401);
    const login=await request("/api/auth/login",{username:"PLAYER_A",password:"test-local-123"});expect(login.status).toBe(200);expect(login.cookie).toContain("HttpOnly");expect(login.body.token).toBeUndefined();
  });
  it("trạng thái chưa đổi trả 304 để không đọc và gửi lại cả đàn",async()=>{
    const state=await request("/api/state",undefined,a.token);const tag=`"${state.body.player.id}-${state.body.version}"`;
    const res=await fetch(base+"/api/state",{headers:{Authorization:"Bearer "+a.token,"If-None-Match":tag}});expect(res.status).toBe(304);expect(await res.text()).toBe("");
  });
  it("mã lệnh trùng không trừ đồ hai lần, lệnh hỏng rollback cả tiền",async()=>{
    const key=randomUUID(),body={requestId:key,command:{type:"buy",code:"WOOD",count:2}};
    const one=await request("/api/command",body,a.token),two=await request("/api/command",body,a.token);
    expect(one.status).toBe(200);expect(two.body.duplicate).toBe(true);expect(two.body.state.faith).toBe(one.body.state.faith);expect(two.body.state.inventory).toEqual(one.body.state.inventory);
    const bad=await request("/api/command",{requestId:randomUUID(),command:{type:"build",code:"CT017",tileId:1}},a.token);expect(bad.status).toBe(400);
    const after=await request("/api/state",undefined,a.token);expect(after.body.faith).toBe(one.body.state.faith);
  });
  it("đặt tên, trang bị và phân quyền dữ liệu hai tài khoản độc lập",async()=>{
    const id=a.state.units[0].id;
    const rename=await request("/api/command",{requestId:randomUUID(),command:{type:"rename",id,name:"Mầm Riêng"}},a.token);expect(rename.status).toBe(200);
    const other=await request(`/api/units/${id}`,undefined,b.token);expect(other.body.name).not.toBe("Mầm Riêng");
    expect((await request("/api/command",{requestId:randomUUID(),command:{type:"equip",id,code:"TB001"}},a.token)).status).toBe(200);
    const info=await request(`/api/units/${id}`,undefined,a.token);expect(info.body.equip).toContain("TB001");expect(info.body.stats.HP).toBeGreaterThan(0);
  });
  it("từ chối chính sách sai kiểu, mã lạ và cờ di cư không phải boolean",async()=>{
    for(const [policy,migration] of [[["wild"],true],["unknown",true],["balanced","false"]]){
      const result=await request("/api/command",{requestId:randomUUID(),command:{type:"social",policy,migration}},a.token);
      expect(result.status).toBe(400);
    }
  });
  it("lưu và nạp giữa chừng cho cùng kết quả sau 100 nhịp",async()=>{
    const session=await app.service.register({username:"resume",password:"local-password",name:"Chạy tiếp"},now);
    const direct=newGame(session.id,"resume","Chạy tiếp",72,now);
    for(let n=1;n<=12;n++)worldTick(direct,now+n*TICK_MS);
    expect(direct.world.social!.relations.size).toBeGreaterThan(0);
    expect(direct.world.social!.events.length).toBeGreaterThan(0);
    await db.transaction(tx=>saveGame(tx,structuredClone(direct)));
    const restored=await db.transaction(tx=>loadGame(tx,session.id));
    expect(restored.world.social).toEqual(direct.world.social);
    for(let n=13;n<=112;n++){
      worldTick(direct,now+n*TICK_MS);
      worldTick(restored,now+n*TICK_MS);
      expect(restored.world.social).toEqual(direct.world.social);
    }
    expect(restored).toEqual({...direct,version:direct.version+1});
  });
  it("chính sách và quan hệ xã hội giữ nguyên khi đọc lại từ DB",async()=>{
    const result=await request("/api/command",{requestId:randomUUID(),command:{type:"social",policy:"cooperate",migration:false}},a.token);expect(result.status).toBe(200);
    const game=await db.transaction((tx)=>loadGame(tx,a.state.player.id));expect(game.world.social!.policy).toBe("cooperate");expect(game.world.social!.migration).toBe(false);expect(game.world.social!.groups.length).toBeGreaterThan(0);
    const before=structuredClone(game.world.social);await db.transaction((tx)=>saveGame(tx,game));const restored=await db.transaction((tx)=>loadGame(tx,game.id));expect(restored.world.social).toEqual(before);expect([...restored.world.social!.relations.keys()]).toEqual([...before!.relations.keys()]);
  });
  it("PvE lưu kết quả và thưởng đúng một lần, người ngoài không đọc được trận",async()=>{
    const key=randomUUID(),result=await request("/api/pve",{requestId:key},a.token);expect(result.status).toBe(200);expect(result.body.battleId).toBeTruthy();
    const again=await request("/api/pve",{requestId:key},a.token);expect(again.body.duplicate).toBe(true);expect(again.body.state.faith).toBe(result.body.state.faith);
    expect((await request(`/api/battles/${result.body.battleId}`,undefined,a.token)).status).toBe(200);
    expect((await request(`/api/battles/${result.body.battleId}`,undefined,b.token)).status).toBe(404);
  },30000);
  it("PvP từ chối và hết hạn hoàn đúng một vé",async()=>{
    const g=await db.transaction((tx)=>loadGame(tx,a.state.player.id)),initial=g.world.stash.get("CHALLENGE")!;
    const c=await app.service.challenge(a.state.player.id,b.state.player.id,randomUUID(),now);
    await app.service.answer(b.state.player.id,c.id!,"decline",now);await app.service.answer(b.state.player.id,c.id!,"decline",now);
    expect((await db.transaction((tx)=>loadGame(tx,g.id))).world.stash.get("CHALLENGE")).toBe(initial);
    await app.service.challenge(g.id,b.state.player.id,randomUUID(),now);await app.service.expire(now+86400001);await app.service.expire(now+86400001);
    expect((await db.transaction((tx)=>loadGame(tx,g.id))).world.stash.get("CHALLENGE")).toBe(initial);
  });
  it("mất ô loại con yếu toàn lãnh thổ, hòa loại mã nhỏ trước và lưu lại đội thủ",async()=>{
    const id=b.state.player.id;
    await db.transaction(async tx=>{
      const g=await loadGame(tx,id);
      const backup=structuredClone(g);
      g.world.tiles=g.world.tiles.slice(0,2);
      for(const t of g.world.tiles)t.capacity=200;
      g.world.individuals=g.world.individuals.slice(0,4).sort((a,b)=>a.id-b.id);
      const ids=g.world.individuals.map(i=>i.id);
      g.defense=ids;
      g.world.individuals.forEach((i,n)=>{
        i.tileId=g.world.tiles[n<2?0:1]!.id;
        i.stats[S.SIZ]=100;i.stats[S.HP]=100;i.stats[S.ATK]=n===3?500:100;
      });
      captureTile(newGame("a","a","A",42,now),g,g.world.tiles[1]!.id,now);
      await saveGame(tx,g);
      const saved=await loadGame(tx,id);
      expect(saved.world.individuals.map(i=>i.id).sort((a,b)=>a-b)).toEqual(ids.slice(2));
      expect(saved.defense).toEqual(ids.slice(2));
      expect(saved.world.individuals.every(i=>i.tileId===g.world.tiles[0]!.id)).toBe(true);
      backup.version=saved.version;
      await saveGame(tx,backup);
    });
  });
  it("PvP đồng ý chỉ xử lý một lần, chuyển đất và giữ cá thể trong ô thuộc chủ",async()=>{
    const aid=a.state.player.id,bid=b.state.player.id;
    await db.transaction(async(tx)=>{const x=await loadGame(tx,aid),y=await loadGame(tx,bid);for(const i of x.world.individuals){i.stats[S.ATK]=100000;i.hp=i.stats[S.HP]=100000;}for(const i of y.world.individuals){i.stats[S.HP]=i.hp=100;i.stats[S.DEF]=i.stats[S.EVA]=0;}await saveGame(tx,x);await saveGame(tx,y);});
    const beforeA=await db.transaction((tx)=>loadGame(tx,aid)),beforeB=await db.transaction((tx)=>loadGame(tx,bid));
    const challenge=await app.service.challenge(aid,bid,randomUUID(),now);
    const tile=async()=> (await db.query("SELECT tile_id FROM game_challenges WHERE id=$1",[challenge.id])).rows[0].tile_id;
    expect(await tile()).toBeNull();
    // Giả lập lời mời trước migration có ô đã biến mất.
    await db.query("UPDATE game_challenges SET tile_id=999 WHERE id=$1",[challenge.id]);
    const result=await app.service.answer(bid,challenge.id!,"accept",now);expect(result.battleId).toBeTruthy();
    const x=await db.transaction((tx)=>loadGame(tx,aid)),y=await db.transaction((tx)=>loadGame(tx,bid));
    const battle=await app.service.battle(aid,result.battleId!);
    expect(battle.summary.tactical).toBe(true);
    const lost=new Rng(Number(battle.seed)).pick([...beforeB.world.tiles].sort((a,b)=>a.id-b.id));
    expect(await tile()).toBe(lost.id);
    expect(y.world.tiles.some(t=>t.id===lost.id)).toBe(false);
    expect(x.world.tiles.length).toBe(beforeA.world.tiles.length+1);expect(y.world.tiles.length).toBe(beforeB.world.tiles.length-1);
    expect(y.world.individuals.every((i)=>y.world.tiles.some((t)=>t.id===i.tileId))).toBe(true);
    const again=await app.service.answer(bid,challenge.id!,"accept",now);expect(again.battleId).toBe(result.battleId);expect((await db.transaction((tx)=>loadGame(tx,aid))).world.faith).toBe(x.world.faith);
  });
});

describe("luật nhịp và di truyền trong game thật",()=>{
  it("cùng seed có cùng sinh tồn, không vượt giới hạn anh hùng toàn lãnh thổ",()=>{
    const a=newGame("a","a","A",42,now),b=structuredClone(a);
    for(let n=0;n<300;n++){worldTick(a,now+n*TICK_MS);worldTick(b,now+n*TICK_MS);expect(a.world.individuals.filter((i)=>i.flags&FLAG.HERO).length+a.souls.length).toBeLessThanOrEqual(a.world.playerLevel);}
    expect(a).toEqual(b);expect(a.world.individuals.length).toBeGreaterThan(0);
  });
  it("phong ấn truyền gene và giữ đúng bậc qua 100 lượt sinh có đột biến cao",()=>{
    const g=newGame("a","a","A",99,now),a=g.world.individuals[0]!,b=g.world.individuals[1]!,sp=g.world.species.get(a.speciesId)!;
    a.genes.push({code:"CB004",tier:1,hidden:false});a.lockedGene="CB004";a.stats[S.MUT]=b.stats[S.MUT]=100000;
    for(let n=0;n<100;n++){const child=breed(config,g.world,sp,a,b,new Rng(n));expect(child.lockedGene).toBe("CB004");expect(child.genes.some((r)=>r.code==="CB004")).toBe(true);expect(child.genes.some((r)=>r.code==="CB005"||r.code==="CB006")).toBe(false);}
  });
  it("bù offline giới hạn theo lượt và gia tốc không vượt trần tín ngưỡng",async()=>{
    const g=newGame("a","a","A",4,now);const count=await catchUpGame(g,now+100*TICK_MS);expect(count).toBe(36);expect(g.lastTickAt).toBe(now+36*TICK_MS);
    g.world.stash.set("SPEED3",1);applyCommand(g,{type:"use",code:"SPEED3"},now+100*TICK_MS);expect(g.speedBudget).toBe(10000);
    const duplicate=structuredClone(g);for(let n=0;n<10;n++)await catchUpGame(g,now+112*TICK_MS);expect(g.speedBudget).toBeGreaterThanOrEqual(0);expect(g.world.faith-duplicate.world.faith).toBeLessThan(15000);
  });
  it("bảo hiểm đủ mốc chắc chắn có phần thưởng hiếm của bể",()=>{
    const g=newGame("a","a","A",42,now);g.world.faith=10000000;g.pity=[9,19,29];
    for(const price of [10,100,1000] as const){const r=roll(g,price);expect(r.guaranteed).toBe(true);expect(r.pity).toBe(0);expect(g.world.stash.get(r.code)).toBeGreaterThan(0);}
  });
  it("ngủ đông không già/đói và nâng cấp ô tăng sức chứa cùng tài nguyên",()=>{
    const g=newGame("a","a","A",24,now),tile=g.world.tiles[0]!,first=g.world.individuals[0]!;
    tile.building="CT013";const old=structuredClone(first);worldTick(g,now);expect(first.age).toBe(old.age);expect(first.hunger).toBe(old.hunger);expect(first.xp).toBe(old.xp);
    tile.building=undefined;const capacity=tile.capacity;applyCommand(g,{type:"upgrade",tileId:tile.id},now);expect(tile.capacity).toBeGreaterThan(capacity);tile.res.CO=0;worldTick(g,now);expect(tile.level).toBe(2);expect(tile.res.CO).toBeGreaterThanOrEqual(0);
  });
});

it("tài khoản trước migration 005 mở được và chạy tiếp sau khi nâng cấp",async()=>{
  const dir=await mkdtemp(join(tmpdir(),"gameque-test-legacy-"));
  let db:Database|undefined;
  const pool=new TaskPool(1);
  try{
    db=await openDatabase("",dir);
    const app=gameServer(db,pool,{clock:()=>now});
    const session=await app.service.register({username:"legacy",password:"local-password",name:"Đàn cũ"},now);
    // Đưa riêng DB tạm của test về lược đồ 004, giữ nguyên tài khoản và đàn.
    await db.query("DROP TABLE game_schema, game_social_groups, game_relations, game_social_events");
    await db.query("ALTER TABLE game_worlds DROP COLUMN social_policy, DROP COLUMN social_migration, DROP COLUMN social_seq");
    await db.query("ALTER TABLE game_individuals DROP COLUMN last_migration_tick");
    await db.close();
    db=await openDatabase("",dir);
    const game=await db.transaction(tx=>loadGame(tx,session.id));
    expect(game.name).toBe("Đàn cũ");
    expect(game.world.individuals).toHaveLength(16);
    expect(game.world.social).toEqual({policy:"balanced",migration:true,nextEvent:1,groups:[],relations:new Map(),events:[]});
    worldTick(game,now+TICK_MS);
    await db.transaction(tx=>saveGame(tx,game));
    expect((await db.transaction(tx=>loadGame(tx,session.id))).world.social!.groups.length).toBeGreaterThan(0);
  }finally{
    await pool.close();
    await db?.close();
    await rm(dir,{recursive:true,force:true});
  }
},60000);

it("cơ sở dữ liệu nhúng giữ dữ liệu sau khi đóng và mở lại",async()=>{
  const dir=await mkdtemp(join(tmpdir(),"gameque-test-"));let db:Database|undefined;
  try{
    db=await openDatabase("",dir);const pool=new TaskPool(1),app=gameServer(db,pool,{clock:()=>now});
    const session=await app.service.register({username:"durable",password:"local-password",name:"Lưu thật"},now);
    const advanced=await app.service.state(session.id,now+12*TICK_MS);expect(advanced.tick).toBe(12);
    await pool.close();await db.close();
    db=await openDatabase("",dir);const game=await db.transaction((tx)=>loadGame(tx,session.id));expect(game.name).toBe("Lưu thật");expect(game.world.individuals[0]!.stats).toBeInstanceOf(Int32Array);expect(game.world.tiles).toHaveLength(9);expect(game.world.tick).toBe(12);expect(game.world.tiles.every((t)=>Array.from(t.buildingState??[]).every(Number.isInteger))).toBe(true);expect(game.world.social!.groups.length).toBeGreaterThan(0);
  }finally{await db?.close();const target=resolve(dir),tempRoot=resolve(tmpdir())+sep;if(!target.startsWith(tempRoot)||!target.includes("gameque-test-"))throw new Error("Đường dẫn dọn kiểm thử không hợp lệ");await rm(target,{recursive:true,force:true});}
},60000);
