import { fileURLToPath } from "node:url";
import { openDatabase } from "./db.js";
import { TaskPool } from "./tasks/pool.js";
import { gameServer } from "./http.js";
import { loadEnvFile } from "node:process";

try{loadEnvFile(fileURLToPath(new URL("../../../.env",import.meta.url)));}catch(error){if((error as NodeJS.ErrnoException).code!=="ENOENT")throw error;}

const db=await openDatabase(),pool=new TaskPool(Number(process.env.GAME_WORKERS??2));
const {server,service}=gameServer(db,pool,{
  origins:process.env.ALLOWED_ORIGINS?.split(",").map((s)=>s.trim()).filter(Boolean),
  testTools:process.env.NODE_ENV!=="production",
  secureCookies:process.env.NODE_ENV==="production",
  staticDir:fileURLToPath(new URL("../../client/dist",import.meta.url)),
});
const port=Number(process.env.PORT??3000);
server.listen(port,process.env.HOST??"127.0.0.1",()=>console.log(`GameQue http://localhost:${port} · ${db.mode}`));
let cleaning=false;
const timer=setInterval(()=>{if(cleaning)return;cleaning=true;void service.expire(Date.now()).catch((error)=>console.error("Lỗi dọn phiên:",error)).finally(()=>{cleaning=false;});},60000);timer.unref();
let closing=false;
async function close(){if(closing)return;closing=true;clearInterval(timer);const drained=new Promise<void>((resolve)=>server.close(()=>resolve()));await pool.close();await drained;await db.close();}
process.once("SIGINT",()=>void close());process.once("SIGTERM",()=>void close());
