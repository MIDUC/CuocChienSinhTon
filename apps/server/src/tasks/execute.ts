import { hasBuilding } from "../sim/plots.js";
import { battleTurns, STAT_INDEX as S, type Fighter } from "@gameque/shared";
import { catchUpGame } from "../game/world.js";
import { applyCommand } from "../game/economy.js";
import type { GameCommand, PlayerGame } from "../game/model.js";
import { snapshot } from "../game/view.js";
import { army, settleArmy } from "../game/combat.js";
import { individual, GameError } from "../game/model.js";
import { charge } from "../game/economy.js";
import { decode, encode } from "../clan/codec.js";
import { npcTurn } from "../clan/bot.js";
import { catchUp } from "../clan/play.js";

export type Task =
  | {type:"advance";game:PlayerGame;now:number}
  | {type:"command";game:PlayerGame;command:GameCommand;now:number}
  | {type:"view";game:PlayerGame;now:number}
  | {type:"clan";state:Uint8Array;lastYearAt:number;now:number}
  | {type:"npc";state:Uint8Array;lastYearAt:number;pace:number;now:number}
  | {type:"battle";seed:number;fighters:Fighter[]};
export interface BattleOutcome {winner:0|1|null;hp:[string,number][];kills:[string,number][];events:number}

export async function execute(task:Task):Promise<unknown>{
  if(task.type==="view")return snapshot(task.game,task.now);
  if(task.type==="clan"){const s={...decode(task.state),name:"",version:0,lastYearAt:task.lastYearAt},years=catchUp(s,task.now);return{state:encode(s.clan,s.report),lastYearAt:s.lastYearAt,years};}
  if(task.type==="npc"){const s={...decode(task.state),name:"",version:0,lastYearAt:task.lastYearAt},turn=npcTurn(s,task.pace,task.now);return{state:encode(s.clan,s.report),lastYearAt:s.lastYearAt,turn};}
  if(task.type==="advance"){const ticks=await catchUpGame(task.game,task.now);return{game:task.game,ticks};}
  if(task.type==="command"){
    const ticks=await catchUpGame(task.game,task.now),g=task.game,c=task.command;
    if(c.type==="use"&&c.code==="TRAIN"){
      const tile=g.world.tiles.find((t)=>t.id===c.tileId),a=individual(g,c.id??0),b=individual(g,c.otherId??0);
      if(!tile||!hasBuilding(tile,"CT009")||a===b||a.tileId!==tile.id||b.tileId!==tile.id)throw new GameError("Chọn hai cá thể trên ô Đấu Trường.");
      charge(g,10);
      const fighters=[...army(g,[a.id],0).fighters,...army(g,[b.id],1).fighters];
      const result=await execute({type:"battle",fighters,seed:g.world.seed^g.version}) as BattleOutcome;
      const deaths=settleArmy(g,result,0,task.now)+settleArmy(g,result,1,task.now);
      return{game:g,ticks,result:{message:`Đánh tập hoàn tất, nhận kinh nghiệm; ${deaths} cá thể đã mất.`}};
    }
    const result=applyCommand(g,c,task.now);return{game:g,ticks,result};
  }
  const hp=new Map(task.fighters.map((f)=>[f.id,f.stats[S.HP]!]));
  const kills=new Map<string,number>();
  const stream=battleTurns(task.seed,task.fighters);
  let events=0;
  for(;;){
    const next=stream.next();
    if(next.done)return{winner:next.value.winner,hp:[...hp],kills:[...kills],events} satisfies BattleOutcome;
    for(const event of next.value.events){
      events++;
      if(event.kind!=="mount")hp.set(event.target,event.targetHp);
      if(event.targetHp===0&&event.damage>0&&event.attacker!==event.target)kills.set(event.attacker,(kills.get(event.attacker)??0)+1);
    }
  }
}
