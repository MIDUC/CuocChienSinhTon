/** Đo trường hợp đàn đông và trường hợp nhiều loài; không ghi vào dữ liệu người chơi. */
import { performance } from "node:perf_hooks";
import { writeFileSync } from "node:fs";
import { config } from "../apps/server/src/config.js";
import { newGame } from "../apps/server/src/game/world.js";
import { prepareSocial,finishSocial } from "../apps/server/src/sim/social.js";
import { emptySocial } from "../apps/server/src/sim/socialTypes.js";
const results=[];
for(const species of [20,4000]){
  const g=newGame("bench","bench","Xã hội",42,0),base=g.world.individuals[0]!,sp=g.world.species.get(1)!;
  g.world.tiles=g.world.tiles.slice(0,1);g.world.tiles[0]!.capacity=100000000;g.world.social=emptySocial();g.world.social.migration=false;
  g.world.species=new Map(Array.from({length:species},(_,n)=>[n+1,{...sp,id:n+1,name:`Loài ${n+1}`}])) ;
  g.world.individuals=Array.from({length:20000},(_,n)=>({...base,id:n+1,speciesId:n%species+1,tileId:1,genes:base.genes.map((r)=>({...r})),stats:Int32Array.from(base.stats),counters:Int32Array.from(base.counters),look:Int16Array.from(base.look)}));
  const start=performance.now();let frame=prepareSocial(config,g.world);finishSocial(config,g.world,frame);const cold=performance.now()-start;
  g.world.tick++;const next=performance.now();frame=prepareSocial(config,g.world);finishSocial(config,g.world,frame);const warm=performance.now()-next;
  results.push({population:20000,species,groups:frame.groups.length,coldMs:+cold.toFixed(2),warmMs:+warm.toFixed(2),relations:g.world.social.relations.size,events:g.world.social.events.length});
}
writeFileSync(new URL("../docs/benchmarks/social-20000.json",import.meta.url),JSON.stringify(results,null,2)+"\n");console.log(results);
