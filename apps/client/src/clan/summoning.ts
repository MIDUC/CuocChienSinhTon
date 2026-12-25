import { MONSTERS, REGIONS, roleText } from "../../../server/src/clan/monsters.js";
import { price, GUARANTEE } from "../../../server/src/clan/summon.js";
import { icon, good } from "./illustrations.js";
import { monsterIcon } from "./monsterArt.js";
import type { ClanView } from "../../../server/src/clan/play.js";

export function summonMenu(v:ClanView) {
  if (!v.bag?.draws) return "";
  return `<h3>Đài triệu hồi</h3><div class="altars">${([0,1] as const).map(pool=>{
    const n=v.bag.draws[pool]!, left=GUARANTEE[pool]-v.bag.dry[pool]!;
    return `<section>${pool ? icon(6,"gear"):icon(1)}<b>${pool?"Trang bị":"Nhân tài"}</b>
      <small>${pool?"20% tinh luyện":"5,5% từ Truyền Thuyết"}<br>Đảm bảo sau tối đa ${left} lượt</small>
      ${([1,5] as const).map(times=>{
        const cost=price(pool,times,n);
        return `<button class="${times===1?"main":""}" data-summon="${pool}" data-times="${times}" ${cost>v.money.gold?"disabled":""}>×${times} · ${cost ? cost+" "+good(35) : "Miễn phí"}</button>`;
      }).join("")}</section>`;
  }).join("")}</div><p>Miễn phí lượt đầu mỗi loại, kể cả khi gọi 5 lần. Người mới vào làng, trang bị vào túi đồ.</p>`;
}
export function monsterBook(region:number,stage:number) {
  return `<div class="head"><h2>Sổ quái · ${Math.min(100,stage*2)}/100</h2><button data-close>×</button></div>
    <p>Mỗi ải có hai loài đặc trưng. Dấu ✓ ghi nhận ải đã vượt.</p>
    <div class="chests">${REGIONS.map((name,i)=>`<button data-region="${i}" aria-pressed="${region===i}">${name}</button>`).join("")}</div>
    <div class="monster-grid">${MONSTERS.slice(25*region,25*region+25).map((name,k)=>{
      const id=region*25+k, at=Math.floor(id/2)+1;
      return `<div>${monsterIcon(id)}<b>${name}</b><small>${roleText(id)}</small><small>${at<=stage?"✓ ":""}Ải ${at}</small></div>`;
    }).join("")}</div>`;
}
