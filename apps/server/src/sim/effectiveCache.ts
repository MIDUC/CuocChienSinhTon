import { effectiveGenes, type GameConfig, type GeneRef } from "@gameque/shared";
const cache=new WeakMap<GeneRef[],{cfg:GameConfig;codes:string[];tiers:number[];hidden:boolean[];active:Set<string>}>();
/** Mỗi bộ gene kiểm tra một lần; phát hiện cả thay mã và kích hoạt gene ẩn tại chỗ. */
export function activeCodes(cfg:GameConfig,genes:GeneRef[]):Set<string>{
  const old=cache.get(genes);
  if(old?.cfg===cfg&&old.codes.length===genes.length&&genes.every((g,i)=>g.code===old.codes[i]&&g.tier===old.tiers[i]&&g.hidden===old.hidden[i]))return old.active;
  const active=new Set(effectiveGenes(cfg,genes).map((g)=>g.code));cache.set(genes,{cfg,codes:genes.map((g)=>g.code),tiers:genes.map((g)=>g.tier),hidden:genes.map((g)=>g.hidden),active});return active;
}
