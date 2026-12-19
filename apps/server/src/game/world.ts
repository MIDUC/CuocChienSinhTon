import { yearlyMaterials } from "../sim/materials.js";
import { neighborPreyCounts, yearlyProducts } from "../sim/food.js";
import { buildingLevel, hasBuilding, levelScale } from "../sim/plots.js";
import { NEST_SHELTER, nestOf, ownNest, updateNests } from "../sim/nests.js";
import { seekMates } from "../sim/mates.js";
import { STAGE, lifeStage, lifespanTicks } from "@gameque/shared";
/** Phần nghìn mỗi nhịp: sơ sinh không ai chăm thì chết (T27 §1). */
const NEWBORN_UNCARED_DEATH=10;
import { Rng, STAT_INDEX as S, TICK_MS, MAX_CATCHUP_TICKS, TICKS_PER_YEAR, TICKS_PER_QUARTER, effectiveGenes, dropEquipment } from "@gameque/shared";
import { config as cfg } from "../config.js";
import { FLAG, FAITH_PER_INDIVIDUAL_YEAR, addSpecies, emptyTerritory, founder, makeTile, randomSpeciesTemplate, recalc, runTick, type Individual, type Tile } from "../sim/index.js";
import { GameError, MAX_PLAYER_LEVEL, promotePlayer, type PlayerGame } from "./model.js";
import { prepareSocial, finishSocial } from "../sim/social.js";
import { emptySocial } from "../sim/socialTypes.js";
import { activeCodes } from "../sim/effectiveCache.js";

export const WORLD_RULES = {
  maxPopulation: 20000, offlineBatch: 36, breedingRefuge: 4,
  speciesPrice: 2000, upgradeFaith: 1000, soulDays: 7, maxLevel: MAX_PLAYER_LEVEL,
} as const;
export const BUILDING_NAMES: Record<string,string> = {
  CT001:"Cây Thần",CT002:"Đàn Hiến Tế",CT003:"Hố Xác",CT004:"Suối Nguồn",CT005:"Lò Lai Ghép",CT006:"Kho Gene",
  CT007:"Tháp Bức Xạ",CT008:"Đá Phong Ấn",CT009:"Đấu Trường",CT010:"Lăng Mộ Anh Hùng",CT011:"Tượng Tổ Tiên",
  CT012:"Tổ Ấp",CT013:"Hầm Ngủ Đông",CT014:"Cổng Di Cư",CT015:"Tháp Dịch Bệnh",CT016:"Đá Thời Tiết",CT017:"Mồi Nhử",
};
const C = { hunger: 5, work: 3 };
export const LABOR_PER_MATERIAL = 10000;

export function addTile(g: PlayerGame, terrain: string): Tile {
  const id = Math.max(0,...g.world.tiles.map((t) => t.id)) + 1;
  const occupied = new Set(g.world.tiles.map((t) => `${t.x},${t.y}`));
  let x = 0, y = 0;
  outer: for (let radius = 0; radius < 200; radius++) for (let yy = -radius; yy <= radius; yy++) for (let xx = -radius; xx <= radius; xx++) {
    if (Math.max(Math.abs(xx), Math.abs(yy)) !== radius || occupied.has(`${xx},${yy}`)) continue;
    if (g.world.tiles.length && !g.world.tiles.some((t) => Math.abs((t.x ?? 0)-xx)+Math.abs((t.y ?? 0)-yy) === 1)) continue;
    // Ở tâm, -radius là -0 nhưng cột integer trong DB luôn trả về 0.
    x=xx || 0; y=yy || 0; break outer;
  }
  const tile = {...makeTile(cfg,id,terrain),x,y,level:1,buildingState:[],plots:[]};
  g.world.tiles.push(tile);
  return tile;
}

