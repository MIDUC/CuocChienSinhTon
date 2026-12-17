import { Capacitor } from "@capacitor/core";
import type { Snapshot } from "../../server/src/game/view.js";
import type { GameCommand } from "../../server/src/game/model.js";
export type { Snapshot, GameCommand };
export const native=Capacitor.isNativePlatform();
export const apiBase=()=>((import.meta.env.VITE_API_URL as string|undefined)||(native?localStorage.getItem("game-server")??"":"")).replace(/\/$/,"");
let nativeToken=native?localStorage.getItem("game-session")??"":"";
let lastSnapshot:Snapshot|undefined;
let serverEpoch=0;
export function setApiServer(origin:string):void{if(origin!==apiBase()){serverEpoch++;nativeToken="";lastSnapshot=undefined;localStorage.removeItem("game-session");}localStorage.setItem("game-server",origin);}
export class ApiError extends Error {constructor(message:string,readonly status:number){super(message);}}
export async function api<T=any>(path:string,body?:unknown):Promise<T>{
  const epoch=serverEpoch;
  const headers:Record<string,string>={};
  if(path==="/state"&&lastSnapshot)headers["If-None-Match"]=`"${lastSnapshot.player.id}-${lastSnapshot.version}"`;
  if(body!==undefined)headers["Content-Type"]="application/json";
  if(native){headers["X-Game-Native"]="1";if(nativeToken)headers.Authorization="Bearer "+nativeToken;}
  const payload=body===undefined?undefined:JSON.stringify(body);
  for(let attempt=0;;attempt++){
    let res:Response;
    try{res=await fetch(apiBase()+"/api"+path,{method:body===undefined?"GET":"POST",credentials:"include",headers,body:payload,signal:AbortSignal.timeout(60000)});}
    catch(error){if(attempt===0&&body!==undefined&&typeof body==="object"&&body!==null&&"requestId"in body)continue;throw new ApiError("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.",0);}
    if(epoch!==serverEpoch)throw new ApiError("Máy chủ đã được đổi. Bỏ qua phản hồi cũ.",409);
    if(res.status===304&&lastSnapshot)return lastSnapshot as T;
    const data=await res.json().catch(()=>({error:"Máy chủ chưa sẵn sàng."}));
    if(!res.ok)throw new ApiError(data.error??"Không xử lý được thao tác.",res.status);
    if(native&&data.token){nativeToken=data.token;localStorage.setItem("game-session",nativeToken);}
    const snapshot:Snapshot|undefined=data.state?.player?data.state:path==="/state"&&data.player?data:undefined;
    if(snapshot&&(!lastSnapshot||lastSnapshot.player.id!==snapshot.player.id||snapshot.version>=lastSnapshot.version))lastSnapshot=snapshot;
    return data as T;
  }
}
export const issue=(command:GameCommand)=>api<{state:Snapshot;message:string}>("/command",{requestId:crypto.randomUUID(),command});
export async function signOut():Promise<void>{try{await api("/auth/logout",{});}finally{nativeToken="";localStorage.removeItem("game-session");}}
