import { actionRng, type Clan } from "./clan.js";
import { weighted } from "./people.js";
import { addHero, type Prize } from "./gacha.js";
import { GameError } from "../game/model.js";
import { HERO_PERMILLE } from "./rules.js";
import { SLOTS } from "./gear.js";

export const COST = [120, 40] as const;
export const GUARANTEE = [10, 5] as const;
export type Summon = {type:"summon"; pool:0|1; times:1|5};
export function price(pool:0|1,times:number,draws:number){
  return (times - (draws===0 ? 1 : 0))*COST[pool];
}
export function summon(t:Clan,{pool,times}:Summon):Prize[][] {
  if ((pool!==0 && pool!==1) || (times!==1 && times!==5)) throw new GameError("Lượt triệu hồi không hợp lệ.");
  const {draws,dry}=t.extra;
  const cost=price(pool,times,draws[pool]!);
  if (t.gold<cost) throw new GameError("Chưa đủ vàng để triệu hồi.");
  t.gold-=cost;
  const result:Prize[][]=[];
  for(let i=0;i<times;i++){
    const rng=actionRng(t), due=dry[pool]!+1>=GUARANTEE[pool];
    draws[pool]!++;
    if(pool===0){
      const grade=Math.max(due?2:0,weighted(rng,HERO_PERMILLE));
      const p=addHero(t,rng,grade);
      dry[0]=grade>=2?0:dry[0]!+1;
      result.push([{kind:"hero",id:p.id,grade}]);
    }else{
      const fine=due||rng.int(100)<20;
      const code=rng.int(SLOTS.length)*2+(fine?2:1);
      t.gear[code-1]!++;
      dry[1]=fine?0:dry[1]!+1;
      result.push([{kind:"gear",code}]);
    }
  }
  return result;
}
