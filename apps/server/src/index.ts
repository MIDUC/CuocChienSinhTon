import { fileURLToPath } from "node:url";
import { openDatabase } from "./db.js";
import { TaskPool } from "./tasks/pool.js";
import { gameServer } from "./http.js";
import { NpcService } from "./clan/world-service.js";
import { loadEnvFile } from "node:process";

try{loadEnvFile(fileURLToPath(new URL("../../../.env",import.meta.url)));}catch(error){if((error as NodeJS.ErrnoException).code!=="ENOENT")throw error;}

const db=await openDatabase(),pool=new TaskPool(Number(process.env.GAME_WORKERS??2));
const {server,service}=gameServer(db,pool,{
  origins:(process.env.ALLOWED_ORIGINS||(process.env.RENDER_EXTERNAL_URL&&`${process.env.RENDER_EXTERNAL_URL},capacitor://localhost,https://localhost`)||undefined)?.split(",").map((s)=>s.trim()).filter(Boolean),
  testTools:process.env.NODE_ENV!=="production",
  secureCookies:process.env.NODE_ENV==="production",
  trustProxy:process.env.TRUST_PROXY==="1"||process.env.TRUST_PROXY?.toLowerCase(),
  staticDir:fileURLToPath(new URL("../../client/dist",import.meta.url)),
});
const port=Number(process.env.PORT??3000);
server.listen(port,process.env.HOST??"127.0.0.1",()=>console.log(`GameQue http://localhost:${port} · ${db.mode}`));
let cleaning=false;
const timer=setInterval(()=>{if(cleaning)return;cleaning=true;void service.expire(Date.now()).catch((error)=>console.error("Lỗi dọn phiên:",error)).finally(()=>{cleaning=false;});},60000);timer.unref();
let closing=false;
// Bộ lạc máy: 15 giây xem một lần, mỗi lần làm nhiều nhất 10 giây ở một luồng tính. NPC_CLANS=0 để tắt và dọn hết.
const npcs=new NpcService(db,pool,Math.min(5000,Math.max(0,Math.floor(Number(process.env.NPC_CLANS??60))||0)),Number(process.env.NPC_START_DAYS)||undefined);let playing:Promise<unknown>|undefined;
const npcTimer=setInterval(()=>{if(playing||closing)return;playing=npcs.run(Date.now,10000,()=>closing).catch((error)=>{if(!closing)console.error("Lỗi bộ lạc máy:",error);}).finally(()=>{playing=undefined;});},15000);npcTimer.unref();
async function close(){if(closing)return;closing=true;clearInterval(timer);clearInterval(npcTimer);const drained=new Promise<void>((resolve)=>server.close(()=>resolve()));await pool.close();await playing;await drained;await db.close();}
process.once("SIGINT",()=>void close());process.once("SIGTERM",()=>void close());