/** Loài đầu game có bộ nền hợp lệ, giới tính cân bằng và mười đặc trưng cùng hệ. */
export function seedSpecies(g: PlayerGame, name: string, diet: string, body: string, tileId: number, count=6, social?:"cooperate"|"herd"|"solitary"|"colony"|"hunter"): void {
  const rng = new Rng(g.world.seed ^ Math.imul(g.world.nextId + g.world.species.size + 1, 0x6d2b79f5));
  const tpl = randomSpeciesTemplate(cfg,rng,{diet,bodyPlan:body});
  tpl.sexMode = "DUC_CAI";
  tpl.slotGenes = tpl.slotGenes.map((c) => /^SS00[1-4]$/.test(c) ? "SS001" : c);
  const friendly = [...cfg.genes.values()].filter((d) => ["Miễn dịch","Giác quan","Trí tuệ"].includes(d.group) && d.role === "Đặc trưng" && d.rarity === "Thường" && d.tier === 1 && !d.requires.length && !d.conflicts.length && (d.base.FER ?? 0) >= 0);
  const selected = new Set<string>();
  while (selected.size < Math.min(10,friendly.length)) selected.add(rng.pick(friendly).code);
  tpl.specialty = [...selected];
  const profile=social??(diet==="TA006"?"hunter":body==="HT051"?"colony":body==="HT038"?"herd":"cooperate");
  const socialGenes={cooperate:["XH007","XH010","XH018","XH041"],herd:["XH002","XH008","XH009","XH021"],solitary:["XH001"],colony:["XH011","XH013","XH008","XH010"],hunter:["XH002","XH016","XH049"]}[profile];
  tpl.specialty.push(...socialGenes);
  // Loài ăn khoáng chỉ sống được trên núi đá, nơi mùa đông lạnh nhất: cho sẵn gene chịu lạnh để không chết cả loài ở mùa đông đầu.
  if (diet === "TA002") for (const code of ["TN004","TN010"]) if (!tpl.specialty.includes(code)) tpl.specialty.push(code);
  tpl.hidden = tpl.hidden.slice(0,1);
  tpl.look[0] = rng.range(2,10);
  const sp = addSpecies(g.world,name,tpl);
  for (let n=0;n<count;n++) {
    const ind=founder(cfg,g.world,sp,tpl,rng);
    const sex=ind.genes.find((ref) => /^SS00[12]$/.test(ref.code));
    if (sex) sex.code=n%2 ? "SS001" : "SS002";
    if (diet === "TA002" && !ind.genes.some((ref) => ref.code === "CB026")) ind.genes.push({code:"CB026",tier:1,hidden:false});
    recalc(cfg,sp,ind);
    ind.hp=ind.stats[S.HP]!; ind.tileId=tileId;
    // Tuổi lệch nhau để cả đàn không cùng chết già một lúc (thế hệ gối đầu).
    ind.age=TICKS_PER_YEAR+rng.int(TICKS_PER_YEAR*3);
    ind.store=ind.stats[S.FOOD]!*24;
    g.world.individuals.push(ind);
  }
}

export function newGame(id: string, username: string, name: string, seed: number, now: number): PlayerGame {
  const g:PlayerGame={id,username,name,world:emptyTerritory(seed),lastTickAt:now,version:0,xp:0,pveLevel:0,speedUntil:0,speedMult:1,speedBudget:0,pity:[0,0,0],defense:[],souls:[],progress:[],quest:{day:-1,base:[],claimed:0,story:0,checkinDay:-1,streak:0}};
  for (const terrain of ["DONG_CO","DONG_CO","DONG_CO","RUNG","HO","NUI_DA","DONG_CO","RUNG","DONG_CO"]) addTile(g,terrain);
  seedSpecies(g,"Tộc Mầm","TA001","HT039",1,6);
  seedSpecies(g,"Lộc Rừng","TA001","HT038",4,6);
  seedSpecies(g,"Thạch Tộc","TA002","HT039",6,4);
  g.world.social=emptySocial();finishSocial(cfg,g.world,prepareSocial(cfg,g.world));
  g.world.faith=50000;
  g.world.stash=new Map([["TB001",3],["TB002",1],["FOOD",20],["SPEED6",3],["WOOD",60],["STONE",40],["DNA",20],["CHALLENGE",2],["CT001",1]]);
  return g;
}

