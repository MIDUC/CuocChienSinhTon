import { Worker } from "node:worker_threads";
import type { Task } from "./execute.js";
import { GameError } from "../game/model.js";

interface Job{id:number;task:Task;resolve:(v:any)=>void;reject:(e:Error)=>void;timer?:ReturnType<typeof setTimeout>}
interface Slot{worker:Worker;job?:Job}
export interface Executor{run<T>(task:Task):Promise<T>;close():Promise<void>}

/** Hàng đợi có giới hạn; CPU mô phỏng và trận đánh không chạy trên luồng HTTP. */
export class TaskPool implements Executor{
  private readonly slots:Slot[]=[];
  private readonly queue:Job[]=[];
  private nextId=1;
  private closed=false;
  constructor(size=2){for(let n=0;n<size;n++)this.spawn();}
  private spawn():void{
    const slot:Slot={worker:new Worker(new URL("./worker.mjs",import.meta.url),{execArgv:[]})};
    this.slots.push(slot);
    slot.worker.unref();
    slot.worker.on("message",(message)=>{
      const job=slot.job;
      if(!job||message.id!==job.id)return;
      clearTimeout(job.timer);slot.job=undefined;
      if(message.error)job.reject(new GameError(message.error.message,message.error.status));else job.resolve(message.result);
      this.pump();
    });
    const failed=(error:Error)=>{
      const at=this.slots.indexOf(slot);if(at<0)return;
      this.slots.splice(at,1);
      if(slot.job){clearTimeout(slot.job.timer);slot.job.reject(error);slot.job=undefined;}
      void slot.worker.terminate();
      if(!this.closed){this.spawn();this.pump();}
    };
    slot.worker.on("error",failed);
    slot.worker.on("exit",(code)=>{if(!this.closed&&code!==0)failed(new GameError("Bộ tính mô phỏng đã khởi động lại. Vui lòng thử lại.",503));});
  }
  private pump():void{
    for(const slot of this.slots){
      if(slot.job||!this.queue.length)continue;
      const job=this.queue.shift()!;slot.job=job;
      job.timer=setTimeout(()=>{const at=this.slots.indexOf(slot);if(at<0)return;this.slots.splice(at,1);slot.job=undefined;job.reject(new GameError("Tác vụ quá thời gian. Tiến trình trước đó vẫn được giữ nguyên.",503));void slot.worker.terminate();if(!this.closed){this.spawn();this.pump();}},60000);
      slot.worker.postMessage({id:job.id,task:job.task});
    }
  }
  run<T>(task:Task):Promise<T>{
    if(this.closed)return Promise.reject(new GameError("Máy chủ đang dừng.",503));
    if(this.queue.length>=64)return Promise.reject(new GameError("Máy chủ đang bận. Vui lòng thử lại sau.",503));
    return new Promise<T>((resolve,reject)=>{this.queue.push({id:this.nextId++,task,resolve,reject});this.pump();});
  }
  async close():Promise<void>{this.closed=true;for(const j of this.queue.splice(0))j.reject(new Error("Máy chủ đã dừng."));await Promise.all(this.slots.map(async(s)=>{if(s.job){clearTimeout(s.job.timer);s.job.reject(new Error("Máy chủ đã dừng."));}await s.worker.terminate();}));}
}
