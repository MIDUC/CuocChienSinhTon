import { geneArt, geneInfo } from "./gene-grid.js";
import { itemArt } from "./item-art.js";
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

const usable = new Set(["FOOD","SPEED6","SPEED72","SPEED2","SPEED3","TILE","TILE_HIGH"]);
const categories = ["Tất cả", "Dùng ngay", "Vật liệu", "Trang bị", "Bản thiết kế", "Mẫu gene", "Khác"];
function category(code: string) {
  if (usable.has(code)) return 1;
  if (basics.has(code) || code.startsWith("VL")) return 2;
  if (code.startsWith("TB")) return 3;
  if (code.startsWith("CT")) return 4;
  return code.startsWith("GENE:") ? 5 : 6;
}

function picture(code: string) {
  if (code.startsWith("GENE:")) return geneArt(code.slice(5));
  const item = items.get(code);
  return itemArt(code, item?.kind ?? (item?.slot === "bua" ? "charm" : item?.slot));
}

export function inventory(s: Snapshot) {
  const forecast = Object.entries(s.materialsPerYear).map(([code, qty]) => `${num(qty)} ${esc(materialName(code))}`);
  const filters = categories.map((name, i) => {
    const count = s.inventory.filter(x => !i || category(x.code) === i).length;
    return count || !i ? `<button data-group="${i}" aria-pressed="${!i}">${name} · ${count}</button>` : "";
  });
  const cells = s.inventory.map(({code, name, qty}, i) =>
    `<button class="bag-cell" data-index="${i}" data-category="${category(code)}" aria-haspopup="dialog">
      <span class="bag-art">${picture(code)}<span>×${num(qty)}</span></span><b>${esc(name)}</b>
    </button>`);
  return `<div class="bag-head"><h2>Sản vật của đàn</h2><button data-jump>Đến lò rèn ↓</button></div>
    <div class="bag-filters" role="group" aria-label="Lọc túi đồ">${filters.join("")}</div>
    <div class="bag-grid">${cells.join("") || "<p>Túi đồ đang trống.</p>"}</div>
    <p>Năm nay đàn sẽ cho: ${forecast.join(", ") || "chưa có vật liệu"}. Cuối năm kho nhận phần nguyên của từng loại.</p>`;
}

export function bindInventory(content: HTMLElement, s: Snapshot, tile: number,
  show: (title: string, body: string) => HTMLDialogElement, use: (code: string) => void,
  go: (target: string) => void) {
  const filters = content.querySelectorAll<HTMLButtonElement>("[data-group]");
  const cells = content.querySelectorAll<HTMLButtonElement>(".bag-cell");
  for (const filter of filters) filter.onclick = () => {
    for (const other of filters) other.setAttribute("aria-pressed", String(filter === other));
    for (const cell of cells) cell.hidden = filter.dataset.group !== "0" && cell.dataset.category !== filter.dataset.group;
  };
  for (const cell of cells) cell.onclick = () => {
    const {code, name, qty} = s.inventory[Number(cell.dataset.index)]!;
    const item = items.get(code);
    const desc = s.shop.find(x => x.code === code)?.desc ?? item?.look ??
      (code.startsWith("TILE") ? "Mở thêm một ô lãnh thổ." : "");
    const target = item || code.startsWith("GENE:") || code === "HERO" ? "creatures" :
      code.startsWith("CT") ? "territory" : materials.has(code) ? "forge" : "";
    const action = usable.has(code) ? (code === "FOOD" ? `Dùng tại ô ${tile}` : "Dùng") :
      target === "creatures" ? "Chọn cá thể" : target === "territory" ? "Đến lãnh thổ" : target ? "Đến lò rèn" : "";
    const d = show(name, `<div class="bag-detail">${code.startsWith("GENE:") ? geneInfo(code.slice(5)) : picture(code)}
      <b>${code.startsWith("GENE:") ? "" : esc(code)+" · "}Có ${num(qty)}</b>
      ${item ? `<strong>${item.rarity} · ${bonuses(item).join(", ")}</strong>` : ""}
      ${desc ? `<p>${esc(desc)}</p>` : ""}${origin(code)}
      ${action ? `<button class="primary" data-action>${action}</button>` : ""}</div>`);
    d.querySelector("[data-action]")?.addEventListener("click", () => {
      d.close();
      if (usable.has(code)) use(code);
      else go(target);
    });
  };
}

function bonuses(item: typeof equipment.items[number]) {
  return [item.flat, item.pct].flatMap((values, k) => Object.entries(values).map(([key, value]) =>
    `${esc(labels.get(key) ?? key)} ${value! > 0 ? "+" : ""}${value}${k ? "%" : ""}`));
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
      rows.push(`<article class="recipe"><div><b>${esc(item.name)}</b> <strong class="rank-${rarity.indexOf(item.rarity)}">${item.rarity}</strong>
        <small>${bonuses(item).join(" · ")}</small></div>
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
