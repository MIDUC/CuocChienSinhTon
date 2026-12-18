/**
 * Quét cân bằng: chạy lãnh thổ khởi đầu của game thật (newGame + worldTick) qua nhiều seed.
 * Chạy: pnpm sim:quet [số seed=20] [số năm=14]
 * In mỗi seed: dân số cuối từng loài, năm tuyệt chủng, nguyên nhân chết chính, đỉnh/đáy dân số.
 */
import { STAGE, STAT_INDEX as S, TICKS_PER_YEAR, lifeStage, seasonOfTick } from "@gameque/shared";
import { newGame, seedSpecies, worldTick } from "./game/world.js";
import { applyCommand, grant } from "./game/economy.js";
import { config as cfg } from "./config.js";
import type { EcoMetrics } from "./sim/types.js";

/** Kịch bản người chơi (T27 §6): bỏ mặc, chăm (Tổ Ấp + cho ăn), phá (thả kẻ săn mỗi năm + phá tổ). */
export type Scenario = "bo-mac" | "cham" | "pha";
export interface Eco { metrics: EcoMetrics; genesStart: number; genesEnd: number; coldStart: number; coldEnd: number; pyramid: number[]; nestLevels: number[]; total: number; peakPrey: number; peakHunter: number }

export interface SweepRow { seed:number; final:number[]; extinct:(number|null)[]; peak:number[]; low:number[]; causes:string[]; faith:number; series:number[][]; nests:string; eco:Eco }


export function sweepSeed(seed:number,years:number,hunter=false,scenario:Scenario="bo-mac"):SweepRow{
  const g=newGame("sweep","sweep","Quét",seed,0);
  g.world.metrics={hunts:0,huntsOk:0,huntedByStage:[0,0,0,0],birthsBySeason:[0,0,0,0],inbred:0,deathAgePct:{}};
  const distinct=()=>new Set(g.world.individuals.flatMap((i)=>i.genes.map((r)=>r.code))).size;
  // Chọn lọc tự nhiên: tỉ lệ mang gene Chịu lạnh trong số con đang sống trên ô núi (mùa đông núi rét nhất).
  const mountain=new Set(g.world.tiles.filter((t)=>t.terrain.startsWith("NUI")).map((t)=>t.id));
  const cold=()=>{const m=g.world.individuals.filter((i)=>mountain.has(i.tileId!));return m.length?Math.round(100*m.filter((i)=>i.genes.some((r)=>r.code==="TN004"&&!r.hidden)).length/m.length):0;};
  const genesStart=distinct(),coldStart=cold();
  const firstIds=new Set(g.world.species.keys());let peakPrey=[0,0],peakHunter=[0,0];
  // Loài săn được thả vào năm 2 như người chơi thật: ô đồng cỏ còn nhiều chỗ nhất.
  const addHunter=()=>{const room=(id:number)=>g.world.tiles.find((x)=>x.id===id)!.capacity-g.world.individuals.filter((i)=>i.tileId===id).reduce((n,i)=>n+i.stats[S.SIZ]!,0);
    const tile=g.world.tiles.filter((x)=>x.terrain==="DONG_CO").sort((a,b)=>room(b.id)-room(a.id))[0]!;seedSpecies(g,"Que Săn","TA006","HT039",tile.id,4);};
  const ids=[...g.world.species.keys(),...(hunter?[g.world.species.size+1]:[])];
  const count=()=>ids.map((id)=>g.world.individuals.filter((i)=>i.speciesId===id).length);
  const extinct:(number|null)[]=ids.map(()=>null),peak=count(),low=count(),series:number[][]=[count()];
  for(let n=1;n<=years*TICKS_PER_YEAR;n++){
    if(hunter&&n===2*TICKS_PER_YEAR)addHunter();
    if(scenario==="pha"&&n%TICKS_PER_YEAR===0){addHunter();for(const t of g.world.tiles)t.plots=t.plots?.filter((p)=>p.kind!==1);}
    if(scenario==="cham"){
      const crowded=()=>{const c=new Map<number,number>();for(const i of g.world.individuals)c.set(i.tileId!,(c.get(i.tileId!)??0)+1);return [...c].sort((a,b)=>b[1]-a[1])[0]?.[0];};
      if(n%TICKS_PER_YEAR===1&&!g.world.tiles.some((t)=>t.plots?.some((p)=>p.code==="CT012"))){const tile=crowded();if(tile){grant(g,"CT012");grant(g,"WOOD",20);grant(g,"STONE",10);try{applyCommand(g,{type:"build",tileId:tile,code:"CT012"},n*300000);}catch{/* hết chỗ thì thôi */}}}
      // Nâng ô đông nhất mỗi năm (người chơi chăm mở rộng sức chứa).
      if(n%TICKS_PER_YEAR===2){const tile=crowded();if(tile){grant(g,"WOOD",200);grant(g,"STONE",150);g.world.faith+=100_000;try{applyCommand(g,{type:"upgrade",tileId:tile},n*300000);}catch{/* tối đa */}}}
      if(n%24===0){const tile=crowded();if(tile){grant(g,"FOOD");try{applyCommand(g,{type:"use",code:"FOOD",tileId:tile},n*300000);}catch{/* bỏ qua */}}}
    }
    worldTick(g,n*300000);
    if(n%TICKS_PER_YEAR===0){
      const c=count();series.push(c);
      const prey=g.world.individuals.filter((i)=>firstIds.has(i.speciesId)).length,hunters=g.world.individuals.length-prey;
      if(prey>peakPrey[0]!)peakPrey=[prey,n/TICKS_PER_YEAR];if(hunters>peakHunter[0]!)peakHunter=[hunters,n/TICKS_PER_YEAR];
      c.forEach((v,k)=>{peak[k]=Math.max(peak[k]!,v);low[k]=Math.min(low[k]!,v);if(v===0&&extinct[k]===null&&peak[k]!>0)extinct[k]=n/TICKS_PER_YEAR;});
    }
  }
  const causes=ids.map((id)=>{const d=g.world.species.get(id)!.deaths as Record<string,number>;return Object.entries(d).sort((a,b)=>b[1]-a[1]).filter(([,v])=>v>0).slice(0,2).map(([k,v])=>`${k}${v}`).join(",")||"-";});
  const nests=g.world.tiles.flatMap((t)=>(t.plots??[]).filter((p)=>p.kind===1).map((p)=>p.code.slice(2)+"c"+p.level+(p.mark>=0?"h":""))).sort().join(",")||"-";
  const pyramid=[0,0,0,0];for(const i of g.world.individuals)pyramid[lifeStage(i.age,i.stats[S.LIF]!)]!++;
  const nestLevels=[0,0,0,0];for(const t of g.world.tiles)for(const p of t.plots??[])if(p.kind===1&&p.mark<0)nestLevels[p.level]!++;
  const eco:Eco={metrics:g.world.metrics,genesStart,genesEnd:distinct(),coldStart,coldEnd:cold(),pyramid,nestLevels,total:g.world.individuals.length,peakPrey:peakPrey[1]!,peakHunter:peakHunter[1]!};
  return{seed,final:count(),extinct,peak,low,causes,faith:Math.floor(g.world.faith/100),series,nests,eco};
}

