/**
 * Quét cân bằng: chạy lãnh thổ khởi đầu của game thật (newGame + worldTick) qua nhiều seed.
 * Chạy: pnpm sim:quet [số seed=20] [số năm=14]
 * In mỗi seed: dân số cuối từng loài, năm tuyệt chủng, nguyên nhân chết chính, đỉnh/đáy dân số.
 */
import { STAT_INDEX as S, TICKS_PER_YEAR } from "@gameque/shared";
import { newGame, seedSpecies, worldTick } from "./game/world.js";

export interface SweepRow { seed:number; final:number[]; extinct:(number|null)[]; peak:number[]; low:number[]; causes:string[]; faith:number; series:number[][]; nests:string }


export function sweepSeed(seed:number,years:number,hunter=false):SweepRow{
  const g=newGame("sweep","sweep","Quét",seed,0);
  // Loài săn được thả vào năm 2 như người chơi thật: ô đồng cỏ còn nhiều chỗ nhất.
  const addHunter=()=>{const room=(id:number)=>g.world.tiles.find((x)=>x.id===id)!.capacity-g.world.individuals.filter((i)=>i.tileId===id).reduce((n,i)=>n+i.stats[S.SIZ]!,0);
    const tile=g.world.tiles.filter((x)=>x.terrain==="DONG_CO").sort((a,b)=>room(b.id)-room(a.id))[0]!;seedSpecies(g,"Que Săn","TA006","HT039",tile.id,4);};
  const ids=[...g.world.species.keys(),...(hunter?[g.world.species.size+1]:[])];
  const count=()=>ids.map((id)=>g.world.individuals.filter((i)=>i.speciesId===id).length);
  const extinct:(number|null)[]=ids.map(()=>null),peak=count(),low=count(),series:number[][]=[count()];
  for(let n=1;n<=years*TICKS_PER_YEAR;n++){
    if(hunter&&n===2*TICKS_PER_YEAR)addHunter();
    worldTick(g,n*300000);
    if(n%TICKS_PER_YEAR===0){
      const c=count();series.push(c);
      c.forEach((v,k)=>{peak[k]=Math.max(peak[k]!,v);low[k]=Math.min(low[k]!,v);if(v===0&&extinct[k]===null&&peak[k]!>0)extinct[k]=n/TICKS_PER_YEAR;});
    }
  }
  const causes=ids.map((id)=>{const d=g.world.species.get(id)!.deaths as Record<string,number>;return Object.entries(d).sort((a,b)=>b[1]-a[1]).filter(([,v])=>v>0).slice(0,2).map(([k,v])=>`${k}${v}`).join(",")||"-";});
  const nests=g.world.tiles.flatMap((t)=>(t.plots??[]).filter((p)=>p.kind===1).map((p)=>p.code.slice(2)+"c"+p.level+(p.mark>=0?"h":""))).sort().join(",")||"-";
  return{seed,final:count(),extinct,peak,low,causes,faith:Math.floor(g.world.faith/100),series,nests};
}

if(import.meta.url===`file://${process.argv[1]}`||process.argv[1]?.endsWith("sim-quet.ts")){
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
