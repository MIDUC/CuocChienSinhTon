import { config } from "../config.js";
import { GameError, SCULPT_TOOLS, type GameCommand, type SculptTool } from "./model.js";

export function object(input:unknown):Record<string,unknown>{if(!input||typeof input!=="object"||Array.isArray(input))throw new GameError("Dữ liệu gửi lên chưa hợp lệ.");return input as Record<string,unknown>;}
export function integer(value:unknown,min=1,max=2147483647):number{if(typeof value!=="number"||!Number.isInteger(value)||value<min||value>max)throw new GameError(`Giá trị phải là số nguyên từ ${min} đến ${max}.`);return value;}
export function text(value:unknown,min=1,max=80):string{if(typeof value!=="string"||value.trim().length<min||value.trim().length>max)throw new GameError(`Nội dung cần từ ${min} đến ${max} ký tự.`);return value.trim();}
export function ids(value:unknown,max=10000):number[]{if(!Array.isArray(value)||value.length<1||value.length>max)throw new GameError(`Chọn từ 1 đến ${max} cá thể.`);const values=value.map((x)=>integer(x));if(new Set(values).size!==values.length)throw new GameError("Danh sách cá thể bị trùng.");return values;}
export function uuid(value:unknown):string{const id=text(value,36,36);if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id))throw new GameError("Mã yêu cầu không hợp lệ.");return id;}
export function command(input:unknown):GameCommand{
  const c=object(input),type=text(c.type,1,20);
  switch(type){
    case"rename":return{type,id:integer(c.id),name:text(c.name,1,40)};
    case"flags":{if(typeof c.breed!=="boolean"&&typeof c.protected!=="boolean")throw new GameError("Cần chọn chế độ chăm sóc.");return{type,ids:ids(c.ids,20000),breed:typeof c.breed==="boolean"?c.breed:undefined,protected:typeof c.protected==="boolean"?c.protected:undefined};}
    case"equip":case"unequip":return{type,id:integer(c.id),code:text(c.code,5,5)};
    case"move":return{type,ids:ids(c.ids,20000),tileId:integer(c.tileId)};
    case"species":{const diet=text(c.diet),body=text(c.body);if(!config.sim.slots.find((s)=>s.name==="Dáng cơ thể")!.codes.includes(body)||!config.sim.slots.find((s)=>s.name==="Chế độ ăn")!.codes.includes(diet))throw new GameError("Dáng hoặc chế độ ăn không hợp lệ.");if(c.social!==undefined&&!["cooperate","herd","solitary","colony","hunter"].includes(String(c.social)))throw new GameError("Tập tính khởi đầu không hợp lệ.");return{type,name:text(c.name,2,40),diet,body,social:c.social as any};}
    case"roll":{if(![10,100,1000].includes(c.price as number))throw new GameError("Chọn bể quay 10, 100 hoặc 1000.");return{type,price:c.price as 10|100|1000};}
    case"buy":return{type,code:text(c.code,1,40),count:integer(c.count,1,100)};
    case"use":return{type,code:text(c.code,1,40),id:c.id===undefined?undefined:integer(c.id),tileId:c.tileId===undefined?undefined:integer(c.tileId),otherId:c.otherId===undefined?undefined:integer(c.otherId),gene:c.gene===undefined?undefined:text(c.gene,5,5)};
    case"upgrade":return{type,tileId:integer(c.tileId)};
    case"build":return{type,tileId:integer(c.tileId),code:text(c.code,5,5),cx:c.cx===undefined?undefined:integer(c.cx,0,9),cy:c.cy===undefined?undefined:integer(c.cy,0,9)};
    case"demolish":return{type,tileId:integer(c.tileId),plotId:integer(c.plotId)};
    case"upgradeBuilding":return{type,tileId:integer(c.tileId),plotId:integer(c.plotId)};
    case"moveBuilding":return{type,tileId:integer(c.tileId),plotId:integer(c.plotId),cx:integer(c.cx,0,9),cy:integer(c.cy,0,9)};
    case "craft": return { type, code: text(c.code, 5, 5), count: c.count === undefined ? 1 : integer(c.count, 1, 10) };
    case"release":return{type,ids:ids(c.ids,500)};
    case"sculpt":{if(!SCULPT_TOOLS.includes(c.tool as SculptTool))throw new GameError("Công cụ vẽ địa hình không hợp lệ.");if(!Array.isArray(c.cells)||c.cells.length<1||c.cells.length>100)throw new GameError("Chọn từ 1 đến 100 ô nhỏ.");return{type,tileId:integer(c.tileId),tool:c.tool as SculptTool,cells:[...new Set(c.cells.map((x)=>integer(x,0,99)))]};}
    case"defense":return{type,ids:ids(c.ids)};
    case"recover":return{type};
    case"quest":{if(!["daily","bonus","forgeBonus","story","checkin"].includes(String(c.action)))throw new GameError("Loại nhiệm vụ không hợp lệ.");return{type,action:c.action as "daily",index:c.index===undefined?undefined:integer(c.index,0,9)};}
    case "social": {
      const { policy, migration } = c;
      if ((policy !== "balanced" && policy !== "cooperate" && policy !== "wild") || typeof migration !== "boolean")
        throw new GameError("Chính sách sinh thái không hợp lệ.");
      return { type, policy, migration };
    }
    default:throw new GameError("Hành động không được hỗ trợ.");
  }
}