if((import.meta.url===`file://${process.argv[1]}`||process.argv[1]?.endsWith("sim-quet.ts"))&&process.argv[4]!=="bao-cao"){
  const seeds=Number(process.argv[2]??20),years=Number(process.argv[3]??14),hunter=process.argv[4]==="san";
  const SPECIES=["Tộc Mầm","Lộc Rừng","Thạch Tộc",...(hunter?["Que Săn"]:[])];
  console.log(`Quét ${seeds} seed × ${years} năm game (lãnh thổ khởi đầu của game thật)\n`);
  console.log(["seed",...SPECIES.map((s)=>`${s} cuối/đáy/đỉnh`),"tuyệt chủng (năm)","chết nhiều nhất","TN","tổ (h = hoang)"].join(" | "));
  let allAlive=0,anyAlive=0;
  for(let s=1;s<=seeds;s++){
    const r=sweepSeed(s*7919,years,hunter);
    if(r.final.every((v)=>v>0))allAlive++;
    if(r.final.some((v)=>v>0))anyAlive++;
    console.log([String(r.seed).padStart(6),...r.final.map((v,k)=>`${v}/${r.low[k]}/${r.peak[k]}`.padEnd(12)),r.extinct.map((e)=>e??"-").join(","),r.causes.join(" "),r.faith,r.nests].join(" | "));
  }
  console.log(`\nĐủ mọi loài: ${allAlive}/${seeds} · còn ít nhất 1 loài: ${anyAlive}/${seeds}`);
}

