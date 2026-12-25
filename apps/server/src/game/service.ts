import { hasBuilding } from "../sim/plots.js";
import { randomBytes, randomUUID } from "node:crypto";
import { Rng, STAT_INDEX as S, type Fighter } from "@gameque/shared";
import type { Database, Sql } from "../db.js";
import { credentials, createSession, passwordHash } from "../auth.js";
import type { Executor } from "../tasks/pool.js";
import type { BattleOutcome } from "../tasks/execute.js";
import { GameError, type PlayerGame, type BattleSummary, type GameCommand } from "./model.js";
import { json, loadGame, saveGame } from "./repository.js";
import { addTile, newGame } from "./world.js";
import { army, captureTile, encounter, pveLoot, settleArmy } from "./combat.js";
import { grant, itemName, spend } from "./economy.js";
import { CHAPTERS, stageInfo, unlockedLore } from "./chapters.js";
import { bump, syncQuestDay } from "./quests.js";
import type { Snapshot } from "./view.js";

export class GameService{
  constructor(readonly db:Database,readonly executor:Executor){}
  /** `world`: tạo luôn lãnh thổ của bản sinh vật cũ. Người chơi bộ lạc không cần, vào `?sinh-vat` thì tạo sau. */
  async register(input:unknown,now:number,world=true){
    const data=credentials(input),hash=await passwordHash(data.password),id=randomUUID(),seed=randomBytes(4).readUInt32LE();
    return this.db.transaction(async(tx)=>{
      try{await tx.query("INSERT INTO game_accounts(id,username,display_name,password_hash,created_at) VALUES($1,$2,$3,$4,$5)",[id,data.username,data.name,hash,now]);}
      catch(error){if((error as {code?:string}).code==="23505")throw new GameError("Tên đăng nhập đã được sử dụng.",409);throw error;}
      if(world)await saveGame(tx,newGame(id,data.username,data.name,seed,now));
      return{id,...await createSession(tx,id,now)};
    });
  }
  private async advance(g:PlayerGame,now:number):Promise<{game:PlayerGame;ticks:number}>{return this.executor.run({type:"advance",game:g,now});}
  async state(id:string,now:number):Promise<Snapshot>{
    if(!(await this.db.query("SELECT 1 FROM game_worlds WHERE account_id=$1",[id])).rows.length)await this.db.transaction(async(tx)=>{
      const a=(await tx.query("SELECT username,display_name FROM game_accounts WHERE id=$1 FOR UPDATE",[id])).rows[0];
      if(a&&!(await tx.query("SELECT 1 FROM game_worlds WHERE account_id=$1",[id])).rows.length)await saveGame(tx,newGame(id,a.username,a.display_name,randomBytes(4).readUInt32LE(),now));
    });
    const g=await this.db.transaction(async(tx)=>{let g=await loadGame(tx,id);const result=await this.advance(g,now);g=result.game;const newDay=syncQuestDay(g,now);if(result.ticks||newDay)await saveGame(tx,g);return g;});
    return this.executor.run({type:"view",game:g,now});
  }
  async transact(id:string,key:string,c:GameCommand,now:number){
    const result=await this.db.transaction(async(tx)=>{
      let g=await loadGame(tx,id);
      const inserted=await tx.query("INSERT INTO game_commands(account_id,id,created_at) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id",[id,key,now]);
      if(!inserted.rows.length)return{g,message:"Yêu cầu này đã được áp dụng.",duplicate:true};
      const outcome=await this.executor.run<{game:PlayerGame;result:{message:string;reward?:unknown}}>({type:"command",game:g,command:c,now});
      g=outcome.game;await saveGame(tx,g);
      return{g,...outcome.result,duplicate:false};
    });
    return{message:result.message,reward:"reward"in result?result.reward:undefined,duplicate:result.duplicate,state:await this.executor.run<Snapshot>({type:"view",game:result.g,now})};
  }
  async pve(id:string,key:string,chosen:number[]|undefined,now:number){
    const result=await this.db.transaction(async(tx)=>{
      let g=await loadGame(tx,id);
      const inserted=await tx.query("INSERT INTO game_commands(account_id,id,created_at) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id",[id,key,now]);
      if(!inserted.rows.length)return{g,message:"Trận này đã được xử lý.",duplicate:true,battleId:undefined};
      g=(await this.advance(g,now)).game;
      const a=army(g,chosen,0),b=encounter(g),seed=(g.world.seed^Math.imul(g.version+g.pveLevel+1,0x9e3779b1))>>>0;
      const fighters=[...a.fighters,...b.fighters];
      const outcome=await this.executor.run<BattleOutcome>({type:"battle",seed,fighters});
      const losses=settleArmy(g,outcome,0,now);
      const info=stageInfo(g.pveLevel+1),chapter=CHAPTERS[Math.min(info.chapter,CHAPTERS.length)-1]!;
      const reward={faith:outcome.winner===0?(50+g.pveLevel*20)*100*(info.boss?3:1):0,tile:undefined as string|undefined,lore:undefined as string|undefined,boss:info.boss,loot:[] as [string,number][]};
      bump(g,"pveFight");
      if(outcome.winner===0){
        g.world.faith+=reward.faith;g.xp+=(40+g.pveLevel*5)*(info.boss?2:1);g.pveLevel++;bump(g,"pveWin");
        if(g.world.tiles.length<256){const rng=new Rng(seed^0xabcd);reward.tile=rng.pick(chapter.terrain);const tile=addTile(g,reward.tile);if(info.boss){tile.level=3;tile.capacity*=2;}}
        if(g.pveLevel%3===0)grant(g,"CHALLENGE");
        if(info.boss){grant(g,"DNA",5);grant(g,"SPEED72");}
        reward.loot=pveLoot(b.materials,info.stage,info.boss,new Rng(seed^0x10071));for(const[code,n]of reward.loot)grant(g,code,n);
        reward.lore=unlockedLore(g.pveLevel).length===g.pveLevel?unlockedLore(g.pveLevel).at(-1):undefined;
      }
      const battleId=randomUUID();
      const summary:BattleSummary={winner:outcome.winner,fighters,casualties:[losses,new Map(outcome.hp).size?outcome.hp.filter(([fid,hp])=>fid.startsWith("1:")&&hp===0).length:0],rewards:reward,eventCount:outcome.events,appearances:[...a.appearances,...b.appearances]};
      await this.storeBattle(tx,battleId,id,undefined,"pve",seed,summary,now);
      await saveGame(tx,g);
      return{g,battleId,message:outcome.winner===0?`${info.boss?`Đã hạ ${info.enemy}! `:""}Thắng ải ${info.chapter}-${info.inChapter}, nhận ${reward.faith/100} điểm tín ngưỡng và ô đất mới.${reward.loot.length?` Thu được ${reward.loot.map(([c,n])=>`${n} ${itemName(c)}`).join(", ")}.`:""}${reward.lore?` Mở được ${reward.lore.split(":")[0]}.`:""}`:outcome.winner===null?"Trận đấu kết thúc hòa.":"Đội hình đã thua. Cá thể sống sót trở về lãnh thổ.",duplicate:false};
    });
    return{message:result.message,battleId:result.battleId,duplicate:result.duplicate,state:await this.executor.run<Snapshot>({type:"view",game:result.g,now})};
  }
  private async storeBattle(tx:Sql,id:string,owner:string,opponent:string|undefined,kind:string,seed:number,summary:BattleSummary,now:number):Promise<void>{
    await tx.query("INSERT INTO game_battles(id,account_id,opponent_id,kind,seed,summary,created_at) VALUES($1,$2,$3,$4,$5,$6,$7)",[id,owner,opponent??null,kind,seed,json({...summary,tactical:true}),now]);
  }
  async battle(id:string,battleId:string){const{rows}=await this.db.query("SELECT id,kind,seed,summary,created_at FROM game_battles WHERE id=$1 AND (account_id=$2 OR opponent_id=$2)",[battleId,id]);if(!rows[0])throw new GameError("Không tìm thấy trận thuộc tài khoản này.",404);return rows[0];}
  async history(id:string){return(await this.db.query("SELECT id,kind,seed,summary->'winner' AS winner,summary->'casualties' AS casualties,created_at FROM game_battles WHERE account_id=$1 OR opponent_id=$1 ORDER BY created_at DESC LIMIT 20",[id])).rows;}
  async leaderboard(){return(await this.db.query(`SELECT a.id,a.display_name AS name,w.player_level AS level,w.pve_level,
    (SELECT count(*)::int FROM game_individuals i WHERE i.account_id=a.id) AS population,
    (SELECT count(*)::int FROM game_tiles t WHERE t.account_id=a.id) AS tiles
    FROM game_accounts a JOIN game_worlds w ON w.account_id=a.id ORDER BY w.pve_level DESC,w.player_level DESC,a.created_at LIMIT 30`)).rows;}
  async challenges(id:string){return(await this.db.query(`SELECT c.*,a.display_name AS challenger_name,b.display_name AS defender_name FROM game_challenges c
    JOIN game_accounts a ON a.id=c.challenger JOIN game_accounts b ON b.id=c.defender
    WHERE c.challenger=$1 OR c.defender=$1 ORDER BY c.created_at DESC LIMIT 30`,[id])).rows;}
  async challenge(id:string,defender:string,key:string,now:number){
    if(id===defender)throw new GameError("Không thể thách đấu chính mình.");
    return this.db.transaction(async(tx)=>{
      const g=await loadGame(tx,id);
      const duplicate=await tx.query("INSERT INTO game_commands(account_id,id,created_at) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id",[id,key,now]);
      if(!duplicate.rows.length)return{message:"Lời thách đấu đã được gửi."};
      const pending=await tx.query("SELECT id FROM game_challenges WHERE challenger=$1 AND defender=$2 AND status='pending'",[id,defender]);
      if(pending.rows.length)throw new GameError("Đã có lời thách đấu đang chờ với người chơi này.",409);
      const target=await loadGame(tx,defender,false);
      if(target.world.tiles.length<=1)throw new GameError("Ô cuối cùng của đối thủ được bảo vệ.");
      spend(g,"CHALLENGE");const challengeId=randomUUID();
      await tx.query("INSERT INTO game_challenges(id,challenger,defender,created_at,expires_at) VALUES($1,$2,$3,$4,$5)",[challengeId,id,defender,now,now+86400000]);
      await saveGame(tx,g);return{message:"Đã gửi lời thách đấu. Vé được hoàn nếu đối thủ từ chối hoặc hết 24 giờ.",id:challengeId};
    });
  }
  async answer(id:string,challengeId:string,decision:"accept"|"decline",now:number){
    return this.db.transaction(async(tx)=>{
      const{rows}=await tx.query("SELECT * FROM game_challenges WHERE id=$1 FOR UPDATE",[challengeId]);const c=rows[0];
      if(!c||c.defender!==id)throw new GameError("Lời thách đấu không thuộc tài khoản này.",404);
      if(c.status!=="pending")return{message:"Lời thách đấu đã được xử lý.",battleId:c.battle_id};
      const players=new Map<string,PlayerGame>();
      for(const playerId of [c.challenger,c.defender].sort())players.set(playerId,await loadGame(tx,playerId));
      let a=players.get(c.challenger)!,b=players.get(c.defender)!;
      if(decision==="decline"||Number(c.expires_at)<=now||b.world.tiles.length<=1){
        grant(a,"CHALLENGE");await saveGame(tx,a);await tx.query("UPDATE game_challenges SET status=$2 WHERE id=$1",[challengeId,Number(c.expires_at)<=now?"expired":"declined"]);
        return{message:"Đã đóng lời thách đấu và hoàn vé cho người gửi."};
      }
      a=(await this.advance(a,now)).game;b=(await this.advance(b,now)).game;
      const aa=army(a,undefined,0),bb=army(b,undefined,1),fighters=[...aa.fighters,...bb.fighters],seed=(a.world.seed^b.world.seed^Math.imul(a.version+b.version+1,0x9e3779b1))>>>0;
      if(b.world.tiles.some((t)=>hasBuilding(t,"CT015")))for(const f of aa.fighters)f.stats[S.HP]=Math.max(100,f.stats[S.HP]!-Math.max(0,200-f.stats[S.RES]!));
      const outcome=await this.executor.run<BattleOutcome>({type:"battle",seed,fighters});
      const casualties:[number,number]=[settleArmy(a,outcome,0,now),settleArmy(b,outcome,1,now)];
      const reward=outcome.winner===0?10000:outcome.winner===1?5000:0;
      // Lấy danh sách hiện tại, bỏ qua ô đặt trước của lời mời cũ.
      const lost=outcome.winner===0 ? new Rng(seed).pick([...b.world.tiles].sort((x,y)=>x.id-y.id)).id : null;
      if(lost!==null){captureTile(a,b,lost,now);a.world.faith+=reward;a.xp+=50;bump(a,"pvpWin");}else if(outcome.winner===1){b.world.faith+=reward;b.xp+=30;bump(b,"pvpWin");}
      for(const tile of b.world.tiles)if(hasBuilding(tile,"CT017"))tile.plots=tile.plots?.filter((p)=>p.code!=="CT017");
      const battleId=randomUUID();
      await this.storeBattle(tx,battleId,a.id,b.id,"pvp",seed,{winner:outcome.winner,fighters,casualties,rewards:{faith:reward},eventCount:outcome.events,appearances:[...aa.appearances,...bb.appearances]},now);
      await saveGame(tx,a);await saveGame(tx,b);
      await tx.query("UPDATE game_challenges SET status='done',battle_id=$2,tile_id=$3 WHERE id=$1",[challengeId,battleId,lost]);
      return{message:"Trận thách đấu đã hoàn tất. Kết quả và lãnh thổ được lưu đồng thời.",battleId};
    });
  }
  async expire(now:number):Promise<void>{
    const pending=(await this.db.query("SELECT id FROM game_challenges WHERE status='pending' AND expires_at<=$1 ORDER BY expires_at LIMIT 30",[now])).rows;
    for(const item of pending)await this.db.transaction(async(tx)=>{
      const{rows}=await tx.query("SELECT * FROM game_challenges WHERE id=$1 AND status='pending' FOR UPDATE",[item.id]);const c=rows[0];if(!c)return;
      const g=await loadGame(tx,c.challenger);grant(g,"CHALLENGE");await saveGame(tx,g);await tx.query("UPDATE game_challenges SET status='expired' WHERE id=$1",[item.id]);
    });
    await this.db.query("DELETE FROM game_sessions WHERE expires_at<=$1",[now]);
    // Mã yêu cầu chỉ để chống gửi lại; giữ 3 ngày là đủ.
    await this.db.query("DELETE FROM game_commands WHERE created_at<$1",[now-3*86400000]);
  }
}
