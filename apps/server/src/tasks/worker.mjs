import { register } from "tsx/esm/api";
import { parentPort } from "node:worker_threads";
register();
const { execute } = await import("./execute.ts");
parentPort.on("message",async ({id,task})=>{
  try{parentPort.postMessage({id,result:await execute(task)});}
  catch(error){parentPort.postMessage({id,error:{message:error.message??String(error),status:error.status??500}});}
});