/** Báo cáo sinh thái gộp (T27 §7): pnpm sim:quet [seed] [năm] bao-cao */
export function ecoReport(seeds:number,years:number):string{
  const rows=(hunter:boolean,sc:Scenario="bo-mac")=>Array.from({length:seeds},(_,s)=>sweepSeed((s+1)*7919,years,hunter,sc));
  const base=rows(false),hunt=rows(true),cham=rows(false,"cham"),pha=rows(false,"pha");
  const sum=(xs:number[])=>xs.reduce((a,b)=>a+b,0),pct=(a:number,b:number)=>b?Math.round(100*a/b):0;
  const deaths=(rs:SweepRow[])=>{const d:Record<string,[number,number]>={};for(const r of rs)for(const [k,[a,n]] of Object.entries(r.eco.metrics.deathAgePct)){const x=(d[k]??=[0,0]);x[0]+=a!;x[1]+=n!;}return d;};
  const line=(rs:SweepRow[],name:string)=>{
    const m=rs.map((r)=>r.eco),d=deaths(rs),all=sum(Object.values(d).map((x)=>x[1]));
    const births=[0,1,2,3].map((k)=>sum(m.map((e)=>e.metrics.birthsBySeason[k]!))),pyr=[0,1,2,3].map((k)=>sum(m.map((e)=>e.pyramid[k]!)));
    const hunts=sum(m.map((e)=>e.metrics.hunts)),ok=sum(m.map((e)=>e.metrics.huntsOk)),weak=sum(m.map((e)=>e.metrics.huntedByStage[STAGE.NEWBORN]!+e.metrics.huntedByStage[STAGE.ELDER]!));
    return [`## ${name}`,
      `- Chết theo nguyên nhân (% số chết · tuổi lúc chết TB % tuổi thọ): ${Object.entries(d).map(([k,[a,n]])=>`${k} ${pct(n,all)}% · ${n?Math.round(a/n):0}%`).join(", ")}`,
      `- Sinh theo mùa xuân/hạ/thu/đông: ${births.join("/")} · cận huyết bậc 1: ${sum(m.map((e)=>e.metrics.inbred))}`,
      `- Tháp tuổi cuối (sơ sinh/non/trưởng thành/già): ${pyr.join("/")} → trưởng thành ${pct(pyr[2]!,sum(pyr))}%`,
      hunts?`- Săn: ${hunts} lần, thành công ${pct(ok,hunts)}%, mồi bị bắt là sơ sinh hoặc già ${pct(weak,ok)}% · đỉnh mồi trước đỉnh kẻ săn ở ${m.filter((e)=>e.peakPrey<=e.peakHunter).length}/${m.length} seed`:"- Săn: không có kẻ săn",
      `- Đa dạng gene năm 0 → cuối: ${sum(m.map((e)=>e.genesStart))} → ${sum(m.map((e)=>e.genesEnd))} (${pct(sum(m.map((e)=>e.genesEnd)),sum(m.map((e)=>e.genesStart)))}%) · con trên ô núi có gene Chịu lạnh: ${Math.round(sum(m.map((e)=>e.coldStart))/m.length)}% → ${Math.round(sum(m.map((e)=>e.coldEnd))/m.length)}%`,
      `- Tổ cấp 1/2/3 cuối: ${[1,2,3].map((k)=>sum(m.map((e)=>e.nestLevels[k]!))).join("/")} · seed có tổ cấp 3: ${m.filter((e)=>e.nestLevels[3]!>0).length}/${m.length}`,
      `- Dân số cuối TB: ${Math.round(sum(m.map((e)=>e.total))/m.length)} · đủ 3 loài mẫu: ${rs.filter((r)=>r.final.slice(0,3).every((v)=>v>0)).length}/${rs.length} · còn loài: ${rs.filter((r)=>r.final.some((v)=>v>0)).length}/${rs.length}`].join("\n");
  };
  return [`# Báo cáo sinh thái ${seeds} seed × ${years} năm`,line(base,"Bỏ mặc (không thả kẻ săn)"),line(hunt,"Thả kẻ săn năm 2"),line(cham,"Chăm: Tổ Ấp + cho ăn + nâng ô đông nhất mỗi năm"),line(pha,"Phá: thả kẻ săn mỗi năm + phá tổ")].join("\n\n");
}
if((import.meta.url===`file://${process.argv[1]}`||process.argv[1]?.endsWith("sim-quet.ts"))&&process.argv[4]==="bao-cao")console.log(ecoReport(Number(process.argv[2]??20),Number(process.argv[3]??14)));
