import { climateOf, environmentDamage, fitOf } from "../sim/climate.js";
import { highestRarity, tileHeat } from "@gameque/shared";
import { materialsOf, yearlyMaterials } from "../sim/materials.js";
import { MATERIAL_ON_RELEASE } from "../sim/rules.js";
import { territoryFood, yearlyProducts } from "../sim/food.js";
import { landBonus } from "../sim/tick.js";
import { STAT_INDEX as S, TICK_MS, effectiveGenes, statsToObject } from "@gameque/shared";
import { config as cfg } from "../config.js";
import { SHOP, itemName } from "./economy.js";
import { BUILDING_NAMES } from "./world.js";
import { buildingPlots } from "../sim/plots.js";
import type { PlayerGame } from "./model.js";
import { emptySocial } from "../sim/socialTypes.js";
import { dietOf } from "../sim/diet.js";
import { questView } from "./quests.js";
import { unlockedLore, LORE_COUNT, CHAPTERS } from "./chapters.js";

export function snapshot(g:PlayerGame,now:number){
  const social=g.world.social??emptySocial(),first=new Map<number,typeof g.world.individuals[number]>();for(const i of g.world.individuals)if(!first.has(i.speciesId))first.set(i.speciesId,i);
  const counts=new Map<number,{count:number;levels:number}>(),used=new Map<number,number>();
  const climates = new Map(g.world.tiles.map(tile => [tile.id, {tile, season:climateOf(tile, g.world.tick),
    groups:new Map<number, {speciesId:number; danger:number; fit:number; neutral:number}>()}]));
  const units=g.world.individuals.map((i)=>{
    const s=counts.get(i.speciesId)??{count:0,levels:0};s.count++;s.levels+=i.level;counts.set(i.speciesId,s);
    used.set(i.tileId!, (used.get(i.tileId!)??0)+i.stats[S.SIZ]!);
    const c = climates.get(i.tileId ?? g.world.tiles[0]!.id)!;
    const group = c.groups.get(i.speciesId) ?? { speciesId:i.speciesId, danger:0, fit:0, neutral:0 };
    if (environmentDamage(cfg,i,c.tile,c.season) > 0) group.danger++;
    else if (fitOf(cfg,i,c.tile,c.season).needPct < 100) group.fit++;
    else group.neutral++;
    c.groups.set(i.speciesId,group);
    // Giữ đặc điểm bề mặt dù Nhớt trơn không có tệp hình riêng.
    const active=effectiveGenes(cfg,i.genes);
    const rarity=highestRarity(active.map(g=>cfg.genes.get(g.code)!));
    const codes=active.filter((r)=>r.code==="PT026"||cfg.genes.get(r.code)!.kind!=="Vô hình").map((r)=>r.code);
    return{id:i.id,speciesId:i.speciesId,tileId:i.tileId,name:i.name,seed:i.seed,age:i.age,level:i.level,hp:i.hp,maxHp:i.stats[S.HP],flags:i.flags,store:i.store,hunger:i.hunger,codes,rarity,look:[...i.look],equip:i.equip};
  });
  // T29: cung–cầu thức ăn mỗi năm của từng ô (×100) cho màn hình lãnh thổ.
  const food=territoryFood(cfg,g.world,(t)=>t.edits?landBonus(g.world,t):undefined);
  return{
    player:{id:g.id,username:g.username,name:g.name,level:g.world.playerLevel,xp:g.xp,nextXp:g.world.playerLevel*100},
    version:g.version,serverTime:now,lastTickAt:g.lastTickAt,nextTickAt:g.lastTickAt+TICK_MS,
    catchingUp:Math.max(0,Math.floor((now-g.lastTickAt)/TICK_MS)),tick:g.world.tick,faith:g.world.faith,pveLevel:g.pveLevel,
    speed:{mult:g.speedMult,until:g.speedUntil,budget:g.speedBudget},pity:g.pity,defense:g.defense,
    tiles:g.world.tiles.map((t)=>({...t,climate:tileHeat(cfg.sim.terrains.find(d=>d.code===t.terrain)!,climates.get(t.id)!.season),
      fitness:[...climates.get(t.id)!.groups.values()],food:food.get(t.id),used:used.get(t.id)??0,buildingName:buildingPlots(t).map((p)=>BUILDING_NAMES[p.code]).join(", ")||undefined,plots:t.plots??[],building:undefined})),
    species:[...g.world.species.values()].map((s)=>({id:s.id,name:s.name,sexMode:s.sexMode,population:counts.get(s.id)?.count??0,averageLevel:(counts.get(s.id)?.levels??0)/Math.max(1,counts.get(s.id)?.count??0),born:s.born,deaths:s.deaths})),
    materialsPerYear: Object.fromEntries(Array.from(yearlyMaterials(cfg, g.world.individuals), ([code, total]) => [code, total / 100])),
    products:yearlyProducts(cfg,g.world.individuals),
    units,inventory:[...g.world.stash].filter(([,qty])=>qty>0).map(([code,qty])=>({code,qty,name:itemName(code)})),
    souls:g.souls.map((s)=>({id:s.id,name:s.name??g.world.species.get(s.speciesId)?.name,expiresAt:s.expiresAt,speciesId:s.speciesId})),
    quests:questView(g,now),lore:{unlocked:unlockedLore(g.pveLevel),total:LORE_COUNT,chapters:CHAPTERS.map((c)=>({name:c.name,region:c.region,boss:c.boss}))},
    shop:SHOP,buildings:Object.entries(BUILDING_NAMES).map(([code,name])=>({code,name})),
    social:{policy:social.policy,migration:social.migration,groups:social.groups,relations:[...social.relations.values()].sort((a,b)=>b.lastTick-a.lastTick||b.tension-a.tension).slice(0,64),events:social.events.slice(-40).reverse(),relationCount:social.relations.size,
      foodWeb:[...g.world.species.values()].map((sp)=>({speciesId:sp.id,sources:first.has(sp.id)?dietOf(cfg,first.get(sp.id)!.genes).map((d)=>d.source):[]})),
    },
  };
}
export type Snapshot=ReturnType<typeof snapshot>;
export function inspectIndividual(g:PlayerGame,id:number){
  const i=g.world.individuals.find((x)=>x.id===id);
  if(!i)return undefined;
  const active=new Set(effectiveGenes(cfg,i.genes).map((r)=>r.code));
  const tile = g.world.tiles.find(t => t.id === i.tileId) ?? g.world.tiles[0]!;
  return{...i,environmentLoss:environmentDamage(cfg,i,tile,climateOf(tile,g.world.tick)),materials:materialsOf(cfg,i),materialOnRelease:MATERIAL_ON_RELEASE,stats:statsToObject(i.stats),genes:i.genes.map((r)=>({...r,name:cfg.genes.get(r.code)!.name,kind:cfg.genes.get(r.code)!.kind,rarity:cfg.genes.get(r.code)!.rarity,description:cfg.genes.get(r.code)!.desc,active:active.has(r.code)}))};
}