export function recordDeath(g: PlayerGame, ind: Individual, cause: "env"|"battle"|"starve", now: number, counted=false): void {
  if (!counted) g.world.species.get(ind.speciesId)!.deaths[cause]++;
  if (!counted && g.world.metrics) { const d=(g.world.metrics.deathAgePct[cause]??=[0,0]); d[0]!+=Math.floor(ind.age*100/Math.max(1,lifespanTicks(ind.stats[S.LIF]!))); d[1]!++; }
  if ((ind.flags & FLAG.HERO) && !g.souls.some((s) => s.id === ind.id)) {
    const immortal=ind.genes.some((ref) => cfg.genes.get(ref.code)?.name === "Bất tử linh hồn");
    const mausoleum=g.world.tiles.some((t) => hasBuilding(t,"CT010")) && g.souls.length < g.world.playerLevel;
    g.souls.push({id:ind.id,speciesId:ind.speciesId,seed:ind.seed,name:ind.name,lockedGene:ind.lockedGene,flags:ind.flags,genes:ind.genes.map((ref) => ({...ref})),stats:Int32Array.from(ind.stats),look:Int16Array.from(ind.look),expiresAt:immortal||mausoleum ? null : now+WORLD_RULES.soulDays*86400000});
  }
  // Mô phỏng nhịp đã trả trang bị về kho; chiến trường/môi trường xử lý tại đây.
  if (!counted) for (const code of dropEquipment(cfg,new Rng(g.world.seed^ind.seed^g.world.tick),ind.equip,cause==="battle").back) g.world.stash.set(code,(g.world.stash.get(code)??0)+1);
}

const envCode=(name:string)=>[...cfg.genes.values()].find((g)=>g.name===name)?.code??"";
const ENV={gills:envCode("Mang cá"),amphibian:envCode("Lưỡng cư"),fire:envCode("Thân lửa sống"),eternal:envCode("Ngọn lửa vĩnh hằng"),ocean:envCode("Đại dương sâu thẳm")};
function environmentDamage(ind: Individual,tile:Tile, season:number): number {
  const codes=activeCodes(cfg,ind.genes);
  const water=tile.terrain === "HO";
  let damage=0;
  const heat=tile.terrain === "SA_MAC" ? 400 : season===1 ? 150 : 0;
  const cold=tile.terrain === "NUI_DA" && season===3 ? 300 : season===3 ? 100 : 0;
  damage+=Math.max(0,heat-ind.stats[S.HEAT]!)+Math.max(0,cold-ind.stats[S.COLD]!);
  if (codes.has(ENV.gills) && !water && !codes.has(ENV.amphibian)) damage+=100;
  if ((codes.has(ENV.fire)||codes.has(ENV.eternal)) && (water||cold>0)) damage+=Math.max(100,Math.floor(ind.stats[S.HP]!/8));
  if (codes.has(ENV.ocean)&&!water) damage+=200;
  return damage;
}

