import { ARMS, PATHS } from "../../../server/src/clan/catalog.js";
import { icon } from "./illustrations.js";

interface Loadout { soldier: string | null; realm: number; way: number }

// Hai hàng đầu là binh chủng và giáp, hai hàng sau theo thứ tự các hệ tu.
const schools = (p: Loadout) => p.realm > 0 && p.way >= 0 && p.way < PATHS.length;
export const armouryIcon = () => icon(6, "gear");
export function armBadge(p: Loadout) {
  const index = schools(p) ? 10 + p.way : Math.max(0, ARMS.findIndex(a => a === p.soldier));
  return icon(index, "gear");
}

export function equipment(p: Loadout, bonus: number) {
  const cult = schools(p);
  const title = cult ? "Hệ " + PATHS[p.way] : ARMS.find(a => a === p.soldier) ?? ARMS[0];
  const label = cult ? "Công pháp" : p.soldier ? "Binh chủng" : "Vũ khí";
  return `<div class="gear-panel">
    <div class="gear-entry"><div class="gear-art">${armBadge(p)}</div>
      <div><small>${label}</small><strong>${title}</strong>
      ${cult ? "<small>Tu sĩ chiến đấu bằng công pháp.</small>" : ""}</div>
    </div>
    ${p.soldier && !cult ? `<div class="gear-entry"><div class="gear-art">${armouryIcon()}</div>
      <div><small>Kho binh khí</small><strong>+${bonus}% công và thủ</strong><small>Áp dụng cho toàn bộ lính.</small></div></div>` : ""}
    <small>Giáp và phụ kiện cá nhân chưa mở.</small>
  </div>`;
}