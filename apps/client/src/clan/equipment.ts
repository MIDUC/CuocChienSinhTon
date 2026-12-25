import { SLOTS, gearInfo } from "../../../server/src/clan/gear.js";
import { WORK_FROM } from "../../../server/src/clan/rules.js";
import { ARMS, PATHS } from "../../../server/src/clan/catalog.js";
import { icon, good } from "./illustrations.js";

interface Loadout { soldier: string | null; realm: number; way: number }

// Hai hàng đầu là binh chủng và giáp, hai hàng sau theo thứ tự các hệ tu.
const schools = (p: Loadout) => p.realm > 0 && p.way >= 0 && p.way < PATHS.length;
export const armouryIcon = () => icon(6, "gear");
export function armBadge(p: Loadout) {
  const index = schools(p) ? 10 + p.way : Math.max(0, ARMS.findIndex(a => a === p.soldier));
  return icon(index, "gear");
}

interface GearView extends Loadout { age: number; gear: number[]; worn: number[] }
export function equipment(p: GearView, bonus: number, silver: number, selected = 0) {
  const cult = schools(p), title = cult ? "Hệ " + PATHS[p.way] : ARMS.find(a => a === p.soldier) ?? ARMS[0];
  const summary = `<div class="arm-summary">${armBadge(p)} <b>${title}</b>${p.soldier && !cult ? ` · Kho binh khí +${bonus}% công, thủ` : ""}</div>`;
  if (p.age < WORK_FROM) return summary + `<p>Đủ ${WORK_FROM} tuổi mới được mang trang bị.</p>`;
  if (!p.gear || !p.worn) return summary + "<p>Khởi động lại máy chủ để dùng trang bị cá nhân.</p>";
  const tally = { atk:0, def:0, hp:0 };
  const slots = SLOTS.map(([label,image],i) => {
    const code = p.worn[i] ?? 0, item = code ? gearInfo(code) : null;
    if (item) tally[item.stat] += item.pct;
    const count = p.gear[2*i]! + p.gear[2*i+1]!;
    return `<button data-slot="${i}" aria-pressed="${i===selected}" class="${item ? item.fine ? "refined" : "worn" : "vacant"}">
      ${icon(image,"gear")}<b>${label}</b><small>${item?.text ?? (count ? "Kho ×" + count : "Trống")}</small></button>`;
  }).join("");
  const selectedCode = p.worn[selected] ?? 0;
  const choices = [selected*2+1,selected*2+2].map(code => {
    const item = gearInfo(code), count = p.gear[code-1]!, equipped = selectedCode === code;
    const forge = silver >= item.price && (!item.fine || p.gear[code-2]! >= 2);
    return `<div class="gear-choice">
      <div><b>${item.fine ? "Tinh luyện" : "Thường"} · ${item.text}</b>
      <small>${equipped ? "Đang mặc · " : ""}Kho ×${count}</small></div>
      <button data-gear="${equipped ? "remove" : "equip"}" data-code="${code}" ${!equipped && !count ? "disabled" : ""}>${equipped ? "Tháo" : selectedCode ? "Đổi" : "Mặc"}</button>
      <button data-gear="forge" data-code="${code}" ${forge ? "" : "disabled"}>Rèn · ${item.price} bạc</button>
    </div>`;
  }).join("");
  return `<div class="gear-panel">${summary}
    <div class="gear-totals">Công +${tally.atk}% · Thủ +${tally.def}% · Máu +${tally.hp}%</div>
    <div class="gear-slots">${slots}</div>
    <div class="gear-title"><strong>${SLOTS[selected]![0]}</strong><b>${good(34)} ${silver.toLocaleString("vi-VN")} bạc</b></div>
    ${choices}
    <small>Kho dùng chung trong bộ lạc. Rèn tinh luyện tốn thêm 2 món thường cùng loại trong kho. Vượt ải lần đầu cũng nhận trang bị.</small>
  </div>`;
}
export function gearPrize(code: number) {
  const item = gearInfo(code);
  return icon(item.image,"gear") + " " + item.name;
}