/** Một nhịp chơi thật theo ô. Các bản mô phỏng terminal vẫn dùng runTick độc lập. */
export function worldTick(g:PlayerGame,now:number):void {
  const t=g.world;
  const social=prepareSocial(cfg,t);
  const groups=new Map<number,Individual[]>();
  for (const ind of t.individuals) { const id=ind.tileId??t.tiles[0]!.id; let list=groups.get(id); if(!list)groups.set(id,list=[]); list.push(ind); }
  const survivors:Individual[]=[];
  let roomLeft=Math.max(0,WORLD_RULES.maxPopulation-t.individuals.length);
  let heroes=t.individuals.filter((i)=>i.flags&FLAG.HERO).length+g.souls.length;
  // Bảo vệ đàn giống theo tổng số con của loài trong cả lãnh thổ (không theo từng ô), để mồi rải mỏng vẫn săn được
  // nhưng loài sắp tuyệt chủng thì không bị ăn hết.
  const speciesTotal=new Map<number,number>();
  for(const i of t.individuals)speciesTotal.set(i.speciesId,(speciesTotal.get(i.speciesId)??0)+1);
  const nearPrey=neighborPreyCounts(cfg,t);
  for (const tile of t.tiles) {
    const members=groups.get(tile.id)??[];
    if(hasBuilding(tile,"CT013")) { survivors.push(...members); continue; }
    const old=new Map(members.map((i) => [i.id,i]));
    const originalFlags=new Map(members.map((i)=>[i.id,i.flags]));
    const temporary=new Map<Individual,{stats:Int32Array;mut:number;fer:number;food:number}>();
    for(const i of members){
      if((speciesTotal.get(i.speciesId)??0)<=WORLD_RULES.breedingRefuge)i.flags|=FLAG.PROTECTED;
      const colony=social.byKey.get(`${tile.id}:${i.speciesId}`);if(colony?.queenId!==undefined&&colony.queenId!==i.id&&((colony.traits.get("XH011")??0)>0||(colony.traits.get("XH012")??0)>0))i.flags&=~FLAG.BREED;
      
      if(hasBuilding(tile,"CT007")||hasBuilding(tile,"CT012")){
        temporary.set(i,{stats:i.stats,mut:i.stats[S.MUT]!,fer:i.stats[S.FER]!,food:i.stats[S.FOOD]!});
        if(hasBuilding(tile,"CT007"))i.stats[S.MUT]!+=2*levelScale(buildingLevel(tile,"CT007"));
        if(hasBuilding(tile,"CT012")){i.stats[S.FER]!+=levelScale(buildingLevel(tile,"CT012"));i.stats[S.FOOD]!+=20;}
      }
    }
    const oldHeroes=members.filter((i)=>i.flags&FLAG.HERO).length,oldSouls=g.souls.length;
    const local={...t,seed:(t.seed^Math.imul(tile.id,0x45d9f3b))>>>0,tiles:[tile],individuals:members,faith:0,faithCarry:0,populationLimit:members.length+roomLeft,heroLimit:oldHeroes+Math.max(0,t.playerLevel-heroes),socialContext:social.contexts.get(tile.id),neighborPrey:nearPrey.get(tile.id)??0};
    runTick(cfg,local);
    t.nextId=local.nextId;
    const liveIds=new Set(local.individuals.map((i)=>i.id));
    for(const [id,ind]of old)if(!liveIds.has(id)){ind.flags=(ind.flags&~(FLAG.PROTECTED|FLAG.BREED))|(originalFlags.get(id)!&(FLAG.PROTECTED|FLAG.BREED));recordDeath(g,ind,"starve",now,true);}
    const climate=hasBuilding(tile,"CT016")?(tile.buildingState?.[0]??0):Math.floor(t.tick/288)%4;
    let work=0;const careRng=new Rng((t.seed^Math.imul(t.tick+1,0x85ebca6b)^Math.imul(tile.id,0xc2b2ae35))>>>0);
    for(const i of local.individuals){
      i.tileId=tile.id;
      if(originalFlags.has(i.id))i.flags=(i.flags&~(FLAG.PROTECTED|FLAG.BREED))|(originalFlags.get(i.id)!&(FLAG.PROTECTED|FLAG.BREED));
      const original=temporary.get(i);
      if(original&&i.stats===original.stats){i.stats[S.MUT]=original.mut;i.stats[S.FER]=original.fer;i.stats[S.FOOD]=original.food;}
      let damage=environmentDamage(i,tile,climate);
      if(climate===3&&damage>0){const nest=nestOf(tile,i.speciesId);if(nest)damage-=Math.floor(damage*Math.min(60,NEST_SHELTER[nest.level]!*(nest.code==="TO002"?2:1))/100);}
      i.hp=Math.max(0,i.hp-damage);
      if(hasBuilding(tile,"CT004"))i.hp=Math.min(i.stats[S.HP]!,i.hp+levelScale(buildingLevel(tile,"CT004")));
      if(hasBuilding(tile,"CT003")&&tile.res.XAC>0&&i.stats[S.RES]!<200)i.hp=Math.max(0,i.hp-20);
      if(i.hp<=0){recordDeath(g,i,"env",now);continue;}
      // Sơ sinh không làm việc, sơ sinh không có ai chăm (không con chăm con, không tổ) dễ chết; con non làm nửa sức.
      const stage=lifeStage(i.age,i.stats[S.LIF]!),colony=social.byKey.get(`${tile.id}:${i.speciesId}`);
      if(stage===STAGE.NEWBORN&&!colony?.carers&&!ownNest(tile,i.speciesId)&&careRng.chance(NEWBORN_UNCARED_DEATH)){recordDeath(g,i,"env",now);continue;}
      // Nhà que (TO004): đàn làm việc giỏi hơn 10%.
      const share=(stage===STAGE.NEWBORN?0:stage===STAGE.JUVENILE?50:100)*(nestOf(tile,i.speciesId)?.code==="TO004"?110:100)/100;
      work+=Math.floor(Math.max(0,i.stats[S.WRK]!)*share/100*(1000+(colony?.workBonus??0))/1000);
      survivors.push(i);
    }
    const state=tile.buildingState??=[];
    state[0]??=0;
    if(t.tick%TICKS_PER_YEAR===0&&state[2])state[2]=0; // khẩu phần chỉ có hiệu lực đến hết năm game
    state[1]=(state[1]??0)+work;
    // 10.000 điểm lao động = 1 gỗ/đá (trước là 1.000: 14 năm game ra hơn 40.000 gỗ, nâng ô gần như miễn phí).
    const production=Math.floor(state[1]/LABOR_PER_MATERIAL);
    state[1]%=LABOR_PER_MATERIAL;
    if(production>0){const material=tile.terrain==="NUI_DA"||tile.terrain==="SA_MAC"?"STONE":"WOOD";t.stash.set(material,(t.stash.get(material)??0)+production);}
    tile.buildingState=state;
    roomLeft+=members.length-local.individuals.length;
    heroes+=local.individuals.filter((i)=>i.flags&FLAG.HERO).length+g.souls.length-oldSouls-oldHeroes;
  }
  // Thứ tự chuẩn theo id: giống thứ tự khi nạp từ DB (ORDER BY id), để lưu–nạp giữa chừng vẫn cho cùng kết quả.
  t.individuals=survivors.sort((a,b)=>a.id-b.id);
  finishSocial(cfg,t,social);
  if(t.social?.migration!==false)seekMates(cfg,t);
  updateNests(cfg,t);
  t.tick++;
  t.faithCarry+=survivors.length*FAITH_PER_INDIVIDUAL_YEAR;
  t.faith+=Math.floor(t.faithCarry/TICKS_PER_YEAR);t.faithCarry%=TICKS_PER_YEAR;
  if(t.tick%TICKS_PER_YEAR===0){
    g.xp+=5;
    // T29: sản vật hằng năm theo kiểu ăn (nanh vuốt → tinh chất gene, đá, linh khí → tín ngưỡng)
    const p=yearlyProducts(cfg,t.individuals),dna=Math.floor(p.DNA/100),stone=Math.floor(p.STONE/100);
    if(dna)t.stash.set("DNA",(t.stash.get("DNA")??0)+dna);
    if(stone)t.stash.set("STONE",(t.stash.get("STONE")??0)+stone);
    t.faith+=p.faith;
    for (const [code, total] of yearlyMaterials(cfg, t.individuals)) {
      const amount = Math.floor(total / 100);
      if (amount) t.stash.set(code, (t.stash.get(code) ?? 0) + amount);
    }
  }
  promotePlayer(g);
  g.souls=g.souls.filter((s)=>s.expiresAt===null||s.expiresAt>now);
  const live=new Set(survivors.map((i)=>i.id));g.defense=g.defense.filter((id)=>live.has(id));
}

