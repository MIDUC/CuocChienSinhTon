
import { ginsengImage } from "./motion.js";
import type { ClanView } from "../../../server/src/clan/play.js";
import { CHESTS, HERBS, ITEMS, MILESTONES, WHEELS, YIELDS } from "../../../server/src/clan/adventure.js";
import { GOODS, PILLS, ARTS, TRAITS, PATHS } from "../../../server/src/clan/catalog.js";
import { gearInfo } from "../../../server/src/clan/gear.js";
import { RELICS } from "../../../server/src/clan/relic.js";
import * as R from "../../../server/src/clan/rules.js";
import { icon, good, manual } from "./illustrations.js";

const art = (i:number) => icon(i,"adventure");
const key = (i:number) => `<svg class="key" viewBox="0 0 48 48" aria-hidden="true"><path fill="${["#b1cbd3","#ffc347","#be7eef"][i]}" stroke="#67462a" stroke-width="2" fill-rule="evenodd" d="M24 20a12 12 0 1 1 5 5L16 38l-4-4-4 4 4 4-4 4-6-7zM38 14a5 5 0 1 0-10 0 5 5 0 1 0 10 0"/></svg>`;
const picture = (i:number) => i<3 ? key(i) : i===3 ? icon(0) : i<10 ? art(13+(i-4)%3) : i===10 ? good(34) : i===11 ? icon(8,"skills") : art(8);
export function wheel(tier:number) {
  return `<div class="turn"><div class="disc">${WHEELS[tier]!.map(([id,n],i)=>`<span style="transform:rotate(${45*i}deg) translateY(-90px) rotate(${-45*i}deg)" title="${ITEMS[id]} ×${n} · ${R.WHEEL_PERMILLE[tier]![i]!/10}%">${picture(id)}<b>×${n}</b><em>${R.WHEEL_PERMILLE[tier]![i]!/10}%</em></span>`).join("")}</div>${art(8+tier)}</div>`;
}
export function festival(v:ClanView) {
  const {stage,event} = v.bag, next = MILESTONES[event];
  return `<div class="festival">${art(11)}<div><b>Sự kiện · Vượt thiên môn</b><small>${next ? "Qua "+stage+"/"+next+" ải · 1 chìa Tử Kim":"Đã nhận hết các mốc"}</small></div>${next ? `<button data-festival ${stage<next?"disabled":""}>Nhận</button>`:""}</div>`;
}
export function drawMenu(v:ClanView,tier:number) {
  const items=v.bag.items;
  return `<div class="chests">${CHESTS.map((name,i)=>`<button data-tier="${i}" aria-pressed="${tier===i}">${art(i+8)}${name}<small>${i ? items[i-1]+" chìa":v.gacha.free+" miễn phí"}</small></button>`).join("")}</div>
    ${tier?wheel(tier):""}
    <p class="odds">${["Mỗi lượt quay hũ ra đúng 1 phần thưởng. Xem tỉ lệ từng món ở dưới.","Tỉ lệ ghi dưới từng ô, món càng quý càng hiếm. 30% ra chìa vàng.","Tỉ lệ ghi dưới từng ô, món càng quý càng hiếm. 61% ra thẻ mở đất.","Tỉ lệ ghi dưới từng ô, món càng quý càng hiếm. Chìa Tử Kim nhận từ sự kiện vượt ải."][tier]}</p>
    ${tier ? `<button class="wide main" data-chest ${items[tier-1]?"":"disabled"}>Mở ${CHESTS[tier]} · 1 chìa</button>`:""}`;
}
/** Một món trong ITEMS: hình và tên. */
export function itemPrize(id:number){return {image:picture(id),name:ITEMS[id]!};}
export function spinResult(tier:number,sectors:number[]) {
  return `<h2>${CHESTS[tier]}</h2>${wheel(tier)}<div class="won">${sectors.map(s=>{
    const [id,n]=WHEELS[tier]![s]!;
    return `<div>${picture(id)}${ITEMS[id]} ×${n}</div>`;
  }).join("")}<button class="main wide" id="collect">Nhận thưởng</button></div>`;
}
export interface BagEntry {
  group:string; name:string; count:number; image:string; note:string;
  action?: "expand"|"process"|"build"|"pull"|"teach";
  id?:number; grade?:number; locked?:boolean;
}
export function inventory(v: ClanView) {
  const list:BagEntry[]=[];
  function add(group:string,name:string,count:number,image:string,note:string,extra:Partial<BagEntry>={}){
    if(count>0)list.push({group,name,count,image,note,...extra});
  }
  v.bag.items.forEach((n,i)=>{
    if(!n)return;
    if(i<3)add("Chìa khóa",ITEMS[i]!,n,picture(i),"Dùng để mở "+CHESTS[i+1]+".",{action:"pull",id:i+1});
    else if(i===3)add("Đất đai","Thẻ mở đất",n,picture(i),"Mở 25 ô đất (5 × 5) liền cạnh làng. Kéo mảnh vàng tới nơi muốn mở, rồi xác nhận.",{action:"expand"});
    else if(i<7)add("Vườn thuốc",ITEMS[i]!,n,gardenArt(i-4),"Chọn một ô đồng bằng trống để trồng. Mỗi năm tự thu 1 "+HERBS[i-4]+" vào túi.");
    else if(i<10){
      const [a,b]=YIELDS[i-7]!;
      add("Dược thảo",ITEMS[i]!,n,picture(i),"Chế 1 cây thành "+a+" dược liệu và "+b+" linh dược.",{action:"process",id:i-7});
    }
  });
  add("Quay","Lượt hũ",v.gacha.free,art(8),"Quay hũ một lượt miễn phí.",{action:"pull",id:0});
  add("Bảo vật","Linh phách",v.bag.essence,icon(8,"skills"),"Dùng cùng bạc để nâng sao bảo vật.");
  add("Rương","Rương dân sinh",v.chests.home,icon(27),"Mở trong mục Quay để nhận thẻ dân sinh.",{action:"pull"});
  add("Rương","Rương nghề",v.chests.trade,icon(27),"Mở trong mục Quay để nhận thẻ nghề.",{action:"pull"});
  for(const x of v.speedCards)add("Thời gian","Tăng "+x.years+" năm",x.count,icon(29),"Cho làng phát triển thêm "+x.years+" năm.");
  const traits=new Map<number,number>();
  for(const x of v.traitCards)traits.set(x.id,(traits.get(x.id)??0)+1);
  for(const [id,n] of traits){
    const t=TRAITS.get(id);if(t)add("Thẻ thể chất",t.name,n,icon(28),t.note);
  }
  v.alchemy.pills.forEach((n,i)=>add("Đan dược",PILLS[i]!.name,n,icon(30+i%6),PILLS[i]!.note));
  v.bag.gear.forEach((n,i)=>{
    const g=gearInfo(i+1);add("Trang bị",g.name,n,icon(g.image,"gear"),g.text+". Chọn người trong mục Dân để trang bị.");
  });
  v.bag.relics.forEach((n,i)=>{if(n)add("Bảo vật",RELICS[i]![0],1,icon(10+i,"gear"),"Cấp "+n+" sao · "+PATHS[i]+". Quản lý trong mục Tu luyện.");});
  const books=new Map<number,number>();
  for(const id of v.army.books)books.set(id,(books.get(id)??0)+1);
  for(const [id,n] of books){
    const a=ARTS.get(id)!;add("Công pháp",a.name,n,manual(a),"Hệ "+PATHS[a.path]+". "+a.note.replace(/\.?$/,".")+" Truyền cho một tộc nhân đúng hệ thì túi bớt 1 cuốn.",{action:"teach",id});
  }
  v.goods.forEach((x,i)=>{if(x.have)add("Tài nguyên",GOODS[i]!.name,x.have,good(i),"Sản vật trong kho của bộ lạc.");});
  add("Tiền tệ","Bạc",v.money.silver,good(34),"Dùng để rèn trang bị và nâng sao bảo vật.");
  add("Tiền tệ","Vàng",v.money.gold,good(35),"Dùng để quay hũ và triệu hồi.");
  return list;
}
const gardenArt=(i:number)=>i===1&&ginsengImage?`<img class="garden-art" src="${ginsengImage}" alt="">`:`<span class="garden-art" style="background-position:${i*50}% center"></span>`;
export function landTools(v: ClanView,at:number,kind:number) {
  const old=v.land.plots[at], items=v.bag.items;
  const button=(mode:number,text:string,disabled=false)=>`<button class="wide" data-plot="${mode}" ${disabled?"disabled":""}>${text}</button>`;
  if(old) return old<3 ? button(old===1?2:1,"Xoay cầu")+button(0,"Dỡ cầu") : gardenArt(old-3)+`<p>Vườn ${HERBS[old-3]} · 1 cây mỗi năm, tự thu vào túi</p>`+button(0,"Thu hồi thẻ vườn");
  if(kind) return (kind===1 ? button(1,"Bắc cầu gỗ · miễn phí"):"")+button(6,(kind===1?"Lấp sông":"Đào núi")+" · 1 thẻ mở đất (có "+items[3]+")",!items[3])+"<small>Thẻ mở đất có trong rương vàng. San xong sẽ thành đồng bằng.</small>";
  return HERBS.map((h,i)=>items[i+4]?button(i+3,gardenArt(i)+" Trồng vườn "+h+" ×"+items[i+4]):"").join("");
}
