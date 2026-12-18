import type { Snapshot } from "./api.js";
import crafting from "../../../config/crafting.json";
import equipment from "../../../config/equipment.json";
import genes from "../../../config/genes.json";
import stats from "../../../config/stats.json";
import "./forge.css";

const names = new Map(genes.map(g => [g.code, g.name]));
const materials = new Map(crafting.materials.map(m => [m.code, m]));
const items = new Map(equipment.items.map(i => [i.code, i]));
const labels = new Map(stats.map(s => [s.key, s.name]));
const basics = new Map([["WOOD", "Gỗ"], ["STONE", "Đá"], ["DNA", "Tinh chất gene"]]);
const rarity = ["Thường", "Ít gặp", "Hiếm", "Sử thi", "Huyền thoại"];
export const materialName = (code: string) => materials.get(code)?.name ?? basics.get(code) ?? code;
const num = (n: number) => n.toLocaleString("vi-VN");
const esc = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function origin(code: string) {
  const m = materials.get(code);
  if (!m) return "";
  const source = m.genes.map(g => names.get(g)).join(", ");
  const hint = `Từ gene: ${esc(source)}${code === "VL012" ? ". Đàn ăn khoáng còn cho thêm quặng mỗi năm." : ""}`;
  return source.length > 100 ? `<details><summary>Nguồn gene</summary>${hint}</details>` : `<small>${hint}</small>`;
}

export function inventory(s: Snapshot) {
  const groups = ["Vật liệu", "Trang bị", "Bản thiết kế", "Khác"].map(name => ({ name, rows: [] as string[] }));
  const usable = new Set(["FOOD","SPEED6","SPEED72","SPEED2","SPEED3","TILE","TILE_HIGH"]);
  for (const {code, name, qty} of s.inventory) {
    const group = basics.has(code) || code.startsWith("VL") ? 0 : code.startsWith("TB") ? 1 : code.startsWith("CT") ? 2 : 3;
    groups[group]!.rows.push(`<article><div><b>${esc(name)}</b><small>${esc(code)}</small>${origin(code)}</div>
      <span>×${num(qty)}</span>${usable.has(code) ? `<button data-use="${esc(code)}">Dùng</button>` : ""}</article>`);
  }
  const forecast = Object.entries(s.materialsPerYear).map(([code, qty]) => `${num(qty)} ${esc(materialName(code))}`);
  return `<div class="eyebrow">KHO ĐỒ</div><h2>Sản vật của đàn</h2>
    <p>Năm nay đàn sẽ cho: ${forecast.join(", ") || "chưa có vật liệu"}. Cuối năm kho nhận phần nguyên của từng loại.</p>
    <button data-jump>Đến lò rèn ↓</button>
    ${groups.map(g => `<h3>${g.name}</h3><div class="item-list">${g.rows.join("") || "<small>Chưa có</small>"}</div>`).join("")}
    <p>Đeo trang bị và tiêm mẫu gene trong bảng cá thể.</p>`;
}

// Giữ bộ lọc khi máy chủ trả kho mới sau mỗi lần rèn.
let slot = "", onlyReady = false, count = 1;
export function forge(host: HTMLElement, s: Snapshot, craft: (code: string, count: number) => void) {
  const stock = new Map(s.inventory.map(i => [i.code, i.qty]));
  host.innerHTML = `<h2>Lò rèn</h2>
    <div class="forge-controls"><label>Ô trang bị<select id="slot"><option value="">Tất cả</option>
      ${equipment.slots.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select></label>
    <label>Số lượng<select id="batch">${Array.from({length:10}, (_, i) => `<option>${i + 1}</option>`).join("")}</select></label></div>
    <label class="check-line"><input type="checkbox" id="ready"> Chỉ hiện món rèn được</label>
    <p>Nguyên liệu và tín ngưỡng hiển thị theo số đang có / số cần dùng.</p><div class="recipes"></div>`;
  const select = host.querySelector<HTMLSelectElement>("#slot")!;
  const batch = host.querySelector<HTMLSelectElement>("#batch")!;
  const ready = host.querySelector<HTMLInputElement>("#ready")!;
  const list = host.querySelector<HTMLElement>(".recipes")!;
  select.value = slot;
  batch.value = String(count);
  ready.checked = onlyReady;
  function draw() {
    slot = select.value;
    onlyReady = ready.checked;
    count = Number(batch.value);
    const rows: string[] = [];
    for (const recipe of crafting.recipes) {
      const item = items.get(recipe.item)!;
      if (slot && item.slot !== slot) continue;
      let enough = true;
      function cost(name: string, have: number, need: number) {
        if (have < need) enough = false;
        return `<span class="${have < need ? "missing" : ""}">${esc(name)} ${num(have)}/${num(need)}</span>`;
      }
      const missing: string[] = [];
      const ingredients = Object.entries(recipe.cost).map(([code, qty]) => {
        const have = stock.get(code) ?? 0, need = qty! * count;
        if (have < need && materials.has(code)) missing.push(code);
        return cost(materialName(code), have, need);
      });
      if (recipe.faith) ingredients.push(cost("Tín ngưỡng", Math.floor(s.faith / 100), recipe.faith * count));
      if (onlyReady && !enough) continue;
      const bonuses = [item.flat, item.pct].flatMap((values, k) => Object.entries(values).map(([key, value]) =>
        `${esc(labels.get(key) ?? key)} ${value! > 0 ? "+" : ""}${value}${k ? "%" : ""}`));
      rows.push(`<article class="recipe"><div><b>${esc(item.name)}</b> <strong class="rank-${rarity.indexOf(item.rarity)}">${item.rarity}</strong>
        <small>${bonuses.join(" · ")}</small></div>
        <button data-craft="${recipe.item}" aria-label="Rèn ${count} ${esc(item.name)}" ${enough ? "" : "disabled"}>Rèn</button>
        <div class="forge-cost">${ingredients.join("")}</div>
        ${missing.length ? `<details class="forge-help"><summary>Tìm vật liệu còn thiếu</summary>
          ${missing.map(c => `<b>${esc(materialName(c))}</b>${origin(c)}`).join("")}</details>` : ""}</article>`);
    }
    list.innerHTML = rows.join("") || "<p>Chưa đủ nguyên liệu hoặc tín ngưỡng. Hãy thử giảm số lượng hoặc bỏ lọc.</p>";
  }
  for (const input of [select, batch, ready]) input.addEventListener("change", draw);
  list.addEventListener("click", e => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-craft]");
    if (button && !button.disabled) craft(button.dataset.craft!, count);
  });
  draw();
}