export function acceleratedTicks(g:PlayerGame,n:number,now:number,faithCap=Infinity):void {
  const before=g.world.faith;
  for(let i=0;i<n;i++)worldTick(g,now);
  g.world.faith=Math.min(g.world.faith,before+faithCap);
}

export async function catchUpGame(g:PlayerGame,now:number):Promise<number> {
  const missed=Math.max(0,Math.floor((now-g.lastTickAt)/TICK_MS));
  if(missed>MAX_CATCHUP_TICKS)g.lastTickAt=now-MAX_CATCHUP_TICKS*TICK_MS;
  const count=Math.min(missed,MAX_CATCHUP_TICKS,WORLD_RULES.offlineBatch);
  for(let n=0;n<count;n++){
    const at=g.lastTickAt+TICK_MS;
    worldTick(g,at);
    if(at<=g.speedUntil&&g.speedMult>1){const before=g.world.faith;acceleratedTicks(g,g.speedMult-1,at,g.speedBudget);g.speedBudget-=g.world.faith-before;}
    g.lastTickAt=at;
    if(n%4===3)await new Promise<void>((r)=>setImmediate(r));
  }
  if(g.speedUntil<=g.lastTickAt)g.speedMult=1;
  return count;
}

export function tileOf(g:PlayerGame,id:number):Tile {
  const tile=g.world.tiles.find((t)=>t.id===id);
  if(!tile)throw new GameError("Ô không thuộc lãnh thổ.",404);
  return tile;
}
