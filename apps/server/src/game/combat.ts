import { BATTLE_XP_KILL, BATTLE_XP_LOSE, BATTLE_XP_WIN } from "../sim/rules.js";
import { buildingLevel, hasBuilding, levelScale } from "../sim/plots.js";
import { highestRarity, BODY_PLANS, Rng, STAT_INDEX as S, COUNTER_KEYS, buildFighter, effectiveGenes, type Fighter } from "@gameque/shared";
import { config as cfg } from "../config.js";
import { FLAG, addSpecies, emptyTerritory, founder, randomSpeciesTemplate, recalc, xpToNext } from "../sim/index.js";
import { GameError, individual, type BattleSummary, type PlayerGame } from "./model.js";
import { addTile, recordDeath } from "./world.js";
import type { BattleOutcome } from "../tasks/execute.js";
import { activeCodes } from "../sim/effectiveCache.js";
import { CHAPTERS, stageInfo } from "./chapters.js";
import { materialsOf } from "../sim/materials.js";
import { MATERIALS } from "../config.js";
import { PVE_LOOT_BASE, PVE_LOOT_BOSS, PVE_LOOT_STEP } from "../sim/rules.js";

export const MAX_ARMY=10000;
export function army(g:PlayerGame,ids:number[]|undefined,side:0|1):{fighters:Fighter[];appearances:BattleSummary["appearances"]}{
  const chosen=ids?.length?ids:g.defense.length?g.defense:g.world.individuals.filter((i)=>!(i.flags&FLAG.PROTECTED)).slice(0,MAX_ARMY).map((i)=>i.id);
  if(!chosen.length)throw new GameError("Cần ít nhất một cá thể sẵn sàng chiến đấu.");
  if(chosen.length>MAX_ARMY)throw new GameError(`Mỗi phe tối đa ${MAX_ARMY} quân.`);
  const owned=new Map(g.world.individuals.map((i)=>[i.id,i])),counts=new Map<number,number>(),heroes=new Set<number>();
  for(const id of chosen){const i=owned.get(id);if(!i)throw new GameError("Cá thể không thuộc lãnh thổ hoặc đã mất.",404);counts.set(i.speciesId,(counts.get(i.speciesId)??0)+1);if(i.flags&FLAG.HERO)heroes.add(i.speciesId);}
  const tiles=new Map(g.world.tiles.map((t)=>[t.id,t])),morale=new Map(g.world.social?.groups.map((x)=>[`${x.tileId}:${x.speciesId}`,x.morale])??[]);
  const fighters:Fighter[]=[],appearances:BattleSummary["appearances"]=[];
  for(const id of chosen){
    const ind=owned.get(id)!;
    const active=activeCodes(cfg,ind.genes),codes=[...active];
    const stats=Int32Array.from(ind.stats);stats[S.HP]=ind.hp;
    const tile=tiles.get(ind.tileId!);
    if(hasBuilding(tile,"CT011"))stats[S.SOC]!+=levelScale(buildingLevel(tile,"CT011"));
    let socialBonus=0;
    if((counts.get(ind.speciesId)??0)>=5){socialBonus=Math.min(100,Math.floor((morale.get(`${ind.tileId}:${ind.speciesId}`)??0)/10));if(active.has("XH026"))socialBonus+=150;}
    if(active.has("XH030")&&heroes.has(ind.speciesId))socialBonus+=100;
    if(side===1&&active.has("XH038"))socialBonus+=100;
    if(hasBuilding(tile,"CT011"))socialBonus+=50;
    stats[S.ATK]=Math.floor(stats[S.ATK]!*(1000+Math.min(300,socialBonus))/1000);
    if(hasBuilding(tile,"CT017")){stats[S.DEF]!+=300;stats[S.ATK]!+=100;}
    const fighterId=`${side}:${id}`;
    fighters.push(buildFighter(cfg,fighterId,side,codes,stats,codes.find((c)=>BODY_PLANS[c])??"HT039",ind.equip));
    appearances.push({fighterId,id,side,seed:ind.seed,speciesId:ind.speciesId,rarity:highestRarity(codes.map(c=>cfg.genes.get(c)!)),name:ind.name??g.world.species.get(ind.speciesId)!.name,codes:codes.filter((c)=>c==="PT026"||cfg.genes.get(c)!.kind!=="Vô hình"),look:[...ind.look],equip:[...ind.equip]});
  }
  return{fighters,appearances};
}

