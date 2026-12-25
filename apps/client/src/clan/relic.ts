import { RELICS, blessing, MAX_STAR, relicCost } from "../../../server/src/clan/relic.js";
import { PATHS } from "../../../server/src/clan/catalog.js";
import { WORK_FROM } from "../../../server/src/clan/rules.js";
import { icon, good } from "./illustrations.js";

interface Profile {
  id: number; age: number; way: number; realm: number; essence: number;
  relics: number[]; owners: ({ id: number; name: string } | null)[];
}

export function collection(p: Profile, silver: number, code: number, esc: (s: string) => string) {
  if (!p.relics) return "<p>Khởi động lại máy chủ để mở kho bảo vật.</p>";
  const level = p.relics[code]!, owner = p.owners[code], mine = owner?.id === p.id;
  const current = p.owners.findIndex(o => o?.id === p.id);
  const cost = relicCost(level), full = level >= MAX_STAR, enough = silver >= cost.silver && p.essence >= cost.essence;
  const description = (n: number) => {
    const b = blessing(code,n,p);
    return [b.atk && "Công +" + b.atk + "%", b.def && "Thủ +" + b.def + "%", b.hp && "Máu +" + b.hp + "%"].filter(Boolean).join(" · ");
  };
  const tiles = RELICS.map(([name], i) => {
    const star = p.relics[i]!, holder = p.owners[i];
    return `<button data-relic="${i}" aria-label="${name}" aria-pressed="${i === code}" class="${!star ? "vacant" : holder?.id === p.id ? "worn" : ""}">
      ${icon(10+i, "gear")}<b>${PATHS[i]}</b><small>${star ? "★ " + star + (holder ? holder.id === p.id ? " · Đeo" : " · Chủ" : "") : "Chưa mở"}</small></button>`;
  }).join("");
  return `<div class="relic-panel">
    <div class="gear-title"><b>${p.relics.filter(Boolean).length}/10 bảo vật</b><b>${p.essence} linh phách · ${good(34)}${silver} bạc</b></div>
    <div class="gear-slots">${tiles}</div>
    <div class="gear-title"><strong>${RELICS[code]![0]}</strong><b>${level ? "★".repeat(level) : "Chưa mở"}</b></div>
    <div>${mine ? "Đang đeo" : owner ? "Chủ nhân · " + esc(owner.name) : level ? "Trong kho" : "Sau khi mở"} · ${p.realm > 0 && p.way === code ? "Đã cộng thưởng hợp hệ" : "Hợp hệ " + PATHS[code]}</div>
    <div class="gear-totals">${description(level || 1)}</div>
    ${level ? p.age < WORK_FROM ? "Đủ " + WORK_FROM + " tuổi mới đeo được." : `<button class="main" data-ract="${mine ? "release" : "bind"}">${mine ? "Tháo về kho" : (owner ? "Chuyển từ " + esc(owner.name) : "Đeo") + (current >= 0 ? " · Cất " + RELICS[current]![0] : "")}</button>` : ""}
    ${full ? "<b>Đã đạt 5 sao</b>" : `<div>${level ? "Sao kế · " + description(level+1) : "Mở để nhận vào kho chung"}</div>
    <button data-ract="upgrade" ${enough ? "" : "disabled"}>${level ? "Nâng sao" : "Mở khóa"} · ${cost.essence} linh phách + ${cost.silver} bạc</button>`}
    <small>Mỗi người đeo một món. Thắng ải mới nhận 4 linh phách, ải thủ lĩnh 12, đánh lại 1. Hợp hệ tăng thêm ${2 + (level || 1)}% chỉ số chính.</small>
  </div>`;
}
