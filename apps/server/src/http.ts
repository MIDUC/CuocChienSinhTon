import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { authenticate, changePassword, deleteAccount, login, tokenHash } from "./auth.js";
import type { Database } from "./db.js";
import type { Executor } from "./tasks/pool.js";
import { GameService } from "./game/service.js";
import { GameError } from "./game/model.js";
import { command, ids, integer, object, uuid } from "./game/validation.js";
import { inspectIndividual } from "./game/view.js";
import { loadGame, json } from "./game/repository.js";
import { config } from "./config.js";
import { TICK_MS } from "@gameque/shared";
import { gzip } from "node:zlib";
import { ClanService } from "./clan/service.js";

interface Options {origins?:string[];secureCookies?:boolean;staticDir?:string;clock?:()=>number;testTools?:boolean;/** Có reverse proxy đứng trước: true lấy địa chỉ cuối trong X-Forwarded-For, hoặc tên đầu mục riêng mà proxy đó luôn tự ghi. */trustProxy?:boolean|string}
/** Mỗi cửa sổ giới hạn hết hạn sau một phút, không giữ địa chỉ khách vô hạn. */
class RateLimit {
  private entries=new Map<string,{count:number;until:number}>();
  allow(key:string,max:number,now:number):boolean{
    if(this.entries.size>10000)for(const[k,v]of this.entries)if(v.until<=now)this.entries.delete(k);
    if(this.entries.size>10000&&!this.entries.has(key))return false;
    const v=this.entries.get(key);if(!v||v.until<=now){this.entries.set(key,{count:1,until:now+60000});return true;}return ++v.count<=max;
  }
}
async function readBody(req:IncomingMessage):Promise<unknown>{
  if(!req.headers["content-type"]?.startsWith("application/json"))throw new GameError("Cần gửi dữ liệu JSON.",415);
  const chunks:Buffer[]=[];let size=0;
  for await(const chunk of req){size+=chunk.length;if(size>256*1024)throw new GameError("Yêu cầu quá lớn.",413);chunks.push(chunk);}
  try{return JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{throw new GameError("Dữ liệu JSON không hợp lệ.");}
}
function token(req:IncomingMessage):string|undefined{
  const bearer=req.headers.authorization;if(bearer?.startsWith("Bearer "))return bearer.slice(7);
  return req.headers.cookie?.split(";").map((c)=>c.trim()).find((c)=>c.startsWith("game_session="))?.slice(13);
}
export function gameServer(db:Database,executor:Executor,opt:Options={}){
  const service=new GameService(db,executor),clans=new ClanService(db,executor),limit=new RateLimit(),clock=opt.clock??Date.now;
  const origins=new Set(opt.origins??["http://localhost:5173","http://127.0.0.1:5173","capacitor://localhost","http://localhost","https://localhost"]);
  const cookie=(value:string,age=604800)=>`game_session=${value}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${age}${opt.secureCookies?"; Secure":""}`;
  const server=createServer(async(req,res)=>{
    const send=(status:number,value:unknown)=>{res.statusCode=status;res.setHeader("content-type","application/json; charset=utf-8");const body=json(value);if(body.length>16384&&/\bgzip\b/.test(req.headers["accept-encoding"]??"")){gzip(body,{level:3},(error,data)=>{if(res.destroyed)return;if(error){res.end(body);return;}res.setHeader("content-encoding","gzip");res.setHeader("vary",origin?"Origin, Accept-Encoding":"Accept-Encoding");res.end(data);});}else res.end(body);};
    res.setHeader("x-content-type-options","nosniff");res.setHeader("referrer-policy","same-origin");res.setHeader("cache-control","no-store");
    const origin=req.headers.origin;
    // Trang do chính máy chủ này phục vụ thì luôn được phép; trình duyệt không cho trang khác giả Host hay Origin.
    if(origin){if(!origins.has(origin)&&origin.replace(/^https?:\/\//,"")!==req.headers.host){send(403,{error:"Nguồn truy cập chưa được cho phép."});return;}res.setHeader("access-control-allow-origin",origin);res.setHeader("access-control-allow-credentials","true");res.setHeader("vary","Origin");}
    if(req.method==="OPTIONS"){res.setHeader("access-control-allow-methods","GET, POST, OPTIONS");res.setHeader("access-control-allow-headers","Content-Type, Authorization, X-Game-Native, If-None-Match");res.statusCode=204;res.end();return;}
    res.setHeader("access-control-expose-headers","ETag");
    try{
      const path=new URL(req.url??"/","http://game.local").pathname,now=clock();
      if(path==="/health"&&req.method==="GET"){await db.query("SELECT 1");send(200,{ok:true,genes:config.genes.size,tickMs:TICK_MS,database:db.mode});return;}
      if(!path.startsWith("/api/")){if(opt.staticDir&&req.method==="GET"&&await serveStatic(path,res,opt.staticDir))return;throw new GameError("Không tìm thấy địa chỉ.",404);}
      if(req.method!=="GET"&&req.method!=="POST")throw new GameError("Phương thức không được hỗ trợ.",405);
      if(req.method==="POST"&&!origin&&!req.headers.authorization&&req.headers.cookie&&req.headers["x-game-native"]!=="1")throw new GameError("Thiếu nguồn xác nhận yêu cầu.",403);
      // Proxy ghi địa chỉ nó thấy vào cuối; phần đứng trước do khách tự gửi nên không tin.
      const ip=(opt.trustProxy?String(req.headers[opt.trustProxy===true?"x-forwarded-for":opt.trustProxy]??"").split(",").at(-1)!.trim():"")||req.socket.remoteAddress||"unknown";
      if(path==="/api/auth/register"||path==="/api/auth/login"){
        if(req.method!=="POST")throw new GameError("Cần dùng POST.",405);
        const input=object(await readBody(req)),slow=path.endsWith("login")&&!limit.allow(`login:${String(input.username).slice(0,24).toLowerCase()}`,10,now);
        // Nhiều máy ở Việt Nam dùng chung một địa chỉ, nên giới hạn theo địa chỉ rộng hơn theo tên.
        if(slow||!limit.allow(`auth:${ip}`,30,now))throw new GameError("Bạn thử quá nhiều lần. Vui lòng chờ một phút.",429);
        const world=input.world===true,session=path.endsWith("register")?await service.register(input,now,world):await login(db,input,now);
        res.setHeader("set-cookie",cookie(session.token));send(200,{expiresAt:session.expiresAt,token:req.headers["x-game-native"]==="1"?session.token:undefined,state:world?await service.state(session.id,now):undefined});return;
      }
      const id=await authenticate(db,token(req),now);
      if(!limit.allow(`api:${id}`,180,now))throw new GameError("Thao tác quá nhanh. Vui lòng chờ một phút.",429);
      if(path==="/api/state"&&req.method==="GET"){
        const row=(await db.query("SELECT version,last_tick_at FROM game_worlds WHERE account_id=$1",[id])).rows[0];
        const tag=`"${id}-${row?.version}"`;
        if(row&&req.headers["if-none-match"]===tag&&now-Number(row.last_tick_at)<TICK_MS){res.statusCode=304;res.setHeader("etag",tag);res.end();return;}
        const state=await service.state(id,now);res.setHeader("etag",`"${id}-${state.version}"`);send(200,state);return;
      }
      if(path==="/api/clan"&&req.method==="GET"){send(200,{clan:await clans.state(id,now),testTools:!!opt.testTools});return;}
      if(path==="/api/clan/market"&&req.method==="GET"){send(200,await clans.market(id,now));return;}
      if(path==="/api/clan/world"&&req.method==="GET"){send(200,await clans.world(id,new URL(req.url??"/","http://x").searchParams.get("board"),now));return;}
      if(path==="/api/clan/people"&&req.method==="GET"){send(200,await clans.people(id,new URL(req.url??"/","http://x").searchParams,now));return;}
      if(path.startsWith("/api/clan/person/")&&req.method==="GET"){send(200,{person:await clans.person(id,path.slice(17),now)});return;}
      if(path==="/api/catalog"&&req.method==="GET"){send(200,{terrains:config.sim.terrains,slots:config.sim.slots,genes:[...config.genes.values()].map(({code,name,desc,rarity,kind})=>({code,name,desc,rarity,kind})),equipment:[...config.equipment.values()]});return;}
      if(path==="/api/leaderboard"&&req.method==="GET"){send(200,await service.leaderboard());return;}
      if(path==="/api/challenges"&&req.method==="GET"){send(200,await service.challenges(id));return;}
      if(path==="/api/battles"&&req.method==="GET"){send(200,await service.history(id));return;}
      if(path.startsWith("/api/battles/")&&req.method==="GET"){send(200,await service.battle(id,uuid(path.slice(13))));return;}
      if(path.startsWith("/api/units/")&&req.method==="GET"){
        const n=integer(Number(path.slice(11))),g=await db.transaction((tx)=>loadGame(tx,id)),unit=inspectIndividual(g,n);if(!unit)throw new GameError("Không tìm thấy cá thể.",404);send(200,unit);return;
      }
      if(req.method!=="POST")throw new GameError("Không tìm thấy địa chỉ.",404);
      const input=object(await readBody(req));
      if(path==="/api/auth/logout"){await db.query("DELETE FROM game_sessions WHERE token_hash=$1",[tokenHash(token(req)!)]);res.setHeader("set-cookie",cookie("",0));send(200,{ok:true});return;}
      if(path==="/api/auth/password"||path==="/api/auth/delete"){
        if(!limit.allow(`secret:${id}`,5,now))throw new GameError("Bạn thử quá nhiều lần. Vui lòng chờ một phút.",429);
        if(path.endsWith("password"))await changePassword(db,id,token(req)!,input);else{await deleteAccount(db,id,input);res.setHeader("set-cookie",cookie("",0));}
        send(200,{ok:true});return;
      }
      if(path==="/api/clan"){send(200,{clan:await clans.create(id,input,now)});return;}
      if(path==="/api/clan/act"){send(200,await clans.act(id,uuid(input.requestId),input.action,now));return;}
      if(path==="/api/clan/market"){send(200,await clans.deal(id,uuid(input.requestId),input.action,now));return;}
      if(path==="/api/clan/scout"){send(200,{setup:await clans.scout(id,input,now)});return;}
      if(path==="/api/clan/seen"){send(200,{clan:await clans.seen(id,input,now)});return;}
      if(path==="/api/clan/skip"&&opt.testTools){send(200,{clan:await clans.skip(id,uuid(input.requestId),input,now)});return;}
      if(path==="/api/command"){send(200,await service.transact(id,uuid(input.requestId),command(input.command),now));return;}
      if(path==="/api/pve"){send(200,await service.pve(id,uuid(input.requestId),input.ids===undefined?undefined:ids(input.ids),now));return;}
      if(path==="/api/challenges"){send(200,await service.challenge(id,uuid(input.defender),uuid(input.requestId),now));return;}
      if(path.startsWith("/api/challenges/")){if(input.decision!=="accept"&&input.decision!=="decline")throw new GameError("Chọn đồng ý hoặc từ chối.");send(200,await service.answer(id,uuid(path.slice(16)),input.decision,now));return;}
      throw new GameError("Không tìm thấy địa chỉ.",404);
    }catch(error){if(error instanceof GameError){send(error.status,{error:error.message});return;}const e=error as Error&{code?:string};if(limit.allow(`error:${e.code??e.name}`,1,clock()))console.error("Lỗi xử lý game:",{code:e.code,message:e.message});send(500,{error:"Không xử lý được yêu cầu. Tiến trình đã lưu được giữ nguyên."});}
  });
  server.requestTimeout=15000;server.headersTimeout=10000;server.keepAliveTimeout=5000;
  return {server,service,clans};
}
async function serveStatic(path:string,res:ServerResponse,dir:string):Promise<boolean>{
  const root=resolve(dir),target=resolve(root,"."+decodeURIComponent(path));
  if(target!==root&&!target.startsWith(root+sep))throw new GameError("Đường dẫn không hợp lệ.",400);
  let file=target;try{if(!(await stat(file)).isFile())file=resolve(root,"index.html");}catch{file=resolve(root,"index.html");}
  try{await stat(file);}catch{return false;}
  const mime:Record<string,string>={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".webmanifest":"application/manifest+json",".json":"application/json",".webp":"image/webp",".jpg":"image/jpeg",".jpeg":"image/jpeg",".gif":"image/gif",".ico":"image/x-icon",".woff2":"font/woff2",".mp3":"audio/mpeg",".ogg":"audio/ogg",".wasm":"application/wasm"};
  res.setHeader("content-type",mime[extname(file)]??"application/octet-stream");res.setHeader("cache-control",file.includes(`${sep}assets${sep}`)?"public,max-age=31536000,immutable":"no-cache");
  createReadStream(file).pipe(res);return true;
}
