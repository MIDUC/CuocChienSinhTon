import { traitTags } from "./traitTags.js";
import type { ClanView } from "../../../server/src/clan/play.js";
import { CHESTS, HERBS, ITEMS, MILESTONES, WHEELS, YIELDS } from "../../../server/src/clan/adventure.js";
import { GOODS, PILLS, ARTS } from "../../../server/src/clan/catalog.js";
import { gearInfo } from "../../../server/src/clan/gear.js";
import { RELICS } from "../../../server/src/clan/relic.js";
import { icon, good, manual } from "./illustrations.js";

const art = (i:number) => icon(i,"adventure");
const key = (i:number) => `<svg class="key" viewBox="0 0 48 48" aria-hidden="true"><path fill="${["#b1cbd3","#ffc347","#be7eef"][i]}" stroke="#67462a" stroke-width="2" fill-rule="evenodd" d="M24 20a12 12 0 1 1 5 5L16 38l-4-4-4 4 4 4-4 4-6-7zM38 14a5 5 0 1 0-10 0 5 5 0 1 0 10 0"/></svg>`;
const picture = (i:number) => i<3 ? key(i) : i===3 ? icon(0) : i<10 ? art(13+(i-4)%3) : i===10 ? good(34) : i===11 ? icon(8,"skills") : art(8);
export function wheel(tier:number) {
  return `<div class="turn"><div class="disc">${WHEELS[tier]!.map(([id,n],i)=>`<span style="transform:rotate(${45*i}deg) translateY(-90px) rotate(${-45*i}deg)" title="${ITEMS[id]} ×${n}">${picture(id)}<b>×${n}</b></span>`).join("")}</div>${art(8+tier)}</div>`;
}
export function festival(v:ClanView) {
  const {stage,event} = v.bag, next = MILESTONES[event];
  return `<div class="festival">${art(11)}<div><b>Sự kiện · Vượt thiên môn</b><small>${next ? "Qua "+stage+"/"+next+" ải · 1 chìa Tử Kim":"Đã nhận hết các mốc"}</small></div>${next ? `<button data-festival ${stage<next?"disabled":""}>Nhận</button>`:""}</div>`;
}
export function drawMenu(v:ClanView,tier:number) {
  const items=v.bag.items;
  return `<div class="chests">${CHESTS.map((name,i)=>`<button data-tier="${i}" aria-pressed="${tier===i}">${art(i+8)}${name}<small>${i ? items[i-1]+" chìa":v.gacha.free+" miễn phí"}</small></button>`).join("")}</div>
    ${wheel(tier)}
    <p class="odds">${["Hũ có 3/8 cơ hội ra chìa bạc và 3/8 ra thẻ vườn.","3/8 cơ hội nhận chìa vàng.","5/8 cơ hội nhận thẻ mở đất.","Chìa Tử Kim nhận từ sự kiện vượt ải."][tier]}</p>
    ${tier ? `<button class="wide main" data-chest ${items[tier-1]?"":"disabled"}>Mở ${CHESTS[tier]} · 1 chìa</button>`:""}`;
}
export function spinResult(tier:number,sectors:number[]) {
  return `<h2>${CHESTS[tier]}</h2>${wheel(tier)}<div class="won">${sectors.map(s=>{
    const [id,n]=WHEELS[tier]![s]!;
    return `<div>${picture(id)}${ITEMS[id]} ×${n}</div>`;
  }).join("")}<button class="main wide" id="collect">Nhận thưởng</button></div>`;
}
export function inventory(v: ClanView) {
  const tile=(img:string,name:string,n:number)=> n ? `<div>${img}<b>${name}</b><small>×${n}</small></div>`:"";
  const section=(name:string,html:string)=>html?`<h3>${name}</h3><div class="baggrid">${html}</div>`:"";
  return section("Vật phẩm",v.bag.items.map((n,i)=>i===3&&n?`<button class="stock-card" data-expand>${picture(i)}<b>Mở đất 5 × 5</b><small>Dùng · ×${n}</small></button>`:tile(picture(i),ITEMS[i]!,n)).join("") + tile(art(8),"Lượt hũ",v.gacha.free)+tile(icon(8,"skills"),"Linh phách",v.bag.essence)+tile(icon(27),"Rương dân sinh",v.chests.home)+tile(icon(27),"Rương nghề",v.chests.trade)+v.speedCards.map(x=>tile(icon(29),"Tăng "+x.years+" năm",x.count)).join(""))+
    (v.traitCards.length?"<h3>Thẻ thể chất</h3>"+traitTags(v.traitCards):"")+
    '<p>Chạm ô đất để trồng vườn. Dùng thẻ mở đất để kéo 25 ô mới ra bên cạnh làng.</p>'+
    HERBS.map((h,i)=>v.bag.items[7+i]?`<button class="wide" data-process="${i}">Chế ${h} → ${YIELDS[i]![0]} dược liệu + ${YIELDS[i]![1]} linh dược</button>`:"").join("")+
    section("Đan dược",v.alchemy.pills.map((n,i)=>tile(icon(30+i%6),PILLS[i]!.name,n)).join(""))+
    section("Trang bị trong kho",v.bag.gear.map((n,i)=>tile(icon(gearInfo(i+1).image,"gear"),gearInfo(i+1).name,n)).join(""))+
    section("Bảo vật bộ lạc",v.bag.relics.map((n,i)=>tile(icon(10+i,"gear"),RELICS[i]![0]+" ★"+n,n?1:0)).join(""))+
    section("Công pháp",v.army.books.map(id=>tile(manual(ARTS.get(id)!),ARTS.get(id)!.name,1)).join(""))+
    section("Tài nguyên",v.goods.map((x,i)=>tile(good(i),GOODS[i]!.name,x.have)).join("")+tile(good(34),"Bạc",v.money.silver)+tile(good(35),"Vàng",v.money.gold));
}
const gardenArt=(i:number)=>`<span class="garden-art" style="background-position:${i*50}% center"></span>`;
export function landTools(v: ClanView,at:number,kind:number) {
  const old=v.land.plots[at], items=v.bag.items;
  const button=(mode:number,text:string,disabled=false)=>`<button class="wide" data-plot="${mode}" ${disabled?"disabled":""}>${text}</button>`;
  if(old) return old<3 ? button(old===1?2:1,"Xoay cầu")+button(0,"Dỡ cầu") : gardenArt(old-3)+`<p>Vườn ${HERBS[old-3]} · 1 cây mỗi năm, tự thu vào túi</p>`+button(0,"Thu hồi thẻ vườn");
  if(kind) return (kind===1 ? button(1,"Bắc cầu gỗ · miễn phí"):"")+button(6,(kind===1?"Lấp sông":"Đào núi")+" · 1 thẻ mở đất (có "+items[3]+")",!items[3])+"<small>Thẻ mở đất có trong rương vàng. San xong sẽ thành đồng bằng.</small>";
  return HERBS.map((h,i)=>items[i+4]?button(i+3,gardenArt(i)+" Trồng vườn "+h+" ×"+items[i+4]):"").join("");
}
