/** Đo lưu/đọc và chụp quần thể thật, dùng PostgreSQL nhúng trong RAM, không đụng dữ liệu người chơi. */
import { performance } from "node:perf_hooks";
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { openDatabase } from "../apps/server/src/db.js";
import { newGame } from "../apps/server/src/game/world.js";
import { saveGame, loadGame } from "../apps/server/src/game/repository.js";
import { snapshot } from "../apps/server/src/game/view.js";
async function main(){
const db=await openDatabase("",":memory:"),id=randomUUID();
const g=newGame(id,"benchmark","Đo quần thể",42,0),base=g.world.individuals[0]!;
g.world.individuals=Array.from({length:20000},(_,n)=>({...base,id:n+1,seed:n+1,genes:base.genes.map((r)=>({...r})),stats:Int32Array.from(base.stats),counters:Int32Array.from(base.counters),look:Int16Array.from(base.look),equip:[]}));g.world.nextId=20001;g.world.tiles[0]!.capacity=10000000;
await db.query("INSERT INTO game_accounts(id,username,display_name,password_hash,created_at) VALUES($1,'benchmark','Benchmark','test-only',0)",[id]);
const start=performance.now();await db.transaction((tx)=>saveGame(tx,g));const saved=performance.now();
const restored=await db.transaction((tx)=>loadGame(tx,id));const loaded=performance.now();
const view=snapshot(restored,0),end=performance.now();
const report={population:restored.world.individuals.length,saveMs:+(saved-start).toFixed(2),loadMs:+(loaded-saved).toFixed(2),viewMs:+(end-loaded).toFixed(2),jsonBytes:Buffer.byteLength(JSON.stringify(view)),mode:db.mode};
writeFileSync(new URL("../docs/benchmarks/game-20000.json",import.meta.url),JSON.stringify(report,null,2)+"\n");console.log(report);await db.close();
}
void main().catch((error)=>{console.error(error);process.exitCode=1;});