export function encounter(g:PlayerGame):{fighters:Fighter[];appearances:BattleSummary["appearances"];materials:string[]}{
  const stage=g.pveLevel+1,info=stageInfo(stage),chapter=CHAPTERS[Math.min(info.chapter,CHAPTERS.length)-1]!;
  const rng=new Rng(g.world.seed^Math.imul(stage,0x27d4eb2d));
  const t=emptyTerritory(rng.nextU32());
  // Trùm: ít quân hơn nhưng mỗi con rất trâu và đánh đau; ải thường: bầy đông.
  const count=info.boss?Math.min(400,1+Math.floor(stage/3)):Math.min(2000,2+stage*2);
  const body=chapter.body[(info.inChapter-1)%chapter.body.length]!;
  const tpl=randomSpeciesTemplate(cfg,rng,{diet:"TA001",bodyPlan:body});
  tpl.specialty=stage<4?[]:tpl.specialty.slice(0,Math.min(10,stage));tpl.hidden=[];
  const sp=addSpecies(t,info.enemy,tpl);
  for(let n=0;n<count;n++){
    const i=founder(cfg,t,sp,tpl,rng);i.level=Math.max(1,Math.floor(stage/3));recalc(cfg,sp,i);
    if(stage===1){i.stats[S.HP]=250;i.stats[S.ATK]=80;i.stats[S.DEF]=0;i.stats[S.EVA]=0;}
    if(info.boss&&n===0){i.name=info.enemy;i.stats[S.HP]=i.stats[S.HP]!*(4+info.chapter);i.stats[S.ATK]=i.stats[S.ATK]!*2;i.stats[S.DEF]=i.stats[S.DEF]!*2;}
    else if(info.boss)i.name=`Hộ vệ ${info.enemy}`;
    i.hp=i.stats[S.HP]!;t.individuals.push(i);
  }
  const enemy={...g,world:t,defense:[]} as PlayerGame;
  // Cả bầy cùng một khuôn gene nên lấy vật liệu theo con đầu tiên.
  return{...army(enemy,t.individuals.map((i)=>i.id),1),materials:materialsOf(cfg,t.individuals[0]!)};
}

const LOOT_FALLBACK=[...MATERIALS.keys()].filter((code)=>code!=="VL021");
/** T30: vật liệu rơi khi thắng ải, theo gene của loài địch. Địch không có gene vật liệu thì rơi một loại ngẫu nhiên
 *  (trừ tinh hoa huyền thoại). Số lượng tăng theo ải, trùm gấp ba; tinh hoa huyền thoại chỉ bằng một phần tư. */
export function pveLoot(materials:readonly string[],stage:number,boss:boolean,rng:Rng):[string,number][]{
  const pool=materials.length?[...materials]:[rng.pick(LOOT_FALLBACK)];
  const n=(PVE_LOOT_BASE+Math.floor(stage/PVE_LOOT_STEP))*(boss?PVE_LOOT_BOSS:1);
  return pool.map((code)=>[code,code==="VL021"?Math.max(1,Math.floor(n/4)):n]);
}

