import type { Clan } from "./clan.js";
import { terrainAt, openEdges, type Lot } from "./land.js";
import { GameError } from "../game/model.js";
import { CENT } from "./rules.js";

export const CHESTS = ["Hũ", "Rương bạc", "Rương vàng", "Tử Kim"];
export const HERBS = ["Linh chi","Nhân sâm","Tuyết liên"];
export const ITEMS = ["Chìa bạc","Chìa vàng","Chìa Tử Kim","Thẻ mở đất",...HERBS.map(x=>"Vườn "+x), ...HERBS,"Bạc","Linh phách","Lượt hũ"];
// Tám phần bằng nhau. Mỗi cặp là mã món và số lượng.
export const WHEELS: [number,number][][] = [
  [[0,1],[4,1],[10,40],[5,1],[0,1],[11,2],[6,1],[0,1]],
  [[1,1],[10,160],[4,2],[1,1],[5,2],[11,8],[1,1],[6,2]],
  [[3,1],[3,2],[11,20],[3,1],[12,3],[3,2],[10,500],[3,1]],
  [[12,8],[11,60],[10,2000],[1,4],[12,10],[11,80],[1,5],[10,3000]]
];
export const MILESTONES = [1,5,10,20,30,40,50];
export const fresh = () => ({ lots: [] as Lot[], items: [0,0,0,0,1,0,0,0,0,0], cleared: [] as number[], plots: new Map<number,number>(), event: 0, draws: [0,0], dry: [0,0] });
export type Adventure = ReturnType<typeof fresh>;
export type Special = {type:"expand";x:number;y:number} | { type:"chest"; tier:number } | {type:"festival"} | {type:"plot"; cell:number; mode:number} | {type:"processHerb"; herb:number};
export const ground = (t: Clan, at: number) => t.extra.cleared.includes(at) || (at>=baseSize(t) && !t.extra.lots[Math.floor((at-baseSize(t))/25)]?.[2]) ? 0 : terrainAt(t.seed,at);
/** Cho `n` món mã `id` trong ITEMS. */
export function give(t: Clan, id: number, n: number) {
  if (id === 10) t.silver += n * CENT;
  else if (id === 11) t.essence += n;
  else if (id === 12) t.freePulls += n;
  else t.extra.items[id]! += n;
}
export function spin(t: Clan, tier: number, sector: number) {
  const [id,n] = WHEELS[tier]![sector]!;
  give(t, id, n);
  return sector;
}
// 1,2 là hai hướng cầu. 3–5 là ba vườn thuốc. 0 thu hồi, 6 san đất.
export function plot(t: Clan, at: number, mode: number) {
  const { plots, items, cleared } = t.extra, old = plots.get(at);
  if (t.cells[at] !== 0 || t.queue.some(q=>q.cell===at)) throw new GameError("Hãy chọn ô trống.");
  const kind = ground(t,at);
  if (mode === 0 && old) {
    if (old >= 3) items[old+1]!++;
    plots.delete(at);
  } else if (mode === 6 && kind && !old && items[3]) {
    items[3]!--; cleared.push(at);
  } else if (kind === 1 && (mode === 1 || mode === 2) && (!old || old <= 2)) plots.set(at,mode);
  else if (!kind && !old && mode >= 3 && mode <= 5 && items[mode+1]) {
    items[mode+1]!--; plots.set(at,mode);
  } else throw new GameError("Thiếu thẻ hoặc địa hình không phù hợp.");
}
export function harvest(t: Clan) {
  for (const kind of t.extra.plots.values()) if (kind >= 3) t.extra.items[kind+4]!++;
}
export const YIELDS = [[4,0],[2,1],[0,2]] as const;

export const baseSize=(t:Clan)=>t.cells.length-t.extra.lots.length*25;
export function extend(t:Clan,x:number,y:number,automatic=false){
  const {items,lots}=t.extra;
  if(!automatic && !items[3])throw new GameError("Cần thẻ mở đất từ rương vàng.");
  if(!openEdges(baseSize(t)/100,lots).some(([i,j])=>i===x && j===y))
    throw new GameError("Chọn mảnh trống kề cạnh đất đã có.");
  if(!automatic)items[3]!--;
  lots.push([x,y,Number(automatic)]);
  const blank=Array<number>(25).fill(0);
  t.cells=t.cells.concat(blank); t.runs=t.runs.concat(blank); t.keepers=t.keepers.concat(blank);
}
export function growLand(t:Clan,count:number){
  if(!t.extra.lots.length){
    const more=Array<number>(count*100).fill(0);
    t.cells=t.cells.concat(more); t.runs=t.runs.concat(more); t.keepers=t.keepers.concat(more);
    return;
  }
  // Đất thưởng lên cấp vẫn đủ 100 ô mỗi mảnh ngay cả khi vị trí cũ đã được mua.
  for(let k=0;k<count*4;k++){
    const [x,y]=openEdges(baseSize(t)/100,t.extra.lots).sort(([a,b],[c,d])=>a*a+b*b-c*c-d*d)[0]!;
    extend(t,x,y,true);
  }
}