/** Áp kết quả chính thức vào quân thật; client chỉ phát lại, không được gửi sát thương. */
export function settleArmy(g:PlayerGame,outcome:BattleOutcome,side:0|1,now:number):number{
  const hp=new Map(outcome.hp),kills=new Map(outcome.kills);
  const dead=new Set<number>();
  for(const i of g.world.individuals){
    const key=`${side}:${i.id}`;
    if(!hp.has(key))continue;
    i.hp=Math.min(i.stats[S.HP]!,hp.get(key)!);
    i.counters[COUNTER_KEYS.indexOf("kills")]!+=kills.get(key)??0;
    if(i.hp<=0){dead.add(i.id);recordDeath(g,i,"battle",now);continue;}
    i.counters[COUNTER_KEYS.indexOf("battlesSurvived")]!++;
    // T29: chiến đấu là nguồn kinh nghiệm thứ hai (cùng với kinh nghiệm theo năm).
    i.xp+=(outcome.winner===side?BATTLE_XP_WIN:BATTLE_XP_LOSE)+BATTLE_XP_KILL*(kills.get(key)??0);
    while(i.xp>=xpToNext(i.level)){i.xp-=xpToNext(i.level);i.level++;recalc(cfg,g.world.species.get(i.speciesId)!,i);}
  }
  g.world.individuals=g.world.individuals.filter((i)=>!dead.has(i.id));
  g.defense=g.defense.filter((id)=>!dead.has(id));
  return dead.size;
}

export function captureTile(winner:PlayerGame,loser:PlayerGame,tileId:number,now:number):void{
  if(loser.world.tiles.length<=1)throw new GameError("Ô cuối cùng được bảo vệ.");
  const tile=loser.world.tiles.find((t)=>t.id===tileId);
  if(!tile)throw new GameError("Ô tranh chấp không còn tồn tại.",409);
  loser.world.tiles=loser.world.tiles.filter((t)=>t.id!==tileId);
  const claimed=addTile(winner,tile.terrain);
  claimed.level=tile.level;claimed.capacity=tile.capacity;claimed.res={...tile.res};claimed.building=undefined;claimed.plots=tile.plots?.map((p)=>({...p}));claimed.buildingState=tile.buildingState?.slice();
  const tiles=[...loser.world.tiles].sort((a,b)=>a.id-b.id);
  const units=[...loser.world.individuals].sort((a,b)=>
    a.stats[S.ATK]!+a.stats[S.HP]!-b.stats[S.ATK]!-b.stats[S.HP]! || a.id-b.id);
  let excess=units.reduce((n,i)=>n+i.stats[S.SIZ]!,0)-tiles.reduce((n,t)=>n+t.capacity,0);
  let cut=0;
  while(excess>0 && cut<units.length)excess-=units[cut++]!.stats[S.SIZ]!;

  // Thử giữ chỗ cũ trước. Nếu chỗ trống phân mảnh, xếp lại từ con lớn nhất.
  const order=units.map((_,i)=>i).sort((a,b)=>units[b]!.stats[S.SIZ]!-units[a]!.stats[S.SIZ]! || b-a);
  function pack(start:number,keep:boolean){
    const free=new Map(tiles.map(t=>[t.id,t.capacity]));
    const moves=new Map<number,number>();
    if(keep)for(let k=start;k<units.length;k++){
      const i=units[k]!;
      if(i.tileId===tileId)continue;
      const left=(free.get(i.tileId!)??0)-i.stats[S.SIZ]!;
      if(left<0)return null;
      free.set(i.tileId!,left);
    }
    for(const k of order){
      if(k<start)continue;
      const i=units[k]!;
      if(keep && i.tileId!==tileId)continue;
      let best:number|undefined, gap=Infinity;
      for(const [id,space] of free){
        const left=space-i.stats[S.SIZ]!;
        if(left>=0 && left<gap){best=id;gap=left;if(!left)break;}
      }
      if(best===undefined)return null;
      moves.set(i.id,best);
      free.set(best,gap);
    }
    return moves;
  }
  let moves=pack(cut,true)??pack(cut,false);
  if(!moves){
    // Tránh xếp lại hàng nghìn lần khi nhiều con không vừa bất kỳ ô nào.
    let high=units.length;
    while(cut<high){
      const mid=Math.floor((cut+high)/2);
      if(pack(mid,false))high=mid;
      else cut=mid+1;
    }
    moves=pack(cut,false)!;
  }
  const removed=new Set<number>();
  for(const i of units.slice(0,cut)){removed.add(i.id);recordDeath(loser,i,"env",now);}
  loser.world.individuals=loser.world.individuals.filter(i=>!removed.has(i.id));
  for(const i of loser.world.individuals)i.tileId=moves.get(i.id)??i.tileId;
  loser.defense=loser.defense.filter(id=>!removed.has(id));
}
